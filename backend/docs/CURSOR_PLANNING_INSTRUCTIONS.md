# Cursor Planning Instructions

Use this file to guide Cursor when generating or updating documentation for the **Vertical Video CMS** (Hearst Magazines).

---

## Doc vs code: keep docs accurate

When creating or editing documentation, verify against the **current codebase** so docs match reality:

- **Routes**: `backend/server.js` and `backend/routes/*.js` (videos, playlists, scrape, ai-video, demo, storage)
- **Schema**: `backend/database.js` (tables and columns)
- **CMS pages**: `frontend/app/cms/*` and `frontend/app/demo/*`
- **Widgets**: `public/widgets/*` (served at `/widgets` by the backend)
- **Quick start / demo flow**: Root `START_HERE.md` and `README.md`
- **Instagram / FFmpeg**: Root `INSTAGRAM_SETUP.md`, `INSTAGRAM_TROUBLESHOOTING.md`, `INSTAGRAM_CHALLENGE_FIX.md`, `FFMPEG_INSTALL.md`

---

## Already completed ✅

The following documentation files exist in **backend/docs/** and have been updated to match the current codebase:

1. **backend/docs/README.md** - Documentation index and navigation
2. **backend/docs/PROJECT_OVERVIEW.md** - High-level goals, features, architecture
3. **backend/docs/GETTING_STARTED.md** - Quick start and setup
4. **backend/docs/ARCHITECTURE.md** - System architecture and design decisions
5. **backend/docs/API_REFERENCE.md** - REST API documentation
6. **backend/docs/CMS_USER_GUIDE.md** - User guide for editors and producers

Root-level docs (outside backend/docs): **START_HERE.md**, **README.md**, **FFMPEG_INSTALL.md**, **INSTAGRAM_SETUP.md**, **INSTAGRAM_TROUBLESHOOTING.md**, **INSTAGRAM_CHALLENGE_FIX.md**.

---

## To be generated (not yet created) 📝

The following docs are **not yet created**. When generating them, use the codebase and the completed docs above as the source of truth. Do not add links to these from the main index until they exist (or link with a "TBD" note).

### Setup & configuration

1. **backend/docs/INSTALLATION.md**
   - Detailed step-by-step installation for all environments
   - System requirements (detailed)
   - Dependency installation (Node, FFmpeg, optional databases)
   - Troubleshooting installation issues
   - Environment-specific setup (Mac, Windows, Linux)

2. **backend/docs/CONFIGURATION.md**
   - Complete list of environment variables
   - Configuration file formats
   - Default values and recommendations
   - Production vs development configurations
   - Security best practices for config

3. **backend/docs/DEPLOYMENT.md**
   - Production deployment guide
   - Vercel deployment for frontend
   - Backend hosting options (AWS, DigitalOcean, Railway)
   - Database migration from SQLite to PostgreSQL
   - CDN setup for video delivery
   - SSL/HTTPS configuration
   - Environment variable management in production
   - Monitoring and health checks

### Social media integration

4. **INSTAGRAM_SETUP, INSTAGRAM_TROUBLESHOOTING, INSTAGRAM_CHALLENGE_FIX** – Already exist at **repo root** (not in backend/docs). Link to them from backend/docs with `../../INSTAGRAM_SETUP.md` etc.

5. **backend/docs/TIKTOK_SETUP.md**
   - TikTok scraper configuration
   - Dependencies (tiktok-scraper package)
   - Username-based scraping
   - Rate limits and best practices
   - Testing TikTok integration

6. **backend/docs/YOUTUBE_SETUP.md**
   - YouTube Data API setup
   - Getting API key from Google Cloud Console
   - Channel ID vs Username
   - Quota management (API limits)
   - Video vs Shorts detection
   - Testing YouTube integration

### AI & development

7. **backend/docs/AI_VIDEO_GENERATION.md**
   - How AI video generation works (detailed)
   - OpenAI API setup (GPT-4 + TTS)
   - Script generation prompt engineering
   - Voiceover configuration (voices, speed)
   - FFmpeg video composition details
   - Caption generation and styling
   - Optimization tips (speed, quality, cost)
   - Troubleshooting generation failures

8. **backend/docs/CONTENT_GUIDELINES.md**
   - What makes a good source article for AI videos
   - Best practices for social content curation
   - Brand voice guidelines
   - Video length recommendations
   - Image quality requirements
   - Accessibility considerations (captions)

9. **backend/docs/DATABASE_SCHEMA.md**
    - Complete schema documentation
    - Table relationships and foreign keys
    - Index strategy
    - Migration guide (SQLite to PostgreSQL)
    - Sample queries
    - Data retention policies

10. **backend/docs/FRONTEND_DEVELOPMENT.md**
    - Next.js project structure
    - Component architecture
    - State management patterns
    - Styling conventions (Tailwind + shadcn/ui)
    - Adding new CMS pages
    - Form handling best practices
    - Testing frontend components

11. **backend/docs/BACKEND_DEVELOPMENT.md**
    - Express project structure
    - Adding new API endpoints
    - Service layer patterns
    - Database access patterns
    - Error handling conventions
    - Logging best practices
    - Testing backend services

12. **backend/docs/WIDGET_INTEGRATION.md**
    - How to embed widgets on article pages
    - Player widget configuration
    - Carousel widget configuration
    - Customization options
    - Targeting rules examples
    - Performance considerations
    - Testing embedded widgets

### Operations & maintenance

13. **backend/docs/TESTING_GUIDE.md**
    - Running unit tests
    - Integration testing
    - End-to-end testing
    - Manual testing checklist
    - Testing video generation
    - Testing scrapers
    - Widget testing

14. **backend/docs/TROUBLESHOOTING.md**
    - General troubleshooting guide
    - Common errors and solutions
    - Backend won't start
    - Frontend build errors
    - Database connection issues
    - Video storage problems
    - FFmpeg errors
    - API timeout issues

15. **backend/docs/MONITORING.md**
    - What to monitor in production
    - Recommended monitoring tools
    - Key metrics to track
    - Setting up alerts
    - Log aggregation
    - Performance monitoring
    - Error tracking (Sentry setup)

16. **backend/docs/MAINTENANCE.md**
    - Routine maintenance tasks
    - Database backups
    - Video storage cleanup
    - Token refresh (social APIs)
    - Dependency updates
    - Security patches
    - Performance optimization

---

## Documentation Standards

When generating these files, follow these guidelines:

### Structure
- Start with a brief overview of what the doc covers
- Use clear heading hierarchy (H1 → H2 → H3)
- Include a table of contents for longer docs
- End with "Related Documentation" links

### Code Examples
- Use syntax highlighting (```bash, ```javascript, ```json)
- Include real, copy-pasteable examples
- Show both request and response for API examples
- Comment complex code

### Best Practices
- Be specific and actionable
- Include "Why" explanations, not just "How"
- Provide troubleshooting for common issues
- Link to external resources when relevant
- Use tables for comparing options

### Formatting
- Use emojis sparingly for visual markers (✅ ❌ ⚠️ 📝)
- Bold important terms on first use
- Use code blocks for commands, not inline code
- Include file paths in context

### Tone
- Write for the target audience:
  - Technical docs → developers
  - Setup guides → operators/DevOps
  - User guides → editors/producers
- Be clear and concise
- Avoid jargon unless necessary (then explain it)
- Use "you" voice

---

## Cursor Prompt Template

Use this prompt in Cursor planning mode for each doc:

```
Generate comprehensive documentation for [FILENAME] for the Vertical Video CMS (Hearst Magazines).

Context:
- This is a vertical video management platform for Hearst Magazines
- Tech stack: Node.js/Express backend, Next.js frontend, SQLite database (demo), vanilla JS widgets
- Features: Social media scraping, AI video generation, CMS, embedded widgets

Target Audience: [developers/operators/editors - specify]

Please include:
1. [Specific sections from list above]
2. Real code examples from the codebase
3. Troubleshooting section
4. Related documentation links

Follow the documentation standards in CURSOR_PLANNING_INSTRUCTIONS.md.
```

---

## File locations

- **Core docs** live in **backend/docs/** (this directory).
- **Root-level docs** (quick start, Instagram, FFmpeg) live in the repo root and are linked from backend/docs/README.md.

```
backend/docs/
├── README.md (index) ✅
├── PROJECT_OVERVIEW.md ✅
├── GETTING_STARTED.md ✅
├── ARCHITECTURE.md ✅
├── API_REFERENCE.md ✅
├── CMS_USER_GUIDE.md ✅
├── CURSOR_PLANNING_INSTRUCTIONS.md (this file)
├── INSTALLATION.md          (not yet created)
├── CONFIGURATION.md         (not yet created)
├── DEPLOYMENT.md            (not yet created)
├── TIKTOK_SETUP.md          (not yet created)
├── YOUTUBE_SETUP.md         (not yet created)
├── AI_VIDEO_GENERATION.md   (not yet created)
├── CONTENT_GUIDELINES.md    (not yet created)
├── DATABASE_SCHEMA.md       (not yet created)
├── FRONTEND_DEVELOPMENT.md  (not yet created)
├── BACKEND_DEVELOPMENT.md   (not yet created)
├── WIDGET_INTEGRATION.md    (not yet created)
├── TESTING_GUIDE.md         (not yet created)
├── TROUBLESHOOTING.md       (not yet created)
├── MONITORING.md            (not yet created)
└── MAINTENANCE.md           (not yet created)
```

Root (repo): **README.md**, **START_HERE.md**, **FFMPEG_INSTALL.md**, **INSTAGRAM_SETUP.md**, **INSTAGRAM_TROUBLESHOOTING.md**, **INSTAGRAM_CHALLENGE_FIX.md**.

---

## Cross-Reference Requirements

Ensure all docs link to related documentation:

**Setup docs** should link to:
- CONFIGURATION.md
- TROUBLESHOOTING.md
- Platform-specific setup (INSTAGRAM_SETUP.md, etc.)

**Troubleshooting docs** should link to:
- Relevant setup guide
- CONFIGURATION.md
- ARCHITECTURE.md (for understanding the system)

**Development docs** should link to:
- API_REFERENCE.md
- DATABASE_SCHEMA.md
- ARCHITECTURE.md

**User guides** should link to:
- CONTENT_GUIDELINES.md
- TROUBLESHOOTING.md

---

## Next Steps

1. **Review existing docs** to understand the project structure and tone
2. **Use Cursor planning mode** to generate remaining docs
3. **Cross-reference** - ensure all links between docs work
4. **Update README.md** when new docs are added
5. **Test examples** - verify all code examples actually work
