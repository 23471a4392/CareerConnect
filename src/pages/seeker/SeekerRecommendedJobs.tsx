import React, { useMemo, useState } from 'react';
import { Bell, BellOff, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { JOB_CATEGORIES, WORK_MODES } from '../../constants';
import { useApp } from '../../context/AppContext';
import {
  createJobAlert,
  deleteJobAlert,
  getMatchingJobsForAlert,
  runJobAlertScan,
  toggleJobAlert,
} from '../../services/jobAlertService';
import { toggleSaveJob } from '../../services/jobService';
import { JobCategory, WorkMode } from '../../types';
import { getRecommendedJobs } from '../../utils/match';
import { JobCard } from '../../components/shared/JobCard';
import { EmptyState, PageHeader } from '../../components/ui';

export const SeekerRecommendedJobs: React.FC = () => {
  const { currentUser, currentProfile, jobs, applications, toast } = useApp();

  const [alertLabel, setAlertLabel] = useState('');
  const [alertKeyword, setAlertKeyword] = useState('');
  const [alertCategory, setAlertCategory] = useState<JobCategory | 'All'>('All');
  const [alertWorkMode, setAlertWorkMode] = useState<WorkMode | 'All'>('All');
  const [alertMinSalary, setAlertMinSalary] = useState(0);

  const matches = useMemo(
    () => (currentProfile ? getRecommendedJobs(jobs, currentProfile) : []),
    [jobs, currentProfile],
  );

  const appliedIds = useMemo(
    () =>
      currentUser
        ? new Set(applications.filter((a) => a.candidateId === currentUser.id).map((a) => a.jobId))
        : new Set<string>(),
    [applications, currentUser],
  );

  const savedAlerts = currentProfile?.savedAlerts || [];

  if (!currentUser || !currentProfile) return null;

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      createJobAlert(currentUser.id, {
        label: alertLabel,
        keyword: alertKeyword,
        category: alertCategory,
        workMode: alertWorkMode,
        minSalaryLpa: alertMinSalary,
      });
      setAlertLabel('');
      setAlertKeyword('');
      setAlertCategory('All');
      setAlertWorkMode('All');
      setAlertMinSalary(0);
      toast('success', 'Job alert saved', 'Use Check Alerts to generate matching notifications.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to save alert.');
    }
  };

  const handleScanAlerts = () => {
    const count = runJobAlertScan(currentUser.id);
    toast(
      count > 0 ? 'success' : 'info',
      count > 0 ? `${count} new alert notification${count === 1 ? '' : 's'}` : 'No new matches',
      count > 0
        ? 'Check your Notifications center to open matched roles.'
        : 'All matching active jobs have already been notified.',
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Recommended Jobs & Alerts"
        subtitle="Ranked automatically by category preference, skill overlap, experience level, and location/remote fit."
        actions={
          <>
            {savedAlerts.length > 0 && (
              <button type="button" onClick={handleScanAlerts} className="cc-btn-secondary py-1.5 text-xs">
                <RefreshCw className="w-3.5 h-3.5" />
                Check Alerts
              </button>
            )}
            <Link to="/seeker/profile" className="cc-btn-secondary py-1.5 text-xs">
              Tune Preferences &amp; Skills
            </Link>
          </>
        }
      />

      {/* Saved Job Alerts */}
      <div className="cc-card p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-emeraldBrand" />
              Saved Job Alerts ({savedAlerts.length})
            </h2>
            <p className="text-[11px] text-charcoal-500 mt-0.5">
              Save custom filter criteria and generate deduplicated in-app alerts for matching active openings.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateAlert} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <input
            className="cc-input lg:col-span-3"
            placeholder="Alert name (e.g. Remote React)"
            value={alertLabel}
            onChange={(e) => setAlertLabel(e.target.value)}
            required
          />
          <input
            className="cc-input lg:col-span-2"
            placeholder="Keyword (optional)"
            value={alertKeyword}
            onChange={(e) => setAlertKeyword(e.target.value)}
          />
          <select
            className="cc-input lg:col-span-3"
            value={alertCategory}
            onChange={(e) => setAlertCategory(e.target.value as JobCategory | 'All')}
            aria-label="Alert category"
          >
            <option value="All">All Categories</option>
            {JOB_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className="cc-input lg:col-span-2"
            value={alertWorkMode}
            onChange={(e) => setAlertWorkMode(e.target.value as WorkMode | 'All')}
            aria-label="Alert work mode"
          >
            <option value="All">Any Mode</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <div className="lg:col-span-2 flex gap-2">
            <input
              type="number"
              min={0}
              className="cc-input w-20"
              placeholder="LPA"
              title="Minimum salary in LPA"
              value={alertMinSalary || ''}
              onChange={(e) => setAlertMinSalary(Math.max(0, Number(e.target.value) || 0))}
            />
            <button type="submit" className="cc-btn-primary py-1.5 px-3 text-xs shrink-0 flex-1">
              <Plus className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        </form>

        {savedAlerts.length > 0 && (
          <div className="divide-y divide-[#EFEBE2] dark:divide-[#242D28] border border-[#E4DFD4] dark:border-[#2C3530] rounded-lg overflow-hidden">
            {savedAlerts.map((alert) => {
              const matchCount = getMatchingJobsForAlert(alert, jobs).length;
              return (
                <div key={alert.id} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#181E1B]">
                  <div className="min-w-0">
                    <p className="text-xs font-bold flex items-center gap-2">
                      <span>{alert.label}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] text-[10px]">
                        {matchCount} live match{matchCount === 1 ? '' : 'es'}
                      </span>
                      {!alert.enabled && (
                        <span className="px-1.5 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-charcoal-500 text-[10px]">
                          Paused
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-charcoal-500">
                      {[
                        alert.keyword && `Keyword: "${alert.keyword}"`,
                        alert.category !== 'All' && alert.category,
                        alert.workMode !== 'All' && alert.workMode,
                        alert.minSalaryLpa > 0 && `${alert.minSalaryLpa}+ LPA`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = toggleJobAlert(currentUser.id, alert.id);
                        toast('info', next ? 'Alert enabled' : 'Alert paused');
                      }}
                      className="p-1.5 rounded hover:bg-warm-200 dark:hover:bg-[#2A332E]"
                      title={alert.enabled ? 'Pause alert' : 'Enable alert'}
                      aria-label={alert.enabled ? 'Pause alert' : 'Enable alert'}
                    >
                      {alert.enabled ? (
                        <Bell className="w-3.5 h-3.5 text-emeraldBrand" />
                      ) : (
                        <BellOff className="w-3.5 h-3.5 text-charcoal-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteJobAlert(currentUser.id, alert.id);
                        toast('info', 'Job alert deleted');
                      }}
                      className="p-1.5 rounded text-[#A5352E] hover:bg-[#F8EAE9]"
                      title="Delete alert"
                      aria-label="Delete alert"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {matches.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-5 h-5" />}
          title="No strong matches yet"
          description="Add more skills and preferred job categories in My Profile so we can surface tailored openings."
          action={
            <Link to="/seeker/profile" className="cc-btn-primary">
              Update Profile
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {matches.map((m) => (
            <JobCard
              key={m.job.id}
              job={m.job}
              detailPath={`/seeker/jobs/${m.job.id}`}
              matchScore={m.score}
              matchReasons={m.reasons}
              applied={appliedIds.has(m.job.id)}
              saved={currentProfile.savedJobIds.includes(m.job.id)}
              onToggleSave={() => {
                const saved = toggleSaveJob(currentUser.id, m.job.id);
                toast('success', saved ? 'Job saved' : 'Removed from saved');
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
