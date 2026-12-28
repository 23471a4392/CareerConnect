import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, CheckCircle2, Search, Trash2, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  clearReadNotifications,
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { formatDateTime, formatRelativeTime } from '../../utils/format';
import { EmptyState, PageHeader } from '../ui';

export const NotificationsView: React.FC<{ title: string; subtitle: string }> = ({
  title,
  subtitle,
}) => {
  const { currentUser, notifications, unreadCount, toast } = useApp();
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [category, setCategory] = useState<'all' | 'applications' | 'jobs' | 'reminders' | 'account'>('all');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      if (filter === 'unread' && n.isRead) return false;
      if (filter === 'read' && !n.isRead) return false;
      if (category === 'applications') {
        if (
          n.type !== 'application_submitted' &&
          n.type !== 'application_received' &&
          n.type !== 'status_updated'
        ) {
          return false;
        }
      } else if (category === 'jobs' && n.type !== 'job_posted') {
        return false;
      } else if (category === 'reminders' && n.type !== 'deadline_reminder') {
        return false;
      } else if (category === 'account') {
        if (
          n.type !== 'candidate_registered' &&
          n.type !== 'profile_updated' &&
          n.type !== 'contact_inquiry'
        ) {
          return false;
        }
      }
      if (q) {
        const hay = `${n.title} ${n.message} ${n.candidateName || ''} ${n.appliedJob || ''} ${n.relatedApplicationId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, filter, category, search]);

  if (!currentUser) return null;

  const typeLabel: Record<string, string> = {
    job_posted: 'New Job',
    application_submitted: 'Submitted',
    application_received: 'New Application',
    status_updated: 'Status Update',
    candidate_registered: 'New Candidate',
    profile_updated: 'Profile Update',
    deadline_reminder: 'Deadline',
    contact_inquiry: 'Contact Inquiry',
  };

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            {unreadCount > 0 && (
              <button
                type="button"
                className="cc-btn-primary"
                onClick={() => {
                  markAllNotificationsRead(currentUser.id);
                  toast('success', 'All notifications marked as read');
                }}
              >
                <CheckCheck className="w-4 h-4" />
                Mark All Read
              </button>
            )}
            {notifications.some((n) => n.isRead) && (
              <button
                type="button"
                className="cc-btn-secondary"
                onClick={() => {
                  clearReadNotifications(currentUser.id);
                  toast('info', 'Read notifications cleared');
                }}
              >
                Clear Read
              </button>
            )}
          </>
        }
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          {(['all', 'unread', 'read'] as const).map((tab) => {
            const count =
              tab === 'all'
                ? notifications.length
                : tab === 'unread'
                  ? unreadCount
                  : notifications.length - unreadCount;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                  filter === tab
                    ? 'bg-charcoal text-white dark:bg-emeraldBrand'
                    : 'bg-white dark:bg-[#181E1B] border border-[#E4DFD4] dark:border-[#2C3530] text-charcoal-600 dark:text-[#B5BFB9] hover:bg-warm-100'
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative sm:w-60">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="cc-input pl-9 py-1.5 text-xs"
              placeholder="Search notifications..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="cc-input py-1.5 text-xs sm:w-44"
            value={category}
            onChange={(e) =>
              setCategory(
                e.target.value as 'all' | 'applications' | 'jobs' | 'reminders' | 'account',
              )
            }
            aria-label="Filter notification type"
          >
            <option value="all">All Types</option>
            <option value="applications">Applications &amp; Status</option>
            <option value="jobs">Jobs &amp; Alerts</option>
            <option value="reminders">Deadline Reminders</option>
            <option value="account">Accounts &amp; Inquiries</option>
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title={filter === 'unread' ? 'You are all caught up' : 'No notifications found'}
          description={
            filter === 'unread'
              ? 'There are no unread notifications in your account right now.'
              : 'Real-time updates from job postings, applications, and status changes will appear here.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`cc-card p-4 transition-colors ${
                !n.isRead ? 'border-l-4 border-l-terracotta bg-white dark:bg-[#1A221E]' : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] text-[10px] font-bold uppercase tracking-wide">
                      {typeLabel[n.type] || n.type}
                    </span>
                    {!n.isRead && (
                      <span className="px-1.5 py-0.5 rounded bg-terracotta text-white text-[10px] font-bold uppercase">
                        Unread
                      </span>
                    )}
                    <span className="text-[11px] text-charcoal-400" title={formatDateTime(n.createdAt)}>
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-charcoal dark:text-[#F4F2EC]">{n.title}</h3>
                  <p className="text-xs sm:text-sm text-charcoal-600 dark:text-[#C4CCC7] leading-relaxed">
                    {n.message}
                  </p>

                  {(n.candidateName || n.appliedJob || n.relatedApplicationId) && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] text-charcoal-500 dark:text-[#98A49D]">
                      {n.candidateName && (
                        <span>
                          <strong className="text-charcoal dark:text-[#EAE7DF]">Candidate:</strong>{' '}
                          {n.candidateName}
                        </span>
                      )}
                      {n.appliedJob && (
                        <span>
                          <strong className="text-charcoal dark:text-[#EAE7DF]">Job:</strong>{' '}
                          {n.appliedJob}
                        </span>
                      )}
                      {n.relatedApplicationId && (
                        <span>
                          <strong className="text-charcoal dark:text-[#EAE7DF]">Application ID:</strong>{' '}
                          <span className="font-mono">{n.relatedApplicationId}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {n.actionUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(currentUser.id, n.id);
                        navigate(n.actionUrl!);
                      }}
                      className="cc-btn-secondary py-1.5 px-2.5 text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open
                    </button>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(currentUser.id, n.id)}
                      className="p-2 rounded-lg border border-[#E4DFD4] dark:border-[#2C3530] hover:bg-emeraldBrand-50 text-emeraldBrand"
                      title="Mark as read"
                      aria-label="Mark as read"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      deleteNotification(currentUser.id, n.id);
                      toast('info', 'Notification deleted');
                    }}
                    className="p-2 rounded-lg border border-[#E4DFD4] dark:border-[#2C3530] hover:bg-[#F8EAE9] text-[#A5352E]"
                    title="Delete notification"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
