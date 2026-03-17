'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { getVideos, approveVideo, disapproveVideo, updateVideo, deleteVideo, uploadInstagramVideo } from '@/lib/api';
import VideoCard from '@/components/VideoCard';
import VideoPreviewModal from '@/components/VideoPreviewModal';
import VideoFilters from '@/components/VideoFilters';

export default function VideosPage() {
  const [filters, setFilters] = useState({
    brand: '',
    platform: '',
    source: '',
    status: '',
    search: ''
  });
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadBrand, setUploadBrand] = useState('elle');
  const queryClient = useQueryClient();

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ['videos', filters],
    queryFn: async () => {
      try {
        const res = await getVideos(filters);
        return res.data;
      } catch (error) {
        return [];
      }
    }
  });

  const toggleSelect = useCallback((id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await approveVideo(id);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setSelectedVideo(null);
      clearSelection();
    }
  });

  const disapproveMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      const res = await disapproveVideo(id, reason);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setSelectedVideo(null);
      clearSelection();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await deleteVideo(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setSelectedVideo(null);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.clear();
        return next;
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await updateVideo(id, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['videos'] });
    }
  });

  const handleBulkApprove = () => {
    selectedIds.forEach((id) => approveMutation.mutate(id));
  };

  const handleBulkDisapprove = () => {
    selectedIds.forEach((id) => disapproveMutation.mutate({ id }));
  };

  const handleBulkDelete = () => {
    if (typeof window !== 'undefined' && !window.confirm(`Permanently delete ${selectedIds.size} video(s)?`)) return;
    selectedIds.forEach((id) => deleteMutation.mutate(id));
  };

  const handleUpload = useCallback(async () => {
    if (!uploadFile) return;
    setUploadError('');
    setUploading(true);
    try {
      await uploadInstagramVideo(uploadFile, uploadBrand, undefined, 'Uploaded video');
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
  }, [uploadFile, uploadBrand, queryClient]);

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Video Library</h1>

        {/* Manual upload */}
        <div className="mb-6 bg-white rounded-xl shadow-sm p-4 border border-gray-200">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Upload video</h2>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={uploadBrand}
              onChange={(e) => setUploadBrand(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white"
            >
              <option value="elle">Elle</option>
              <option value="harpersbazaar">Harper&apos;s Bazaar</option>
            </select>
            <input
              type="file"
              accept="video/mp4,video/quicktime,.mp4,.mov,.webm"
              onChange={(e) => {
                setUploadFile(e.target.files?.[0] ?? null);
                setUploadError('');
              }}
              className="text-sm text-gray-700 file:mr-2 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:font-medium"
            />
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading || !uploadFile}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Uploading...' : 'Upload to library'}
            </button>
          </div>
          {uploadSuccess && <p className="mt-2 text-sm text-green-700 font-medium">Video added to library.</p>}
          {uploadError && <p className="mt-2 text-sm text-red-700">{uploadError}</p>}
        </div>

        <VideoFilters filters={filters} onChange={setFilters} />

        {/* Bulk actions bar */}
        {selectedIds.size > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-3 py-3 px-4 bg-blue-50 border border-blue-200 rounded-lg">
            <span className="text-sm font-semibold text-gray-900">{selectedIds.size} selected</span>
            <button
              type="button"
              onClick={handleBulkApprove}
              disabled={approveMutation.isPending}
              className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={handleBulkDisapprove}
              disabled={disapproveMutation.isPending}
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50"
            >
              Disapprove
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={deleteMutation.isPending}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="px-3 py-1.5 rounded-lg bg-gray-200 text-gray-800 text-sm font-medium hover:bg-gray-300"
            >
              Clear selection
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12 text-gray-900 font-medium">Loading videos...</div>
        ) : videos.length === 0 ? (
          <div className="text-center py-12 text-gray-700 font-medium">No videos found</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {videos.map((video: any) => (
              <VideoCard
                key={video.id}
                video={video}
                onClick={() => setSelectedVideo(video)}
                selected={selectedIds.has(video.id)}
                onSelect={(checked) => toggleSelect(video.id, checked)}
                onDelete={() => {
                  if (typeof window !== 'undefined' && window.confirm('Permanently delete this video?')) {
                    deleteMutation.mutate(video.id);
                  }
                }}
              />
            ))}
          </div>
        )}

        {selectedVideo && (
          <VideoPreviewModal
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
            onApprove={() => approveMutation.mutate(selectedVideo.id)}
            onDisapprove={(reason) => disapproveMutation.mutate({ id: selectedVideo.id, reason })}
            onUpdate={(data) => updateMutation.mutate({ id: selectedVideo.id, data })}
            isApproving={approveMutation.isPending}
            isDisapproving={disapproveMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}
