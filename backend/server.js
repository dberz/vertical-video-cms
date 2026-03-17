import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import scrapeRoutes from './routes/scrape.js';
import aiVideoRoutes from './routes/ai-video.js';
import videosRoutes from './routes/videos.js';
import playlistsRoutes from './routes/playlists.js';
import demoRoutes from './routes/demo.js';
import storageRoutes from './routes/storage.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware — set Private Network Access before cors() so preflight OPTIONS includes it
app.use((req, res, next) => {
  if (req.get('Access-Control-Request-Private-Network') === 'true') {
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
  next();
});
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Explicit preflight for bookmarklet: Instagram (public) -> localhost (Chrome Private Network Access)
app.options('/api/scrape/instagram-from-browser', (req, res) => {
  const origin = req.get('Origin') || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.get('Access-Control-Request-Private-Network') === 'true') {
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
  res.setHeader('Access-Control-Max-Age', '86400');
  res.sendStatus(204);
});

// Root — so visiting localhost:3001 shows something friendly instead of "Cannot GET /"
app.get('/', (req, res) => {
  res.type('html').send(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Vertical Video CMS API</title></head><body style="font-family:sans-serif;max-width:32rem;margin:2rem auto;padding:1rem;">' +
    '<h1>Backend is running</h1>' +
    '<p>API base: <a href="/api/health">/api/health</a></p>' +
    '<p>Frontend: <a href="http://localhost:3000">http://localhost:3000</a></p>' +
    '</body></html>'
  );
});

// Serve static files (videos)
app.use('/videos', express.static(path.join(__dirname, '../public/videos')));

// Serve widget files
app.use('/widgets', express.static(path.join(__dirname, '../public/widgets')));

// API Routes
app.use('/api/scrape', scrapeRoutes);
app.use('/api/ai-video', aiVideoRoutes);
app.use('/api/videos', videosRoutes);
app.use('/api/playlists', playlistsRoutes);
app.use('/api/demo', demoRoutes);
app.use('/api/storage', storageRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    instagramConfigured: !!(process.env.IG_USERNAME && process.env.IG_PASSWORD)
  });
});

// Error handling
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

// Allow long-running scrape/AI requests (browser + download can take 1–2 min)
server.timeout = 120000; // 2 minutes
server.keepAliveTimeout = 125000;
server.headersTimeout = 130000;
