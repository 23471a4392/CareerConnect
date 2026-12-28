import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_HINT_PW } from '../constants';
import { clearMemoryStorageForTests } from '../data/storage';
import { getAuditLogs } from '../services/auditService';
import { signIn } from '../services/authService';
import { ensureDatabase } from '../services/dbService';
import { importJobsBatch } from '../services/jobService';
import {
  JOBS_IMPORT_TEMPLATE_CSV,
  parseCsvRows,
  parseJobsImportCsv,
} from '../utils/csvImport';

describe('CSV job importer', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    ensureDatabase();
  });

  it('parses quoted commas, escaped quotes, and CRLF newlines', () => {
    const rows = parseCsvRows('title,note\r\n"Dev, ""Full-Stack""","Line 1"\r\n\r\n');
    expect(rows).toEqual([
      ['title', 'note'],
      ['Dev, "Full-Stack"', 'Line 1'],
    ]);
  });

  it('validates the built-in sample template cleanly', () => {
    const parsed = parseJobsImportCsv(JOBS_IMPORT_TEMPLATE_CSV);
    expect(parsed.missingHeaders).toEqual([]);
    expect(parsed.errors).toEqual([]);
    expect(parsed.validRows).toHaveLength(2);
    expect(parsed.validRows[0].requiredSkills).toEqual(['Node.js', 'TypeScript', 'PostgreSQL']);
    expect(parsed.validRows[0].status).toBe('Inactive');
  });

  it('reports missing headers and row-level validation errors without crashing', () => {
    const missing = parseJobsImportCsv('title,companyName\nEngineer,Acme');
    expect(missing.validRows).toEqual([]);
    expect(missing.missingHeaders.length).toBeGreaterThan(0);

    const mixed = [
      'title,companyName,category,jobType,workMode,location,salary,qualification,experienceRequired,openings,deadline,requiredSkills,description,applicationUrl',
      '"Bad Row","Acme","UnknownCat","Full-Time","Remote","Bengaluru","10 LPA","B.Tech","Fresher (0-1 yrs)",0,"bad-date","","too short","ftp://bad"',
      '"Good QA Engineer","Acme Labs","software development","full-time","remote","Pune, MH","7-9 LPA","B.Tech / B.E.","Junior (1-3 yrs)",2,"2027-07-01","Playwright; TypeScript","Write automated regression tests across frontend flows and API integration suites.","https://example.org/apply"',
    ].join('\n');

    const result = parseJobsImportCsv(mixed);
    expect(result.validRows).toHaveLength(1);
    expect(result.validRows[0].category).toBe('Software Development');
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].rowNumber).toBe(2);
  });

  it('imports valid rows as Inactive Pending Review drafts with posters and audit logs', () => {
    const admin = signIn({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_HINT_PW,
      expectedRole: 'admin',
    });
    const parsed = parseJobsImportCsv(JOBS_IMPORT_TEMPLATE_CSV);
    const { created, posters } = importJobsBatch(admin.id, parsed.validRows);

    expect(created).toHaveLength(2);
    expect(posters).toHaveLength(2);
    expect(created[0].id).not.toBe(created[1].id);
    expect(created.every((j) => j.status === 'Inactive')).toBe(true);
    expect(created.every((j) => j.approvalStatus === 'Pending Review')).toBe(true);

    const logs = getAuditLogs();
    expect(logs.some((l) => l.action === 'job_created' && l.targetId === created[0].id)).toBe(true);
    expect(logs.some((l) => l.action === 'job_created' && l.targetId === created[1].id)).toBe(true);
  });
});
