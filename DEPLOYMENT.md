# Saving to GitHub & Free Hosting

## 1. Push to GitHub

Git is initialized and files are staged. Set your identity once (if you haven’t already), then commit and push:

```bash
# One-time: set your name and email (use your GitHub email)
git config --global user.name "Your Name"
git config --global user.email "your@email.com"

# Commit and push
git commit -m "Initial commit: Vertical Video CMS"
```

**Create the repo on GitHub**, then add it as remote and push:

- **Option A – GitHub website:** [github.com/new](https://github.com/new) → create a repo (e.g. `vertical-video-cms`), **don’t** add a README or .gitignore.

- **Option B – GitHub CLI:** If you have [gh](https://cli.github.com/) installed:
  ```bash
  gh auth login   # if needed
  gh repo create vertical-video-cms --private --source=. --push
  ```

Then (if you didn’t use `gh repo create --push`):

```bash
git remote add origin https://github.com/YOUR_USERNAME/vertical-video-cms.git
git branch -M main
git push -u origin main
```

---

## 2. Free Hosting Options

This app has a **Node/Express backend** (port 3001) and a **Next.js frontend** (port 3000). You can host both for free with one of these setups.

### Option A: Railway (good for full-stack)

- **Free trial:** $5 credit/month; then pay-as-you-go (low cost for small use).
- **Use case:** One project, backend + frontend as separate services.

**Steps:**

1. Sign up at [railway.app](https://railway.app).
2. **New Project** → **Deploy from GitHub** → choose your repo.
3. Add **two services** from the same repo:
   - **Backend:** Root = `backend`, Build: `npm install`, Start: `npm start` (or `node server.js`). Set env if needed (e.g. `NODE_ENV=production`).
   - **Frontend:** Root = `frontend`, Build: `npm run build`, Start: `npm start`. Add env: `NEXT_PUBLIC_API_URL=https://your-backend.railway.app` (use the backend’s public URL).
4. Railway gives each service a URL. Point the frontend’s `NEXT_PUBLIC_API_URL` to the backend URL.

**Limitations:** FFmpeg and browser-based scrapers (Puppeteer) may not be available or may need extra setup on Railway. AI video generation and some scrapers work best on a machine where you can install FFmpeg and Chrome.

---

### Option B: Vercel (frontend) + Render (backend)

- **Vercel:** Free tier for Next.js (frontend).
- **Render:** Free tier for one web service (backend).

**Backend on Render:**

1. [render.com](https://render.com) → New → Web Service.
2. Connect your GitHub repo. Root directory: `backend`. Build: `npm install`, Start: `npm start` (or `node server.js`).
3. Note the backend URL (e.g. `https://your-app.onrender.com`).

**Frontend on Vercel:**

1. [vercel.com](https://vercel.com) → New Project → Import your GitHub repo.
2. Root directory: `frontend`. Build/start use Next.js by default.
3. Environment variable: `NEXT_PUBLIC_API_URL=https://your-app.onrender.com` (your Render backend URL).
4. Deploy.

**Limitations:** Render free tier spins down after inactivity (first request can be slow). FFmpeg/browser scrapers may not be on the free tier; check Render docs.

---

### Option C: Run both on Render (two services)

1. **Backend:** New Web Service → repo, root `backend`, build/start as above.
2. **Frontend:** New Static Site or Web Service → repo, root `frontend`, build: `npm run build`, start: `npm start` (or use Render’s Next.js support if offered).
3. Set `NEXT_PUBLIC_API_URL` on the frontend to the backend service URL.

---

## 3. Before You Deploy

- **Environment:** Don’t commit `.env`. Set variables in the host’s dashboard (Railway, Vercel, Render).
- **Database:** The app uses SQLite by default. For production, use a hosted DB (e.g. PostgreSQL on Railway/Render) and point the backend to it.
- **Videos/storage:** Local `public/videos/` is in `.gitignore`. For production, use object storage (e.g. S3, Cloudflare R2) and configure the backend accordingly.
- **Scrapers & AI video:** Dependencies (FFmpeg, Chrome for Puppeteer) may require a paid or custom host; check each platform’s support.

---

## Quick reference

| Goal              | Action |
|-------------------|--------|
| Save code         | Push to GitHub (steps in §1). |
| Host backend only | Railway or Render (one service, root `backend`). |
| Host frontend only| Vercel (root `frontend`) with `NEXT_PUBLIC_API_URL` to your backend. |
| Host both free    | Render (2 services) or Railway (2 services from same repo). |
