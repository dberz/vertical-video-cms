'use client';

interface VideoFiltersProps {
  filters: {
    brand: string;
    platform: string;
    source: string;
    status: string;
    search: string;
  };
  onChange: (filters: any) => void;
}

export default function VideoFilters({ filters, onChange }: VideoFiltersProps) {
  const updateFilter = (key: string, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow mb-6 border border-gray-200">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-900">Search</label>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Search videos..."
            className="w-full border-2 border-gray-300 rounded px-3 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-900">Brand</label>
          <select
            value={filters.brand}
            onChange={(e) => updateFilter('brand', e.target.value)}
            className="w-full border-2 border-gray-300 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:border-gray-900 focus:outline-none"
          >
            <option value="">All Brands</option>
            <option value="elle">Elle</option>
            <option value="harpersbazaar">Harper's Bazaar</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-900">Platform</label>
          <select
            value={filters.platform}
            onChange={(e) => updateFilter('platform', e.target.value)}
            className="w-full border-2 border-gray-300 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:border-gray-900 focus:outline-none"
          >
            <option value="">All Platforms</option>
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="youtube">YouTube</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-900">Source</label>
          <select
            value={filters.source}
            onChange={(e) => updateFilter('source', e.target.value)}
            className="w-full border-2 border-gray-300 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:border-gray-900 focus:outline-none"
          >
            <option value="">All Sources</option>
            <option value="social">Social</option>
            <option value="ai">AI Generated</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-900">Status</label>
          <select
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="w-full border-2 border-gray-300 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:border-gray-900 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="disapproved">Disapproved</option>
          </select>
        </div>
      </div>
    </div>
  );
}
