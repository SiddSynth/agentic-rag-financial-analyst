import os
import sys
import pandas as pd
from langchain_google_genai import ChatGoogleGenerativeAI
from query_rag import HybridRAG

class AgenticRAG:
    def __init__(self):
        print("Initializing Agentic RAG System...")
        
        # Initialize the LLM for routing and coding
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            temperature=0
        )
        
        # Load the CSV
        self.csv_path = "data/key_financials.csv"
        self.df = pd.read_csv(self.csv_path)
        
        # Lazy load the Hybrid RAG retriever to save memory if we only route to pandas
        self._rag = None
        print("Agentic RAG System Ready!\n" + "="*50 + "\n")

    @property
    def rag(self):
        if self._rag is None:
            self._rag = HybridRAG()
        return self._rag

    def route_query(self, query):
        """Classifies the query into RAG (narrative) or PANDAS (numeric/structured)."""
        prompt = (
            "You are a routing agent for a financial assistant. "
            "You have access to two tools:\n"
            "1. 'PANDAS': For queries requiring specific numeric lookups, growth rate calculations, "
            "financial statement numbers (revenue, net income, operating income, EPS) or direct numerical comparisons "
            "between Apple, Microsoft, or NVIDIA.\n"
            "2. 'RAG': For queries asking for qualitative/narrative text descriptions, risk factors, "
            "strategic plans, product details, executive commentary, or business summaries.\n\n"
            "Classify the following user query. Output ONLY the word 'PANDAS' or 'RAG' (no markdown, no quotes, no extra text).\n\n"
            f"User Query: {query}"
        )
        
        response = self.llm.invoke(prompt)
        route = response.content.strip().upper()
        # Fallback validation
        if "PANDAS" in route:
            return "PANDAS"
        return "RAG"

    def execute_pandas_tool(self, query):
        """Generates pandas code to query the CSV, runs it, and formats the result."""
        # Get df schema and snippet examples
        df_info = (
            "DataFrame 'df' is loaded with columns:\n"
            "- company (str)\n"
            "- ticker (str)\n"
            "- fiscal_year (int)\n"
            "- revenue_usd_million (float)\n"
            "- net_income_usd_million (float)\n"
            "- operating_income_usd_million (float)\n"
            "- eps_usd (float)\n\n"
            "Examples:\n"
            "Query: 'What was NVIDIA revenue in 2024?' -> df[(df['ticker']=='NVDA') & (df['fiscal_year']==2024)]['revenue_usd_million'].values[0]\n"
            "Query: 'Compare EPS of Apple and MSFT in 2023' -> df[df['fiscal_year']==2023][['company', 'eps_usd']].to_dict(orient='records')\n"
        )
        
        prompt = (
            f"{df_info}"
            "You are a Python code generator. Generate a single python expression that operates on the DataFrame 'df' "
            "to answer the following query. Output ONLY the raw executable python expression (no explanation, no markdown backticks like ```, no print statements).\n\n"
            f"Query: {query}"
        )
        
        response = self.llm.invoke(prompt)
        code_expr = response.content.strip().replace("`", "")
        
        print(f"[Pandas Tool] Generated Code: {code_expr}")
        
        # Execute the generated code expression safely in a controlled context
        try:
            # We pass local variable 'df' to eval
            result = eval(code_expr, {"df": self.df})
            
            # Format the output conversationally
            summary_prompt = (
                "You are a precise financial assistant. Formulate a short, professional response to the query "
                "based on the calculated result from the structured data.\n\n"
                f"Query: {query}\n"
                f"Calculated Result: {result}\n"
                f"Source Data (df):\n{self.df.to_string()}\n"
            )
            summary_response = self.llm.invoke(summary_prompt)
            return summary_response.content, f"data/key_financials.csv (via Pandas: `{code_expr}`)"
            
        except Exception as e:
            return f"Error executing calculation tool: {str(e)}", "data/key_financials.csv"

    def run(self, query):
        print(f"User Query: '{query}'")
        route = self.route_query(query)
        print(f"Routed to: [{route}]")
        
        if route == "PANDAS":
            answer, source = self.execute_pandas_tool(query)
        else:
            print("[RAG Tool] Running Hybrid Retrieval RAG...")
            answer, sources = self.rag.answer_question(query)
            source = ", ".join([doc["source"] for doc in sources])
            
        print("\nANSWER:")
        print(answer)
        print(f"\nSOURCE CITED: {source}\n" + "="*50)
        return answer, source

if __name__ == "__main__":
    if "GOOGLE_API_KEY" not in os.environ:
        print("ERROR: GOOGLE_API_KEY environment variable is not set.")
        sys.exit(1)
        
    agent = AgenticRAG()
    
    # Run the query that failed earlier in plain RAG
    query1 = "What is NVIDIA's revenue in fiscal year 2024 and what was the growth rate?"
    agent.run(query1)
    
    # Run a narrative query that requires RAG
    query2 = "What are the key risk factors discussed in NVIDIA's filing?"
    agent.run(query2)
