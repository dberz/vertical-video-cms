import db from '../database.js';
import { v4 as uuid } from 'uuid';

async function seed() {
  console.log('Seeding database with sample data...');

  const now = new Date().toISOString();

  // Create sample videos
  const sampleVideos = [
    {
      id: uuid(),
      source: 'social',
      brand: 'elle',
      platform: 'instagram',
      content_type: 'reel',
      title: 'Fashion Week Highlights',
      description: 'Best moments from Fashion Week 2024',
      video_url: '/videos/social/instagram/sample1.mp4',
      thumbnail_url: '/videos/social/instagram/sample1-thumb.jpg',
      duration: 30,
      status: 'approved',
      created_at: now,
      updated_at: now
    },
    {
      id: uuid(),
      source: 'social',
      brand: 'elle',
      platform: 'tiktok',
      content_type: 'video',
      title: 'Beauty Tips for Summer',
      description: 'Quick beauty tips for the summer season',
      video_url: '/videos/social/tiktok/sample2.mp4',
      thumbnail_url: '/videos/social/tiktok/sample2-thumb.jpg',
      duration: 45,
      status: 'approved',
      created_at: now,
      updated_at: now
    },
    {
      id: uuid(),
      source: 'ai',
      brand: 'elle',
      title: 'The Latest Fashion Trends',
      description: 'AI-generated video about current fashion trends',
      video_url: '/videos/ai/sample3.mp4',
      thumbnail_url: '/videos/ai/sample3-thumb.jpg',
      duration: 60,
      status: 'approved',
      created_at: now,
      updated_at: now
    }
  ];

  for (const video of sampleVideos) {
    try {
      await db.run(`
        INSERT INTO videos (
          id, source, brand, platform, content_type, title, description,
          video_url, thumbnail_url, duration, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        video.id,
        video.source,
        video.brand,
        video.platform || null,
        video.content_type || null,
        video.title,
        video.description,
        video.video_url,
        video.thumbnail_url,
        video.duration,
        video.status,
        video.created_at,
        video.updated_at
      ]);
      console.log(`Created video: ${video.title}`);
    } catch (error) {
      console.error(`Error creating video ${video.title}:`, error);
    }
  }

  // Create sample playlist
  const playlistId = uuid();
  try {
    await db.run(`
      INSERT INTO playlists (
        id, name, description, brand, domain,
        targeting_type, targeting_values, status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      playlistId,
      'Fashion Highlights',
      'Best fashion content from Elle',
      'elle',
      'elle.com',
      'section',
      JSON.stringify(['/fashion']),
      'active',
      now,
      now
    ]);

    // Add videos to playlist
    if (sampleVideos.length > 0) {
      for (let i = 0; i < sampleVideos.length; i++) {
        await db.run(`
          INSERT INTO playlist_videos (id, playlist_id, video_id, position, created_at)
          VALUES (?, ?, ?, ?, ?)
        `, [uuid(), playlistId, sampleVideos[i].id, i, now]);
      }
    }

    console.log(`Created playlist: Fashion Highlights (ID: ${playlistId})`);
  } catch (error) {
    console.error('Error creating playlist:', error);
  }

  console.log('Seeding complete!');
  process.exit(0);
}

seed().catch(error => {
  console.error('Seeding failed:', error);
  process.exit(1);
});
