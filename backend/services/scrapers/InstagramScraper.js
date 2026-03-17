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

export class InstagramScraper {
  constructor() {
    this.browser = null;
    this.page = null;
    this.userDataDir = path.join(__dirname, '../../../temp/instagram-browser');
  }

  // Helper method to add delays (mimics human behavior)
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async initBrowserForUrlDownload() {
    if (this.browser) return;
    const executablePath = getChromePath();
    const launchOptions = {
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--disable-software-rasterizer',
        '--disable-extensions',
        '--disable-background-networking',
        '--window-size=1920,1080'
      ]
    };
    if (executablePath) launchOptions.executablePath = executablePath;
    this.browser = await puppeteer.launch(launchOptions);
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1920, height: 1080 });
    await this.page.setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
  }

  async initBrowser() {
    if (this.browser) {
      return;
    }

    const executablePath = getChromePath();
    const launchOptions = {
      headless: 'new',
      userDataDir: this.userDataDir,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--disable-software-rasterizer',
        '--disable-extensions',
        '--disable-background-networking',
        '--window-size=1920,1080'
      ]
    };
    if (executablePath) {
      launchOptions.executablePath = executablePath;
    }
    this.browser = await puppeteer.launch(launchOptions);

    this.page = await this.browser.newPage();
    
    // Set realistic viewport and user agent
    await this.page.setViewport({ width: 1920, height: 1080 });
    await this.page.setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
  }

  async closeBrowser() {
    if (this.browser) {
      try {
        await this.browser.close();
      } catch (e) {
        // Ignore if browser already disconnected
      }
      this.browser = null;
      this.page = null;
    }
  }

  async login() {
    if (!process.env.IG_USERNAME || !process.env.IG_PASSWORD) {
      throw new Error('Instagram credentials not configured. Set IG_USERNAME and IG_PASSWORD in .env');
    }

    await this.initBrowser();

    // Navigate to Instagram login
    await this.page.goto('https://www.instagram.com/accounts/login/', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    // Wait for login form
    await this.page.waitForSelector('input[name="username"]', { timeout: 10000 });

    // Check if already logged in (cookies from previous session)
    const currentUrl = this.page.url();
    if (!currentUrl.includes('/accounts/login')) {
      console.log('Already logged in (using saved session)');
      return;
    }

    // Fill in credentials
    await this.page.type('input[name="username"]', process.env.IG_USERNAME, { delay: 100 });
    await this.delay(500);
    await this.page.type('input[name="password"]', process.env.IG_PASSWORD, { delay: 100 });
    await this.delay(1000);

    // Click login button
    await Promise.all([
      this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }),
      this.page.click('button[type="submit"]')
    ]);

    // Wait a bit for any redirects
    await this.delay(2000);

    // Check if login was successful or if challenge is required
    const url = this.page.url();
    
    if (url.includes('/accounts/login') || url.includes('/challenge')) {
      // Check for challenge/verification
      const challengeText = await this.page.evaluate(() => {
        return document.body.innerText;
      });

      if (challengeText.includes('challenge') || 
          challengeText.includes('verification') ||
          challengeText.includes('suspicious') ||
          url.includes('/challenge')) {
        throw new Error(
          `Instagram Challenge Required: Instagram is asking for verification.\n\n` +
          `STEP-BY-STEP FIX:\n` +
          `1. Open a web browser and go to: https://www.instagram.com\n` +
          `2. Log in with your account: ${process.env.IG_USERNAME}\n` +
          `3. Complete ALL security checks Instagram asks for\n` +
          `4. After completing verification, use Instagram normally for a few minutes\n` +
          `5. Wait 24-48 hours before trying to scrape again\n\n` +
          `The browser will save your session for future use.`
        );
      }

      throw new Error('Login failed. Please check your credentials.');
    }

    console.log('Successfully logged in to Instagram');
    
    // Save "Not Now" on save login info prompt if it appears
    try {
      await this.page.waitForSelector('button:has-text("Not Now")', { timeout: 3000 });
      await this.page.click('button:has-text("Not Now")');
      await this.delay(1000);
    } catch (e) {
      // Prompt didn't appear, that's fine
    }

    // Dismiss any other popups
    try {
      const notNowButton = await this.page.$('button:has-text("Not Now")');
      if (notNowButton) {
        await notNowButton.click();
        await this.delay(1000);
      }
    } catch (e) {
      // No popup
    }
  }

  async scrapeUser(username, brand = 'elle', limit = 5) {
    const results = {
      success: 0,
      failed: 0,
      videos: []
    };

    try {
      // Login first
      await this.login();

      // Navigate to user profile
      const profileUrl = `https://www.instagram.com/${username}/`;
      console.log(`Navigating to profile: ${profileUrl}`);
      
      await this.page.goto(profileUrl, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      await this.delay(2000);

      // Check if profile exists
      const profileNotFound = await this.page.evaluate(() => {
        return document.body.innerText.includes('Sorry, this page') ||
               document.body.innerText.includes('User not found') ||
               document.body.innerText.includes('not available');
      });

      if (profileNotFound) {
        throw new Error(`Instagram profile @${username} not found or is private.`);
      }

      // Check if account is private
      const isPrivate = await this.page.evaluate(() => {
        return document.body.innerText.includes('This Account is Private') ||
               document.body.innerText.includes('Follow to see their photos');
      });

      if (isPrivate) {
        throw new Error(
          `The Instagram account @${username} is private. ` +
          `You must follow this account with your logged-in account (${process.env.IG_USERNAME}) first. ` +
          `Go to ${profileUrl} and click "Follow", then try scraping again.`
        );
      }

      // Scroll to load more posts
      console.log('Loading posts...');
      for (let i = 0; i < 3; i++) {
        await this.page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
        await this.delay(2000);
      }

      // Extract post links (reels and videos)
      const postLinks = await this.page.evaluate(() => {
        const links = [];
        const articles = document.querySelectorAll('article a[href*="/p/"], article a[href*="/reel/"]');
        
        articles.forEach(link => {
          const href = link.getAttribute('href');
          if (href && (href.includes('/reel/') || href.includes('/p/'))) {
            links.push(href);
          }
        });

        return [...new Set(links)].slice(0, 20); // Get up to 20 posts
      });

      if (postLinks.length === 0) {
        throw new Error(`No posts found for @${username}. The account may be empty or private.`);
      }

      console.log(`Found ${postLinks.length} posts, filtering for videos...`);

      // Filter for video posts
      const videoPosts = [];
      for (const link of postLinks.slice(0, limit * 2)) { // Check more to find videos
        if (videoPosts.length >= limit) break;

        try {
          const fullUrl = link.startsWith('http') ? link : `https://www.instagram.com${link}`;
          await this.page.goto(fullUrl, { waitUntil: 'networkidle2', timeout: 15000 });
          await this.delay(1500);

          // Check if it's a video
          const isVideo = await this.page.evaluate(() => {
            return document.querySelector('video') !== null ||
                   document.querySelector('article video') !== null;
          });

          if (isVideo) {
            // Extract video URL - wait for video to load
            await this.page.waitForSelector('video', { timeout: 5000 }).catch(() => {});
            
            const videoData = await this.page.evaluate(() => {
              const video = document.querySelector('video');
              if (video) {
                // Try multiple sources
                const sources = video.querySelectorAll('source');
                let videoUrl = video.src;
                
                if (!videoUrl && sources.length > 0) {
                  videoUrl = sources[sources.length - 1].src; // Get highest quality
                }
                
                // If still no URL, try to get from video element attributes
                if (!videoUrl) {
                  videoUrl = video.getAttribute('src') || 
                            video.getAttribute('data-src') ||
                            video.currentSrc;
                }

                return {
                  url: videoUrl,
                  poster: video.poster || 
                         video.getAttribute('poster') ||
                         document.querySelector('img[alt*="Photo"]')?.src ||
                         null
                };
              }
              return null;
            });

            if (videoData && videoData.url && videoData.url.startsWith('http')) {
              videoPosts.push({
                url: fullUrl,
                videoUrl: videoData.url,
                thumbnailUrl: videoData.poster
              });
              console.log(`Found video: ${fullUrl}`);
            }
          }
        } catch (error) {
          console.warn(`Error checking post ${link}:`, error.message);
          continue;
        }
      }

      if (videoPosts.length === 0) {
        throw new Error(`No videos found for @${username}. Try a different account or check if the account has video content.`);
      }

      console.log(`Found ${videoPosts.length} videos, downloading...`);

      // Download videos
      for (let i = 0; i < videoPosts.length && i < limit; i++) {
        const post = videoPosts[i];
        
        try {
          if (i > 0) {
            await this.delay(3000); // Delay between downloads
          }

          // Download video
          const videoId = uuid();
          const timestamp = new Date().toISOString().split('T')[0];
          const videosDir = path.join(__dirname, '../../../public/videos/social/instagram', timestamp);
          await fs.mkdir(videosDir, { recursive: true });

          const filename = `${username}_${videoId}.mp4`;
          const filepath = path.join(videosDir, filename);

          console.log(`Downloading video ${i + 1}/${videoPosts.length}...`);

          // Download video file
          const videoResponse = await axios({
            url: post.videoUrl,
            method: 'GET',
            responseType: 'arraybuffer',
            timeout: 60000,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
            }
          });

          await fs.writeFile(filepath, videoResponse.data);
          console.log(`✓ Saved video: ${filename} (${(videoResponse.data.length / 1024 / 1024).toFixed(2)} MB)`);

          // Download thumbnail if available
          let thumbnailPath = null;
          if (post.thumbnailUrl) {
            try {
              const thumbResponse = await axios({
                url: post.thumbnailUrl,
                method: 'GET',
                responseType: 'arraybuffer',
                timeout: 30000
              });
              
              const thumbFilename = `${username}_${videoId}-thumb.jpg`;
              thumbnailPath = path.join(videosDir, thumbFilename);
              await fs.writeFile(thumbnailPath, thumbResponse.data);
              console.log(`✓ Saved thumbnail: ${thumbFilename}`);
            } catch (thumbError) {
              console.warn('Failed to download thumbnail:', thumbError.message);
            }
          }

          // Extract caption from the post page
          const caption = await this.page.evaluate(() => {
            const captionEl = document.querySelector('article h1') || 
                            document.querySelector('article span[dir="auto"]') ||
                            document.querySelector('article div[dir="auto"]');
            return captionEl ? captionEl.innerText.trim() : '';
          });

          const title = caption.substring(0, 100) || `${username} Instagram Video`;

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
            'instagram',
            'reel',
            videoId,
            post.url,
            title,
            caption,
            `/videos/social/instagram/${timestamp}/${filename}`,
            thumbnailPath ? `/videos/social/instagram/${timestamp}/${path.basename(thumbnailPath)}` : null,
            null, // Duration not available from scraping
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
          console.error(`Failed to process video ${i + 1}:`, error.message);
          results.failed++;
        }
      }

    } catch (error) {
      console.error('Instagram scraping error:', error);
      throw error;
    } finally {
      // Don't close browser - keep session alive for next time
      // await this.closeBrowser();
    }

    return results;
  }

  /** Unescape JSON string (e.g. \\u0026 -> &) */
  unescapeJsonUrl(str) {
    if (!str) return str;
    return String(str)
      .replace(/\\u0026/g, '&')
      .replace(/\\u003d/g, '=')
      .replace(/\\\//g, '/')
      .replace(/\\\\/g, '\\');
  }

  /**
   * Try to get video URL by fetching the page with axios (no browser).
   * Single fast attempt; returns null if we need the browser. Fails fast so
   * we can show "use bookmarklet" quickly.
   */
  async fetchVideoUrlWithoutBrowser(pageUrl) {
    try {
      const response = await axios.get(pageUrl, {
        timeout: 10000,
        maxRedirects: 5,
        headers: {
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Referer': 'https://www.instagram.com/',
          'sec-fetch-dest': 'document',
          'sec-fetch-mode': 'navigate',
          'sec-fetch-site': 'same-origin'
        }
      });

      const html = typeof response.data === 'string' ? response.data : '';
      const patterns = [
        /"video_url":"(https:\/\/[^"]+\.mp4[^"]*)"/,
        /"src":"(https:\/\/[^"]+cdninstagram[^"]+\.mp4[^"]*)"/,
        /content="(https:\/\/[^"]+cdninstagram[^"]+\.mp4[^"]*)".*property="og:video"/,
        /"url":"(https:\/\/[^"]+\.mp4[^"]*)"/
      ];

      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match && match[1]) {
          const videoUrl = match[1].replace(/\\u0026/g, '&').replace(/\\/g, '');
          if (videoUrl.includes('cdninstagram') || videoUrl.includes('fbcdn')) {
            console.log('✓ Found video URL without browser');
            return videoUrl;
          }
        }
      }

      console.log('✗ No video URL found in HTML - likely needs login');
      return null;
    } catch (error) {
      console.log('✗ No-browser fetch failed:', error.message);
      return null;
    }
  }

  async downloadFromUrl(videoUrl, brand = 'elle') {
    const results = {
      success: 0,
      failed: 0,
      videos: []
    };

    // Try no-browser fetch first (avoids Puppeteer/Chrome issues)
    const directVideoUrl = await this.fetchVideoUrlWithoutBrowser(videoUrl);
    if (directVideoUrl && directVideoUrl.startsWith('http')) {
      console.log('Got video URL without browser, downloading...');
      try {
        const videoId = uuid();
        const timestamp = new Date().toISOString().split('T')[0];
        const videosDir = path.join(__dirname, '../../../public/videos/social/instagram', timestamp);
        await fs.mkdir(videosDir, { recursive: true });
        const filename = `instagram_${videoId}.mp4`;
        const filepath = path.join(videosDir, filename);
        const videoResponse = await axios({
          url: directVideoUrl,
          method: 'GET',
          responseType: 'arraybuffer',
          timeout: 90000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
            'Referer': 'https://www.instagram.com/'
          }
        });
        await fs.writeFile(filepath, videoResponse.data);
        const title = 'Instagram Video';
        await db.run(`
          INSERT INTO videos (
            id, source, brand, platform, content_type,
            social_id, social_url, title, description,
            video_url, thumbnail_url, duration,
            view_count, like_count, comment_count,
            published_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          videoId, 'social', brand, 'instagram', 'reel',
          videoId, videoUrl, title, '',
          `/videos/social/instagram/${timestamp}/${filename}`, null, null,
          0, 0, 0,
          new Date().toISOString(), new Date().toISOString(), new Date().toISOString()
        ]);
        results.success = 1;
        results.videos.push({ id: videoId, title });
        return results;
      } catch (err) {
        console.warn('Direct download failed, falling back to browser:', err.message);
      }
    }

    const attempt = async () => {
      await this.initBrowserForUrlDownload();

      // Capture video URL from network requests (Instagram often doesn't set video.src)
      const capturedUrls = [];
      const captureVideoUrl = (url) => {
        if (!url || !url.startsWith('http')) return;
        const u = url.toLowerCase();
        const isCdn = u.includes('cdninstagram.com') || u.includes('fbcdn.net') || u.includes('cdn.fbcdn.net');
        const looksLikeVideo = u.includes('.mp4') || u.includes('/reel/') || u.includes('video') || u.includes('video_manifest') || u.includes('bytetocdn');
        if (isCdn && looksLikeVideo && !u.includes('.jpg') && !u.includes('.png') && !u.includes('thumbnail')) {
          if (!capturedUrls.includes(url)) capturedUrls.push(url);
        }
      };

      await this.page.setRequestInterception(true);
      this.page.on('request', (request) => {
        captureVideoUrl(request.url());
        request.continue();
      });
      this.page.on('response', async (response) => {
        captureVideoUrl(response.url());
      });

      console.log(`Opening Instagram URL: ${videoUrl}`);
      await this.page.goto(videoUrl, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      await this.delay(4000);

      // Try to get video URL from embedded JSON (Instagram stores it in script tags)
      const jsonVideoUrl = await this.page.evaluate(() => {
        const scripts = document.querySelectorAll('script[type="application/json"]');
        for (const script of scripts) {
          try {
            const data = JSON.parse(script.textContent);
            const findVideoUrl = (obj) => {
              if (!obj) return null;
              if (typeof obj.video_url === 'string' && obj.video_url.startsWith('http')) return obj.video_url;
              if (typeof obj.videoUrl === 'string' && obj.videoUrl.startsWith('http')) return obj.videoUrl;
              if (obj.video_versions && Array.isArray(obj.video_versions) && obj.video_versions[0]?.url) return obj.video_versions[0].url;
              if (obj.video && obj.video.url) return obj.video.url;
              for (const key of Object.keys(obj)) {
                const found = findVideoUrl(obj[key]);
                if (found) return found;
              }
              return null;
            };
            const url = findVideoUrl(data);
            if (url) return url;
          } catch (e) {}
        }
        return null;
      });
      if (jsonVideoUrl && !capturedUrls.includes(jsonVideoUrl)) capturedUrls.push(jsonVideoUrl);

      // Also try to get from video element
      const videoData = await this.page.evaluate(() => {
        const video = document.querySelector('video');
        if (!video) return null;
        const sources = video.querySelectorAll('source');
        let url = video.src || video.currentSrc;
        if (!url && sources.length > 0) url = sources[sources.length - 1].src;
        if (!url) url = video.getAttribute('src') || video.getAttribute('data-src');
        const poster = video.poster || video.getAttribute('poster') || null;
        return { url: url || null, poster };
      });

      // Prefer: 1) video element src, 2) URL from page JSON, 3) captured network URL
      let finalVideoUrl = null;
      if (videoData?.url && (videoData.url.startsWith('http://') || videoData.url.startsWith('https://')) && !videoData.url.startsWith('blob:')) {
        finalVideoUrl = videoData.url;
      }
      if (!finalVideoUrl && jsonVideoUrl) {
        finalVideoUrl = jsonVideoUrl;
      }
      if (!finalVideoUrl && capturedUrls.length > 0) {
        finalVideoUrl = capturedUrls.find((u) => u.includes('.mp4')) || capturedUrls[capturedUrls.length - 1];
      }

      await this.page.setRequestInterception(false);

      if (!finalVideoUrl || !finalVideoUrl.startsWith('http')) {
        throw new Error('Could not extract video URL from Instagram post. The page may require login or the post may be unavailable.');
      }

      const videoDataForDownload = {
        url: finalVideoUrl,
        poster: videoData?.poster || null
      };

      // Extract caption (before we might have navigated)
      const caption = await this.page.evaluate(() => {
        const captionEl = document.querySelector('article h1') || 
                        document.querySelector('article span[dir="auto"]') ||
                        document.querySelector('article div[dir="auto"]');
        return captionEl ? captionEl.innerText.trim() : '';
      });

      // Download video
      const videoId = uuid();
      const timestamp = new Date().toISOString().split('T')[0];
      const videosDir = path.join(__dirname, '../../../public/videos/social/instagram', timestamp);
      await fs.mkdir(videosDir, { recursive: true });

      const filename = `instagram_${videoId}.mp4`;
      const filepath = path.join(videosDir, filename);

      console.log('Downloading video...');
      let videoResponse;
      try {
        videoResponse = await axios({
          url: videoDataForDownload.url,
          method: 'GET',
          responseType: 'arraybuffer',
          timeout: 90000,
          maxRedirects: 5,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': 'https://www.instagram.com/'
          }
        });
      } catch (downloadErr) {
        if (downloadErr.code === 'ECONNRESET' || downloadErr.message?.includes('socket hang up')) {
          throw new Error('Video download was interrupted. Try again.');
        }
        throw downloadErr;
      }

      await fs.writeFile(filepath, videoResponse.data);
      console.log(`✓ Saved video: ${filename}`);

      // Download thumbnail
      let thumbnailPath = null;
      if (videoDataForDownload.poster) {
        try {
          const thumbResponse = await axios({
            url: videoDataForDownload.poster,
            method: 'GET',
            responseType: 'arraybuffer',
            timeout: 30000
          });
          
          const thumbFilename = `instagram_${videoId}-thumb.jpg`;
          thumbnailPath = path.join(videosDir, thumbFilename);
          await fs.writeFile(thumbnailPath, thumbResponse.data);
        } catch (thumbError) {
          console.warn('Failed to download thumbnail:', thumbError.message);
        }
      }

      const title = caption.substring(0, 100) || 'Instagram Video';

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
        'instagram',
        'reel',
        videoId,
        videoUrl,
        title,
        caption,
        `/videos/social/instagram/${timestamp}/${filename}`,
        thumbnailPath ? `/videos/social/instagram/${timestamp}/${path.basename(thumbnailPath)}` : null,
        null,
        0,
        0,
        0,
        new Date().toISOString(),
        new Date().toISOString(),
        new Date().toISOString()
      ]);

      results.success = 1;
      results.videos.push({ id: videoId, title });
    };

    try {
      await attempt();
    } catch (error) {
      const err = error?.error ?? error;
      const msg = String(err?.message ?? error?.message ?? '');
      const code = err?.code ?? error?.code;
      const isConnectionLost = code === 'ECONNRESET' || msg.includes('socket hang up') || msg.includes('Target closed');
      if (isConnectionLost) {
        await this.closeBrowser();
        console.log('Retrying after browser disconnect...');
        try {
          await attempt();
        } catch (retryErr) {
          const re = retryErr?.error ?? retryErr;
          console.error('Instagram download error (after retry):', re?.message ?? retryErr);
          throw new Error(
            'Browser connection failed (Chrome disconnected). ' +
            'Try again in a moment; if it keeps failing, install Google Chrome from https://www.google.com/chrome/ or use another machine. ' +
            'The no-browser fallback was already attempted for this URL.'
          );
        }
      } else {
        console.error('Instagram download error:', error);
        throw error;
      }
    } finally {
      await this.closeBrowser();
    }

    return results;
  }
}
