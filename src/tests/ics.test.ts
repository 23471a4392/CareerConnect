import { describe, expect, it } from 'vitest';
import { Interview } from '../types';
import { buildInterviewIcs } from '../utils/ics';

describe('buildInterviewIcs', () => {
  it('generates a valid RFC-5545 calendar invite with escaped text and UTC times', () => {
    const interview: Interview = {
      id: 'INT-1001',
      applicationId: 'APP-1001',
      candidateId: 'USR-1',
      candidateName: 'Ananya Sharma',
      jobTitle: 'Frontend, React; Lead',
      companyName: 'NovaGrid\\Labs',
      round: 'Technical Round 1',
      scheduledAt: '2027-02-15T10:30:00.000Z',
      mode: 'Video',
      meetingLink: 'https://meet.example.org/room-101',
      interviewer: 'Priya Menon',
      status: 'Scheduled',
      feedback: '',
      createdAt: '2027-02-10T09:00:00.000Z',
      updatedAt: '2027-02-10T09:00:00.000Z',
    };

    const ics = buildInterviewIcs(interview, 60);
    expect(ics).toContain('BEGIN:VCALENDAR\r\nVERSION:2.0');
    expect(ics).toContain('UID:INT-1001@careerconnect.local');
    expect(ics).toContain('DTSTART:20270215T103000Z');
    expect(ics).toContain('DTEND:20270215T113000Z');
    expect(ics).toContain('Frontend\\, React\\; Lead (NovaGrid\\\\Labs)');
    expect(ics).toContain('LOCATION:https://meet.example.org/room-101');
    expect(ics).toContain('END:VCALENDAR');
  });
});
