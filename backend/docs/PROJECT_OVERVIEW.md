# Project Overview

## Vertical Video CMS (Hearst Magazines)

A video management and distribution platform for Hearst Magazines that ingests social media content, generates vertical videos from articles (with optional AI voiceover planned), and delivers them through embedded players and carousels.

---

## 🎯 Project Goals

### Primary Objectives
1. **Replace the existing "Watch Next" horizontal video player** with a modern vertical video experience
2. **Automatically ingest fresh content** from Elle and Harper's Bazaar social media accounts
3. **Generate vertical videos from articles** using AI voiceover and automated video composition
4. **Improve mobile video engagement** with vertical 9:16 format optimized for mobile viewing
5. **Maintain advertising revenue** through pre-roll and mid-roll ad insertion

### Business Impact
- **Fresher Content**: Videos updated automatically from social feeds instead of stale library content
- **Better Mobile Experience**: Vertical format matches how users consume content on mobile
- **Content Relevance**: AI-generated videos match the article topic they appear alongside
- **Scalability**: Generate videos without requiring video production resources
- **Revenue Optimization**: Better ad viewability and engagement with fullscreen vertical player

---

## 🏗️ System Components

### 1. Content Ingestion

#### Social Media Scraping
- **Platforms**: Instagram, TikTok, YouTube
- **Brands**: Elle (@elleusa, @ellemagazine, @ELLE) and Harper's Bazaar (@harpersbazaarus, @harpersbazaar, @HarpersBazaar)
- **Content Types**: Reels, Stories, Posts, Videos, Shorts
- **Frequency**: Manual trigger via CMS (scalable to automated every 4 hours)
- **Method**: Bookmarklet (primary) + URL-based scraping (fallback)

#### AI Video Generation
- **Source**: Articles from elle.com and harpersbazaar.com
- **Input**: Manual URL entry by editors
- **Current process**: Scrape article text and images → build caption chunks from text → compose vertical video with FFmpeg (images + captions + audio). Ken Burns effects, burned-in captions.
- **Planned**: OpenAI GPT-4 for script generation and OpenAI TTS for voiceover (pipeline supports script + audio input).
- **Output**: 9:16 vertical video

### 2. Content Management System (CMS)

#### Video Library
- Unified view of social + AI-generated videos
- Filter by brand, platform, content type, status
- Search by title/description
- Preview videos in modal player
- Edit metadata (title, description)

#### Approval Workflow
- Videos start as "Pending"
- Editors can Approve or Disapprove
- Disapproval requires reason
- Only approved videos appear in playlists

#### Playlist Builder
- Create playlists of approved videos
- Drag-and-drop video ordering
- Configure targeting:
  - Specific URLs (comma-separated list)
  - URL Categories (fashion, beauty, culture, etc.)
  - Site Sections (/fashion, /beauty, etc.)
- Assign to domain (elle.com or harpersbazaar.com)

#### Manual Upload
- Upload video files directly via **Social Ingest** (Instagram upload) or equivalent
- Add metadata manually
- Useful for special/produced content

### 3. Public Widgets

#### Sticky Video Player
- **Position**: Bottom-left corner of article pages
- **Minimized State**:
  - 200x356px (9:16 ratio)
  - Muted autoplay
  - Shows video title
  - Sticks and scrolls with page
- **Fullscreen State**:
  - Expands on click
  - Full viewport takeover
  - Header: "[Brand] Video Shorts"
  - Video title + "Read the article" link (for AI videos)
  - Swipe/arrow navigation between videos
  - Close button to minimize
- **Ad Integration** (future):
  - Pre-roll after 3 seconds of first video
  - Mid-roll every 2-3 videos
  - 8-second skip delay

#### Carousel Widget
- **Display**: Horizontal scrollable carousel
- **Items**: 3 visible items, scroll for more
- **Content**: Vertical video thumbnails
- **Auto-play**: Videos play (muted) when scrolled into view
- **Metadata**: Video title, "Read the article" link
- **Interaction**: Click to open fullscreen player or article
- **Positions**: Mid-content or bottom of article
- **Configuration**: Admins control title, arrows, auto-play settings

---

## 🎨 User Interface Design

### CMS Interface
Based on media.net Bytes CMS design with improvements:
- Clean, modern interface using Tailwind CSS + shadcn/ui
- Grid/list view toggles
- Drag-and-drop playlist building
- Live widget previews
- Real-time progress indicators for scraping/generation

### Public Widgets
Inspired by Travel + Leisure, Byrdie, and Business Insider examples:
- Minimal, unobtrusive design
- Smooth transitions and animations
- Mobile-first responsive design
- Professional typography and spacing

---

## 🔑 Key Features

### Phase 1 (Current - MVP/Demo)
✅ Social media content ingestion (manual trigger; bookmarklet + URL scraping + demo buttons)
✅ AI video generation from article URLs (caption-based pipeline; OpenAI script/TTS planned)
✅ Video library with approval workflow
✅ Playlist builder with targeting
✅ Sticky video player widget
✅ Carousel widget
✅ Manual video upload (e.g. Instagram upload on Social Ingest)
✅ Demo pages for player and carousel (/demo, /demo/player, /demo/carousel)
✅ Carousel config and settings CMS pages

### Phase 2 (Post-Demo)
⏳ Advertising integration (GAM)
⏳ Automated scraping schedules
⏳ Analytics dashboard
⏳ Advanced targeting rules
⏳ Multi-brand expansion (Cosmo, Esquire, etc.)
⏳ Content performance insights

---

## 👥 Target Users

### Editors/Producers
- Approve/disapprove videos
- Create curated playlists
- Generate AI videos from articles
- Manually upload special content

### Developers
- Integrate widgets on article pages
- Configure playlist targeting
- Monitor system health

### End Users (Readers)
- Watch vertical videos on article pages
- Swipe through video content
- Click to read related articles

---

## 📊 Success Metrics

### Content Metrics
- Number of videos ingested per day
- AI video generation success rate
- Video approval rate
- Playlist coverage (% of articles with relevant playlists)

### Engagement Metrics
- Video view rate (% of page visitors who watch)
- Video completion rate
- Click-through rate to articles
- Average videos watched per session

### Technical Metrics
- Scraping success rate
- AI generation time
- Widget load time
- Error rates

### Business Metrics
- Ad viewability rate
- Ad completion rate
- Revenue per video view (RPV)
- Comparison to old Watch Next player

---

## 🏛️ Technical Architecture

### Frontend Stack
- **CMS**: Next.js 14+ (App Router), React, TypeScript
- **UI Components**: Tailwind CSS, shadcn/ui
- **State Management**: React Context/Zustand
- **Data Fetching**: Native fetch or TanStack Query
- **Widgets**: Vanilla JavaScript (lightweight, embeddable)

### Backend Stack
- **Framework**: Node.js with Express
- **Database**: SQLite (demo) → PostgreSQL (production)
- **Video Storage**: Local filesystem (demo) → S3/R2 (production)
- **Queue System**: In-memory (demo) → BullMQ + Redis (production)

### External Services
- **FFmpeg**: Video composition and encoding (required for AI video)
- **OpenAI API**: Planned for GPT-4 (script) and TTS (voiceover); current pipeline uses article-derived captions
- **Social Media**: Instagram (bookmarklet + optional URL scraping with credentials), TikTok, YouTube Data API

### Infrastructure
- **Development**: Local (Node + Next.js dev servers)
- **Demo**: Vercel (frontend) + local backend
- **Production**: Vercel + AWS/DigitalOcean + CloudFlare CDN

---

## 📁 Repository Structure

```
Vertical-Video-CMS/          # (or your repo folder name)
├── backend/                 # Express API server
│   ├── routes/              # API endpoints (scrape, ai-video, videos, playlists, demo, storage)
│   ├── services/            # Business logic (scrapers/, AIVideoGenerator, ArticleScraper)
│   ├── lib/                 # e.g. ffmpeg
│   ├── middleware/
│   ├── scripts/             # seed, etc.
│   ├── database.js         # SQLite (auto-inits on start)
│   ├── server.js           # Entry point
│   └── docs/                # This documentation
├── frontend/               # Next.js CMS
│   ├── app/
│   │   ├── cms/            # videos, playlists, social-ingest, ai-generator, advertising, carousel-config, settings
│   │   ├── demo/           # demo, player, carousel
│   │   └── ...
│   └── components/
├── public/
│   ├── videos/            # Video storage (social/instagram|tiktok|youtube, ai)
│   └── widgets/           # Embeddable widget files (player.js, carousel.js, CSS)
└── database.sqlite        # Created by backend (path in .env or backend/)
```

---

## 🚀 Getting Started

See [GETTING_STARTED.md](./GETTING_STARTED.md) for installation and setup instructions.

---

## 📞 Support

For questions or issues:
1. Check [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)
2. Review relevant setup guides (Instagram, TikTok, YouTube)
3. Contact the development team

---

## 📝 License

Internal Hearst Magazines project. All rights reserved.
