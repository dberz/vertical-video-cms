import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'database.sqlite');

class Database {
  constructor() {
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
      } else {
        console.log('Connected to SQLite database');
        this.init();
      }
    });

    // Promisify methods
    this.run = promisify(this.db.run.bind(this.db));
    this.get = promisify(this.db.get.bind(this.db));
    this.all = promisify(this.db.all.bind(this.db));
  }

  async init() {
    // Videos table
    await this.run(`
      CREATE TABLE IF NOT EXISTS videos (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        brand TEXT NOT NULL,
        platform TEXT,
        content_type TEXT,
        social_id TEXT,
        social_url TEXT,
        article_url TEXT,
        script TEXT,
        title TEXT NOT NULL,
        description TEXT,
        video_url TEXT NOT NULL,
        thumbnail_url TEXT,
        duration INTEGER,
        width INTEGER DEFAULT 1080,
        height INTEGER DEFAULT 1920,
        view_count INTEGER DEFAULT 0,
        like_count INTEGER DEFAULT 0,
        comment_count INTEGER DEFAULT 0,
        status TEXT DEFAULT 'pending',
        disapproval_reason TEXT,
        published_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);

    // Playlists table
    await this.run(`
      CREATE TABLE IF NOT EXISTS playlists (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        brand TEXT NOT NULL,
        domain TEXT NOT NULL,
        targeting_type TEXT NOT NULL,
        targeting_values TEXT,
        status TEXT DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);

    // Playlist videos join table
    await this.run(`
      CREATE TABLE IF NOT EXISTS playlist_videos (
        id TEXT PRIMARY KEY,
        playlist_id TEXT NOT NULL,
        video_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
        FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
      )
    `);

    // Create indexes
    await this.run(`CREATE INDEX IF NOT EXISTS idx_videos_status ON videos(status)`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_videos_brand ON videos(brand)`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_videos_source ON videos(source)`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_videos_created ON videos(created_at DESC)`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_playlist_videos_playlist ON playlist_videos(playlist_id)`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_playlist_videos_position ON playlist_videos(playlist_id, position)`);

    console.log('Database schema initialized');
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

const db = new Database();
export default db;
