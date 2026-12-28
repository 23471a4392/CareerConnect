import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Gift,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { getInterviewsForCandidate } from '../../services/interviewService';
import { toggleSaveJob } from '../../services/jobService';
import { getOffersForCandidate } from '../../services/offerService';
import { formatDate, formatDateTime, formatRelativeTime } from '../../utils/format';
import { calculateProfileCompletion, getRecommendedJobs } from '../../utils/match';
import { JobCard } from '../../components/shared/JobCard';
import { ApplicationStatusBadge } from '../../components/shared/StatusBadge';
import { PageHeader, StatCard } from '../../components/ui';

export const SeekerOverview: React.FC = () => {
  const { currentUser, currentProfile, jobs, applications, notifications, db, toast } = useApp();
  const navigate = useNavigate();

  const completion = useMemo(
    () => calculateProfileCompletion(currentProfile),
    [currentProfile],
  );

  const myApps = useMemo(
    () => (currentUser ? applications.filter((a) => a.candidateId === currentUser.id) : []),
    [applications, currentUser],
  );

  const activeJobs = useMemo(() => jobs.filter((j) => j.status === 'Active'), [jobs]);
  const appliedIds = useMemo(() => new Set(myApps.map((a) => a.jobId)), [myApps]);

  const recommended = useMemo(
    () => (currentProfile ? getRecommendedJobs(jobs, currentProfile).slice(0, 3) : []),
    [jobs, currentProfile],
  );

  const recentJobs = useMemo(() => activeJobs.slice(0, 3), [activeJobs]);

  const upcomingInterviews = useMemo(() => {
    void db.interviews;
    if (!currentUser) return [];
    return getInterviewsForCandidate(currentUser.id)
      .filter((i) => i.status === 'Scheduled')
      .slice(0, 3);
  }, [db.interviews, currentUser]);

  const pendingOffers = useMemo(() => {
    void db.offers;
    if (!currentUser) return [];
    return getOffersForCandidate(currentUser.id)
      .filter((o) => o.status === 'Sent')
      .slice(0, 3);
  }, [db.offers, currentUser]);

  const pendingCount = myApps.filter((a) => a.status === 'Pending' || a.status === 'Under Review' || a.status === 'Shortlisted').length;
  const acceptedCount = myApps.filter((a) => a.status === 'Accepted').length;
  const rejectedCount = myApps.filter((a) => a.status === 'Rejected').length;

  if (!currentUser) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Career Dashboard"
        subtitle="Track your profile readiness, matched roles, and real-time application progress."
        actions={
          <>
            <Link to="/seeker/profile" className="cc-btn-secondary py-1.5 text-xs">
              Edit Profile
            </Link>
            <Link to="/seeker/jobs" className="cc-btn-primary py-1.5 text-xs">
              Browse Jobs
            </Link>
          </>
        }
      />

      {/* Profile Completion Bar */}
      <div className="cc-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-charcoal dark:text-[#F4F2EC]">
              <UserCheck className="w-4 h-4 text-emeraldBrand" />
              Profile Completion
            </span>
            <span className="text-sm font-extrabold text-emeraldBrand tabular-nums">
              {completion.percent}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-warm-200 dark:bg-[#232B27] overflow-hidden">
            <div
              className="h-full rounded-full bg-emeraldBrand transition-all duration-300"
              style={{ width: `${completion.percent}%` }}
            />
          </div>
          {completion.missingFields.length > 0 ? (
            <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D] mt-1.5">
              Next up: {completion.missingFields.slice(0, 3).join(' · ')}
            </p>
          ) : (
            <p className="text-[11px] text-emeraldBrand font-medium mt-1.5">
              Your profile is 100% complete — ready for recruiters!
            </p>
          )}
        </div>
        {completion.percent < 100 && (
          <Link to="/seeker/profile" className="cc-btn-dark py-2 text-xs shrink-0">
            Complete Profile
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* 6 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <StatCard
          label="Profile Score"
          value={`${completion.percent}%`}
          icon={<UserCheck className="w-4 h-4" />}
          tone="emerald"
          onClick={() => navigate('/seeker/profile')}
        />
        <StatCard
          label="Available Jobs"
          value={activeJobs.length}
          icon={<Briefcase className="w-4 h-4" />}
          onClick={() => navigate('/seeker/jobs')}
        />
        <StatCard
          label="Applied Jobs"
          value={myApps.length}
          icon={<FileCheck2 className="w-4 h-4" />}
          onClick={() => navigate('/seeker/applications')}
        />
        <StatCard
          label="In Progress"
          value={pendingCount}
          icon={<Clock className="w-4 h-4" />}
          tone="terracotta"
          onClick={() => navigate('/seeker/applications')}
        />
        <StatCard
          label="Accepted"
          value={acceptedCount}
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="emerald"
          onClick={() => navigate('/seeker/applications')}
        />
        <StatCard
          label="Rejected"
          value={rejectedCount}
          icon={<XCircle className="w-4 h-4" />}
          tone="danger"
          onClick={() => navigate('/seeker/applications')}
        />
      </div>

      {/* Upcoming Interviews & Pending Offers */}
      {(upcomingInterviews.length > 0 || pendingOffers.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="cc-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emeraldBrand" />
                Upcoming Interviews ({upcomingInterviews.length})
              </h2>
              <Link to="/seeker/interviews" className="text-xs font-bold text-emeraldBrand hover:underline">
                View schedule
              </Link>
            </div>
            {upcomingInterviews.length === 0 ? (
              <p className="text-xs text-charcoal-500">No scheduled interviews right now.</p>
            ) : (
              <div className="divide-y divide-[#EFEBE2] dark:divide-[#242D28]">
                {upcomingInterviews.map((item) => (
                  <div key={item.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{item.round} · {item.jobTitle}</p>
                      <p className="text-[11px] text-charcoal-500 truncate">
                        {item.companyName} · {item.mode} · {formatDateTime(item.scheduledAt)}
                      </p>
                    </div>
                    <Link to="/seeker/interviews" className="text-xs font-bold text-emeraldBrand hover:underline shrink-0">
                      Details
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="cc-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-terracotta" />
                Pending Job Offers ({pendingOffers.length})
              </h2>
              <Link to="/seeker/interviews" className="text-xs font-bold text-emeraldBrand hover:underline">
                Review offers
              </Link>
            </div>
            {pendingOffers.length === 0 ? (
              <p className="text-xs text-charcoal-500">No offers awaiting your response.</p>
            ) : (
              <div className="divide-y divide-[#EFEBE2] dark:divide-[#242D28]">
                {pendingOffers.map((offer) => (
                  <div key={offer.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{offer.jobTitle} · {offer.compensation}</p>
                      <p className="text-[11px] text-charcoal-500 truncate">
                        {offer.companyName} · Respond by {formatDate(offer.expiryDate)}
                      </p>
                    </div>
                    <Link to="/seeker/interviews" className="cc-btn-primary py-1 px-2.5 text-[11px] shrink-0">
                      Respond
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recommended Jobs */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emeraldBrand" />
            Recommended For You
          </h2>
          <Link to="/seeker/recommended" className="text-xs font-bold text-emeraldBrand hover:underline">
            View all matches
          </Link>
        </div>
        {recommended.length === 0 ? (
          <div className="cc-card p-5 text-xs text-charcoal-500">
            Add preferred categories and skills in your profile to unlock personalized recommendations.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommended.map((m) => (
              <JobCard
                key={m.job.id}
                job={m.job}
                detailPath={`/seeker/jobs/${m.job.id}`}
                matchScore={m.score}
                matchReasons={m.reasons}
                applied={appliedIds.has(m.job.id)}
                saved={Boolean(currentProfile?.savedJobIds.includes(m.job.id))}
                onToggleSave={() => {
                  const saved = toggleSaveJob(currentUser.id, m.job.id);
                  toast('success', saved ? 'Job saved' : 'Removed from saved');
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recent Application Updates & Latest Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="cc-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold">Recent Application Updates</h2>
            <Link to="/seeker/applications" className="text-xs font-bold text-emeraldBrand hover:underline">
              See all
            </Link>
          </div>
          {myApps.length === 0 ? (
            <p className="text-xs text-charcoal-500 py-6 text-center">
              You haven&apos;t applied to any roles yet. Explore active jobs to get started.
            </p>
          ) : (
            <div className="divide-y divide-[#EFEBE2] dark:divide-[#242D28]">
              {myApps.slice(0, 4).map((app) => (
                <Link
                  key={app.id}
                  to={`/seeker/applications?id=${app.id}`}
                  className="flex items-center justify-between gap-3 py-2.5 hover:bg-warm-50 dark:hover:bg-[#1E2521] px-1 rounded"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{app.jobTitle}</p>
                    <p className="text-[11px] text-charcoal-500 truncate">
                      {app.companyName} · Applied {formatDate(app.appliedAt)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={app.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="cc-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-terracotta" />
              Latest Notifications
            </h2>
            <Link to="/seeker/notifications" className="text-xs font-bold text-emeraldBrand hover:underline">
              Open center
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-charcoal-500 py-6 text-center">No notifications yet.</p>
          ) : (
            <div className="divide-y divide-[#EFEBE2] dark:divide-[#242D28]">
              {notifications.slice(0, 4).map((n) => (
                <Link
                  key={n.id}
                  to={n.actionUrl || '/seeker/notifications'}
                  className="block py-2.5 px-1 hover:bg-warm-50 dark:hover:bg-[#1E2521] rounded"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold flex items-center gap-1.5 truncate">
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-terracotta shrink-0" />}
                      {n.title}
                    </p>
                    <span className="text-[10px] text-charcoal-400 shrink-0">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11px] text-charcoal-600 dark:text-[#B5BFB9] mt-0.5 line-clamp-2">
                    {n.message}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Posted Jobs */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Recently Posted Jobs</h2>
          <Link to="/seeker/jobs" className="text-xs font-bold text-emeraldBrand hover:underline">
            Browse all ({activeJobs.length})
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recentJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              detailPath={`/seeker/jobs/${job.id}`}
              applied={appliedIds.has(job.id)}
              saved={Boolean(currentProfile?.savedJobIds.includes(job.id))}
              onToggleSave={() => {
                const saved = toggleSaveJob(currentUser.id, job.id);
                toast('success', saved ? 'Job saved' : 'Removed from saved');
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
