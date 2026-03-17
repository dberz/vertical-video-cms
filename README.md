# Vertical Video CMS - Hearst Magazines

A working prototype for a vertical video platform that ingests social media content, generates AI videos from articles, and serves them through embeddable widgets.

## Features

- **Social Media Scraping**: Manual trigger to scrape latest videos from Instagram, TikTok, and YouTube
- **AI Video Generation**: Generate vertical videos from article URLs (mock AI for demo)
- **CMS Video Library**: View, approve/disapprove, and manage all videos
- **Playlist Builder**: Create playlists with drag-drop reordering and targeting rules
- **Sticky Video Player**: Embeddable player widget with minimized/fullscreen modes
- **Carousel Widget**: Horizontal scrollable carousel for inline content

## GitHub & hosting

To save the project on GitHub and deploy it on a free host, see **[DEPLOYMENT.md](DEPLOYMENT.md)** for step-by-step instructions (GitHub push, Railway, Render, Vercel).

## Setup

### Prerequisites

- Node.js 18+ and npm
- FFmpeg installed on your system
- SQLite (included with Node.js)

### Installation

1. **Install dependencies:**

**Option 1: Quick install (recommended for demo):**
```bash
# Install backend dependencies (skips canvas compilation)
cd backend && npm install --ignore-scripts

# Install frontend dependencies
cd ../frontend && npm install

# Install root dev dependencies
cd .. && npm install concurrently --save-dev --ignore-scripts
```

**Option 2: Full install (if you need canvas support):**

First install system dependencies on macOS:
```bash
brew install pkg-config cairo pango libpng jpeg giflib librsvg
```

Then install npm packages:
```bash
npm run install:all
```

**Note:** The `canvas` package (used by some scraping libraries) requires system dependencies. For a quick demo, using `--ignore-scripts` is fine - the scrapers may have fallback behavior.

2. **Set up environment variables:**

The **backend** reads `.env` from the **backend** directory when you run the server from `backend/`. Create `backend/.env` (not in the repo root):

```env
PORT=3001
NODE_ENV=development
DATABASE_PATH=./database.sqlite

# Instagram (for URL/username scraping; optional)
IG_USERNAME=your_instagram_username
IG_PASSWORD=your_instagram_password

# YouTube API (optional)
YOUTUBE_API_KEY=your_youtube_api_key
```

For the **frontend**, create `frontend/.env.local` if needed: `NEXT_PUBLIC_API_URL=http://localhost:3001`

3. **Create necessary directories:**

```bash
mkdir -p public/videos/social/{instagram,tiktok,youtube}
mkdir -p public/videos/ai
mkdir -p temp
```

4. **Seed sample data (optional):**

```bash
cd backend
node scripts/seed.js
```

## Running the Application

### Quick Start (Recommended)

**IMPORTANT:** You need to run the backend server for the demo to work!

1. **Start Backend** (Terminal 1):
```bash
cd backend
npm run dev
```
You should see: `Backend server running on http://localhost:3001`

2. **Start Frontend** (Terminal 2 - new terminal window):
```bash
cd frontend
npm run dev
```
You should see: `Ready on http://localhost:3000`

3. **Add Demo Content:**
   - Go to http://localhost:3000/cms/social-ingest
   - Click **"➕ Add Demo Instagram Videos"** button (works without API setup!)
   - Videos appear instantly in the library

### Alternative: Run Both Together

```bash
npm run dev
```

This runs both servers concurrently, but you'll need to check both are working.

- Backend API: http://localhost:3001
- Frontend CMS: http://localhost:3000

## Usage

### Social Media Scraping

1. Navigate to `/cms/social-ingest`
2. Enter username/channel ID for each platform
3. Click "Scrape" buttons to download latest 5 videos
4. Videos appear in library with "pending" status

### AI Video Generation

1. Navigate to `/cms/ai-generator`
2. Enter an article URL
3. Click "Generate Video"
4. Wait for processing (scraping → script → voiceover → rendering)
5. Video appears in library

### Video Management

1. Navigate to `/cms/videos`
2. Filter by brand, platform, source, or status
3. Click video to preview and approve/disapprove
4. Edit metadata (title, description)

### Playlist Creation

1. Navigate to `/cms/playlists`
2. Click "Create Playlist"
3. Configure name, brand, domain, and targeting
4. Add approved videos via multi-select
5. Drag-drop to reorder videos
6. Save playlist

### Widget Integration

**Player Widget:**

```html
<div id="hearst-player" data-playlist-id="your-playlist-id"></div>
<script>
  window.HEARST_PLAYER_API_URL = 'http://localhost:3001';
</script>
<script src="http://localhost:3001/widgets/player.js"></script>
```

**Carousel Widget:**

```html
<div id="hearst-carousel" data-hearst-carousel data-playlist-id="your-playlist-id"></div>
<script>
  window.HEARST_CAROUSEL_API_URL = 'http://localhost:3001';
</script>
<script src="http://localhost:3001/widgets/carousel.js"></script>
```

## Project Structure

```
/
├── backend/              # Express API server
│   ├── routes/          # API route handlers
│   ├── services/        # Business logic (scrapers, generators)
│   ├── scripts/         # Utility scripts (seed, etc.)
│   └── server.js        # Server entry point
├── frontend/            # Next.js CMS
│   ├── app/            # Next.js app router pages
│   ├── components/     # React components
│   └── lib/            # API client utilities
├── public/             # Static files
│   ├── videos/         # Video storage
│   └── widgets/        # Embeddable widget files
└── README.md
```

## API Endpoints

### Scraping
- `POST /api/scrape/instagram` - Scrape Instagram user
- `POST /api/scrape/tiktok` - Scrape TikTok user
- `POST /api/scrape/youtube` - Scrape YouTube channel

### AI Video
- `POST /api/ai-video/generate` - Generate video from article URL

### Videos
- `GET /api/videos` - List videos (with filters)
- `GET /api/videos/:id` - Get single video
- `PATCH /api/videos/:id` - Update video metadata
- `PATCH /api/videos/:id/approve` - Approve video
- `PATCH /api/videos/:id/disapprove` - Disapprove video

### Playlists
- `GET /api/playlists` - List all playlists
- `POST /api/playlists` - Create playlist
- `GET /api/playlists/:id` - Get playlist
- `GET /api/playlists/:id/videos` - Get playlist videos
- `PATCH /api/playlists/:id` - Update playlist
- `DELETE /api/playlists/:id` - Delete playlist

## Demo Notes

- **Mock AI**: Current implementation uses template-based script generation and mock TTS. Replace with OpenAI API for production.
- **TikTok Scraping**: Basic implementation - may need specialized tools for production.
- **Video Storage**: Uses local filesystem. Migrate to S3/CloudFront for production.
- **Database**: SQLite for demo. Use PostgreSQL for production.

## Troubleshooting

**FFmpeg not found:**
- Install FFmpeg: `brew install ffmpeg` (Mac) or `apt-get install ffmpeg` (Linux)
- Ensure FFmpeg is in your PATH

**Instagram scraping fails:**
- Verify credentials in `backend/.env` (IG_USERNAME, IG_PASSWORD)
- See root **INSTAGRAM_SETUP.md**, **INSTAGRAM_TROUBLESHOOTING.md**, **INSTAGRAM_CHALLENGE_FIX.md** for challenges and verification

**Videos not playing:**
- Check that video files exist in `public/videos/`
- Verify API URL in frontend environment variables
- Check browser console for CORS errors

## Next Steps

- Integrate real OpenAI API for script generation and TTS
- Add video transcoding for multiple resolutions
- Implement proper TikTok scraping (use specialized service)
- Add authentication/authorization
- Deploy to production infrastructure
- Add analytics and monitoring

## Documentation

Full documentation (architecture, API, CMS guide, setup): **[backend/docs/README.md](backend/docs/README.md)**.

## License

Internal use only - Hearst Magazines
