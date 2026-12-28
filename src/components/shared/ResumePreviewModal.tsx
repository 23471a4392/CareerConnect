import React, { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { resolveResumeDataUrl } from '../../data/storage';
import { JobSeekerProfile, ResumeFileMeta } from '../../types';
import { dataUrlToBlob, downloadDataUrl } from '../../utils/pdf';
import { formatFileSize } from '../../utils/format';
import { Modal } from '../ui';

export const ResumePreviewModal: React.FC<{
  open: boolean;
  onClose: () => void;
  resume?: ResumeFileMeta;
  profile?: JobSeekerProfile;
  candidateName: string;
}> = ({ open, onClose, resume, profile, candidateName }) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !resume) return;
    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    resolveResumeDataUrl(resume, profile)
      .then((res) => {
        if (!active) return;
        setDataUrl(res);
        if (res) {
          createdUrl = URL.createObjectURL(dataUrlToBlob(res));
          setObjectUrl(createdUrl);
        } else {
          setObjectUrl(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [open, resume, profile]);

  const handleDownload = () => {
    if (dataUrl && resume) {
      downloadDataUrl(dataUrl, resume.fileName);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Resume — ${candidateName}`}
      subtitle={resume ? `${resume.fileName} · ${formatFileSize(resume.sizeBytes)}` : 'No resume attached'}
      maxWidthClass="max-w-4xl"
      footer={
        <>
          <button type="button" className="cc-btn-secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="cc-btn-primary"
            disabled={!dataUrl}
            onClick={handleDownload}
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </>
      }
    >
      {loading ? (
        <div className="py-16 text-center text-xs font-medium text-charcoal-500">
          Loading PDF resume...
        </div>
      ) : objectUrl ? (
        <div className="space-y-3">
          {resume?.isSampleGenerated && (
            <div className="text-[11px] bg-warm-200/80 dark:bg-[#232B27] text-charcoal-600 dark:text-[#C8CFCB] px-3 py-2 rounded-md">
              Sample resume PDF generated locally from demo candidate profile data.
            </div>
          )}
          <iframe
            src={objectUrl}
            title={`${candidateName} Resume`}
            className="w-full h-[540px] rounded-lg border border-[#E4DFD4] dark:border-[#2C3530] bg-white"
          />
        </div>
      ) : (
        <div className="py-12 text-center">
          <FileText className="w-9 h-9 mx-auto text-charcoal-400 mb-2" />
          <p className="text-sm font-semibold text-charcoal dark:text-[#F4F2EC]">
            Resume file unavailable
          </p>
          <p className="text-xs text-charcoal-500 mt-1">
            This candidate has not uploaded a downloadable PDF in this browser session.
          </p>
        </div>
      )}
    </Modal>
  );
};

export async function triggerResumeDownload(
  resume: ResumeFileMeta | undefined,
  profile: JobSeekerProfile | undefined,
): Promise<boolean> {
  const res = await resolveResumeDataUrl(resume, profile);
  if (!res || !resume) return false;
  downloadDataUrl(res, resume.fileName);
  return true;
}
