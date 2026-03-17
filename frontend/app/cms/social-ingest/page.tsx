'use client';

import { useState, useMemo, useCallback } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { scrapeTikTok, scrapeYouTube, scrapeInstagram, uploadInstagramVideo } from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:3001` : 'http://localhost:3001');

async function checkBackendHealth(): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_URL}/api/health`, { method: 'GET' });
  return { ok: res.ok };
}

export default function SocialIngestPage() {
  const [instagramReelUrl, setInstagramReelUrl] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [urlSuccess, setUrlSuccess] = useState(false);
  const [tiktokUsername, setTiktokUsername] = useState('elleusa');
  const [youtubeChannelId, setYoutubeChannelId] = useState('');
  const [brand, setBrand] = useState('elle');
  const [bookmarkletCopied, setBookmarkletCopied] = useState(false);
  const [bookmarkletCopyError, setBookmarkletCopyError] = useState(false);
  const [bookmarkletHintShown, setBookmarkletHintShown] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const queryClient = useQueryClient();

  const { data: backendOk, isSuccess: backendChecked } = useQuery({
    queryKey: ['backend-health', API_URL],
    queryFn: checkBackendHealth,
    retry: false,
    refetchOnWindowFocus: true,
    staleTime: 10000,
  });

  // Improved bookmarklet: multiple fallback strategies + loading overlay + better errors
  const instagramBookmarkletHref = useMemo(() => {
    const apiEndpoint = `${API_URL}/api/scrape/instagram-from-browser`;
    const brandEscaped = brand.replace(/'/g, "\\'");
    return (
      "javascript:(function(){var apiUrl='" + apiEndpoint + "';var brand='" + brandEscaped + "';" +
      "function getMeta(){var og=document.querySelector('meta[property=\"og:video\"]');if(og)return og.content;" +
      "var o2=document.querySelector('meta[property=\"og:video:secure_url\"]');if(o2)return o2.content;return null;}" +
      "function getVideo(){var v=document.querySelector('video');if(!v)return null;" +
      "if(v.currentSrc&&v.currentSrc.indexOf('cdninstagram')!==-1)return v.currentSrc;" +
      "if(v.src&&v.src.indexOf('cdninstagram')!==-1)return v.src;" +
      "var srcs=v.querySelectorAll('source');for(var i=0;i<srcs.length;i++)if(srcs[i].src&&srcs[i].src.indexOf('cdninstagram')!==-1)return srcs[i].src;return null;}" +
      "function getJSON(){var s=document.querySelectorAll('script[type=\"application/json\"]');var find=function(o){if(!o||typeof o!=='object')return null;" +
      "if(o.video_url&&o.video_url.indexOf('cdninstagram')!==-1)return o.video_url;" +
      "if(Array.isArray(o.video_versions)&&o.video_versions[0]&&o.video_versions[0].url)return o.video_versions[0].url;" +
      "for(var k in o){var r=find(o[k]);if(r)return r;}return null;};" +
      "for(var i=0;i<s.length;i++){try{var d=JSON.parse(s[i].textContent);var u=find(d);if(u)return u;}catch(e){}}return null;}" +
      "function getWindow(){if(!window.__additionalDataLoaded)return null;try{var d=Object.values(window.__additionalDataLoaded);for(var j=0;j<d.length;j++)if(d[j]&&d[j].data&&d[j].data.xdt_shortcode_media&&d[j].data.xdt_shortcode_media.video_url)return d[j].data.xdt_shortcode_media.video_url;}catch(e){}return null;}" +
      "var videoUrl=getMeta()||getVideo()||getJSON()||getWindow();" +
      "if(!videoUrl){alert('Could not find video on this page. Make sure you are on an Instagram Reel or video post page.');return;}" +
      "var pageUrl=window.location.href;var titleEl=document.querySelector('meta[property=\"og:title\"]');var title=titleEl?titleEl.content:'Instagram Video';" +
      "var ov=document.createElement('div');ov.style.cssText='position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.8);z-index:999999;display:flex;align-items:center;justify-content:center;';" +
      "ov.innerHTML='<div style=\"background:white;padding:30px;border-radius:10px;text-align:center;\"><div style=\"font-size:24px;margin-bottom:10px;\">Sending to CMS...</div></div>';document.body.appendChild(ov);" +
      "fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({videoUrl:videoUrl,pageUrl:pageUrl,title:title,brand:brand})})" +
      ".then(function(r){if(!r.ok)return r.text().then(function(t){throw new Error('Server '+r.status);});return r.json();})" +
      ".then(function(d){document.body.removeChild(ov);if(d.success)alert('Video sent to CMS!');else alert('Failed: '+(d.error||d.message||'Unknown'));})" +
      ".catch(function(e){document.body.removeChild(ov);alert('Could not reach CMS. '+e.message+' Make sure the backend is running at '+apiUrl);});})();"
    );
  }, [brand]);

  const handlePullFromUrl = useCallback(async () => {
    setUrlError('');
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setUrlError('Please enter an Instagram URL');
      return;
    }
    if (!trimmed.includes('instagram.com')) {
      setUrlError('Must be an Instagram URL (instagram.com/reel/... or instagram.com/p/...)');
      return;
    }
    setIsLoadingUrl(true);
    try {
      const res = await scrapeInstagram('', brand, trimmed);
      if (res.data?.success) {
        setUrlInput('');
        setUrlError('');
        setUrlSuccess(true);
        setTimeout(() => setUrlSuccess(false), 5000);
        queryClient.invalidateQueries({ queryKey: ['videos'] });
      } else {
        setUrlError(res.data?.error || res.data?.message || 'Scraping failed');
      }
    } catch (err: unknown) {
      const ax = err as { response?: { data?: { error?: string; message?: string }; status?: number }; message?: string };
      const serverMessage = ax.response?.data?.message ?? ax.response?.data?.error;
      let message = serverMessage || (ax.message as string) || 'Scraping failed';
      if (message.includes('Chrome') || message.includes('browser') || message.includes('Browser')) {
        message = 'Browser-based scraping failed. Please use the bookmarklet instead: open the reel in Instagram and click "Send to CMS".';
      } else if (message.includes('Could not extract') || message.includes('extract video')) {
        message = 'Could not extract video from this URL. The post might be private or require login. Try the bookmarklet instead.';
      } else if (message.includes('Connection') || message.includes('ECONNRESET') || message.includes('socket')) {
        message = 'Network error. Check your connection and try again, or use the bookmarklet.';
      } else if (ax.response?.status === 503 || ax.response?.status === 504) {
        message = 'Request timed out or connection failed. Use the bookmarklet for a more reliable result.';
      }
      setUrlError(message);
    } finally {
      setIsLoadingUrl(false);
    }
  }, [urlInput, brand, queryClient]);

  const copyBookmarklet = useCallback(() => {
    setBookmarkletCopyError(false);
    const text = instagramBookmarkletHref;

    const fallbackCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        const ok = document.execCommand('copy');
        if (ok) {
          setBookmarkletCopied(true);
          setTimeout(() => setBookmarkletCopied(false), 2000);
        } else {
          setBookmarkletCopyError(true);
          setTimeout(() => setBookmarkletCopyError(false), 3000);
        }
      } catch {
        setBookmarkletCopyError(true);
        setTimeout(() => setBookmarkletCopyError(false), 3000);
      }
      document.body.removeChild(ta);
    };

    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        () => {
          setBookmarkletCopied(true);
          setTimeout(() => setBookmarkletCopied(false), 2000);
        },
        () => fallbackCopy()
      );
    } else {
      fallbackCopy();
    }
  }, [instagramBookmarkletHref]);

  const handleUploadVideo = useCallback(async () => {
    if (!uploadFile) return;
    setUploadError('');
    setUploading(true);
    try {
      await uploadInstagramVideo(uploadFile, brand, undefined, 'Instagram Video');
      setUploadFile(null);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 5000);
      queryClient.invalidateQueries({ queryKey: ['videos'] });
    } catch (err: unknown) {
      const e = err as { message?: string; response?: { data?: { error?: string } } };
      setUploadError(e.response?.data?.error || e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [uploadFile, brand, queryClient]);

  const tiktokMutation = useMutation({
    mutationFn: async () => {
      try {
        const res = await scrapeTikTok(tiktokUsername, brand);
        return res.data;
      } catch (error) {
        // Re-throw to let React Query handle it, but prevent console logging
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
    },
    onError: () => {
      // Error is handled in UI, prevent console logging
      // Errors are already displayed to the user via isError state
    }
  });

  const youtubeMutation = useMutation({
    mutationFn: async () => {
      try {
        const res = await scrapeYouTube(youtubeChannelId, brand);
        return res.data;
      } catch (error) {
        // Re-throw to let React Query handle it, but prevent console logging
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
    },
    onError: () => {
      // Error is handled in UI, prevent console logging
      // Errors are already displayed to the user via isError state
    }
  });

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-900">Social Media Ingest</h1>

        {typeof window !== 'undefined' && backendChecked && !backendOk?.ok && (
          <div className="mb-6 rounded-xl border p-4 bg-red-50 border-red-200">
            <div className="text-red-800 text-sm">
              <p className="font-semibold">Backend not reachable.</p>
              <p className="mt-2">Start it from the <strong>project root</strong> (Vertical Video CMS folder):</p>
              <pre className="mt-2 p-3 bg-red-100 rounded text-xs font-mono overflow-x-auto">npm run dev</pre>
              <p className="mt-2">That runs both backend (port 3001) and frontend (3000). Or run only the backend: <code className="bg-red-100 px-1 rounded">npm run backend</code></p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-gray-200">
          <label className="block text-sm font-semibold mb-3 text-gray-900">Brand</label>
          <select
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
          >
            <option value="elle">Elle</option>
            <option value="harpersbazaar">Harper's Bazaar</option>
          </select>
        </div>

        <div className="space-y-6">
          {/* Instagram — upload is the reliable path */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-semibold mb-2 text-gray-900">Instagram</h2>
            <p className="text-sm text-gray-600 mb-4">
              Instagram blocks most automated access. The option that works is <strong>upload</strong> (below). URL import and bookmarklet often fail.
            </p>
            <p className="text-sm text-gray-600 mb-4">
              Use your own browser where you’re already logged into Instagram. No Chrome/Puppeteer on the server.
            </p>
            <ol className="list-decimal list-inside space-y-3 text-gray-800">
              <li>
                <strong>Be logged in</strong> to Instagram in this browser (or the one you’ll use in step 2).
              </li>
              <li>
                <strong>Open the reel</strong> you want. Paste a link below and click “Open in new tab”, or go to Instagram and open the reel.
              </li>
              <li>
                <strong>While on the reel page</strong>, click the “Send to CMS” bookmarklet to save the video.
              </li>
            </ol>
            <div className="mt-4 space-y-3">
              <div className="mb-5 rounded-xl border-2 border-green-300 bg-green-50 p-5">
                <h3 className="text-base font-semibold text-green-900 mb-1">Upload video — the option that actually works</h3>
                <p className="text-sm text-green-800 mb-4">
                  Instagram blocks scraping and bookmarklets are flaky. Download the reel yourself (screen record, or any &quot;download Instagram reel&quot; tool), then upload the .mp4 here.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,.mp4,.mov,.webm"
                    onChange={(e) => { setUploadFile(e.target.files?.[0] ?? null); setUploadError(''); }}
                    className="text-sm text-gray-700 file:mr-2 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-green-600 file:text-white file:font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleUploadVideo}
                    disabled={uploading || !uploadFile}
                    className="px-5 py-2.5 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? 'Uploading...' : 'Upload to library'}
                  </button>
                </div>
                {uploadSuccess && <p className="mt-3 text-sm text-green-800 font-medium">Video added to library.</p>}
                {uploadError && <p className="mt-3 text-sm text-red-700">{uploadError}</p>}
              </div>
              <div className="mb-5">
                <label className="block text-sm font-semibold mb-2 text-gray-900">Paste reel or post URL (often fails)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="https://www.instagram.com/reel/... or /p/..."
                    value={urlInput}
                    onChange={(e) => { setUrlInput(e.target.value); setUrlError(''); }}
                    disabled={isLoadingUrl}
                    className="flex-1 border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none disabled:opacity-60"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={handlePullFromUrl}
                    disabled={isLoadingUrl || !urlInput.trim()}
                    className="px-5 py-3 rounded-lg bg-pink-600 text-white font-semibold hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {isLoadingUrl ? 'Importing...' : 'Import'}
                  </button>
                </div>
                {urlSuccess && (
                  <div className="mt-2 rounded-lg bg-green-50 border border-green-200 p-3">
                    <p className="text-sm text-green-800 font-medium">Video added to library.</p>
                  </div>
                )}
                {urlError && (
                  <div className="mt-2 rounded-lg bg-red-50 border border-red-200 p-3">
                    <p className="text-sm text-red-800">{urlError}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-900">Send to CMS (bookmarklet)</label>
                <p className="text-xs text-gray-600 mb-2">
                  Add the bookmarklet to Chrome, then open an Instagram reel and click the bookmark there. (Clicking it here does nothing—it must run on the reel page.)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={instagramBookmarkletHref}
                    onClick={(e) => {
                      e.preventDefault();
                      setBookmarkletHintShown(true);
                    }}
                    className="inline-block px-4 py-2 rounded-lg bg-pink-600 text-white font-semibold hover:bg-pink-700"
                  >
                    Send to CMS
                  </a>
                  <button
                    type="button"
                    onClick={copyBookmarklet}
                    className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 font-medium hover:bg-gray-300 text-sm"
                  >
                    {bookmarkletCopied ? 'Copied!' : bookmarkletCopyError ? 'Copy failed' : 'Copy bookmarklet'}
                  </button>
                  {bookmarkletCopyError && (
                    <span className="text-xs text-amber-700">Paste the “Send to CMS” link URL from the address bar after right‑click → Copy link.</span>
                  )}
                  <span className="text-xs text-gray-500">(Uses brand: {brand})</span>
                </div>
                <details className="mt-3 text-sm text-gray-700">
                  <summary className="cursor-pointer font-medium text-gray-900">How to add in Chrome (without dragging)</summary>
                  <ol className="list-decimal list-inside mt-2 space-y-1 text-gray-600">
                    <li>Click <strong>Copy bookmarklet</strong> above (the URL is now on your clipboard).</li>
                    <li>Bookmark this page: click the star in the address bar or press <kbd className="px-1.5 py-0.5 bg-gray-200 rounded text-xs font-mono">Ctrl+D</kbd> (Windows) / <kbd className="px-1.5 py-0.5 bg-gray-200 rounded text-xs font-mono">⌘+D</kbd> (Mac).</li>
                    <li>Right-click the bookmark you just added → <strong>Edit</strong> (or open Bookmark Manager via three dots → Bookmarks → Bookmark manager, then click the bookmark to edit).</li>
                    <li>Change the name to <strong>Send to CMS</strong>. In <strong>URL</strong>, delete the current URL and paste (<kbd className="px-1.5 py-0.5 bg-gray-200 rounded text-xs font-mono">Ctrl+V</kbd> / <kbd className="px-1.5 py-0.5 bg-gray-200 rounded text-xs font-mono">⌘+V</kbd>) the copied bookmarklet. The whole <code className="text-xs bg-gray-100 px-1 rounded">javascript:...</code> line must be in the URL field.</li>
                    <li>Save. Use the bookmark when you’re on an Instagram reel page.</li>
                  </ol>
                </details>
                {bookmarkletHintShown && (
                  <p className="mt-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    This only works on an Instagram reel page. Add the bookmarklet with &quot;Copy bookmarklet&quot; (see &quot;How to add in Chrome&quot; above), then open a reel and click the bookmark there.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* TikTok */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-semibold mb-5 text-gray-900">TikTok</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-900">Username</label>
                <input
                  type="text"
                  value={tiktokUsername}
                  onChange={(e) => setTiktokUsername(e.target.value)}
                  placeholder="@elleusa"
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                />
              </div>
              <button
                onClick={() => tiktokMutation.mutate()}
                disabled={tiktokMutation.isPending || !tiktokUsername}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-sm hover:shadow-md transition-all"
              >
                {tiktokMutation.isPending ? 'Scraping TikTok...' : 'Scrape TikTok (Last 5 videos)'}
              </button>
              {tiktokMutation.isSuccess && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-green-800 text-sm font-medium">
                    ✓ Success! {tiktokMutation.data?.success || 0} videos scraped.
                  </p>
                </div>
              )}
              {tiktokMutation.isError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-900 text-sm font-semibold">
                    Error: {tiktokMutation.error?.response?.data?.error || tiktokMutation.error?.message || 'Scraping failed'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* YouTube */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-semibold mb-5 text-gray-900">YouTube</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-900">Channel ID</label>
                <input
                  type="text"
                  value={youtubeChannelId}
                  onChange={(e) => setYoutubeChannelId(e.target.value)}
                  placeholder="UC..."
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                />
                <p className="text-xs text-gray-600 mt-2">
                  Find channel ID in YouTube channel URL or use channel username
                </p>
              </div>
              <button
                onClick={() => youtubeMutation.mutate()}
                disabled={youtubeMutation.isPending || !youtubeChannelId}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-sm hover:shadow-md transition-all"
              >
                {youtubeMutation.isPending ? 'Scraping...' : 'Scrape YouTube (Last 5 videos)'}
              </button>
              {youtubeMutation.isSuccess && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-green-800 text-sm font-medium">
                    ✓ Success! {youtubeMutation.data?.success || 0} videos scraped.
                  </p>
                </div>
              )}
              {youtubeMutation.isError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-900 text-sm font-semibold">
                    Error: {youtubeMutation.error?.response?.data?.error || youtubeMutation.error?.message || 'Scraping failed'}
                  </p>
                  {youtubeMutation.error?.code === 'ERR_NETWORK' && (
                    <p className="text-red-700 text-xs mt-1">
                      Make sure the backend server is running on port 3001
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
