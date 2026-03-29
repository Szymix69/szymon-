import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  User,
  Hash,
  Eye,
  CursorClick,
  CheckCircle,
  Warning,
  CaretRight,
  DiscordLogo,
  ArrowsClockwise,
  CurrencyDollar,
  ListChecks
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';

const StatCard = ({ icon: Icon, label, value, iconColor }) => (
  <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 card-interactive animate-fade-in-up" data-testid={`stat-${label.toLowerCase().replace(' ', '-')}`}>
    <div className="flex justify-between items-start mb-4">
      <p className="text-zinc-400 font-medium">{label}</p>
      <div className="w-10 h-10 rounded-lg bg-zinc-800/50 flex items-center justify-center">
        <Icon size={20} weight="duotone" style={{ color: iconColor }} />
      </div>
    </div>
    <p className="text-3xl font-outfit font-bold text-zinc-50">{value}</p>
  </div>
);

const CompletionItem = ({ completed, label, link }) => (
  <Link
    to={link}
    className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/30 hover:bg-zinc-800/50 transition-colors"
    data-testid={`completion-${label.toLowerCase().replace(' ', '-')}`}
  >
    {completed ? (
      <CheckCircle size={20} weight="fill" className="text-emerald-500 flex-shrink-0" />
    ) : (
      <div className="w-5 h-5 rounded-full border-2 border-zinc-600 flex-shrink-0" />
    )}
    <span className="flex-1 text-sm text-zinc-300">{label}</span>
    <CaretRight size={18} className="text-zinc-500" />
  </Link>
);

export default function Overview() {
  const { user } = useAuth();

  // Calculate completion percentage
  const completionTasks = [
    { label: 'Upload An Avatar', completed: !!user?.avatar, link: '/dashboard/customize' },
    { label: 'Add A Description', completed: !!user?.bio, link: '/dashboard/customize' },
    { label: 'Link Discord Account', completed: user?.discord_connected, link: '/dashboard' },
    { label: 'Add Socials', completed: false, link: '/dashboard/socials' },
    { label: 'Enable 2FA', completed: false, link: '/dashboard' },
  ];

  const completedCount = completionTasks.filter(t => t.completed).length;
  const completionPercentage = Math.round((completedCount / completionTasks.length) * 100);

  return (
    <div className="space-y-6 stagger-children">
      {/* Header */}
      <div className="animate-fade-in-up">
        <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Overview</h1>
        <p className="text-zinc-400 mt-1">Get a quick overview of your profile.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={User} label="Username" value={user?.username || 'N/A'} iconColor="#8b5cf6" />
        <StatCard icon={Hash} label="UID" value={user?.uid?.toLocaleString() || '0'} iconColor="#3b82f6" />
        <StatCard icon={Eye} label="Total Profile Views" value={user?.total_views?.toLocaleString() || '0'} iconColor="#10b981" />
        <StatCard icon={CursorClick} label="Total Link Clicks" value={user?.total_clicks?.toLocaleString() || '0'} iconColor="#f59e0b" />
      </div>

      {/* Premium Banner */}
      <Link
        to="/dashboard/premium"
        className="block bg-gradient-to-r from-violet-600/20 to-blue-600/20 border border-violet-500/30 rounded-2xl p-4 hover:border-violet-500/50 transition-all animate-fade-in-up"
        data-testid="premium-banner"
      >
        <p className="text-center text-zinc-200 font-medium">
          Upgrade to Premium to unlock more features 💎
        </p>
      </Link>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Completion */}
        <div className="lg:col-span-2 bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 animate-fade-in-up">
          <div className="flex justify-between items-center mb-4">
            <p className="text-lg font-medium text-zinc-300">Profile Completion</p>
            <ListChecks size={24} className="text-zinc-400" />
          </div>
          
          <div className="h-px bg-zinc-800 mb-4" />
          
          {/* Progress */}
          <div className="flex items-center gap-4 mb-4">
            <div className="flex-1">
              <Progress value={completionPercentage} className="h-3" data-testid="completion-progress" />
            </div>
            <span className="text-sm text-zinc-500 font-medium">{completionPercentage}% complete</span>
          </div>

          {/* Warning Banner */}
          {completionPercentage < 100 && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 mb-4">
              <Warning size={24} className="text-amber-500 flex-shrink-0" />
              <div>
                <p className="text-zinc-100 font-medium">Your profile isn't complete yet!</p>
                <p className="text-sm text-zinc-400">Complete your profile to make it more discoverable and appealing.</p>
              </div>
            </div>
          )}

          {/* Tasks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {completionTasks.map((task) => (
              <CompletionItem key={task.label} {...task} />
            ))}
          </div>
        </div>

        {/* Account Info */}
        <div className="space-y-6">
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 animate-fade-in-up">
            <div className="flex justify-between items-center mb-4">
              <p className="text-lg font-medium text-zinc-300">Account Info</p>
              <User size={24} className="text-zinc-400" />
            </div>
            
            <div className="h-px bg-zinc-800 mb-4" />
            
            <p className="text-sm text-zinc-500 mb-3">Link your Discord account to BioLink</p>
            
            <Button
              disabled={user?.discord_connected}
              className={`w-full flex items-center justify-center gap-2 ${
                user?.discord_connected 
                  ? 'bg-[#5865F2]/20 text-[#5865F2] cursor-not-allowed' 
                  : 'btn-primary'
              }`}
              data-testid="discord-connect-btn"
            >
              <DiscordLogo size={20} weight="fill" />
              {user?.discord_connected ? 'Discord Connected' : 'Connect Discord'}
            </Button>
            
            <Button variant="outline" className="w-full mt-3 btn-secondary flex items-center justify-center gap-2" data-testid="refresh-discord-btn">
              <ArrowsClockwise size={18} />
              Refresh Discord Connection
            </Button>
          </div>

          {/* Coins */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 animate-fade-in-up premium-gradient">
            <div className="flex justify-between items-center mb-4">
              <p className="text-lg font-medium text-zinc-300">BioLink Coins</p>
              <CurrencyDollar size={24} className="text-amber-400" />
            </div>
            
            <div className="h-px bg-zinc-800 mb-4" />
            
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-3xl font-outfit font-bold text-zinc-50">{user?.coins || 0}</span>
              <span className="text-zinc-500">coins</span>
            </div>
            
            <p className="text-sm text-zinc-500 mb-4">Buy or claim coins and spend them on decorations and rewards.</p>
            
            <Button className="w-full btn-primary" data-testid="open-coins-btn">
              Open Coins Page
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
