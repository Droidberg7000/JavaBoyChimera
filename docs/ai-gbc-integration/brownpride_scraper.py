#!/usr/bin/env python3
"""
JavaBoyChimera: BrownPride Archive Scraping Pipeline
===================================================
Automates the extraction of historical Chicano/Latino community
data from Internet Archive snapshots for LLM context injection.
"""

import requests
import time
from bs4 import BeautifulSoup

def fetch_archive_context(target_url):
    """
    Cleans Wayback Machine HTML to produce structured text 
    suitable for RAG systems or prompt context.
    """
    headers = {'User-Agent': 'Mozilla/5.0 (JavaBoyChimera-Scraper/1.0)'}
    
    try:
        response = requests.get(target_url, headers=headers, timeout=10)
        if response.status_code == 200:
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Remove artifacts
            for element in soup(["script", "style", "nav", "header", "footer", "iframe"]):
                element.decompose()
                
            page_text = soup.get_text(separator='\n')
            clean_lines = [line.strip() for line in page_text.splitlines() if line.strip()]
            return '\n'.join(clean_lines)
        return f"Error: Status {response.status_code}"
    except Exception as e:
        return f"Failed to retrieve: {e}"

def batch_scrape(thread_ids):
    """
    Batch downloader for legacy thread IDs.
    """
    print(f"[*] Starting archive extraction for {len(thread_ids)} threads...")
    for thread_id in thread_ids:
        # Construct Wayback Machine snapshot URL
        url = f"https://web.archive.org/web/20090612052559/http://boards.brownpride.com/showthread.php/{thread_id}"
        print(f"[*] Extracting: {url}")
        
        content = fetch_archive_context(url)
        
        # Save to local context directory
        with open(f"brownpride_thread_{thread_id}.txt", "w", encoding="utf-8") as file:
            file.write(f"Archive URL: {url}\n\n{content}")
            
        time.sleep(2) # Respectful delay
    print("[✓] Batch extraction complete.")

if __name__ == "__main__":
    # Example Thread IDs to scrape
    thread_ids = ["baby-got-75868p7.html", "poetry-12345.html"]
    batch_scrape(thread_ids)
