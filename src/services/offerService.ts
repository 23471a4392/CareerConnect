import { JobOffer } from '../types';
import { escapeCsvCell } from '../utils/format';
import { generateEntityId } from '../utils/id';
import { assertAdmin, assertJobSeeker, ensureDatabase, mutateDatabase } from './dbService';
import { appendNotification, notifyAdmins } from './notificationService';

export interface CreateOfferInput {
  applicationId: string;
  compensation: string;
  startDate: string;
  expiryDate: string;
  notes?: string;
  sendImmediately?: boolean;
}

export function getAllOffers(): JobOffer[] {
  const db = ensureDatabase();
  return [...(db.offers || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getOffersForCandidate(candidateId: string): JobOffer[] {
  return getAllOffers().filter((o) => o.candidateId === candidateId && o.status !== 'Draft');
}

export function createOffer(adminUserId: string, input: CreateOfferInput): JobOffer {
  if (!input.compensation.trim()) throw new Error('Compensation package is required.');
  if (!input.startDate) throw new Error('Proposed start date is required.');
  if (!input.expiryDate) throw new Error('Offer expiry date is required.');

  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    const app = db.applications.find((a) => a.id === input.applicationId);
    if (!app) throw new Error('Application not found.');

    const list = db.offers ?? (db.offers = []);
    const now = new Date().toISOString();
    const offer: JobOffer = {
      id: generateEntityId('OFR'),
      applicationId: app.id,
      candidateId: app.candidateId,
      candidateName: app.candidateName,
      jobTitle: app.jobTitle,
      companyName: app.companyName,
      compensation: input.compensation.trim(),
      startDate: input.startDate,
      expiryDate: input.expiryDate,
      notes: input.notes?.trim() || '',
      status: input.sendImmediately ? 'Sent' : 'Draft',
      createdAt: now,
      updatedAt: now,
    };
    list.unshift(offer);

    if (offer.status === 'Sent') {
      appendNotification(db, {
        recipientId: app.candidateId,
        recipientRole: 'job_seeker',
        type: 'status_updated',
        title: 'Job Offer Received',
        message: `You received an offer for ${app.jobTitle} at ${app.companyName} (${offer.compensation}).`,
        relatedApplicationId: app.id,
        appliedJob: app.jobTitle,
        actionUrl: '/seeker/interviews',
      });
    }

    return { ...offer };
  });
}

export function sendDraftOffer(adminUserId: string, offerId: string): JobOffer {
  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    const offer = db.offers?.find((o) => o.id === offerId);
    if (!offer) throw new Error('Offer not found.');
    if (offer.status !== 'Draft') throw new Error('Only Draft offers can be sent.');

    offer.status = 'Sent';
    offer.updatedAt = new Date().toISOString();

    appendNotification(db, {
      recipientId: offer.candidateId,
      recipientRole: 'job_seeker',
      type: 'status_updated',
      title: 'Job Offer Received',
      message: `You received an offer for ${offer.jobTitle} at ${offer.companyName} (${offer.compensation}).`,
      relatedApplicationId: offer.applicationId,
      appliedJob: offer.jobTitle,
      actionUrl: '/seeker/interviews',
    });

    return { ...offer };
  });
}

export function respondToOffer(
  seekerUserId: string,
  offerId: string,
  decision: 'Accepted' | 'Declined',
): JobOffer {
  return mutateDatabase((db) => {
    assertJobSeeker(db, seekerUserId);
    const offer = db.offers?.find((o) => o.id === offerId);
    if (!offer) throw new Error('Offer not found.');
    if (offer.candidateId !== seekerUserId) {
      throw new Error('You can only respond to your own offers.');
    }
    if (offer.status !== 'Sent') {
      throw new Error(`This offer is already ${offer.status}.`);
    }

    const now = new Date().toISOString();
    offer.status = decision;
    offer.updatedAt = now;

    if (decision === 'Accepted') {
      const app = db.applications.find((a) => a.id === offer.applicationId);
      if (app && app.status !== 'Accepted') {
        app.status = 'Accepted';
        app.updatedAt = now;
        app.statusHistory.push({
          status: 'Accepted',
          note: 'Candidate accepted formal offer.',
          updatedBy: offer.candidateName,
          updatedAt: now,
        });
      }
    }

    notifyAdmins(db, {
      type: 'status_updated',
      title: `Offer ${decision}`,
      message: `${offer.candidateName} ${decision.toLowerCase()} the offer for ${offer.jobTitle} (${offer.id}).`,
      relatedApplicationId: offer.applicationId,
      candidateName: offer.candidateName,
      appliedJob: offer.jobTitle,
      actionUrl: '/admin/pipeline',
    });

    return { ...offer };
  });
}

export function buildOffersCsv(offers: JobOffer[]): string {
  const headers = [
    'Offer ID',
    'Application ID',
    'Candidate',
    'Job Title',
    'Company',
    'Compensation',
    'Start Date',
    'Expiry Date',
    'Status',
  ];
  const rows = offers.map((o) =>
    [
      o.id,
      o.applicationId,
      o.candidateName,
      o.jobTitle,
      o.companyName,
      o.compensation,
      o.startDate,
      o.expiryDate,
      o.status,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
