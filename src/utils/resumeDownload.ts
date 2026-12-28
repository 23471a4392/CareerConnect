import { resolveResumeDataUrl } from '../data/storage';
import { JobSeekerProfile, ResumeFileMeta } from '../types';
import { downloadDataUrl } from './pdf';

export async function triggerResumeDownload(
  resume: ResumeFileMeta | undefined,
  profile: JobSeekerProfile | undefined,
): Promise<boolean> {
  const res = await resolveResumeDataUrl(resume, profile);
  if (!res || !resume) return false;
  downloadDataUrl(res, resume.fileName);
  return true;
}
