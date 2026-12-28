import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Moon, Search, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

interface CommandItem {
  id: string;
  label: string;
  group: string;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const { currentUser, jobs, themeMode, toggleTheme } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: 'home', label: 'Home / Landing Page', group: 'Portal', run: () => navigate('/') },
      { id: 'jobs', label: 'Explore Jobs', group: 'Portal', run: () => navigate('/jobs') },
      { id: 'companies', label: 'Company Directory', group: 'Portal', run: () => navigate('/companies') },
      { id: 'about', label: 'About CareerConnect', group: 'Portal', run: () => navigate('/about') },
      { id: 'contact', label: 'Contact Support', group: 'Portal', run: () => navigate('/contact') },
      {
        id: 'theme',
        label: `Switch to ${themeMode === 'dark' ? 'Light' : 'Dark'} Theme`,
        group: 'Preferences',
        run: toggleTheme,
      },
    ];

    if (currentUser?.role === 'admin') {
      base.unshift(
        { id: 'a-dash', label: 'Admin Dashboard Overview', group: 'Admin', run: () => navigate('/admin') },
        { id: 'a-post', label: 'Post a New Job', group: 'Admin', run: () => navigate('/admin/post-job') },
        { id: 'a-jobs', label: 'Manage Jobs', group: 'Admin', run: () => navigate('/admin/jobs') },
        { id: 'a-apps', label: 'All Applications', group: 'Admin', run: () => navigate('/admin/applications') },
        { id: 'a-pipe', label: 'Interviews & Offers', group: 'Admin', run: () => navigate('/admin/pipeline') },
        { id: 'a-seekers', label: 'Job Seekers Directory', group: 'Admin', run: () => navigate('/admin/seekers') },
        { id: 'a-posters', label: 'Job Poster Generator', group: 'Admin', run: () => navigate('/admin/posters') },
        { id: 'a-msg', label: 'Admin Messages', group: 'Admin', run: () => navigate('/admin/messages') },
        { id: 'a-notif', label: 'Admin Notifications', group: 'Admin', run: () => navigate('/admin/notifications') },
        { id: 'a-analytics', label: 'Analytics & Funnel Report', group: 'Admin', run: () => navigate('/admin/analytics') },
        { id: 'a-taxonomy', label: 'Categories & Skills Insights', group: 'Admin', run: () => navigate('/admin/taxonomy') },
        { id: 'a-audit', label: 'Activity Audit Logs', group: 'Admin', run: () => navigate('/admin/audit-logs') },
        { id: 'a-settings', label: 'Admin Settings', group: 'Admin', run: () => navigate('/admin/settings') },
      );
    } else if (currentUser?.role === 'job_seeker') {
      base.unshift(
        { id: 's-dash', label: 'My Career Dashboard', group: 'Job Seeker', run: () => navigate('/seeker') },
        { id: 's-prof', label: 'My Profile & Resume', group: 'Job Seeker', run: () => navigate('/seeker/profile') },
        { id: 's-jobs', label: 'Browse Jobs', group: 'Job Seeker', run: () => navigate('/seeker/jobs') },
        { id: 's-rec', label: 'Recommended Jobs', group: 'Job Seeker', run: () => navigate('/seeker/recommended') },
        { id: 's-apps', label: 'My Applications', group: 'Job Seeker', run: () => navigate('/seeker/applications') },
        { id: 's-int', label: 'Interviews & Offers', group: 'Job Seeker', run: () => navigate('/seeker/interviews') },
        { id: 's-msg', label: 'Messages', group: 'Job Seeker', run: () => navigate('/seeker/messages') },
        { id: 's-saved', label: 'Saved Jobs & Collections', group: 'Job Seeker', run: () => navigate('/seeker/saved') },
        { id: 's-notif', label: 'My Notifications', group: 'Job Seeker', run: () => navigate('/seeker/notifications') },
        { id: 's-set', label: 'Settings', group: 'Job Seeker', run: () => navigate('/seeker/settings') },
      );
    } else {
      base.push(
        { id: 'login', label: 'Sign In', group: 'Account', run: () => navigate('/login') },
        { id: 'signup', label: 'Create Job Seeker Account', group: 'Account', run: () => navigate('/signup') },
      );
    }
    return base;
  }, [currentUser?.role, themeMode, toggleTheme, navigate]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const navMatches = items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q),
    );
    if (q.length < 2) return navMatches;

    const searchableJobs =
      currentUser?.role === 'admin' ? jobs : jobs.filter((j) => j.status === 'Active');
    const jobMatches: CommandItem[] = searchableJobs
      .filter((j) =>
        `${j.id} ${j.title} ${j.companyName} ${j.category} ${j.location}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5)
      .map((j) => ({
        id: `job-${j.id}`,
        label: `${j.title} (${j.id})`,
        group: currentUser?.role === 'admin' ? `Edit · ${j.companyName}` : j.companyName,
        run: () =>
          navigate(
            currentUser?.role === 'admin'
              ? `/admin/jobs/${j.id}/edit`
              : currentUser?.role === 'job_seeker'
                ? `/seeker/jobs/${j.id}`
                : `/jobs/${j.id}`,
          ),
      }));

    return [...navMatches, ...jobMatches];
  }, [items, query, jobs, currentUser?.role, navigate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery('');
        setActiveIdx(0);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const handleKeyInput = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[activeIdx]) {
      e.preventDefault();
      filtered[activeIdx].run();
      setOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[14vh] px-4 bg-[#101412]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation command palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#181E1B] border border-[#E4DFD4] dark:border-[#2C3530] rounded-xl shadow-modal overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E4DFD4] dark:border-[#2C3530]">
          <Search className="w-4 h-4 text-charcoal-400 shrink-0" />
          <input
            ref={inputRef}
            className="w-full bg-transparent text-sm text-charcoal dark:text-[#F4F2EC] focus:outline-none"
            placeholder="Jump to a page, action, or job ID/title... (↑/↓ Enter, Esc)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={handleKeyInput}
          />
          <kbd className="px-1.5 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-[10px] font-mono text-charcoal-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-charcoal-500">No matching commands.</p>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.run();
                  setOpen(false);
                }}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs sm:text-sm transition-colors ${
                  idx === activeIdx
                    ? 'bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-800 dark:text-[#86DAB8]'
                    : 'text-charcoal dark:text-[#EAE7DF]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  {item.id === 'theme' ? (
                    themeMode === 'dark' ? (
                      <Sun className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 shrink-0" />
                    )
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  )}
                  <span className="font-semibold truncate">{item.label}</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 shrink-0">
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
