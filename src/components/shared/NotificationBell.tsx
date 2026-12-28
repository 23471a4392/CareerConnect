import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  clearReadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { formatRelativeTime } from '../../utils/format';

export const NotificationBell: React.FC<{ centerPath: string }> = ({ centerPath }) => {
  const { currentUser, notifications, unreadCount } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (!currentUser) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-lg text-charcoal-600 dark:text-[#B5BFB9] hover:bg-warm-200 dark:hover:bg-[#232B27] transition-colors"
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-terracotta text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[340px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#181E1B] border border-[#E4DFD4] dark:border-[#2C3530] rounded-xl shadow-modal z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4DFD4] dark:border-[#2C3530]">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal dark:text-[#F4F2EC]">
                Notifications
              </h3>
              <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D]">
                {unreadCount} unread
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead(currentUser.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emeraldBrand hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
              {notifications.some((n) => n.isRead) && (
                <button
                  type="button"
                  onClick={() => clearReadNotifications(currentUser.id)}
                  className="text-[11px] font-semibold text-charcoal-500 hover:text-[#A5352E] hover:underline"
                >
                  Clear read
                </button>
              )}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#EFEBE2] dark:divide-[#242D28]">
            {notifications.length === 0 ? (
              <p className="p-5 text-xs text-center text-charcoal-500 dark:text-[#98A49D]">
                No notifications yet.
              </p>
            ) : (
              notifications.slice(0, 6).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(currentUser.id, n.id);
                    setOpen(false);
                    navigate(n.actionUrl || centerPath);
                  }}
                  className={`w-full text-left px-4 py-3 hover:bg-warm-100/80 dark:hover:bg-[#202723] transition-colors flex gap-2.5 ${
                    !n.isRead ? 'bg-emeraldBrand-50/40 dark:bg-emeraldBrand/10' : ''
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      !n.isRead ? 'bg-terracotta' : 'bg-transparent'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-charcoal dark:text-[#F4F2EC] truncate">
                        {n.title}
                      </p>
                      <span className="text-[10px] text-charcoal-400 shrink-0">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-charcoal-600 dark:text-[#B5BFB9] mt-0.5 line-clamp-2 leading-snug">
                      {n.message}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(centerPath);
            }}
            className="w-full px-4 py-2.5 text-xs font-bold text-emeraldBrand hover:bg-warm-100 dark:hover:bg-[#202723] border-t border-[#E4DFD4] dark:border-[#2C3530] flex items-center justify-center gap-1"
          >
            Open Notification Center
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
