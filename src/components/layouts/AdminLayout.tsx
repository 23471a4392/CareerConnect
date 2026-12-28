import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  CalendarClock,
  FilePlus2,
  FileText,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Tags,
  Users,
  X,
  ExternalLink,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { BrandMark, ThemeToggle } from '../shared/BrandMark';
import { NotificationBell } from '../shared/NotificationBell';
import { Avatar } from '../ui';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/post-job', label: 'Post a Job', icon: FilePlus2 },
  { to: '/admin/jobs', label: 'Manage Jobs', icon: Briefcase },
  { to: '/admin/applications', label: 'All Applications', icon: FileText },
  { to: '/admin/pipeline', label: 'Interviews & Offers', icon: CalendarClock },
  { to: '/admin/seekers', label: 'Job Seekers', icon: Users },
  { to: '/admin/posters', label: 'Job Poster Generator', icon: ImageIcon },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell, badge: true },
  { to: '/admin/messages', label: 'Messages', icon: MessageSquare },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/taxonomy', label: 'Categories & Skills', icon: Tags },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: History },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const AdminLayout: React.FC = () => {
  const { currentUser, unreadCount, signOut, toast } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    toast('info', 'Signed out', 'You have been logged out of the Admin Dashboard.');
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#171D1A] text-[#D7DFDA] w-[252px] border-r border-[#242D28]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#242D28] shrink-0">
        <Link to="/admin" onClick={() => setSidebarOpen(false)}>
          <BrandMark inverted subtitle="Admin Console" compact />
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 text-[#9AA8A0] hover:text-white"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin sidebar">
        {ADMIN_NAV.map((item) => {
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
                    ? 'bg-emeraldBrand text-white'
                    : 'text-[#B4C0B9] hover:bg-white/[0.06] hover:text-white'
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

      <div className="p-3 border-t border-[#242D28] space-y-1.5 shrink-0">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#9AA8A0] hover:bg-white/[0.06] hover:text-white transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Public Portal
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#EDA27B] hover:bg-terracotta/15 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F2EC] dark:bg-[#111513] text-charcoal dark:text-[#F4F2EC]">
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
        <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#181E1B] border-b border-[#E4DFD4] dark:border-[#2C3530] px-4 sm:px-6 flex items-center justify-between gap-4">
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
              <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldBrand">
                Recruitment Administration
              </p>
              <p className="text-xs text-charcoal-500 dark:text-[#98A49D] truncate hidden sm:block">
                Centralized control for postings, posters, candidates &amp; hiring pipeline
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/admin/post-job" className="hidden sm:inline-flex cc-btn-primary py-1.5 text-xs">
              <FilePlus2 className="w-3.5 h-3.5" />
              Post Job
            </Link>
            <ThemeToggle />
            <NotificationBell centerPath="/admin/notifications" />
            <div className="h-6 w-px bg-[#E4DFD4] dark:bg-[#2C3530] mx-0.5 hidden sm:block" />
            <Link
              to="/admin/settings"
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-warm-100 dark:hover:bg-[#232B27]"
            >
              <Avatar name={currentUser?.fullName || 'Admin'} size="sm" tone="charcoal" />
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-bold truncate max-w-[120px]">{currentUser?.fullName}</p>
                <p className="text-[10px] text-charcoal-500 dark:text-[#98A49D]">Administrator</p>
              </div>
            </Link>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto min-w-0 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
