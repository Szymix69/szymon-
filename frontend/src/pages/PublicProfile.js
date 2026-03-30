import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Link as LinkIcon, 
  Eye, 
  DiscordLogo,
  TwitterLogo,
  InstagramLogo,
  GithubLogo,
  LinkedinLogo,
  YoutubeLogo,
  TwitchLogo,
  TiktokLogo,
  SpotifyLogo,
  Globe,
  ArrowSquareOut,
  Cube
} from '@phosphor-icons/react';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';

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

export default function PublicProfile() {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await axios.get(`${API}/api/u/${username}`);
        setProfile(data);
      } catch (err) {
        setError(err.response?.status === 404 ? 'User not found' : 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [username]);

  const handleLinkClick = async (linkId, url) => {
    try {
      await axios.post(`${API}/api/links/${linkId}/click`);
    } catch (e) {
      // Ignore click tracking errors
    }
    window.open(url, '_blank');
  };

  const getAvatarUrl = () => {
    if (!profile?.avatar) return null;
    if (profile.avatar.startsWith('http') || profile.avatar.startsWith('data:')) {
      return profile.avatar;
    }
    return `${API}${profile.avatar}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
            <Globe size={32} className="text-zinc-500" />
          </div>
          <h1 className="text-2xl font-outfit font-bold text-zinc-100 mb-2">{error}</h1>
          <p className="text-zinc-500 mb-6">The profile you're looking for doesn't exist.</p>
          <Link to="/login" className="text-violet-400 hover:text-violet-300 font-medium">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 py-12 px-4">
      <div className="max-w-md mx-auto">
        {/* Profile Header */}
        <div className="text-center mb-8 animate-fade-in-up">
          <Avatar className="w-24 h-24 mx-auto mb-4 ring-4 ring-violet-500/30">
            <AvatarImage src={getAvatarUrl()} />
            <AvatarFallback className="bg-violet-600 text-white text-3xl font-outfit">
              {profile.name?.charAt(0)?.toUpperCase() || profile.username?.charAt(0)?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <h1 className="text-2xl font-outfit font-bold text-zinc-50">{profile.name || profile.username}</h1>
          <p className="text-zinc-500 mt-1">@{profile.username}</p>
          
          {profile.discord_username && (
            <div className="flex items-center justify-center gap-2 mt-2">
              <DiscordLogo size={16} weight="fill" className="text-[#5865F2]" />
              <span className="text-zinc-400 text-sm">{profile.discord_username}</span>
            </div>
          )}
          
          {profile.bio && (
            <p className="text-zinc-400 mt-3 max-w-xs mx-auto">{profile.bio}</p>
          )}

          <div className="flex items-center justify-center gap-2 mt-3 text-zinc-500 text-sm">
            <Eye size={16} />
            <span>{profile.total_views?.toLocaleString() || 0} views</span>
          </div>
        </div>

        {/* Social Icons */}
        {profile.socials?.length > 0 && (
          <div className="flex justify-center gap-3 mb-6">
            {profile.socials.map((social, index) => {
              const Icon = platformIcons[social.platform] || Globe;
              const color = platformColors[social.platform] || '#ffffff';
              return (
                <a
                  key={index}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                  style={{ backgroundColor: `${color}20` }}
                  title={social.platform}
                  data-testid={`social-${social.platform}`}
                >
                  <Icon size={20} weight="fill" style={{ color }} />
                </a>
              );
            })}
          </div>
        )}

        {/* Links */}
        <div className="space-y-3">
          {profile.links?.map((link, index) => (
            <button
              key={link.id || index}
              onClick={() => handleLinkClick(link.id, link.url)}
              className="w-full bg-zinc-900/80 backdrop-blur-xl border border-zinc-800/50 rounded-xl p-4 text-left transition-all duration-200 hover:bg-zinc-800/80 hover:border-violet-500/50 hover:scale-[1.02] group"
              style={{ animationDelay: `${index * 50}ms` }}
              data-testid={`link-${link.id}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center flex-shrink-0">
                  <LinkIcon size={20} className="text-violet-400" />
                </div>
                <span className="flex-1 font-medium text-zinc-100 truncate">{link.title}</span>
                <ArrowSquareOut size={18} className="text-zinc-500 group-hover:text-violet-400 transition-colors" />
              </div>
            </button>
          ))}
        </div>

        {/* Empty State */}
        {(!profile.links || profile.links.length === 0) && (
          <div className="text-center py-8">
            <p className="text-zinc-500">No links added yet.</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center">
          <a 
            href="/" 
            className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
          >
            <Cube size={16} weight="duotone" className="text-violet-400" />
            <span>Create your BioLink</span>
          </a>
        </div>
      </div>
    </div>
  );
}
