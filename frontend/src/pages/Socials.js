import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  TwitterLogo, 
  InstagramLogo, 
  GithubLogo, 
  LinkedinLogo, 
  YoutubeLogo,
  TwitchLogo,
  DiscordLogo,
  TiktokLogo,
  SpotifyLogo,
  Plus,
  Trash,
  X
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

const platformIcons = {
  twitter: TwitterLogo,
  instagram: InstagramLogo,
  github: GithubLogo,
  linkedin: LinkedinLogo,
  youtube: YoutubeLogo,
  twitch: TwitchLogo,
  discord: DiscordLogo,
  tiktok: TiktokLogo,
  spotify: SpotifyLogo,
};

const platformColors = {
  twitter: '#1DA1F2',
  instagram: '#E4405F',
  github: '#ffffff',
  linkedin: '#0A66C2',
  youtube: '#FF0000',
  twitch: '#9146FF',
  discord: '#5865F2',
  tiktok: '#000000',
  spotify: '#1DB954',
};

const platformOptions = Object.keys(platformIcons);

export default function Socials() {
  const [socials, setSocials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    platform: '',
    username: '',
    url: ''
  });

  useEffect(() => {
    fetchSocials();
  }, []);

  const fetchSocials = async () => {
    try {
      const { data } = await axios.get(`${API}/api/socials`, { withCredentials: true });
      setSocials(data);
    } catch (error) {
      toast.error('Failed to fetch socials');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!formData.platform || !formData.username || !formData.url) {
      toast.error('Please fill all fields');
      return;
    }

    try {
      await axios.post(`${API}/api/socials`, formData, { withCredentials: true });
      toast.success('Social added successfully');
      setModalOpen(false);
      setFormData({ platform: '', username: '', url: '' });
      fetchSocials();
    } catch (error) {
      toast.error('Failed to add social');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/api/socials/${id}`, { withCredentials: true });
      toast.success('Social removed');
      fetchSocials();
    } catch (error) {
      toast.error('Failed to remove social');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Socials</h1>
          <p className="text-zinc-400 mt-1">Manage your social media links.</p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2" data-testid="add-social-btn">
          <Plus size={18} />
          Add Social
        </Button>
      </div>

      {/* Socials List */}
      {socials.length === 0 ? (
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
            <DiscordLogo size={32} className="text-zinc-500" />
          </div>
          <h3 className="text-lg font-outfit font-semibold text-zinc-300 mb-2">No socials added yet</h3>
          <p className="text-zinc-500 mb-4">Add your social media profiles to display them on your bio page.</p>
          <Button onClick={() => setModalOpen(true)} className="btn-primary" data-testid="add-first-social-btn">
            Add Your First Social
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {socials.map((social) => {
            const Icon = platformIcons[social.platform] || DiscordLogo;
            const color = platformColors[social.platform] || '#ffffff';
            
            return (
              <div
                key={social.id}
                className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-4 card-interactive"
                data-testid={`social-${social.platform}`}
              >
                <div className="flex items-center gap-4">
                  <div 
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${color}20` }}
                  >
                    <Icon size={24} weight="fill" style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-zinc-100 capitalize">{social.platform}</p>
                    <p className="text-sm text-zinc-400 truncate">@{social.username}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(social.id)}
                    className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 transition-colors"
                    data-testid={`delete-social-${social.id}`}
                  >
                    <Trash size={18} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Social Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="font-outfit text-xl">Add Social</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="text-zinc-300">Platform</Label>
              <Select 
                value={formData.platform} 
                onValueChange={(value) => setFormData({ ...formData, platform: value })}
              >
                <SelectTrigger className="input-default" data-testid="social-platform-select">
                  <SelectValue placeholder="Select platform" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800">
                  {platformOptions.map((platform) => {
                    const Icon = platformIcons[platform];
                    return (
                      <SelectItem key={platform} value={platform} className="text-zinc-300 focus:bg-zinc-800 focus:text-zinc-100">
                        <div className="flex items-center gap-2">
                          <Icon size={16} />
                          <span className="capitalize">{platform}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">Username</Label>
              <Input
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="yourhandle"
                className="input-default"
                data-testid="social-username-input"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">URL</Label>
              <Input
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://twitter.com/yourhandle"
                className="input-default"
                data-testid="social-url-input"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1 btn-secondary">
                Cancel
              </Button>
              <Button onClick={handleAdd} className="flex-1 btn-primary" data-testid="save-social-btn">
                Add Social
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
