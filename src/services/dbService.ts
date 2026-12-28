import { createSeedDatabase } from '../data/seed';
import { readDatabase, writeDatabase } from '../data/storage';
import { DatabaseSchema, PublicUser, User } from '../types';
import { isDeadlinePassed } from '../utils/format';

export function getOriginUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost:5173';
}

export function stripUserSecrets(user: User): PublicUser {
  const { passwordHash: _hash, passwordSalt: _salt, ...pub } = user;
  return pub;
}

/**
 * Loads the persisted database, initializing with realistic seed data on first run.
 * Also automatically transitions past-deadline Active jobs to Expired when enabled.
 */
export function ensureDatabase(): DatabaseSchema {
  let db = readDatabase();
  let mutated = false;

  if (!db) {
    db = createSeedDatabase(getOriginUrl());
    mutated = true;
  }

  // Ensure defensive defaults if older backup loaded
  if (!db.remarks) {
    db.remarks = [];
    mutated = true;
  }
  if (!db.contactInquiries) {
    db.contactInquiries = [];
    mutated = true;
  }
  if (!db.adminPreferences) {
    db.adminPreferences = {
      jobAlerts: true,
      applicationUpdates: true,
      deadlineReminders: true,
      newCandidateAlerts: true,
    };
    mutated = true;
  }

  if (db.settings?.autoExpireJobs) {
    for (const job of db.jobs) {
      if (job.status === 'Active' && isDeadlinePassed(job.deadline)) {
        job.status = 'Expired';
        job.updatedAt = new Date().toISOString();
        mutated = true;
      }
    }
  }

  if (mutated) {
    writeDatabase(db);
  }
  return db;
}

export function mutateDatabase<T>(fn: (db: DatabaseSchema) => T): T {
  const db = ensureDatabase();
  const result = fn(db);
  writeDatabase(db);
  return result;
}

export function assertAdmin(db: DatabaseSchema, actorUserId: string): User {
  const actor = db.users.find((u) => u.id === actorUserId);
  if (!actor || !actor.isActive || actor.role !== 'admin') {
    throw new Error('Administrator privileges are required to perform this action.');
  }
  return actor;
}

export function assertJobSeeker(db: DatabaseSchema, actorUserId: string): User {
  const actor = db.users.find((u) => u.id === actorUserId);
  if (!actor || !actor.isActive || actor.role !== 'job_seeker') {
    throw new Error('An active Job Seeker account is required to perform this action.');
  }
  return actor;
}
