/**
 * Pure TypeScript minimal PDF 1.4 generator for seeded demo candidate resumes.
 * Ensures clicking "View Resume" or "Download Resume" on sample applications ALWAYS
 * serves a real, valid, readable PDF document containing that candidate's actual profile.
 */

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxChars = 78): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface SampleResumeInput {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  qualification: string;
  collegeName: string;
  experienceLevel: string;
  skills: string[];
  preferredCategories: string[];
  bio: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
}

export function buildSampleResumePdfBytes(input: SampleResumeInput): Uint8Array {
  const lines: { text: string; size: number; font: 'F1' | 'F2'; gap: number }[] = [
    { text: input.fullName, size: 20, font: 'F2', gap: 26 },
    { text: input.headline, size: 12, font: 'F1', gap: 18 },
    {
      text: `${input.email}  |  ${input.phone}  |  ${input.location}`,
      size: 9.5,
      font: 'F1',
      gap: 22,
    },
    { text: 'SUMMARY', size: 11, font: 'F2', gap: 15 },
    ...wrapLine(input.bio || 'Motivated professional seeking impactful growth opportunities.').map(
      (line) => ({ text: line, size: 10, font: 'F1' as const, gap: 14 }),
    ),
    { text: '', size: 8, font: 'F1', gap: 10 },
    { text: 'EDUCATION', size: 11, font: 'F2', gap: 15 },
    { text: `${input.qualification} — ${input.collegeName}`, size: 10, font: 'F1', gap: 14 },
    { text: '', size: 8, font: 'F1', gap: 10 },
    { text: 'EXPERIENCE LEVEL', size: 11, font: 'F2', gap: 15 },
    { text: input.experienceLevel, size: 10, font: 'F1', gap: 14 },
    { text: '', size: 8, font: 'F1', gap: 10 },
    { text: 'CORE SKILLS', size: 11, font: 'F2', gap: 15 },
    ...wrapLine(input.skills.join(', ')).map((line) => ({
      text: line,
      size: 10,
      font: 'F1' as const,
      gap: 14,
    })),
    { text: '', size: 8, font: 'F1', gap: 10 },
    { text: 'PREFERRED DOMAINS', size: 11, font: 'F2', gap: 15 },
    ...wrapLine(input.preferredCategories.join(', ')).map((line) => ({
      text: line,
      size: 10,
      font: 'F1' as const,
      gap: 14,
    })),
  ];

  const links = [
    input.linkedinUrl ? `LinkedIn: ${input.linkedinUrl}` : '',
    input.githubUrl ? `GitHub: ${input.githubUrl}` : '',
    input.portfolioUrl ? `Portfolio: ${input.portfolioUrl}` : '',
  ].filter(Boolean);

  if (links.length > 0) {
    lines.push({ text: '', size: 8, font: 'F1', gap: 10 });
    lines.push({ text: 'LINKS', size: 11, font: 'F2', gap: 15 });
    for (const link of links) {
      lines.push({ text: link, size: 9.5, font: 'F1', gap: 14 });
    }
  }

  lines.push({ text: '', size: 8, font: 'F1', gap: 18 });
  lines.push({
    text: 'Generated sample resume PDF for CareerConnect local demonstration.',
    size: 8.5,
    font: 'F1',
    gap: 12,
  });

  let y = 785;
  const cmds: string[] = [
    '0.106 0.42 0.31 rg',
    '50 806 495 4 re f',
    '0.11 0.13 0.12 rg',
    'BT',
  ];

  for (const item of lines) {
    if (y < 60) break;
    if (item.text) {
      cmds.push(`/${item.font} ${item.size} Tf`);
      cmds.push(`1 0 0 1 54 ${y} Tm`);
      cmds.push(`(${escapePdfText(item.text)}) Tj`);
    }
    y -= item.gap;
  }
  cmds.push('ET');
  const stream = cmds.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /MediaBox [0 0 595 842] /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function buildSampleResumeDataUrl(input: SampleResumeInput): string {
  const bytes = buildSampleResumePdfBytes(input);
  return `data:application/pdf;base64,${uint8ToBase64(bytes)}`;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, data] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(data || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function downloadDataUrl(dataUrl: string, fileName: string): void {
  const blob = dataUrlToBlob(dataUrl);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
