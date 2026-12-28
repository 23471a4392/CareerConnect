import React, { useMemo } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Layers,
  Users,
  XCircle,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { computeAnalytics, getPortalStats } from '../../services/analyticsService';
import { formatDate } from '../../utils/format';
import { ApplicationStatusBadge } from '../../components/shared/StatusBadge';
import { PageHeader, StatCard } from '../../components/ui';

export const AdminOverview: React.FC = () => {
  const { applications, jobs, usersPublic } = useApp();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    void applications;
    void jobs;
    void usersPublic;
    return getPortalStats();
  }, [applications, jobs, usersPublic]);

  const analytics = useMemo(() => {
    void applications;
    void jobs;
    return computeAnalytics();
  }, [applications, jobs]);

  const recentApps = useMemo(() => applications.slice(0, 6), [applications]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard Overview"
        subtitle="Live recruitment metrics, posting status, and application activity across CareerConnect."
        actions={
          <>
            <Link to="/admin/posters" className="cc-btn-secondary py-1.5 text-xs">
              Poster Studio
            </Link>
            <Link to="/admin/post-job" className="cc-btn-primary py-1.5 text-xs">
              <FilePlus2 className="w-3.5 h-3.5" />
              Post a Job
            </Link>
          </>
        }
      />

      {/* 8 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Total Jobs Posted"
          value={stats.totalJobs}
          icon={<Layers className="w-4 h-4" />}
          hint="All postings in portal"
          onClick={() => navigate('/admin/jobs')}
        />
        <StatCard
          label="Active Jobs"
          value={stats.activeJobs}
          icon={<Briefcase className="w-4 h-4" />}
          tone="emerald"
          hint="Open for applications"
          onClick={() => navigate('/admin/jobs?status=Active')}
        />
        <StatCard
          label="Expired Jobs"
          value={stats.expiredJobs}
          icon={<AlertTriangle className="w-4 h-4" />}
          tone="terracotta"
          hint={`${stats.closedJobs} closed · ${stats.inactiveJobs} inactive`}
          onClick={() => navigate('/admin/jobs?status=Expired')}
        />
        <StatCard
          label="Registered Job Seekers"
          value={stats.totalSeekers}
          icon={<Users className="w-4 h-4" />}
          hint="Candidate accounts"
          onClick={() => navigate('/admin/seekers')}
        />
        <StatCard
          label="Total Applications"
          value={stats.totalApplications}
          icon={<FileText className="w-4 h-4" />}
          hint={`${stats.underReviewApplications} under review · ${stats.shortlistedApplications} shortlisted`}
          onClick={() => navigate('/admin/applications')}
        />
        <StatCard
          label="Pending Applications"
          value={stats.pendingApplications}
          icon={<Clock className="w-4 h-4" />}
          tone="terracotta"
          hint="Awaiting initial review"
          onClick={() => navigate('/admin/applications?status=Pending')}
        />
        <StatCard
          label="Accepted Applications"
          value={stats.acceptedApplications}
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="emerald"
          hint={`${analytics.conversionRate}% acceptance rate`}
          onClick={() => navigate('/admin/applications?status=Accepted')}
        />
        <StatCard
          label="Rejected Applications"
          value={stats.rejectedApplications}
          icon={<XCircle className="w-4 h-4" />}
          tone="danger"
          hint="Closed candidate decisions"
          onClick={() => navigate('/admin/applications?status=Rejected')}
        />
      </div>

      {/* 4 Recharts Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="cc-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold">Applications by Job Category</h2>
            <span className="text-[11px] text-charcoal-400">Live count</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.applicationsByCategory} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={126}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#1B6B4F" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cc-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold">Monthly Applications</h2>
            <span className="text-[11px] text-charcoal-400">Submission trend</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.monthlyApplications} margin={{ right: 16, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#1B6B4F"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#1B6B4F' }}
                />
                <Line
                  type="monotone"
                  dataKey="accepted"
                  name="Accepted"
                  stroke="#C76535"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#C76535' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cc-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold">Application Status Distribution</h2>
            <span className="text-[11px] text-charcoal-400">{stats.totalApplications} total</span>
          </div>
          <div className="h-64 w-full flex flex-col sm:flex-row items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {analytics.statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex sm:flex-col flex-wrap justify-center gap-2 shrink-0 px-2 pb-2 sm:pb-0">
              {analytics.statusDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-2 text-xs whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.fill }} />
                  <span className="text-charcoal-600 dark:text-[#C8CFCB]">{item.name}</span>
                  <strong className="tabular-nums">{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="cc-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold">Most Popular Jobs</h2>
            <Link to="/admin/analytics" className="text-[11px] font-bold text-emeraldBrand hover:underline">
              Full report
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.mostPopularJobs} margin={{ left: -12, right: 12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DFD4" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#C76535" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Applications Table */}
      <div className="cc-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4DFD4] dark:border-[#2C3530]">
          <h2 className="text-sm font-extrabold">Recent Applications</h2>
          <Link
            to="/admin/applications"
            className="text-xs font-bold text-emeraldBrand hover:underline inline-flex items-center gap-1"
          >
            View All Applications
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead>
              <tr>
                <th className="cc-table-th">Application ID</th>
                <th className="cc-table-th">Candidate</th>
                <th className="cc-table-th">Applied Job</th>
                <th className="cc-table-th">Category</th>
                <th className="cc-table-th">Applied</th>
                <th className="cc-table-th">Status</th>
                <th className="cc-table-th text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentApps.map((app) => (
                <tr key={app.id} className="hover:bg-warm-50 dark:hover:bg-[#1D2420]">
                  <td className="cc-table-td font-mono text-xs">{app.id}</td>
                  <td className="cc-table-td">
                    <p className="font-semibold text-xs sm:text-sm">{app.candidateName}</p>
                    <p className="text-[11px] text-charcoal-500">{app.candidateEmail}</p>
                  </td>
                  <td className="cc-table-td">
                    <p className="font-semibold text-xs sm:text-sm">{app.jobTitle}</p>
                    <p className="text-[11px] text-charcoal-500">{app.companyName}</p>
                  </td>
                  <td className="cc-table-td text-xs">{app.jobCategory}</td>
                  <td className="cc-table-td text-xs whitespace-nowrap">{formatDate(app.appliedAt)}</td>
                  <td className="cc-table-td">
                    <ApplicationStatusBadge status={app.status} />
                  </td>
                  <td className="cc-table-td text-right">
                    <Link
                      to={`/admin/applications?id=${app.id}`}
                      className="text-xs font-bold text-emeraldBrand hover:underline"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
