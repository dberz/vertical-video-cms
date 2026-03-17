# CMS User Guide

Complete guide for editors and producers using the Vertical Video CMS (Hearst Magazines).

---

## Demo Content (No Setup)

You can try the CMS **without any API keys or scraping setup**:

1. Go to **Social Ingest** (in the CMS).
2. Click **"Add Demo Instagram Videos"** (and optionally **"Add Demo TikTok Videos"**). Demo videos are added instantly.
3. Go to **Video Library**, open a video, and click **Approve**.
4. Go to **Playlists**, create a playlist, add approved videos, and save.
5. View the player at **Demo** → "View Article Demo" (or open `/demo/player` and `/demo/carousel` directly).

For the shortest path, see the root **[START_HERE.md](../../START_HERE.md)** in the project.

---

## Getting Started

### Accessing the CMS

1. Open your browser and navigate to the CMS URL (e.g. http://localhost:3000 when running locally).
2. The home page shows an overview; use the main navigation to reach Video Library, Playlists, Social Ingest, and AI Generator.

### Main Navigation

- **Video Library**: View and manage all videos
- **Playlists**: Create and manage playlists
- **Social Ingest**: Pull videos from Instagram, TikTok, YouTube (or add demo videos)
- **AI Generator**: Create videos from articles

---

## Video Library

The Video Library is where you view, search, and manage all videos.

### Viewing Videos

**Grid View** (default):
- Videos displayed as thumbnail cards
- Shows title, duration, source, status
- Click any video to preview

**List View**:
- Click the list icon to switch
- Shows more metadata in table format
- Easier for bulk operations

### Filtering Videos

Use the filter bar at the top:

**By Brand**:
- Elle
- Harper's Bazaar

**By Source**:
- Social (Instagram, TikTok, YouTube)
- AI-Generated

**By Platform** (social only):
- Instagram
- TikTok
- YouTube

**By Status**:
- Pending (awaiting approval)
- Approved (ready for playlists)
- Disapproved (rejected)

**Search**:
- Type keywords to search titles and descriptions
- Searches update in real-time

### Previewing Videos

1. Click on any video card
2. Video player modal opens
3. Video plays automatically
4. View metadata in sidebar:
   - Title and description
   - Source information
   - Engagement metrics (for social videos)
   - Creation date

### Approving Videos

**To approve a single video**:
1. Click the video to preview
2. Click **"Approve"** button
3. Video status changes to "Approved"
4. Video is now available for playlists

**Why approve videos?**
Only approved videos can be added to playlists and shown to users. This ensures quality control.

### Disapproving Videos

**To disapprove a video**:
1. Click the video to preview
2. Click **"Disapprove"** button
3. Enter a reason (required)
   - Examples: "Off-brand", "Low quality", "Duplicate content"
4. Click **"Confirm"**
5. Video status changes to "Disapproved"

**Note**: Disapproved videos are hidden from playlist selection but remain in the library for reference.

### Editing Video Metadata

1. Click the video to preview
2. Click **"Edit"** button
3. Update fields:
   - Title
   - Description
4. Click **"Save Changes"**

**Note**: You cannot edit the video file itself, only metadata.

### Deleting Videos

⚠️ **Warning**: Deletion is permanent.

1. Click the video to preview
2. Click **"Delete"** button (usually in overflow menu ⋮)
3. Confirm deletion
4. Video and files are permanently removed

---

## Social Media Ingest

Pull videos from your brand's social media accounts.

### Using the Bookmarklet (Recommended)

**Why use the bookmarklet?**
- Most reliable method
- Works 95%+ of the time
- No setup required
- Instant results

**Setup (one time)**:
1. Navigate to **"Social Ingest"** page
2. Find the **"Send to CMS"** bookmarklet button
3. Drag it to your browser's bookmarks bar

**Usage**:
1. Open Instagram, TikTok, or YouTube in your browser
2. Navigate to a video/reel you want to import
3. Click the **"Send to CMS"** bookmarklet in your bookmarks bar
4. You'll see "Sending to CMS..." overlay
5. Success: "Video sent to CMS!" message
6. Video appears in Video Library with status "Pending"

**Supported content**:
- Instagram: Reels, video posts
- TikTok: All videos
- YouTube: Videos and Shorts

### Using URL Input (Fallback)

If the bookmarklet doesn't work:

1. Copy the URL of the Instagram/TikTok/YouTube video
2. Navigate to **"Social Ingest"** page
3. Scroll to **"Pull from URL"** section
4. Paste the URL
5. Click **"Pull Video"**
6. Wait for download (10-30 seconds)

**Note**: For **Instagram**, URL/username scraping requires Instagram credentials (`IG_USERNAME` and `IG_PASSWORD`) in the backend and may trigger login challenges or verification. New accounts are especially at risk. See **[INSTAGRAM_SETUP.md](../../INSTAGRAM_SETUP.md)** for setup and account safety, **[INSTAGRAM_TROUBLESHOOTING.md](../../INSTAGRAM_TROUBLESHOOTING.md)** for common errors, and **[INSTAGRAM_CHALLENGE_FIX.md](../../INSTAGRAM_CHALLENGE_FIX.md)** for fixing "challenge required" / verification. If scraping fails, use the bookmarklet or **Add Demo Instagram Videos** instead.

### Bulk Scraping by Username

**For power users**: Scrape multiple recent videos from an account.

1. Navigate to **"Social Ingest"** page
2. Find the brand card (Elle or Harper's Bazaar)
3. Click **"Scrape [Brand] Instagram"** (or TikTok/YouTube)
4. Wait for process to complete (1-5 minutes)
5. Progress bar shows status
6. Videos appear in library

**What it does**:
- Fetches last 20-50 posts from account
- Downloads only video content (skips photos)
- Skips videos already in library
- All videos start as "Pending"

---

## AI Video Generator

Create vertical videos from article content.

### How It Works

The AI Video Generator:
1. Scrapes article text and images
2. Generates a 45-60 second script (GPT-4)
3. Creates voiceover (AI text-to-speech)
4. Composes vertical video with captions
5. Outputs 9:16 vertical video

### Creating an AI Video

1. Navigate to **"AI Generator"** page
2. Enter article URL in the input field
   - Example: `https://www.elle.com/fashion/spring-trends-2024`
3. Select brand (Elle or Harper's Bazaar)
4. Click **"Generate Video"**
5. Wait 2-3 minutes for generation
6. Progress indicator shows current step:
   - Scraping article...
   - Generating script...
   - Creating voiceover...
   - Composing video...
7. Success: Video appears in library

### What Makes a Good Source Article?

**Good candidates**:
- ✅ Well-structured with clear paragraphs
- ✅ Contains 3-5 high-quality images
- ✅ 500-1500 word articles
- ✅ Listicles, how-tos, trend pieces
- ✅ Fashion, beauty, lifestyle topics

**Not ideal**:
- ❌ Photo galleries with minimal text
- ❌ Very short articles (< 300 words)
- ❌ Articles with no images
- ❌ Breaking news (better suited for social)

### Generated Video Features

AI-generated videos include:
- **Voiceover**: Natural-sounding AI voice reading the script
- **Captions**: Burned-in subtitles for accessibility
- **Images**: Article images with subtle zoom/pan effects
- **CTA**: "Read the full story" link to original article
- **Vertical format**: 9:16 aspect ratio (1080x1920)

### Troubleshooting Generation

**"Could not scrape article"**:
- Check that URL is from elle.com or harpersbazaar.com
- Make sure article is published (not a draft)
- Verify URL is accessible (not paywalled)

**"Generation failed"**:
- Article might have unusual structure
- Try a different article
- Contact tech team if issue persists

**Video quality issues**:
- Low-resolution images in article → low-quality video
- Request higher-res images from editorial team

---

## Playlists

Create curated collections of videos for different pages and sections.

### What Are Playlists?

Playlists are ordered collections of approved videos that can be:
- Targeted to specific URLs or site sections
- Embedded on article pages as players or carousels
- Customized per brand

### Creating a Playlist

1. Navigate to **"Playlists"** page
2. Click **"Create Playlist"** button
3. Fill in basic information:
   - **Name**: "Fashion Week Highlights"
   - **Description**: Internal description
   - **Brand**: Elle or Harper's Bazaar
   - **Domain**: elle.com or harpersbazaar.com

4. Configure targeting:
   - **All Pages**: Show on entire site
   - **Specific URLs**: Enter exact URLs (one per line)
   - **URL Category**: Fashion, Beauty, Culture, etc.
   - **Section**: /fashion, /beauty, /style, etc.

5. Add videos:
   - Click **"Add Videos"**
   - Search/filter approved videos
   - Select videos to add
   - Drag to reorder

6. Click **"Save Playlist"**

### Targeting Examples

**Specific URLs**:
```
https://www.elle.com/fashion/spring-trends
https://www.elle.com/fashion/fashion-week-2024
```

**Section Targeting**:
- `/fashion` - All fashion articles
- `/beauty` - All beauty articles
- `/culture` - All culture articles

**Category Targeting**:
- Fashion
- Beauty
- Celebrity
- Lifestyle

### Editing a Playlist

1. Navigate to **"Playlists"** page
2. Click on playlist to edit
3. Make changes:
   - Update name/description
   - Change targeting rules
   - Add/remove videos
   - Reorder videos (drag and drop)
4. Click **"Save Changes"**

### Reordering Videos

Videos play in the order shown in the playlist.

**To reorder**:
1. Open playlist for editing
2. Drag video cards up or down
3. Drop in new position
4. Save playlist

**Best practices**:
- Put strongest content first (users may only watch 1-2 videos)
- Vary content types (don't put 5 similar videos in a row)
- Update order based on performance metrics

### Deleting a Playlist

⚠️ **Warning**: This doesn't delete videos, only the playlist.

1. Navigate to **"Playlists"** page
2. Click on playlist
3. Click **"Delete Playlist"**
4. Confirm deletion

---

## Widget Preview

Preview how the sticky player and carousel widgets look on a page.

### Accessing Preview

1. Open the **Demo** section: go to **/demo** (e.g. http://localhost:3000/demo).
2. Click **"View Article Demo"** to see the **sticky video player** (or open http://localhost:3000/demo/player directly).
3. Click **"View Carousel Demo"** to see the **carousel widget** (or open http://localhost:3000/demo/carousel directly).
4. Use a playlist that has approved videos so content appears in the widgets.

### Sticky Player Preview (/demo/player)

**What you'll see**:
- Player in minimized state (bottom-left corner)
- Click to expand to fullscreen
- Navigate between videos
- See video titles and "Read article" links

**Use this to**:
- Verify playlist videos play correctly
- Check video quality
- Test navigation
- Review metadata display

### Carousel Preview (/demo/carousel)

**What you'll see**:
- Horizontal scrollable carousel
- Multiple videos visible; scroll to see more
- Click to expand videos

**Use this to**:
- Check thumbnail quality
- Verify titles display correctly
- Test auto-play behavior
- Review layout on different screen sizes

### Embedding Widgets

**For developers**: Widget embed snippets and configuration are described in the root [README.md](../../README.md) and in [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Best Practices

### Video Approval Workflow

**Recommended process**:
1. **Daily Review**: Check pending videos daily
2. **Quality Check**: Preview each video fully
3. **Brand Alignment**: Ensure content matches brand voice
4. **Approve/Disapprove**: Make decisions quickly
5. **Playlist Assignment**: Add approved videos to relevant playlists

### Playlist Strategy

**Effective playlists**:
- 5-10 videos minimum
- Regularly updated (weekly or bi-weekly)
- Diverse content (mix of social + AI videos)
- Targeted to specific sections/topics
- Tested before going live

### Content Curation Tips

**For social videos**:
- Prioritize recent content (< 1 week old)
- Check engagement metrics (high views = good)
- Ensure video quality is high
- Verify audio is clear

**For AI videos**:
- Preview generated script before approving
- Check voiceover quality and pacing
- Verify images are relevant
- Ensure captions are readable

### Regular Maintenance

**Weekly tasks**:
- Review pending videos
- Update playlist content
- Remove outdated videos from playlists

**Monthly tasks**:
- Archive old disapproved videos
- Review playlist performance (if analytics available)
- Audit video library for duplicates

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Esc` | Close modal/preview |
| `Space` | Play/pause video (when preview open) |
| `←` | Previous video in playlist |
| `→` | Next video in playlist |
| `/` | Focus search bar |

---

## Troubleshooting

### Common Issues

**Videos won't approve**:
- Make sure you've saved changes
- Refresh the page
- Check browser console for errors

**Bookmarklet not working**:
- Make sure you're on Instagram/TikTok/YouTube page
- Try refreshing the page
- Check that backend is running
- See [INSTAGRAM_TROUBLESHOOTING.md](../../INSTAGRAM_TROUBLESHOOTING.md) and [INSTAGRAM_CHALLENGE_FIX.md](../../INSTAGRAM_CHALLENGE_FIX.md) (in project root)

**Can't find a video**:
- Check filters (might be filtered out)
- Use search function
- Verify video was successfully ingested

**Playlist not showing on site**:
- Verify playlist is set to "Active"
- Check targeting rules match page URL
- Confirm widget is embedded on page (ask dev team)

---

## Getting Help

**Technical Issues**:
- Contact your development team
- See [GETTING_STARTED.md](./GETTING_STARTED.md) Troubleshooting and root Instagram/FFmpeg docs

**Content Questions**:
- Reach out to editorial team

**Feature Requests**:
- Submit feedback to product team
- Document use cases and examples
