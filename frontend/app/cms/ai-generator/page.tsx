'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { generateAIVideoStream, type AIVideoProgress } from '@/lib/api';

const DURATION_OPTIONS = [15, 30, 60] as const;

const STEP_LABELS: Record<string, string> = {
  scraping: 'Reading article…',
  chunks: 'Preparing script…',
  download: 'Downloading assets…',
  compose: 'Composing video…',
  segment: 'Rendering segments…',
  thumbnail: 'Creating thumbnail…',
  done: 'Done',
};

function progressMessage(event: AIVideoProgress & Record<string, unknown>): string {
  const step = event.step || '';
  if (step === 'segment' && typeof event.segmentIndex === 'number' && typeof event.segmentTotal === 'number') {
    return `Rendering segment ${event.segmentIndex + 1} of ${event.segmentTotal}`;
  }
  return STEP_LABELS[step] || event.message || step || 'Working…';
}

export default function AIGeneratorPage() {
  const [url, setUrl] = useState('');
  const [brand, setBrand] = useState('elle');
  const [duration, setDuration] = useState<number>(15);
  const [progress, setProgress] = useState<AIVideoProgress & Record<string, unknown> | null>(null);
  const queryClient = useQueryClient();

  const generateMutation = useMutation({
    mutationFn: async (input: { url: string; brand: string; targetDurationSeconds: number }) => {
      const { url: articleUrl, brand: articleBrand, targetDurationSeconds } = input;
      const u = (articleUrl ?? url).trim();
      if (!u) throw new Error('Enter an article URL');
      setProgress({ step: 'scraping' });
      return generateAIVideoStream(u, articleBrand || brand, targetDurationSeconds, (event) => {
        setProgress(event);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setUrl('');
      setProgress(null);
    },
    onError: () => {
      setProgress(null);
    },
  });

  const lastResult = generateMutation.data;
  const isPending = generateMutation.isPending;

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-900">AI Video Generator</h1>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-2 text-gray-900">Brand</label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
              >
                <option value="elle">Elle</option>
                <option value="harpersbazaar">Harper&apos;s Bazaar</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2 text-gray-900">Video duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
              >
                {DURATION_OPTIONS.map((d) => (
                  <option key={d} value={d}>{d} seconds</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2 text-gray-900">Article URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.elle.com/fashion/..."
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
              />
              <p className="text-xs text-gray-600 mt-2">
                Enter the URL of an article to generate a vertical video from
              </p>
            </div>

            <button
              onClick={() => generateMutation.mutate({ url, brand, targetDurationSeconds: duration })}
              disabled={isPending || !url?.trim()}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-sm hover:shadow-md transition-all"
            >
              {isPending ? 'Generating Video…' : 'Generate Video'}
            </button>

            {isPending && progress && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                <p className="text-sm text-blue-900 font-medium">{progressMessage(progress)}</p>
                {typeof progress.segmentTotal === 'number' && progress.segmentTotal > 0 && (
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${((progress.segmentIndex ?? 0) + 1) / progress.segmentTotal * 100}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {generateMutation.isSuccess && lastResult && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-3">
                <p className="text-sm text-green-900 font-medium">
                  ✓ Video generated successfully.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/cms/videos"
                    className="inline-flex items-center px-4 py-2 bg-green-700 text-white rounded-lg hover:bg-green-800 text-sm font-medium"
                  >
                    View in library
                  </Link>
                  {lastResult.articleUrl && (
                    <a
                      href={lastResult.articleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-white border border-green-600 text-green-800 rounded-lg hover:bg-green-100 text-sm font-medium"
                    >
                      Read full story →
                    </a>
                  )}
                </div>
              </div>
            )}

            {generateMutation.isError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-900 font-medium">
                  Error: {generateMutation.error?.response?.data?.error || (generateMutation.error as Error)?.message || 'Generation failed'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
