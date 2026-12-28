import { Interview } from '../types';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function toIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/**
 * Generates an RFC-5545 .ics calendar invite for a scheduled interview.
 */
export function buildInterviewIcs(interview: Interview, durationMinutes = 45): string {
  const start = new Date(interview.scheduledAt);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + durationMinutes * 60 * 1000);
  const stamp = toIcsUtc(new Date());

  const summary = `${interview.round} — ${interview.jobTitle} (${interview.companyName})`;
  const descriptionParts = [
    `Interview Round: ${interview.round}`,
    `Role: ${interview.jobTitle} at ${interview.companyName}`,
    `Mode: ${interview.mode}`,
    `Interviewer: ${interview.interviewer}`,
  ];
  if (interview.meetingLink) {
    descriptionParts.push(`Meeting Link: ${interview.meetingLink}`);
  }
  const location = interview.meetingLink || interview.mode;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CareerConnect//Interview Scheduler//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${interview.id}@careerconnect.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toIcsUtc(safeStart)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    `LOCATION:${escapeIcsText(location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
