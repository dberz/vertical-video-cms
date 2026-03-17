'use client';

import { useState, useEffect } from 'react';

const STORAGE_KEY = 'hearst_advertising_config';

const defaultConfig = {
  preRollDelaySeconds: 3,
  midRollEveryVideos: 2,
  displayAdSkipAfterSeconds: 8,
  allowVerticalVideoAds: true,
  allowHorizontalVideoAds: true,
  allowDisplayAds: true,
};

export default function AdvertisingConfigPage() {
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
        <h1 className="text-3xl font-bold mb-6">Advertising configuration</h1>
        <p className="text-gray-600 mb-6">
          Control when and how ads appear in the vertical video experience. Pre-roll and mid-roll placement will be applied in the player once ad serving is connected.
        </p>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Sticky player</h2>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Pre-roll ad delay (seconds)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={config.preRollDelaySeconds}
                onChange={(e) => setConfig((c) => ({ ...c, preRollDelaySeconds: Number(e.target.value) || 0 }))}
                className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-gray-900"
              />
              <p className="text-xs text-gray-500 mt-1">Insert a pre-roll ad automatically after this many seconds of first content playback.</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Mid-roll ads (every N videos)</label>
            <select
              value={config.midRollEveryVideos}
              onChange={(e) => setConfig((c) => ({ ...c, midRollEveryVideos: Number(e.target.value) }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-gray-900"
            >
              <option value={2}>Every 2 videos</option>
              <option value={3}>Every 3 videos</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">Show a mid-roll ad between vertical video assets after the first one.</p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Display ads</h2>
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Show for (seconds) before skip</label>
              <input
                type="number"
                min={0}
                max={30}
                value={config.displayAdSkipAfterSeconds}
                onChange={(e) => setConfig((c) => ({ ...c, displayAdSkipAfterSeconds: Number(e.target.value) || 0 }))}
                className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-gray-900"
              />
              <p className="text-xs text-gray-500 mt-1">Display ads (e.g. static or rich media) are shown for this long before the user can skip or continue.</p>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Ad formats</h2>
            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={config.allowVerticalVideoAds}
                  onChange={(e) => setConfig((c) => ({ ...c, allowVerticalVideoAds: e.target.checked }))}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600"
                />
                <span className="text-sm font-medium text-gray-900">Vertical video ads</span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={config.allowHorizontalVideoAds}
                  onChange={(e) => setConfig((c) => ({ ...c, allowHorizontalVideoAds: e.target.checked }))}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600"
                />
                <span className="text-sm font-medium text-gray-900">Horizontal video ads</span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={config.allowDisplayAds}
                  onChange={(e) => setConfig((c) => ({ ...c, allowDisplayAds: e.target.checked }))}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600"
                />
                <span className="text-sm font-medium text-gray-900">Display ads (image / rich media)</span>
              </label>
            </div>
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

        <p className="mt-6 text-sm text-gray-500">
          Ad serving (VAST, DFP, or other demand) can be wired to these settings in a future update.
        </p>
      </div>
    </div>
  );
}
