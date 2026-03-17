# API Reference

Complete REST API documentation for the Vertical Video CMS backend.

**Base URL**: `http://localhost:3001` (development)

---

## Authentication

**Current**: No authentication required (demo)  
**Production**: JWT tokens required in `Authorization: Bearer <token>` header

---

## Common Response Formats

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Short error code",
  "message": "User-friendly error message",
  "details": "Stack trace (development only)"
}
```

---

## Endpoints

## Health Check

### Check API Health

Verify the API is running. Use this endpoint (not `/health`).

```http
GET /api/health
```

**Example Request**:
```bash
curl "http://localhost:3001/api/health"
```

**Example Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T16:30:00Z",
  "instagramConfigured": true
}
```

- `instagramConfigured`: `true` if `IG_USERNAME` and `IG_PASSWORD` are set in backend `.env`.

---

## Videos

### List Videos

Get all videos with optional filtering.

```http
GET /api/videos
```

**Query Parameters**:
| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `brand` | string | Filter by brand | `elle`, `harpersbazaar` |
| `platform` | string | Filter by platform | `instagram`, `tiktok`, `youtube` |
| `source` | string | Filter by source | `social`, `ai` |
| `status` | string | Filter by status | `pending`, `approved`, `disapproved` |
| `search` | string | Search title/description | `fashion` |
| `page` | number | Page number (1-based) | `1` |
| `limit` | number | Results per page | `20` |

**Example Request**:
```bash
curl "http://localhost:3001/api/videos?brand=elle&status=approved&limit=10"
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "videos": [
      {
        "id": "a1b2c3d4-...",
        "source": "social",
        "brand": "elle",
        "platform": "instagram",
        "content_type": "reel",
        "title": "Spring Fashion Trends 2024",
        "description": "Check out the hottest trends...",
        "video_url": "/videos/social/instagram/a1b2c3d4.mp4",
        "thumbnail_url": "/videos/social/instagram/a1b2c3d4-thumb.jpg",
        "duration": 45,
        "view_count": 125000,
        "like_count": 8900,
        "status": "approved",
        "created_at": "2024-01-15T10:30:00Z"
      }
    ],
    "total": 42,
    "page": 1,
    "limit": 10
  }
}
```

---

### Get Single Video

Get detailed information about a specific video.

```http
GET /api/videos/:id
```

**Example Request**:
```bash
curl "http://localhost:3001/api/videos/a1b2c3d4-..."
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "source": "ai",
    "brand": "elle",
    "platform": null,
    "article_url": "https://www.elle.com/fashion/article-123",
    "script": "Today we're talking about...",
    "title": "The Ultimate Guide to Spring Accessories",
    "video_url": "/videos/ai/a1b2c3d4.mp4",
    "duration": 60,
    "status": "pending",
    "created_at": "2024-01-15T14:22:00Z"
  }
}
```

---

### Update Video

Update video metadata.

```http
PATCH /api/videos/:id
```

**Request Body**:
```json
{
  "title": "Updated Title",
  "description": "Updated description"
}
```

**Example Request**:
```bash
curl -X PATCH "http://localhost:3001/api/videos/a1b2c3d4-..." \
  -H "Content-Type: application/json" \
  -d '{"title": "New Title"}'
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "title": "New Title",
    "updated_at": "2024-01-15T15:00:00Z"
  }
}
```

---

### Approve Video

Mark a video as approved.

```http
PATCH /api/videos/:id/approve
```

**Example Request**:
```bash
curl -X PATCH "http://localhost:3001/api/videos/a1b2c3d4-.../approve"
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "status": "approved",
    "updated_at": "2024-01-15T15:05:00Z"
  }
}
```

---

### Disapprove Video

Mark a video as disapproved with a reason.

```http
PATCH /api/videos/:id/disapprove
```

**Request Body**:
```json
{
  "reason": "Off-brand content"
}
```

**Example Request**:
```bash
curl -X PATCH "http://localhost:3001/api/videos/a1b2c3d4-.../disapprove" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Off-brand content"}'
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "status": "disapproved",
    "disapproval_reason": "Off-brand content",
    "updated_at": "2024-01-15T15:10:00Z"
  }
}
```

---

### Delete Video

Delete a video and its files.

```http
DELETE /api/videos/:id
```

**Example Request**:
```bash
curl -X DELETE "http://localhost:3001/api/videos/a1b2c3d4-..."
```

**Example Response**:
```json
{
  "success": true,
  "message": "Video deleted successfully"
}
```

---

## Playlists

### List Playlists

Get all playlists.

```http
GET /api/playlists
```

**Query Parameters**:
| Parameter | Type | Description |
|-----------|------|-------------|
| `brand` | string | Filter by brand |
| `domain` | string | Filter by domain |

**Example Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "p1p2p3p4-...",
      "name": "Fashion Week Highlights",
      "description": "Best looks from Fashion Week",
      "brand": "elle",
      "domain": "elle.com",
      "targeting_type": "section",
      "targeting_values": ["/fashion"],
      "status": "active",
      "created_at": "2024-01-15T10:00:00Z"
    }
  ]
}
```

---

### Create Playlist

Create a new playlist.

```http
POST /api/playlists
```

**Request Body**:
```json
{
  "name": "Fashion Week Highlights",
  "description": "Best looks from Fashion Week",
  "brand": "elle",
  "domain": "elle.com",
  "targeting_type": "section",
  "targeting_values": ["/fashion"],
  "video_ids": ["v1...", "v2...", "v3..."]
}
```

**Field Descriptions**:
- `targeting_type`: `"url"`, `"category"`, `"section"`, or `"all"`
- `targeting_values`: Array of strings (URLs, categories, or sections)
- `video_ids`: Array of approved video IDs in display order

**Example Request**:
```bash
curl -X POST "http://localhost:3001/api/playlists" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Beauty Tips",
    "brand": "elle",
    "domain": "elle.com",
    "targeting_type": "section",
    "targeting_values": ["/beauty"],
    "video_ids": ["v1", "v2", "v3"]
  }'
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "id": "p1p2p3p4-...",
    "name": "Beauty Tips",
    "created_at": "2024-01-15T16:00:00Z"
  }
}
```

---

### Get Playlist

Get a single playlist.

```http
GET /api/playlists/:id
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "id": "p1p2p3p4-...",
    "name": "Fashion Week Highlights",
    "description": "Best looks from Fashion Week",
    "brand": "elle",
    "domain": "elle.com",
    "targeting_type": "section",
    "targeting_values": ["/fashion"],
    "status": "active"
  }
}
```

---

### Get Playlist Videos

Get videos in a playlist (ordered by position).

```http
GET /api/playlists/:id/videos
```

**Example Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "v1...",
      "title": "First Video",
      "video_url": "/videos/social/instagram/v1.mp4",
      "position": 0
    },
    {
      "id": "v2...",
      "title": "Second Video",
      "video_url": "/videos/ai/v2.mp4",
      "position": 1
    }
  ]
}
```

---

### Update Playlist

Update playlist metadata and video order.

```http
PATCH /api/playlists/:id
```

**Request Body**:
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "targeting_values": ["/fashion", "/style"],
  "video_ids": ["v2...", "v1...", "v3..."]
}
```

**Note**: Updating `video_ids` reorders the playlist.

---

### Delete Playlist

Delete a playlist.

```http
DELETE /api/playlists/:id
```

**Example Response**:
```json
{
  "success": true,
  "message": "Playlist deleted successfully"
}
```

---

## Social Media Scraping

### Scrape Instagram (URL or Username)

Scrape Instagram videos by URL or username.

```http
POST /api/scrape/instagram
```

**Request Body**:
```json
{
  "videoUrl": "https://www.instagram.com/reel/...",
  "brand": "elle"
}
```
OR
```json
{
  "username": "elleusa",
  "brand": "elle"
}
```

**Field Descriptions**:
- `videoUrl`: Instagram reel/post URL (if scraping single post)
- `username`: Instagram username (if scraping profile)
- `brand`: `"elle"` or `"harpersbazaar"`

**Example Request**:
```bash
curl -X POST "http://localhost:3001/api/scrape/instagram" \
  -H "Content-Type: application/json" \
  -d '{
    "videoUrl": "https://www.instagram.com/reel/ABC123/",
    "brand": "elle"
  }'
```

**Example Response** (Success):
```json
{
  "success": true,
  "data": {
    "videoId": "v1v2v3v4-...",
    "title": "Spring Fashion Must-Haves",
    "message": "Video downloaded successfully"
  }
}
```

**Example Response** (Error):
```json
{
  "success": false,
  "error": "Video extraction failed",
  "message": "Could not find the video in the Instagram page. The post might be private, deleted, or require login. Try using the bookmarklet while logged into Instagram."
}
```

**Error Codes**:
- `503`: Browser connection failed (Chrome crashed)
- `500`: Browser not available (Chrome not installed)
- `422`: Video extraction failed (can't find video)
- `403`: Access denied (private post or blocked)
- `504`: Request timeout
- `401`: Login required

---

### GET /api/scrape/instagram-from-browser (Bookmarklet help)

When this URL is opened in a browser (e.g. by mistake instead of using the bookmarklet), the server returns an HTML page explaining that the bookmarklet must be used and how to add it. The bookmarklet itself sends **POST** requests to the same path.

---

### Scrape Instagram from Browser (Bookmarklet)

Receive video URL directly from the "Send to CMS" bookmarklet. The bookmarklet sends the direct CDN URL of the video from the Instagram page.

```http
POST /api/scrape/instagram-from-browser
```

**Request Body** (JSON):
| Field | Type | Description |
|-------|------|-------------|
| `videoUrl` | string | **Required.** Direct CDN URL to the video file (must be from Instagram, e.g. cdninstagram.com or fbcdn.net) |
| `pageUrl` | string | Instagram page URL (for reference) |
| `title` | string | Video title |
| `brand` | string | `elle` or `harpersbazaar` (default `elle`) |

**Example Response** (Success):
```json
{
  "success": true,
  "failed": 0,
  "videos": [{ "id": "v1v2v3v4-...", "title": "Spring Fashion Must-Haves" }],
  "message": "Video added to library!"
}
```

**Errors**: `400` if `videoUrl` is missing or not an allowed Instagram URL; `500` on download or save failure.

---

### Scrape Instagram (Manual Upload)

Upload a video file directly without scraping. Useful for manually adding Instagram-style content.

```http
POST /api/scrape/instagram-upload
```

**Request**: `multipart/form-data` with:
- `video` (file): The video file (max 500MB). Supported: mp4, mov, webm, m4v, mkv.
- `brand` (optional): `elle` or `harpersbazaar` (default `elle`)
- `pageUrl` (optional): Original page URL
- `title` (optional): Video title (default "Instagram Video")

**Example Response** (Success):
```json
{
  "success": true,
  "failed": 0,
  "videos": [{ "id": "v1v2v3v4-...", "title": "My Video" }],
  "message": "Video added to library!"
}
```

---

### Scrape TikTok

Scrape TikTok videos by username.

```http
POST /api/scrape/tiktok
```

**Request Body**:
```json
{
  "username": "ellemagazine",
  "brand": "elle",
  "limit": 20
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "success": 15,
    "failed": 2,
    "skipped": 3,
    "videos": [
      {
        "id": "t1t2t3t4-...",
        "title": "TikTok Video Title"
      }
    ]
  }
}
```

---

### Scrape YouTube

Scrape YouTube videos by channel ID.

```http
POST /api/scrape/youtube
```

**Request Body**:
```json
{
  "channelId": "@ELLE",
  "brand": "elle",
  "limit": 20
}
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "success": 18,
    "failed": 1,
    "skipped": 1,
    "videos": [
      {
        "id": "y1y2y3y4-...",
        "title": "YouTube Video Title",
        "type": "short"
      }
    ]
  }
}
```

---

## AI Video Generation

### Generate Video from Article

Create a vertical video from an article URL.

```http
POST /api/ai-video/generate
```

**Request Body**:
```json
{
  "url": "https://www.elle.com/fashion/article-123",
  "brand": "elle"
}
```

**Example Request**:
```bash
curl -X POST "http://localhost:3001/api/ai-video/generate" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.elle.com/fashion/spring-trends",
    "brand": "elle"
  }'
```

**Example Response** (Success):
```json
{
  "success": true,
  "data": {
    "videoId": "a1a2a3a4-...",
    "videoUrl": "/videos/ai/a1a2a3a4.mp4",
    "message": "Video generated successfully"
  }
}
```

**Example Response** (Error):
```json
{
  "success": false,
  "error": "Generation failed",
  "message": "Could not scrape article. The URL might be invalid or the page structure has changed."
}
```

**Processing Time**: 2-3 minutes per video

**Steps** (current implementation): Article scrape → caption chunks from text → FFmpeg composition. (OpenAI GPT-4 script and TTS voiceover are planned additions.)

---

## Demo Endpoints

These endpoints add demo/seed videos to the library **without** using Instagram or TikTok APIs. Useful for quick demos and testing.

### Add Demo Instagram Videos

```http
POST /api/demo/add-instagram-videos
```

**Request Body** (optional):
```json
{
  "brand": "elle",
  "count": 5
}
```

- `brand`: `elle` or `harpersbazaar` (default `elle`)
- `count`: Number of demo videos to add (default 5, max 5)

**Example Response**:
```json
{
  "success": true,
  "data": {
    "added": 5,
    "videos": [
      { "id": "...", "title": "Fashion Week Runway Highlights" },
      ...
    ]
  }
}
```

### Add Demo TikTok Videos

```http
POST /api/demo/add-tiktok-videos
```

**Request Body** (optional):
```json
{
  "brand": "elle",
  "count": 5
}
```

Same shape as demo Instagram. Adds demo TikTok-style videos to the library.

---

## Storage

Used by the CMS for storage statistics and listing.

### Get Storage Stats

```http
GET /api/storage/stats
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "totalVideos": 42,
    "totalSize": 123456789,
    "byPlatform": { "instagram": 20, "tiktok": 12, "youtube": 5, "ai": 5 },
    "byDate": { "2024-01-15": { "videos": 10, "size": 30000000 } }
  }
}
```

### List Storage Files

```http
GET /api/storage/list
```

Returns a listing of stored video files (path and metadata). Query parameters may be supported for filtering.

---

## Error Codes

| Code | Meaning | Common Causes |
|------|---------|---------------|
| 400 | Bad Request | Missing or invalid parameters |
| 401 | Unauthorized | Login required (Instagram) |
| 403 | Forbidden | Access denied, private content |
| 404 | Not Found | Video/playlist doesn't exist |
| 422 | Unprocessable Entity | Video extraction failed |
| 500 | Internal Server Error | Unexpected error |
| 503 | Service Unavailable | Browser/Chrome crashed |
| 504 | Gateway Timeout | Request took too long |

---

## Rate Limits

**Current**: No rate limiting (demo)

**Production Recommendations**:
- General API: 100 requests/minute per IP
- Video generation: 20 requests/day per user
- Social scraping: 50 requests/hour per brand

---

## Webhooks (Future)

**Not yet implemented**. Future versions will support webhooks for:
- Video approval/disapproval notifications
- Generation completion events
- Scraping job results

---

## Related Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) - System architecture
- [GETTING_STARTED.md](./GETTING_STARTED.md) - Setup and run
- [INSTAGRAM_SETUP.md](../../INSTAGRAM_SETUP.md) - Instagram integration (root)
