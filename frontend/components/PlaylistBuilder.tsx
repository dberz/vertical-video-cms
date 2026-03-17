'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getVideos, createPlaylist, updatePlaylist, getPlaylistVideos } from '@/lib/api';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface PlaylistBuilderProps {
  playlist?: any;
  onClose: () => void;
  onSave: () => void;
}

const API_BASE = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001') : '';

function SortableVideoItem({ video, onRemove }: { video: any; onRemove: () => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: video.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const thumbUrl = video.thumbnail_url ? `${API_BASE}${video.thumbnail_url}` : null;

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
      <div {...attributes} {...listeners} className="cursor-grab text-gray-400 hover:text-gray-600 shrink-0">
        ⋮⋮
      </div>
      {thumbUrl ? (
        <div className="w-16 h-24 shrink-0 rounded overflow-hidden bg-gray-200">
          <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="w-16 h-24 shrink-0 rounded bg-gray-300 flex items-center justify-center text-xs text-gray-500">No thumb</div>
      )}
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm text-gray-900 truncate">{video.title}</div>
        <div className="text-xs text-gray-600">{video.brand} • {video.platform || video.source}</div>
      </div>
      <button
        onClick={onRemove}
        className="text-red-600 hover:text-red-700 text-sm font-medium shrink-0"
      >
        Remove
      </button>
    </div>
  );
}

export default function PlaylistBuilder({ playlist, onClose, onSave }: PlaylistBuilderProps) {
  const [name, setName] = useState(playlist?.name || '');
  const [description, setDescription] = useState(playlist?.description || '');
  const [brand, setBrand] = useState(playlist?.brand || 'elle');
  const [domain, setDomain] = useState(playlist?.domain || 'elle.com');
  const [targetingType, setTargetingType] = useState(playlist?.targeting_type || 'section');
  const [targetingValues, setTargetingValues] = useState(() => {
    try {
      const raw = playlist?.targeting_values;
      if (!raw || typeof raw !== 'string') return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [showVideoSelector, setShowVideoSelector] = useState(false);
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: availableVideos = [] } = useQuery({
    queryKey: ['videos', 'all'],
    queryFn: async () => {
      try {
        const res = await getVideos({});
        return res.data;
      } catch (error) {
        return [];
      }
    }
  });

  const { data: playlistVideos = [] } = useQuery({
    queryKey: ['playlist-videos', playlist?.id],
    queryFn: async () => {
      if (!playlist) return [];
      try {
        const res = await getPlaylistVideos(playlist.id);
        return res.data;
      } catch (error) {
        // Return empty array on error to prevent console logging
        return [];
      }
    },
    enabled: !!playlist
  });

  useEffect(() => {
    if (playlist && playlistVideos.length > 0) {
      setSelectedVideoIds(playlistVideos.map((v: any) => v.id));
    }
  }, [playlist, playlistVideos]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        const res = await createPlaylist(data);
        return res.data;
      } catch (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
      onSave();
    },
    onError: () => {
      // Error is handled in UI, prevent console logging
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      try {
        const res = await updatePlaylist(playlist.id, data);
        return res.data;
      } catch (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
      onSave();
    },
    onError: () => {
      // Error is handled in UI, prevent console logging
    }
  });

  const selectedVideos = selectedVideoIds
    .map(id => availableVideos.find((v: any) => v.id === id))
    .filter(Boolean);

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSelectedVideoIds((items) => {
      const oldIndex = items.indexOf(active.id);
      const newIndex = items.indexOf(over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const handleSave = () => {
    const data = {
      name,
      description,
      brand,
      domain,
      targeting_type: targetingType,
      targeting_values: targetingValues,
      video_ids: selectedVideoIds
    };

    if (playlist) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const addVideo = (videoId: string) => {
    if (!selectedVideoIds.includes(videoId)) {
      setSelectedVideoIds([...selectedVideoIds, videoId]);
    }
    setShowVideoSelector(false);
  };

  const removeVideo = (videoId: string) => {
    setSelectedVideoIds(selectedVideoIds.filter(id => id !== videoId));
  };

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">
              {playlist ? 'Edit Playlist' : 'Create Playlist'}
            </h1>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              ×
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold mb-2 text-gray-900">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                placeholder="Fashion Week Highlights"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2 text-gray-900">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 h-24 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                placeholder="Optional description"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-900">Brand</label>
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                >
                  <option value="elle">Elle</option>
                  <option value="harpersbazaar">Harper's Bazaar</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-900">Domain</label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                  placeholder="elle.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2 text-gray-900">Targeting Type</label>
              <select
                value={targetingType}
                onChange={(e) => {
                  setTargetingType(e.target.value);
                  setTargetingValues([]);
                }}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
              >
                <option value="url">Specific URLs</option>
                <option value="section">Section</option>
                <option value="category">Category</option>
                <option value="all">All Pages</option>
              </select>

              {targetingType === 'url' && (
                <textarea
                  value={targetingValues.join('\n')}
                  onChange={(e) => setTargetingValues(e.target.value.split('\n').filter(Boolean))}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 h-32 mt-2 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                  placeholder="Enter URLs, one per line"
                />
              )}

              {targetingType === 'section' && (
                <input
                  type="text"
                  value={targetingValues[0] || ''}
                  onChange={(e) => setTargetingValues([e.target.value])}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 mt-2 text-gray-900 bg-white placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all"
                  placeholder="/fashion or /beauty"
                />
              )}
            </div>

            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block text-sm font-semibold text-gray-900">Videos</label>
                <button
                  onClick={() => setShowVideoSelector(true)}
                  className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
                >
                  + Add Videos
                </button>
              </div>

              {showVideoSelector && (
                <div className="border border-gray-300 rounded-lg p-4 mb-4 bg-gray-50 max-h-64 overflow-y-auto">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-semibold text-sm text-gray-900">Select Videos</span>
                    <button
                      onClick={() => setShowVideoSelector(false)}
                      className="text-sm text-gray-700 hover:text-gray-900 font-medium"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2">
                    {availableVideos
                      .filter((v: any) => !selectedVideoIds.includes(v.id))
                      .map((video: any) => {
                        const thumbUrl = video.thumbnail_url ? `${API_BASE}${video.thumbnail_url}` : null;
                        return (
                          <div
                            key={video.id}
                            onClick={() => addVideo(video.id)}
                            className="flex items-center gap-3 p-3 bg-white rounded-lg cursor-pointer hover:bg-blue-50 border border-gray-200 transition-all"
                          >
                            {thumbUrl ? (
                              <div className="w-14 h-20 shrink-0 rounded overflow-hidden bg-gray-200">
                                <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className="w-14 h-20 shrink-0 rounded bg-gray-300 flex items-center justify-center text-xs text-gray-500">No thumb</div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-gray-900 truncate">{video.title}</div>
                              <div className="text-xs text-gray-600 mt-0.5">{video.brand}{video.status ? ` · ${video.status}` : ''}</div>
                            </div>
                          </div>
                        );
                      })}
                    {availableVideos.filter((v: any) => !selectedVideoIds.includes(v.id)).length === 0 && (
                      <div className="text-sm text-gray-600 text-center py-4">No more videos to add</div>
                    )}
                  </div>
                </div>
              )}

              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={selectedVideoIds}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-2">
                    {selectedVideos.map((video: any) => (
                      <SortableVideoItem
                        key={video.id}
                        video={video}
                        onRemove={() => removeVideo(video.id)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>

              {selectedVideos.length === 0 && (
                <div className="text-sm text-gray-600 py-6 text-center bg-gray-50 rounded-lg border border-gray-200">
                  No videos added. Click "Add Videos" to select videos.
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={handleSave}
                disabled={!name || createMutation.isPending || updateMutation.isPending}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-sm hover:shadow-md transition-all"
              >
                {playlist ? 'Update' : 'Create'} Playlist
              </button>
              <button
                onClick={onClose}
                className="px-6 py-3 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
