import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../database.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// POST /api/demo/add-instagram-videos - Add demo Instagram videos
router.post('/add-instagram-videos', async (req, res) => {
  try {
    const { brand = 'elle', count = 5 } = req.body;
    
    const videosDir = path.join(__dirname, '../../public/videos/social/instagram');
    await fs.mkdir(videosDir, { recursive: true });
    
    const sampleVideos = [
      {
        title: 'Fashion Week Runway Highlights',
        description: 'The best looks from New York Fashion Week 2024. See the trends that will define the season.',
        duration: 45,
        view_count: 125000,
        like_count: 8500,
        comment_count: 320
      },
      {
        title: 'Summer Beauty Essentials',
        description: 'Must-have beauty products for the summer season. From SPF to hydrating serums.',
        duration: 30,
        view_count: 98000,
        like_count: 6200,
        comment_count: 245
      },
      {
        title: 'Street Style Inspiration',
        description: 'Trending street style looks from fashion week. Real style from real people.',
        duration: 60,
        view_count: 156000,
        like_count: 11200,
        comment_count: 480
      },
      {
        title: 'Celebrity Red Carpet Moments',
        description: 'The most stunning celebrity looks from recent events. A-list style at its finest.',
        duration: 40,
        view_count: 203000,
        like_count: 15200,
        comment_count: 620
      },
      {
        title: 'Sustainable Fashion Brands',
        description: 'Discover eco-friendly fashion brands making a difference. Style meets sustainability.',
        duration: 50,
        view_count: 87000,
        like_count: 5400,
        comment_count: 190
      }
    ];

    const results = {
      success: 0,
      failed: 0,
      videos: []
    };

    for (let i = 0; i < Math.min(count, sampleVideos.length); i++) {
      try {
        const videoData = sampleVideos[i];
        const videoId = uuid();
        const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        const demoDir = path.join(videosDir, timestamp);
        await fs.mkdir(demoDir, { recursive: true });
        
        const filename = `demo_${videoId}.mp4`;
        const thumbnailFilename = `demo_${videoId}-thumb.jpg`;
        const filepath = path.join(demoDir, filename);
        const thumbnailPath = path.join(demoDir, thumbnailFilename);

        // Create placeholder video file for demo
        // Note: These are placeholders - in production you'd have actual video files
        const placeholderVideo = Buffer.from('DEMO_PLACEHOLDER_VIDEO_FILE');
        await fs.writeFile(filepath, placeholderVideo, { flag: 'w' });
        
        // Create placeholder thumbnail
        const placeholderThumb = Buffer.from('DEMO_PLACEHOLDER_THUMBNAIL');
        await fs.writeFile(thumbnailPath, placeholderThumb, { flag: 'w' });
        
        console.log(`✓ Created demo video: ${filename} in ${timestamp}/`);

        const now = new Date().toISOString();
        const publishedAt = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString();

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
          `demo_${videoId}`,
          `https://www.instagram.com/reel/demo_${videoId}/`,
          videoData.title,
          videoData.description,
            `/videos/social/instagram/${timestamp}/${filename}`,
            `/videos/social/instagram/${timestamp}/${thumbnailFilename}`,
          videoData.duration,
          videoData.view_count,
          videoData.like_count,
          videoData.comment_count,
          publishedAt,
          now,
          now
        ]);

        results.success++;
        results.videos.push({ id: videoId, title: videoData.title });

      } catch (error) {
        console.error('Failed to create demo video:', error);
        results.failed++;
      }
    }

    res.json({
      success: true,
      message: `Added ${results.success} demo Instagram videos`,
      ...results
    });

  } catch (error) {
    console.error('Error adding demo videos:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/demo/add-tiktok-videos - Add demo TikTok videos
router.post('/add-tiktok-videos', async (req, res) => {
  try {
    const { brand = 'elle', count = 5 } = req.body;
    
    const videosDir = path.join(__dirname, '../../public/videos/social/tiktok');
    await fs.mkdir(videosDir, { recursive: true });
    
    const sampleVideos = [
      {
        title: 'Quick Fashion Tips',
        description: 'Fast fashion tips you need to know',
        duration: 30,
        view_count: 45000,
        like_count: 3200,
        comment_count: 120
      },
      {
        title: 'Beauty Hacks',
        description: 'Game-changing beauty hacks',
        duration: 25,
        view_count: 67000,
        like_count: 4800,
        comment_count: 195
      },
      {
        title: 'Style Transformation',
        description: 'Before and after style makeover',
        duration: 45,
        view_count: 89000,
        like_count: 7200,
        comment_count: 280
      }
    ];

    const results = {
      success: 0,
      failed: 0,
      videos: []
    };

    for (let i = 0; i < Math.min(count, sampleVideos.length); i++) {
      try {
        const videoData = sampleVideos[i];
        const videoId = uuid();
        const filename = `${videoId}.mp4`;
        const thumbnailFilename = `${videoId}-thumb.jpg`;
        const filepath = path.join(videosDir, filename);
        const thumbnailPath = path.join(videosDir, thumbnailFilename);

        await fs.writeFile(filepath, Buffer.from(''), { flag: 'w' });
        await fs.writeFile(thumbnailPath, Buffer.from(''), { flag: 'w' });

        const now = new Date().toISOString();
        const publishedAt = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString();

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
          `demo_${videoId}`,
          `https://www.tiktok.com/@${brand}/video/demo_${videoId}`,
          videoData.title,
          videoData.description,
          `/videos/social/tiktok/${filename}`,
          `/videos/social/tiktok/${thumbnailFilename}`,
          videoData.duration,
          videoData.view_count,
          videoData.like_count,
          videoData.comment_count,
          publishedAt,
          now,
          now
        ]);

        results.success++;
        results.videos.push({ id: videoId, title: videoData.title });

      } catch (error) {
        console.error('Failed to create demo video:', error);
        results.failed++;
      }
    }

    res.json({
      success: true,
      message: `Added ${results.success} demo TikTok videos`,
      ...results
    });

  } catch (error) {
    console.error('Error adding demo videos:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
