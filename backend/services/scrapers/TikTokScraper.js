import puppeteer from 'puppeteer';
import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';
import db from '../../database.js';
import { getChromePath } from './browserPath.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class TikTokScraper {
  constructor() {
    this.browser = null;
    this.page = null;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async initBrowser() {
    if (this.browser) {
      return;
    }

    const executablePath = getChromePath();
    const launchOptions = {
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled'
      ]
    };
    if (executablePath) {
      launchOptions.executablePath = executablePath;
    }
    this.browser = await puppeteer.launch(launchOptions);

    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1920, height: 1080 });
    await this.page.setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  async scrapeUser(username, brand = 'elle', limit = 5) {
    const results = {
      success: 0,
      failed: 0,
      videos: []
    };

    try {
      await this.initBrowser();

      const userUrl = `https://www.tiktok.com/@${username}`;
      console.log(`Navigating to TikTok profile: ${userUrl}`);

      await this.page.goto(userUrl, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      await this.delay(3000);

      // Check if profile exists
      const profileNotFound = await this.page.evaluate(() => {
        return document.body.innerText.includes('Couldn\'t find this account') ||
               document.body.innerText.includes('User not found');
      });

      if (profileNotFound) {
        throw new Error(`TikTok profile @${username} not found.`);
      }

      // Scroll to load videos
      for (let i = 0; i < 3; i++) {
        await this.page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
        await this.delay(2000);
      }

      // Extract video links
      const videoLinks = await this.page.evaluate(() => {
        const links = [];
        const anchors = document.querySelectorAll('a[href*="/video/"]');
        
        anchors.forEach(anchor => {
          const href = anchor.getAttribute('href');
          if (href && href.includes('/video/')) {
            const fullUrl = href.startsWith('http') ? href : `https://www.tiktok.com${href}`;
            if (!links.includes(fullUrl)) {
              links.push(fullUrl);
            }
          }
        });

        return links.slice(0, limit);
      });

      if (videoLinks.length === 0) {
        throw new Error(`No videos found for @${username}. The profile may be private or have no videos.`);
      }

      console.log(`Found ${videoLinks.length} videos, downloading...`);

      // Download each video
      for (let i = 0; i < videoLinks.length; i++) {
        const videoUrl = videoLinks[i];
        
        try {
          if (i > 0) {
            await this.delay(3000);
          }

          await this.page.goto(videoUrl, {
            waitUntil: 'networkidle2',
            timeout: 15000
          });

          await this.delay(3000);

          // Extract video URL from page
          const videoData = await this.page.evaluate(() => {
            const video = document.querySelector('video');
            if (video) {
              return {
                url: video.src || video.getAttribute('src') || video.currentSrc,
                poster: video.poster || null
              };
            }
            return null;
          });

          if (!videoData || !videoData.url) {
            console.warn(`Could not extract video URL from ${videoUrl}`);
            results.failed++;
            continue;
          }

          // Download video
          const videoId = uuid();
          const timestamp = new Date().toISOString().split('T')[0];
          const videosDir = path.join(__dirname, '../../../public/videos/social/tiktok', timestamp);
          await fs.mkdir(videosDir, { recursive: true });

          const filename = `${username}_${videoId}.mp4`;
          const filepath = path.join(videosDir, filename);

          console.log(`Downloading video ${i + 1}/${videoLinks.length}...`);

          const videoResponse = await axios({
            url: videoData.url,
            method: 'GET',
            responseType: 'arraybuffer',
            timeout: 60000,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
              'Referer': 'https://www.tiktok.com/'
            }
          });

          await fs.writeFile(filepath, videoResponse.data);
          console.log(`✓ Saved video: ${filename}`);

          // Download thumbnail
          let thumbnailPath = null;
          if (videoData.poster) {
            try {
              const thumbResponse = await axios({
                url: videoData.poster,
                method: 'GET',
                responseType: 'arraybuffer',
                timeout: 30000
              });
              
              const thumbFilename = `${username}_${videoId}-thumb.jpg`;
              thumbnailPath = path.join(videosDir, thumbFilename);
              await fs.writeFile(thumbnailPath, thumbResponse.data);
            } catch (thumbError) {
              console.warn('Failed to download thumbnail:', thumbError.message);
            }
          }

          // Extract caption
          const caption = await this.page.evaluate(() => {
            const captionEl = document.querySelector('[data-e2e="browse-video-desc"]') ||
                            document.querySelector('h1[data-e2e="browse-video-desc"]');
            return captionEl ? captionEl.innerText.trim() : '';
          });

          const title = caption.substring(0, 100) || `TikTok Video by @${username}`;

          // Save to database
          await db.run(`
            INSERT INTO videos (
              id, source, brand, platform, content_type,
              social_id, social_url, title, description,
              video_url, thumbnail_url, duration,
              view_count, like_count, comment_count,
              published_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            videoId,
            'social',
            brand,
            'tiktok',
            'video',
            videoId,
            videoUrl,
            title,
            caption,
            `/videos/social/tiktok/${timestamp}/${filename}`,
            thumbnailPath ? `/videos/social/tiktok/${timestamp}/${path.basename(thumbnailPath)}` : null,
            null,
            0,
            0,
            0,
            new Date().toISOString(),
            new Date().toISOString(),
            new Date().toISOString()
          ]);

          results.success++;
          results.videos.push({ id: videoId, title });

        } catch (error) {
          console.error(`Failed to process TikTok video ${i + 1}:`, error.message);
          results.failed++;
        }
      }

    } catch (error) {
      console.error('TikTok scraping error:', error);
      throw error;
    } finally {
      await this.closeBrowser();
    }

    return results;
  }
}
