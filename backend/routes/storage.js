import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// GET /api/storage/stats - Get storage statistics
router.get('/stats', async (req, res) => {
  try {
    const videosBaseDir = path.join(__dirname, '../../public/videos');
    const stats = {
      totalVideos: 0,
      totalSize: 0,
      byPlatform: {},
      byDate: {}
    };

    const platforms = ['instagram', 'tiktok', 'youtube', 'ai'];
    
    for (const platform of platforms) {
      const platformDir = path.join(videosBaseDir, 'social', platform);
      try {
        const entries = await fs.readdir(platformDir, { withFileTypes: true });
        let platformVideos = 0;
        let platformSize = 0;
        
        for (const entry of entries) {
          if (entry.isDirectory()) {
            // Date-organized directory
            const dateDir = path.join(platformDir, entry.name);
            const files = await fs.readdir(dateDir);
            const videoFiles = files.filter(f => f.endsWith('.mp4'));
            platformVideos += videoFiles.length;
            
            // Calculate size
            for (const file of files) {
              try {
                const filePath = path.join(dateDir, file);
                const stat = await fs.stat(filePath);
                platformSize += stat.size;
                stats.totalSize += stat.size;
              } catch (err) {
                // Skip if file doesn't exist
              }
            }
            
            // Track by date
            if (!stats.byDate[entry.name]) {
              stats.byDate[entry.name] = { videos: 0, size: 0 };
            }
            stats.byDate[entry.name].videos += videoFiles.length;
          } else if (entry.isFile() && entry.name.endsWith('.mp4')) {
            // Legacy: files directly in platform directory
            platformVideos++;
            try {
              const filePath = path.join(platformDir, entry.name);
              const stat = await fs.stat(filePath);
              platformSize += stat.size;
              stats.totalSize += stat.size;
            } catch (err) {
              // Skip if file doesn't exist
            }
          }
        }
        
        stats.byPlatform[platform] = {
          videos: platformVideos,
          size: platformSize,
          sizeFormatted: formatBytes(platformSize)
        };
        stats.totalVideos += platformVideos;
      } catch (err) {
        // Platform directory doesn't exist yet
        stats.byPlatform[platform] = { videos: 0, size: 0, sizeFormatted: '0 B' };
      }
    }

    // Format total size
    stats.totalSizeFormatted = formatBytes(stats.totalSize);
    
    // Format date stats
    for (const date in stats.byDate) {
      stats.byDate[date].sizeFormatted = formatBytes(stats.byDate[date].size);
    }

    res.json({
      success: true,
      ...stats
    });
  } catch (error) {
    console.error('Error getting storage stats:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /api/storage/list - List stored videos
router.get('/list', async (req, res) => {
  try {
    const { platform, date } = req.query;
    const videosBaseDir = path.join(__dirname, '../../public/videos');
    
    let searchDir;
    if (platform && date) {
      searchDir = path.join(videosBaseDir, 'social', platform, date);
    } else if (platform) {
      searchDir = path.join(videosBaseDir, 'social', platform);
    } else {
      searchDir = path.join(videosBaseDir, 'social');
    }

    const videos = [];
    
    try {
      const entries = await fs.readdir(searchDir, { withFileTypes: true });
      
      for (const entry of entries) {
        if (entry.isFile() && entry.name.endsWith('.mp4')) {
          try {
            const filePath = path.join(searchDir, entry.name);
            const stat = await fs.stat(filePath);
            videos.push({
              filename: entry.name,
              path: filePath.replace(path.join(__dirname, '../../public'), ''),
              size: stat.size,
              sizeFormatted: formatBytes(stat.size),
              created: stat.birthtime,
              modified: stat.mtime
            });
          } catch (err) {
            // Skip if can't read file
          }
        }
      }
    } catch (err) {
      // Directory doesn't exist
    }

    res.json({
      success: true,
      videos,
      count: videos.length
    });
  } catch (error) {
    console.error('Error listing videos:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

export default router;
