import os
import time
from langchain_community.document_loaders import BSHTMLLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

DATA_DIR = "data"
DB_DIR = "chroma_db"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"

def ingest():
    start_time = time.time()
    
    # 1. Initialize local HuggingFace embeddings
    print(f"Loading embedding model '{EMBEDDING_MODEL}'...")
    embeddings = HuggingFaceEmbeddings(
        model_name=EMBEDDING_MODEL,
        model_kwargs={'device': 'cpu'}  # Force CPU for local compatibility
    )
    
    # 2. Load the HTML filings
    docs = []
    files = [f for f in os.listdir(DATA_DIR) if f.endswith(".html")]
    
    print(f"Found {len(files)} files to ingest. Parsing HTML (this may take a minute)...")
    for file in files:
        file_path = os.path.join(DATA_DIR, file)
        loader = BSHTMLLoader(file_path)
        loaded_docs = loader.load()
        # Add metadata so we can trace chunks back to the source document
        for doc in loaded_docs:
            doc.metadata["source"] = file
        docs.extend(loaded_docs)
        print(f"Parsed {file} - Total characters: {len(loaded_docs[0].page_content)}")

    # 3. Chunk the documents
    print("\nSplitting documents into chunks...")
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        length_function=len
    )
    chunks = text_splitter.split_documents(docs)
    print(f"Generated {len(chunks)} chunks from {len(docs)} documents.")

    # 4. Create and persist Chroma Vector DB
    print(f"\nEmbedding chunks and saving to '{DB_DIR}'... (this might take 2-5 minutes)")
    db_start = time.time()
    db = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=DB_DIR
    )
    db_end = time.time()
    
    total_time = time.time() - start_time
    print("\n--- Ingestion Summary ---")
    print(f"Total Chunks: {len(chunks)}")
    print(f"Vector Database Persisted at: {DB_DIR}")
    print(f"Embedding Time: {db_end - db_start:.2f} seconds")
    print(f"Total Execution Time: {total_time:.2f} seconds")

if __name__ == "__main__":
    ingest()
