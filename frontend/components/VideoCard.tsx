'use client';

import { useRef, useState, useEffect } from 'react';

interface VideoCardProps {
  video: any;
  onClick: () => void;
  selected?: boolean;
  onSelect?: (checked: boolean) => void;
  onDelete?: () => void;
}

export default function VideoCard({ video, onClick, selected, onSelect, onDelete }: VideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isHovering, setIsHovering] = useState(false);

  // Play video when hover state shows the video element (ref is set after mount)
  useEffect(() => {
    if (!isHovering || !videoRef.current) return;
    const v = videoRef.current;
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    v.play().catch(() => {});
  }, [isHovering]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-600 text-white';
      case 'disapproved':
        return 'bg-red-600 text-white';
      default:
        return 'bg-yellow-500 text-gray-900';
    }
  };

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  const thumbnailUrl = video.thumbnail_url ? `${baseUrl}${video.thumbnail_url}` : null;
  const videoUrl = video.video_url ? `${baseUrl}${video.video_url}` : null;

  const handleMouseEnter = () => {
    if (videoUrl) setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  return (
    <div
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-lg transition-shadow relative"
    >
      <div className="aspect-[9/16] bg-gray-200 relative">
        {/* Checkbox top-left (when bulk selection enabled) */}
        {onSelect != null && (
          <div
            className="absolute top-2 left-2 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={selected ?? false}
              onChange={(e) => onSelect(e.target.checked)}
              className="w-5 h-5 rounded border-2 border-gray-300 bg-white cursor-pointer accent-blue-600"
            />
          </div>
        )}

        {/* Status label — top-left (or next to checkbox when selection is on) */}
        <div className={`absolute z-10 ${onSelect != null ? 'top-2 left-10' : 'top-2 left-2'}`}>
          <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(video.status)}`}>
            {video.status}
          </span>
        </div>

        {/* Delete button — top right */}
        {onDelete != null && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
            title="Delete video"
            aria-label="Delete video"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}

        {/* Thumbnail or video on hover */}
        {isHovering && videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        ) : thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={video.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-600 bg-gray-100">
            <span className="text-sm font-medium">No thumbnail</span>
          </div>
        )}

        {video.duration != null && (
          <div className="absolute bottom-2 right-2 bg-black/75 text-white text-xs px-2 py-1 rounded">
            {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-sm mb-1 line-clamp-2">{video.title}</h3>
        <div className="flex items-center gap-2 text-xs text-gray-700 font-medium">
          <span className="uppercase">{video.brand}</span>
          {video.platform && <span className="text-gray-500">•</span>}
          {video.platform && <span className="capitalize">{video.platform}</span>}
          {video.source && <span className="text-gray-500">•</span>}
          {video.source && <span className="uppercase">{video.source}</span>}
        </div>
      </div>
    </div>
  );
}
