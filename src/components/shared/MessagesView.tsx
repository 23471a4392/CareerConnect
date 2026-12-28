import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  getMessagesBetween,
  markThreadRead,
  sendMessage,
} from '../../services/messageService';
import { formatDateTime } from '../../utils/format';
import { Avatar, EmptyState, PageHeader } from '../ui';

export const MessagesView: React.FC = () => {
  const { currentUser, usersPublic, db, toast } = useApp();
  const [searchParams] = useSearchParams();
  const requestedUserId = searchParams.get('userId') || '';
  const [draft, setDraft] = useState('');

  const contacts = useMemo(() => {
    if (!currentUser) return [];
    const targetRole = currentUser.role === 'admin' ? 'job_seeker' : 'admin';
    return usersPublic.filter((u) => u.role === targetRole && u.isActive);
  }, [currentUser, usersPublic]);

  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const deepLinkedId = contacts.some((c) => c.id === requestedUserId) ? requestedUserId : '';
  const activeContactId = selectedContactId || deepLinkedId || contacts[0]?.id || '';
  const selectedContact = contacts.find((c) => c.id === activeContactId) || null;

  const messages = useMemo(() => {
    void db.messages;
    if (!currentUser || !selectedContact) return [];
    return getMessagesBetween(currentUser.id, selectedContact.id);
  }, [db.messages, currentUser, selectedContact]);

  useEffect(() => {
    if (currentUser && selectedContact) {
      markThreadRead(currentUser.id, selectedContact.id);
    }
  }, [currentUser, selectedContact, messages.length]);

  if (!currentUser) return null;

  const unreadByContact = (contactId: string) =>
    (db.messages || []).filter(
      (m) => m.senderId === contactId && m.recipientId === currentUser.id && !m.isRead,
    ).length;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContact || !draft.trim()) return;
    try {
      sendMessage({
        senderId: currentUser.id,
        recipientId: selectedContact.id,
        body: draft,
      });
      setDraft('');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to send message.');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Messages"
        subtitle={
          currentUser.role === 'admin'
            ? 'Direct in-app messaging with registered candidates (persisted locally).'
            : 'Reach the recruitment administrator directly about applications or interviews.'
        }
      />

      {contacts.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-5 h-5" />}
          title="No conversations available"
          description="Contacts appear once accounts are active in CareerConnect."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[480px]">
          <div className="lg:col-span-4 cc-card p-3 space-y-1.5 overflow-y-auto max-h-[540px]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500 px-2 pb-1">
              {currentUser.role === 'admin' ? 'Candidates' : 'Recruitment Team'}
            </p>
            {contacts.map((c) => {
              const unread = unreadByContact(c.id);
              const active = c.id === activeContactId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedContactId(c.id)}
                  className={`w-full flex items-center justify-between gap-2.5 p-2.5 rounded-lg text-left transition-colors ${
                    active
                      ? 'bg-emeraldBrand-50 dark:bg-emeraldBrand/20 border border-emeraldBrand-200 dark:border-emeraldBrand/40'
                      : 'hover:bg-warm-100 dark:hover:bg-[#202723] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={c.fullName} size="sm" tone={c.role === 'admin' ? 'charcoal' : 'emerald'} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{c.fullName}</p>
                      <p className="text-[11px] text-charcoal-500 truncate">{c.email}</p>
                    </div>
                  </div>
                  {unread > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-terracotta text-white text-[10px] font-bold">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 cc-card flex flex-col max-h-[540px]">
            {selectedContact && (
              <>
                <div className="px-4 py-3 border-b border-[#E4DFD4] dark:border-[#2C3530] flex items-center gap-3">
                  <Avatar name={selectedContact.fullName} size="sm" tone={selectedContact.role === 'admin' ? 'charcoal' : 'emerald'} />
                  <div>
                    <p className="text-sm font-bold">{selectedContact.fullName}</p>
                    <p className="text-[11px] text-charcoal-500">
                      {selectedContact.role === 'admin' ? 'Administrator' : 'Job Seeker'} · {selectedContact.email}
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-warm-50/50 dark:bg-[#141916]">
                  {messages.length === 0 ? (
                    <p className="text-xs text-charcoal-500 text-center py-12">
                      No messages yet. Start the conversation below.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderId === currentUser.id;
                      return (
                        <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm space-y-1 ${
                              mine
                                ? 'bg-emeraldBrand text-white'
                                : 'bg-white dark:bg-[#1E2521] border border-[#E4DFD4] dark:border-[#2C3530]'
                            }`}
                          >
                            <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                            <p className={`text-[10px] ${mine ? 'text-emerald-100' : 'text-charcoal-400'}`}>
                              {formatDateTime(m.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleSend} className="p-3 border-t border-[#E4DFD4] dark:border-[#2C3530] flex gap-2">
                  <input
                    className="cc-input flex-1"
                    placeholder={`Message ${selectedContact.fullName}...`}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button type="submit" disabled={!draft.trim()} className="cc-btn-primary shrink-0">
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
