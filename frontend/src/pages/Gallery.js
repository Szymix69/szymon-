import React, { useState } from 'react';
import { 
  Images, 
  Plus, 
  Trash,
  Copy,
  DownloadSimple,
  MagnifyingGlassPlus
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

// Demo images for gallery
const demoImages = [
  { id: '1', url: 'https://images.unsplash.com/photo-1743247299142-8f1c919776c4?w=400', name: 'Avatar 1' },
  { id: '2', url: 'https://images.unsplash.com/photo-1762009365851-c5b5b1aae3b9?w=400', name: 'Background 1' },
];

export default function Gallery() {
  const [images, setImages] = useState(demoImages);
  const [selectedImage, setSelectedImage] = useState(null);

  const copyUrl = (url) => {
    navigator.clipboard.writeText(url);
    toast.success('URL copied to clipboard');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Gallery</h1>
          <p className="text-zinc-400 mt-1">Manage your uploaded images.</p>
        </div>
        <Button className="btn-primary flex items-center gap-2" data-testid="upload-image-btn">
          <Plus size={18} />
          Upload Image
        </Button>
      </div>

      {/* Info Banner */}
      <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 flex items-start gap-3">
        <Images size={24} className="text-rose-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-zinc-300 font-medium">Gallery Feature</p>
          <p className="text-sm text-zinc-500">Upload and manage images for your profile and links. Premium users get unlimited storage.</p>
        </div>
      </div>

      {/* Images Grid */}
      {images.length === 0 ? (
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
            <Images size={32} className="text-zinc-500" />
          </div>
          <h3 className="text-lg font-outfit font-semibold text-zinc-300 mb-2">No images uploaded</h3>
          <p className="text-zinc-500 mb-4">Upload images to use in your bio page.</p>
          <Button className="btn-primary" data-testid="upload-first-image-btn">
            Upload Your First Image
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {images.map((image) => (
            <div
              key={image.id}
              className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-xl overflow-hidden group"
              data-testid={`gallery-image-${image.id}`}
            >
              <div className="aspect-square relative">
                <img
                  src={image.url}
                  alt={image.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button 
                    onClick={() => setSelectedImage(image)}
                    className="p-2 rounded-lg bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                  >
                    <MagnifyingGlassPlus size={18} />
                  </button>
                  <button 
                    onClick={() => copyUrl(image.url)}
                    className="p-2 rounded-lg bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                  >
                    <Copy size={18} />
                  </button>
                  <button className="p-2 rounded-lg bg-zinc-800 text-zinc-100 hover:bg-rose-500">
                    <Trash size={18} />
                  </button>
                </div>
              </div>
              <div className="p-3">
                <p className="text-sm text-zinc-300 truncate">{image.name}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Storage Info */}
      <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-300">Storage Used</p>
            <p className="text-xs text-zinc-500">2 / 10 images (Free tier)</p>
          </div>
          <Button variant="outline" className="btn-secondary text-sm" data-testid="upgrade-storage-btn">
            Get Unlimited
          </Button>
        </div>
        <div className="mt-3 h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-violet-500 rounded-full" style={{ width: '20%' }} />
        </div>
      </div>
    </div>
  );
}
