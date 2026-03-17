# Quick Start Guide

## To Run the Demo

### Step 1: Start the Backend Server

Open a terminal and run:

```bash
cd backend
npm run dev
```

You should see: `Backend server running on http://localhost:3001`

**Keep this terminal open!**

### Step 2: Start the Frontend (in a new terminal)

Open a **new terminal** and run:

```bash
cd frontend
npm run dev
```

You should see: `Ready on http://localhost:3000`

### Step 3: Add Demo Content

1. Go to http://localhost:3000/cms/social-ingest
2. Click the **"➕ Add Demo Instagram Videos"** button (blue button at the bottom of Instagram section)
3. Videos will be added instantly!
4. Go to http://localhost:3000/cms/videos to see them
5. Approve the videos
6. Create a playlist and add videos to it
7. View the demo at http://localhost:3000/demo/player

## Troubleshooting

**"Network Error" or "Cannot connect to backend":**
- Make sure the backend is running (Step 1)
- Check that port 3001 is not being used by another app
- The frontend should show a yellow warning if backend is not connected

**Demo videos not appearing:**
- Make sure backend is running
- Check browser console for errors
- Try refreshing the video library page

## For the Demo Presentation

1. **Start both servers** (backend + frontend)
2. **Add demo videos** using the blue "Add Demo Videos" buttons
3. **Approve videos** in the video library
4. **Create a playlist** with approved videos
5. **Show the player widget** on the demo page

The demo buttons work instantly and don't require any API keys or scraping setup!
