# Vertical Video CMS - Project Documentation

This directory contains technical and user-facing documentation for the Hearst Magazines Vertical Video CMS.

## Documentation Index

### Core Documentation
- **[PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md)** - High-level project goals, features, and architecture
- **[GETTING_STARTED.md](./GETTING_STARTED.md)** - Quick start guide for developers
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System architecture and design decisions

### Setup & Configuration
- **INSTALLATION** - See [GETTING_STARTED.md](./GETTING_STARTED.md) and root [README.md](../../README.md) for install steps. (Detailed INSTALLATION.md not yet created.)
- **CONFIGURATION** - Environment variables are documented in GETTING_STARTED and root README. (CONFIGURATION.md not yet created.)
- **DEPLOYMENT** - TBD

### Frontend Documentation
- **[CMS_USER_GUIDE.md](./CMS_USER_GUIDE.md)** - How to use the CMS (for editors/producers)
- **WIDGET_INTEGRATION** - Embedding widgets is described in ARCHITECTURE and root README. (WIDGET_INTEGRATION.md not yet created.)
- **FRONTEND_DEVELOPMENT** - TBD

### Backend Documentation
- **[API_REFERENCE.md](./API_REFERENCE.md)** - Complete API endpoint documentation
- **DATABASE_SCHEMA** - Schema is documented in ARCHITECTURE.md. (DATABASE_SCHEMA.md not yet created.)
- **BACKEND_DEVELOPMENT** - TBD

### Social Media Integration
- **[INSTAGRAM_SETUP.md](../../INSTAGRAM_SETUP.md)** - Instagram integration setup (root)
- **[INSTAGRAM_TROUBLESHOOTING.md](../../INSTAGRAM_TROUBLESHOOTING.md)** - Common Instagram issues (root)
- **[INSTAGRAM_CHALLENGE_FIX.md](../../INSTAGRAM_CHALLENGE_FIX.md)** - Quick fix for challenge/verification (root)
- **TIKTOK_SETUP** - TBD
- **YOUTUBE_SETUP** - TBD

### AI Video Generation
- **AI_VIDEO_GENERATION** - Pipeline described in ARCHITECTURE.md. (AI_VIDEO_GENERATION.md not yet created.)
- **CONTENT_GUIDELINES** - TBD

### Testing & Operations
- **TESTING_GUIDE** - TBD
- **TROUBLESHOOTING** - See GETTING_STARTED and root Instagram/FFmpeg docs. (TROUBLESHOOTING.md not yet created.)
- **MONITORING** - TBD
- **MAINTENANCE** - TBD

## Quick Links

**For Developers:**
1. Start with [GETTING_STARTED.md](./GETTING_STARTED.md)
2. Review [ARCHITECTURE.md](./ARCHITECTURE.md)
3. Check [API_REFERENCE.md](./API_REFERENCE.md) for endpoints

**For Editors/Producers:**
1. Read [CMS_USER_GUIDE.md](./CMS_USER_GUIDE.md)

**Quick start (no API keys):**
1. See root [START_HERE.md](../../START_HERE.md) for the shortest path to run the demo

## See Also (root-level docs)

- **[START_HERE.md](../../START_HERE.md)** - Fastest way to run the demo (backend + frontend + add demo videos)
- **[README.md](../../README.md)** - Project overview and setup
- **[FFMPEG_INSTALL.md](../../FFMPEG_INSTALL.md)** - Installing FFmpeg (required for AI video generation)
- **[INSTAGRAM_SETUP.md](../../INSTAGRAM_SETUP.md)** - Instagram scraping setup and account safety
- **[INSTAGRAM_TROUBLESHOOTING.md](../../INSTAGRAM_TROUBLESHOOTING.md)** - Instagram login and errors
- **[INSTAGRAM_CHALLENGE_FIX.md](../../INSTAGRAM_CHALLENGE_FIX.md)** - Fixing "challenge required" / verification

## Sources of truth (for keeping docs in sync with code)

When updating documentation, verify against:

- **Routes**: `backend/server.js` and `backend/routes/*.js`
- **Schema**: `backend/database.js`
- **CMS pages**: `frontend/app/cms/*` and `frontend/app/demo/*`
- **Widgets**: `public/widgets/*`
- **Quick start / demo flow**: Root `START_HERE.md` and `README.md`
- **Instagram / FFmpeg**: Root `INSTAGRAM_*` and `FFMPEG_INSTALL.md`

## Contributing

When adding new features, update relevant documentation and add entries to this index.
