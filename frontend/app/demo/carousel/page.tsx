'use client';

import { useEffect, useState } from 'react';

const CAROUSEL_CONFIG_KEY = 'hearst_carousel_config';

declare global {
  interface Window {
    HeartVideoCarousel: any;
    HEARST_CAROUSEL_API_URL: string;
  }
}

export default function CarouselDemoPage() {
  const [moduleTitle, setModuleTitle] = useState('TRENDING SHORTS');
  const [showArrows, setShowArrows] = useState(true);
  const [configReady, setConfigReady] = useState(false);

  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(CAROUSEL_CONFIG_KEY) : null;
      if (raw) {
        const c = JSON.parse(raw);
        if (c.moduleTitle) setModuleTitle(c.moduleTitle);
        if (typeof c.showArrows === 'boolean') setShowArrows(c.showArrows);
      }
    } catch (_) {}
    setConfigReady(true);
  }, []);

  useEffect(() => {
    if (!configReady) return;
    window.HEARST_CAROUSEL_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    const script = document.createElement('script');
    script.src = `${window.HEARST_CAROUSEL_API_URL}/widgets/carousel.js`;
    document.body.appendChild(script);
  }, [configReady]);

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-200 sticky top-0 bg-white z-50">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="text-2xl font-bold tracking-tight text-gray-900">ELLE</div>
          <nav className="hidden md:flex gap-6 text-sm font-medium mt-2 text-gray-600">
            <a href="#">Fashion</a>
            <a href="#">Beauty</a>
            <a href="#">Culture</a>
            <a href="#">Living</a>
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        <article>
          <div className="mb-4">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Beauty</div>
            <h1 className="text-3xl font-bold text-gray-900 leading-tight">
              The Best Hair and Nail Trends to Try This Season
            </h1>
            <div className="text-sm text-gray-600 mt-2">
              By <span className="font-semibold text-gray-900">Beauty Editor</span> • February 2024
            </div>
          </div>

          <p className="text-gray-900 leading-relaxed mb-4">
            From soap nails to galaxy-inspired cat eyes, this season’s looks are equal parts playful and polished.
            We asked stylists and nail artists for the trends they’re seeing everywhere—and how to get them at home.
          </p>

          <p className="text-gray-900 leading-relaxed mb-4">
            Whether you’re into minimal manicures or bold eye looks, there’s something here for every mood.
            Below, watch our favorite short-form tutorials and read the full stories for step-by-step guides.
          </p>

          {/* Embedded carousel — TRENDING SHORTS style */}
          <div className="my-8 py-6 border-t border-b border-gray-200">
            <div
              id="hearst-carousel-demo"
              data-hearst-carousel
              data-playlist-id="demo"
              data-module-title={moduleTitle}
              data-show-arrows={showArrows ? 'true' : 'false'}
              data-brand="elle"
            />
          </div>

          <p className="text-gray-900 leading-relaxed mb-4">
            The looks above are just a few of the formats taking over feeds and For You pages. Try pairing
            a claw clip with a soft blowout, or experiment with soap nails for a fresh take on classic French.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mt-6 mb-3">Read more</h2>
          <p className="text-sm text-gray-600">
            <a href="#" className="text-blue-600 hover:underline font-medium">Hair</a>
            {' · '}
            <a href="#" className="text-blue-600 hover:underline font-medium">Haircuts</a>
          </p>
        </article>
      </main>
    </div>
  );
}
