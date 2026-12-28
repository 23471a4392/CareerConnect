import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { subscribeStorageChange } from '../data/storage';
import {
  Application,
  ContactInquiry,
  DatabaseSchema,
  Job,
  JobPoster,
  JobSeekerProfile,
  Notification,
  PublicUser,
  ToastMessage,
} from '../types';
import { generateEntityId } from '../utils/id';
import { getCurrentUser, signOut as authSignOut } from '../services/authService';
import { ensureDatabase, stripUserSecrets } from '../services/dbService';
import { syncDeadlineRemindersForSeeker } from '../services/notificationService';
import { setThemeMode as persistThemeMode } from '../services/settingsService';

interface AppContextValue {
  db: DatabaseSchema;
  currentUser: PublicUser | null;
  currentProfile: JobSeekerProfile | null;
  usersPublic: PublicUser[];
  jobs: Job[];
  applications: Application[];
  posters: JobPoster[];
  notifications: Notification[];
  unreadCount: number;
  contactInquiries: ContactInquiry[];
  themeMode: 'light' | 'dark';
  refresh: () => void;
  signOut: () => void;
  toggleTheme: () => void;
  toast: (variant: ToastMessage['variant'], title: string, description?: string) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [version, setVersion] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  // Subscribe to local mutations AND cross-tab storage events for live synchronization
  useEffect(() => {
    return subscribeStorageChange(() => {
      setVersion((v) => v + 1);
    });
  }, []);

  const db = useMemo(() => {
    // version dependency deliberately forces fresh read after mutations
    void version;
    return ensureDatabase();
  }, [version]);

  const currentUser = useMemo(() => {
    void version;
    return getCurrentUser();
  }, [version]);

  const currentProfile = useMemo(() => {
    if (!currentUser || currentUser.role !== 'job_seeker') return null;
    return db.profiles.find((p) => p.userId === currentUser.id) ?? null;
  }, [db.profiles, currentUser]);

  // Run deduplicated deadline reminder checks whenever a job seeker loads their session
  useEffect(() => {
    if (currentUser?.role === 'job_seeker') {
      syncDeadlineRemindersForSeeker(currentUser.id);
    }
  }, [currentUser?.id, currentUser?.role]);

  // Apply Tailwind dark class on root HTML element
  const themeMode = db.settings.themeMode || 'light';
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [themeMode]);

  const toggleTheme = useCallback(() => {
    const next = themeMode === 'dark' ? 'light' : 'dark';
    persistThemeMode(next);
  }, [themeMode]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (variant: ToastMessage['variant'], title: string, description?: string) => {
      const id = generateEntityId('TST');
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const handleSignOut = useCallback(() => {
    authSignOut();
    refresh();
  }, [refresh]);

  const notifications = useMemo(() => {
    if (!currentUser) return [];
    return db.notifications
      .filter((n) => n.recipientId === currentUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db.notifications, currentUser]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  const usersPublic = useMemo(() => db.users.map(stripUserSecrets), [db.users]);

  const jobs = useMemo(
    () => [...db.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.jobs],
  );

  const applications = useMemo(
    () => [...db.applications].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)),
    [db.applications],
  );

  const posters = useMemo(
    () => [...db.posters].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [db.posters],
  );

  const value: AppContextValue = {
    db,
    currentUser,
    currentProfile,
    usersPublic,
    jobs,
    applications,
    posters,
    notifications,
    unreadCount,
    contactInquiries: db.contactInquiries || [],
    themeMode,
    refresh,
    signOut: handleSignOut,
    toggleTheme,
    toast,
    toasts,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
