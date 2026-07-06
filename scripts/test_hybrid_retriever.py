import os
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from rank_bm25 import BM25Okapi

DB_DIR = "chroma_db"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"

# Simple tokenization for BM25
def tokenize(text):
    return text.lower().split()

def test_hybrid_search(query, top_k=5):
    # 1. Load Embeddings and Chroma
    embeddings = HuggingFaceEmbeddings(
        model_name=EMBEDDING_MODEL,
        model_kwargs={'device': 'cpu'}
    )
    db = Chroma(persist_directory=DB_DIR, embedding_function=embeddings)
    
    # Get all documents from vector store to build BM25 index
    print("Fetching all chunks from Chroma to build BM25 index...")
    all_data = db.get()
    
    corpus_texts = all_data["documents"]
    corpus_metadatas = all_data["metadatas"]
    
    # 2. Initialize BM25
    tokenized_corpus = [tokenize(text) for text in corpus_texts]
    bm25 = BM25Okapi(tokenized_corpus)
    
    # 3. Perform BM25 Search
    tokenized_query = tokenize(query)
    bm25_scores = bm25.get_scores(tokenized_query)
    
    # Rank documents by BM25 score
    bm25_ranked_indices = sorted(range(len(bm25_scores)), key=lambda i: bm25_scores[i], reverse=True)[:top_k*2]
    bm25_results = []
    for rank, idx in enumerate(bm25_ranked_indices):
        bm25_results.append({
            "text": corpus_texts[idx],
            "metadata": corpus_metadatas[idx],
            "score": bm25_scores[idx],
            "rank": rank + 1
        })
        
    # 4. Perform Vector Search
    print("Performing Vector Search...")
    vector_results_raw = db.similarity_search_with_relevance_scores(query, k=top_k*2)
    vector_results = []
    for rank, (doc, score) in enumerate(vector_results_raw):
        vector_results.append({
            "text": doc.page_content,
            "metadata": doc.metadata,
            "score": score,
            "rank": rank + 1
        })

    # 5. Apply Reciprocal Rank Fusion (RRF)
    rrf_scores = {} # maps document text/source to RRF score and metadata
    constant = 60
    
    # Process BM25 rankings
    for doc in bm25_results:
        text = doc["text"]
        rank = doc["rank"]
        if text not in rrf_scores:
            rrf_scores[text] = {"text": text, "metadata": doc["metadata"], "rrf_score": 0.0}
        rrf_scores[text]["rrf_score"] += 1.0 / (constant + rank)
        
    # Process Vector rankings
    for doc in vector_results:
        text = doc["text"]
        rank = doc["rank"]
        if text not in rrf_scores:
            rrf_scores[text] = {"text": text, "metadata": doc["metadata"], "rrf_score": 0.0}
        rrf_scores[text]["rrf_score"] += 1.0 / (constant + rank)
        
    # Sort by RRF score
    hybrid_results = sorted(rrf_scores.values(), key=lambda x: x["rrf_score"], reverse=True)[:top_k]
    
    print("\n" + "="*80)
    print(f"QUERY: '{query}'")
    print("="*80)
    
    print("\n--- TOP 3 BM25 KEYWORD RESULTS ---")
    for doc in bm25_results[:3]:
        print(f"[Score: {doc['score']:.2f}] [Source: {doc['metadata']['source']}]")
        print(f"Snippet: {doc['text'][:150]}...")
        print("-" * 50)
        
    print("\n--- TOP 3 VECTOR SEMANTIC RESULTS ---")
    for doc in vector_results[:3]:
        print(f"[Score: {doc['score']:.4f}] [Source: {doc['metadata']['source']}]")
        print(f"Snippet: {doc['text'][:150]}...")
        print("-" * 50)
        
    print("\n--- TOP 3 RRF HYBRID RESULTS ---")
    for i, doc in enumerate(hybrid_results[:3]):
        print(f"[Rank: {i+1}] [RRF Score: {doc['rrf_score']:.5f}] [Source: {doc['metadata']['source']}]")
        print(f"Snippet: {doc['text'][:150]}...")
        print("-" * 50)

if __name__ == "__main__":
    test_hybrid_search("Satya Nadella talks about Copilot and productivity")
