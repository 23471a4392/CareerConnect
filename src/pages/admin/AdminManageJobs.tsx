import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Power,
  Search,
  Trash2,
  Upload,
  Users,
  Briefcase,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { JOB_CATEGORIES, JOB_STATUSES, JOB_TYPES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { buildJobsCsv } from '../../services/analyticsService';
import {
  approveJob,
  bulkDeleteJobs,
  bulkSetJobStatus,
  cloneJob,
  deleteJob,
  filterJobs,
  importJobsBatch,
  requestJobChanges,
  setJobStatus,
} from '../../services/jobService';
import { Job, JobCategory, JobStatus, JobType } from '../../types';
import {
  JOBS_IMPORT_TEMPLATE_CSV,
  JobsImportParseResult,
  parseJobsImportCsv,
} from '../../utils/csvImport';
import { downloadTextFile, formatDate, todayDateString } from '../../utils/format';
import { PosterCanvasModal } from '../../components/shared/PosterCanvasModal';
import { JobStatusBadge, JobTypeBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/shared/Pagination';
import { ConfirmDialog, EmptyState, Modal, PageHeader } from '../../components/ui';

const JOBS_PAGE_SIZE = 8;

export const AdminManageJobs: React.FC = () => {
  const { currentUser, jobs, applications, toast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<JobCategory | 'All'>('All');
  const [jobType, setJobType] = useState<JobType | 'All'>('All');
  const [status, setStatus] = useState<JobStatus | 'All'>(
    (searchParams.get('status') as JobStatus) || 'All',
  );

  const [detailJob, setDetailJob] = useState<Job | null>(null);
  const [posterJob, setPosterJob] = useState<Job | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importPreview, setImportPreview] = useState<JobsImportParseResult | null>(null);
  const [page, setPage] = useState(1);

  const appCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of applications) {
      map[a.jobId] = (map[a.jobId] || 0) + 1;
    }
    return map;
  }, [applications]);

  const filtered = useMemo(
    () =>
      filterJobs(jobs, {
        search,
        category,
        jobType,
        status,
        sortBy: 'latest',
      }),
    [jobs, search, category, jobType, status],
  );

  const handleToggleActive = (job: Job) => {
    if (!currentUser) return;
    const next: JobStatus = job.status === 'Active' ? 'Inactive' : 'Active';
    setJobStatus(currentUser.id, job.id, next);
    toast('success', `Job marked ${next}`, `${job.title} is now ${next}.`);
  };

  const handleCloseJob = (job: Job) => {
    if (!currentUser) return;
    setJobStatus(currentUser.id, job.id, 'Closed');
    toast('info', 'Job closed', `Applications are now closed for ${job.title}.`);
  };

  const handleDelete = () => {
    if (!currentUser || !deleteTarget) return;
    deleteJob(currentUser.id, deleteTarget.id);
    toast('success', 'Job deleted', `${deleteTarget.id} has been removed.`);
    setDeleteTarget(null);
  };

  const handleClone = (job: Job) => {
    if (!currentUser) return;
    const { job: cloned } = cloneJob(currentUser.id, job.id);
    toast('success', `Draft cloned (${cloned.id})`, 'Saved as Inactive so you can edit before publishing.');
  };

  const handleExportCsv = () => {
    const csv = buildJobsCsv(filtered, appCounts);
    downloadTextFile(csv, `careerconnect-jobs-${todayDateString()}.csv`, 'text/csv;charset=utf-8;');
    toast('success', 'Jobs CSV exported', `${filtered.length} job posting(s) exported.`);
  };

  const handleDownloadImportTemplate = () => {
    downloadTextFile(
      JOBS_IMPORT_TEMPLATE_CSV,
      'careerconnect-jobs-import-template.csv',
      'text/csv;charset=utf-8;',
    );
    toast('info', 'Template downloaded', 'Fill rows and upload the CSV to import jobs as drafts.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportFileName(file.name);
    setImportPreview(parseJobsImportCsv(text));
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!currentUser || !importPreview || importPreview.validRows.length === 0) return;
    try {
      const { created } = importJobsBatch(currentUser.id, importPreview.validRows);
      setImportOpen(false);
      setImportPreview(null);
      setImportFileName('');
      toast(
        'success',
        `Imported ${created.length} draft job${created.length === 1 ? '' : 's'}`,
        'Review and click Approve & Publish when ready.',
      );
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to import CSV jobs.');
    }
  };

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((j) => selectedIds.includes(j.id));

  const totalPages = Math.max(1, Math.ceil(filtered.length / JOBS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedJobs = useMemo(
    () => filtered.slice((safePage - 1) * JOBS_PAGE_SIZE, safePage * JOBS_PAGE_SIZE),
    [filtered, safePage],
  );

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((j) => j.id));
    }
  };

  const toggleSelectOne = (jobId: string) => {
    setSelectedIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId],
    );
  };

  const handleBulkStatus = (nextStatus: JobStatus) => {
    if (!currentUser || selectedIds.length === 0) return;
    const count = bulkSetJobStatus(currentUser.id, selectedIds, nextStatus);
    setSelectedIds([]);
    toast('success', `Bulk status updated`, `${count} job(s) marked ${nextStatus}.`);
  };

  const handleBulkDelete = () => {
    if (!currentUser || selectedIds.length === 0) return;
    const count = bulkDeleteJobs(currentUser.id, selectedIds);
    setSelectedIds([]);
    setBulkDeleteOpen(false);
    toast('success', 'Jobs deleted', `${count} job posting(s) removed.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Manage Jobs"
        subtitle={`${filtered.length} of ${jobs.length} postings shown · Edit, clone, export CSV, toggle status, or download posters`}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setImportPreview(null);
                setImportFileName('');
                setImportOpen(true);
              }}
              className="cc-btn-secondary py-1.5 text-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>
            <button type="button" onClick={handleExportCsv} className="cc-btn-secondary py-1.5 text-xs">
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <div className="flex items-center rounded-lg border border-[#D8D2C6] dark:border-[#34403A] p-0.5 bg-white dark:bg-[#181E1B]">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'table' ? 'bg-charcoal text-white' : 'text-charcoal-500'
                }`}
                aria-label="Table view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'cards' ? 'bg-charcoal text-white' : 'text-charcoal-500'
                }`}
                aria-label="Card view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
            <Link to="/admin/post-job" className="cc-btn-primary py-1.5 text-xs">
              <FilePlus2 className="w-3.5 h-3.5" />
              Post New Job
            </Link>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="cc-card p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="cc-input pl-9"
            placeholder="Search by Job ID, title, company, or skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="cc-input lg:col-span-3"
          value={category}
          onChange={(e) => setCategory(e.target.value as JobCategory | 'All')}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {JOB_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className="cc-input lg:col-span-2"
          value={jobType}
          onChange={(e) => setJobType(e.target.value as JobType | 'All')}
          aria-label="Filter by job type"
        >
          <option value="All">All Job Types</option>
          {JOB_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="cc-input lg:col-span-2"
          value={status}
          onChange={(e) => setStatus(e.target.value as JobStatus | 'All')}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          {JOB_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {selectedIds.length > 0 && (
        <div className="cc-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 bg-emeraldBrand-50/60 dark:bg-emeraldBrand/15 border-emeraldBrand-200 dark:border-emeraldBrand/40">
          <span className="text-xs font-bold text-emeraldBrand-800 dark:text-[#86DAB8]">
            {selectedIds.length} job{selectedIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => handleBulkStatus('Active')} className="cc-btn-primary py-1 px-2.5 text-xs">
              Activate
            </button>
            <button type="button" onClick={() => handleBulkStatus('Inactive')} className="cc-btn-secondary py-1 px-2.5 text-xs">
              Deactivate
            </button>
            <button type="button" onClick={() => handleBulkStatus('Closed')} className="cc-btn-secondary py-1 px-2.5 text-xs">
              Close
            </button>
            <button type="button" onClick={() => setBulkDeleteOpen(true)} className="cc-btn-danger py-1 px-2.5 text-xs">
              Delete
            </button>
            <button type="button" onClick={() => setSelectedIds([])} className="text-xs font-semibold text-charcoal-500 hover:underline px-1">
              Clear
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No jobs found"
          description="Try clearing filters or post a new job opening."
          action={
            <Link to="/admin/post-job" className="cc-btn-primary">
              Post a Job
            </Link>
          }
        />
      ) : viewMode === 'table' ? (
        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px]">
              <thead>
                <tr>
                  <th className="cc-table-th w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible jobs"
                    />
                  </th>
                  <th className="cc-table-th">Job</th>
                  <th className="cc-table-th">Category / Type</th>
                  <th className="cc-table-th">Salary &amp; Location</th>
                  <th className="cc-table-th">Deadline</th>
                  <th className="cc-table-th">Applicants</th>
                  <th className="cc-table-th">Status</th>
                  <th className="cc-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-warm-50 dark:hover:bg-[#1D2420]">
                    <td className="cc-table-td">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleSelectOne(job.id)}
                        aria-label={`Select ${job.title}`}
                      />
                    </td>
                    <td className="cc-table-td">
                      <p className="font-bold text-xs sm:text-sm">{job.title}</p>
                      <p className="text-[11px] text-charcoal-500">
                        {job.companyName} · <span className="font-mono">{job.id}</span>
                      </p>
                    </td>
                    <td className="cc-table-td">
                      <p className="text-xs font-medium">{job.category}</p>
                      <div className="mt-1 flex gap-1">
                        <JobTypeBadge type={job.jobType} />
                      </div>
                    </td>
                    <td className="cc-table-td text-xs">
                      <p className="font-semibold">{job.salary}</p>
                      <p className="text-charcoal-500">{job.location} ({job.workMode})</p>
                    </td>
                    <td className="cc-table-td text-xs whitespace-nowrap">{formatDate(job.deadline)}</td>
                    <td className="cc-table-td">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/applications?jobId=${job.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emeraldBrand hover:underline"
                      >
                        <Users className="w-3.5 h-3.5" />
                        {appCounts[job.id] || 0}
                      </button>
                    </td>
                    <td className="cc-table-td">
                      <JobStatusBadge status={job.status} />
                    </td>
                    <td className="cc-table-td">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailJob(job)}
                          className="p-1.5 rounded hover:bg-warm-200 dark:hover:bg-[#2A332E]"
                          title="View Details"
                          aria-label="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPosterJob(job)}
                          className="p-1.5 rounded hover:bg-emeraldBrand-50 text-emeraldBrand"
                          title="View & Download Poster"
                          aria-label="View and Download Poster"
                        >
                          <ImageIcon className="w-4 h-4" />
                        </button>
                        <Link
                          to={`/admin/jobs/${job.id}/edit`}
                          className="p-1.5 rounded hover:bg-warm-200 dark:hover:bg-[#2A332E]"
                          title="Edit Job"
                          aria-label="Edit Job"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleClone(job)}
                          className="p-1.5 rounded hover:bg-warm-200 dark:hover:bg-[#2A332E]"
                          title="Clone as Draft"
                          aria-label="Clone Job as Draft"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(job)}
                          className={`p-1.5 rounded ${
                            job.status === 'Active'
                              ? 'text-terracotta hover:bg-terracotta-50'
                              : 'text-emeraldBrand hover:bg-emeraldBrand-50'
                          }`}
                          title={job.status === 'Active' ? 'Deactivate Job' : 'Activate Job'}
                          aria-label={job.status === 'Active' ? 'Deactivate Job' : 'Activate Job'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(job)}
                          className="p-1.5 rounded text-[#A5352E] hover:bg-[#F8EAE9]"
                          title="Delete Job"
                          aria-label="Delete Job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
              pageSize={JOBS_PAGE_SIZE}
              totalItems={filtered.length}
              onPageChange={setPage}
            />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pagedJobs.map((job) => (
            <div key={job.id} className="cc-card p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] text-charcoal-400">{job.id}</p>
                    <h3 className="font-bold text-sm truncate mt-0.5">{job.title}</h3>
                    <p className="text-xs text-charcoal-500">{job.companyName}</p>
                  </div>
                  <JobStatusBadge status={job.status} />
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  <JobTypeBadge type={job.jobType} />
                  <span className="px-2 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-[11px] font-semibold">
                    {job.category}
                  </span>
                </div>
                <p className="text-xs text-charcoal-600 dark:text-[#B5BFB9] mt-2.5">
                  {job.salary} · {job.location}
                </p>
                <p className="text-[11px] text-charcoal-500 mt-1">
                  Deadline: {formatDate(job.deadline)} · {appCounts[job.id] || 0} applicant(s)
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#EFEBE2] dark:border-[#242D28]">
                <button type="button" onClick={() => setPosterJob(job)} className="cc-btn-primary py-1 px-2.5 text-[11px]">
                  <ImageIcon className="w-3 h-3" />
                  Poster
                </button>
                <Link to={`/admin/jobs/${job.id}/edit`} className="cc-btn-secondary py-1 px-2.5 text-[11px]">
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleClone(job)}
                  className="cc-btn-secondary py-1 px-2.5 text-[11px]"
                >
                  Clone
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/applications?jobId=${job.id}`)}
                  className="cc-btn-secondary py-1 px-2.5 text-[11px]"
                >
                  Applicants
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(job)}
                  className="cc-btn-secondary py-1 px-2 text-[11px] text-[#A5352E] ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <Pagination
          page={safePage}
          pageSize={JOBS_PAGE_SIZE}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
        </>
      )}

      {/* View Job Detail Modal */}
      <Modal
        open={Boolean(detailJob)}
        onClose={() => setDetailJob(null)}
        title={detailJob?.title || ''}
        subtitle={detailJob ? `${detailJob.companyName} · ${detailJob.id}` : ''}
        maxWidthClass="max-w-2xl"
        footer={
          detailJob && (
            <>
              {detailJob.approvalStatus !== 'Approved' && (
                <button
                  type="button"
                  className="cc-btn-primary"
                  onClick={() => {
                    if (!currentUser) return;
                    approveJob(currentUser.id, detailJob.id);
                    toast('success', 'Job approved', `${detailJob.id} is approved and active.`);
                    setDetailJob(null);
                  }}
                >
                  Approve &amp; Publish
                </button>
              )}
              {detailJob.approvalStatus !== 'Changes Requested' && (
                <button
                  type="button"
                  className="cc-btn-secondary"
                  onClick={() => {
                    if (!currentUser) return;
                    requestJobChanges(
                      currentUser.id,
                      detailJob.id,
                      'Please review compensation band and required skills before publishing.',
                    );
                    toast('info', 'Changes requested', `${detailJob.id} moved back to Inactive.`);
                    setDetailJob(null);
                  }}
                >
                  Request Changes
                </button>
              )}
              {detailJob.status !== 'Closed' && (
                <button
                  type="button"
                  className="cc-btn-secondary"
                  onClick={() => {
                    handleCloseJob(detailJob);
                    setDetailJob(null);
                  }}
                >
                  Mark Closed
                </button>
              )}
              <button
                type="button"
                className="cc-btn-secondary"
                onClick={() => {
                  const j = detailJob;
                  setDetailJob(null);
                  setPosterJob(j);
                }}
              >
                <ImageIcon className="w-4 h-4" />
                Open Poster
              </button>
              <Link
                to={`/admin/jobs/${detailJob.id}/edit`}
                className="cc-btn-primary"
                onClick={() => setDetailJob(null)}
              >
                Edit Job
              </Link>
            </>
          )
        }
      >
        {detailJob && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <JobStatusBadge status={detailJob.status} />
              <JobTypeBadge type={detailJob.jobType} />
              <span className="px-2 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-xs font-semibold">
                {detailJob.workMode}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-warm-100 dark:bg-[#141916] rounded-lg p-3.5">
              <div><span className="text-charcoal-500">Category:</span> <strong>{detailJob.category}</strong></div>
              <div><span className="text-charcoal-500">Salary:</span> <strong>{detailJob.salary}</strong></div>
              <div><span className="text-charcoal-500">Location:</span> <strong>{detailJob.location}</strong></div>
              <div><span className="text-charcoal-500">Openings:</span> <strong>{detailJob.openings}</strong></div>
              <div><span className="text-charcoal-500">Qualification:</span> <strong>{detailJob.qualification}</strong></div>
              <div><span className="text-charcoal-500">Deadline:</span> <strong>{formatDate(detailJob.deadline)}</strong></div>
            </div>
            <div>
              <p className="cc-label">Description</p>
              <p className="text-xs sm:text-sm text-charcoal-700 dark:text-[#D0D7D3] leading-relaxed whitespace-pre-line">
                {detailJob.description}
              </p>
            </div>
            <div>
              <p className="cc-label">Required Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {detailJob.requiredSkills.map((s) => (
                  <span key={s} className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] text-xs font-semibold">
                    {s}
                  </span>
                ))}
              </div>
            </div>
            {detailJob.applicationUrl && (
              <p className="text-xs break-all">
                <strong className="text-charcoal-500">External URL:</strong>{' '}
                <a href={detailJob.applicationUrl} target="_blank" rel="noopener noreferrer" className="text-emeraldBrand underline">
                  {detailJob.applicationUrl}
                </a>
              </p>
            )}
          </div>
        )}
      </Modal>

      <PosterCanvasModal job={posterJob} onClose={() => setPosterJob(null)} allowPersist />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Job Posting?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}" (${deleteTarget?.id}) and its generated poster?`}
        confirmLabel="Delete Job"
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title={`Delete ${selectedIds.length} Selected Jobs?`}
        description="This permanently removes the selected job postings, their posters, and saved-job references."
        confirmLabel="Delete Selected"
      />

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Jobs from CSV"
        subtitle="Upload a CSV file to create Inactive draft jobs awaiting review & approval."
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={handleDownloadImportTemplate} className="cc-btn-secondary">
              <Download className="w-4 h-4" />
              Download Template
            </button>
            <button type="button" onClick={() => setImportOpen(false)} className="cc-btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={!importPreview || importPreview.validRows.length === 0}
              className="cc-btn-primary"
            >
              Import {importPreview?.validRows.length ?? 0} Draft Job{(importPreview?.validRows.length ?? 0) === 1 ? '' : 's'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-lg border border-dashed border-[#C7C0B2] dark:border-[#3A4640] bg-warm-50 dark:bg-[#141916] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold">
                {importFileName ? `Selected: ${importFileName}` : 'Choose a .csv file'}
              </p>
              <p className="text-charcoal-500 mt-0.5">
                Use semicolons (<code>;</code>) to separate multiple values in <code>requiredSkills</code>.
              </p>
            </div>
            <label className="cc-btn-primary py-1.5 text-xs cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              Browse CSV
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={handleImportFile} />
            </label>
          </div>

          {importPreview && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-3">
                <span className="px-2.5 py-1 rounded-md bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] font-bold">
                  {importPreview.validRows.length} valid row(s)
                </span>
                {importPreview.errors.length > 0 && (
                  <span className="px-2.5 py-1 rounded-md bg-[#F8EAE9] dark:bg-[#3A201E] text-[#8F302B] dark:text-[#E8918C] font-bold">
                    {importPreview.errors.length} row error(s)
                  </span>
                )}
              </div>

              {importPreview.errors.length > 0 && (
                <div className="p-3 rounded-lg bg-[#F8EAE9] dark:bg-[#3A201E] border border-[#E8C8C6] dark:border-[#5D302D] space-y-1 max-h-36 overflow-y-auto">
                  {importPreview.errors.map((err) => (
                    <p key={`${err.rowNumber}-${err.message}`} className="text-[#8F302B] dark:text-[#E8918C]">
                      <strong>Row {err.rowNumber}:</strong> {err.message}
                    </p>
                  ))}
                </div>
              )}

              {importPreview.validRows.length > 0 && (
                <div className="border border-[#E4DFD4] dark:border-[#2C3530] rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="cc-table-th">Title</th>
                        <th className="cc-table-th">Company</th>
                        <th className="cc-table-th">Category</th>
                        <th className="cc-table-th">Deadline</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importPreview.validRows.map((row, idx) => (
                        <tr key={`${row.title}-${idx}`}>
                          <td className="cc-table-td font-semibold">{row.title}</td>
                          <td className="cc-table-td">{row.companyName}</td>
                          <td className="cc-table-td">{row.category}</td>
                          <td className="cc-table-td whitespace-nowrap">{row.deadline}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
