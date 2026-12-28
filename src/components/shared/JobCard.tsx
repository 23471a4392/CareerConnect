import React, { useState } from 'react';
import { Bookmark, Building2, Calendar, MapPin, IndianRupee, ArrowRight, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Job } from '../../types';
import { daysUntil, formatDate, getInitials } from '../../utils/format';
import { JobStatusBadge, JobTypeBadge } from './StatusBadge';

export const JobCard: React.FC<{
  job: Job;
  detailPath: string;
  saved?: boolean;
  applied?: boolean;
  matchScore?: number;
  matchReasons?: string[];
  onToggleSave?: () => void;
}> = ({ job, detailPath, saved, applied, matchScore, matchReasons, onToggleSave }) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const remaining = daysUntil(job.deadline);
  const urgent = job.status === 'Active' && remaining >= 0 && remaining <= 3;
  const showLogoImg = Boolean(job.companyLogoUrl && !logoFailed);

  return (
    <article className="cc-card p-4 hover:border-emeraldBrand/50 transition-colors flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {showLogoImg ? (
              <img
                src={job.companyLogoUrl}
                alt={`${job.companyName} logo`}
                onError={() => setLogoFailed(true)}
                className="w-10 h-10 rounded-lg object-cover border border-[#E4DFD4] dark:border-[#2C3530] bg-white shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-charcoal text-warm flex items-center justify-center font-bold text-xs shrink-0">
                {getInitials(job.companyName)}
              </div>
            )}
            <div className="min-w-0">
              <Link
                to={detailPath}
                className="font-bold text-[15px] text-charcoal dark:text-[#F4F2EC] hover:text-emeraldBrand dark:hover:text-[#66C7A3] transition-colors line-clamp-1"
              >
                {job.title}
              </Link>
              <div className="flex items-center gap-1.5 text-xs text-charcoal-500 dark:text-[#98A49D] mt-0.5">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate font-medium">{job.companyName}</span>
                <span>·</span>
                <span className="truncate">{job.category}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {matchScore !== undefined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3]">
                <Sparkles className="w-3 h-3" />
                {matchScore}% match
              </span>
            )}
            {onToggleSave && (
              <button
                type="button"
                onClick={onToggleSave}
                className={`p-1.5 rounded-lg border transition-colors ${
                  saved
                    ? 'border-terracotta/40 bg-terracotta-50 text-terracotta dark:bg-terracotta/20'
                    : 'border-[#E4DFD4] dark:border-[#34403A] text-charcoal-400 hover:text-charcoal dark:hover:text-white'
                }`}
                aria-label={saved ? 'Remove from saved jobs' : 'Save job'}
                title={saved ? 'Saved' : 'Save job'}
              >
                <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          <JobTypeBadge type={job.jobType} />
          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-warm-200/80 dark:bg-[#232B27] text-charcoal-600 dark:text-[#C8CFCB]">
            {job.workMode}
          </span>
          {job.openings > 1 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] text-charcoal-600 dark:text-[#B5BFB9]">
              <Users className="w-3 h-3" />
              {job.openings} openings
            </span>
          )}
          {job.status !== 'Active' && <JobStatusBadge status={job.status} />}
          {applied && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emeraldBrand text-white">
              Applied
            </span>
          )}
          {urgent && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-terracotta-50 text-terracotta-700 dark:bg-terracotta/20 dark:text-[#EDA27B]">
              Closes {remaining === 0 ? 'today' : `in ${remaining}d`}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-charcoal-600 dark:text-[#B5BFB9]">
          <div className="flex items-center gap-1.5 truncate">
            <IndianRupee className="w-3.5 h-3.5 text-emeraldBrand shrink-0" />
            <span className="font-semibold text-charcoal dark:text-[#EAE7DF] truncate">
              {job.salary}
            </span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
            <span className="truncate">{job.location}</span>
          </div>
        </div>

        {job.requiredSkills.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {job.requiredSkills.slice(0, 4).map((s) => (
              <span
                key={s}
                className="px-2 py-0.5 rounded text-[11px] bg-warm-100 dark:bg-[#141916] border border-[#E6E1D6] dark:border-[#2C3530] text-charcoal-600 dark:text-[#C0C8C3]"
              >
                {s}
              </span>
            ))}
            {job.requiredSkills.length > 4 && (
              <span className="px-1.5 py-0.5 text-[11px] text-charcoal-400">
                +{job.requiredSkills.length - 4}
              </span>
            )}
          </div>
        )}

        {matchReasons && matchReasons.length > 0 && (
          <p className="text-[11px] text-emeraldBrand-700 dark:text-[#7FD5B3] mt-2.5 font-medium">
            {matchReasons.slice(0, 2).join(' · ')}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between pt-2.5 border-t border-[#EFEBE2] dark:border-[#242D28] text-[11px] text-charcoal-500 dark:text-[#98A49D]">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />
          <span>Deadline: {formatDate(job.deadline)}</span>
        </div>
        <Link
          to={detailPath}
          className="inline-flex items-center gap-1 text-xs font-bold text-emeraldBrand hover:underline"
        >
          View Details
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
};
