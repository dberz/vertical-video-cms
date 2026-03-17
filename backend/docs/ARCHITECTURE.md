# Architecture

System architecture and design decisions for the Vertical Video CMS (Hearst Magazines).

---

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    External Content Sources                      │
│  Instagram │ TikTok │ YouTube │ Elle.com │ HarpersBazaar.com   │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Content Ingestion Layer                       │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │ Social Scrapers │  │  Article Scraper │  │  Manual Upload  │ │
│  │  - Instagram    │  │  - Puppeteer     │  │  - File Upload  │ │
│  │  - TikTok       │  │  - URL Parser    │  │  - Metadata     │ │
│  │  - YouTube      │  │                  │  │                 │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Processing Layer                              │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              AI Video Generation Pipeline                    ││
│  │  1. Article scrape (text + images)                          ││
│  │  2. Caption chunks from article text                        ││
│  │  3. FFmpeg Video Composition (images + captions + audio)   ││
│  │  4. (Planned: OpenAI GPT-4 script + TTS)                   ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Storage Layer                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Database   │  │ Video Files  │  │  Thumbnails  │          │
│  │   (SQLite)   │  │ (/public/    │  │ (/public/    │          │
│  │              │  │  videos/)    │  │  videos/)    │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Application Layer                             │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                   Backend API (Express)                      ││
│  │  /api/videos  /api/playlists  /api/scrape  /api/ai-video   ││
│  └─────────────────────────────────────────────────────────────┘│
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                  CMS Frontend (Next.js)                      ││
│  │  Video Library │ Playlists │ Social Ingest │ AI Generator  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Distribution Layer                            │
│  ┌──────────────────────┐  ┌──────────────────────┐            │
│  │  Sticky Video Player │  │  Carousel Widget     │            │
│  │  (Vanilla JS)        │  │  (Vanilla JS)        │            │
│  └──────────────────────┘  └──────────────────────┘            │
└─────────────────────────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    End Users                                     │
│              Elle.com & HarpersBazaar.com Readers                │
└─────────────────────────────────────────────────────────────────┘
```

---

## Core Components

### 1. Content Ingestion Layer

#### Social Media Scrapers

**Purpose**: Pull videos from brand social accounts

**Components**:
- `InstagramScraper.js`: Bookmarklet-based + optional URL scraping
- `TikTokScraper.js`: TikTok video downloader
- `YouTubeScraper.js`: YouTube Data API integration

**Flow**:
1. User triggers scrape (manual button in CMS)
2. Scraper fetches video metadata and download URLs
3. Videos downloaded to local storage
4. Metadata saved to database with status="pending"

**Key Design Decisions**:
- **Bookmarklet First**: Most reliable method, runs in user's logged-in browser
- **No Automated Scheduling (Demo)**: Manual triggers for demo, can add cron later
- **Graceful Fallbacks**: If URL scraping fails, suggest bookmarklet

#### AI Video Generator

**Purpose**: Create vertical videos from article content

**Components**:
- `ArticleScraper.js`: Extract text and images from article URLs
- `AIVideoGenerator.js`: Orchestrate pipeline (caption chunks, FFmpeg composition)

**Current flow**:
1. User enters article URL
2. Scrape article (text + images)
3. Build caption chunks from article text (no external LLM in current implementation)
4. Download images; pair with caption segments
5. Compose video with FFmpeg (Ken Burns on images, burned-in captions, audio)
6. Save to storage with status="pending"

**Planned**: OpenAI GPT-4 for script generation and TTS for voiceover can be added; pipeline already supports script + audio input.

**Key Design Decisions**:
- **Manual URL Entry**: Editor control over which articles get videos
- **Synchronous Processing**: Simple for demo; no job queue
- **Burned-in Captions**: Better compatibility than subtitle tracks
- **FFmpeg + Sharp**: Used for composition and thumbnails

---

### 2. Storage Layer

#### Database (SQLite → PostgreSQL)

**Schema**:

```sql
-- Videos (social + AI-generated)
videos
  - id (TEXT PK)
  - source (TEXT: 'social' | 'ai')
  - brand (TEXT: 'elle' | 'harpersbazaar')
  - platform (TEXT: 'instagram' | 'tiktok' | 'youtube' | NULL)
  - content_type (TEXT: 'reel' | 'story' | 'video' | 'short' | NULL)
  - social_id (TEXT: original platform ID)
  - social_url (TEXT: link to original)
  - article_url (TEXT: source article for AI videos)
  - script (TEXT: GPT-generated script)
  - title (TEXT)
  - description (TEXT)
  - video_url (TEXT: path to file)
  - thumbnail_url (TEXT: path to thumbnail)
  - duration (INTEGER: seconds)
  - width (INTEGER, default 1080), height (INTEGER, default 1920)
  - view_count, like_count, comment_count (INTEGER)
  - status (TEXT: 'pending' | 'approved' | 'disapproved')
  - disapproval_reason (TEXT)
  - published_at, created_at, updated_at (TEXT: ISO dates)

-- Playlists
playlists
  - id (TEXT PK)
  - name (TEXT)
  - description (TEXT)
  - brand (TEXT)
  - domain (TEXT: 'elle.com' | 'harpersbazaar.com')
  - targeting_type (TEXT: 'url' | 'category' | 'section' | 'all')
  - targeting_values (TEXT: JSON array)
  - status (TEXT: 'active' | 'inactive')
  - created_at, updated_at (TEXT)

-- Playlist Videos (join table)
playlist_videos
  - id (TEXT PK)
  - playlist_id (TEXT FK → playlists)
  - video_id (TEXT FK → videos)
  - position (INTEGER: display order)
  - created_at (TEXT)
```

**Indexes**:
- `idx_videos_status` on videos(status)
- `idx_videos_brand` on videos(brand)
- `idx_videos_source` on videos(source)
- `idx_videos_created` on videos(created_at DESC)
- `idx_playlist_videos_playlist` on playlist_videos(playlist_id)

**Key Design Decisions**:
- **Single Videos Table**: Social + AI videos together (filtered by `source`)
- **Flexible Metadata**: `social_id`, `article_url`, etc. are nullable
- **Text IDs**: UUIDs as strings for better debugging
- **ISO Date Strings**: SQLite doesn't have native date type
- **JSON in TEXT**: `targeting_values` stored as JSON string

#### File Storage

**Demo Setup** (widget files live in `public/widgets/`, served at `/widgets`):
```
public/
  videos/
    social/
      instagram/
        [{date}/]   # optional date subdirs
        {uuid}.mp4
        {uuid}-thumb.jpg
      tiktok/
        {uuid}.mp4
        {uuid}-thumb.jpg
      youtube/
        {uuid}.mp4
        {uuid}-thumb.jpg
    ai/
      {uuid}.mp4
      {uuid}-thumb.jpg
```

**Production Setup** (Future):
- S3 or Cloudflare R2
- CloudFront/Cloudflare CDN
- Organized by date: `videos/2024/01/15/{uuid}.mp4`

**Key Design Decisions**:
- **Local Storage for Demo**: Simple, no AWS setup needed
- **Served via Express Static**: `app.use('/videos', express.static('public/videos'))`
- **Separate Directories**: Easy to manage, clear separation

---

### 3. Application Layer

#### Backend API (Express)

**Endpoints**:

```javascript
// Health
GET    /api/health                      // API health check

// Social Media Scraping
GET    /api/scrape/instagram-from-browser // Bookmarklet script (HTML/JS)
POST   /api/scrape/instagram-from-browser // Receive from bookmarklet
POST   /api/scrape/instagram             // Scrape Instagram by URL/username
POST   /api/scrape/instagram-upload      // Manual upload (multipart)
POST   /api/scrape/tiktok                // Scrape TikTok
POST   /api/scrape/youtube               // Scrape YouTube

// Demo (add seed videos without scraping)
POST   /api/demo/add-instagram-videos    // Add demo Instagram videos
POST   /api/demo/add-tiktok-videos        // Add demo TikTok videos

// Storage (CMS / admin)
GET    /api/storage/stats                // Storage statistics
GET    /api/storage/list                 // List stored files

// AI Video Generation
POST   /api/ai-video/generate             // Generate from article URL

// Videos
GET    /api/videos                      // List all videos (with filters)
GET    /api/videos/:id                  // Get single video
PATCH  /api/videos/:id                  // Update video metadata
PATCH  /api/videos/:id/approve          // Approve video
PATCH  /api/videos/:id/disapprove       // Disapprove video
DELETE /api/videos/:id                  // Delete video

// Playlists
GET    /api/playlists                   // List all playlists
GET    /api/playlists/demo              // Demo playlist (for widget preview)
GET    /api/playlists/demo/videos       // Demo playlist videos
GET    /api/playlists/:id               // Get playlist
GET    /api/playlists/:id/videos        // Get playlist videos (ordered)
POST   /api/playlists                   // Create playlist
PATCH  /api/playlists/:id               // Update playlist
DELETE /api/playlists/:id               // Delete playlist
```

**Middleware**:
- `cors()`: Allow frontend origin
- `express.json()`: Parse JSON bodies
- `express.static()`: Serve video files
- Error handling middleware

**Key Design Decisions**:
- **RESTful Design**: Standard HTTP methods, predictable URLs
- **No Authentication (Demo)**: Add JWT/sessions for production
- **Synchronous Processing**: No job queue for demo simplicity
- **Error Responses**: Consistent `{ success: false, error: "..." }` format

#### CMS Frontend (Next.js)

**Pages**:
```
/                           # Home
/cms/videos                 # Video Library
/cms/playlists              # Playlist Manager (create/edit in-page)
/cms/social-ingest          # Social Media Ingest
/cms/ai-generator           # AI Video Generator
/cms/advertising            # Advertising (future)
/cms/carousel-config        # Carousel configuration
/cms/settings               # Settings
/demo                       # Demo index (links to player + carousel)
/demo/player                # Sticky player widget preview
/demo/carousel              # Carousel widget preview
```

**Key Components**:
```typescript
// components/VideoCard.tsx - Video thumbnail, title, metadata; approve/disapprove; click to preview
// components/VideoFilters.tsx - Filters (brand, platform, source, status) and search
// components/VideoPreviewModal.tsx - Full-screen preview, metadata sidebar, edit form, approve/disapprove
// components/PlaylistBuilder.tsx - Drag-drop video list, video selector, targeting configuration
// components/GlobalNav.tsx - CMS navigation
```
(The Video Library is implemented by the videos page and these components; there is no separate VideoLibrary.tsx.)

**State Management**:
- React Context for global state (user, settings)
- Local state for component-specific data
- No Redux/MobX needed for demo

**Key Design Decisions**:
- **App Router**: Next.js 14+ features
- **Server Components**: Where possible for performance
- **Client Components**: For interactivity (forms, modals)
- **Tailwind + shadcn/ui**: Fast development, professional look
- **No Authentication UI**: Demo assumes trusted access

---

### 4. Distribution Layer

#### Sticky Video Player Widget

**Architecture** (widget files live in `public/widgets/`; backend serves them at `/widgets`, e.g. `http://localhost:3001/widgets/player.js`):
```javascript
// public/widgets/player.js (Vanilla JS)
class HeartVideoPlayer {
  constructor(config) {
    this.playlistId = config.playlistId;
    this.brand = config.brand;
    this.state = {
      isMinimized: true,
      currentIndex: 0,
      playlist: []
    };
  }
  
  async init() {
    await this.fetchPlaylist();
    this.render();
    this.attachEvents();
    this.setupAutoplay();
  }
  
  render() { /* DOM manipulation */ }
  expand() { /* Go fullscreen */ }
  minimize() { /* Return to corner */ }
  next() { /* Next video */ }
  prev() { /* Previous video */ }
}

// Usage (script loaded from backend):
<div id="hearst-player" data-playlist-id="abc123"></div>
<script src="http://localhost:3001/widgets/player.js"></script>
```

**Features**:
- Self-contained (no dependencies)
- Small bundle size (~15-20KB gzipped)
- Responsive (mobile + desktop)
- Swipe gestures (mobile)
- Keyboard controls (desktop)
- Intersection observer for autoplay

**Key Design Decisions**:
- **Vanilla JS**: No React/Vue to keep size small
- **ES6+**: Modern syntax, compiled by build step
- **CSS-in-JS**: Inline styles or single external stylesheet
- **API Calls**: Fetch playlist from backend on init
- **Position**: `position: fixed; bottom: 20px; left: 20px; z-index: 9999;`

#### Carousel Widget

**Architecture**:
```javascript
// public/widgets/carousel.js (Vanilla JS)
class HeartVideoCarousel {
  constructor(config) {
    this.playlistId = config.playlistId;
    this.containerId = config.containerId;
  }
  
  async init() {
    await this.fetchVideos();
    this.render();
    this.setupScrolling();
    this.setupAutoplay();
  }
  
  render() { /* Create carousel HTML */ }
  setupAutoplay() { /* Intersection observer */ }
}

// Usage (script loaded from backend):
<div id="carousel-1" data-playlist-id="abc123"></div>
<script src="http://localhost:3001/widgets/carousel.js"></script>
```

**Features**:
- Horizontal scroll
- 3 items visible
- Auto-play on scroll into view
- Click to expand or link to article
- Touch-friendly

**Key Design Decisions**:
- **CSS Grid/Flexbox**: For responsive layout
- **Intersection Observer**: Efficient autoplay detection
- **Lazy Loading**: Videos load as needed
- **Lightweight**: ~10KB gzipped

---

## Data Flow Examples

### Social Video Ingestion (Bookmarklet)

```
1. User opens Instagram reel in browser (logged in)
   ↓
2. Clicks "Send to CMS" bookmarklet
   ↓
3. Bookmarklet extracts video CDN URL from page DOM
   ↓
4. Bookmarklet sends POST to /api/scrape/instagram-from-browser
   ↓
5. Backend downloads video from CDN URL
   ↓
6. Backend saves file to /public/videos/social/instagram/
   ↓
7. Backend creates database record (status=pending)
   ↓
8. Backend returns success response
   ↓
9. User sees "Video sent to CMS!" alert
   ↓
10. Video appears in CMS Video Library
```

### AI Video Generation

```
1. Editor enters article URL in CMS
   ↓
2. Frontend sends POST to /api/ai-video/generate
   ↓
3. Backend scrapes article:
   - Extract title, text, images
   ↓
4. Backend builds caption chunks from article text
   ↓
5. (Planned: GPT-4 script + OpenAI TTS voiceover)
   ↓
6. Backend generates caption timing / SRT:
   - Timed text segments
   ↓
7. Backend calls FFmpeg:
   - Scale/crop images to 9:16
   - Apply ken burns effects
   - Overlay captions with styling
   - Add audio track
   - Output to /public/videos/ai/{uuid}.mp4
   ↓
8. Backend generates thumbnail (FFmpeg screenshot)
   ↓
9. Backend saves database record (status=pending)
   ↓
10. Backend returns success with video ID
   ↓
11. Video appears in CMS Video Library
```

### Video Approval & Playlist Assignment

```
1. Editor opens Video Library in CMS
   ↓
2. Clicks on video to preview
   ↓
3. Clicks "Approve" button
   ↓
4. Frontend sends PATCH to /api/videos/:id/approve
   ↓
5. Backend updates status='approved'
   ↓
6. Editor navigates to Playlists
   ↓
7. Creates new playlist (or edits existing)
   ↓
8. Searches approved videos
   ↓
9. Selects videos and adds to playlist
   ↓
10. Drags to reorder (updates position field)
   ↓
11. Saves playlist
   ↓
12. Videos now available in widgets for that playlist
```

### Widget Display on Article Page

```
1. Article page loads (elle.com/fashion/article-123)
   ↓
2. Widget script loads from CDN
   ↓
3. Widget reads data-playlist-id attribute
   ↓
4. Widget calls GET /api/playlists/{id}/videos
   ↓
5. Backend checks playlist targeting:
   - Current URL matches targeting rules?
   ↓
6. Backend returns ordered list of approved videos
   ↓
7. Widget renders:
   - Player: minimized, first video queued
   - Carousel: 3 videos visible
   ↓
8. User scrolls, player in view:
   - Intersection observer triggers autoplay (muted)
   ↓
9. User clicks player:
   - Expands to fullscreen
   - Unmutes audio
   - Shows video title + "Read article" link
   ↓
10. User swipes up:
   - Advances to next video in playlist
   - Continues playback
```

---

## Technology Choices

### Why SQLite (for now)?

**Pros**:
- Zero configuration
- Single file database
- Perfect for demo/prototype
- Fast enough for < 10,000 videos

**Cons**:
- No concurrent writes
- Limited scalability
- No replication

**Migration Path**: PostgreSQL for production, same schema

### Why Express (not NestJS)?

**Pros**:
- Simple, minimal boilerplate
- Fast to prototype
- Huge ecosystem
- Team familiarity

**Cons**:
- Less structure than NestJS
- More manual setup

**Decision**: Start simple, can refactor later

### Why Next.js App Router?

**Pros**:
- Server components = better performance
- Built-in API routes (if needed)
- File-based routing
- Great DX with hot reload

**Cons**:
- Learning curve for App Router
- More complex than Pages Router

**Decision**: Future-proof choice

### Why Vanilla JS for Widgets?

**Pros**:
- Smallest bundle size
- No framework dependencies
- No version conflicts
- Easy to embed anywhere

**Cons**:
- More verbose than React
- Manual DOM manipulation

**Decision**: Size matters for embeds

### AI voice (current vs planned)

**Current**: AI video pipeline uses article-derived caption chunks and FFmpeg composition without OpenAI. **Planned**: OpenAI GPT-4 for script generation and OpenAI TTS for voiceover can be integrated; the pipeline supports script + audio input.

---

## Security Considerations

### Current (Demo)
- ❌ No authentication
- ❌ No rate limiting
- ❌ No input sanitization
- ⚠️ Videos publicly accessible

### Production Recommendations
- ✅ JWT authentication for CMS
- ✅ Role-based access control
- ✅ Rate limiting (express-rate-limit)
- ✅ Input validation (Zod)
- ✅ SQL injection prevention (parameterized queries)
- ✅ XSS prevention (sanitize user input)
- ✅ CORS restricted to known domains
- ✅ HTTPS only
- ✅ Video access tokens (signed URLs)

---

## Performance Considerations

### Current Bottlenecks
1. **AI Video Generation**: 2-3 minutes per video (synchronous)
2. **FFmpeg**: CPU-intensive, blocks main thread
3. **File Storage**: Local disk, no CDN
4. **Database**: SQLite has write locks

### Production Optimizations
1. **Job Queue**: BullMQ + Redis for async processing
2. **Worker Processes**: Separate video generation workers
3. **CDN**: CloudFlare for video delivery
4. **Database**: PostgreSQL with connection pooling
5. **Caching**: Redis for playlist/video data
6. **Image Optimization**: Sharp for thumbnails
7. **Video Transcoding**: Multiple resolutions (360p, 720p, 1080p)

---

## Scalability Path

### Current Limits
- ~100 videos in library (SQLite starts to slow)
- ~10 concurrent users in CMS
- 1 video generation at a time
- Local storage fills up quickly

### Scaling Steps
1. **Database**: Migrate to PostgreSQL
2. **File Storage**: Move to S3 + CloudFront
3. **Processing**: Add job queue (BullMQ)
4. **Backend**: Horizontal scaling behind load balancer
5. **Caching**: Redis for hot data
6. **CDN**: CloudFlare for widgets + videos
7. **Monitoring**: DataDog/New Relic

---

## Future Enhancements

### Planned Features
1. **Advertising Integration**: GAM pre-roll/mid-roll
2. **Analytics Dashboard**: View metrics, engagement
3. **Automated Scheduling**: Cron jobs for scraping
4. **Multi-brand**: Cosmo, Esquire, etc.
5. **Advanced Targeting**: A/B testing, personalization
6. **Video Editor**: Trim, add text overlays
7. **Batch Operations**: Approve/tag multiple videos
8. **API Webhooks**: Notify external systems

### Technical Debt to Address
1. Error handling improvements
2. Comprehensive test coverage
3. API documentation (OpenAPI/Swagger)
4. Database migrations system
5. Logging and monitoring
6. CI/CD pipeline
7. Code documentation

---

## Related Documentation

- [API_REFERENCE.md](./API_REFERENCE.md) - Complete API docs
- [GETTING_STARTED.md](./GETTING_STARTED.md) - Setup and run locally
- [README.md](./README.md) - Documentation index
