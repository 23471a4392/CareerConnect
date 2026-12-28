import React, { useMemo, useState } from 'react';
import { Briefcase, RotateCcw, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EXPERIENCE_LEVELS, JOB_CATEGORIES, JOB_TYPES, WORK_MODES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { filterJobs, toggleSaveJob } from '../../services/jobService';
import { ExperienceLevel, JobCategory, JobType, WorkMode } from '../../types';
import { JobCard } from '../../components/shared/JobCard';
import { EmptyState, PageHeader } from '../../components/ui';

export const ExploreJobsPage: React.FC<{ seekerMode?: boolean }> = ({ seekerMode = false }) => {
  const { jobs, currentUser, currentProfile, applications, toast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState<JobCategory | 'All'>(
    (searchParams.get('category') as JobCategory) || 'All',
  );
  const [jobType, setJobType] = useState<JobType | 'All'>('All');
  const [workMode, setWorkMode] = useState<WorkMode | 'All'>('All');
  const [experience, setExperience] = useState<ExperienceLevel | 'All'>('All');
  const [location, setLocation] = useState('');
  const [minSalaryLpa, setMinSalaryLpa] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'latest' | 'deadline' | 'salary_desc' | 'title'>('latest');

  const activeJobs = useMemo(() => jobs.filter((j) => j.status === 'Active'), [jobs]);

  const filtered = useMemo(
    () =>
      filterJobs(activeJobs, {
        search,
        category,
        jobType,
        workMode,
        experience,
        location,
        minSalaryLpa,
        sortBy,
      }),
    [activeJobs, search, category, jobType, workMode, experience, location, minSalaryLpa, sortBy],
  );

  const appliedJobIds = useMemo(() => {
    if (!currentUser) return new Set<string>();
    return new Set(
      applications.filter((a) => a.candidateId === currentUser.id).map((a) => a.jobId),
    );
  }, [applications, currentUser]);

  const handleReset = () => {
    setSearch('');
    setCategory('All');
    setJobType('All');
    setWorkMode('All');
    setExperience('All');
    setLocation('');
    setMinSalaryLpa(0);
    setSortBy('latest');
    setSearchParams({});
  };

  return (
    <div className={seekerMode ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 py-8'}>
      <PageHeader
        title={seekerMode ? 'Browse Jobs' : 'Explore Open Positions'}
        subtitle={`Showing ${filtered.length} of ${activeJobs.length} active job opening${activeJobs.length === 1 ? '' : 's'}`}
        actions={
          <button type="button" onClick={handleReset} className="cc-btn-secondary py-1.5 text-xs">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        }
      />

      {/* Search & Multi-facet Filter Panel */}
      <div className="cc-card p-4 mb-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, company, skill (e.g. React, SQL, Analyst)..."
              className="cc-input pl-9"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Filter location (e.g. Bengaluru, Remote)"
              className="cc-input"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={minSalaryLpa}
              onChange={(e) => setMinSalaryLpa(Number(e.target.value))}
              className="cc-input"
              aria-label="Minimum salary"
            >
              <option value={0}>Any Salary</option>
              <option value={3}>₹3+ LPA / eq.</option>
              <option value={6}>₹6+ LPA / eq.</option>
              <option value={10}>₹10+ LPA / eq.</option>
              <option value={15}>₹15+ LPA / eq.</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="cc-input"
              aria-label="Sort jobs"
            >
              <option value="latest">Latest Jobs</option>
              <option value="deadline">Closing Soonest</option>
              <option value="salary_desc">Highest Salary</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as JobCategory | 'All')}
            className="cc-input"
            aria-label="Job category"
          >
            <option value="All">All Categories</option>
            {JOB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value as JobType | 'All')}
            className="cc-input"
            aria-label="Job type"
          >
            <option value="All">All Job Types</option>
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value as WorkMode | 'All')}
            className="cc-input"
            aria-label="Work mode"
          >
            <option value="All">All Work Modes</option>
            {WORK_MODES.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>

          <select
            value={experience}
            onChange={(e) => setExperience(e.target.value as ExperienceLevel | 'All')}
            className="cc-input"
            aria-label="Experience level"
          >
            <option value="All">All Experience Levels</option>
            {EXPERIENCE_LEVELS.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No jobs match your filters"
          description="Try broadening your search keywords, clearing the location filter, or switching to All Categories."
          action={
            <button type="button" onClick={handleReset} className="cc-btn-primary">
              Clear All Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              detailPath={seekerMode ? `/seeker/jobs/${job.id}` : `/jobs/${job.id}`}
              applied={appliedJobIds.has(job.id)}
              saved={Boolean(currentProfile?.savedJobIds.includes(job.id))}
              onToggleSave={
                currentUser?.role === 'job_seeker'
                  ? () => {
                      const saved = toggleSaveJob(currentUser.id, job.id);
                      toast('success', saved ? 'Saved to bookmarks' : 'Removed from saved jobs');
                    }
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
