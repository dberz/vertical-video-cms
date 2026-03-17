import { google } from 'googleapis';
import ytdl from 'ytdl-core';
import fs from 'fs/promises';
import { createWriteStream } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';
import db from '../../database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class YouTubeScraper {
  constructor() {
    if (process.env.YOUTUBE_API_KEY) {
      this.youtube = google.youtube({
        version: 'v3',
        auth: process.env.YOUTUBE_API_KEY
      });
    }
  }

  async scrapeChannel(channelId, brand = 'elle', limit = 5) {
    const results = {
      success: 0,
      failed: 0,
      videos: []
    };

    try {
      if (!this.youtube) {
        throw new Error('YouTube API key not configured. Set YOUTUBE_API_KEY in .env');
      }

      // Get channel uploads playlist ID
      const channelResponse = await this.youtube.channels.list({
        part: 'contentDetails',
        id: channelId
      });

      const uploadsPlaylistId = channelResponse.data.items?.[0]
        ?.contentDetails?.relatedPlaylists?.uploads;

      if (!uploadsPlaylistId) {
        throw new Error('Could not find uploads playlist for channel');
      }

      // Get recent videos
      const playlistResponse = await this.youtube.playlistItems.list({
        part: 'snippet',
        playlistId: uploadsPlaylistId,
        maxResults: limit
      });

      if (!playlistResponse.data.items || playlistResponse.data.items.length === 0) {
        throw new Error('No videos found in channel');
      }

      // Process videos sequentially to avoid overwhelming the system
      for (const item of playlistResponse.data.items) {
        try {
          const videoId = item.snippet.resourceId.videoId;
          
          // Get video details (including duration)
          const videoDetails = await this.youtube.videos.list({
            part: 'contentDetails,statistics,snippet',
            id: videoId
          });

          if (!videoDetails.data.items || videoDetails.data.items.length === 0) {
            results.failed++;
            continue;
          }

          const videoData = videoDetails.data.items[0];
          const duration = this.parseYouTubeDuration(videoData.contentDetails?.duration);

          // Check if it's a short (< 60 seconds and vertical)
          const isShort = duration < 60;
          
          const dbVideoId = uuid();
          const filename = `${dbVideoId}.mp4`;
          const videosDir = path.join(__dirname, '../../../public/videos/social/youtube');
          await fs.mkdir(videosDir, { recursive: true });
          const filepath = path.join(videosDir, filename);

          // Download video (lower quality for demo)
          const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
          
          await new Promise((resolve, reject) => {
            const stream = ytdl(videoUrl, { 
              quality: 'lowest',
              filter: 'videoandaudio'
            });
            
            const writeStream = createWriteStream(filepath);
            
            stream.pipe(writeStream);
            
            stream.on('error', (err) => {
              console.error('YouTube download error:', err);
              results.failed++;
              resolve(); // Continue to next video
            });
            
            writeStream.on('finish', async () => {
              try {
                // Use YouTube thumbnail
                const thumbnailUrl = item.snippet.thumbnails?.high?.url || 
                                   item.snippet.thumbnails?.default?.url;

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
                  dbVideoId,
                  'social',
                  brand,
                  'youtube',
                  isShort ? 'short' : 'video',
                  videoId,
                  videoUrl,
                  item.snippet.title,
                  item.snippet.description || '',
                  `/videos/social/youtube/${filename}`,
                  thumbnailUrl,
                  duration,
                  parseInt(videoData.statistics?.viewCount || 0),
                  parseInt(videoData.statistics?.likeCount || 0),
                  parseInt(videoData.statistics?.commentCount || 0),
                  item.snippet.publishedAt,
                  new Date().toISOString(),
                  new Date().toISOString()
                ]);

                results.success++;
                results.videos.push({ id: dbVideoId, title: item.snippet.title });
                resolve();
              } catch (dbError) {
                console.error('Database error:', dbError);
                results.failed++;
                resolve();
              }
            });
          });

        } catch (error) {
          console.error('Failed to process YouTube video:', error.message);
          results.failed++;
        }
      }

    } catch (error) {
      console.error('YouTube scraping error:', error);
      throw error;
    }

    return results;
  }

  parseYouTubeDuration(duration) {
    if (!duration) return 0;
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;
    const hours = parseInt(match[1] || 0);
    const minutes = parseInt(match[2] || 0);
    const seconds = parseInt(match[3] || 0);
    return hours * 3600 + minutes * 60 + seconds;
  }
}
