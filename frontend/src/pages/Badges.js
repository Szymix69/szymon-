import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Medal, Lock, Check, Trophy } from '@phosphor-icons/react';
import { Progress } from '../components/ui/progress';

const API = process.env.REACT_APP_BACKEND_URL;

const badgeIcons = {
  bird: '🐦',
  butterfly: '🦋',
  star: '⭐',
  link: '🔗',
  'check-circle': '✅',
  crown: '👑',
};

export default function Badges() {
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
      const { data } = await axios.get(`${API}/api/badges`, { withCredentials: true });
      setBadges(data);
    } catch (error) {
      console.error('Failed to fetch badges:', error);
    } finally {
      setLoading(false);
    }
  };

  const unlockedCount = badges.filter(b => b.unlocked).length;
  const totalCount = badges.length;
  const progressPercentage = totalCount > 0 ? (unlockedCount / totalCount) * 100 : 0;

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
      <div>
        <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Badges</h1>
        <p className="text-zinc-400 mt-1">Collect badges to showcase your achievements.</p>
      </div>

      {/* Progress Card */}
      <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
            <Trophy size={24} className="text-amber-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-outfit font-semibold text-zinc-100">Badge Collection</h3>
            <p className="text-sm text-zinc-500">{unlockedCount} of {totalCount} badges unlocked</p>
          </div>
        </div>
        <Progress value={progressPercentage} className="h-2" />
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((badge) => (
          <div
            key={badge.id}
            className={`bg-zinc-900/50 backdrop-blur-xl border rounded-2xl p-6 relative ${
              badge.unlocked 
                ? 'border-zinc-800/50 card-interactive' 
                : 'border-zinc-800/50 opacity-60'
            }`}
            data-testid={`badge-${badge.id}`}
          >
            {/* Status Icon */}
            <div className="absolute top-4 right-4">
              {badge.unlocked ? (
                <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Check size={14} weight="bold" className="text-white" />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center">
                  <Lock size={14} className="text-zinc-400" />
                </div>
              )}
            </div>

            {/* Badge Icon */}
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl ${
              badge.unlocked 
                ? 'bg-violet-500/20' 
                : 'bg-zinc-800/50 grayscale'
            }`}>
              {badgeIcons[badge.icon] || '🏅'}
            </div>

            {/* Badge Info */}
            <div className="text-center">
              <h3 className={`font-outfit font-semibold mb-1 ${
                badge.unlocked ? 'text-zinc-100' : 'text-zinc-500'
              }`}>
                {badge.name}
              </h3>
              <p className="text-sm text-zinc-500">{badge.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Info */}
      <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 text-center">
        <Medal size={40} className="text-violet-400 mx-auto mb-3" />
        <h3 className="text-lg font-outfit font-semibold text-zinc-100 mb-2">How to Earn Badges</h3>
        <p className="text-zinc-400 max-w-md mx-auto">
          Complete achievements like adding social links, reaching profile view milestones, 
          or upgrading to premium to unlock exclusive badges.
        </p>
      </div>
    </div>
  );
}
