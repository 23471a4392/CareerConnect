import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  IndianRupee,
  MapPin,
  Printer,
  Send,
  Share2,
  Upload,
  Users,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MAX_RESUME_BYTES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { fileToDataUrl, saveBlobDataUrl } from '../../data/storage';
import { submitApplication } from '../../services/applicationService';
import { toggleSaveJob } from '../../services/jobService';
import { ResumeFileMeta } from '../../types';
import { daysUntil, formatDate, formatFileSize, isDeadlinePassed } from '../../utils/format';
import { generateEntityId } from '../../utils/id';
import { matchJobToProfile } from '../../utils/match';
import { getScannableApplyUrlStatus } from '../../utils/validation';
import { EmptyState, Modal } from '../ui';
import { PosterCanvasModal } from './PosterCanvasModal';
import { ApplicationStatusBadge, JobStatusBadge, JobTypeBadge } from './StatusBadge';

export const JobDetailView: React.FC<{ backTo: string }> = ({ backTo }) => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const { currentUser, currentProfile, jobs, applications, toast } = useApp();

  const [applyOpen, setApplyOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [additionalMessage, setAdditionalMessage] = useState('');
  const [resumeChoice, setResumeChoice] = useState<'profile' | 'custom'>('profile');
  const [customResume, setCustomResume] = useState<ResumeFileMeta | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const job = useMemo(() => jobs.find((j) => j.id === jobId), [jobs, jobId]);

  const existingApp = useMemo(() => {
    if (!currentUser || !job) return undefined;
    return applications.find((a) => a.jobId === job.id && a.candidateId === currentUser.id);
  }, [applications, currentUser, job]);

  const match = useMemo(() => {
    if (!job || !currentProfile) return null;
    return matchJobToProfile(job, currentProfile);
  }, [job, currentProfile]);

  if (!job) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="Job posting not found"
          description="This job may have been removed or the link is invalid."
          action={
            <Link to={backTo} className="cc-btn-primary">
              Back to Jobs
            </Link>
          }
        />
      </div>
    );
  }

  const deadlinePassed = isDeadlinePassed(job.deadline);
  const daysLeft = daysUntil(job.deadline);
  const canApply = job.status === 'Active' && !deadlinePassed && !existingApp;
  const isSaved = Boolean(currentProfile?.savedJobIds.includes(job.id));

  const handleOpenApply = () => {
    if (!currentUser) {
      toast('info', 'Sign in required', 'Please sign in as a Job Seeker to apply.');
      navigate('/login', { state: { from: `/jobs/${job.id}` } });
      return;
    }
    if (currentUser.role !== 'job_seeker') {
      toast('warning', 'Administrator account', 'Only Job Seeker accounts can submit applications.');
      return;
    }
    setResumeChoice(currentProfile?.resume ? 'profile' : 'custom');
    setFormError(null);
    setApplyOpen(true);
  };

  const handleToggleSave = () => {
    if (!currentUser || currentUser.role !== 'job_seeker') {
      toast('info', 'Sign in as a Job Seeker to bookmark jobs.');
      navigate('/login');
      return;
    }
    const saved = toggleSaveJob(currentUser.id, job.id);
    toast('success', saved ? 'Job saved' : 'Removed from saved jobs');
  };

  const handleCopyShareSummary = async () => {
    const candidateUrl = job.applicationUrl || (typeof window !== 'undefined' ? window.location.href : '');
    const urlCheck = getScannableApplyUrlStatus(candidateUrl);
    const lines = [
      `${job.title} — ${job.companyName}`,
      `Job ID: ${job.id} | ${job.category} | ${job.jobType} (${job.workMode})`,
      `Location: ${job.location} | Salary: ${job.salary}`,
      `Deadline: ${formatDate(job.deadline)} | Openings: ${job.openings}`,
      `Skills: ${job.requiredSkills.join(', ')}`,
    ];
    if (urlCheck.scannable && urlCheck.normalizedUrl) {
      lines.push(`Apply: ${urlCheck.normalizedUrl}`);
    }
    const summary = lines.join('\n');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(summary);
      toast(
        'success',
        'Job summary copied',
        urlCheck.scannable
          ? 'Summary and verified apply link copied to clipboard.'
          : 'Summary copied without a dead localhost/placeholder link.',
      );
    } catch {
      toast('error', 'Clipboard unavailable', 'Please copy the job details manually.');
    }
  };

  const handleCustomResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Please select a PDF file for your resume.');
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setFormError('Resume PDF must be 2 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const blobId = generateEntityId('RES');
      await saveBlobDataUrl(blobId, dataUrl);
      setCustomResume({
        blobId,
        fileName: file.name,
        mimeType: 'application/pdf',
        sizeBytes: file.size,
        uploadedAt: new Date().toISOString(),
      });
      setResumeChoice('custom');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to read resume file.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setFormError(null);
    const chosenResume = resumeChoice === 'custom' ? customResume : currentProfile?.resume;
    if (!chosenResume) {
      setFormError('Please upload a PDF resume before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const app = submitApplication(currentUser.id, {
        jobId: job.id,
        resume: chosenResume,
        coverLetter,
        additionalMessage,
      });
      setApplyOpen(false);
      setCoverLetter('');
      setAdditionalMessage('');
      toast(
        'success',
        'Application submitted!',
        `ID ${app.id} — Administrator has been notified.`,
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="print-hidden flex items-center justify-between gap-3 flex-wrap">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal-600 dark:text-[#B5BFB9] hover:text-emeraldBrand"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Listings
        </Link>
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={handleCopyShareSummary} className="cc-btn-secondary py-1.5 text-xs">
            <Share2 className="w-3.5 h-3.5" />
            Copy Summary
          </button>
          <button type="button" onClick={() => window.print()} className="cc-btn-secondary py-1.5 text-xs">
            <Printer className="w-3.5 h-3.5" />
            Print Sheet
          </button>
          <button type="button" onClick={() => setPosterOpen(true)} className="cc-btn-secondary py-1.5 text-xs">
            <ImageIcon className="w-3.5 h-3.5" />
            View Job Poster
          </button>
          {currentUser?.role === 'job_seeker' && (
            <button type="button" onClick={handleToggleSave} className="cc-btn-secondary py-1.5 text-xs">
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-terracotta text-terracotta' : ''}`} />
              {isSaved ? 'Saved' : 'Save Job'}
            </button>
          )}
        </div>
      </div>

      {/* Header Banner */}
      <div className="cc-card p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-14 h-14 rounded-xl bg-charcoal text-warm flex items-center justify-center font-extrabold text-base shrink-0">
              {job.companyName
                .split(/\s+/)
                .slice(0, 2)
                .map((s) => s[0])
                .join('')
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <JobStatusBadge status={job.status} />
                <JobTypeBadge type={job.jobType} />
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-warm-200 dark:bg-[#232B27] text-charcoal-600 dark:text-[#C8CFCB]">
                  {job.workMode}
                </span>
                <span className="font-mono text-[11px] text-charcoal-400">{job.id}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-charcoal dark:text-[#F4F2EC] tracking-tight">
                {job.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-sm text-charcoal-600 dark:text-[#B5BFB9]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Building2 className="w-4 h-4 text-emeraldBrand" />
                  {job.companyName}
                </span>
                <span>{job.category}</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {job.location}
                </span>
              </div>
            </div>
          </div>

          <div className="print-hidden flex flex-col sm:items-end gap-2 shrink-0">
            {existingApp ? (
              <div className="flex flex-col sm:items-end gap-1.5">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emeraldBrand-50 dark:bg-emeraldBrand/20 border border-emeraldBrand-200 dark:border-emeraldBrand/40">
                  <CheckCircle2 className="w-4 h-4 text-emeraldBrand" />
                  <span className="text-xs font-bold text-emeraldBrand-700 dark:text-[#7FD5B3]">
                    Applied ({existingApp.id})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <ApplicationStatusBadge status={existingApp.status} />
                  <Link
                    to={`/seeker/applications?id=${existingApp.id}`}
                    className="text-xs font-bold text-emeraldBrand hover:underline"
                  >
                    Track Status
                  </Link>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleOpenApply}
                disabled={job.status !== 'Active' || deadlinePassed}
                className="cc-btn-primary px-6 py-2.5 text-sm"
              >
                <Send className="w-4 h-4" />
                {job.status !== 'Active'
                  ? `Applications ${job.status}`
                  : deadlinePassed
                    ? 'Deadline Passed'
                    : 'Apply Now (Portal)'}
              </button>
            )}
            <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D]">
              Posted {formatDate(job.createdAt)} ·{' '}
              {deadlinePassed
                ? `Closed ${formatDate(job.deadline)}`
                : `${daysLeft === 0 ? 'Closes today' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}`}
            </p>
          </div>
        </div>

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-5 pt-5 border-t border-[#EFEBE2] dark:border-[#242D28]">
          {[
            { icon: <IndianRupee className="w-4 h-4 text-emeraldBrand" />, label: 'Salary / Stipend', value: job.salary },
            { icon: <GraduationCap className="w-4 h-4 text-emeraldBrand" />, label: 'Qualification', value: job.qualification },
            { icon: <Briefcase className="w-4 h-4 text-emeraldBrand" />, label: 'Experience', value: job.experienceRequired },
            { icon: <Users className="w-4 h-4 text-emeraldBrand" />, label: 'Openings', value: `${job.openings} position${job.openings > 1 ? 's' : ''}` },
            { icon: <Calendar className="w-4 h-4 text-terracotta" />, label: 'Deadline', value: formatDate(job.deadline) },
          ].map((m) => (
            <div key={m.label} className="bg-warm-100/80 dark:bg-[#141916] rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D]">
                {m.icon}
                {m.label}
              </div>
              <p className="text-xs sm:text-sm font-bold text-charcoal dark:text-[#F4F2EC] mt-1">
                {m.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-5">
          <div className="cc-card p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-charcoal dark:text-[#F4F2EC]">
              Job Description
            </h2>
            <p className="text-sm text-charcoal-700 dark:text-[#D4DCD7] leading-relaxed whitespace-pre-line">
              {job.description}
            </p>

            <div className="pt-4 border-t border-[#EFEBE2] dark:border-[#242D28]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D] mb-2.5">
                Required Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map((skill) => {
                  const isMatch = match?.matchedSkills.includes(skill);
                  return (
                    <span
                      key={skill}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
                        isMatch
                          ? 'bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] border-emeraldBrand-200 dark:border-emeraldBrand/40'
                          : 'bg-warm-100 dark:bg-[#141916] text-charcoal-700 dark:text-[#C8CFCB] border-[#E4DFD4] dark:border-[#2C3530]'
                      }`}
                    >
                      {isMatch ? `✓ ${skill}` : skill}
                    </span>
                  );
                })}
              </div>
            </div>

            {job.additionalInstructions && (
              <div className="pt-4 border-t border-[#EFEBE2] dark:border-[#242D28]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D] mb-1.5">
                  Additional Instructions
                </h3>
                <p className="text-sm text-charcoal-600 dark:text-[#C0C8C3] leading-relaxed">
                  {job.additionalInstructions}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          {/* Distinction between Internal Portal & External Application URL */}
          <div className="cc-card p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D]">
              How to Apply
            </h3>
            <div className="p-3 rounded-lg bg-emeraldBrand-50/70 dark:bg-emeraldBrand/15 border border-emeraldBrand-200/70 dark:border-emeraldBrand/30 space-y-1">
              <p className="text-xs font-bold text-emeraldBrand-700 dark:text-[#7FD5B3]">
                Internal CareerConnect Application
              </p>
              <p className="text-[11px] text-charcoal-600 dark:text-[#B5BFB9] leading-snug">
                Track status changes, receive admin remarks, and get real-time notifications inside
                your dashboard.
              </p>
            </div>
            {job.applicationUrl && (
              <div className="p-3 rounded-lg bg-terracotta-50/70 dark:bg-terracotta/15 border border-terracotta-200/70 dark:border-terracotta/30 space-y-2">
                <p className="text-xs font-bold text-terracotta-700 dark:text-[#EDA27B]">
                  External Company Link Available
                </p>
                <p className="text-[11px] text-charcoal-600 dark:text-[#B5BFB9] leading-snug">
                  This employer also listed an external career URL (leaves CareerConnect):
                </p>
                <a
                  href={job.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-terracotta hover:underline break-all"
                >
                  Open External Portal
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            )}
          </div>

          {match && (
            <div className="cc-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D]">
                  Your Profile Fit
                </h3>
                <span className="text-sm font-extrabold text-emeraldBrand">{match.score}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-warm-200 dark:bg-[#232B27] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emeraldBrand"
                  style={{ width: `${match.score}%` }}
                />
              </div>
              <ul className="space-y-1 text-xs text-charcoal-600 dark:text-[#B5BFB9]">
                {match.reasons.length > 0 ? (
                  match.reasons.map((r) => (
                    <li key={r} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emeraldBrand mt-0.5 shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))
                ) : (
                  <li>Update your skills &amp; preferred categories to improve fit scoring.</li>
                )}
              </ul>
            </div>
          )}

          {!canApply && !existingApp && (
            <div className="p-3.5 rounded-lg bg-[#F8EAE9] dark:bg-[#3A201E] border border-[#E8C8C6] dark:border-[#5D302D] flex items-start gap-2 text-xs text-[#8F302B] dark:text-[#E8918C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                {job.status !== 'Active'
                  ? `This role is currently marked ${job.status} and is no longer accepting applications.`
                  : `The deadline (${formatDate(job.deadline)}) has passed.`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Application Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for ${job.title}`}
        subtitle={`${job.companyName} · ${job.location} · ${job.salary}`}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmitApplication} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-[#F8EAE9] dark:bg-[#3A201E] border border-[#E8C8C6] text-xs font-semibold text-[#8F302B] dark:text-[#E8918C]">
              {formError}
            </div>
          )}

          {currentProfile && (
            <div className="p-3.5 rounded-lg bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] text-xs space-y-1">
              <p className="font-bold text-charcoal dark:text-[#F4F2EC] uppercase tracking-wide text-[10px]">
                Candidate Profile Snapshot
              </p>
              <p className="font-semibold">
                {currentProfile.fullName} · {currentProfile.qualification}
              </p>
              <p className="text-charcoal-500 dark:text-[#98A49D]">
                {currentProfile.email} · {currentProfile.phone} · {currentProfile.location}
              </p>
              <Link
                to="/seeker/profile"
                className="inline-block text-[11px] font-bold text-emeraldBrand hover:underline pt-1"
              >
                Update Profile Details
              </Link>
            </div>
          )}

          <div className="space-y-2">
            <p className="cc-label">Resume (PDF) *</p>
            {currentProfile?.resume && (
              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-[#E4DFD4] dark:border-[#2C3530] cursor-pointer hover:bg-warm-100/60 dark:hover:bg-[#202723]">
                <input
                  type="radio"
                  name="resumeChoice"
                  checked={resumeChoice === 'profile'}
                  onChange={() => setResumeChoice('profile')}
                />
                <FileText className="w-4 h-4 text-emeraldBrand shrink-0" />
                <div className="min-w-0 text-xs">
                  <p className="font-bold truncate">{currentProfile.resume.fileName}</p>
                  <p className="text-charcoal-500">
                    Profile Resume · {formatFileSize(currentProfile.resume.sizeBytes)}
                  </p>
                </div>
              </label>
            )}

            <label className="flex items-center gap-2.5 p-3 rounded-lg border border-[#E4DFD4] dark:border-[#2C3530] cursor-pointer hover:bg-warm-100/60 dark:hover:bg-[#202723]">
              <input
                type="radio"
                name="resumeChoice"
                checked={resumeChoice === 'custom'}
                onChange={() => setResumeChoice('custom')}
              />
              <Upload className="w-4 h-4 text-terracotta shrink-0" />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-bold">Upload a different PDF resume</p>
                {customResume ? (
                  <p className="text-emeraldBrand font-medium truncate">
                    Selected: {customResume.fileName} ({formatFileSize(customResume.sizeBytes)})
                  </p>
                ) : (
                  <p className="text-charcoal-500">Max 2 MB, PDF format only</p>
                )}
              </div>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={handleCustomResumeUpload}
              />
              <span className="cc-btn-secondary py-1 px-2.5 text-[11px]">
                {uploading ? 'Reading...' : 'Browse'}
              </span>
            </label>
          </div>

          <div>
            <label htmlFor="coverLetter" className="cc-label">
              Cover Letter *
            </label>
            <textarea
              id="coverLetter"
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly explain why you are a strong fit for this role..."
              className="cc-input"
              required
            />
          </div>

          <div>
            <label htmlFor="additionalMsg" className="cc-label">
              Additional Message (Optional)
            </label>
            <textarea
              id="additionalMsg"
              rows={2}
              value={additionalMessage}
              onChange={(e) => setAdditionalMessage(e.target.value)}
              placeholder="Notice period, portfolio link, or scheduling notes..."
              className="cc-input"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EFEBE2] dark:border-[#242D28]">
            <button
              type="button"
              className="cc-btn-secondary"
              onClick={() => setApplyOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting || uploading} className="cc-btn-primary">
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Confirm & Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      <PosterCanvasModal job={posterOpen ? job : null} onClose={() => setPosterOpen(false)} allowPersist={false} />
    </div>
  );
};
