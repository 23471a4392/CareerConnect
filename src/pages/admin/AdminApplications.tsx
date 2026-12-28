import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  MessageSquarePlus,
  Search,
  XCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { APPLICATION_STATUSES, JOB_CATEGORIES } from '../../constants';
import { useApp } from '../../context/AppContext';
import {
  addAdminRemark,
  updateApplicationStatus,
} from '../../services/applicationService';
import { buildApplicationsCsv } from '../../services/analyticsService';
import { Application, ApplicationStatus, JobCategory } from '../../types';
import { downloadTextFile, formatDate, formatDateTime, todayDateString } from '../../utils/format';
import { ResumePreviewModal } from '../../components/shared/ResumePreviewModal';
import { triggerResumeDownload } from '../../utils/resumeDownload';
import { ApplicationStatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/shared/Pagination';
import { Avatar, EmptyState, Modal, PageHeader } from '../../components/ui';

const APP_PAGE_SIZE = 8;

export const AdminApplications: React.FC = () => {
  const { currentUser, applications, jobs, db, toast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'All'>(
    (searchParams.get('status') as ApplicationStatus) || 'All',
  );
  const [categoryFilter, setCategoryFilter] = useState<JobCategory | 'All'>('All');
  const [jobFilter, setJobFilter] = useState<string>(searchParams.get('jobId') || 'All');

  const [selectedAppId, setSelectedAppId] = useState<string | null>(searchParams.get('id'));
  const [statusDraft, setStatusDraft] = useState<ApplicationStatus>('Pending');
  const [remarkDraft, setRemarkDraft] = useState('');
  const [resumePreviewApp, setResumePreviewApp] = useState<Application | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId],
  );

  useEffect(() => {
    if (selectedApp) {
      setStatusDraft(selectedApp.status);
      setRemarkDraft('');
    }
  }, [selectedApp]);

  const selectedProfile = useMemo(
    () => (selectedApp ? db.profiles.find((p) => p.userId === selectedApp.candidateId) : undefined),
    [db.profiles, selectedApp],
  );

  const selectedRemarks = useMemo(
    () =>
      selectedApp
        ? db.remarks
            .filter((r) => r.applicationId === selectedApp.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [selectedApp, db.remarks],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && a.jobCategory !== categoryFilter) return false;
      if (jobFilter !== 'All' && a.jobId !== jobFilter) return false;
      if (q) {
        const hay = `${a.id} ${a.candidateName} ${a.candidateEmail} ${a.jobTitle} ${a.companyName} ${a.jobCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, search, statusFilter, categoryFilter, jobFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / APP_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paged = useMemo(() => {
    const start = (safePage - 1) * APP_PAGE_SIZE;
    return filtered.slice(start, start + APP_PAGE_SIZE);
  }, [filtered, safePage]);

  const allPageChecked = paged.length > 0 && paged.every((a) => checkedIds.includes(a.id));

  const handleBulkStatus = (nextStatus: ApplicationStatus) => {
    if (!currentUser || checkedIds.length === 0) return;
    let updated = 0;
    for (const id of checkedIds) {
      const app = applications.find((a) => a.id === id);
      if (app && app.status !== nextStatus) {
        updateApplicationStatus(currentUser.id, id, nextStatus);
        updated++;
      }
    }
    setCheckedIds([]);
    toast('success', 'Bulk review complete', `${updated} application(s) moved to ${nextStatus}.`);
  };

  const applyStatusUpdate = (app: Application, newStatus: ApplicationStatus, note?: string) => {
    if (!currentUser) return;
    try {
      updateApplicationStatus(currentUser.id, app.id, newStatus, note);
      toast(
        'success',
        `Application ${newStatus}`,
        `${app.candidateName} has been notified automatically.`,
      );
      setRemarkDraft('');
    } catch (err) {
      toast('error', 'Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveRemarkOnly = () => {
    if (!currentUser || !selectedApp) return;
    try {
      addAdminRemark(currentUser.id, selectedApp.id, remarkDraft);
      setRemarkDraft('');
      toast('success', 'Admin remark saved');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to save remark.');
    }
  };

  const handleDownloadResume = async (app: Application) => {
    const prof = db.profiles.find((p) => p.userId === app.candidateId);
    const ok = await triggerResumeDownload(app.resume || prof?.resume, prof);
    if (ok) toast('success', 'Resume download started');
    else toast('error', 'Resume file unavailable');
  };

  const closeDetail = () => {
    setSelectedAppId(null);
    if (searchParams.has('id')) {
      const next = new URLSearchParams(searchParams);
      next.delete('id');
      setSearchParams(next);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="All Applications"
        subtitle={`Showing ${filtered.length} of ${applications.length} total submissions · Status changes automatically notify candidates`}
        actions={
          <button
            type="button"
            className="cc-btn-secondary py-1.5 text-xs"
            disabled={filtered.length === 0}
            onClick={() => {
              const csv = buildApplicationsCsv(filtered);
              downloadTextFile(
                csv,
                `careerconnect-applications-${todayDateString()}.csv`,
                'text/csv;charset=utf-8;',
              );
              toast('success', 'Applications CSV exported', `${filtered.length} application row(s) exported.`);
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        }
      />

      <div className="cc-card p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="cc-input pl-9"
            placeholder="Search ID, candidate, email, job..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="cc-input lg:col-span-3"
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
          aria-label="Filter by job"
        >
          <option value="All">All Jobs</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.title}</option>
          ))}
        </select>
        <select
          className="cc-input lg:col-span-3"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as JobCategory | 'All')}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {JOB_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className="cc-input lg:col-span-2"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'All')}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {checkedIds.length > 0 && (
        <div className="cc-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-emeraldBrand-50/60 dark:bg-emeraldBrand/15 border-emeraldBrand-200 dark:border-emeraldBrand/40">
          <span className="text-xs font-bold text-emeraldBrand-800 dark:text-[#86DAB8]">
            {checkedIds.length} selected
          </span>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => handleBulkStatus('Under Review')} className="cc-btn-secondary py-1 px-2.5 text-xs">
              Mark Under Review
            </button>
            <button type="button" onClick={() => handleBulkStatus('Shortlisted')} className="cc-btn-primary py-1 px-2.5 text-xs">
              Shortlist
            </button>
            <button type="button" onClick={() => handleBulkStatus('Rejected')} className="cc-btn-danger py-1 px-2.5 text-xs">
              Reject
            </button>
            <button type="button" onClick={() => setCheckedIds([])} className="text-xs font-semibold text-charcoal-500 hover:underline px-1">
              Clear
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="No applications match"
          description="Adjust your search or status filter to inspect other candidate submissions."
        />
      ) : (
        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px]">
              <thead>
                <tr>
                  <th className="cc-table-th w-10">
                    <input
                      type="checkbox"
                      checked={allPageChecked}
                      onChange={() =>
                        setCheckedIds(allPageChecked ? [] : paged.map((a) => a.id))
                      }
                      aria-label="Select all applications on this page"
                    />
                  </th>
                  <th className="cc-table-th">App ID</th>
                  <th className="cc-table-th">Candidate</th>
                  <th className="cc-table-th">Contact</th>
                  <th className="cc-table-th">Applied Job</th>
                  <th className="cc-table-th">Category</th>
                  <th className="cc-table-th">Date</th>
                  <th className="cc-table-th">Resume</th>
                  <th className="cc-table-th">Status</th>
                  <th className="cc-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((app) => (
                  <tr key={app.id} className="hover:bg-warm-50 dark:hover:bg-[#1D2420]">
                    <td className="cc-table-td">
                      <input
                        type="checkbox"
                        checked={checkedIds.includes(app.id)}
                        onChange={() =>
                          setCheckedIds((prev) =>
                            prev.includes(app.id)
                              ? prev.filter((id) => id !== app.id)
                              : [...prev, app.id],
                          )
                        }
                        aria-label={`Select application ${app.id}`}
                      />
                    </td>
                    <td className="cc-table-td font-mono text-xs whitespace-nowrap">{app.id}</td>
                    <td className="cc-table-td">
                      <p className="font-bold text-xs sm:text-sm">{app.candidateName}</p>
                      <p className="text-[11px] text-charcoal-500">{app.candidateQualification}</p>
                    </td>
                    <td className="cc-table-td text-[11px]">
                      <p>{app.candidateEmail}</p>
                      <p className="text-charcoal-500">{app.candidatePhone}</p>
                    </td>
                    <td className="cc-table-td">
                      <p className="font-semibold text-xs">{app.jobTitle}</p>
                      <p className="text-[11px] text-charcoal-500">{app.companyName}</p>
                    </td>
                    <td className="cc-table-td text-xs whitespace-nowrap">{app.jobCategory}</td>
                    <td className="cc-table-td text-xs whitespace-nowrap">{formatDate(app.appliedAt)}</td>
                    <td className="cc-table-td">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setResumePreviewApp(app)}
                          className="cc-btn-secondary py-1 px-2 text-[11px]"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadResume(app)}
                          className="p-1.5 rounded hover:bg-warm-200 dark:hover:bg-[#2A332E]"
                          title="Download Resume PDF"
                          aria-label="Download Resume PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="cc-table-td">
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="cc-table-td">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedAppId(app.id)}
                          className="p-1.5 rounded hover:bg-warm-200 dark:hover:bg-[#2A332E]"
                          title="Review Application"
                          aria-label="Review Application"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {app.status !== 'Accepted' && (
                          <button
                            type="button"
                            onClick={() => applyStatusUpdate(app, 'Accepted')}
                            className="p-1.5 rounded text-emeraldBrand hover:bg-emeraldBrand-50"
                            title="Quick Accept"
                            aria-label="Quick Accept"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {app.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => applyStatusUpdate(app, 'Rejected')}
                            className="p-1.5 rounded text-[#A5352E] hover:bg-[#F8EAE9]"
                            title="Quick Reject"
                            aria-label="Quick Reject"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3 border-t border-[#EFEBE2] dark:border-[#242D28]">
            <Pagination
              page={safePage}
              pageSize={APP_PAGE_SIZE}
              totalItems={filtered.length}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Application Detail & Status Management Modal */}
      <Modal
        open={Boolean(selectedApp)}
        onClose={closeDetail}
        title={selectedApp ? `Review Application — ${selectedApp.id}` : ''}
        subtitle={
          selectedApp
            ? `${selectedApp.candidateName} → ${selectedApp.jobTitle} (${selectedApp.companyName})`
            : ''
        }
        maxWidthClass="max-w-3xl"
      >
        {selectedApp && (
          <div className="space-y-5">
            {/* Candidate Summary */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530]">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  name={selectedApp.candidateName}
                  blobId={selectedProfile?.photoBlobId}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm">{selectedApp.candidateName}</h3>
                    <ApplicationStatusBadge status={selectedApp.status} />
                  </div>
                  <p className="text-xs text-charcoal-500 mt-0.5">
                    {selectedApp.candidateEmail} · {selectedApp.candidatePhone}
                  </p>
                  <p className="text-xs text-charcoal-500">
                    {selectedApp.candidateQualification} · {selectedApp.candidateLocation}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => setResumePreviewApp(selectedApp)}
                  className="cc-btn-secondary py-1.5 text-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View Resume
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadResume(selectedApp)}
                  className="cc-btn-secondary py-1.5 text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            </div>

            {/* Links & Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="cc-label">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedApp.candidateSkills.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] font-semibold">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="cc-label">Links &amp; Job Reference</p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    to={`/jobs/${selectedApp.jobId}`}
                    target="_blank"
                    className="font-bold text-emeraldBrand hover:underline"
                  >
                    View Applied Job ({selectedApp.jobId})
                  </Link>
                  {selectedProfile?.linkedinUrl && (
                    <a href={selectedProfile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="underline">
                      LinkedIn
                    </a>
                  )}
                  {selectedProfile?.githubUrl && (
                    <a href={selectedProfile.githubUrl} target="_blank" rel="noopener noreferrer" className="underline">
                      GitHub
                    </a>
                  )}
                  {selectedProfile?.portfolioUrl && (
                    <a href={selectedProfile.portfolioUrl} target="_blank" rel="noopener noreferrer" className="underline">
                      Portfolio
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Cover Letter */}
            <div>
              <p className="cc-label">Cover Letter</p>
              <p className="text-xs sm:text-sm bg-warm-50 dark:bg-[#141916] border border-[#E8E3D8] dark:border-[#2C3530] rounded-lg p-3 leading-relaxed">
                {selectedApp.coverLetter}
              </p>
              {selectedApp.additionalMessage && (
                <p className="text-xs text-charcoal-500 mt-2">
                  <strong>Additional message:</strong> {selectedApp.additionalMessage}
                </p>
              )}
            </div>

            {/* Status Update Controls */}
            <div className="p-4 rounded-lg border border-[#E4DFD4] dark:border-[#2C3530] space-y-3">
              <p className="cc-label mb-0">Change Application Status &amp; Add Remark</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value as ApplicationStatus)}
                  className="cc-input"
                  aria-label="New application status"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <div className="sm:col-span-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate(selectedApp, statusDraft, remarkDraft)}
                    className="cc-btn-primary flex-1 text-xs"
                  >
                    Update Status &amp; Notify
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate(selectedApp, 'Accepted', remarkDraft)}
                    className="cc-btn-secondary text-xs text-emeraldBrand"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate(selectedApp, 'Rejected', remarkDraft)}
                    className="cc-btn-secondary text-xs text-[#A5352E]"
                  >
                    Reject
                  </button>
                </div>
              </div>
              <textarea
                rows={2}
                value={remarkDraft}
                onChange={(e) => setRemarkDraft(e.target.value)}
                placeholder="Optional admin remark (shared with the candidate on status updates or saved as internal review note)..."
                className="cc-input"
              />
              <button
                type="button"
                disabled={!remarkDraft.trim()}
                onClick={handleSaveRemarkOnly}
                className="cc-btn-secondary py-1.5 text-xs"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                Save Remark Only
              </button>
            </div>

            {/* Remarks History & Timeline */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="cc-label">Status Timeline</p>
                <ol className="space-y-2.5 border-l-2 border-emeraldBrand/30 pl-3.5 ml-1">
                  {selectedApp.statusHistory.map((h, i) => (
                    <li key={`${h.updatedAt}-${i}`} className="text-xs">
                      <div className="flex items-center gap-2">
                        <ApplicationStatusBadge status={h.status} />
                        <span className="text-[10px] text-charcoal-400">{formatDateTime(h.updatedAt)}</span>
                      </div>
                      <p className="text-charcoal-600 dark:text-[#C4CCC7] mt-1">{h.note}</p>
                      <p className="text-[10px] text-charcoal-400">by {h.updatedBy}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <p className="cc-label">Admin Remarks ({selectedRemarks.length})</p>
                {selectedRemarks.length === 0 ? (
                  <p className="text-xs text-charcoal-500">No remarks recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedRemarks.map((r) => (
                      <div
                        key={r.id}
                        className="p-2.5 rounded-lg bg-warm-100 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] text-xs"
                      >
                        <p className="text-charcoal dark:text-[#EAE7DF]">{r.text}</p>
                        <p className="text-[10px] text-charcoal-400 mt-1">
                          {r.authorName} · {r.statusAtTime} · {formatDateTime(r.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ResumePreviewModal
        open={Boolean(resumePreviewApp)}
        onClose={() => setResumePreviewApp(null)}
        resume={
          resumePreviewApp?.resume ||
          db.profiles.find((p) => p.userId === resumePreviewApp?.candidateId)?.resume
        }
        profile={db.profiles.find((p) => p.userId === resumePreviewApp?.candidateId)}
        candidateName={resumePreviewApp?.candidateName || ''}
      />
    </div>
  );
};
