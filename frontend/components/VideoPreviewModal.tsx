'use client';

import { useState } from 'react';

interface VideoPreviewModalProps {
  video: any;
  onClose: () => void;
  onApprove: () => void;
  onDisapprove: (reason: string) => void;
  onUpdate: (data: { title?: string; description?: string }) => void;
  isApproving: boolean;
  isDisapproving: boolean;
}

export default function VideoPreviewModal({
  video,
  onClose,
  onApprove,
  onDisapprove,
  onUpdate,
  isApproving,
  isDisapproving
}: VideoPreviewModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description || '');
  const [disapproveReason, setDisapproveReason] = useState('');
  const [showDisapproveForm, setShowDisapproveForm] = useState(false);

  const videoUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}${video.video_url}`;

  const handleSave = () => {
    onUpdate({ title, description });
    setIsEditing(false);
  };

  const handleDisapprove = () => {
    if (disapproveReason.trim()) {
      onDisapprove(disapproveReason);
      setShowDisapproveForm(false);
      setDisapproveReason('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Video Preview</h2>
            <button
              onClick={onClose}
              className="text-gray-700 hover:text-gray-900 text-3xl font-light leading-none"
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <video
                src={videoUrl}
                controls
                className="w-full rounded-lg"
                style={{ maxHeight: '600px' }}
              />
            </div>

            <div>
              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1 text-gray-900">Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full border-2 border-gray-300 rounded px-3 py-2 text-gray-900 focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-1 text-gray-900">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full border-2 border-gray-300 rounded px-3 py-2 h-32 text-gray-900 focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleSave}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold shadow-md"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setTitle(video.title);
                        setDescription(video.description || '');
                      }}
                      className="px-6 py-2 bg-gray-300 text-gray-900 rounded-lg hover:bg-gray-400 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg mb-2 text-gray-900">{video.title}</h3>
                    <p className="text-gray-700 text-sm">{video.description || 'No description'}</p>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="text-gray-900"><strong className="font-semibold">Brand:</strong> <span className="capitalize">{video.brand}</span></div>
                    {video.platform && <div className="text-gray-900"><strong className="font-semibold">Platform:</strong> <span className="capitalize">{video.platform}</span></div>}
                    {video.source && <div className="text-gray-900"><strong className="font-semibold">Source:</strong> <span className="uppercase">{video.source}</span></div>}
                    <div className="text-gray-900"><strong className="font-semibold">Status:</strong> <span className="capitalize">{video.status}</span></div>
                    {video.duration && (
                      <div className="text-gray-900"><strong className="font-semibold">Duration:</strong> {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}</div>
                    )}
                  </div>

                  {video.status === 'pending' && (
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={onApprove}
                        disabled={isApproving}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-semibold shadow-md"
                      >
                        {isApproving ? 'Approving...' : 'Approve'}
                      </button>
                      <button
                        onClick={() => setShowDisapproveForm(true)}
                        className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold shadow-md"
                      >
                        Disapprove
                      </button>
                    </div>
                  )}

                  {showDisapproveForm && (
                    <div className="mt-4 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                      <label className="block text-sm font-semibold mb-2 text-gray-900">Reason for disapproval</label>
                      <textarea
                        value={disapproveReason}
                        onChange={(e) => setDisapproveReason(e.target.value)}
                        className="w-full border-2 border-gray-300 rounded px-3 py-2 h-24 text-gray-900 focus:border-red-600 focus:outline-none"
                        placeholder="Enter reason..."
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={handleDisapprove}
                          disabled={isDisapproving || !disapproveReason.trim()}
                          className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-semibold shadow-md"
                        >
                          {isDisapproving ? 'Disapproving...' : 'Submit'}
                        </button>
                        <button
                          onClick={() => {
                            setShowDisapproveForm(false);
                            setDisapproveReason('');
                          }}
                          className="px-6 py-2 bg-gray-300 text-gray-900 rounded-lg hover:bg-gray-400 font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-6 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 mt-4 font-semibold"
                  >
                    Edit Metadata
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
