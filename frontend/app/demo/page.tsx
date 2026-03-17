'use client';

import Link from 'next/link';

export default function DemoPage() {
  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Demo Pages</h1>
        
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Article (sticky player)</h2>
            <p className="text-gray-600 mb-4">
              See the sticky vertical video player on an article page
            </p>
            <Link
              href="/demo/player"
              className="inline-block px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              View Article Demo
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Carousel Widget</h2>
            <p className="text-gray-600 mb-4">
              See the horizontal video carousel
            </p>
            <Link
              href="/demo/carousel"
              className="inline-block px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              View Carousel Demo
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
