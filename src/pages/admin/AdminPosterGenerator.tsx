import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, QrCode, Search } from 'lucide-react';
import { JOB_STATUSES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { JobStatus } from '../../types';
import { getScannableApplyUrlStatus } from '../../utils/validation';
import { PosterPreviewPanel } from '../../components/shared/PosterCanvasModal';
import { JobStatusBadge } from '../../components/shared/StatusBadge';
import { EmptyState, PageHeader } from '../../components/ui';

export const AdminPosterGenerator: React.FC = () => {
  const { jobs } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'All'>('All');
  const [qrFilter, setQrFilter] = useState<'all' | 'ready' | 'missing'>('all');
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id || '');

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (statusFilter !== 'All' && j.status !== statusFilter) return false;
      const hasQr = getScannableApplyUrlStatus(j.applicationUrl).scannable;
      if (qrFilter === 'ready' && !hasQr) return false;
      if (qrFilter === 'missing' && hasQr) return false;
      if (q && !`${j.id} ${j.title} ${j.companyName} ${j.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [jobs, search, statusFilter, qrFilter]);

  const qrReadyCount = useMemo(
    () => jobs.filter((j) => getScannableApplyUrlStatus(j.applicationUrl).scannable).length,
    [jobs],
  );

  const activeJob =
    filteredJobs.find((j) => j.id === selectedJobId) || filteredJobs[0] || null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Job Poster Generator"
        subtitle={`${qrReadyCount} of ${jobs.length} postings have a verified QR-scannable apply link.`}
      />

      {jobs.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="w-5 h-5" />}
          title="No jobs posted yet"
          description="Post a job first and CareerConnect will automatically generate its promotional poster."
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-3 cc-card p-3 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-charcoal-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                className="cc-input pl-8 py-1.5 text-xs"
                placeholder="Search jobs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <select
                className="cc-input py-1 px-2 text-[11px]"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as JobStatus | 'All')}
                aria-label="Filter posters by job status"
              >
                <option value="All">All Statuses</option>
                {JOB_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                className="cc-input py-1 px-2 text-[11px]"
                value={qrFilter}
                onChange={(e) => setQrFilter(e.target.value as 'all' | 'ready' | 'missing')}
                aria-label="Filter posters by QR status"
              >
                <option value="all">All QR States</option>
                <option value="ready">QR Ready</option>
                <option value="missing">Needs Link</option>
              </select>
            </div>

            <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1">
              {filteredJobs.length === 0 ? (
                <p className="text-[11px] text-charcoal-500 text-center py-6">
                  No jobs match your filters.
                </p>
              ) : (
                filteredJobs.map((job) => {
                  const selected = activeJob?.id === job.id;
                  const hasQr = getScannableApplyUrlStatus(job.applicationUrl).scannable;
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => setSelectedJobId(job.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                        selected
                          ? 'border-emeraldBrand bg-emeraldBrand-50/70 dark:bg-emeraldBrand/15'
                          : 'border-transparent hover:bg-warm-100 dark:hover:bg-[#202723]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold line-clamp-1">{job.title}</p>
                        <JobStatusBadge status={job.status} />
                      </div>
                      <p className="text-[11px] text-charcoal-500 mt-0.5 truncate">
                        {job.companyName}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="text-[10px] font-mono text-charcoal-400">{job.id}</span>
                        <span
                          className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                            hasQr ? 'text-emeraldBrand' : 'text-terracotta'
                          }`}
                        >
                          <QrCode className="w-2.5 h-2.5" />
                          {hasQr ? 'QR Ready' : 'No QR'}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="xl:col-span-9">
            {activeJob ? (
              <PosterPreviewPanel key={activeJob.id} job={activeJob} allowPersist />
            ) : (
              <EmptyState
                icon={<ImageIcon className="w-5 h-5" />}
                title="No poster selected"
                description="Adjust your status or QR filter to preview a job poster."
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
