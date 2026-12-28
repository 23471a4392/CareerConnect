import React, { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { toggleSaveJob } from '../../services/jobService';
import { getRecommendedJobs } from '../../utils/match';
import { JobCard } from '../../components/shared/JobCard';
import { EmptyState, PageHeader } from '../../components/ui';

export const SeekerRecommendedJobs: React.FC = () => {
  const { currentUser, currentProfile, jobs, applications, toast } = useApp();

  const matches = useMemo(
    () => (currentProfile ? getRecommendedJobs(jobs, currentProfile) : []),
    [jobs, currentProfile],
  );

  const appliedIds = useMemo(
    () =>
      currentUser
        ? new Set(applications.filter((a) => a.candidateId === currentUser.id).map((a) => a.jobId))
        : new Set<string>(),
    [applications, currentUser],
  );

  if (!currentUser || !currentProfile) return null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Recommended Jobs"
        subtitle="Ranked automatically by category preference, skill overlap, experience level, and location/remote fit."
        actions={
          <Link to="/seeker/profile" className="cc-btn-secondary py-1.5 text-xs">
            Tune Preferences &amp; Skills
          </Link>
        }
      />

      {matches.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-5 h-5" />}
          title="No strong matches yet"
          description="Add more skills and preferred job categories in My Profile so we can surface tailored openings."
          action={
            <Link to="/seeker/profile" className="cc-btn-primary">
              Update Profile
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {matches.map((m) => (
            <JobCard
              key={m.job.id}
              job={m.job}
              detailPath={`/seeker/jobs/${m.job.id}`}
              matchScore={m.score}
              matchReasons={m.reasons}
              applied={appliedIds.has(m.job.id)}
              saved={currentProfile.savedJobIds.includes(m.job.id)}
              onToggleSave={() => {
                const saved = toggleSaveJob(currentUser.id, m.job.id);
                toast('success', saved ? 'Job saved' : 'Removed from saved');
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
