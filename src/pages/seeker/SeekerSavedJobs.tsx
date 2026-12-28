import React, { useMemo } from 'react';
import { Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { toggleSaveJob } from '../../services/jobService';
import { JobCard } from '../../components/shared/JobCard';
import { EmptyState, PageHeader } from '../../components/ui';

export const SeekerSavedJobs: React.FC = () => {
  const { currentUser, currentProfile, jobs, applications, toast } = useApp();

  const savedJobs = useMemo(() => {
    if (!currentProfile) return [];
    const set = new Set(currentProfile.savedJobIds);
    return jobs.filter((j) => set.has(j.id));
  }, [jobs, currentProfile]);

  const appliedIds = useMemo(
    () =>
      currentUser
        ? new Set(applications.filter((a) => a.candidateId === currentUser.id).map((a) => a.jobId))
        : new Set<string>(),
    [applications, currentUser],
  );

  if (!currentUser) return null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Saved Jobs"
        subtitle={`${savedJobs.length} bookmarked opening${savedJobs.length === 1 ? '' : 's'} — saved jobs trigger deadline reminders before they close.`}
      />

      {savedJobs.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-5 h-5" />}
          title="No saved jobs yet"
          description="Bookmark interesting jobs while browsing so you can review and apply later."
          action={
            <Link to="/seeker/jobs" className="cc-btn-primary">
              Browse Jobs
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              detailPath={`/seeker/jobs/${job.id}`}
              saved
              applied={appliedIds.has(job.id)}
              onToggleSave={() => {
                toggleSaveJob(currentUser.id, job.id);
                toast('info', 'Removed from saved jobs');
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
