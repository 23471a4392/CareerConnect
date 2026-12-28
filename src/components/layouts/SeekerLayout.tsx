import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  Briefcase,
  CalendarClock,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Sparkles,
  UserCircle2,
  X,
  ExternalLink,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { BrandMark, ThemeToggle } from '../shared/BrandMark';
import { NotificationBell } from '../shared/NotificationBell';
import { Avatar } from '../ui';

const SEEKER_NAV = [
  { to: '/seeker', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/seeker/profile', label: 'My Profile', icon: UserCircle2 },
  { to: '/seeker/jobs', label: 'Browse Jobs', icon: Briefcase },
  { to: '/seeker/recommended', label: 'Recommended Jobs', icon: Sparkles },
  { to: '/seeker/applications', label: 'My Applications', icon: FileCheck2 },
  { to: '/seeker/interviews', label: 'Interviews & Offers', icon: CalendarClock },
  { to: '/seeker/notifications', label: 'Notifications', icon: Bell, badge: true },
  { to: '/seeker/messages', label: 'Messages', icon: MessageSquare },
  { to: '/seeker/saved', label: 'Saved Jobs', icon: Bookmark },
  { to: '/seeker/settings', label: 'Settings', icon: Settings },
];

export const SeekerLayout: React.FC = () => {
  const { currentUser, currentProfile, unreadCount, signOut, toast } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    toast('info', 'Signed out', 'See you again on CareerConnect.');
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#161C19] w-[248px] border-r border-[#E4DFD4] dark:border-[#2C3530]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#EFEBE2] dark:border-[#242D28] shrink-0">
        <Link to="/seeker" onClick={() => setSidebarOpen(false)}>
          <BrandMark subtitle="Candidate Hub" compact />
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 text-charcoal-500"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Job Seeker sidebar">
        {SEEKER_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-emeraldBrand-50 text-emeraldBrand-700 border-l-[3px] border-emeraldBrand dark:bg-emeraldBrand/20 dark:text-[#7FD5B3]'
                    : 'text-charcoal-600 dark:text-[#B5BFB9] hover:bg-warm-100 dark:hover:bg-[#202723] hover:text-charcoal dark:hover:text-white border-l-[3px] border-transparent'
                }`
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-terracotta text-white text-[10px] font-bold leading-none">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#EFEBE2] dark:border-[#242D28] space-y-1.5 shrink-0">
        <Link
          to="/jobs"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-charcoal-500 dark:text-[#98A49D] hover:bg-warm-100 dark:hover:bg-[#202723]"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Public Job Board
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-terracotta hover:bg-terracotta-50 dark:hover:bg-terracotta/15 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F5F0] dark:bg-[#111513] text-charcoal dark:text-[#F4F2EC]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/55"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          {SidebarContent}
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-warm/95 dark:bg-[#181E1B]/95 backdrop-blur border-b border-[#E4DFD4] dark:border-[#2C3530] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-warm-200 dark:hover:bg-[#232B27]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-bold text-charcoal dark:text-[#F4F2EC] truncate">
                Welcome back, {currentUser?.fullName.split(' ')[0]}
              </p>
              <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D] truncate hidden sm:block">
                {currentProfile?.headline || 'Discover matched roles and track every application'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <NotificationBell centerPath="/seeker/notifications" />
            <Link
              to="/seeker/profile"
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-warm-200/60 dark:hover:bg-[#232B27]"
            >
              <Avatar
                name={currentUser?.fullName || 'Candidate'}
                blobId={currentProfile?.photoBlobId}
                size="sm"
                tone="emerald"
              />
              <span className="hidden md:block text-xs font-bold truncate max-w-[120px]">
                {currentUser?.fullName}
              </span>
            </Link>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 max-w-[1380px] w-full mx-auto min-w-0 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
