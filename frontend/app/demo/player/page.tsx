'use client';

import { useEffect, useState } from 'react';
import { getPlaylists } from '@/lib/api';

declare global {
  interface Window {
    HeartVideoPlayer: any;
    HEARST_PLAYER_API_URL: string;
  }
}

export default function PlayerDemoPage() {
  const [playlistId, setPlaylistId] = useState<string>('demo');
  const [playlists, setPlaylists] = useState<any[]>([]);

  useEffect(() => {
    getPlaylists()
      .then(res => {
        const list = res.data || [];
        setPlaylists(list);
        // Default to most recent playlist (API returns ORDER BY updated_at DESC)
        if (list.length > 0) {
          setPlaylistId(list[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!playlistId) return;

    // Set API URL
    window.HEARST_PLAYER_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    
    // Remove existing player if any
    const existingPlayer = document.getElementById('hearst-video-player');
    if (existingPlayer) existingPlayer.remove();
    
    // Check if script already exists
    let script = document.querySelector(`script[src*="player.js"]`) as HTMLScriptElement;
    
    if (!script) {
      // Load player script
      script = document.createElement('script');
      script.src = `${window.HEARST_PLAYER_API_URL}/widgets/player.js`;
      document.body.appendChild(script);
    }
    
    const initPlayer = () => {
      if (window.HeartVideoPlayer) {
        // Remove any existing player instance
        const existing = document.getElementById('hearst-video-player');
        if (existing) existing.remove();
        
        try {
          new window.HeartVideoPlayer({
            playlistId: playlistId,
            brand: 'elle'
          });
        } catch (error) {
          // Error handled silently - player will not initialize
        }
      }
    };
    
    if (script.complete || script.readyState === 'complete') {
      initPlayer();
    } else {
      script.onload = initPlayer;
      script.onerror = () => {
        // Error handled silently - player script failed to load
      };
    }
    
    return () => {
      // Cleanup
      const player = document.getElementById('hearst-video-player');
      if (player) player.remove();
    };
  }, [playlistId]);

  return (
    <div className="min-h-screen bg-white">
      {/* Elle.com-style Header */}
      <header className="border-b border-gray-200 sticky top-0 bg-white z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-3xl font-bold tracking-tight">ELLE</div>
            <nav className="hidden md:flex gap-6 text-sm font-medium">
              <a href="#" className="text-gray-900 hover:text-gray-700">Fashion</a>
              <a href="#" className="text-gray-900 hover:text-gray-700">Beauty</a>
              <a href="#" className="text-gray-900 hover:text-gray-700">Culture</a>
              <a href="#" className="text-gray-900 hover:text-gray-700">Living</a>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        {/* Article Header */}
        <div className="mb-6">
          <div className="text-sm text-gray-700 mb-1 font-semibold uppercase tracking-wide">FASHION</div>
          <h1 className="text-4xl font-bold mb-3 leading-tight text-gray-900">
            The Best Fashion Trends to Watch This Season
          </h1>
          <div className="text-sm text-gray-700 mb-4">
            By <span className="font-semibold text-gray-900">Jane Smith</span> • February 4, 2024
          </div>
          <div className="w-full aspect-video max-h-80 bg-gray-200 rounded-lg mb-6 flex items-center justify-center text-gray-400">
            <span className="text-sm">Hero Image</span>
          </div>
        </div>

        {/* Article Content — tighter spacing */}
        <article className="prose prose-lg max-w-none prose-p:mb-4 prose-headings:mt-6 prose-headings:mb-3">
          <p className="text-xl text-gray-900 leading-relaxed font-light">
            As we step into a new season, fashion enthusiasts are eagerly anticipating the trends that will define the coming months. From bold color choices to innovative silhouettes, this season promises to be one of the most exciting in recent memory.
          </p>

          <p className="text-gray-900 leading-relaxed">
            Designers have been pushing boundaries, experimenting with textures, patterns, and cuts that challenge traditional notions of style. The runway shows have been nothing short of spectacular, with each collection telling a unique story about the future of fashion.
          </p>

          <h2 className="text-2xl font-bold text-gray-900">Color Trends</h2>
          <p className="text-gray-900 leading-relaxed">
            This season, we're seeing a dramatic shift toward vibrant, saturated colors. Electric blues, fiery oranges, and deep purples are making their way from the runway to the streets. These bold choices reflect a growing confidence in personal style expression.
          </p>
          <p className="text-gray-800 leading-relaxed">
            The color palette isn't just about individual hues—it's about how they're combined. Designers are creating unexpected pairings that somehow work perfectly together, teaching us that fashion rules are meant to be broken.
          </p>

          <h2 className="text-2xl font-bold text-gray-900">Silhouette Innovation</h2>
          <p className="text-gray-900 leading-relaxed">
            Silhouettes are getting more interesting by the day. We're seeing exaggerated shoulders, cinched waists, and flowing hemlines that create dynamic shapes. The focus is on creating a strong, confident presence through clothing.
          </p>
          <p className="text-gray-800 leading-relaxed">
            The oversized trend continues to evolve, with designers finding new ways to play with proportions. It's not just about wearing something big—it's about understanding how different volumes work together to create a cohesive look.
          </p>

          <h2 className="text-2xl font-bold text-gray-900">Sustainable Fashion</h2>
          <p className="text-gray-900 leading-relaxed">
            Perhaps the most important trend this season isn't about aesthetics at all—it's about sustainability. More designers are committing to eco-friendly practices, using recycled materials and ethical production methods.
          </p>
          <p className="text-gray-800 leading-relaxed">
            Consumers are becoming more conscious of their fashion choices, and the industry is responding. This shift toward sustainability isn't just a trend—it's a movement that's reshaping the entire fashion landscape.
          </p>

          <div className="my-6 p-4 bg-gray-100 border-l-4 border-gray-900">
            <p className="text-lg italic text-gray-900">
              "Fashion is not something that exists in dresses only. Fashion is in the sky, in the street, fashion has to do with ideas, the way we live, what is happening."
            </p>
            <p className="text-sm text-gray-700 mt-1 font-medium">— Coco Chanel</p>
          </div>

          <p className="text-gray-900 leading-relaxed">
            As we look ahead, it's clear that fashion is becoming more personal, more expressive, and more responsible. The trends we're seeing now are just the beginning of what promises to be an exciting evolution in how we think about and wear clothing.
          </p>
          <p className="text-gray-800 leading-relaxed">
            Whether you're a trendsetter or someone who prefers timeless classics, there's something in this season's collections for everyone. The key is to find what resonates with your personal style and wear it with confidence.
          </p>

          <h2 className="text-2xl font-bold text-gray-900">More Fashion News</h2>
          <p className="text-gray-900 leading-relaxed">
            Stay tuned for more coverage of the latest fashion trends, designer spotlights, and style tips. Our team is constantly scouting the best looks from runways, streets, and red carpets around the world.
          </p>
        </article>
      </main>

      {/* Playlist Selector — left side so sticky player (bottom-right) stays visible */}
      <div className="fixed bottom-20 left-6 bg-white border-2 border-gray-900 rounded-lg shadow-xl p-4 z-40 max-w-xs">
        <div className="text-xs font-bold mb-2 text-gray-900 uppercase tracking-wide">DEMO: Select Playlist</div>
        <select
          value={playlistId}
          onChange={(e) => setPlaylistId(e.target.value)}
          className="w-full text-sm border-2 border-gray-300 rounded px-3 py-2 text-gray-900 bg-white focus:border-gray-900 focus:outline-none"
        >
          <option value="demo">Recent videos</option>
          {playlists.map((p: any) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="text-xs text-gray-700 mt-2 font-medium">
          Player appears in bottom-right corner
        </div>
      </div>
    </div>
  );
}
