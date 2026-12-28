import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Image as ImageIcon, Send, Upload, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
  JOB_STATUSES,
  JOB_TYPES,
  MAX_IMAGE_BYTES,
  QUALIFICATIONS,
  WORK_MODES,
} from '../../constants';
import { useApp } from '../../context/AppContext';
import { fileToDataUrl, getBlobDataUrl, saveBlobDataUrl } from '../../data/storage';
import { createJob, updateJob } from '../../services/jobService';
import { ExperienceLevel, Job, JobCategory, JobStatus, JobType, WorkMode } from '../../types';
import { shiftDateDays } from '../../utils/format';
import { generateEntityId } from '../../utils/id';
import { PosterCanvasModal } from '../../components/shared/PosterCanvasModal';
import { PageHeader, SkillTagInput } from '../../components/ui';

export const AdminPostJob: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const isEditing = Boolean(jobId);
  const { currentUser, jobs, toast } = useApp();
  const navigate = useNavigate();

  const existingJob = isEditing ? jobs.find((j) => j.id === jobId) : undefined;

  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyLogoUrl, setCompanyLogoUrl] = useState('');
  const [companyLogoBlobId, setCompanyLogoBlobId] = useState<string | undefined>(undefined);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [category, setCategory] = useState<JobCategory>('Software Development');
  const [jobType, setJobType] = useState<JobType>('Full-Time');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [description, setDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [qualification, setQualification] = useState(QUALIFICATIONS[0]);
  const [experienceRequired, setExperienceRequired] = useState<ExperienceLevel>('Junior (1-3 yrs)');
  const [salary, setSalary] = useState('');
  const [location, setLocation] = useState('');
  const [openings, setOpenings] = useState(1);
  const [deadline, setDeadline] = useState(shiftDateDays(21));
  const [applicationUrl, setApplicationUrl] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [status, setStatus] = useState<JobStatus>('Active');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdJobModal, setCreatedJobModal] = useState<Job | null>(null);

  useEffect(() => {
    if (!existingJob) return;
    setTitle(existingJob.title);
    setCompanyName(existingJob.companyName);
    setCompanyLogoUrl(existingJob.companyLogoUrl || '');
    setCompanyLogoBlobId(existingJob.companyLogoBlobId);
    setCategory(existingJob.category);
    setJobType(existingJob.jobType);
    setWorkMode(existingJob.workMode);
    setDescription(existingJob.description);
    setRequiredSkills(existingJob.requiredSkills);
    setQualification(existingJob.qualification);
    setExperienceRequired(existingJob.experienceRequired);
    setSalary(existingJob.salary);
    setLocation(existingJob.location);
    setOpenings(existingJob.openings);
    setDeadline(existingJob.deadline);
    setApplicationUrl(existingJob.applicationUrl || '');
    setAdditionalInstructions(existingJob.additionalInstructions || '');
    setStatus(existingJob.status);
    if (existingJob.companyLogoBlobId) {
      getBlobDataUrl(existingJob.companyLogoBlobId).then((url) => setLogoPreview(url));
    } else if (existingJob.companyLogoUrl) {
      setLogoPreview(existingJob.companyLogoUrl);
    }
  }, [existingJob]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, WebP, or SVG) for the company logo.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Company logo must be 1.5 MB or smaller.');
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    const blobId = generateEntityId('LOGO');
    await saveBlobDataUrl(blobId, dataUrl);
    setCompanyLogoBlobId(blobId);
    setCompanyLogoUrl('');
    setLogoPreview(dataUrl);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        title,
        companyName,
        companyLogoBlobId,
        companyLogoUrl,
        category,
        jobType,
        workMode,
        description,
        requiredSkills,
        qualification,
        experienceRequired,
        salary,
        location,
        openings,
        deadline,
        applicationUrl,
        additionalInstructions,
        status,
      };

      if (isEditing && existingJob) {
        const { job, poster } = updateJob(currentUser.id, existingJob.id, payload);
        toast(
          'success',
          'Job & Poster updated',
          `${job.id} saved and poster refreshed to v${poster.version}.`,
        );
        navigate('/admin/jobs');
      } else {
        const { job, notifiedCount } = createJob(currentUser.id, payload);
        toast(
          'success',
          `Job posted (${job.id})`,
          `Poster generated automatically · ${notifiedCount} matching seeker${notifiedCount === 1 ? '' : 's'} notified.`,
        );
        setCreatedJobModal(job);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save job posting.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isEditing && !existingJob) {
    return (
      <div className="cc-card p-8 text-center space-y-3">
        <p className="font-bold">Job posting not found.</p>
        <Link to="/admin/jobs" className="cc-btn-primary">
          Back to Manage Jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title={isEditing ? `Edit Job — ${existingJob?.id}` : 'Post a New Job'}
        subtitle={
          isEditing
            ? 'Updating job details automatically refreshes the linked job poster and application records.'
            : 'Submitting generates a unique Job ID, renders a shareable QR poster, and alerts matching job seekers.'
        }
        actions={
          <Link to="/admin/jobs" className="cc-btn-secondary py-1.5 text-xs">
            <ArrowLeft className="w-3.5 h-3.5" />
            Manage Jobs
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="cc-card p-5 sm:p-6 space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-[#F8EAE9] dark:bg-[#3A201E] border border-[#E8C8C6] text-xs font-semibold text-[#8F302B] dark:text-[#E8918C]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="j-title" className="cc-label">Job Title *</label>
            <input
              id="j-title"
              className="cc-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Full-Stack Python Developer"
              required
            />
          </div>

          <div>
            <label htmlFor="j-company" className="cc-label">Company Name *</label>
            <input
              id="j-company"
              className="cc-input"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Meridian Cloud Labs"
              required
            />
          </div>

          <div>
            <p className="cc-label">Company Logo (Optional)</p>
            <div className="flex items-center gap-2">
              {logoPreview && (
                <div className="relative w-10 h-10 shrink-0">
                  <img
                    src={logoPreview}
                    alt="Logo preview"
                    className="w-10 h-10 rounded-lg object-cover border border-[#E4DFD4]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setLogoPreview(null);
                      setCompanyLogoBlobId(undefined);
                      setCompanyLogoUrl('');
                    }}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-charcoal text-white flex items-center justify-center"
                    aria-label="Remove logo"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
              <input
                type="url"
                className="cc-input"
                placeholder="Paste logo URL or upload →"
                value={companyLogoUrl}
                onChange={(e) => {
                  setCompanyLogoUrl(e.target.value);
                  setCompanyLogoBlobId(undefined);
                  setLogoPreview(e.target.value || null);
                }}
              />
              <label className="cc-btn-secondary py-2 px-3 shrink-0 cursor-pointer">
                <Upload className="w-4 h-4" />
                <input type="file" accept="image/*" className="sr-only" onChange={handleLogoUpload} />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="j-cat" className="cc-label">Job Category *</label>
            <select
              id="j-cat"
              className="cc-input"
              value={category}
              onChange={(e) => setCategory(e.target.value as JobCategory)}
            >
              {JOB_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="j-type" className="cc-label">Job Type *</label>
            <select
              id="j-type"
              className="cc-input"
              value={jobType}
              onChange={(e) => setJobType(e.target.value as JobType)}
            >
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="j-mode" className="cc-label">Work Mode *</label>
            <select
              id="j-mode"
              className="cc-input"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as WorkMode)}
            >
              {WORK_MODES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="j-loc" className="cc-label">Job Location *</label>
            <input
              id="j-loc"
              className="cc-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bengaluru, Karnataka or Remote (India)"
              required
            />
          </div>

          <div>
            <label htmlFor="j-qual" className="cc-label">Qualification *</label>
            <select
              id="j-qual"
              className="cc-input"
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
            >
              {QUALIFICATIONS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="j-exp" className="cc-label">Experience Required *</label>
            <select
              id="j-exp"
              className="cc-input"
              value={experienceRequired}
              onChange={(e) => setExperienceRequired(e.target.value as ExperienceLevel)}
            >
              {EXPERIENCE_LEVELS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="j-sal" className="cc-label">Salary / Stipend *</label>
            <input
              id="j-sal"
              className="cc-input"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              placeholder="e.g. ₹8 - 12 LPA or ₹25,000 / month"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="j-openings" className="cc-label">Openings *</label>
              <input
                id="j-openings"
                type="number"
                min={1}
                max={500}
                className="cc-input"
                value={openings}
                onChange={(e) => setOpenings(Math.max(1, Number(e.target.value) || 1))}
                required
              />
            </div>
            <div>
              <label htmlFor="j-deadline" className="cc-label">Deadline *</label>
              <input
                id="j-deadline"
                type="date"
                className="cc-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <p className="cc-label">Required Skills *</p>
            <SkillTagInput
              skills={requiredSkills}
              onChange={setRequiredSkills}
              placeholder="Add skills separated by Enter or comma (e.g. Python, Django, SQL)"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="j-desc" className="cc-label">Job Description *</label>
            <textarea
              id="j-desc"
              rows={4}
              className="cc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe key responsibilities, team impact, and day-to-day engineering or business expectations..."
              required
            />
          </div>

          <div>
            <label htmlFor="j-url" className="cc-label">External Application URL (Optional)</label>
            <input
              id="j-url"
              type="url"
              className="cc-input"
              value={applicationUrl}
              onChange={(e) => setApplicationUrl(e.target.value)}
              placeholder="https://company.example/careers/role"
            />
            <p className="text-[11px] text-charcoal-400 mt-1">
              Add a real openable <span className="font-mono">https://</span> apply link (e.g. Google Form or company portal) to include a scannable QR code on the poster. Blank or localhost links omit the QR automatically.
            </p>
          </div>

          {isEditing && (
            <div>
              <label htmlFor="j-status" className="cc-label">Job Status</label>
              <select
                id="j-status"
                className="cc-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as JobStatus)}
              >
                {JOB_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={isEditing ? 'sm:col-span-2' : ''}>
            <label htmlFor="j-inst" className="cc-label">Additional Instructions (Optional)</label>
            <textarea
              id="j-inst"
              rows={2}
              className="cc-input"
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="Portfolio notes, interview format, shift timings..."
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#EFEBE2] dark:border-[#242D28] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs text-charcoal-500 dark:text-[#98A49D]">
            <ImageIcon className="w-4 h-4 text-emeraldBrand" />
            {isEditing
              ? 'Associated job poster updates automatically on save.'
              : 'Auto-generates promotional PNG poster + QR code on publish.'}
          </p>
          <div className="flex items-center gap-2">
            <Link to="/admin/jobs" className="cc-btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={submitting} className="cc-btn-primary">
              {isEditing ? <CheckCircle2 className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              {submitting ? 'Saving...' : isEditing ? 'Save Changes & Refresh Poster' : 'Publish Job & Generate Poster'}
            </button>
          </div>
        </div>
      </form>

      {/* Automatically display the freshly generated Job Poster right after posting! */}
      <PosterCanvasModal
        job={createdJobModal}
        onClose={() => {
          setCreatedJobModal(null);
          navigate('/admin/jobs');
        }}
        allowPersist
      />
    </div>
  );
};
