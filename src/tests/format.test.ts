import { describe, expect, it } from 'vitest';
import {
  daysUntil,
  escapeCsvCell,
  formatFileSize,
  getInitials,
  isDeadlinePassed,
  parseSalaryToAnnualInr,
  parseSkillsInput,
  sanitizeFileName,
  shiftDateDays,
} from '../utils/format';

describe('format utilities', () => {
  it('parses LPA, monthly stipend, and USD salary formats', () => {
    expect(parseSalaryToAnnualInr('₹10 - 14 LPA')).toBe(1000000);
    expect(parseSalaryToAnnualInr('₹35,000 / month')).toBe(420000);
    expect(parseSalaryToAnnualInr('$80k/yr')).toBe(6720000);
    expect(parseSalaryToAnnualInr('Negotiable')).toBe(0);
  });

  it('escapes CSV cells with commas, quotes, or newlines', () => {
    expect(escapeCsvCell('Simple')).toBe('Simple');
    expect(escapeCsvCell('Bengaluru, Karnataka')).toBe('"Bengaluru, Karnataka"');
    expect(escapeCsvCell('Role "Lead"')).toBe('"Role ""Lead"""');
    expect(escapeCsvCell(null)).toBe('');
  });

  it('deduplicates skills case-insensitively and preserves order', () => {
    expect(parseSkillsInput('React, TypeScript\nreact, SQL, , sql')).toEqual([
      'React',
      'TypeScript',
      'SQL',
    ]);
  });

  it('formats file sizes, initials, and sanitized filenames', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.00 MB');
    expect(getInitials('Ananya Sharma')).toBe('AS');
    expect(getInitials('CareerConnect')).toBe('CA');
    expect(sanitizeFileName('Northstar FinTech / Lead Dev!')).toBe('Northstar-FinTech-Lead-Dev');
  });

  it('computes deadline differences accurately', () => {
    const future = shiftDateDays(5);
    const past = shiftDateDays(-2);
    expect(daysUntil(future)).toBe(5);
    expect(isDeadlinePassed(future)).toBe(false);
    expect(isDeadlinePassed(past)).toBe(true);
  });
});
