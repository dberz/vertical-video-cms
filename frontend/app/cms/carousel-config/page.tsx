'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'hearst_carousel_config';

const defaultConfig = {
  moduleTitle: 'TRENDING SHORTS',
  showArrows: true,
};

export default function CarouselConfigPage() {
  const [config, setConfig] = useState(defaultConfig);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setConfig({ ...defaultConfig, ...parsed });
      }
    } catch (_) {}
  }, []);

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (_) {}
  };

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Carousel configuration</h1>
        <p className="text-gray-600 mb-6">
          Configure how carousels appear when embedded in article content. These settings can be overridden per embed via data attributes.
        </p>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Module title</label>
            <input
              type="text"
              value={config.moduleTitle}
              onChange={(e) => setConfig((c) => ({ ...c, moduleTitle: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900"
              placeholder="e.g. TRENDING SHORTS"
            />
            <p className="text-xs text-gray-500 mt-1">Displayed as a label above the carousel (not a button).</p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="showArrows"
              checked={config.showArrows}
              onChange={(e) => setConfig((c) => ({ ...c, showArrows: e.target.checked }))}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="showArrows" className="text-sm font-medium text-gray-900">
              Show previous / next arrows
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={save}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
            >
              Save settings
            </button>
            {saved && <span className="text-sm text-green-600 font-medium">Saved.</span>}
          </div>
        </div>

        <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Preview</h2>
          <p className="text-sm text-gray-600 mb-4">
            See how the carousel looks with your settings on the demo article page.
          </p>
          <Link
            href="/demo/carousel"
            className="inline-block px-4 py-2 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-800"
          >
            Open carousel demo
          </Link>
        </div>
      </div>
    </div>
  );
}
