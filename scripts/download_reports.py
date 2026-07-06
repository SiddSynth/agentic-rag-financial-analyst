import os
import requests

# Directory to store raw filings
DATA_DIR = "data"
os.makedirs(DATA_DIR, exist_ok=True)

# Official SEC EDGAR URLs (Accession Numbers verified)
REPORTS = {
    "msft_fy23.html": "https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm",
    "nvda_fy24.html": "https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
    "aapl_fy23.html": "https://www.sec.gov/Archives/edgar/data/320193/000032019323000106/aapl-20230930.htm"
}

# SEC EDGAR requires a user agent indicating company/contact email to prevent blocking
headers = {
    "User-Agent": "Siddharth Sharma siddharth.sharma@gmail.com"
}

def download_file(name, url):
    path = os.path.join(DATA_DIR, name)
    print(f"Downloading {name} from SEC EDGAR...")
    try:
        response = requests.get(url, headers=headers, stream=True, timeout=30)
        if response.status_code == 200:
            with open(path, "wb") as f:
                for chunk in response.iter_content(chunk_size=8192):
                    f.write(chunk)
            file_size_mb = os.path.getsize(path) / (1024 * 1024)
            print(f"Successfully downloaded {name} ({file_size_mb:.2f} MB)")
            return True, file_size_mb
        else:
            print(f"Failed to download {name}. Status code: {response.status_code}")
            return False, 0
    except Exception as e:
        print(f"Error downloading {name}: {str(e)}")
        return False, 0

if __name__ == "__main__":
    download_stats = {}
    for name, url in REPORTS.items():
        success, size = download_file(name, url)
        if success:
            download_stats[name] = size
            
    print("\n--- Download Summary ---")
    for name, size in download_stats.items():
        print(f"{name}: {size:.2f} MB")
