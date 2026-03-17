import express from 'express';
import { AIVideoGenerator } from '../services/AIVideoGenerator.js';

const router = express.Router();

function writeProgress(res, data) {
  res.write(JSON.stringify(data) + '\n');
}

router.post('/generate', async (req, res) => {
  try {
    const { url, brand, targetDurationSeconds = 15, stream: useStream = false } = req.body;
    
    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'URL is required'
      });
    }
    
    const generator = new AIVideoGenerator();
    
    if (useStream) {
      res.setHeader('Content-Type', 'application/x-ndjson');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      
      const onProgress = (event) => {
        try {
          writeProgress(res, event);
          if (res.flush) res.flush();
        } catch (_) {}
      };
      
      const result = await generator.generateFromURL(url, brand || 'elle', {
        targetDurationSeconds: Math.max(5, Math.min(120, Number(targetDurationSeconds) || 15)),
        onProgress
      });
      writeProgress(res, { ...result, step: 'done' });
      return res.end();
    }
    
    const result = await generator.generateFromURL(url, brand || 'elle', {
      targetDurationSeconds: Math.max(5, Math.min(120, Number(targetDurationSeconds) || 15))
    });
    res.json(result);
    
  } catch (error) {
    console.error('AI generation failed:', error);
    if (res.headersSent) {
      try {
        writeProgress(res, { step: 'error', error: error.message });
        res.end();
      } catch (_) {}
    } else {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
});

export default router;
