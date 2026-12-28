import React, { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, Download, FileText, Printer, RotateCcw, XCircle } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { JOB_CATEGORIES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { buildApplicationsCsv, computeAnalytics } from '../../services/analyticsService';
import { JobCategory } from '../../types';
import { downloadTextFile, shiftDateDays, todayDateString } from '../../utils/format';
import { PageHeader, StatCard } from '../../components/ui';

export const AdminAnalytics: React.FC = () => {
  const { jobs, applications, usersPublic, toast } = useApp();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState<JobCategory | 'All'>('All');

  const report = useMemo(() => {
    void jobs;
    void applications;
    void usersPublic;
    return computeAnalytics({
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      category,
    });
  }, [jobs, applications, usersPublic, startDate, endDate, category]);

  const handleExportCsv = () => {
    const csv = buildApplicationsCsv(report.filteredApplications);
    downloadTextFile(csv, `careerconnect-analytics-${todayDateString()}.csv`, 'text/csv;charset=utf-8;');
    toast('success', 'CSV report exported', `${report.filteredApplications.length} application rows exported.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analytics & Reports"
        subtitle="Filter recruitment trends by date range and job category, and export reports as CSV."
        actions={
          <div className="flex items-center gap-2 print-hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="cc-btn-secondary py-1.5 text-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
            <button type="button" onClick={handleExportCsv} className="cc-btn-primary py-1.5 text-xs">
              <Download className="w-3.5 h-3.5" />
              Export Filtered CSV
            </button>
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="cc-card p-3.5 space-y-3 print-hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500 mr-1">
            Quick range:
          </span>
          {[
            { label: 'Last 7 days', start: shiftDateDays(-7), end: todayDateString() },
            { label: 'Last 30 days', start: shiftDateDays(-30), end: todayDateString() },
            { label: 'Last 90 days', start: shiftDateDays(-90), end: todayDateString() },
            { label: 'Year to date', start: `${todayDateString().slice(0, 4)}-01-01`, end: todayDateString() },
            { label: 'All time', start: '', end: '' },
          ].map((preset) => {
            const active = startDate === preset.start && endDate === preset.end;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setStartDate(preset.start);
                  setEndDate(preset.end);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors ${
                  active
                    ? 'bg-emeraldBrand text-white border-emeraldBrand'
                    : 'bg-warm-50 dark:bg-[#141916] border-[#E4DFD4] dark:border-[#2C3530] text-charcoal-600 dark:text-[#B5BFB9] hover:bg-warm-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-3">
          <label htmlFor="an-start" className="cc-label">Start Date</label>
          <input
            id="an-start"
            type="date"
            className="cc-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="lg:col-span-3">
          <label htmlFor="an-end" className="cc-label">End Date</label>
          <input
            id="an-end"
            type="date"
            className="cc-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="lg:col-span-4">
          <label htmlFor="an-cat" className="cc-label">Job Category</label>
          <select
            id="an-cat"
            className="cc-input"
            value={category}
            onChange={(e) => setCategory(e.target.value as JobCategory | 'All')}
          >
            <option value="All">All Categories</option>
            {JOB_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-2">
          <button
            type="button"
            className="cc-btn-secondary w-full"
            onClick={() => {
              setStartDate('');
              setEndDate('');
              setCategory('All');
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Total Jobs Posted"
          value={report.totalJobsPosted}
          icon={<Briefcase className="w-4 h-4" />}
        />
        <StatCard
          label="Applications Received"
          value={report.totalApplicationsReceived}
          icon={<FileText className="w-4 h-4" />}
          tone="terracotta"
        />
        <StatCard
          label="Accepted"
          value={report.acceptedCount}
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="emerald"
          hint={`${report.conversionRate}% conversion`}
        />
        <StatCard
          label="Rejected"
          value={report.rejectedCount}
          icon={<XCircle className="w-4 h-4" />}
          tone="danger"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="cc-card p-4">
          <h2 className="text-sm font-extrabold mb-3">Applications by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.applicationsByCategory} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={128} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#1B6B4F" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cc-card p-4">
          <h2 className="text-sm font-extrabold mb-3">Applications by Job Type</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.applicationsByJobType} margin={{ left: -12, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#2E5E4E" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cc-card p-4">
          <h2 className="text-sm font-extrabold mb-3">Accepted vs Rejected Applications</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.acceptedVsRejected} margin={{ left: -12, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="accepted" name="Accepted" fill="#1B6B4F" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rejected" name="Rejected" fill="#9E3A34" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cc-card p-4">
          <h2 className="text-sm font-extrabold mb-3">Most Applied Jobs</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.mostPopularJobs} margin={{ left: -12, right: 12, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-14} textAnchor="end" interval={0} height={46} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#C76535" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cc-card p-4">
          <h2 className="text-sm font-extrabold mb-3">Monthly Application Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.monthlyApplications} margin={{ left: -12, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#1B6B4F"
                  fill="#1B6B4F"
                  fillOpacity={0.18}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cc-card p-4">
          <h2 className="text-sm font-extrabold mb-3">Job Seeker Registration Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.seekerRegistrations} margin={{ left: -12, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="registrations"
                  name="New Job Seekers"
                  stroke="#C76535"
                  fill="#C76535"
                  fillOpacity={0.18}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recruitment Funnel Breakdown */}
      <div className="cc-card p-5 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold">Recruitment Funnel &amp; Conversion Rates</h2>
          <p className="text-xs text-charcoal-500 mt-0.5">
            Cumulative share of filtered applications reaching each hiring stage.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {report.recruitmentFunnel.map((stage) => (
            <div
              key={stage.stage}
              className="rounded-lg bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] p-3"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
                {stage.stage}
              </p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">{stage.count}</p>
              <div className="w-full h-1.5 rounded-full bg-warm-300/70 dark:bg-[#2A332E] mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emeraldBrand"
                  style={{ width: `${stage.conversionPct}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-emeraldBrand mt-1">
                {stage.conversionPct}% of applied
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
