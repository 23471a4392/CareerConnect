import React, { useState } from 'react';
import { Bell, Download, Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { changePassword } from '../../services/authService';
import { updateSeekerPreferences } from '../../services/profileService';
import { downloadTextFile, todayDateString } from '../../utils/format';
import { PageHeader } from '../../components/ui';

export const SeekerSettings: React.FC = () => {
  const { currentUser, currentProfile, db, themeMode, toggleTheme, toast } = useApp();
  const [prefs, setPrefs] = useState(
    currentProfile?.preferences || {
      jobAlerts: true,
      applicationUpdates: true,
      deadlineReminders: true,
      newCandidateAlerts: false,
    },
  );
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  if (!currentUser) return null;

  const handleSavePrefs = () => {
    updateSeekerPreferences(currentUser.id, prefs);
    toast('success', 'Notification preferences saved');
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      changePassword(currentUser.id, curPw, newPw, confirmPw);
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      toast('success', 'Password changed successfully');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to update password.');
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        title="Settings"
        subtitle="Control your job alerts, appearance theme, and account password."
      />

      <div className="cc-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-emeraldBrand" />
          <h2 className="text-sm font-extrabold">Alert Preferences</h2>
        </div>
        <div className="space-y-2.5 text-xs sm:text-sm">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.jobAlerts}
              onChange={(e) => setPrefs({ ...prefs, jobAlerts: e.target.checked })}
            />
            <span>Notify me when new jobs are posted in my preferred categories</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.applicationUpdates}
              onChange={(e) => setPrefs({ ...prefs, applicationUpdates: e.target.checked })}
            />
            <span>Notify me for application confirmations and status updates</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.deadlineReminders}
              onChange={(e) => setPrefs({ ...prefs, deadlineReminders: e.target.checked })}
            />
            <span>Send reminders when saved or matching jobs are closing soon</span>
          </label>
        </div>
        <button type="button" onClick={handleSavePrefs} className="cc-btn-primary">
          <Save className="w-4 h-4" />
          Save Preferences
        </button>
      </div>

      <div className="cc-card p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-extrabold">Appearance</h2>
          <p className="text-xs text-charcoal-500 mt-0.5">
            Currently using <strong>{themeMode === 'dark' ? 'Dark' : 'Light'}</strong> mode.
          </p>
        </div>
        <button type="button" onClick={toggleTheme} className="cc-btn-secondary">
          {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          Switch to {themeMode === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>

      <form onSubmit={handlePasswordChange} className="cc-card p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emeraldBrand" />
          <h2 className="text-sm font-extrabold">Change Password</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="password" className="cc-input" placeholder="Current password" value={curPw} onChange={(e) => setCurPw(e.target.value)} required />
          <input type="password" className="cc-input" placeholder="New password (8+ chars)" value={newPw} onChange={(e) => setNewPw(e.target.value)} required />
          <input type="password" className="cc-input" placeholder="Confirm new password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required />
        </div>
        <button type="submit" className="cc-btn-dark">Update Password</button>
      </form>

      <div className="cc-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-extrabold">Download My Data</h2>
          <p className="text-xs text-charcoal-500 mt-0.5">
            Export a JSON copy of your own profile, applications, interviews, offers, messages, and notifications.
          </p>
        </div>
        <button
          type="button"
          className="cc-btn-secondary shrink-0"
          onClick={() => {
            const snapshot = {
              exportedAt: new Date().toISOString(),
              account: currentUser,
              profile: currentProfile,
              applications: db.applications.filter((a) => a.candidateId === currentUser.id),
              interviews: (db.interviews || []).filter((i) => i.candidateId === currentUser.id),
              offers: (db.offers || []).filter(
                (o) => o.candidateId === currentUser.id && o.status !== 'Draft',
              ),
              messages: (db.messages || []).filter(
                (m) => m.senderId === currentUser.id || m.recipientId === currentUser.id,
              ),
              notifications: db.notifications.filter((n) => n.recipientId === currentUser.id),
            };
            downloadTextFile(
              JSON.stringify(snapshot, null, 2),
              `careerconnect-my-data-${todayDateString()}.json`,
              'application/json',
            );
            toast('success', 'Data export ready', 'Downloaded your personal CareerConnect archive.');
          }}
        >
          <Download className="w-4 h-4" />
          Export JSON
        </button>
      </div>
    </div>
  );
};
