import { EXPERIENCE_LEVELS, JOB_CATEGORIES, JOB_TYPES, WORK_MODES } from '../constants';
import { JobInput } from '../services/jobService';
import { ExperienceLevel, JobCategory, JobType, WorkMode } from '../types';
import { isValidOptionalUrl } from './validation';

export const REQUIRED_JOB_CSV_HEADERS = [
  'title',
  'companyName',
  'category',
  'jobType',
  'workMode',
  'location',
  'salary',
  'qualification',
  'experienceRequired',
  'openings',
  'deadline',
  'requiredSkills',
  'description',
] as const;

export const OPTIONAL_JOB_CSV_HEADERS = [
  'applicationUrl',
  'additionalInstructions',
] as const;

export interface CsvRowError {
  rowNumber: number; // 1-based CSV line/row number (header is row 1)
  message: string;
}

export interface JobsImportParseResult {
  validRows: JobInput[];
  errors: CsvRowError[];
  missingHeaders: string[];
}

export const JOBS_IMPORT_TEMPLATE_CSV = [
  [...REQUIRED_JOB_CSV_HEADERS, ...OPTIONAL_JOB_CSV_HEADERS].join(','),
  '"Junior Backend Engineer","NovaGrid Labs","Software Development","Full-Time","Hybrid","Bengaluru, KA","8-12 LPA","B.Tech / B.E.","Junior (1-3 yrs)",3,"2027-06-30","Node.js; TypeScript; PostgreSQL","Build reliable REST APIs, database migrations, and internal recruitment workflow tooling for our platform team.","","Share GitHub profile if available."',
  '"Data Analytics Intern","MetricFlow Systems","Data Analytics","Internship","Remote","Hyderabad, TS","25,000 / month","Any Graduate","Fresher (0-1 yrs)",2,"2027-05-15","SQL; Python; Power BI","Support dashboard creation, funnel cohort reporting, and weekly executive data audits across live product streams.","",""',
].join('\n');

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes (""),
 * embedded commas, and CRLF/LF newlines.
 */
export function parseCsvRows(rawCsv: string): string[][] {
  const input = rawCsv.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0));
}

function matchEnum<T extends string>(value: string, allowed: readonly T[]): T | undefined {
  const needle = value.trim().toLowerCase();
  return allowed.find((item) => item.toLowerCase() === needle);
}

function splitSkills(raw: string): string[] {
  const separator = raw.includes(';') ? ';' : raw.includes('|') ? '|' : ',';
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const part of raw.split(separator)) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      skills.push(cleaned);
    }
  }
  return skills;
}

export function parseJobsImportCsv(rawCsv: string): JobsImportParseResult {
  const rows = parseCsvRows(rawCsv);
  if (rows.length === 0) {
    return {
      validRows: [],
      errors: [{ rowNumber: 1, message: 'CSV file is empty.' }],
      missingHeaders: [...REQUIRED_JOB_CSV_HEADERS],
    };
  }

  const headerIndex = new Map<string, number>();
  rows[0].forEach((h, idx) => {
    headerIndex.set(h.trim().toLowerCase(), idx);
  });

  const missingHeaders = REQUIRED_JOB_CSV_HEADERS.filter(
    (h) => !headerIndex.has(h.toLowerCase()),
  );
  if (missingHeaders.length > 0) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          message: `Missing required column(s): ${missingHeaders.join(', ')}`,
        },
      ],
      missingHeaders: [...missingHeaders],
    };
  }

  const getCell = (row: string[], name: string): string => {
    const idx = headerIndex.get(name.toLowerCase());
    if (idx === undefined) return '';
    return (row[idx] ?? '').trim();
  };

  const validRows: JobInput[] = [];
  const errors: CsvRowError[] = [];

  for (let i = 1; i < rows.length; i++) {
    const rowNumber = i + 1;
    const row = rows[i];
    const rowErrors: string[] = [];

    const title = getCell(row, 'title');
    const companyName = getCell(row, 'companyName');
    const categoryRaw = getCell(row, 'category');
    const jobTypeRaw = getCell(row, 'jobType');
    const workModeRaw = getCell(row, 'workMode');
    const location = getCell(row, 'location');
    const salary = getCell(row, 'salary');
    const qualification = getCell(row, 'qualification');
    const experienceRaw = getCell(row, 'experienceRequired');
    const openingsRaw = getCell(row, 'openings');
    const deadline = getCell(row, 'deadline');
    const requiredSkills = splitSkills(getCell(row, 'requiredSkills'));
    const description = getCell(row, 'description');
    const applicationUrl = getCell(row, 'applicationUrl');
    const additionalInstructions = getCell(row, 'additionalInstructions');

    const category = matchEnum<JobCategory>(categoryRaw, JOB_CATEGORIES);
    const jobType = matchEnum<JobType>(jobTypeRaw, JOB_TYPES);
    const workMode = matchEnum<WorkMode>(workModeRaw, WORK_MODES);
    const experienceRequired = matchEnum<ExperienceLevel>(experienceRaw, EXPERIENCE_LEVELS);
    const openings = Number(openingsRaw);

    if (title.length < 3) rowErrors.push('title must be at least 3 characters');
    if (companyName.length < 2) rowErrors.push('companyName is required');
    if (!category) rowErrors.push(`invalid category "${categoryRaw}"`);
    if (!jobType) rowErrors.push(`invalid jobType "${jobTypeRaw}"`);
    if (!workMode) rowErrors.push(`invalid workMode "${workModeRaw}"`);
    if (!location) rowErrors.push('location is required');
    if (!salary) rowErrors.push('salary is required');
    if (!qualification) rowErrors.push('qualification is required');
    if (!experienceRequired) rowErrors.push(`invalid experienceRequired "${experienceRaw}"`);
    if (!Number.isFinite(openings) || openings < 1) rowErrors.push('openings must be >= 1');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) rowErrors.push('deadline must use YYYY-MM-DD');
    if (requiredSkills.length === 0) rowErrors.push('at least one required skill is needed');
    if (description.length < 20) rowErrors.push('description must be at least 20 characters');
    if (applicationUrl && !isValidOptionalUrl(applicationUrl)) {
      rowErrors.push('applicationUrl must start with http:// or https://');
    }

    if (rowErrors.length > 0) {
      errors.push({ rowNumber, message: rowErrors.join('; ') });
      continue;
    }

    validRows.push({
      title,
      companyName,
      category: category!,
      jobType: jobType!,
      workMode: workMode!,
      location,
      salary,
      qualification,
      experienceRequired: experienceRequired!,
      openings: Math.round(openings),
      deadline,
      requiredSkills,
      description,
      applicationUrl,
      additionalInstructions,
      status: 'Inactive',
    });
  }

  return { validRows, errors, missingHeaders: [] };
}
