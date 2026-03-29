import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Eye, CursorClick, Globe, Link as LinkIcon } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

const StatCard = ({ icon: Icon, label, value, change, iconColor }) => (
  <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
    <div className="flex justify-between items-start mb-4">
      <div className="w-10 h-10 rounded-lg bg-zinc-800/50 flex items-center justify-center">
        <Icon size={20} weight="duotone" style={{ color: iconColor }} />
      </div>
      {change && (
        <span className={`text-sm font-medium ${change > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
          {change > 0 ? '+' : ''}{change}%
        </span>
      )}
    </div>
    <p className="text-2xl font-outfit font-bold text-zinc-50">{value}</p>
    <p className="text-zinc-400 text-sm mt-1">{label}</p>
  </div>
);

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const { data } = await axios.get(`${API}/api/analytics`, { withCredentials: true });
        setAnalytics(data);
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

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
        <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Analytics</h1>
        <p className="text-zinc-400 mt-1">Track your profile performance and engagement.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={Eye} 
          label="Total Views" 
          value={analytics?.total_views?.toLocaleString() || '0'} 
          change={12}
          iconColor="#10b981" 
        />
        <StatCard 
          icon={CursorClick} 
          label="Total Clicks" 
          value={analytics?.total_clicks?.toLocaleString() || '0'}
          change={8}
          iconColor="#f59e0b" 
        />
        <StatCard 
          icon={Globe} 
          label="Countries" 
          value={analytics?.top_countries?.length || '0'}
          iconColor="#3b82f6" 
        />
        <StatCard 
          icon={LinkIcon} 
          label="Active Links" 
          value={analytics?.link_stats?.length || '0'}
          iconColor="#8b5cf6" 
        />
      </div>

      {/* Views Chart */}
      <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
        <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4">Profile Views (Last 30 Days)</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analytics?.views_chart || []}>
              <defs>
                <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis 
                dataKey="date" 
                stroke="#71717a" 
                fontSize={12}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return `${date.getMonth() + 1}/${date.getDate()}`;
                }}
              />
              <YAxis stroke="#71717a" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  color: '#fafafa'
                }}
              />
              <Area 
                type="monotone" 
                dataKey="views" 
                stroke="#8b5cf6" 
                fillOpacity={1} 
                fill="url(#colorViews)" 
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Countries */}
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
          <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4">Top Countries</h2>
          <div className="space-y-3">
            {analytics?.top_countries?.map((country, index) => (
              <div key={country.country} className="flex items-center gap-4">
                <span className="w-6 text-center text-zinc-500 text-sm">{index + 1}</span>
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="text-zinc-300">{country.country}</span>
                    <span className="text-zinc-500 text-sm">{country.views} views</span>
                  </div>
                  <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-violet-500 rounded-full"
                      style={{ width: `${(country.views / (analytics?.total_views || 1)) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Referrers */}
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
          <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4">Top Referrers</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.top_referrers || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                <XAxis type="number" stroke="#71717a" fontSize={12} />
                <YAxis dataKey="source" type="category" stroke="#71717a" fontSize={12} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    color: '#fafafa'
                  }}
                />
                <Bar dataKey="views" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Link Performance */}
      <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
        <h2 className="text-lg font-outfit font-semibold text-zinc-100 mb-4">Link Performance</h2>
        {analytics?.link_stats?.length > 0 ? (
          <div className="space-y-3">
            {analytics.link_stats.map((link, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/30">
                <span className="text-zinc-300">{link.title}</span>
                <span className="text-zinc-400 text-sm">{link.clicks} clicks</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-zinc-500 text-center py-8">No link data available. Add some links to track their performance.</p>
        )}
      </div>
    </div>
  );
}
