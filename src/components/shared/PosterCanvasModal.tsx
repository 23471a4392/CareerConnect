import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, Download, QrCode, RefreshCw, Save, Share2 } from 'lucide-react';
import { POSTER_FORMATS, POSTER_THEMES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { updateJobApplicationUrl } from '../../services/jobService';
import {
  downloadPosterPng,
  getPosterForJob,
  regeneratePosterMetadata,
  renderJobPosterToCanvas,
  shareJobPoster,
} from '../../services/posterService';
import { buildPosterCaption } from '../../data/seed';
import { getOriginUrl } from '../../services/dbService';
import { Job, PosterFormat, PosterTheme } from '../../types';
import { getScannableApplyUrlStatus } from '../../utils/validation';
import { Modal } from '../ui';

export const PosterPreviewPanel: React.FC<{
  job: Job;
  allowPersist?: boolean;
}> = ({ job, allowPersist = false }) => {
  const { currentUser, toast, db } = useApp();
  const storedPoster = getPosterForJob(job.id);
  const [theme, setTheme] = useState<PosterTheme>(
    storedPoster?.theme || db.settings.defaultPosterTheme || 'emerald',
  );
  const [format, setFormat] = useState<PosterFormat>(
    storedPoster?.format || db.settings.defaultPosterFormat || 'portrait',
  );
  const [applyUrlDraft, setApplyUrlDraft] = useState<string>(job.applicationUrl || '');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [dataUrl, setDataUrl] = useState<string>('');
  const [qrIncluded, setQrIncluded] = useState<boolean>(false);
  const [qrIsLan, setQrIsLan] = useState<boolean>(false);
  const [version, setVersion] = useState<number>(storedPoster?.version || 1);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const effectiveCandidateUrl =
    applyUrlDraft.trim() || `${getOriginUrl()}/jobs/${job.id}`;
  const urlStatus = getScannableApplyUrlStatus(effectiveCandidateUrl);
  const caption = buildPosterCaption(job, effectiveCandidateUrl);

  useEffect(() => {
    const latest = getPosterForJob(job.id);
    if (latest) {
      setTheme(latest.theme);
      setFormat(latest.format);
      setVersion(latest.version);
    }
    setApplyUrlDraft(job.applicationUrl || '');
  }, [job.id, job.applicationUrl]);

  useEffect(() => {
    let active = true;
    const draw = async () => {
      if (!canvasRef.current) return;
      setRendering(true);
      setRenderError(null);
      try {
        const result = await renderJobPosterToCanvas(canvasRef.current, job, {
          theme,
          format,
          targetUrl: effectiveCandidateUrl,
        });
        if (active) {
          setDataUrl(result.dataUrl);
          setQrIncluded(result.qrIncluded);
          setQrIsLan(result.qrIsLan);
        }
      } catch (err) {
        if (active) {
          setRenderError(err instanceof Error ? err.message : 'Unable to generate poster preview.');
        }
      } finally {
        if (active) setRendering(false);
      }
    };
    draw();
    return () => {
      active = false;
    };
  }, [job, theme, format, effectiveCandidateUrl, version]);

  const handleSaveApplyUrl = () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    try {
      updateJobApplicationUrl(currentUser.id, job.id, applyUrlDraft);
      const check = getScannableApplyUrlStatus(applyUrlDraft);
      toast(
        'success',
        applyUrlDraft.trim() ? 'Apply link saved' : 'Apply link cleared',
        check.scannable
          ? 'QR code is enabled on the poster with this working link.'
          : 'QR code is hidden because there is no openable public apply link.',
      );
      setVersion((v) => v + 1);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not save apply link.');
    }
  };

  const handleRegenerate = async () => {
    if (allowPersist && currentUser?.role === 'admin') {
      const updated = regeneratePosterMetadata(currentUser.id, job.id, theme, format);
      setVersion(updated.version);
      toast('success', 'Poster regenerated', `Saved v${updated.version} (${theme}, ${format}).`);
    } else {
      setVersion((v) => v + 1);
      toast('info', 'Poster refreshed');
    }
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    downloadPosterPng(dataUrl, job, format);
    toast('success', 'Poster downloaded as PNG');
  };

  const handleShare = async () => {
    if (!dataUrl) return;
    try {
      const mode = await shareJobPoster(dataUrl, job, caption);
      if (mode === 'copied') {
        toast('info', 'Share caption copied', 'Paste directly on LinkedIn, WhatsApp, or Instagram.');
      } else {
        toast('success', 'Poster shared');
      }
    } catch {
      toast('error', 'Could not share poster');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(urlStatus.normalizedUrl || effectiveCandidateUrl);
      toast('success', 'Application link copied', urlStatus.normalizedUrl || effectiveCandidateUrl);
    } catch {
      toast('error', 'Clipboard access unavailable');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 flex flex-col items-center justify-center bg-warm-200/70 dark:bg-[#121614] border border-[#E4DFD4] dark:border-[#2C3530] rounded-lg p-4 min-h-[360px]">
        {renderError ? (
          <p className="text-xs text-[#A5352E] font-medium">{renderError}</p>
        ) : (
          <div className="relative w-full flex justify-center">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[540px] w-auto h-auto rounded-md shadow-elevated bg-white"
            />
            {rendering && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-black/40 rounded-md text-xs font-semibold">
                Rendering poster...
              </div>
            )}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="cc-card p-4 space-y-4">
          <div>
            <p className="cc-label">Poster Theme</p>
            <div className="grid grid-cols-1 gap-2">
              {POSTER_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`flex items-center gap-3 p-2.5 rounded-lg border text-left transition-colors ${
                    theme === t.id
                      ? 'border-emeraldBrand bg-emeraldBrand-50/60 dark:bg-emeraldBrand/15'
                      : 'border-[#E4DFD4] dark:border-[#2C3530] hover:bg-warm-100 dark:hover:bg-[#202723]'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-md shrink-0 border border-black/10"
                    style={{ backgroundColor: t.swatch }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-charcoal dark:text-[#F4F2EC]">{t.label}</p>
                    <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D] truncate">
                      {t.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="cc-label">Platform Format</p>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as PosterFormat)}
              className="cc-input"
            >
              {POSTER_FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} — {f.hint} ({f.width}×{f.height})
                </option>
              ))}
            </select>
          </div>

          {allowPersist && currentUser?.role === 'admin' && (
            <div>
              <label htmlFor="poster-apply-url" className="cc-label">
                Apply Link (Optional — enables QR code)
              </label>
              <div className="flex gap-2">
                <input
                  id="poster-apply-url"
                  type="url"
                  value={applyUrlDraft}
                  onChange={(e) => setApplyUrlDraft(e.target.value)}
                  placeholder="https://forms.gle/... or live careers URL"
                  className="cc-input text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveApplyUrl}
                  className="cc-btn-secondary py-1.5 px-3 text-xs shrink-0"
                  title="Save link to this job"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
              </div>
            </div>
          )}

          <div
            className={`text-[11px] rounded-lg p-2.5 border leading-snug ${
              qrIncluded
                ? 'bg-emeraldBrand-50/70 dark:bg-emeraldBrand/15 border-emeraldBrand-200 dark:border-emeraldBrand/30 text-emeraldBrand-800 dark:text-[#86DAB8]'
                : 'bg-terracotta-50/70 dark:bg-terracotta/15 border-terracotta-200 dark:border-terracotta/30 text-terracotta-800 dark:text-[#F0AE8A]'
            }`}
          >
            {qrIncluded ? (
              <p className="flex items-start gap-1.5 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  QR code active on poster — opens{' '}
                  <span className="font-mono break-all">{urlStatus.normalizedUrl}</span>
                  {qrIsLan ? ' (works for phones on the same Wi-Fi network).' : '.'}
                </span>
              </p>
            ) : (
              <p className="flex items-start gap-1.5 font-medium">
                <QrCode className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  <strong>QR code hidden:</strong> {urlStatus.reason}
                </span>
              </p>
            )}
          </div>

          <div className="text-[11px] text-charcoal-500 dark:text-[#98A49D] space-y-1 pt-1 border-t border-[#EFEBE2] dark:border-[#242D28]">
            <p>
              <strong className="text-charcoal dark:text-[#EAE7DF]">Job ID:</strong>{' '}
              <span className="font-mono">{job.id}</span> · v{version}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!dataUrl}
              className="cc-btn-primary col-span-2"
            >
              <Download className="w-4 h-4" />
              Download Poster PNG
            </button>
            <button
              type="button"
              onClick={handleShare}
              disabled={!dataUrl}
              className="cc-btn-secondary"
            >
              <Share2 className="w-4 h-4" />
              Share
            </button>
            <button type="button" onClick={handleRegenerate} className="cc-btn-secondary">
              <RefreshCw className="w-4 h-4" />
              Regenerate
            </button>
            {qrIncluded && (
              <button type="button" onClick={handleCopyLink} className="cc-btn-secondary col-span-2">
                <Copy className="w-3.5 h-3.5" />
                Copy Working Apply Link
              </button>
            )}
          </div>
        </div>

        <div className="cc-card p-3.5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D]">
              Ready-to-Post Caption
            </span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(caption);
                toast('success', 'Caption copied');
              }}
              className="text-[11px] font-semibold text-emeraldBrand hover:underline"
            >
              Copy text
            </button>
          </div>
          <pre className="text-[11px] whitespace-pre-wrap font-sans text-charcoal-600 dark:text-[#C8CFCB] leading-relaxed bg-warm-100 dark:bg-[#141916] rounded-md p-2.5">
            {caption}
          </pre>
        </div>
      </div>
    </div>
  );
};

export const PosterCanvasModal: React.FC<{
  job: Job | null;
  onClose: () => void;
  allowPersist?: boolean;
}> = ({ job, onClose, allowPersist = true }) => (
  <Modal
    open={Boolean(job)}
    onClose={onClose}
    title={job ? `Job Poster — ${job.title}` : 'Job Poster'}
    subtitle={
      job
        ? `${job.companyName} · High-resolution PNG poster (QR shown only for a working apply link)`
        : undefined
    }
    maxWidthClass="max-w-5xl"
  >
    {job && <PosterPreviewPanel job={job} allowPersist={allowPersist} />}
  </Modal>
);
