import React, { useMemo, useState } from 'react';
import { Database, Download, RotateCcw, Save, ShieldCheck, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { POSTER_FORMATS, POSTER_THEMES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { changePassword } from '../../services/authService';
import {
  exportDatabaseJson,
  importDatabaseJson,
  resetDemoData,
  updateAdminProfile,
  updatePortalSettings,
} from '../../services/settingsService';
import { PosterFormat, PosterTheme } from '../../types';
import { downloadTextFile, formatFileSize, todayDateString } from '../../utils/format';
import { computeStorageHealth } from '../../utils/storageHealth';
import { ConfirmDialog, PageHeader } from '../../components/ui';

export const AdminSettings: React.FC = () => {
  const { currentUser, db, toast, refresh } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [supportEmail, setSupportEmail] = useState(db.settings.supportEmail);
  const [defaultPosterTheme, setDefaultPosterTheme] = useState<PosterTheme>(db.settings.defaultPosterTheme);
  const [defaultPosterFormat, setDefaultPosterFormat] = useState<PosterFormat>(db.settings.defaultPosterFormat);
  const [autoExpireJobs, setAutoExpireJobs] = useState(db.settings.autoExpireJobs);
  const [deadlineReminderDays, setDeadlineReminderDays] = useState(db.settings.deadlineReminderDays);
  const [autoShortlistMinMatchPct, setAutoShortlistMinMatchPct] = useState(
    db.settings.autoShortlistMinMatchPct ?? 0,
  );
  const [autoAckMessage, setAutoAckMessage] = useState(db.settings.autoAckMessage || '');

  const [prefs, setPrefs] = useState(db.adminPreferences);

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  const storageHealth = useMemo(() => computeStorageHealth(db), [db]);

  if (!currentUser) return null;

  const handleSavePortal = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      updateAdminProfile(currentUser.id, fullName, phone, prefs);
      updatePortalSettings(currentUser.id, {
        supportEmail,
        defaultPosterTheme,
        defaultPosterFormat,
        autoExpireJobs,
        deadlineReminderDays,
        autoShortlistMinMatchPct,
        autoAckMessage: autoAckMessage.trim(),
      });
      toast('success', 'Settings saved', 'Portal defaults and admin profile updated.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to save settings.');
    }
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      changePassword(currentUser.id, curPw, newPw, confirmPw);
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      toast('success', 'Password updated');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Password change failed.');
    }
  };

  const handleExportBackup = () => {
    downloadTextFile(
      exportDatabaseJson(),
      `careerconnect-backup-${todayDateString()}.json`,
      'application/json',
    );
    toast('success', 'Backup exported');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importDatabaseJson(currentUser.id, text);
      refresh();
      toast('success', 'Backup restored successfully');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Import failed.');
    }
  };

  const handleResetDemo = async () => {
    await resetDemoData();
    refresh();
    toast('info', 'Demo data reset', 'Please sign in again.');
    navigate('/login');
  };

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader
        title="Settings"
        subtitle="Manage administrator profile, poster defaults, password security, and local database backups."
      />

      <form onSubmit={handleSavePortal} className="cc-card p-5 space-y-5">
        <div>
          <h2 className="text-sm font-extrabold">Admin Profile &amp; Portal Defaults</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3">
            <div>
              <label className="cc-label">Admin Full Name</label>
              <input className="cc-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label className="cc-label">Phone</label>
              <input className="cc-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="cc-label">Support Email</label>
              <input type="email" className="cc-input" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
            </div>
            <div>
              <label className="cc-label">Deadline Reminder Window (Days)</label>
              <input
                type="number"
                min={1}
                max={14}
                className="cc-input"
                value={deadlineReminderDays}
                onChange={(e) => setDeadlineReminderDays(Math.max(1, Number(e.target.value) || 3))}
              />
            </div>
            <div>
              <label className="cc-label">Default Poster Theme</label>
              <select className="cc-input" value={defaultPosterTheme} onChange={(e) => setDefaultPosterTheme(e.target.value as PosterTheme)}>
                {POSTER_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="cc-label">Default Poster Format</label>
              <select className="cc-input" value={defaultPosterFormat} onChange={(e) => setDefaultPosterFormat(e.target.value as PosterFormat)}>
                {POSTER_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label} ({f.hint})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={autoExpireJobs} onChange={(e) => setAutoExpireJobs(e.target.checked)} />
              <span>Automatically mark Active jobs as Expired once their application deadline passes</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={prefs.newCandidateAlerts} onChange={(e) => setPrefs({ ...prefs, newCandidateAlerts: e.target.checked })} />
              <span>Notify when new job seekers register or update profiles</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={prefs.applicationUpdates} onChange={(e) => setPrefs({ ...prefs, applicationUpdates: e.target.checked })} />
              <span>Notify on every submitted job application</span>
            </label>
          </div>

          <div className="mt-5 pt-4 border-t border-[#EFEBE2] dark:border-[#242D28] space-y-3">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D]">
                Workflow Automation
              </h3>
              <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D] mt-0.5">
                Automatically shortlist high-fit applicants on submission and append a custom confirmation note.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="cc-label">Auto-Shortlist Threshold</label>
                <select
                  className="cc-input"
                  value={autoShortlistMinMatchPct}
                  onChange={(e) => setAutoShortlistMinMatchPct(Number(e.target.value) || 0)}
                >
                  <option value={0}>Disabled (manual review)</option>
                  <option value={60}>60%+ profile match</option>
                  <option value={70}>70%+ profile match</option>
                  <option value={75}>75%+ profile match</option>
                  <option value={80}>80%+ profile match</option>
                  <option value={90}>90%+ profile match</option>
                </select>
              </div>
              <div>
                <label className="cc-label">Custom Auto-Acknowledgement Note</label>
                <input
                  className="cc-input"
                  value={autoAckMessage}
                  onChange={(e) => setAutoAckMessage(e.target.value)}
                  placeholder="e.g. Our team reviews submissions within 3 business days."
                  maxLength={220}
                />
              </div>
            </div>
          </div>
        </div>

        <button type="submit" className="cc-btn-primary">
          <Save className="w-4 h-4" />
          Save Settings
        </button>
      </form>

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

      <div className="cc-card p-5 space-y-3">
        <h2 className="text-sm font-extrabold">Data Management (Local Storage)</h2>
        <p className="text-xs text-charcoal-500 dark:text-[#98A49D]">
          Export a full JSON snapshot of users, jobs, applications, remarks, and notifications, or restore a previous backup.
        </p>
        <div className="p-3.5 rounded-lg bg-warm-50 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Database className="w-3.5 h-3.5 text-emeraldBrand" />
              Storage Health (Schema v{storageHealth.schemaVersion})
            </span>
            <span className="tabular-nums text-charcoal-600 dark:text-[#B5BFB9]">
              ~{formatFileSize(storageHealth.estimatedBytes)} / {formatFileSize(storageHealth.quotaBytes)} ({storageHealth.usagePercent}%)
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-warm-200 dark:bg-[#232B27] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                storageHealth.status === 'critical'
                  ? 'bg-[#A5352E]'
                  : storageHealth.status === 'warning'
                    ? 'bg-terracotta'
                    : 'bg-emeraldBrand'
              }`}
              style={{ width: `${Math.max(2, storageHealth.usagePercent)}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-charcoal-600 dark:text-[#B5BFB9]">
            <span>Users: <strong>{storageHealth.counts.users}</strong></span>
            <span>Jobs: <strong>{storageHealth.counts.jobs}</strong></span>
            <span>Applications: <strong>{storageHealth.counts.applications}</strong></span>
            <span>Notifications: <strong>{storageHealth.counts.notifications}</strong></span>
            <span>Interviews: <strong>{storageHealth.counts.interviews}</strong></span>
            <span>Offers: <strong>{storageHealth.counts.offers}</strong></span>
            <span>Messages: <strong>{storageHealth.counts.messages}</strong></span>
            <span>Audit Logs: <strong>{storageHealth.counts.auditLogs}</strong></span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleExportBackup} className="cc-btn-secondary">
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>
          <label className="cc-btn-secondary cursor-pointer">
            <Upload className="w-4 h-4" />
            Import Backup
            <input type="file" accept="application/json,.json" className="sr-only" onChange={handleImportBackup} />
          </label>
          <button type="button" onClick={() => setResetOpen(true)} className="cc-btn-danger ml-auto">
            <RotateCcw className="w-4 h-4" />
            Reset Demo Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleResetDemo}
        title="Reset All Demo Data?"
        description="This replaces all local jobs, applications, candidate accounts, and notifications with the original CareerConnect sample dataset and signs you out."
        confirmLabel="Reset Everything"
      />
    </div>
  );
};
