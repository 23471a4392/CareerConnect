import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const BrandMark: React.FC<{
  inverted?: boolean;
  subtitle?: string;
  compact?: boolean;
}> = ({ inverted = false, subtitle, compact = false }) => (
  <div className="inline-flex items-center gap-2.5 select-none">
    <svg
      width={compact ? 30 : 34}
      height={compact ? 30 : 34}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="8" fill={inverted ? '#2D8A68' : '#1B6B4F'} />
      <rect x="8.5" y="12.5" width="19" height="14" rx="2.5" stroke="#F7F5F0" strokeWidth="2.1" />
      <path
        d="M13.5 12.5V10.4C13.5 9.35 14.35 8.5 15.4 8.5H20.6C21.65 8.5 22.5 9.35 22.5 10.4V12.5"
        stroke="#F7F5F0"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path d="M8.5 18.5H27.5" stroke="#F7F5F0" strokeWidth="2" />
      <circle cx="18" cy="18.5" r="2.2" fill="#E38A5C" />
    </svg>
    <div className="leading-tight">
      <div
        className={`font-extrabold tracking-tight ${compact ? 'text-sm' : 'text-[15px]'} ${
          inverted ? 'text-[#F7F5F0]' : 'text-charcoal dark:text-[#F4F2EC]'
        }`}
      >
        Career<span className={inverted ? 'text-[#6CC7A2]' : 'text-emeraldBrand dark:text-[#5BC299]'}>Connect</span>
      </div>
      {subtitle && (
        <div
          className={`text-[10px] font-semibold uppercase tracking-wider ${
            inverted ? 'text-[#9AB0A5]' : 'text-charcoal-400 dark:text-[#8E9B94]'
          }`}
        >
          {subtitle}
        </div>
      )}
    </div>
  </div>
);

export const ThemeToggle: React.FC<{ inverted?: boolean }> = ({ inverted = false }) => {
  const { themeMode, toggleTheme } = useApp();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`p-2 rounded-lg transition-colors ${
        inverted
          ? 'text-[#C8D2CC] hover:bg-white/10 hover:text-white'
          : 'text-charcoal-600 dark:text-[#B5BFB9] hover:bg-warm-200 dark:hover:bg-[#232B27]'
      }`}
      aria-label={`Switch to ${themeMode === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${themeMode === 'dark' ? 'light' : 'dark'} theme`}
    >
      {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
};
