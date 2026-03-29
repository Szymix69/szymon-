import React, { useState, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Camera, User, PaintBrush, UploadSimple, Spinner } from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

const themeColors = [
  { id: 'violet', color: '#8b5cf6', name: 'Violet' },
  { id: 'blue', color: '#3b82f6', name: 'Blue' },
  { id: 'cyan', color: '#06b6d4', name: 'Cyan' },
  { id: 'emerald', color: '#10b981', name: 'Emerald' },
  { id: 'amber', color: '#f59e0b', name: 'Amber' },
  { id: 'rose', color: '#f43f5e', name: 'Rose' },
  { id: 'pink', color: '#ec4899', name: 'Pink' },
  { id: 'indigo', color: '#6366f1', name: 'Indigo' },
];

export default function Customize() {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    avatar: user?.avatar || ''
  });
  const [selectedTheme, setSelectedTheme] = useState('violet');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid file type. Please upload JPG, PNG, GIF, or WebP');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 5MB');
      return;
    }

    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const { data } = await axios.post(`${API}/api/upload/avatar`, formDataUpload, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const avatarUrl = `${API}${data.url}`;
      setFormData(prev => ({ ...prev, avatar: avatarUrl }));
      updateUser({ avatar: avatarUrl });
      toast.success('Avatar uploaded successfully');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.detail || 'Failed to upload avatar');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await axios.put(`${API}/api/profile`, formData, { withCredentials: true });
      updateUser(data);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  // Get avatar display URL
  const getAvatarUrl = () => {
    if (!formData.avatar) return null;
    // If it's already a full URL or data URL, use as-is
    if (formData.avatar.startsWith('http') || formData.avatar.startsWith('data:')) {
      return formData.avatar;
    }
    // If it's a relative path, prepend API URL
    return `${API}${formData.avatar}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Customize</h1>
        <p className="text-zinc-400 mt-1">Personalize your bio link page.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Avatar Upload */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
            <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4 flex items-center gap-2">
              <User size={20} className="text-violet-400" />
              Profile Picture
            </h2>
            
            <div className="flex items-center gap-6">
              <div className="relative group">
                <Avatar className="w-24 h-24 ring-4 ring-zinc-800">
                  <AvatarImage src={getAvatarUrl()} />
                  <AvatarFallback className="bg-violet-600 text-white text-2xl font-outfit">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-not-allowed"
                >
                  {uploading ? (
                    <Spinner size={24} className="text-white animate-spin" />
                  ) : (
                    <Camera size={24} className="text-white" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                  data-testid="avatar-file-input"
                />
              </div>
              <div className="flex-1 space-y-3">
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="btn-secondary flex items-center gap-2"
                  data-testid="upload-avatar-btn"
                >
                  {uploading ? (
                    <Spinner size={18} className="animate-spin" />
                  ) : (
                    <UploadSimple size={18} />
                  )}
                  {uploading ? 'Uploading...' : 'Upload Image'}
                </Button>
                <p className="text-xs text-zinc-500">JPG, PNG, GIF or WebP. Max 5MB.</p>
              </div>
            </div>

            {/* URL Input as fallback */}
            <div className="mt-4 space-y-2">
              <Label className="text-zinc-400 text-sm">Or enter image URL</Label>
              <Input
                value={formData.avatar}
                onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                placeholder="https://example.com/avatar.jpg"
                className="input-default"
                data-testid="avatar-url-input"
              />
            </div>
          </div>

          {/* Profile Info */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
            <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4">Profile Information</h2>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-zinc-300">Display Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your display name"
                  className="input-default"
                  data-testid="display-name-input"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-300">Bio</Label>
                <Textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Tell visitors about yourself..."
                  className="input-default min-h-[120px] resize-none"
                  data-testid="bio-input"
                />
                <p className="text-xs text-zinc-500">{formData.bio?.length || 0}/200 characters</p>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <Button 
            onClick={handleSave} 
            disabled={saving} 
            className="w-full sm:w-auto btn-primary px-8"
            data-testid="save-profile-btn"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        {/* Theme Picker */}
        <div className="space-y-6">
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
            <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4 flex items-center gap-2">
              <PaintBrush size={20} className="text-cyan-400" />
              Accent Color
            </h2>
            
            <div className="grid grid-cols-4 gap-3">
              {themeColors.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setSelectedTheme(theme.id)}
                  className={`w-full aspect-square rounded-xl transition-all ${
                    selectedTheme === theme.id 
                      ? 'ring-2 ring-offset-2 ring-offset-zinc-900 scale-110' 
                      : 'hover:scale-105'
                  }`}
                  style={{ 
                    backgroundColor: theme.color,
                    ringColor: theme.color
                  }}
                  title={theme.name}
                  data-testid={`theme-${theme.id}`}
                />
              ))}
            </div>
            
            <p className="text-xs text-zinc-500 mt-4 text-center">
              Selected: <span className="text-zinc-300 capitalize">{selectedTheme}</span>
            </p>
          </div>

          {/* Preview Card */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
            <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4">Preview</h2>
            
            <div className="bg-zinc-950 rounded-xl p-6 border border-zinc-800">
              <div className="flex flex-col items-center text-center">
                <Avatar className="w-20 h-20 mb-3">
                  <AvatarImage src={getAvatarUrl()} />
                  <AvatarFallback className="bg-violet-600 text-white text-xl font-outfit">
                    {formData.name?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <p className="font-outfit font-semibold text-zinc-100">{formData.name || 'Your Name'}</p>
                <p className="text-sm text-zinc-500 mt-1">@{user?.username}</p>
                <p className="text-sm text-zinc-400 mt-2">{formData.bio || 'Your bio will appear here'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
