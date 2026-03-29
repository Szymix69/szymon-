import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Cube,
  SquaresFour,
  ChartBar,
  Heart,
  PaintBrush,
  Link as LinkIcon,
  Layout,
  FileText,
  Package,
  Medal,
  Images,
  Code,
  SignOut,
  Gear,
  List,
  X,
  ShareNetwork,
  User
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';

const navItems = [
  { category: 'General', items: [
    { path: '/dashboard', icon: SquaresFour, label: 'Overview', color: '#8b5cf6' },
    { path: '/dashboard/analytics', icon: ChartBar, label: 'Analytics', color: '#8b5cf6' },
    { path: '/dashboard/socials', icon: Heart, label: 'Socials', color: '#8b5cf6' },
  ]},
  { category: 'Customization', items: [
    { path: '/dashboard/customize', icon: PaintBrush, label: 'Customize', color: '#06b6d4' },
    { path: '/dashboard/links', icon: LinkIcon, label: 'Links', color: '#06b6d4' },
    { path: '/dashboard/templates', icon: Layout, label: 'Templates', color: '#06b6d4' },
  ]},
  { category: 'Content', items: [
    { path: '/dashboard/pages', icon: FileText, label: 'Pages', color: '#10b981' },
    { path: '/dashboard/inventory', icon: Package, label: 'Inventory', color: '#10b981' },
    { path: '/dashboard/badges', icon: Medal, label: 'Badges', color: '#10b981', badge: 'Update' },
  ]},
  { category: 'Other', items: [
    { path: '/dashboard/gallery', icon: Images, label: 'Gallery', color: '#ef4444', badge: 'New' },
  ]},
  { category: 'Developer', items: [
    { path: '/dashboard/developer', icon: Code, label: 'Developer', color: '#eab308', badge: 'New' },
  ]},
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const NavContent = () => (
    <>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-zinc-800/50">
        <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center glow-violet">
          <Cube size={18} weight="duotone" className="text-white" />
        </div>
        <h1 className="text-lg font-outfit font-bold text-zinc-50">BioLink</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {navItems.map((section) => (
          <div key={section.category} className="mb-4">
            <p className="text-[11px] font-outfit font-bold uppercase tracking-[0.2em] text-zinc-500 px-3 mb-2">
              {section.category}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === '/dashboard'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${isActive ? 'active' : ''}`
                    }
                    data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                  >
                    <item.icon size={18} weight="duotone" style={{ color: item.color }} />
                    <span className="flex-1">{item.label}</span>
                    {item.badge && (
                      <span className="text-[10px] font-semibold bg-violet-600 text-white px-1.5 py-0.5 rounded">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Premium CTA */}
      <div className="px-3 pb-3">
        <div className="bg-zinc-900/80 rounded-xl p-4 border border-zinc-800/50 premium-gradient">
          <p className="text-sm font-semibold text-zinc-100">Get Premium</p>
          <p className="text-xs text-zinc-500 mt-1">Unlock all features and customizations</p>
          <Button className="w-full mt-3 btn-primary text-sm py-2" data-testid="upgrade-btn">
            Upgrade Now
          </Button>
        </div>
      </div>

      {/* User Profile */}
      <div className="px-3 pb-4 border-t border-zinc-800/50 pt-3">
        <div className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900/50">
          <Avatar className="w-10 h-10">
            <AvatarImage src={user?.avatar} />
            <AvatarFallback className="bg-violet-600 text-white font-outfit">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-100 truncate">{user?.username}</p>
            <p className="text-xs text-zinc-500">UID {user?.uid}</p>
          </div>
          <div className="flex gap-1">
            <button
              className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
              title="Share Profile"
              data-testid="share-profile-btn"
            >
              <ShareNetwork size={16} />
            </button>
            <button
              className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
              title="Settings"
              data-testid="settings-btn"
            >
              <Gear size={16} />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 transition-colors"
              title="Logout"
              data-testid="logout-btn"
            >
              <SignOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-zinc-950 border-r border-zinc-800/50 flex-col fixed h-screen">
        <NavContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 bg-zinc-950 border-r border-zinc-800/50 z-50 
        transform transition-transform duration-300 lg:hidden flex flex-col
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-zinc-100"
        >
          <X size={20} />
        </button>
        <NavContent />
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between p-4 border-b border-zinc-800/50 bg-zinc-950 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center">
              <Cube size={18} weight="duotone" className="text-white" />
            </div>
            <span className="font-outfit font-bold text-zinc-50">BioLink</span>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400"
            data-testid="mobile-menu-btn"
          >
            <List size={24} />
          </button>
        </header>

        {/* Page Content */}
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
