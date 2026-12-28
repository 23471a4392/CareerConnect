import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { JOB_CATEGORIES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { downloadTextFile, escapeCsvCell, todayDateString } from '../../utils/format';
import { PageHeader } from '../../components/ui';

export const AdminTaxonomy: React.FC = () => {
  const { jobs, applications, db, toast } = useApp();
  const [skillSearch, setSkillSearch] = useState('');
  const [shortagesOnly, setShortagesOnly] = useState(false);

  const categoryRows = useMemo(
    () =>
      JOB_CATEGORIES.map((category) => {
        const catJobs = jobs.filter((j) => j.category === category);
        const activeJobs = catJobs.filter((j) => j.status === 'Active').length;
        const openings = catJobs
          .filter((j) => j.status === 'Active')
          .reduce((sum, j) => sum + j.openings, 0);
        const apps = applications.filter((a) => a.jobCategory === category).length;
        const seekersInterested = db.profiles.filter((p) =>
          p.preferredCategories.includes(category),
        ).length;
        return {
          category,
          totalJobs: catJobs.length,
          activeJobs,
          openings,
          apps,
          seekersInterested,
        };
      }),
    [jobs, applications, db.profiles],
  );

  const skillRows = useMemo(() => {
    const demandMap = new Map<string, { label: string; jobDemand: number; candidateSupply: number }>();
    const bump = (skill: string, field: 'jobDemand' | 'candidateSupply') => {
      const key = skill.trim().toLowerCase();
      if (!key) return;
      if (!demandMap.has(key)) {
        demandMap.set(key, { label: skill.trim(), jobDemand: 0, candidateSupply: 0 });
      }
      demandMap.get(key)![field]++;
    };

    for (const job of jobs) {
      if (job.status === 'Active') {
        for (const s of job.requiredSkills) bump(s, 'jobDemand');
      }
    }
    for (const prof of db.profiles) {
      for (const s of prof.skills) bump(s, 'candidateSupply');
    }

    const q = skillSearch.trim().toLowerCase();
    return Array.from(demandMap.values())
      .filter((row) => {
        if (shortagesOnly && row.jobDemand - row.candidateSupply <= 0) return false;
        return !q ? true : row.label.toLowerCase().includes(q);
      })
      .sort((a, b) => b.jobDemand - a.jobDemand || b.candidateSupply - a.candidateSupply);
  }, [jobs, db.profiles, skillSearch, shortagesOnly]);

  const handleExportCategoriesCsv = () => {
    const lines = [
      'Category,Total Jobs,Active Jobs,Openings,Applications,Interested Seekers',
      ...categoryRows.map((r) =>
        [r.category, r.totalJobs, r.activeJobs, r.openings, r.apps, r.seekersInterested]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];
    downloadTextFile(
      lines.join('\n'),
      `careerconnect-categories-summary-${todayDateString()}.csv`,
      'text/csv;charset=utf-8;',
    );
    toast('success', 'Categories CSV exported');
  };

  const handleExportSkillsCsv = () => {
    const lines = [
      'Skill,Active Job Demand,Candidate Supply,Gap (Demand - Supply)',
      ...skillRows.map((r) =>
        [r.label, r.jobDemand, r.candidateSupply, r.jobDemand - r.candidateSupply]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];
    downloadTextFile(
      lines.join('\n'),
      `careerconnect-skills-matrix-${todayDateString()}.csv`,
      'text/csv;charset=utf-8;',
    );
    toast('success', 'Skills matrix CSV exported');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories & Skills Insights"
        subtitle="Compare job demand against candidate supply across all 11 categories and required skills."
        actions={
          <>
            <button type="button" onClick={handleExportCategoriesCsv} className="cc-btn-secondary py-1.5 text-xs">
              <Download className="w-3.5 h-3.5" />
              Export Categories CSV
            </button>
            <button type="button" onClick={handleExportSkillsCsv} className="cc-btn-secondary py-1.5 text-xs">
              <Download className="w-3.5 h-3.5" />
              Export Skills CSV
            </button>
          </>
        }
      />

      <div className="cc-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E4DFD4] dark:border-[#2C3530]">
          <h2 className="text-sm font-extrabold">Job Categories Summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead>
              <tr>
                <th className="cc-table-th">Category</th>
                <th className="cc-table-th text-right">Total Jobs</th>
                <th className="cc-table-th text-right">Active</th>
                <th className="cc-table-th text-right">Openings</th>
                <th className="cc-table-th text-right">Applications</th>
                <th className="cc-table-th text-right">Interested Seekers</th>
              </tr>
            </thead>
            <tbody>
              {categoryRows.map((row) => (
                <tr key={row.category} className="hover:bg-warm-50 dark:hover:bg-[#1D2420]">
                  <td className="cc-table-td font-bold text-xs sm:text-sm">
                    <Link
                      to={`/jobs?category=${encodeURIComponent(row.category)}`}
                      className="text-emeraldBrand hover:underline"
                    >
                      {row.category}
                    </Link>
                  </td>
                  <td className="cc-table-td text-right tabular-nums text-xs">{row.totalJobs}</td>
                  <td className="cc-table-td text-right tabular-nums text-xs font-bold text-emeraldBrand">
                    {row.activeJobs}
                  </td>
                  <td className="cc-table-td text-right tabular-nums text-xs">{row.openings}</td>
                  <td className="cc-table-td text-right tabular-nums text-xs">{row.apps}</td>
                  <td className="cc-table-td text-right tabular-nums text-xs">{row.seekersInterested}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cc-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E4DFD4] dark:border-[#2C3530] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold">Skills Demand vs Supply ({skillRows.length})</h2>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-600 dark:text-[#B5BFB9] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={shortagesOnly}
                onChange={(e) => setShortagesOnly(e.target.checked)}
              />
              Shortages only
            </label>
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                className="cc-input pl-8 py-1.5 text-xs"
                placeholder="Filter skill..."
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full min-w-[540px]">
            <thead>
              <tr>
                <th className="cc-table-th">Skill</th>
                <th className="cc-table-th text-right">Active Job Demand</th>
                <th className="cc-table-th text-right">Candidate Supply</th>
                <th className="cc-table-th text-right">Gap Status</th>
              </tr>
            </thead>
            <tbody>
              {skillRows.map((row) => {
                const gap = row.jobDemand - row.candidateSupply;
                return (
                  <tr key={row.label} className="hover:bg-warm-50 dark:hover:bg-[#1D2420]">
                    <td className="cc-table-td font-bold text-xs">{row.label}</td>
                    <td className="cc-table-td text-right tabular-nums text-xs">{row.jobDemand}</td>
                    <td className="cc-table-td text-right tabular-nums text-xs">{row.candidateSupply}</td>
                    <td className="cc-table-td text-right text-xs">
                      {gap > 0 ? (
                        <span className="px-2 py-0.5 rounded bg-terracotta-50 dark:bg-terracotta/20 text-terracotta font-bold">
                          Shortage (+{gap})
                        </span>
                      ) : gap < 0 ? (
                        <span className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand font-bold">
                          Well covered
                        </span>
                      ) : (
                        <span className="text-charcoal-400 font-semibold">Balanced</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
