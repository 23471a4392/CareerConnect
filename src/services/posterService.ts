import QRCode from 'qrcode';
import { POSTER_FORMATS } from '../constants';
import { buildPosterCaption } from '../data/seed';
import { getBlobDataUrl } from '../data/storage';
import { Job, JobPoster, PosterFormat, PosterTheme } from '../types';
import { formatDate, getInitials, sanitizeFileName } from '../utils/format';
import { getScannableApplyUrlStatus } from '../utils/validation';
import { assertAdmin, ensureDatabase, getOriginUrl, mutateDatabase } from './dbService';

export function getPosterForJob(jobId: string): JobPoster | undefined {
  const db = ensureDatabase();
  return db.posters.find((p) => p.jobId === jobId);
}

export function getAllPosters(): JobPoster[] {
  const db = ensureDatabase();
  return [...db.posters].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function regeneratePosterMetadata(
  adminUserId: string,
  jobId: string,
  theme?: PosterTheme,
  format?: PosterFormat,
): JobPoster {
  return mutateDatabase((db) => {
    assertAdmin(db, adminUserId);
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) throw new Error('Job not found.');

    const now = new Date().toISOString();
    const targetUrl = job.applicationUrl.trim() || `${getOriginUrl()}/jobs/${job.id}`;
    let poster = db.posters.find((p) => p.jobId === jobId);

    if (poster) {
      poster.theme = theme ?? poster.theme;
      poster.format = format ?? poster.format;
      poster.targetUrl = targetUrl;
      poster.shareCaption = buildPosterCaption(job, targetUrl);
      poster.version += 1;
      poster.updatedAt = now;
    } else {
      poster = {
        id: `PST-${job.id}`,
        jobId: job.id,
        theme: theme ?? db.settings.defaultPosterTheme ?? 'emerald',
        format: format ?? db.settings.defaultPosterFormat ?? 'portrait',
        targetUrl,
        shareCaption: buildPosterCaption(job, targetUrl),
        version: 1,
        generatedAt: now,
        updatedAt: now,
      };
      db.posters.unshift(poster);
    }
    return { ...poster };
  });
}

export interface PosterRenderOptions {
  theme: PosterTheme;
  format: PosterFormat;
  targetUrl?: string;
}

interface ThemePalette {
  bg: string;
  headerBg: string;
  headerText: string;
  accent: string;
  accentText: string;
  surface: string;
  surfaceBorder: string;
  text: string;
  muted: string;
  chipBg: string;
  chipText: string;
  ctaBg: string;
  ctaText: string;
  divider: string;
}

const THEME_PALETTES: Record<PosterTheme, ThemePalette> = {
  emerald: {
    bg: '#FAF8F3',
    headerBg: '#15543E',
    headerText: '#FAF8F3',
    accent: '#C76535',
    accentText: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceBorder: '#E3DDD0',
    text: '#1C221F',
    muted: '#5A655F',
    chipBg: '#EAF4EF',
    chipText: '#144D39',
    ctaBg: '#1C221F',
    ctaText: '#FAF8F3',
    divider: '#E6E0D3',
  },
  charcoal: {
    bg: '#171C19',
    headerBg: '#232B27',
    headerText: '#F5F2EA',
    accent: '#2F9E74',
    accentText: '#FFFFFF',
    surface: '#202623',
    surfaceBorder: '#313B36',
    text: '#F5F2EA',
    muted: '#AAB4AE',
    chipBg: '#273831',
    chipText: '#9EE2C4',
    ctaBg: '#C76535',
    ctaText: '#FFFFFF',
    divider: '#2E3732',
  },
  terracotta: {
    bg: '#F8F2E9',
    headerBg: '#B6552A',
    headerText: '#FFFBF5',
    accent: '#1B6B4F',
    accentText: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceBorder: '#E7D8C5',
    text: '#1F211E',
    muted: '#645D53',
    chipBg: '#F6E5DA',
    chipText: '#8E3E1C',
    ctaBg: '#1B6B4F',
    ctaText: '#FFFFFF',
    divider: '#E6D8C7',
  },
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    let finalLine = current;
    if (lines.length === maxLines - 1 && words.join(' ').length > lines.join(' ').length + current.length) {
      while (ctx.measureText(`${finalLine}...`).width > maxWidth && finalLine.length > 3) {
        finalLine = finalLine.slice(0, -1);
      }
      finalLine = `${finalLine.trim()}...`;
    }
    lines.push(finalLine);
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function truncateMiddle(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return `${str.slice(0, Math.floor(maxLen * 0.65))}...${str.slice(-Math.floor(maxLen * 0.28))}`;
}

export interface PosterRenderResult {
  dataUrl: string;
  qrIncluded: boolean;
  qrIsLan: boolean;
  qrTargetUrl: string;
  qrReason?: string;
}

/**
 * Renders a crisp, high-resolution, print/social-ready recruitment poster onto HTML5 Canvas.
 * Only draws a QR code when the target URL is a real, openable apply link (excludes blank,
 * localhost/127.0.0.1, and placeholder .example domains).
 */
export async function renderJobPosterToCanvas(
  canvas: HTMLCanvasElement,
  job: Job,
  options: PosterRenderOptions,
): Promise<PosterRenderResult> {
  const spec = POSTER_FORMATS.find((f) => f.id === options.format) || POSTER_FORMATS[0];
  const palette = THEME_PALETTES[options.theme] || THEME_PALETTES.emerald;
  const candidateUrl =
    options.targetUrl !== undefined
      ? options.targetUrl.trim()
      : job.applicationUrl.trim() || `${getOriginUrl()}/jobs/${job.id}`;

  const urlCheck = getScannableApplyUrlStatus(candidateUrl);
  const showQr = urlCheck.scannable;
  const verifiedUrl = urlCheck.normalizedUrl || '';

  const W = spec.width;
  const H = spec.height;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available.');

  // Generate QR code ONLY when the target URL is genuinely openable
  let qrImg: HTMLImageElement | null = null;
  if (showQr && verifiedUrl) {
    const qrDataUrl = await QRCode.toDataURL(verifiedUrl, {
      margin: 1,
      width: 320,
      errorCorrectionLevel: 'M',
      color: { dark: '#141916', light: '#FFFFFF' },
    });
    qrImg = await loadImage(qrDataUrl);
  }

  // Resolve company logo if available
  let logoImg: HTMLImageElement | null = null;
  if (job.companyLogoBlobId) {
    const blobUrl = await getBlobDataUrl(job.companyLogoBlobId);
    if (blobUrl) logoImg = await loadImage(blobUrl);
  } else if (job.companyLogoUrl) {
    logoImg = await loadImage(job.companyLogoUrl);
  }

  const fontSans = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
  const fontMono = '"JetBrains Mono", ui-monospace, monospace';

  // Background fill
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  if (options.format === 'landscape') {
    // ----------- Landscape Banner (1200 x 630) -----------
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(0, 0, 74, H);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(74, 0, 8, H);

    // Subtle geometric ring motif
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W - 90, 90, 140, 0, Math.PI * 2);
    ctx.stroke();

    const leftX = 128;
    const rightColX = 870;

    // Top brand badge
    ctx.fillStyle = palette.chipBg;
    roundRect(ctx, leftX, 52, 232, 42, 21);
    ctx.fill();
    ctx.fillStyle = palette.chipText;
    ctx.font = `700 18px ${fontSans}`;
    ctx.fillText(`WE'RE HIRING · ${job.jobType.toUpperCase()}`, leftX + 20, 79);

    // Company logo / monogram
    drawLogoBadge(ctx, leftX, 126, 68, logoImg, job.companyName, palette, fontSans);
    ctx.fillStyle = palette.muted;
    ctx.font = `600 22px ${fontSans}`;
    ctx.fillText(job.companyName, leftX + 88, 154);
    ctx.fillStyle = palette.accent;
    ctx.font = `600 17px ${fontSans}`;
    ctx.fillText(`${job.category} · ${job.workMode}`, leftX + 88, 182);

    // Job title
    ctx.fillStyle = palette.text;
    ctx.font = `800 44px ${fontSans}`;
    const titleLines = wrapText(ctx, job.title, 690, 2);
    titleLines.forEach((line, i) => ctx.fillText(line, leftX, 260 + i * 54));

    const metaY = titleLines.length > 1 ? 378 : 336;
    ctx.fillStyle = palette.divider;
    ctx.fillRect(leftX, metaY, 690, 2);

    // Salary / Location / Deadline row
    const colW = 230;
    const metaItems = [
      { label: 'COMPENSATION', value: job.salary },
      { label: 'LOCATION', value: job.location },
      { label: 'APPLY BY', value: formatDate(job.deadline) },
    ];
    metaItems.forEach((item, idx) => {
      const mx = leftX + idx * colW;
      ctx.fillStyle = palette.muted;
      ctx.font = `700 13px ${fontSans}`;
      ctx.fillText(item.label, mx, metaY + 34);
      ctx.fillStyle = palette.text;
      ctx.font = `700 22px ${fontSans}`;
      ctx.fillText(wrapText(ctx, item.value, colW - 18, 1)[0] || item.value, mx, metaY + 66);
    });

    // Skills chips
    drawSkillChips(ctx, job.requiredSkills.slice(0, 5), leftX, metaY + 96, 690, palette, fontSans, 16, 36);

    // Bottom footer branding
    ctx.fillStyle = palette.muted;
    ctx.font = `600 15px ${fontSans}`;
    ctx.fillText(`CareerConnect · ${job.id}`, leftX, H - 36);
    if (showQr && verifiedUrl) {
      ctx.font = `500 14px ${fontMono}`;
      ctx.fillText(truncateMiddle(verifiedUrl, 48), leftX + 260, H - 36);
    } else {
      ctx.font = `500 14px ${fontSans}`;
      ctx.fillText('Applications open via CareerConnect Portal', leftX + 260, H - 36);
    }

    // Right Apply / QR card
    ctx.fillStyle = palette.surface;
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 2;
    roundRect(ctx, rightColX, 82, 272, 466, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.headerBg;
    roundRect(ctx, rightColX + 22, 108, 228, 52, 12);
    ctx.fill();
    ctx.fillStyle = palette.headerText;
    ctx.font = `700 21px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('APPLY NOW', rightColX + 136, 141);

    if (showQr && qrImg) {
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, rightColX + 36, 186, 200, 200, 12);
      ctx.fill();
      ctx.drawImage(qrImg, rightColX + 46, 196, 180, 180);

      ctx.fillStyle = palette.text;
      ctx.font = `700 17px ${fontSans}`;
      ctx.fillText('Scan to Apply', rightColX + 136, 424);
      ctx.fillStyle = palette.muted;
      ctx.font = `500 14px ${fontSans}`;
      ctx.fillText(job.qualification, rightColX + 136, 456);
      ctx.font = `600 15px ${fontSans}`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(`${job.openings} Opening${job.openings > 1 ? 's' : ''}`, rightColX + 136, 492);
    } else {
      ctx.fillStyle = palette.chipBg;
      roundRect(ctx, rightColX + 28, 194, 216, 152, 14);
      ctx.fill();

      ctx.fillStyle = palette.muted;
      ctx.font = `700 12px ${fontSans}`;
      ctx.fillText('JOB REFERENCE ID', rightColX + 136, 238);
      ctx.fillStyle = palette.chipText;
      ctx.font = `700 18px ${fontMono}`;
      ctx.fillText(job.id, rightColX + 136, 272);
      ctx.fillStyle = palette.muted;
      ctx.font = `600 13px ${fontSans}`;
      ctx.fillText(`${job.openings} Opening${job.openings > 1 ? 's' : ''} · ${job.workMode}`, rightColX + 136, 314);

      ctx.fillStyle = palette.text;
      ctx.font = `700 17px ${fontSans}`;
      ctx.fillText('Apply on CareerConnect', rightColX + 136, 396);
      ctx.fillStyle = palette.muted;
      ctx.font = `500 13.5px ${fontSans}`;
      ctx.fillText(`Before ${formatDate(job.deadline)}`, rightColX + 136, 426);
      ctx.fillStyle = palette.accent;
      ctx.font = `600 14px ${fontSans}`;
      ctx.fillText(job.qualification, rightColX + 136, 466);
    }
    ctx.textAlign = 'left';

    return {
      dataUrl: canvas.toDataURL('image/png'),
      qrIncluded: Boolean(showQr && qrImg),
      qrIsLan: urlCheck.isLan,
      qrTargetUrl: verifiedUrl,
      qrReason: showQr ? undefined : urlCheck.reason,
    };
  }

  // ----------- Vertical / Square Layouts (Portrait, Square, Story) -----------
  const isStory = options.format === 'story';
  const isSquare = options.format === 'square';
  const pad = 68;
  const contentW = W - pad * 2;
  const headerH = isStory ? 340 : isSquare ? 228 : 272;

  // Header band
  ctx.fillStyle = palette.headerBg;
  ctx.fillRect(0, 0, W, headerH);

  // Subtle geometric editorial accents in header
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, headerH);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W - 110, 60, 180, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - 60, headerH + 20, 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Accent bar below header
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, headerH, W, 10);

  // Top branding row inside header
  ctx.fillStyle = palette.headerText;
  ctx.font = `800 28px ${fontSans}`;
  ctx.fillText('CareerConnect', pad, 76);
  ctx.font = `500 16px ${fontMono}`;
  ctx.fillStyle = 'rgba(255,255,255,0.76)';
  const idW = ctx.measureText(job.id).width;
  ctx.fillText(job.id, W - pad - idW, 74);

  // "WE'RE HIRING" eyebrow
  const hireY = isStory ? 168 : isSquare ? 128 : 146;
  ctx.fillStyle = palette.accent;
  roundRect(ctx, pad, hireY - 26, 200, 38, 6);
  ctx.fill();
  ctx.fillStyle = palette.accentText;
  ctx.font = `700 17px ${fontSans}`;
  ctx.fillText('WE ARE HIRING', pad + 24, hireY - 1);

  // Company badge inside bottom of header
  const logoSize = isSquare ? 68 : 82;
  const logoY = headerH - logoSize - 28;
  drawLogoBadge(ctx, pad, logoY, logoSize, logoImg, job.companyName, palette, fontSans);
  ctx.fillStyle = palette.headerText;
  ctx.font = `700 ${isSquare ? 30 : 34}px ${fontSans}`;
  ctx.fillText(
    wrapText(ctx, job.companyName, contentW - logoSize - 28, 1)[0] || job.companyName,
    pad + logoSize + 24,
    logoY + logoSize * 0.45,
  );
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = `500 ${isSquare ? 20 : 22}px ${fontSans}`;
  ctx.fillText(`${job.category}  ·  ${job.jobType}`, pad + logoSize + 24, logoY + logoSize * 0.82);

  // Job Title section
  let curY = headerH + (isStory ? 96 : isSquare ? 66 : 82);
  ctx.fillStyle = palette.text;
  ctx.font = `800 ${isSquare ? 50 : isStory ? 66 : 58}px ${fontSans}`;
  const titleLines = wrapText(ctx, job.title, contentW, isSquare ? 2 : 3);
  const titleLH = isSquare ? 62 : isStory ? 78 : 70;
  for (const line of titleLines) {
    ctx.fillText(line, pad, curY);
    curY += titleLH;
  }

  // Highlight compensation strip
  curY += isSquare ? 12 : 22;
  ctx.fillStyle = palette.chipBg;
  const stripH = isSquare ? 62 : 76;
  roundRect(ctx, pad, curY, contentW, stripH, 12);
  ctx.fill();
  ctx.fillStyle = palette.chipText;
  ctx.font = `800 ${isSquare ? 28 : 34}px ${fontSans}`;
  ctx.fillText(job.salary, pad + 26, curY + stripH * 0.63);
  const modeLabel = `${job.workMode.toUpperCase()}  ·  ${job.openings} OPENING${job.openings > 1 ? 'S' : ''}`;
  ctx.font = `700 ${isSquare ? 16 : 19}px ${fontSans}`;
  const mlW = ctx.measureText(modeLabel).width;
  ctx.fillText(modeLabel, W - pad - 26 - mlW, curY + stripH * 0.59);

  curY += stripH + (isSquare ? 28 : isStory ? 56 : 38);

  // Details 2x2 grid card
  const gridCardH = isSquare ? 176 : isStory ? 260 : 210;
  ctx.fillStyle = palette.surface;
  ctx.strokeStyle = palette.surfaceBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, pad, curY, contentW, gridCardH, 16);
  ctx.fill();
  ctx.stroke();

  const halfW = contentW / 2;
  const midY = curY + gridCardH / 2;
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad + halfW, curY + 22);
  ctx.lineTo(pad + halfW, curY + gridCardH - 22);
  ctx.moveTo(pad + 24, midY);
  ctx.lineTo(W - pad - 24, midY);
  ctx.stroke();

  const gridItems = [
    { label: 'LOCATION', value: job.location, x: pad + 28, y: curY + (isStory ? 44 : 32) },
    { label: 'QUALIFICATION', value: job.qualification, x: pad + halfW + 28, y: curY + (isStory ? 44 : 32) },
    { label: 'EXPERIENCE', value: job.experienceRequired, x: pad + 28, y: midY + (isStory ? 38 : 26) },
    { label: 'APPLICATION DEADLINE', value: formatDate(job.deadline), x: pad + halfW + 28, y: midY + (isStory ? 38 : 26) },
  ];

  for (const item of gridItems) {
    ctx.fillStyle = palette.muted;
    ctx.font = `700 ${isSquare ? 14 : 16}px ${fontSans}`;
    ctx.fillText(item.label, item.x, item.y);
    ctx.fillStyle = palette.text;
    ctx.font = `700 ${isSquare ? 22 : 25}px ${fontSans}`;
    const line = wrapText(ctx, item.value, halfW - 50, 1)[0] || item.value;
    ctx.fillText(line, item.x, item.y + (isStory ? 42 : 34));
  }

  curY += gridCardH + (isSquare ? 26 : isStory ? 54 : 38);

  // Required Skills section
  ctx.fillStyle = palette.muted;
  ctx.font = `700 17px ${fontSans}`;
  ctx.fillText('REQUIRED SKILLS', pad, curY);
  curY += 20;
  const chipsEndY = drawSkillChips(
    ctx,
    job.requiredSkills.slice(0, isStory ? 10 : isSquare ? 6 : 8),
    pad,
    curY,
    contentW,
    palette,
    fontSans,
    isSquare ? 19 : 21,
    isSquare ? 44 : 48,
  );
  curY = chipsEndY + (isStory ? 44 : 26);

  // Story-only extra description teaser
  if (isStory) {
    ctx.fillStyle = palette.muted;
    ctx.font = `700 17px ${fontSans}`;
    ctx.fillText('ROLE SNAPSHOT', pad, curY);
    curY += 34;
    ctx.fillStyle = palette.text;
    ctx.font = `400 25px ${fontSans}`;
    const descLines = wrapText(ctx, job.description, contentW, 5);
    for (const dline of descLines) {
      ctx.fillText(dline, pad, curY);
      curY += 38;
    }
  }

  // Bottom CTA Panel anchored near bottom (shows QR code ONLY when link is genuinely openable)
  const ctaH = isSquare ? 196 : isStory ? 290 : 226;
  const ctaY = H - ctaH - 64;

  ctx.fillStyle = palette.ctaBg;
  roundRect(ctx, pad, ctaY, contentW, ctaH, 20);
  ctx.fill();

  if (showQr && qrImg) {
    const qrSize = isSquare ? 148 : isStory ? 220 : 172;
    const qrX = W - pad - qrSize - 28;
    const qrY = ctaY + (ctaH - qrSize) / 2;

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 14);
    ctx.fill();
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

    const ctaTextW = qrX - pad - 56;
    ctx.fillStyle = palette.ctaText;
    ctx.font = `800 ${isStory ? 46 : 36}px ${fontSans}`;
    ctx.fillText('Apply Now', pad + 34, ctaY + (isStory ? 84 : 68));

    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = `500 ${isStory ? 24 : 20}px ${fontSans}`;
    ctx.fillText(
      'Scan QR code or visit the link below',
      pad + 34,
      ctaY + (isStory ? 126 : 104),
    );

    ctx.fillStyle = palette.ctaText;
    ctx.font = `500 ${isStory ? 19 : 16}px ${fontMono}`;
    const urlLines = wrapText(ctx, truncateMiddle(verifiedUrl, 64), ctaTextW, 2);
    urlLines.forEach((uLine, i) => {
      ctx.fillText(uLine, pad + 34, ctaY + (isStory ? 186 : 148) + i * 26);
    });
  } else {
    // Clean, balanced CTA panel with ZERO dead QR code
    ctx.fillStyle = palette.ctaText;
    ctx.font = `800 ${isStory ? 48 : 38}px ${fontSans}`;
    ctx.fillText('Applications Open Now', pad + 38, ctaY + (isStory ? 96 : 74));

    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = `500 ${isStory ? 24 : 20}px ${fontSans}`;
    ctx.fillText(
      'Apply online inside CareerConnect Portal',
      pad + 38,
      ctaY + (isStory ? 142 : 114),
    );

    // Highlight Job ID pill on right side
    const pillW = isStory ? 340 : 286;
    const pillH = isStory ? 104 : 84;
    const pillX = W - pad - pillW - 34;
    const pillY = ctaY + (ctaH - pillH) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `700 ${isStory ? 15 : 13}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('SEARCH JOB ID', pillX + pillW / 2, pillY + (isStory ? 38 : 30));
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${isStory ? 24 : 20}px ${fontMono}`;
    ctx.fillText(job.id, pillX + pillW / 2, pillY + (isStory ? 74 : 59));
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `600 ${isStory ? 21 : 18}px ${fontSans}`;
    ctx.fillText(
      `Apply before ${formatDate(job.deadline)}  ·  ${job.openings} Opening${job.openings > 1 ? 's' : ''}`,
      pad + 38,
      ctaY + (isStory ? 222 : 168),
    );
  }

  // Footer attribution line
  ctx.fillStyle = palette.muted;
  ctx.font = `600 17px ${fontSans}`;
  ctx.fillText('Published via CareerConnect Recruitment Portal', pad, H - 24);
  const tag = '#CareerConnect';
  const tagW = ctx.measureText(tag).width;
  ctx.fillText(tag, W - pad - tagW, H - 24);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    qrIncluded: Boolean(showQr && qrImg),
    qrIsLan: urlCheck.isLan,
    qrTargetUrl: verifiedUrl,
    qrReason: showQr ? undefined : urlCheck.reason,
  };
}

function drawLogoBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  logoImg: HTMLImageElement | null,
  companyName: string,
  palette: ThemePalette,
  fontSans: string,
): void {
  ctx.save();
  roundRect(ctx, x, y, size, size, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.clip();

  if (logoImg) {
    const scale = Math.min(size / logoImg.width, size / logoImg.height);
    const dw = logoImg.width * scale;
    const dh = logoImg.height * scale;
    ctx.drawImage(logoImg, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(size * 0.4)}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(companyName), x + size / 2, y + size / 2 + 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
}

function drawSkillChips(
  ctx: CanvasRenderingContext2D,
  skills: string[],
  startX: number,
  startY: number,
  maxWidth: number,
  palette: ThemePalette,
  fontSans: string,
  fontSize: number,
  chipHeight: number,
): number {
  ctx.font = `600 ${fontSize}px ${fontSans}`;
  let x = startX;
  let y = startY;
  const gapX = 12;
  const gapY = 12;

  for (const skill of skills) {
    const padX = 20;
    const tw = ctx.measureText(skill).width;
    const chipW = Math.min(maxWidth, tw + padX * 2);
    if (x + chipW > startX + maxWidth && x !== startX) {
      x = startX;
      y += chipHeight + gapY;
    }
    ctx.fillStyle = palette.chipBg;
    roundRect(ctx, x, y, chipW, chipHeight, chipHeight / 2);
    ctx.fill();
    ctx.fillStyle = palette.chipText;
    ctx.fillText(skill, x + padX, y + chipHeight * 0.64);
    x += chipW + gapX;
  }
  return y + chipHeight;
}

export function downloadPosterPng(dataUrl: string, job: Job, format: PosterFormat): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${sanitizeFileName(job.companyName)}-${sanitizeFileName(job.title)}-${format}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function shareJobPoster(
  dataUrl: string,
  job: Job,
  caption: string,
): Promise<'shared' | 'copied'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const file = new File([blob], `${sanitizeFileName(job.title)}-poster.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${job.title} — ${job.companyName}`,
          text: caption,
          files: [file],
        });
        return 'shared';
      }
      await navigator.share({
        title: `${job.title} — ${job.companyName}`,
        text: caption,
      });
      return 'shared';
    } catch {
      // User dismissed or share unavailable — fallback to clipboard
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(caption);
  }
  return 'copied';
}
