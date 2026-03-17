import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds for normal requests
});

// Long timeout for scrape/AI (browser + page load + download can take 1–2 min)
const LONG_TIMEOUT = 120000; // 2 minutes

// Add request interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error') || !error.response) {
      const networkError = new Error('Cannot connect to backend server. Make sure it is running on port 3001.');
      (networkError as any).code = 'ERR_NETWORK';
      (networkError as any).isNetworkError = true;
      return Promise.reject(networkError);
    }
    return Promise.reject(error);
  }
);

// Scraping (long timeout: browser + page load + download)
export const scrapeInstagram = (username?: string, brand?: string, videoUrl?: string) =>
  api.post('/scrape/instagram', { username: username ?? '', brand, videoUrl: videoUrl ?? '' }, { timeout: LONG_TIMEOUT });

// Instagram: send direct video URL from user's browser (bookmarklet). No Puppeteer.
export const submitInstagramFromBrowser = (videoUrl: string, brand?: string, pageUrl?: string) =>
  api.post('/scrape/instagram-from-browser', { videoUrl, brand, pageUrl }, { timeout: 60000 });

// Instagram: upload a video file. Use fetch() so we don't send application/json (axios default would break multipart).
export const uploadInstagramVideo = async (file: File, brand?: string, pageUrl?: string, title?: string) => {
  const form = new FormData();
  form.append('video', file);
  if (brand) form.append('brand', brand);
  if (pageUrl) form.append('pageUrl', pageUrl);
  if (title) form.append('title', title);
  const base = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_API_URL || `${window.location.protocol}//${window.location.hostname}:3001`) : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  let res: Response;
  try {
    res = await fetch(`${base}/api/scrape/instagram-upload`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(120000),
    });
  } catch (e) {
    const err = e as Error;
    throw Object.assign(new Error(err.message?.includes('fetch') ? 'Cannot connect to backend. Is it running on port 3001?' : err.message), { response: { data: { error: err.message } } });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data?.error || data?.message || `Upload failed (${res.status})`), { response: { status: res.status, data } });
  return { data };
};

export const scrapeTikTok = (username: string, brand?: string) =>
  api.post('/scrape/tiktok', { username, brand }, { timeout: LONG_TIMEOUT });

export const scrapeYouTube = (channelId: string, brand?: string) =>
  api.post('/scrape/youtube', { channelId, brand }, { timeout: LONG_TIMEOUT });

// AI Video (long timeout: scrape article + generate video)
export const generateAIVideo = (url: string, brand?: string, targetDurationSeconds?: number) =>
  api.post('/ai-video/generate', { url, brand, targetDurationSeconds }, { timeout: LONG_TIMEOUT });

export type AIVideoProgress = {
  step: string;
  message?: string;
  segmentIndex?: number;
  segmentTotal?: number;
};

/** Generate AI video with streaming progress (NDJSON). Calls onProgress for each event; resolves with final result. */
export async function generateAIVideoStream(
  url: string,
  brand: string,
  targetDurationSeconds: number,
  onProgress: (event: AIVideoProgress & Record<string, unknown>) => void
): Promise<{ success: boolean; videoId: string; videoUrl: string; articleUrl?: string }> {
  const res = await fetch(`${API_URL}/api/ai-video/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, brand, targetDurationSeconds, stream: true }),
    signal: AbortSignal.timeout(600000),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || `Request failed (${res.status})`);
  }
  const reader = res.body?.getReader();
  if (!reader) throw new Error('No response body');
  const dec = new TextDecoder();
  let buffer = '';
  let result: { success: boolean; videoId: string; videoUrl: string; articleUrl?: string } | null = null;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += dec.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const data = JSON.parse(trimmed) as AIVideoProgress & Record<string, unknown>;
        if (data.step === 'done' && data.videoId) {
          result = { success: true, videoId: data.videoId as string, videoUrl: data.videoUrl as string, articleUrl: data.articleUrl as string | undefined };
        } else if (data.step === 'error') {
          throw new Error((data.error as string) || 'Generation failed');
        }
        onProgress(data);
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
  if (!result) throw new Error('No result from server');
  return result;
}

// Videos
export const getVideos = (params?: {
  brand?: string;
  platform?: string;
  source?: string;
  status?: string;
  search?: string;
}) => api.get('/videos', { params });

export const getVideo = (id: string) => api.get(`/videos/${id}`);

export const updateVideo = (id: string, data: { title?: string; description?: string }) =>
  api.patch(`/videos/${id}`, data);

export const approveVideo = (id: string) => api.patch(`/videos/${id}/approve`);

export const disapproveVideo = (id: string, reason?: string) =>
  api.patch(`/videos/${id}/disapprove`, { reason });

export const deleteVideo = (id: string) => api.delete(`/videos/${id}`);

// Playlists
export const getPlaylists = () => api.get('/playlists');

export const createPlaylist = (data: any) => api.post('/playlists', data);

export const getPlaylist = (id: string) => api.get(`/playlists/${id}`);

export const getPlaylistVideos = (id: string) => api.get(`/playlists/${id}/videos`);

export const updatePlaylist = (id: string, data: any) => api.patch(`/playlists/${id}`, data);

export const deletePlaylist = (id: string) => api.delete(`/playlists/${id}`);

// Demo endpoints
export const addDemoInstagramVideos = (brand?: string, count?: number) =>
  api.post('/demo/add-instagram-videos', { brand, count });

export const addDemoTikTokVideos = (brand?: string, count?: number) =>
  api.post('/demo/add-tiktok-videos', { brand, count });

// Storage endpoints
export const getStorageStats = () => api.get('/storage/stats');

export const listStoredVideos = (platform?: string, date?: string) =>
  api.get('/storage/list', { params: { platform, date } });

export default api;
