import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PosterPreviewPanel } from '../../components/shared/PosterCanvasModal';
import { JobStatusBadge } from '../../components/shared/StatusBadge';
import { EmptyState, PageHeader } from '../../components/ui';

export const AdminPosterGenerator: React.FC = () => {
  const { jobs } = useApp();
  const [search, setSearch] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id || '');

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) =>
      !q
        ? true
        : `${j.id} ${j.title} ${j.companyName} ${j.category}`.toLowerCase().includes(q),
    );
  }, [jobs, search]);

  const activeJob = jobs.find((j) => j.id === selectedJobId) || filteredJobs[0] || null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Job Poster Generator"
        subtitle="Dynamically generate high-resolution PNG recruitment posters. A QR code is included only when the job has a valid, openable apply link."
      />

      {jobs.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="w-5 h-5" />}
          title="No jobs posted yet"
          description="Post a job first and CareerConnect will automatically generate its promotional poster."
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-3 cc-card p-3 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-charcoal-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                className="cc-input pl-8 py-1.5 text-xs"
                placeholder="Search jobs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
              {filteredJobs.map((job) => {
                const selected = activeJob?.id === job.id;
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
                    <p className="text-[10px] font-mono text-charcoal-400 mt-0.5">{job.id}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-9">
            {activeJob && <PosterPreviewPanel key={activeJob.id} job={activeJob} allowPersist />}
          </div>
        </div>
      )}
    </div>
  );
};
