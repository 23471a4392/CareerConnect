import React, { useEffect, useState } from 'react';
import { Download, Eye, FileText, Plus, Save, Sparkles, Upload, X } from 'lucide-react';
import {
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
  MAX_IMAGE_BYTES,
  MAX_RESUME_BYTES,
  QUALIFICATIONS,
} from '../../constants';
import { useApp } from '../../context/AppContext';
import { fileToDataUrl, saveBlobDataUrl } from '../../data/storage';
import { updateSeekerProfile } from '../../services/profileService';
import { ExperienceLevel, JobCategory, ResumeFileMeta } from '../../types';
import { formatFileSize } from '../../utils/format';
import { generateEntityId } from '../../utils/id';
import { calculateProfileCompletion } from '../../utils/match';
import { extractSkillsFromText } from '../../utils/skillExtractor';
import { ResumePreviewModal } from '../../components/shared/ResumePreviewModal';
import { triggerResumeDownload } from '../../utils/resumeDownload';
import { Avatar, PageHeader, SkillTagInput } from '../../components/ui';

export const SeekerProfile: React.FC = () => {
  const { currentUser, currentProfile, toast } = useApp();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [headline, setHeadline] = useState('');
  const [qualification, setQualification] = useState(QUALIFICATIONS[0]);
  const [collegeName, setCollegeName] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('Fresher (0-1 yrs)');
  const [experienceYears, setExperienceYears] = useState(0);
  const [location, setLocation] = useState('');
  const [preferredCategories, setPreferredCategories] = useState<JobCategory[]>([]);
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [bio, setBio] = useState('');
  const [photoBlobId, setPhotoBlobId] = useState<string | undefined>(undefined);
  const [resume, setResume] = useState<ResumeFileMeta | undefined>(undefined);

  const [resumePreviewOpen, setResumePreviewOpen] = useState(false);
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!currentProfile) return;
    setFullName(currentProfile.fullName);
    setPhone(currentProfile.phone);
    setHeadline(currentProfile.headline);
    setQualification(currentProfile.qualification || QUALIFICATIONS[0]);
    setCollegeName(currentProfile.collegeName);
    setSkills(currentProfile.skills);
    setExperienceLevel(currentProfile.experienceLevel);
    setExperienceYears(currentProfile.experienceYears);
    setLocation(currentProfile.location);
    setPreferredCategories(currentProfile.preferredCategories);
    setLinkedinUrl(currentProfile.linkedinUrl);
    setGithubUrl(currentProfile.githubUrl);
    setPortfolioUrl(currentProfile.portfolioUrl);
    setBio(currentProfile.bio);
    setPhotoBlobId(currentProfile.photoBlobId);
    setResume(currentProfile.resume);
  }, [currentProfile]);

  if (!currentUser || !currentProfile) return null;

  const completion = calculateProfileCompletion({
    ...currentProfile,
    fullName,
    phone,
    headline,
    qualification,
    collegeName,
    skills,
    experienceLevel,
    experienceYears,
    location,
    preferredCategories,
    linkedinUrl,
    githubUrl,
    portfolioUrl,
    bio,
    photoBlobId,
    resume,
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Profile photo must be an image file (PNG, JPG, WebP).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Profile photo must be 1.5 MB or smaller.');
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    const blobId = generateEntityId('PHOTO');
    await saveBlobDataUrl(blobId, dataUrl);
    setPhotoBlobId(blobId);
    toast('info', 'Photo ready', 'Click Save Profile to persist your new photo.');
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file for your resume.');
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setError('Resume PDF must be 2 MB or smaller.');
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    const blobId = generateEntityId('RES');
    await saveBlobDataUrl(blobId, dataUrl);
    setResume({
      blobId,
      fileName: file.name,
      mimeType: 'application/pdf',
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
    });
    setError(null);
    toast('info', 'Resume attached', 'Click Save Profile to save your updated PDF resume.');
  };

  const toggleCategory = (cat: JobCategory) => {
    setPreferredCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const handleSuggestSkills = () => {
    const sourceText = `${headline}\n${bio}`.trim();
    if (!sourceText) {
      toast('info', 'Add a headline or bio first', 'Type a short summary so we can detect matching skills.');
      return;
    }
    const found = extractSkillsFromText(sourceText, skills);
    setSuggestedSkills(found);
    if (found.length === 0) {
      toast('info', 'No new skills detected', 'All recognized skills from your headline and bio are already listed.');
    } else {
      toast('success', `${found.length} skill suggestion${found.length === 1 ? '' : 's'} ready`, 'Click a skill chip to add it to your profile.');
    }
  };

  const addSuggestedSkill = (skill: string) => {
    setSkills((prev) => (prev.some((s) => s.toLowerCase() === skill.toLowerCase()) ? prev : [...prev, skill]));
    setSuggestedSkills((prev) => prev.filter((s) => s !== skill));
  };

  const addAllSuggestedSkills = () => {
    setSkills((prev) => {
      const held = new Set(prev.map((s) => s.toLowerCase()));
      const next = [...prev];
      for (const s of suggestedSkills) {
        if (!held.has(s.toLowerCase())) {
          next.push(s);
          held.add(s.toLowerCase());
        }
      }
      return next;
    });
    setSuggestedSkills([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      updateSeekerProfile(currentUser.id, {
        fullName,
        phone,
        headline,
        qualification,
        collegeName,
        skills,
        experienceLevel,
        experienceYears,
        location,
        preferredCategories,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
        bio,
        photoBlobId,
        resume,
      });
      toast('success', 'Profile updated', 'Administrator has been notified of your update.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader
        title="My Profile"
        subtitle={`Profile strength: ${completion.percent}% (${completion.completedCount}/${completion.totalCount} sections complete)`}
      />

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-[#F8EAE9] dark:bg-[#3A201E] border border-[#E8C8C6] text-xs font-semibold text-[#8F302B] dark:text-[#E8918C]">
            {error}
          </div>
        )}

        {/* Photo + Identity */}
        <div className="cc-card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={fullName || currentUser.fullName} blobId={photoBlobId} size="xl" />
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-extrabold">{fullName || currentUser.fullName}</h2>
            <p className="text-xs text-charcoal-500">{currentUser.email}</p>
            <div className="flex items-center gap-2 mt-2.5 flex-wrap">
              <label className="cc-btn-secondary py-1.5 px-3 text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Photo
                <input type="file" accept="image/*" className="sr-only" onChange={handlePhotoUpload} />
              </label>
              <span className="text-[11px] text-charcoal-400">PNG / JPG / WebP up to 1.5 MB</span>
            </div>
          </div>
        </div>

        {/* Basic Info */}
        <div className="cc-card p-5 space-y-4">
          <h2 className="text-sm font-extrabold">Personal &amp; Academic Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="cc-label">Full Name *</label>
              <input className="cc-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label className="cc-label">Email Address</label>
              <input className="cc-input" value={currentUser.email} disabled />
            </div>
            <div>
              <label className="cc-label">Phone Number *</label>
              <input className="cc-input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <div>
              <label className="cc-label">Location *</label>
              <input className="cc-input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, State" required />
            </div>
            <div className="sm:col-span-2">
              <label className="cc-label">Professional Headline</label>
              <input className="cc-input" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Frontend Engineer | React & TypeScript" />
            </div>
            <div>
              <label className="cc-label">Qualification *</label>
              <select className="cc-input" value={qualification} onChange={(e) => setQualification(e.target.value)}>
                {QUALIFICATIONS.map((q) => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="cc-label">College / University</label>
              <input className="cc-input" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} placeholder="e.g. VIT Vellore" />
            </div>
            <div>
              <label className="cc-label">Experience Level *</label>
              <select className="cc-input" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}>
                {EXPERIENCE_LEVELS.map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="cc-label">Total Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={50}
                className="cc-input"
                value={experienceYears}
                onChange={(e) => setExperienceYears(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="cc-label">Short Bio / Summary</label>
              <textarea
                rows={3}
                className="cc-input"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Highlight key projects, achievements, and career goals..."
              />
            </div>
          </div>
        </div>

        {/* Skills & Categories */}
        <div className="cc-card p-5 space-y-4">
          <h2 className="text-sm font-extrabold">Skills &amp; Preferred Job Categories</h2>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <p className="cc-label mb-0">Skills</p>
              <button
                type="button"
                onClick={handleSuggestSkills}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldBrand hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Suggest Skills from Bio
              </button>
            </div>
            <SkillTagInput skills={skills} onChange={setSkills} />
            {suggestedSkills.length > 0 && (
              <div className="mt-2.5 p-3 rounded-lg bg-emeraldBrand/5 border border-emeraldBrand/20 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-[11px] font-bold text-emeraldBrand">
                    Suggested from your headline &amp; bio ({suggestedSkills.length})
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={addAllSuggestedSkills}
                      className="text-[11px] font-bold text-emeraldBrand hover:underline"
                    >
                      Add All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuggestedSkills([])}
                      className="inline-flex items-center text-[11px] text-charcoal-500 hover:text-charcoal-700"
                      aria-label="Dismiss suggestions"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {suggestedSkills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => addSuggestedSkill(skill)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#141916] border border-emeraldBrand/40 text-emeraldBrand hover:bg-emeraldBrand hover:text-white transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      {skill}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div>
            <p className="cc-label">Preferred Job Categories * (Used for Job Alerts &amp; Recommendations)</p>
            <div className="flex flex-wrap gap-2">
              {JOB_CATEGORIES.map((cat) => {
                const selected = preferredCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-emeraldBrand text-white border-emeraldBrand'
                        : 'bg-white dark:bg-[#141916] border-[#D8D2C6] dark:border-[#34403A] text-charcoal-600 dark:text-[#C0C8C3] hover:bg-warm-100'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Resume & Links */}
        <div className="cc-card p-5 space-y-4">
          <h2 className="text-sm font-extrabold">Resume (PDF) &amp; Professional Links</h2>
          <div className="p-4 rounded-lg border border-dashed border-[#C7C0B2] dark:border-[#3A4640] bg-warm-50 dark:bg-[#141916] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-6 h-6 text-emeraldBrand shrink-0" />
              <div className="min-w-0 text-xs">
                {resume ? (
                  <>
                    <p className="font-bold truncate">{resume.fileName}</p>
                    <p className="text-charcoal-500">
                      {formatFileSize(resume.sizeBytes)}
                      {resume.isSampleGenerated ? ' · Sample PDF' : ' · Uploaded PDF'}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-bold">No resume uploaded yet</p>
                    <p className="text-charcoal-500">PDF only, maximum 2 MB</p>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {resume && (
                <>
                  <button type="button" onClick={() => setResumePreviewOpen(true)} className="cc-btn-secondary py-1.5 text-xs">
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await triggerResumeDownload(resume, currentProfile);
                    }}
                    className="cc-btn-secondary py-1.5 px-2.5 text-xs"
                    aria-label="Download Resume"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <label className="cc-btn-primary py-1.5 text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {resume ? 'Replace PDF' : 'Upload PDF'}
                <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={handleResumeUpload} />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="cc-label">LinkedIn Profile</label>
              <input type="url" className="cc-input" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." />
            </div>
            <div>
              <label className="cc-label">GitHub Profile</label>
              <input type="url" className="cc-input" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="cc-label">Portfolio URL</label>
              <input type="url" className="cc-input" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://yourportfolio.dev" />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="cc-btn-primary px-6 py-2.5">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      <ResumePreviewModal
        open={resumePreviewOpen}
        onClose={() => setResumePreviewOpen(false)}
        resume={resume}
        profile={currentProfile}
        candidateName={fullName}
      />
    </div>
  );
};
