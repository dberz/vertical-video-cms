# Getting Started

Quick start guide to get the Vertical Video CMS (Hearst Magazines) running locally.

---

## Prerequisites

### Required Software
- **Node.js**: v18 or higher
- **npm**: v9 or higher
- **FFmpeg**: Required for AI video processing (see [FFMPEG_INSTALL.md](../../FFMPEG_INSTALL.md) for install steps)
- **Git**: For version control

### Optional (for production-like setup)
- **PostgreSQL**: For production database (SQLite used for demo)
- **Redis**: For job queues (in-memory used for demo)
- **Chrome/Chromium**: For Instagram scraping (optional)

---

## Quick Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Vertical-Video-CMS
```

(Or open the project in your editor; the folder may be named differently.)

### 2. Install Dependencies

For the fastest demo setup, see the root [README.md](../../README.md) **Installation** section: it recommends `npm install --ignore-scripts` in the backend to skip optional native builds (e.g. canvas). Full install is also supported.

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

From the repo root you can also run `npm run install:all` (or use the root README’s quick install).

### 3. Install FFmpeg

FFmpeg is required for AI video generation. See **[FFMPEG_INSTALL.md](../../FFMPEG_INSTALL.md)** (in the repo root) for detailed steps (macOS Homebrew, direct download, etc.).

**Verify installation:**
```bash
ffmpeg -version
```

### 4. Set Up Environment Variables

Create `backend/.env` (the backend loads `.env` from the backend directory when you run the server from `backend/`):

```bash
cd backend
# If you have a template:
cp .env.example .env
```

Edit `backend/.env` with your values:

```env
# Server
NODE_ENV=development
PORT=3001

# Database (SQLite for demo)
DATABASE_PATH=./database.sqlite

# OpenAI (for AI video generation - if using)
# OPENAI_API_KEY=sk-your-key-here

# Instagram (optional - for URL/username scraping)
# IG_USERNAME=your_instagram_username
# IG_PASSWORD=your_instagram_password

# YouTube (optional)
# YOUTUBE_API_KEY=your-youtube-api-key
```

**Frontend:** Create `frontend/.env.local` if needed:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 5. Database

The SQLite database and tables are **created automatically** when the backend starts. No separate init command is required.

### 6. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Or from the repo root: `npm run dev` runs both concurrently.

### 7. Access the Application

- **CMS**: http://localhost:3000
- **API**: http://localhost:3001
- **API Health Check**: http://localhost:3001/api/health

---

## First Steps: Demo Path (No API Keys)

The fastest way to see the CMS in action without configuring Instagram, YouTube, or OpenAI:

1. **Start both servers** (see step 6 above).
2. Open http://localhost:3000/cms/social-ingest
3. Click **"Add Demo Instagram Videos"** (and optionally **"Add Demo TikTok Videos"**). Videos are added instantly.
4. Go to **Video Library** (http://localhost:3000/cms/videos), open a video, and click **Approve**.
5. Go to **Playlists**, create a playlist, add approved videos, and save.
6. View the player at http://localhost:3000/demo/player (or carousel at http://localhost:3000/demo/carousel).

For the shortest version of this flow, see root **[START_HERE.md](../../START_HERE.md)**.

---

## First Steps: Full Workflow

### 1. Test the CMS

1. Open http://localhost:3000
2. Navigate to "Video Library" (or add demo videos first; see Demo Path above)
3. Go to "Social Ingest" for bookmarklet and URL scraping

### 2. Test AI Video Generation

1. Navigate to "AI Video Generator"
2. Enter an article URL (e.g., from elle.com)
3. Click "Generate Video"
4. Wait for generation (timing depends on pipeline)
5. Video appears in library with status "Pending"

(Requires FFmpeg; see [FFMPEG_INSTALL.md](../../FFMPEG_INSTALL.md).)

### 3. Test Bookmarklet (Instagram)

1. Go to "Social Ingest"
2. Drag the "Send to CMS" bookmarklet to your bookmarks bar
3. Open any Instagram reel in your browser (while logged in)
4. Click the bookmarklet
5. Video should appear in the CMS

### 4. Approve Videos

1. Go to "Video Library"
2. Click on a video to preview
3. Click "Approve"
4. Video status changes to "Approved"

### 5. Create a Playlist

1. Navigate to "Playlists"
2. Click "Create Playlist"
3. Enter name and description
4. Select brand and targeting
5. Add approved videos
6. Drag to reorder
7. Save playlist

### 6. Preview Widgets

1. Go to **Demo** pages: http://localhost:3000/demo (then "View Article Demo" for player, or "View Carousel Demo")
2. Or open http://localhost:3000/demo/player and http://localhost:3000/demo/carousel directly
3. Use a playlist that has approved videos to see the sticky player and carousel

---

## Project Structure

```
Vertical-Video-CMS/          # (or your repo folder name)
├── backend/
│   ├── routes/             # API endpoints (scrape, ai-video, videos, playlists, demo, storage)
│   ├── services/           # Business logic
│   │   ├── scrapers/       # Instagram, TikTok, YouTube
│   │   └── AIVideoGenerator.js, ArticleScraper.js
│   ├── lib/                # e.g. ffmpeg.js
│   ├── middleware/
│   ├── scripts/            # seed.js, etc.
│   ├── database.js         # SQLite connection (auto-inits tables)
│   ├── server.js           # Express app
│   └── package.json
│
├── frontend/
│   ├── app/
│   │   ├── cms/            # videos, playlists, social-ingest, ai-generator, advertising, carousel-config, settings
│   │   ├── demo/           # demo, player, carousel
│   │   ├── page.tsx
│   │   └── layout.tsx
│   ├── components/
│   └── package.json
│
├── public/
│   ├── videos/             # Video storage (social/instagram, etc., ai)
│   └── widgets/            # Embeddable widget files (player.js, carousel.js, CSS)
│
└── backend/docs/           # This documentation
```

Widget files live in `public/widgets/` and are served by the backend at `/widgets` (e.g. http://localhost:3001/widgets/player.js).

---

## Development Workflow

### Making Changes

1. **Backend**: Edit files in `backend/`; restart or rely on manual restart (no built-in auto-reload in default script).
2. **Frontend**: Edit files in `frontend/`; Next.js hot reloads.
3. **Widgets**: Edit files in `public/widgets/`; refresh the page that embeds them.

### Database

The backend creates the SQLite file and tables on first run. To start with a clean database:

```bash
cd backend
rm -f database.sqlite
# Restart the backend; it will recreate the database and tables
```

There are no `db:init` or `db:reset` npm scripts; the schema is initialized in code when the backend starts.

### Adding Sample Data

```bash
cd backend
npm run seed
```

Or use the **Add Demo Instagram Videos** / **Add Demo TikTok Videos** buttons on the Social Ingest page.

---

## Common Commands

### Backend

```bash
npm run dev          # Start dev server
npm start            # Start production server
npm run seed         # Add sample data
```

### Frontend

```bash
npm run dev          # Next.js dev server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
```

---

## Troubleshooting

### Backend won't start

**Error: "Cannot find module"**
```bash
cd backend
npm install
```

**Error: "Port 3001 already in use"**
```bash
lsof -ti:3001 | xargs kill -9
# Or set PORT=3002 in backend/.env
```

### Frontend won't start

**Error: "Cannot connect to API"**
- Ensure the backend is running on port 3001
- Check `NEXT_PUBLIC_API_URL` in `frontend/.env.local`

### FFmpeg not found

- Install FFmpeg (see [FFMPEG_INSTALL.md](../../FFMPEG_INSTALL.md))
- Verify: `ffmpeg -version`

### Database errors

**"Database locked" or "SQLITE_BUSY"**
- Restart the backend and avoid multiple processes writing to the same DB

**Start fresh:** Delete `backend/database.sqlite` and restart the backend.

### Video generation fails

- Ensure FFmpeg is installed and on your PATH
- Check backend logs for errors

### Instagram scraping fails

- For URL/username scraping, set `IG_USERNAME` and `IG_PASSWORD` in `backend/.env`
- Instagram may require verification; see **[INSTAGRAM_TROUBLESHOOTING.md](../../INSTAGRAM_TROUBLESHOOTING.md)** and **[INSTAGRAM_CHALLENGE_FIX.md](../../INSTAGRAM_CHALLENGE_FIX.md)** (in repo root)

---

## Next Steps

1. **Instagram**: [INSTAGRAM_SETUP.md](../../INSTAGRAM_SETUP.md) (root)
2. **Architecture**: [ARCHITECTURE.md](./ARCHITECTURE.md)
3. **API**: [API_REFERENCE.md](./API_REFERENCE.md)
4. **CMS usage**: [CMS_USER_GUIDE.md](./CMS_USER_GUIDE.md)

---

## Need Help?

- **CMS**: [CMS_USER_GUIDE.md](./CMS_USER_GUIDE.md)
- **API**: [API_REFERENCE.md](./API_REFERENCE.md)
- **Quick demo**: [START_HERE.md](../../START_HERE.md) (root)
- **Instagram**: [INSTAGRAM_TROUBLESHOOTING.md](../../INSTAGRAM_TROUBLESHOOTING.md), [INSTAGRAM_CHALLENGE_FIX.md](../../INSTAGRAM_CHALLENGE_FIX.md) (root)
