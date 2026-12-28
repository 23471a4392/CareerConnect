import { describe, expect, it } from 'vitest';
import {
  getScannableApplyUrlStatus,
  hasErrors,
  isValidEmail,
  isValidOptionalUrl,
  isValidPhone,
  validatePasswordStrength,
} from '../utils/validation';

describe('validation utilities', () => {
  it('validates email addresses', () => {
    expect(isValidEmail('ananya.sharma@careerconnect.local')).toBe(true);
    expect(isValidEmail('  dev@company.co.in  ')).toBe(true);
    expect(isValidEmail('missing-at.com')).toBe(false);
    expect(isValidEmail('a@b.c')).toBe(false);
  });

  it('validates phone numbers with country codes and formatting', () => {
    expect(isValidPhone('+91 98450 11223')).toBe(true);
    expect(isValidPhone('9876543210')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(isValidPhone('12345678901234567')).toBe(false);
  });

  it('validates optional HTTP/HTTPS URLs', () => {
    expect(isValidOptionalUrl('')).toBe(true);
    expect(isValidOptionalUrl('https://github.com/careerconnect')).toBe(true);
    expect(isValidOptionalUrl('javascript:alert(1)')).toBe(false);
    expect(isValidOptionalUrl('ftp://files.example')).toBe(false);
    expect(isValidOptionalUrl('not a url')).toBe(false);
  });

  it('enforces password strength rules', () => {
    expect(validatePasswordStrength('short1')).toContain('8 characters');
    expect(validatePasswordStrength('onlyletters')).toContain('letters and numbers');
    expect(validatePasswordStrength('123456789')).toContain('letters and numbers');
    expect(validatePasswordStrength('StrongPass1')).toBeNull();
  });

  it('filters non-scannable QR URLs accurately', () => {
    expect(getScannableApplyUrlStatus('').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('http://localhost:5173/jobs/1').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('http://127.0.0.1:5173/jobs/1').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('http://0.0.0.0:5173/jobs/1').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('http://[::1]:5173/jobs/1').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('https://jobs.example/role').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('https://example.org/apply').scannable).toBe(false);
    expect(getScannableApplyUrlStatus('https://example.net/apply').scannable).toBe(false);

    const lan = getScannableApplyUrlStatus('http://10.196.75.12:5173/jobs/CC-JOB-2026-1001');
    expect(lan.scannable).toBe(true);
    expect(lan.isLan).toBe(true);

    const pub = getScannableApplyUrlStatus('https://careers.acme.in/jobs/42');
    expect(pub.scannable).toBe(true);
    expect(pub.isLan).toBe(false);
    expect(hasErrors({})).toBe(false);
    expect(hasErrors({ email: 'required' })).toBe(true);
  });
});
