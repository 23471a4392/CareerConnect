import React, { useMemo, useState } from 'react';
import { Briefcase, Clock, RotateCcw, Search, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EXPERIENCE_LEVELS, JOB_CATEGORIES, JOB_TYPES, WORK_MODES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { filterJobs, toggleSaveJob } from '../../services/jobService';
import { ExperienceLevel, JobCategory, JobType, WorkMode } from '../../types';
import {
  addSearchHistory,
  clearSearchHistory,
  getSearchHistory,
} from '../../utils/searchHistory';
import { JobCard } from '../../components/shared/JobCard';
import { Pagination } from '../../components/shared/Pagination';
import { EmptyState, PageHeader } from '../../components/ui';

const PAGE_SIZE = 6;
const POPULAR_KEYWORDS = ['React', 'Python', 'SQL', 'Remote', 'Internship'];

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
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<string[]>(() => getSearchHistory());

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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedJobs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const activeChips: { label: string; clear: () => void }[] = [
    ...(search.trim() ? [{ label: `Search: "${search.trim()}"`, clear: () => setSearch('') }] : []),
    ...(category !== 'All' ? [{ label: category, clear: () => setCategory('All') }] : []),
    ...(jobType !== 'All' ? [{ label: jobType, clear: () => setJobType('All') }] : []),
    ...(workMode !== 'All' ? [{ label: workMode, clear: () => setWorkMode('All') }] : []),
    ...(experience !== 'All' ? [{ label: experience, clear: () => setExperience('All') }] : []),
    ...(location.trim() ? [{ label: `Location: ${location.trim()}`, clear: () => setLocation('') }] : []),
    ...(minSalaryLpa > 0 ? [{ label: `₹${minSalaryLpa}+ LPA`, clear: () => setMinSalaryLpa(0) }] : []),
  ];

  const appliedJobIds = useMemo(() => {
    if (!currentUser) return new Set<string>();
    return new Set(
      applications.filter((a) => a.candidateId === currentUser.id).map((a) => a.jobId),
    );
  }, [applications, currentUser]);

  const commitSearch = (value: string) => {
    setSearch(value);
    if (value.trim().length >= 2) {
      setHistory(addSearchHistory(value));
    }
  };

  const handleReset = () => {
    setSearch('');
    setCategory('All');
    setJobType('All');
    setWorkMode('All');
    setExperience('All');
    setLocation('');
    setMinSalaryLpa(0);
    setSortBy('latest');
    setPage(1);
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
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitSearch(search);
              }}
              onBlur={() => {
                if (search.trim().length >= 2) setHistory(addSearchHistory(search));
              }}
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

        {/* Suggestions & Recent Search History */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
          <span className="font-bold uppercase tracking-wider text-charcoal-400">Popular:</span>
          {POPULAR_KEYWORDS.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => commitSearch(kw)}
              className="px-2 py-0.5 rounded bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] hover:border-emeraldBrand font-semibold"
            >
              {kw}
            </button>
          ))}
          {history.length > 0 && (
            <>
              <span className="ml-2 inline-flex items-center gap-1 font-bold uppercase tracking-wider text-charcoal-400">
                <Clock className="w-3 h-3" />
                Recent:
              </span>
              {history.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => commitSearch(kw)}
                  className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/15 text-emeraldBrand-700 dark:text-[#7FD5B3] font-semibold"
                >
                  {kw}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  clearSearchHistory();
                  setHistory([]);
                }}
                className="inline-flex items-center gap-0.5 text-charcoal-400 hover:text-[#A5352E] ml-1"
                aria-label="Clear search history"
              >
                <X className="w-3 h-3" />
                Clear
              </button>
            </>
          )}
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#EFEBE2] dark:border-[#242D28] text-[11px]">
            <span className="font-bold uppercase tracking-wider text-charcoal-400 mr-1">
              Active filters:
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emeraldBrand text-white font-semibold hover:bg-emeraldBrand-600 transition-colors"
                aria-label={`Remove filter ${chip.label}`}
              >
                {chip.label}
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}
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
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pagedJobs.map((job) => (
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
          <Pagination
            page={safePage}
            pageSize={PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
};
