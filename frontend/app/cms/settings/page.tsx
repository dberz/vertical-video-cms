'use client';

import Link from 'next/link';

export default function SettingsPage() {
  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Settings</h1>
        <p className="text-gray-600 mb-8">Configure Carousel and Advertising options.</p>
        <div className="space-y-4">
          <Link
            href="/cms/carousel-config"
            className="block p-5 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-blue-300 hover:shadow transition-all"
          >
            <h2 className="text-lg font-semibold text-gray-900">Carousel</h2>
            <p className="text-sm text-gray-600 mt-1">Module title, arrows, and carousel widget behavior.</p>
          </Link>
          <Link
            href="/cms/advertising"
            className="block p-5 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-blue-300 hover:shadow transition-all"
          >
            <h2 className="text-lg font-semibold text-gray-900">Advertising</h2>
            <p className="text-sm text-gray-600 mt-1">Pre-roll delay, mid-roll frequency, display ads, and ad formats.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
