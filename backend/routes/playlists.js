import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../database.js';

const router = express.Router();

// GET /api/playlists - List all playlists (most recently updated first for demo default)
router.get('/', async (req, res) => {
  try {
    const playlists = await db.all('SELECT * FROM playlists ORDER BY updated_at DESC, created_at DESC');
    res.json(playlists);
  } catch (error) {
    console.error('Error fetching playlists:', error);
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
});

// POST /api/playlists - Create playlist
router.post('/', async (req, res) => {
  try {
    const { name, description, brand, domain, targeting_type, targeting_values, video_ids } = req.body;
    
    if (!name || !brand || !domain || !targeting_type) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const playlistId = uuid();
    const now = new Date().toISOString();
    
    await db.run(`
      INSERT INTO playlists (
        id, name, description, brand, domain,
        targeting_type, targeting_values,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      playlistId, name, description || '', brand, domain,
      targeting_type, JSON.stringify(targeting_values || []),
      now, now
    ]);
    
    // Add videos to playlist
    if (video_ids && video_ids.length > 0) {
      for (let i = 0; i < video_ids.length; i++) {
        await db.run(`
          INSERT INTO playlist_videos (id, playlist_id, video_id, position, created_at)
          VALUES (?, ?, ?, ?, ?)
        `, [uuid(), playlistId, video_ids[i], i, now]);
      }
    }
    
    const playlist = await db.get('SELECT * FROM playlists WHERE id = ?', [playlistId]);
    res.json(playlist);
  } catch (error) {
    console.error('Error creating playlist:', error);
    res.status(500).json({ error: 'Failed to create playlist' });
  }
});

// GET /api/playlists/demo - Virtual "demo" playlist (recent videos)
router.get('/demo', async (_req, res) => {
  res.json({ id: 'demo', name: 'Recent videos', description: 'Latest vertical videos', brand: 'elle', domain: '*' });
});

// GET /api/playlists/demo/videos - Recent videos for demos when no playlists exist
router.get('/demo/videos', async (_req, res) => {
  try {
    const videos = await db.all(`
      SELECT * FROM videos ORDER BY created_at DESC LIMIT 30
    `);
    res.json(videos);
  } catch (error) {
    console.error('Error fetching demo videos:', error);
    res.status(500).json({ error: 'Failed to fetch demo videos' });
  }
});

// GET /api/playlists/:id - Get playlist
router.get('/:id', async (req, res) => {
  try {
    const playlist = await db.get('SELECT * FROM playlists WHERE id = ?', [req.params.id]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found' });
    }
    res.json(playlist);
  } catch (error) {
    console.error('Error fetching playlist:', error);
    res.status(500).json({ error: 'Failed to fetch playlist' });
  }
});

// GET /api/playlists/:id/videos - Get playlist videos in order (or demo = recent videos)
router.get('/:id/videos', async (req, res) => {
  try {
    if (req.params.id === 'demo') {
      const videos = await db.all(`SELECT * FROM videos ORDER BY created_at DESC LIMIT 30`);
      return res.json(videos);
    }
    const videos = await db.all(`
      SELECT v.* FROM videos v
      JOIN playlist_videos pv ON v.id = pv.video_id
      WHERE pv.playlist_id = ?
      ORDER BY pv.position ASC
    `, [req.params.id]);
    
    res.json(videos);
  } catch (error) {
    console.error('Error fetching playlist videos:', error);
    res.status(500).json({ error: 'Failed to fetch playlist videos' });
  }
});

// PATCH /api/playlists/:id - Update playlist
router.patch('/:id', async (req, res) => {
  try {
    const { name, description, targeting_type, targeting_values, video_ids } = req.body;
    
    await db.run(`
      UPDATE playlists
      SET name = ?, description = ?, targeting_type = ?,
          targeting_values = ?, updated_at = ?
      WHERE id = ?
    `, [
      name, description || '', targeting_type,
      JSON.stringify(targeting_values || []),
      new Date().toISOString(),
      req.params.id
    ]);
    
    // Update video order
    if (video_ids) {
      await db.run('DELETE FROM playlist_videos WHERE playlist_id = ?', [req.params.id]);
      
      for (let i = 0; i < video_ids.length; i++) {
        await db.run(`
          INSERT INTO playlist_videos (id, playlist_id, video_id, position, created_at)
          VALUES (?, ?, ?, ?, ?)
        `, [uuid(), req.params.id, video_ids[i], i, new Date().toISOString()]);
      }
    }
    
    const playlist = await db.get('SELECT * FROM playlists WHERE id = ?', [req.params.id]);
    res.json(playlist);
  } catch (error) {
    console.error('Error updating playlist:', error);
    res.status(500).json({ error: 'Failed to update playlist' });
  }
});

// DELETE /api/playlists/:id - Delete playlist
router.delete('/:id', async (req, res) => {
  try {
    await db.run('DELETE FROM playlists WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting playlist:', error);
    res.status(500).json({ error: 'Failed to delete playlist' });
  }
});

export default router;
