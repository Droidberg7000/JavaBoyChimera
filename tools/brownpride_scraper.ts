import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs/promises';

async function fetchArchiveContext(targetUrl: string): Promise<string> {
    const headers = { 'User-Agent': 'Mozilla/5.0 (JavaBoyChimera-Scraper/1.0)' };
    
    try {
        const response = await axios.get(targetUrl, { headers, timeout: 10000 });
        const $ = cheerio.load(response.data);
        
        // Remove artifacts
        $('script, style, nav, header, footer, iframe').remove();
            
        const pageText = $('body').text();
        return pageText.split('\n').map(line => line.trim()).filter(line => line.length > 0).join('\n');
    } catch (e: any) {
        return `Failed to retrieve: ${e.message}`;
    }
}

async function batchScrape(threadIds: string[]) {
    console.log(`[*] Starting archive extraction for ${threadIds.length} threads...`);
    for (const threadId of threadIds) {
        const url = `https://web.archive.org/web/20090612052559/http://boards.brownpride.com/showthread.php/${threadId}`;
        console.log(`[*] Extracting: ${url}`);
        
        const content = await fetchArchiveContext(url);
        
        await fs.writeFile(`brownpride_thread_${threadId.replace('.html', '')}.txt`, `Archive URL: ${url}\n\n${content}`, 'utf-8');
        
        // Respectful delay
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
    console.log("[✓] Batch extraction complete.");
}

const threadIds = ["baby-got-75868p7.html", "poetry-12345.html"];
batchScrape(threadIds);
