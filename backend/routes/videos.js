import express from 'express';
import db from '../database.js';

const router = express.Router();

// GET /api/videos - List all videos with filtering
router.get('/', async (req, res) => {
  try {
    const { brand, platform, source, status, search } = req.query;
    
    let query = 'SELECT * FROM videos WHERE 1=1';
    const params = [];
    
    if (brand) {
      query += ' AND brand = ?';
      params.push(brand);
    }
    if (platform) {
      query += ' AND platform = ?';
      params.push(platform);
    }
    if (source) {
      query += ' AND source = ?';
      params.push(source);
    }
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      query += ' AND (title LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const videos = await db.all(query, params);
    res.json(videos);
  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// GET /api/videos/:id - Get single video
router.get('/:id', async (req, res) => {
  try {
    const video = await db.get('SELECT * FROM videos WHERE id = ?', [req.params.id]);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    res.json(video);
  } catch (error) {
    console.error('Error fetching video:', error);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// PATCH /api/videos/:id - Update video metadata
router.patch('/:id', async (req, res) => {
  try {
    const { title, description } = req.body;
    
    await db.run(
      'UPDATE videos SET title = ?, description = ?, updated_at = ? WHERE id = ?',
      [title, description, new Date().toISOString(), req.params.id]
    );
    
    const video = await db.get('SELECT * FROM videos WHERE id = ?', [req.params.id]);
    res.json(video);
  } catch (error) {
    console.error('Error updating video:', error);
    res.status(500).json({ error: 'Failed to update video' });
  }
});

// PATCH /api/videos/:id/approve - Approve video
router.patch('/:id/approve', async (req, res) => {
  try {
    await db.run(
      'UPDATE videos SET status = ?, updated_at = ? WHERE id = ?',
      ['approved', new Date().toISOString(), req.params.id]
    );
    
    const video = await db.get('SELECT * FROM videos WHERE id = ?', [req.params.id]);
    res.json(video);
  } catch (error) {
    console.error('Error approving video:', error);
    res.status(500).json({ error: 'Failed to approve video' });
  }
});

// PATCH /api/videos/:id/disapprove - Disapprove video
router.patch('/:id/disapprove', async (req, res) => {
  try {
    const { reason } = req.body;
    
    await db.run(
      'UPDATE videos SET status = ?, disapproval_reason = ?, updated_at = ? WHERE id = ?',
      ['disapproved', reason || '', new Date().toISOString(), req.params.id]
    );
    
    const video = await db.get('SELECT * FROM videos WHERE id = ?', [req.params.id]);
    res.json(video);
  } catch (error) {
    console.error('Error disapproving video:', error);
    res.status(500).json({ error: 'Failed to disapprove video' });
  }
});

// DELETE /api/videos/:id - Delete video
router.delete('/:id', async (req, res) => {
  try {
    await db.run('DELETE FROM videos WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting video:', error);
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

export default router;
