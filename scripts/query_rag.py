import os
import sys
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_google_genai import ChatGoogleGenerativeAI
from rank_bm25 import BM25Okapi

DB_DIR = "chroma_db"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"

# Simple tokenization for BM25
def tokenize(text):
    return text.lower().split()

class HybridRAG:
    def __init__(self):
        # 1. Load Embeddings
        print("Loading embedding model...")
        self.embeddings = HuggingFaceEmbeddings(
            model_name=EMBEDDING_MODEL,
            model_kwargs={'device': 'cpu'}
        )
        
        # 2. Load Chroma DB
        print("Connecting to Chroma DB...")
        self.db = Chroma(persist_directory=DB_DIR, embedding_function=self.embeddings)
        
        # 3. Cache all data from Chroma for BM25 fallback
        print("Caching documents for BM25 search...")
        all_data = self.db.get()
        self.corpus_texts = all_data["documents"]
        self.corpus_metadatas = all_data["metadatas"]
        
        # 4. Initialize Gemini LLM
        print("Initializing Gemini LLM (gemini-2.5-flash)...")
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            temperature=0,  # Minimize creativity/hallucination
            max_tokens=None,
            timeout=None,
            max_retries=2,
        )
        print("Hybrid RAG System Ready!\n" + "="*50 + "\n")

    def _detect_source_filter(self, query):
        """Auto-detects if the query targets a specific company document."""
        query_lower = query.lower()
        if "nvidia" in query_lower or "nvda" in query_lower:
            return "nvda_fy24.html"
        elif "microsoft" in query_lower or "msft" in query_lower:
            return "msft_fy23.html"
        elif "apple" in query_lower or "aapl" in query_lower:
            return "aapl_fy23.html"
        return None

    def hybrid_retrieve(self, query, top_k=5, rrf_constant=60):
        source_filter = self._detect_source_filter(query)
        
        if source_filter:
            print(f"[Retriever] Applying Metadata Filter: source = '{source_filter}'")
            
            # Filter the BM25 corpus to ONLY contain chunks from the targeted document
            filtered_indices = [i for i, meta in enumerate(self.corpus_metadatas) if meta["source"] == source_filter]
            filtered_texts = [self.corpus_texts[idx] for idx in filtered_indices]
            filtered_metadatas = [self.corpus_metadatas[idx] for idx in filtered_indices]
            
            # Initialize BM25 only on the filtered document's chunks
            tokenized_corpus = [tokenize(text) for text in filtered_texts]
            bm25 = BM25Okapi(tokenized_corpus)
            
            # Perform BM25 Search
            tokenized_query = tokenize(query)
            bm25_scores = bm25.get_scores(tokenized_query)
            bm25_ranked_indices = sorted(range(len(bm25_scores)), key=lambda i: bm25_scores[i], reverse=True)[:top_k*2]
            
            bm25_results = []
            for rank, idx in enumerate(bm25_ranked_indices):
                bm25_results.append({
                    "text": filtered_texts[idx],
                    "source": filtered_metadatas[idx]["source"],
                    "rank": rank + 1
                })
                
            # Perform Vector Search with Chroma's metadata filter
            vector_results_raw = self.db.similarity_search_with_relevance_scores(
                query, 
                k=top_k*2,
                filter={"source": source_filter}
            )
            vector_results = []
            for rank, (doc, score) in enumerate(vector_results_raw):
                vector_results.append({
                    "text": doc.page_content,
                    "source": doc.metadata["source"],
                    "rank": rank + 1
                })
        else:
            print("[Retriever] No source filter detected. Searching entire corpus...")
            # Default behavior (search across all documents)
            tokenized_corpus = [tokenize(text) for text in self.corpus_texts]
            bm25 = BM25Okapi(tokenized_corpus)
            
            tokenized_query = tokenize(query)
            bm25_scores = bm25.get_scores(tokenized_query)
            bm25_ranked_indices = sorted(range(len(bm25_scores)), key=lambda i: bm25_scores[i], reverse=True)[:top_k*2]
            
            bm25_results = []
            for rank, idx in enumerate(bm25_ranked_indices):
                bm25_results.append({
                    "text": self.corpus_texts[idx],
                    "source": self.corpus_metadatas[idx]["source"],
                    "rank": rank + 1
                })
                
            vector_results_raw = self.db.similarity_search_with_relevance_scores(query, k=top_k*2)
            vector_results = []
            for rank, (doc, score) in enumerate(vector_results_raw):
                vector_results.append({
                    "text": doc.page_content,
                    "source": doc.metadata["source"],
                    "rank": rank + 1
                })
            
        # Apply Reciprocal Rank Fusion (RRF)
        rrf_scores = {}
        for doc in bm25_results:
            text = doc["text"]
            if text not in rrf_scores:
                rrf_scores[text] = {"text": text, "source": doc["source"], "rrf_score": 0.0}
            rrf_scores[text]["rrf_score"] += 1.0 / (rrf_constant + doc["rank"])
            
        for doc in vector_results:
            text = doc["text"]
            if text not in rrf_scores:
                rrf_scores[text] = {"text": text, "source": doc["source"], "rrf_score": 0.0}
            rrf_scores[text]["rrf_score"] += 1.0 / (rrf_constant + doc["rank"])
            
        # Sort by RRF score
        hybrid_ranked = sorted(rrf_scores.values(), key=lambda x: x["rrf_score"], reverse=True)[:top_k]
        return hybrid_ranked

    def answer_question(self, query):
        # 1. Retrieve relevant chunks (filtered by source if applicable)
        retrieved_docs = self.hybrid_retrieve(query, top_k=5)
        
        # 2. Format Context
        context_blocks = []
        for i, doc in enumerate(retrieved_docs):
            context_blocks.append(f"--- Context Chunk {i+1} (Source: {doc['source']}) ---\n{doc['text']}")
        context = "\n\n".join(context_blocks)
        
        # 3. Create System Prompt
        system_prompt = (
            "You are a helpful and precise financial document assistant. "
            "You will be given a query and a set of context chunks extracted from official SEC filings.\n\n"
            "Strict Instructions:\n"
            "1. Answer the query using ONLY the provided context chunks. Do NOT make up facts or use external knowledge.\n"
            "2. For every factual claim or statistic you present, cite its source document name (e.g. [msft_fy23.html]) from the context chunk header.\n"
            "3. If the context does not contain enough information to fully and confidently answer the query, state clearly: "
            "'I do not have enough information in the provided filings to answer this.' (Confidence Flagging).\n"
            "4. Be concise and professional."
        )
        
        user_prompt = f"Context:\n{context}\n\nQuery: {query}"
        
        # 4. Invoke LLM
        messages = [
            ("system", system_prompt),
            ("user", user_prompt)
        ]
        
        response = self.llm.invoke(messages)
        return response.content, retrieved_docs

if __name__ == "__main__":
    if "GOOGLE_API_KEY" not in os.environ:
        print("ERROR: GOOGLE_API_KEY environment variable is not set.")
        sys.exit(1)
        
    rag = HybridRAG()
    
    # Test Query
    query = "What are the key risk factors discussed in NVIDIA's filing?"
    print(f"User Query: '{query}'")
    print("Generating answer...\n")
    
    answer, sources = rag.answer_question(query)
    
    print("ANSWER:")
    print(answer)
    print("\n" + "-"*50)
    print("RETIREMENT SOURCES CITED:")
    unique_sources = set([doc["source"] for doc in sources])
    for s in unique_sources:
        print(f"- {s}")
