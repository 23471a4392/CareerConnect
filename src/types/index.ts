export type UserRole = 'admin' | 'job_seeker';

export type JobCategory =
  | 'Software Development'
  | 'Data Analytics'
  | 'Artificial Intelligence'
  | 'Machine Learning'
  | 'Web Development'
  | 'Digital Marketing'
  | 'Business Analyst'
  | 'Human Resources'
  | 'Finance'
  | 'Customer Support'
  | 'Other Jobs';

export type JobType =
  | 'Full-Time'
  | 'Part-Time'
  | 'Internship'
  | 'Work From Home'
  | 'Contract'
  | 'Freelance';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type JobStatus = 'Active' | 'Inactive' | 'Expired' | 'Closed';

export type ApplicationStatus =
  | 'Pending'
  | 'Under Review'
  | 'Shortlisted'
  | 'Accepted'
  | 'Rejected';

export type ExperienceLevel =
  | 'Fresher (0-1 yrs)'
  | 'Junior (1-3 yrs)'
  | 'Mid-Level (3-5 yrs)'
  | 'Senior (5+ yrs)'
  | 'Lead (8+ yrs)';

export type PosterTheme = 'emerald' | 'charcoal' | 'terracotta';
export type PosterFormat = 'portrait' | 'square' | 'story' | 'landscape';

export type NotificationType =
  | 'job_posted'
  | 'application_submitted'
  | 'application_received'
  | 'status_updated'
  | 'candidate_registered'
  | 'profile_updated'
  | 'deadline_reminder'
  | 'contact_inquiry';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  passwordSalt: string;
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface ResumeFileMeta {
  blobId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  /** Optional generated flag so seed resumes create real downloadable PDFs on demand */
  isSampleGenerated?: boolean;
}

export interface NotificationPreferences {
  jobAlerts: boolean;
  applicationUpdates: boolean;
  deadlineReminders: boolean;
  newCandidateAlerts: boolean;
}

export interface SavedJobCollection {
  id: string;
  name: string;
  jobIds: string[];
  createdAt: string;
}

export interface SavedJobAlert {
  id: string;
  label: string;
  keyword: string;
  category: JobCategory | 'All';
  workMode: WorkMode | 'All';
  minSalaryLpa: number;
  enabled: boolean;
  createdAt: string;
}

export interface JobSeekerProfile {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  photoBlobId?: string;
  photoUrl?: string;
  headline: string;
  qualification: string;
  collegeName: string;
  skills: string[];
  experienceLevel: ExperienceLevel;
  experienceYears: number;
  location: string;
  preferredCategories: JobCategory[];
  resume?: ResumeFileMeta;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  bio: string;
  savedJobIds: string[];
  savedCollections?: SavedJobCollection[];
  savedAlerts?: SavedJobAlert[];
  isVerified?: boolean;
  verifiedAt?: string;
  preferences: NotificationPreferences;
  updatedAt: string;
}

export interface Job {
  id: string;
  title: string;
  companyName: string;
  companyLogoBlobId?: string;
  companyLogoUrl?: string;
  category: JobCategory;
  jobType: JobType;
  description: string;
  requiredSkills: string[];
  qualification: string;
  experienceRequired: ExperienceLevel;
  salary: string;
  salaryMinAnnualInr: number;
  location: string;
  workMode: WorkMode;
  openings: number;
  deadline: string; // YYYY-MM-DD
  applicationUrl: string;
  additionalInstructions: string;
  status: JobStatus;
  approvalStatus?: 'Pending Review' | 'Approved' | 'Changes Requested';
  approvalNote?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryEntry {
  status: ApplicationStatus;
  note: string;
  updatedBy: string;
  updatedAt: string;
}

export interface AdminRemark {
  id: string;
  applicationId: string;
  authorId: string;
  authorName: string;
  text: string;
  statusAtTime: ApplicationStatus;
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  jobCategory: JobCategory;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  candidateQualification: string;
  candidateLocation: string;
  candidateSkills: string[];
  resume?: ResumeFileMeta;
  coverLetter: string;
  additionalMessage: string;
  status: ApplicationStatus;
  statusHistory: StatusHistoryEntry[];
  appliedAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  recipientRole: UserRole;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  relatedJobId?: string;
  relatedApplicationId?: string;
  relatedCandidateId?: string;
  candidateName?: string;
  appliedJob?: string;
  actionUrl?: string;
  dedupeKey?: string;
}

export interface JobPoster {
  id: string;
  jobId: string;
  theme: PosterTheme;
  format: PosterFormat;
  targetUrl: string;
  shareCaption: string;
  version: number;
  generatedAt: string;
  updatedAt: string;
  /** Latest lightweight PNG dataURL preview thumbnail or full image cache (kept optional to protect LocalStorage quota) */
  previewCachedAt?: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export type AuditAction =
  | 'job_created'
  | 'job_updated'
  | 'job_cloned'
  | 'job_status_changed'
  | 'job_deleted'
  | 'application_status_changed'
  | 'application_remark_added'
  | 'user_status_changed';

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: AuditAction;
  targetType: 'job' | 'application' | 'user';
  targetId: string;
  summary: string;
  createdAt: string;
}

export type InterviewMode = 'Video' | 'In-Person' | 'Phone';
export type InterviewStatus = 'Scheduled' | 'Completed' | 'Cancelled';

export interface Interview {
  id: string;
  applicationId: string;
  candidateId: string;
  candidateName: string;
  jobTitle: string;
  companyName: string;
  round: string;
  scheduledAt: string;
  mode: InterviewMode;
  meetingLink: string;
  interviewer: string;
  status: InterviewStatus;
  feedback: string;
  rating?: number;
  createdAt: string;
  updatedAt: string;
}

export type OfferStatus = 'Draft' | 'Sent' | 'Accepted' | 'Declined';

export interface JobOffer {
  id: string;
  applicationId: string;
  candidateId: string;
  candidateName: string;
  jobTitle: string;
  companyName: string;
  compensation: string;
  startDate: string;
  expiryDate: string;
  notes: string;
  status: OfferStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DirectMessage {
  id: string;
  threadKey: string;
  applicationId?: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  recipientName: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface PortalSettings {
  portalName: string;
  supportEmail: string;
  defaultPosterTheme: PosterTheme;
  defaultPosterFormat: PosterFormat;
  autoExpireJobs: boolean;
  deadlineReminderDays: number;
  autoShortlistMinMatchPct?: number;
  autoAckMessage?: string;
  themeMode: 'light' | 'dark';
  updatedAt: string;
}

export interface DatabaseSchema {
  schemaVersion: number;
  users: User[];
  profiles: JobSeekerProfile[];
  jobs: Job[];
  applications: Application[];
  remarks: AdminRemark[];
  notifications: Notification[];
  posters: JobPoster[];
  contactInquiries: ContactInquiry[];
  auditLogs?: AuditLogEntry[];
  interviews?: Interview[];
  offers?: JobOffer[];
  messages?: DirectMessage[];
  settings: PortalSettings;
  adminPreferences: NotificationPreferences;
}

export interface Session {
  userId: string;
  role: UserRole;
  createdAt: string;
}

export interface JobFilters {
  search?: string;
  category?: JobCategory | 'All';
  jobType?: JobType | 'All';
  workMode?: WorkMode | 'All';
  status?: JobStatus | 'All';
  location?: string;
  experience?: ExperienceLevel | 'All';
  minSalaryLpa?: number;
  sortBy?: 'latest' | 'deadline' | 'salary_desc' | 'title';
}

export interface JobMatchResult {
  job: Job;
  score: number;
  reasons: string[];
  matchedSkills: string[];
  missingSkills: string[];
}

export interface AnalyticsFilter {
  startDate?: string;
  endDate?: string;
  category?: JobCategory | 'All';
}

export type PublicUser = Omit<User, 'passwordHash' | 'passwordSalt'>;

export interface ToastMessage {
  id: string;
  variant: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
