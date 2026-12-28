import React, { useMemo, useState } from 'react';
import { Download, History, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { buildAuditLogsCsv, getAuditLogs } from '../../services/auditService';
import { AuditAction } from '../../types';
import { downloadTextFile, formatDateTime, todayDateString } from '../../utils/format';
import { Pagination } from '../../components/shared/Pagination';
import { EmptyState, PageHeader } from '../../components/ui';

const AUDIT_PAGE_SIZE = 10;

const ACTION_LABELS: Record<AuditAction, string> = {
  job_created: 'Job Posted',
  job_updated: 'Job Updated',
  job_cloned: 'Job Cloned',
  job_status_changed: 'Job Status Changed',
  job_deleted: 'Job Deleted',
  application_status_changed: 'Application Status',
  application_remark_added: 'Admin Remark',
  user_status_changed: 'Account Status',
};

export const AdminAuditLogs: React.FC = () => {
  const { db, toast } = useApp();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditAction | 'all'>('all');
  const [targetFilter, setTargetFilter] = useState<'all' | 'job' | 'application' | 'user'>('all');
  const [page, setPage] = useState(1);

  const logs = useMemo(() => {
    void db.auditLogs;
    return getAuditLogs();
  }, [db.auditLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (actionFilter !== 'all' && entry.action !== actionFilter) return false;
      if (targetFilter !== 'all' && entry.targetType !== targetFilter) return false;
      if (q) {
        const hay = `${entry.id} ${entry.actorName} ${entry.targetId} ${entry.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, actionFilter, targetFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / AUDIT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = useMemo(
    () => filtered.slice((safePage - 1) * AUDIT_PAGE_SIZE, safePage * AUDIT_PAGE_SIZE),
    [filtered, safePage],
  );

  const getTargetPath = (targetType: 'job' | 'application' | 'user', targetId: string) => {
    if (targetType === 'application') return `/admin/applications?id=${targetId}`;
    if (targetType === 'job') return `/admin/jobs/${targetId}/edit`;
    return '/admin/seekers';
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Activity Audit Logs"
        subtitle="Chronological trail of administrative job, application, and account actions recorded in this browser."
        actions={
          <button
            type="button"
            disabled={filtered.length === 0}
            className="cc-btn-secondary py-1.5 text-xs"
            onClick={() => {
              downloadTextFile(
                buildAuditLogsCsv(filtered),
                `careerconnect-audit-logs-${todayDateString()}.csv`,
                'text/csv;charset=utf-8;',
              );
              toast('success', 'Audit log CSV exported', `${filtered.length} entry rows exported.`);
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        }
      />

      <div className="cc-card p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="cc-input pl-9"
            placeholder="Search summary, actor, or target ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="cc-input"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as AuditAction | 'all')}
          aria-label="Filter by action"
        >
          <option value="all">All Actions</option>
          {(Object.keys(ACTION_LABELS) as AuditAction[]).map((key) => (
            <option key={key} value={key}>
              {ACTION_LABELS[key]}
            </option>
          ))}
        </select>
        <select
          className="cc-input"
          value={targetFilter}
          onChange={(e) => setTargetFilter(e.target.value as 'all' | 'job' | 'application' | 'user')}
          aria-label="Filter by target type"
        >
          <option value="all">All Targets</option>
          <option value="job">Jobs</option>
          <option value="application">Applications</option>
          <option value="user">Users</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<History className="w-5 h-5" />}
          title="No audit events recorded yet"
          description="Admin actions such as posting jobs, cloning drafts, changing statuses, or activating/deactivating accounts will appear here automatically."
        />
      ) : (
        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr>
                  <th className="cc-table-th">Timestamp</th>
                  <th className="cc-table-th">Action</th>
                  <th className="cc-table-th">Actor</th>
                  <th className="cc-table-th">Target</th>
                  <th className="cc-table-th">Summary</th>
                </tr>
              </thead>
              <tbody>
                {pagedLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-warm-50 dark:hover:bg-[#1D2420]">
                    <td className="cc-table-td text-xs whitespace-nowrap">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="cc-table-td">
                      <span className="inline-flex px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] text-[11px] font-bold whitespace-nowrap">
                        {ACTION_LABELS[entry.action]}
                      </span>
                    </td>
                    <td className="cc-table-td text-xs font-semibold whitespace-nowrap">
                      {entry.actorName}
                    </td>
                    <td className="cc-table-td font-mono text-[11px] whitespace-nowrap">
                      <span className="uppercase text-charcoal-400 mr-1">{entry.targetType}:</span>
                      {entry.action === 'job_deleted' ? (
                        entry.targetId
                      ) : (
                        <Link
                          to={getTargetPath(entry.targetType, entry.targetId)}
                          className="text-emeraldBrand hover:underline"
                        >
                          {entry.targetId}
                        </Link>
                      )}
                    </td>
                    <td className="cc-table-td text-xs text-charcoal-600 dark:text-[#C4CCC7]">
                      {entry.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3 border-t border-[#EFEBE2] dark:border-[#242D28]">
            <Pagination
              page={safePage}
              pageSize={AUDIT_PAGE_SIZE}
              totalItems={filtered.length}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </div>
  );
};
