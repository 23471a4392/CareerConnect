import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, Eye, FileCheck2, Undo2, XCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { buildApplicationsCsv } from '../../services/analyticsService';
import { withdrawApplication } from '../../services/applicationService';
import { Application, ApplicationStatus } from '../../types';
import { downloadTextFile, formatDate, formatDateTime, todayDateString } from '../../utils/format';
import { ApplicationStatusBadge } from '../../components/shared/StatusBadge';
import { ConfirmDialog, EmptyState, Modal, PageHeader } from '../../components/ui';

const PIPELINE_STEPS: ApplicationStatus[] = ['Pending', 'Under Review', 'Shortlisted'];

const STEP_LABELS: Record<string, string> = {
  Pending: 'Applied',
  'Under Review': 'Under Review',
  Shortlisted: 'Shortlisted',
  Accepted: 'Accepted',
  Rejected: 'Rejected',
};

const ApplicationTimeline: React.FC<{ status: ApplicationStatus }> = ({ status }) => {
  const finalStep: 'Accepted' | 'Rejected' = status === 'Rejected' ? 'Rejected' : 'Accepted';
  const steps = [...PIPELINE_STEPS, finalStep];
  const order: Record<ApplicationStatus, number> = {
    Pending: 0,
    'Under Review': 1,
    Shortlisted: 2,
    Accepted: 3,
    Rejected: 3,
  };
  const currentIdx = order[status];

  return (
    <div className="py-2">
      <div className="grid grid-cols-4 gap-1 relative">
        {steps.map((step, idx) => {
          const isReached = idx <= currentIdx;
          const isRejectedFinal = idx === 3 && status === 'Rejected';
          return (
            <div key={step} className="flex flex-col items-center text-center relative">
              {idx > 0 && (
                <div
                  className={`h-0.5 w-full absolute top-3.5 -left-1/2 z-0 ${
                    idx <= currentIdx
                      ? isRejectedFinal
                        ? 'bg-[#A5352E]'
                        : 'bg-emeraldBrand'
                      : 'bg-[#DED8CC] dark:bg-[#2F3A34]'
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center border-2 text-xs font-bold ${
                  isRejectedFinal
                    ? 'bg-[#A5352E] border-[#A5352E] text-white'
                    : isReached
                      ? 'bg-emeraldBrand border-emeraldBrand text-white'
                      : 'bg-white dark:bg-[#181E1B] border-[#CFC8B9] dark:border-[#39453E] text-charcoal-400'
                }`}
              >
                {isRejectedFinal ? (
                  <XCircle className="w-4 h-4" />
                ) : isReached ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  idx + 1
                )}
              </div>
              <span
                className={`text-[11px] font-bold mt-1.5 ${
                  isRejectedFinal
                    ? 'text-[#A5352E]'
                    : isReached
                      ? 'text-charcoal dark:text-[#F4F2EC]'
                      : 'text-charcoal-400'
                }`}
              >
                {STEP_LABELS[step]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SeekerApplications: React.FC = () => {
  const { currentUser, applications, db, toast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id'));
  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null);

  // Strictly scoped to logged-in job seeker
  const myApps = useMemo(
    () => (currentUser ? applications.filter((a) => a.candidateId === currentUser.id) : []),
    [applications, currentUser],
  );

  const selected: Application | null = useMemo(
    () => myApps.find((a) => a.id === selectedId) || null,
    [myApps, selectedId],
  );

  const latestRemarkMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of db.remarks) {
      if (!map[r.applicationId]) map[r.applicationId] = r.text;
    }
    return map;
  }, [db.remarks]);

  const selectedRemarks = useMemo(
    () =>
      selected
        ? db.remarks
            .filter((r) => r.applicationId === selected.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [selected, db.remarks],
  );

  const closeModal = () => {
    setSelectedId(null);
    if (searchParams.has('id')) {
      const next = new URLSearchParams(searchParams);
      next.delete('id');
      setSearchParams(next);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Applications"
        subtitle="Track every role you have applied to — statuses and remarks update automatically from admin reviews."
        actions={
          <>
            {myApps.length > 0 && (
              <button
                type="button"
                className="cc-btn-secondary py-1.5 text-xs"
                onClick={() => {
                  const csv = buildApplicationsCsv(myApps);
                  downloadTextFile(
                    csv,
                    `my-applications-${todayDateString()}.csv`,
                    'text/csv;charset=utf-8;',
                  );
                  toast('success', 'Applications CSV exported', `${myApps.length} application row(s) exported.`);
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
            <Link to="/seeker/jobs" className="cc-btn-primary py-1.5 text-xs">
              Browse More Jobs
            </Link>
          </>
        }
      />

      {myApps.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="w-5 h-5" />}
          title="No applications submitted yet"
          description="Find a role matching your skills and submit your first application to track it here."
          action={
            <Link to="/seeker/jobs" className="cc-btn-primary">
              Explore Jobs
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {myApps.map((app) => {
            const latestNote = latestRemarkMap[app.id];
            return (
              <div key={app.id} className="cc-card p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-charcoal-400">{app.id}</span>
                      <ApplicationStatusBadge status={app.status} />
                    </div>
                    <h3 className="text-base font-extrabold mt-1">{app.jobTitle}</h3>
                    <p className="text-xs text-charcoal-500">
                      {app.companyName} · {app.jobCategory} · Applied {formatDate(app.appliedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {(app.status === 'Pending' || app.status === 'Under Review') && (
                      <button
                        type="button"
                        onClick={() => setWithdrawTarget(app)}
                        className="cc-btn-secondary py-1.5 text-xs text-[#A5352E]"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Withdraw
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedId(app.id)}
                      className="cc-btn-secondary py-1.5 text-xs shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Details
                    </button>
                  </div>
                </div>

                <ApplicationTimeline status={app.status} />

                {latestNote && (
                  <div className="p-2.5 rounded-lg bg-warm-100 dark:bg-[#141916] text-xs text-charcoal-600 dark:text-[#C4CCC7]">
                    <strong className="text-charcoal dark:text-[#F4F2EC]">Admin Remark:</strong>{' '}
                    {latestNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={closeModal}
        title={selected ? `${selected.jobTitle}` : ''}
        subtitle={
          selected ? `${selected.companyName} · Application ID ${selected.id}` : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="p-4 rounded-lg bg-warm-100 dark:bg-[#141916]">
              <ApplicationTimeline status={selected.status} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-500 mt-3 pt-2 border-t border-[#E4DFD4] dark:border-[#2C3530]">
                <span>Applied on {formatDateTime(selected.appliedAt)}</span>
                <Link
                  to={`/seeker/jobs/${selected.jobId}`}
                  className="font-bold text-emeraldBrand hover:underline"
                >
                  Open Job Description →
                </Link>
              </div>
            </div>

            <div>
              <p className="cc-label">Your Cover Letter</p>
              <p className="text-xs sm:text-sm bg-warm-50 dark:bg-[#141916] border border-[#E4DFD4] dark:border-[#2C3530] rounded-lg p-3 leading-relaxed">
                {selected.coverLetter}
              </p>
              {selected.additionalMessage && (
                <p className="text-xs text-charcoal-500 mt-2">
                  <strong>Additional message:</strong> {selected.additionalMessage}
                </p>
              )}
            </div>

            <div>
              <p className="cc-label">Activity Timeline</p>
              <ol className="space-y-2.5 border-l-2 border-emeraldBrand/30 pl-3.5 ml-1">
                {selected.statusHistory.map((entry, idx) => (
                  <li key={`${entry.updatedAt}-${idx}`} className="text-xs">
                    <div className="flex items-center gap-2">
                      <ApplicationStatusBadge status={entry.status} />
                      <span className="text-[10px] text-charcoal-400">
                        {formatDateTime(entry.updatedAt)}
                      </span>
                    </div>
                    <p className="text-charcoal-600 dark:text-[#C4CCC7] mt-1">{entry.note}</p>
                  </li>
                ))}
              </ol>
            </div>

            {selectedRemarks.length > 0 && (
              <div>
                <p className="cc-label">Admin Remarks</p>
                <div className="space-y-2">
                  {selectedRemarks.map((r) => (
                    <div key={r.id} className="p-3 rounded-lg bg-emeraldBrand-50/50 dark:bg-emeraldBrand/10 border border-emeraldBrand-100 dark:border-emeraldBrand/30 text-xs">
                      <p>{r.text}</p>
                      <p className="text-[10px] text-charcoal-400 mt-1">
                        {r.authorName} · {formatDateTime(r.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={() => {
          if (!currentUser || !withdrawTarget) return;
          try {
            withdrawApplication(currentUser.id, withdrawTarget.id);
            if (selectedId === withdrawTarget.id) closeModal();
            toast(
              'info',
              'Application withdrawn',
              `${withdrawTarget.jobTitle} has been withdrawn and the administrator was notified.`,
            );
          } catch (err) {
            toast('error', err instanceof Error ? err.message : 'Could not withdraw application.');
          } finally {
            setWithdrawTarget(null);
          }
        }}
        title="Withdraw Application?"
        description={`Withdraw your application for "${withdrawTarget?.jobTitle}" (${withdrawTarget?.id})? You can re-apply later if the role is still active before its deadline.`}
        confirmLabel="Withdraw Application"
      />
    </div>
  );
};
