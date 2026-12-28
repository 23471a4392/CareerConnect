import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { ToastMessage } from '../../types';
import { getInitials } from '../../utils/format';
import { getBlobDataUrl } from '../../data/storage';

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidthClass = 'max-w-2xl', children, footer }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101412]/60 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col bg-white dark:bg-[#181E1B] border border-[#E4DFD4] dark:border-[#2C3530] rounded-xl shadow-modal overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E4DFD4] dark:border-[#2C3530]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-charcoal dark:text-[#F4F2EC] truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs text-charcoal-500 dark:text-[#98A49D] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-charcoal-500 hover:bg-warm-200 dark:hover:bg-[#232B27] hover:text-charcoal dark:hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#E4DFD4] dark:border-[#2C3530] bg-warm-50 dark:bg-[#141916] flex items-center justify-end gap-2.5 flex-wrap">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = true,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    maxWidthClass="max-w-md"
    footer={
      <>
        <button type="button" className="cc-btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={danger ? 'cc-btn-danger' : 'cc-btn-primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </>
    }
  >
    <p className="text-sm text-charcoal-600 dark:text-[#C8CFCB] leading-relaxed">{description}</p>
  </Modal>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="cc-card py-12 px-6 text-center flex flex-col items-center justify-center">
    <div className="w-11 h-11 rounded-lg bg-warm-200 dark:bg-[#232B27] text-charcoal-500 dark:text-[#9AA59F] flex items-center justify-center mb-3">
      {icon}
    </div>
    <h3 className="text-sm font-bold text-charcoal dark:text-[#F4F2EC]">{title}</h3>
    <p className="text-xs text-charcoal-500 dark:text-[#98A49D] max-w-sm mt-1 leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  hint?: string;
  tone?: 'default' | 'emerald' | 'terracotta' | 'danger' | 'neutral';
  onClick?: () => void;
}> = ({ label, value, icon, hint, tone = 'default', onClick }) => {
  const iconStyles: Record<string, string> = {
    default: 'bg-charcoal-50 text-charcoal-700 dark:bg-[#232B27] dark:text-[#DDE2DF]',
    emerald: 'bg-emeraldBrand-50 text-emeraldBrand dark:bg-emeraldBrand/20 dark:text-[#66C7A3]',
    terracotta: 'bg-terracotta-50 text-terracotta dark:bg-terracotta/20 dark:text-[#EA9B72]',
    danger: 'bg-[#FBECEB] text-[#A5352E] dark:bg-[#3A1E1C] dark:text-[#E98A84]',
    neutral: 'bg-warm-200 text-charcoal-600 dark:bg-[#232B27] dark:text-[#9AA59F]',
  };
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`cc-card p-4 text-left w-full ${
        onClick ? 'hover:border-emeraldBrand/60 transition-colors cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D] truncate">
            {label}
          </p>
          <p className="text-2xl font-extrabold text-charcoal dark:text-[#F4F2EC] mt-1 tabular-nums">
            {value}
          </p>
        </div>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconStyles[tone]}`}>
          {icon}
        </div>
      </div>
      {hint && <p className="text-[11px] text-charcoal-500 dark:text-[#8E9B94] mt-2">{hint}</p>}
    </Comp>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
    <div className="min-w-0">
      <h1 className="text-xl font-extrabold tracking-tight text-charcoal dark:text-[#F4F2EC]">
        {title}
      </h1>
      {subtitle && (
        <p className="text-xs sm:text-sm text-charcoal-500 dark:text-[#98A49D] mt-0.5">{subtitle}</p>
      )}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
  </div>
);

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  const styles: Record<ToastMessage['variant'], { border: string; icon: React.ReactNode }> = {
    success: {
      border: 'border-l-emeraldBrand',
      icon: <CheckCircle2 className="w-4 h-4 text-emeraldBrand shrink-0" />,
    },
    error: {
      border: 'border-l-[#A5352E]',
      icon: <AlertCircle className="w-4 h-4 text-[#A5352E] shrink-0" />,
    },
    warning: {
      border: 'border-l-terracotta',
      icon: <AlertTriangle className="w-4 h-4 text-terracotta shrink-0" />,
    },
    info: {
      border: 'border-l-charcoal-500',
      icon: <Info className="w-4 h-4 text-charcoal-600 dark:text-[#B5BFB9] shrink-0" />,
    },
  };
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-start gap-2.5 bg-white dark:bg-[#1E2521] border border-[#E4DFD4] dark:border-[#303A34] border-l-4 ${styles[t.variant].border} rounded-lg p-3 shadow-elevated`}
        >
          <div className="mt-0.5">{styles[t.variant].icon}</div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-charcoal dark:text-[#F4F2EC]">{t.title}</p>
            {t.description && (
              <p className="text-[11px] text-charcoal-500 dark:text-[#9FA9A3] mt-0.5 leading-snug">
                {t.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-charcoal-400 hover:text-charcoal dark:hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const Avatar: React.FC<{
  name: string;
  blobId?: string;
  url?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'emerald' | 'charcoal' | 'terracotta';
}> = ({ name, blobId, url, size = 'md', tone = 'emerald' }) => {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(url || null);

  useEffect(() => {
    let active = true;
    if (url) {
      setResolvedUrl(url);
      return;
    }
    if (!blobId) {
      setResolvedUrl(null);
      return;
    }
    getBlobDataUrl(blobId).then((res) => {
      if (active) setResolvedUrl(res);
    });
    return () => {
      active = false;
    };
  }, [blobId, url]);

  const dims = {
    sm: 'w-8 h-8 text-[11px]',
    md: 'w-10 h-10 text-xs',
    lg: 'w-12 h-12 text-sm',
    xl: 'w-16 h-16 text-lg',
  }[size];

  const bg = {
    emerald: 'bg-emeraldBrand text-white',
    charcoal: 'bg-charcoal text-warm',
    terracotta: 'bg-terracotta text-white',
  }[tone];

  if (resolvedUrl) {
    return (
      <img
        src={resolvedUrl}
        alt={name}
        className={`${dims} rounded-lg object-cover shrink-0 border border-[#E4DFD4] dark:border-[#34403A]`}
      />
    );
  }
  return (
    <div
      className={`${dims} ${bg} rounded-lg font-bold flex items-center justify-center shrink-0 select-none`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
};

export const SkillTagInput: React.FC<{
  skills: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
}> = ({ skills, onChange, placeholder = 'Type a skill and press Enter (e.g. React, SQL)' }) => {
  const [draft, setDraft] = useState('');

  const addSkills = (raw: string) => {
    const pieces = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return;
    const lower = new Set(skills.map((s) => s.toLowerCase()));
    const next = [...skills];
    for (const p of pieces) {
      if (!lower.has(p.toLowerCase())) {
        lower.add(p.toLowerCase());
        next.push(p);
      }
    }
    onChange(next);
    setDraft('');
  };

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              addSkills(draft);
            }
          }}
          placeholder={placeholder}
          className="cc-input"
        />
        <button
          type="button"
          className="cc-btn-secondary shrink-0 px-3"
          onClick={() => addSkills(draft)}
        >
          Add
        </button>
      </div>
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-md bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#86DAB8] px-2 py-0.5 text-xs font-medium"
            >
              {skill}
              <button
                type="button"
                onClick={() => onChange(skills.filter((s) => s !== skill))}
                className="hover:text-[#A5352E] ml-0.5"
                aria-label={`Remove ${skill}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
