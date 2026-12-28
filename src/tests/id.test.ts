import { describe, expect, it } from 'vitest';
import {
  generateApplicationId,
  generateEntityId,
  generateJobId,
  randomHex,
} from '../utils/id';

describe('ID generators', () => {
  it('generates uppercase hex strings of requested length', () => {
    const token = randomHex(6);
    expect(token).toMatch(/^[0-9A-F]{6}$/);
  });

  it('creates unique formatted job and application IDs', () => {
    const fixedDate = new Date('2026-08-15T00:00:00.000Z');
    const jobs = new Set<string>();
    const apps = new Set<string>();

    for (let i = 0; i < 40; i++) {
      const jobId = generateJobId(jobs, fixedDate);
      const appId = generateApplicationId(apps, fixedDate);
      expect(jobId).toMatch(/^CC-JOB-2026-[0-9A-F]{4}$/);
      expect(appId).toMatch(/^CC-APP-2026-[0-9A-F]{4}$/);
      expect(jobs.has(jobId)).toBe(false);
      expect(apps.has(appId)).toBe(false);
      jobs.add(jobId);
      apps.add(appId);
    }
  });

  it('prefixes custom entity IDs cleanly', () => {
    const id = generateEntityId('INT');
    expect(id).toMatch(/^INT-[0-9A-Z]+-[0-9A-F]{4}$/);
  });
});
