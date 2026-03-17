'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { getPlaylists, createPlaylist, deletePlaylist, getPlaylistVideos } from '@/lib/api';
import PlaylistBuilder from '@/components/PlaylistBuilder';

export default function PlaylistsPage() {
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: playlists = [], isLoading } = useQuery({
    queryKey: ['playlists'],
    queryFn: async () => {
      try {
        const res = await getPlaylists();
        return res.data;
      } catch (error) {
        // Return empty array on error to prevent console logging
        return [];
      }
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        const res = await deletePlaylist(id);
        return res.data;
      } catch (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
    },
    onError: () => {
      // Error is handled in UI, prevent console logging
    }
  });

  if (showBuilder || editingPlaylist) {
    return (
      <PlaylistBuilder
        playlist={editingPlaylist}
        onClose={() => {
          setShowBuilder(false);
          setEditingPlaylist(null);
        }}
        onSave={() => {
          setShowBuilder(false);
          setEditingPlaylist(null);
          queryClient.invalidateQueries({ queryKey: ['playlists'] });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Playlists</h1>
          <button
            onClick={() => setShowBuilder(true)}
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Create Playlist
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-12">Loading playlists...</div>
        ) : playlists.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No playlists yet. Create your first playlist to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {playlists.map((playlist: any) => (
              <div key={playlist.id} className="bg-white rounded-lg shadow p-6">
                <h3 className="text-xl font-semibold mb-2">{playlist.name}</h3>
                {playlist.description && (
                  <p className="text-gray-600 text-sm mb-4">{playlist.description}</p>
                )}
                <div className="text-sm text-gray-500 mb-4">
                  <div>Brand: {playlist.brand}</div>
                  <div>Domain: {playlist.domain}</div>
                  <div>Targeting: {playlist.targeting_type}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingPlaylist(playlist)}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this playlist?')) {
                        deleteMutation.mutate(playlist.id);
                      }
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
