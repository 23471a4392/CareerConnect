import React, { useMemo, useState } from 'react';
import { ArrowRight, Briefcase, Building2, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { JOB_CATEGORIES, WORK_MODES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { JobCategory, WorkMode } from '../../types';
import { getInitials } from '../../utils/format';
import { EmptyState, PageHeader } from '../../components/ui';

interface CompanySummary {
  name: string;
  activeJobs: number;
  totalJobs: number;
  totalOpenings: number;
  categories: string[];
  locations: string[];
  workModes: string[];
  bestSalaryVal: number;
  topSalary: string;
}

export const CompaniesPage: React.FC = () => {
  const { jobs } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<JobCategory | 'All'>('All');
  const [workMode, setWorkMode] = useState<WorkMode | 'All'>('All');
  const [sortBy, setSortBy] = useState<'active' | 'openings' | 'salary' | 'name'>('active');
  const [activeOnly, setActiveOnly] = useState(false);

  const companies = useMemo<CompanySummary[]>(() => {
    const map = new Map<
      string,
      {
        name: string;
        activeJobs: number;
        totalJobs: number;
        totalOpenings: number;
        categories: Set<string>;
        locations: Set<string>;
        workModes: Set<string>;
        bestSalaryVal: number;
        topSalary: string;
      }
    >();

    for (const job of jobs) {
      const key = job.companyName.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: job.companyName,
          activeJobs: 0,
          totalJobs: 0,
          totalOpenings: 0,
          categories: new Set(),
          locations: new Set(),
          workModes: new Set(),
          bestSalaryVal: -1,
          topSalary: job.salary,
        });
      }
      const entry = map.get(key)!;
      entry.totalJobs++;
      if (job.status === 'Active') {
        entry.activeJobs++;
        entry.totalOpenings += job.openings;
      }
      entry.categories.add(job.category);
      entry.locations.add(job.location);
      entry.workModes.add(job.workMode);
      if (job.salaryMinAnnualInr > entry.bestSalaryVal) {
        entry.bestSalaryVal = job.salaryMinAnnualInr;
        entry.topSalary = job.salary;
      }
    }

    return Array.from(map.values())
      .map((c) => ({
        name: c.name,
        activeJobs: c.activeJobs,
        totalJobs: c.totalJobs,
        totalOpenings: c.totalOpenings,
        categories: Array.from(c.categories),
        locations: Array.from(c.locations),
        workModes: Array.from(c.workModes),
        bestSalaryVal: c.bestSalaryVal,
        topSalary: c.topSalary,
      }))
      .sort((a, b) => b.activeJobs - a.activeJobs || a.name.localeCompare(b.name));
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = companies.filter((c) => {
      if (activeOnly && c.activeJobs === 0) return false;
      if (category !== 'All' && !c.categories.includes(category)) return false;
      if (workMode !== 'All' && !c.workModes.includes(workMode)) return false;
      if (q) {
        const hay = `${c.name} ${c.categories.join(' ')} ${c.locations.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'openings':
        return list.sort((a, b) => b.totalOpenings - a.totalOpenings || a.name.localeCompare(b.name));
      case 'salary':
        return list.sort((a, b) => b.bestSalaryVal - a.bestSalaryVal || a.name.localeCompare(b.name));
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'active':
      default:
        return list.sort((a, b) => b.activeJobs - a.activeJobs || a.name.localeCompare(b.name));
    }
  }, [companies, search, category, workMode, sortBy, activeOnly]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <PageHeader
        title="Company Directory"
        subtitle={`Explore ${filtered.length} hiring employer${filtered.length === 1 ? '' : 's'} aggregated dynamically from CareerConnect job postings.`}
      />

      <div className="cc-card p-3.5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="cc-input pl-9"
              placeholder="Search company, location, or domain..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="cc-input lg:col-span-3"
            value={category}
            onChange={(e) => setCategory(e.target.value as JobCategory | 'All')}
            aria-label="Filter companies by category"
          >
            <option value="All">All Domains</option>
            {JOB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className="cc-input lg:col-span-2"
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value as WorkMode | 'All')}
            aria-label="Filter companies by work mode"
          >
            <option value="All">Any Mode</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            className="cc-input lg:col-span-2"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'active' | 'openings' | 'salary' | 'name')}
            aria-label="Sort companies"
          >
            <option value="active">Sort: Most Active</option>
            <option value="openings">Sort: Openings</option>
            <option value="salary">Sort: Top Salary</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-charcoal-600 dark:text-[#B5BFB9] cursor-pointer">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
          />
          Show companies with active openings only
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-5 h-5" />}
          title="No companies match your filter"
          description="Try clearing the search query or switching to All Domains."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((company) => (
            <article key={company.name} className="cc-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-charcoal text-warm font-extrabold text-sm flex items-center justify-center shrink-0">
                      {getInitials(company.name)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-extrabold truncate">{company.name}</h2>
                      <p className="text-[11px] text-charcoal-500 flex items-center gap-1 truncate mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {company.locations[0]}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                      company.activeJobs > 0
                        ? 'bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3]'
                        : 'bg-warm-200 dark:bg-[#232B27] text-charcoal-500'
                    }`}
                  >
                    {company.activeJobs} active
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {company.categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-2 py-0.5 rounded bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] text-[11px] font-semibold"
                    >
                      {cat}
                    </span>
                  ))}
                </div>

                <div className="text-xs text-charcoal-600 dark:text-[#B5BFB9] flex flex-wrap gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-emeraldBrand" />
                    {company.totalOpenings} opening{company.totalOpenings === 1 ? '' : 's'}
                  </span>
                  <span>Up to <strong>{company.topSalary}</strong></span>
                  <span>{company.workModes.join(' / ')}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFEBE2] dark:border-[#242D28] flex justify-end">
                <Link
                  to={`/jobs?q=${encodeURIComponent(company.name)}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emeraldBrand hover:underline"
                >
                  View Roles
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
