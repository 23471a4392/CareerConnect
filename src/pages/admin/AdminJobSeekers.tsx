import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Download,
  Eye,
  FileText,
  MessageSquare,
  Power,
  Search,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { QUALIFICATIONS } from '../../constants';
import { useApp } from '../../context/AppContext';
import { toggleUserActiveStatus } from '../../services/authService';
import { buildSeekersCsv } from '../../services/analyticsService';
import { getAllSeekersWithUsers, setSeekerVerification } from '../../services/profileService';
import { downloadTextFile, formatDate, todayDateString } from '../../utils/format';
import { ResumePreviewModal } from '../../components/shared/ResumePreviewModal';
import { triggerResumeDownload } from '../../utils/resumeDownload';
import { ApplicationStatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/shared/Pagination';
import { Avatar, ConfirmDialog, EmptyState, Modal, PageHeader } from '../../components/ui';

const SEEKERS_PAGE_SIZE = 8;

export const AdminJobSeekers: React.FC = () => {
  const { currentUser, usersPublic, db, applications, toast } = useApp();

  const [search, setSearch] = useState('');
  const [qualification, setQualification] = useState('All');
  const [skillFilter, setSkillFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [toggleTarget, setToggleTarget] = useState<{ id: string; name: string; nextActive: boolean } | null>(null);
  const [page, setPage] = useState(1);

  const seekers = useMemo(() => {
    void usersPublic;
    void db.profiles;
    void applications;
    return getAllSeekersWithUsers();
  }, [usersPublic, db.profiles, applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sk = skillFilter.trim().toLowerCase();
    return seekers.filter((s) => {
      if (statusFilter === 'active' && !s.isActive) return false;
      if (statusFilter === 'inactive' && s.isActive) return false;
      if (qualification !== 'All' && s.profile?.qualification !== qualification) return false;
      if (sk && !s.profile?.skills.some((item) => item.toLowerCase().includes(sk))) return false;
      if (q) {
        const hay = `${s.fullName} ${s.email} ${s.phone} ${s.profile?.location || ''} ${s.profile?.preferredCategories.join(' ') || ''} ${s.profile?.skills.join(' ') || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [seekers, search, qualification, skillFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / SEEKERS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedSeekers = useMemo(
    () => filtered.slice((safePage - 1) * SEEKERS_PAGE_SIZE, safePage * SEEKERS_PAGE_SIZE),
    [filtered, safePage],
  );

  const selectedSeeker = useMemo(
    () => seekers.find((s) => s.id === selectedId) || null,
    [seekers, selectedId],
  );

  const selectedHistory = useMemo(
    () => (selectedId ? applications.filter((a) => a.candidateId === selectedId) : []),
    [applications, selectedId],
  );

  const handleConfirmToggle = () => {
    if (!currentUser || !toggleTarget) return;
    toggleUserActiveStatus(currentUser.id, toggleTarget.id, toggleTarget.nextActive);
    toast(
      'success',
      toggleTarget.nextActive ? 'Account activated' : 'Account deactivated',
      `${toggleTarget.name} is now ${toggleTarget.nextActive ? 'active' : 'deactivated'}.`,
    );
    setToggleTarget(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Job Seekers"
        subtitle={`${filtered.length} of ${seekers.length} registered candidates · Search by skills, qualification, or export directory CSV`}
        actions={
          <button
            type="button"
            className="cc-btn-secondary py-1.5 text-xs"
            onClick={() => {
              const csv = buildSeekersCsv(filtered);
              downloadTextFile(
                csv,
                `careerconnect-candidates-${todayDateString()}.csv`,
                'text/csv;charset=utf-8;',
              );
              toast('success', 'Candidates CSV exported', `${filtered.length} candidate row(s) exported.`);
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
            placeholder="Search name, email, location, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="cc-input lg:col-span-3"
          value={qualification}
          onChange={(e) => setQualification(e.target.value)}
          aria-label="Filter by qualification"
        >
          <option value="All">All Qualifications</option>
          {QUALIFICATIONS.map((q) => (
            <option key={q} value={q}>{q}</option>
          ))}
        </select>
        <input
          className="cc-input lg:col-span-3"
          placeholder="Filter by skill (e.g. Python, SQL)"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
        />
        <select
          className="cc-input lg:col-span-2"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          aria-label="Filter by account status"
        >
          <option value="all">All Accounts</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No candidates found"
          description="Try broadening your skill or qualification filter."
        />
      ) : (
        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr>
                  <th className="cc-table-th">Candidate</th>
                  <th className="cc-table-th">Qualification</th>
                  <th className="cc-table-th">Skills</th>
                  <th className="cc-table-th">Preferred Categories</th>
                  <th className="cc-table-th">Apps</th>
                  <th className="cc-table-th">Status</th>
                  <th className="cc-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedSeekers.map((s) => (
                  <tr key={s.id} className="hover:bg-warm-50 dark:hover:bg-[#1D2420]">
                    <td className="cc-table-td">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={s.fullName} blobId={s.profile?.photoBlobId} size="sm" />
                        <div className="min-w-0">
                          <p className="font-bold text-xs sm:text-sm truncate flex items-center gap-1">
                            <span className="truncate">{s.fullName}</span>
                            {s.profile?.isVerified && (
                              <BadgeCheck
                                className="w-3.5 h-3.5 text-emeraldBrand shrink-0"
                                aria-label="Verified candidate"
                              />
                            )}
                          </p>
                          <p className="text-[11px] text-charcoal-500 truncate">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="cc-table-td text-xs">
                      <p className="font-semibold">{s.profile?.qualification || '—'}</p>
                      <p className="text-[11px] text-charcoal-500">{s.profile?.location || '—'}</p>
                    </td>
                    <td className="cc-table-td">
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {(s.profile?.skills || []).slice(0, 3).map((sk) => (
                          <span key={sk} className="px-1.5 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-[10px] font-semibold">
                            {sk}
                          </span>
                        ))}
                        {(s.profile?.skills.length || 0) > 3 && (
                          <span className="text-[10px] text-charcoal-400">
                            +{(s.profile?.skills.length || 0) - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="cc-table-td text-xs">
                      {(s.profile?.preferredCategories || []).slice(0, 2).join(', ') || '—'}
                    </td>
                    <td className="cc-table-td text-xs tabular-nums">
                      <strong>{s.applicationsCount}</strong>
                      {s.acceptedCount > 0 && (
                        <span className="text-emeraldBrand ml-1">({s.acceptedCount} accepted)</span>
                      )}
                    </td>
                    <td className="cc-table-td">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                          s.isActive
                            ? 'bg-emeraldBrand-50 text-emeraldBrand-700 border-emeraldBrand-200 dark:bg-emeraldBrand/20 dark:text-[#7FD5B3]'
                            : 'bg-[#F8EAE9] text-[#8F302B] border-[#E8C8C6]'
                        }`}
                      >
                        {s.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="cc-table-td">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedId(s.id)}
                          className="p-1.5 rounded hover:bg-warm-200 dark:hover:bg-[#2A332E]"
                          title="View Candidate Profile"
                          aria-label="View Candidate Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setToggleTarget({
                              id: s.id,
                              name: s.fullName,
                              nextActive: !s.isActive,
                            })
                          }
                          className={`p-1.5 rounded ${
                            s.isActive
                              ? 'text-terracotta hover:bg-terracotta-50'
                              : 'text-emeraldBrand hover:bg-emeraldBrand-50'
                          }`}
                          title={s.isActive ? 'Deactivate Account' : 'Activate Account'}
                          aria-label={s.isActive ? 'Deactivate Account' : 'Activate Account'}
                        >
                          <Power className="w-4 h-4" />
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
              pageSize={SEEKERS_PAGE_SIZE}
              totalItems={filtered.length}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Candidate Profile & History Modal */}
      <Modal
        open={Boolean(selectedSeeker)}
        onClose={() => setSelectedId(null)}
        title={selectedSeeker?.fullName || ''}
        subtitle={selectedSeeker ? `${selectedSeeker.email} · Joined ${formatDate(selectedSeeker.createdAt)}` : ''}
        maxWidthClass="max-w-3xl"
        footer={
          selectedSeeker && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) return;
                  const next = !selectedSeeker.profile?.isVerified;
                  setSeekerVerification(currentUser.id, selectedSeeker.id, next);
                  toast(
                    'success',
                    next ? 'Candidate verified' : 'Verification removed',
                    next
                      ? `${selectedSeeker.fullName} received a Verified badge notification.`
                      : `Verified badge removed from ${selectedSeeker.fullName}.`,
                  );
                }}
                className={selectedSeeker.profile?.isVerified ? 'cc-btn-secondary' : 'cc-btn-primary'}
              >
                <BadgeCheck className="w-4 h-4" />
                {selectedSeeker.profile?.isVerified ? 'Remove Verification' : 'Verify Profile'}
              </button>
              <Link
                to={`/admin/messages?userId=${selectedSeeker.id}`}
                onClick={() => setSelectedId(null)}
                className="cc-btn-secondary"
              >
                <MessageSquare className="w-4 h-4" />
                Message Candidate
              </Link>
            </>
          )
        }
      >
        {selectedSeeker && (
          <div className="space-y-5 text-xs sm:text-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-warm-100 dark:bg-[#141916]">
              <div className="flex items-center gap-3">
                <Avatar name={selectedSeeker.fullName} blobId={selectedSeeker.profile?.photoBlobId} size="lg" />
                <div>
                  <p className="font-bold">{selectedSeeker.profile?.headline || 'Job Seeker'}</p>
                  <p className="text-xs text-charcoal-500">
                    {selectedSeeker.profile?.qualification}
                    {selectedSeeker.profile?.collegeName ? ` · ${selectedSeeker.profile.collegeName}` : ''}
                  </p>
                  <p className="text-xs text-charcoal-500">
                    {selectedSeeker.phone} · {selectedSeeker.profile?.location} · {selectedSeeker.profile?.experienceLevel}
                  </p>
                </div>
              </div>
              {selectedSeeker.profile?.resume && (
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setResumeOpen(true)}
                    className="cc-btn-secondary py-1.5 text-xs"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    View Resume
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await triggerResumeDownload(
                        selectedSeeker.profile?.resume,
                        selectedSeeker.profile,
                      );
                      toast(ok ? 'success' : 'error', ok ? 'Resume downloaded' : 'File unavailable');
                    }}
                    className="cc-btn-secondary py-1.5 px-2.5"
                    aria-label="Download Resume"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {selectedSeeker.profile?.bio && (
              <p className="text-xs text-charcoal-600 dark:text-[#C4CCC7] leading-relaxed">
                {selectedSeeker.profile.bio}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="cc-label">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedSeeker.profile?.skills || []).map((sk) => (
                    <span key={sk} className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] text-xs font-semibold">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="cc-label">Preferred Categories</p>
                <p className="text-xs font-medium">
                  {(selectedSeeker.profile?.preferredCategories || []).join(', ') || '—'}
                </p>
                <div className="flex gap-3 mt-2 text-xs">
                  {selectedSeeker.profile?.linkedinUrl && (
                    <a href={selectedSeeker.profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-emeraldBrand underline">LinkedIn</a>
                  )}
                  {selectedSeeker.profile?.githubUrl && (
                    <a href={selectedSeeker.profile.githubUrl} target="_blank" rel="noopener noreferrer" className="text-emeraldBrand underline">GitHub</a>
                  )}
                  {selectedSeeker.profile?.portfolioUrl && (
                    <a href={selectedSeeker.profile.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-emeraldBrand underline">Portfolio</a>
                  )}
                </div>
              </div>
            </div>

            <div>
              <p className="cc-label">Application History ({selectedHistory.length})</p>
              {selectedHistory.length === 0 ? (
                <p className="text-xs text-charcoal-500">This candidate has not applied to any roles yet.</p>
              ) : (
                <div className="divide-y divide-[#EFEBE2] dark:divide-[#242D28] border border-[#E4DFD4] dark:border-[#2C3530] rounded-lg overflow-hidden">
                  {selectedHistory.map((app) => (
                    <div key={app.id} className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-[#181E1B]">
                      <div className="min-w-0">
                        <p className="font-bold text-xs truncate">{app.jobTitle}</p>
                        <p className="text-[11px] text-charcoal-500">
                          {app.companyName} · <span className="font-mono">{app.id}</span> · {formatDate(app.appliedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <ApplicationStatusBadge status={app.status} />
                        <Link
                          to={`/admin/applications?id=${app.id}`}
                          className="text-xs font-bold text-emeraldBrand hover:underline"
                          onClick={() => setSelectedId(null)}
                        >
                          Open
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ResumePreviewModal
        open={resumeOpen}
        onClose={() => setResumeOpen(false)}
        resume={selectedSeeker?.profile?.resume}
        profile={selectedSeeker?.profile}
        candidateName={selectedSeeker?.fullName || ''}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggle}
        title={toggleTarget?.nextActive ? 'Activate Account?' : 'Deactivate Account?'}
        description={
          toggleTarget?.nextActive
            ? `Allow ${toggleTarget.name} to sign in and apply for jobs again.`
            : `${toggleTarget?.name} will be blocked from signing in until reactivated.`
        }
        confirmLabel={toggleTarget?.nextActive ? 'Activate' : 'Deactivate'}
        danger={!toggleTarget?.nextActive}
      />
    </div>
  );
};
