import { describe, expect, it } from 'vitest';
import {
  buildSampleResumeDataUrl,
  buildSampleResumePdfBytes,
  dataUrlToBlob,
  uint8ToBase64,
} from '../utils/pdf';

const sampleInput = {
  fullName: 'Ananya Sharma',
  headline: 'Frontend Engineer (React / TS)',
  email: 'ananya.sharma@careerconnect.local',
  phone: '+91 9876543210',
  location: 'Bengaluru, KA',
  qualification: 'B.Tech / B.E.',
  collegeName: 'VIT Vellore',
  experienceLevel: 'Junior (1-3 yrs)',
  skills: ['React', 'TypeScript', 'Tailwind CSS'],
  preferredCategories: ['Web Development', 'Software Development'],
  bio: 'Builds reliable UI systems (fast\\clean) with strict accessibility.',
  linkedinUrl: 'https://linkedin.com/in/ananya',
  githubUrl: 'https://github.com/ananya',
};

describe('sample PDF resume builder', () => {
  it('outputs valid PDF 1.4 bytes with escaped text and xref trailer', () => {
    const bytes = buildSampleResumePdfBytes(sampleInput);
    const text = new TextDecoder().decode(bytes);

    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.endsWith('%%EOF')).toBe(true);
    expect(text).toContain('Ananya Sharma');
    expect(text).toContain('Frontend Engineer \\(React / TS\\)');
    expect(text).toContain('fast\\\\clean');
    expect(text).toContain('React, TypeScript, Tailwind CSS');
    expect(text).toContain('LinkedIn: https://linkedin.com/in/ananya');
    expect(text).toContain('xref\n0 7\n');
  });

  it('round-trips base64 data URLs into application/pdf Blobs', () => {
    const dataUrl = buildSampleResumeDataUrl(sampleInput);
    expect(dataUrl.startsWith('data:application/pdf;base64,')).toBe(true);

    const blob = dataUrlToBlob(dataUrl);
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBe(buildSampleResumePdfBytes(sampleInput).length);

    expect(uint8ToBase64(new Uint8Array([65, 66, 67]))).toBe('QUJD');
  });
});
