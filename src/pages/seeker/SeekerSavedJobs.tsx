import React, { useMemo, useState } from 'react';
import { Bookmark, Download, FolderPlus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { buildJobsCsv } from '../../services/analyticsService';
import {
  createSavedCollection,
  deleteSavedCollection,
  toggleJobInCollection,
  toggleSaveJob,
} from '../../services/jobService';
import { downloadTextFile, todayDateString } from '../../utils/format';
import { JobCard } from '../../components/shared/JobCard';
import { ConfirmDialog, EmptyState, PageHeader } from '../../components/ui';

export const SeekerSavedJobs: React.FC = () => {
  const { currentUser, currentProfile, jobs, applications, toast } = useApp();
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'deadline' | 'salary_desc' | 'title'>('deadline');
  const [activeOnly, setActiveOnly] = useState(false);
  const [deleteColTarget, setDeleteColTarget] = useState<{ id: string; name: string } | null>(null);

  const collections = useMemo(
    () => currentProfile?.savedCollections || [],
    [currentProfile?.savedCollections],
  );

  const savedJobs = useMemo(() => {
    if (!currentProfile) return [];
    const savedSet = new Set(currentProfile.savedJobIds);
    const col =
      selectedCollectionId === 'all'
        ? undefined
        : collections.find((c) => c.id === selectedCollectionId);
    const colSet = col ? new Set(col.jobIds) : null;

    const list = jobs.filter((j) => {
      if (!savedSet.has(j.id)) return false;
      if (colSet && !colSet.has(j.id)) return false;
      if (activeOnly && j.status !== 'Active') return false;
      return true;
    });

    switch (sortBy) {
      case 'deadline':
        return list.sort((a, b) => a.deadline.localeCompare(b.deadline));
      case 'salary_desc':
        return list.sort((a, b) => b.salaryMinAnnualInr - a.salaryMinAnnualInr);
      case 'title':
        return list.sort((a, b) => a.title.localeCompare(b.title));
      case 'latest':
      default:
        return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  }, [jobs, currentProfile, selectedCollectionId, collections, activeOnly, sortBy]);

  const appliedIds = useMemo(
    () =>
      currentUser
        ? new Set(applications.filter((a) => a.candidateId === currentUser.id).map((a) => a.jobId))
        : new Set<string>(),
    [applications, currentUser],
  );

  if (!currentUser || !currentProfile) return null;

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const col = createSavedCollection(currentUser.id, newCollectionName);
      setNewCollectionName('');
      setSelectedCollectionId(col.id);
      toast('success', 'Collection created', `"${col.name}" is ready for your saved roles.`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to create collection.');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Saved Jobs & Collections"
        subtitle={`${currentProfile.savedJobIds.length} bookmarked opening${currentProfile.savedJobIds.length === 1 ? '' : 's'} · Organize roles into custom collections`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-600 dark:text-[#B5BFB9] cursor-pointer mr-1">
              <input
                type="checkbox"
                checked={activeOnly}
                onChange={(e) => setActiveOnly(e.target.checked)}
              />
              Active only
            </label>
            <select
              className="cc-input py-1.5 text-xs w-40"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort saved jobs"
            >
              <option value="deadline">Closing Soonest</option>
              <option value="salary_desc">Highest Salary</option>
              <option value="latest">Latest Posted</option>
              <option value="title">Title (A–Z)</option>
            </select>
            {savedJobs.length > 0 && (
              <button
                type="button"
                className="cc-btn-secondary py-1.5 text-xs"
                onClick={() => {
                  const csv = buildJobsCsv(savedJobs, {});
                  downloadTextFile(
                    csv,
                    `my-saved-jobs-${todayDateString()}.csv`,
                    'text/csv;charset=utf-8;',
                  );
                  toast('success', 'Saved jobs CSV exported', `${savedJobs.length} job row(s) exported.`);
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
          </div>
        }
      />

      {/* Collection Tabs + Quick Create */}
      <div className="cc-card p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCollectionId('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              selectedCollectionId === 'all'
                ? 'bg-charcoal text-white dark:bg-emeraldBrand'
                : 'bg-warm-100 dark:bg-[#232B27] text-charcoal-600 dark:text-[#C0C8C3] hover:bg-warm-200'
            }`}
          >
            All Saved ({currentProfile.savedJobIds.length})
          </button>
          {collections.map((col) => (
            <div key={col.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => setSelectedCollectionId(col.id)}
                className={`px-3 py-1.5 rounded-l-lg text-xs font-bold transition-colors ${
                  selectedCollectionId === col.id
                    ? 'bg-emeraldBrand text-white'
                    : 'bg-warm-100 dark:bg-[#232B27] text-charcoal-600 dark:text-[#C0C8C3] hover:bg-warm-200'
                }`}
              >
                {col.name} ({col.jobIds.length})
              </button>
              <button
                type="button"
                onClick={() => setDeleteColTarget({ id: col.id, name: col.name })}
                className="px-2 py-1.5 rounded-r-lg bg-warm-100 dark:bg-[#232B27] border-l border-[#DFDAD0] dark:border-[#34403A] text-charcoal-400 hover:text-[#A5352E]"
                aria-label={`Delete collection ${col.name}`}
                title={`Delete ${col.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateCollection} className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
            placeholder="New collection (e.g. Priority)"
            className="cc-input py-1.5 text-xs w-48"
          />
          <button type="submit" className="cc-btn-secondary py-1.5 px-3 text-xs shrink-0">
            <FolderPlus className="w-3.5 h-3.5" />
            Create
          </button>
        </form>
      </div>

      {savedJobs.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-5 h-5" />}
          title={selectedCollectionId === 'all' ? 'No saved jobs yet' : 'No jobs in this collection'}
          description={
            selectedCollectionId === 'all'
              ? 'Bookmark interesting jobs while browsing so you can review and apply later.'
              : 'Assign saved jobs from "All Saved" into this collection using the folder toggles below each card.'
          }
          action={
            selectedCollectionId === 'all' ? (
              <Link to="/seeker/jobs" className="cc-btn-primary">
                Browse Jobs
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setSelectedCollectionId('all')}
                className="cc-btn-secondary"
              >
                Show All Saved
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedJobs.map((job) => (
            <div key={job.id} className="space-y-1.5">
              <JobCard
                job={job}
                detailPath={`/seeker/jobs/${job.id}`}
                saved
                applied={appliedIds.has(job.id)}
                onToggleSave={() => {
                  toggleSaveJob(currentUser.id, job.id);
                  toast('info', 'Removed from saved jobs');
                }}
              />
              {collections.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 px-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
                    Collections:
                  </span>
                  {collections.map((col) => {
                    const included = col.jobIds.includes(job.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          const added = toggleJobInCollection(currentUser.id, col.id, job.id);
                          toast(
                            'success',
                            added ? `Added to "${col.name}"` : `Removed from "${col.name}"`,
                          );
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                          included
                            ? 'bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] border-emeraldBrand-200 dark:border-emeraldBrand/40'
                            : 'bg-white dark:bg-[#181E1B] text-charcoal-500 border-[#DFDAD0] dark:border-[#2C3530]'
                        }`}
                      >
                        {included ? `✓ ${col.name}` : `+ ${col.name}`}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteColTarget)}
        onClose={() => setDeleteColTarget(null)}
        onConfirm={() => {
          if (!deleteColTarget) return;
          deleteSavedCollection(currentUser.id, deleteColTarget.id);
          if (selectedCollectionId === deleteColTarget.id) setSelectedCollectionId('all');
          toast('info', 'Collection removed', 'Saved jobs remain inside All Saved.');
          setDeleteColTarget(null);
        }}
        title="Delete Collection?"
        description={`Delete the "${deleteColTarget?.name}" collection? Your saved jobs will remain bookmarked under All Saved.`}
        confirmLabel="Delete Collection"
      />
    </div>
  );
};
