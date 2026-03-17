import express from 'express';
import axios from 'axios';
import multer from 'multer';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';
import ffmpeg from 'fluent-ffmpeg';
import { findFfmpeg } from '../lib/ffmpeg.js';
import { InstagramScraper } from '../services/scrapers/InstagramScraper.js';
import { TikTokScraper } from '../services/scrapers/TikTokScraper.js';
import { YouTubeScraper } from '../services/scrapers/YouTubeScraper.js';
import db from '../database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, _file, cb) => { cb(null, true); }
});

/** Extract one frame as thumbnail (requires ffmpeg). Returns thumbnail path or null. */
function generateThumbnail(videoPath, videoId, outDir) {
  const paths = findFfmpeg();
  if (paths) {
    ffmpeg.setFfmpegPath(paths.ffmpegPath);
    ffmpeg.setFfprobePath(paths.ffprobePath);
  }
  return new Promise((resolve) => {
    const thumbName = `instagram_${videoId}_thumb.jpg`;
    ffmpeg(videoPath)
      .screenshots({ timestamps: [1], filename: thumbName, folder: outDir })
      .on('end', () => resolve(`/videos/social/instagram/${path.basename(outDir)}/${thumbName}`))
      .on('error', () => resolve(null));
  });
}

// GET /api/scrape/instagram-from-browser — show help when someone opens this URL in the browser (e.g. wrong bookmark)
router.get('/instagram-from-browser', (_req, res) => {
  res.status(405).set('Content-Type', 'text/html').send(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Send to CMS</title></head><body style="font-family:sans-serif;max-width:520px;margin:2rem auto;padding:1rem;">' +
    '<h1>This isn’t the bookmark</h1>' +
    '<p>This URL only accepts <strong>POST</strong> requests from the <strong>Send to CMS</strong> bookmarklet.</p>' +
    '<p>If you were trying to add the bookmarklet:</p>' +
    '<ol><li>Go to your CMS <strong>Social Ingest</strong> page.</li>' +
    '<li>Under Instagram, click <strong>Copy bookmarklet</strong> (or right‑click the pink “Send to CMS” link → Copy link address).</li>' +
    '<li>Create a new bookmark and paste that as the URL. The link must start with <code>javascript:</code>.</li>' +
    '<li>Use the bookmark when you’re on an Instagram reel page.</li></ol>' +
    '</body></html>'
  );
});

// POST /api/scrape/instagram-from-browser
// Client (bookmarklet) sends the direct video URL from the page; we just download and store. No Puppeteer.
router.post('/instagram-from-browser', async (req, res) => {
  try {
    const { videoUrl: rawVideoUrl, pageUrl, brand: rawBrand, title: customTitle } = req.body || {};
    const videoUrl = typeof rawVideoUrl === 'string' ? rawVideoUrl.trim() : '';
    const brand = (rawBrand && String(rawBrand).trim()) || 'elle';

    if (!videoUrl || !videoUrl.startsWith('http')) {
      return res.status(400).json({ success: false, error: 'videoUrl is required and must be an HTTP(S) URL' });
    }
    const lower = videoUrl.toLowerCase();
    const allowed =
      lower.includes('cdninstagram.com') ||
      lower.includes('fbcdn.net') ||
      lower.includes('cdn.fbcdn.net') ||
      lower.includes('instagram');
    if (!allowed) {
      return res.status(400).json({
        success: false,
        error: 'videoUrl must be from Instagram (e.g. cdninstagram.com or fbcdn.net)'
      });
    }

    const videoId = uuid();
    const timestamp = new Date().toISOString().split('T')[0];
    const publicDir = path.join(__dirname, '../../public/videos/social/instagram', timestamp);
    await fs.mkdir(publicDir, { recursive: true });
    const filename = `instagram_${videoId}.mp4`;
    const filepath = path.join(publicDir, filename);

    const videoResponse = await axios({
      url: videoUrl,
      method: 'GET',
      responseType: 'arraybuffer',
      timeout: 90000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://www.instagram.com/'
      }
    });
    await fs.writeFile(filepath, videoResponse.data);

    const title = (customTitle && String(customTitle).trim()) || 'Instagram Video';
    const socialUrl = (pageUrl && String(pageUrl).trim()) || videoUrl;

    await db.run(
      `INSERT INTO videos (
        id, source, brand, platform, content_type,
        social_id, social_url, title, description,
        video_url, thumbnail_url, duration,
        view_count, like_count, comment_count,
        published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        videoId, 'social', brand, 'instagram', 'reel',
        videoId, socialUrl, title, '',
        `/videos/social/instagram/${timestamp}/${filename}`, null, null,
        0, 0, 0,
        new Date().toISOString(), new Date().toISOString(), new Date().toISOString()
      ]
    );

    return res.json({
      success: true,
      failed: 0,
      videos: [{ id: videoId, title }],
      message: 'Video added to library!'
    });
  } catch (error) {
    console.error('Instagram from-browser ingest failed:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: error.message || 'Download or save failed'
      });
    }
  }
});

// POST /api/scrape/instagram-upload — upload a video file (no scraping).
router.post('/instagram-upload', (req, res, next) => {
  upload.single('video')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 500MB).' : (err.message || 'Upload rejected.');
      return res.status(400).json({ success: false, error: msg });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, error: 'No file received. Choose a video file and click Upload.' });
    }
    const brand = (req.body?.brand && String(req.body.brand).trim()) || 'elle';
    const videoId = uuid();
    const timestamp = new Date().toISOString().split('T')[0];
    const publicDir = path.join(__dirname, '../../public/videos/social/instagram', timestamp);
    await fs.mkdir(publicDir, { recursive: true });
    const ext = /\.(mp4|mov|webm|m4v|mkv)$/i.test(req.file.originalname || '') ? path.extname(req.file.originalname).toLowerCase() : '.mp4';
    const filename = `instagram_${videoId}${ext}`;
    const filepath = path.join(publicDir, filename);
    await fs.writeFile(filepath, req.file.buffer);
    console.log('Upload saved:', filename);
    let thumbnailUrl = null;
    try {
      const relThumb = await generateThumbnail(filepath, videoId, publicDir);
      if (relThumb) thumbnailUrl = relThumb;
    } catch (e) {
      // no ffmpeg or failed; leave thumbnail null
    }
    const socialUrl = (req.body?.pageUrl && String(req.body.pageUrl).trim()) || '';
    const title = (req.body?.title && String(req.body.title).trim()) || 'Instagram Video';
    await db.run(
      `INSERT INTO videos (
        id, source, brand, platform, content_type,
        social_id, social_url, title, description,
        video_url, thumbnail_url, duration,
        view_count, like_count, comment_count,
        published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        videoId, 'social', brand, 'instagram', 'reel',
        videoId, socialUrl || '', title, '',
        `/videos/social/instagram/${timestamp}/${filename}`, thumbnailUrl, null,
        0, 0, 0,
        new Date().toISOString(), new Date().toISOString(), new Date().toISOString()
      ]
    );
    return res.json({
      success: true,
      failed: 0,
      videos: [{ id: videoId, title }],
      message: 'Video added to library!'
    });
  } catch (error) {
    console.error('Instagram upload failed:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: error.message || 'Upload failed' });
    }
  }
});

// POST /api/scrape/instagram
router.post('/instagram', async (req, res) => {
  try {
    const body = req.body || {};
    const rawUsername = body.username;
    const rawVideoUrl = body.videoUrl;
    const brand = body.brand || 'elle';
    const videoUrl = typeof rawVideoUrl === 'string' ? rawVideoUrl.trim() : '';
    const username = typeof rawUsername === 'string' ? rawUsername.trim() : '';

    // Treat as URL if either field looks like an Instagram reel/post URL (/reel/, /reels/, or /p/)
    const urlCandidate = (videoUrl || username || '').trim();
    const lower = urlCandidate.toLowerCase();
    const isReel = lower.includes('/reel');   // matches /reel/ and /reels/
    const isPost = lower.includes('/p/');
    const hasInstagram = lower.includes('instagram.com');
    const looksLikeUrl = urlCandidate.length > 0 && hasInstagram && (isReel || isPost);

    if (looksLikeUrl) {
      let urlToUse = /^https?:\/\//i.test(urlCandidate) ? urlCandidate : `https://${urlCandidate}`;
      // Instagram accepts both /reel/ and /reels/; normalize to /reel/ for consistency
      urlToUse = urlToUse.replace(/\/reels\//i, '/reel/');
      const scraper = new InstagramScraper();
      const results = await scraper.downloadFromUrl(urlToUse, brand);
      
      res.json({
        success: true,
        ...results
      });
      return;
    }
    
    // Otherwise, scrape by username (need a non-URL username)
    if (!username) {
      return res.status(400).json({
        success: false,
        error: 'Paste an Instagram reel/post URL (https://www.instagram.com/reel/... or /reels/... or /p/...) or enter a username'
      });
    }
    
    // Check if Instagram credentials are configured
    if (!process.env.IG_USERNAME || !process.env.IG_PASSWORD) {
      return res.status(400).json({
        success: false,
        error: 'Instagram credentials not configured. Set IG_USERNAME and IG_PASSWORD in backend/.env file'
      });
    }
    
    const scraper = new InstagramScraper();
    const results = await scraper.scrapeUser(username, brand, 5);
    
    res.json({
      success: true,
      ...results
    });
  } catch (error) {
    console.error('Instagram scrape failed:', error);
    if (res.headersSent) return;

    const errMsg = error.message || '';
    let statusCode = 500;
    let errorMessage = 'Instagram scraping failed';
    let userMessage = null;

    if (errMsg.includes('ECONNRESET') || errMsg.includes('socket hang up') || errMsg.includes('Target closed')) {
      statusCode = 503;
      errorMessage = 'Browser connection failed';
      userMessage = 'The scraper lost connection. This usually means Chrome crashed or Instagram is blocking automated access. Please use the bookmarklet instead.';
    } else if (errMsg.includes('Chrome') || errMsg.includes('browser') || errMsg.includes('Browser')) {
      statusCode = 500;
      errorMessage = 'Browser not available';
      userMessage = 'Chrome/Chromium is not installed or not accessible. Please use the bookmarklet method instead.';
    } else if (errMsg.includes('Could not extract video URL') || errMsg.includes('extract video')) {
      statusCode = 422;
      errorMessage = 'Video extraction failed';
      userMessage = 'Could not find the video in the Instagram page. The post might be private, deleted, or require login. Try using the bookmarklet while logged into Instagram.';
    } else if (errMsg.includes('403') || errMsg.includes('Forbidden')) {
      statusCode = 403;
      errorMessage = 'Access denied';
      userMessage = 'Instagram blocked the download. The video might be private or region-restricted. Use the bookmarklet instead.';
    } else if (errMsg.includes('timeout') || errMsg.includes('ETIMEDOUT')) {
      statusCode = 504;
      errorMessage = 'Request timeout';
      userMessage = 'The request took too long. Instagram might be slow or blocking automated requests. Try again or use the bookmarklet.';
    } else if (errMsg.includes('login') || errMsg.includes('challenge') || errMsg.includes('Challenge')) {
      statusCode = 401;
      errorMessage = 'Login required';
      userMessage = 'Instagram is asking for login or verification. Please use the bookmarklet while logged into Instagram in your browser.';
    }

    res.status(statusCode).json({
      success: false,
      error: errorMessage,
      message: userMessage || errorMessage,
      ...(process.env.NODE_ENV === 'development' && { details: errMsg })
    });
  }
});

// POST /api/scrape/tiktok
router.post('/tiktok', async (req, res) => {
  try {
    const { username, brand } = req.body;
    
    if (!username) {
      return res.status(400).json({
        success: false,
        error: 'Username is required'
      });
    }
    
    const scraper = new TikTokScraper();
    const results = await scraper.scrapeUser(username, brand || 'elle', 5);
    
    res.json({
      success: true,
      ...results
    });
  } catch (error) {
    console.error('TikTok scrape failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/scrape/youtube
router.post('/youtube', async (req, res) => {
  try {
    const { channelId, brand } = req.body;
    
    if (!channelId) {
      return res.status(400).json({
        success: false,
        error: 'Channel ID is required'
      });
    }
    
    const scraper = new YouTubeScraper();
    const results = await scraper.scrapeChannel(channelId, brand || 'elle', 5);
    
    res.json({
      success: true,
      ...results
    });
  } catch (error) {
    console.error('YouTube scrape failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
