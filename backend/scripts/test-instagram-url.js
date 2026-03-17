/**
 * Test Instagram reel/post URL download from the command line.
 *
 * Run from project root:
 *   node backend/scripts/test-instagram-url.js "https://www.instagram.com/reel/DUXSIObkhIu/"
 *
 * If you see "socket hang up" or "Browser connection failed": Chrome may be crashing.
 * - Ensure Chrome is installed for Puppeteer: npx puppeteer browsers install chrome
 * - Or install Google Chrome in /Applications and the scraper will try to use it
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const url = process.argv[2];
if (!url) {
  console.error('Usage: node backend/scripts/test-instagram-url.js "https://www.instagram.com/reel/..."');
  process.exit(1);
}

if (!url.includes('instagram.com') || (!url.includes('/reel/') && !url.includes('/p/'))) {
  console.error('Invalid URL. Must be an Instagram reel or post URL.');
  process.exit(1);
}

async function main() {
  const { InstagramScraper } = await import('../services/scrapers/InstagramScraper.js');
  const scraper = new InstagramScraper();
  console.log('Testing Instagram URL download...');
  console.log('URL:', url);
  try {
    const results = await scraper.downloadFromUrl(url, 'elle');
    console.log('Success:', results);
    console.log('Videos saved:', results.videos?.length ?? 0);
  } catch (err) {
    const msg = err?.error?.message ?? err?.message ?? String(err);
    console.error('Error:', msg);
    process.exit(1);
  }
}

main();
