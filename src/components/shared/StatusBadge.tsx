import React from 'react';
import { ApplicationStatus, JobStatus, JobType } from '../../types';

export const JobStatusBadge: React.FC<{ status: JobStatus }> = ({ status }) => {
  const map: Record<JobStatus, string> = {
    Active: 'bg-emeraldBrand-50 text-emeraldBrand-700 border-emeraldBrand-200 dark:bg-emeraldBrand/20 dark:text-[#7FD5B3] dark:border-emeraldBrand/40',
    Inactive: 'bg-warm-200 text-charcoal-600 border-warm-300 dark:bg-[#29312C] dark:text-[#B5BFB9] dark:border-[#39453E]',
    Expired: 'bg-terracotta-50 text-terracotta-700 border-terracotta-200 dark:bg-terracotta/20 dark:text-[#EDA27B] dark:border-terracotta/40',
    Closed: 'bg-[#F8EAE9] text-[#8F302B] border-[#E8C8C6] dark:bg-[#3A201E] dark:text-[#E8918C] dark:border-[#5D302D]',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${map[status]}`}>
      {status}
    </span>
  );
};

export const ApplicationStatusBadge: React.FC<{ status: ApplicationStatus }> = ({ status }) => {
  const map: Record<ApplicationStatus, string> = {
    Pending: 'bg-terracotta-50 text-terracotta-700 border-terracotta-200 dark:bg-terracotta/20 dark:text-[#EDA27B] dark:border-terracotta/40',
    'Under Review': 'bg-[#F3F0E4] text-[#665C3A] border-[#E1DAC0] dark:bg-[#302D22] dark:text-[#D5C99A] dark:border-[#494330]',
    Shortlisted: 'bg-[#E5F2EE] text-[#175B43] border-[#BBDED1] dark:bg-[#1A352B] dark:text-[#7FD5B3] dark:border-[#2B5847]',
    Accepted: 'bg-emeraldBrand text-white border-emeraldBrand dark:bg-[#278260] dark:border-[#2E9870]',
    Rejected: 'bg-[#F8EAE9] text-[#8F302B] border-[#E8C8C6] dark:bg-[#3A201E] dark:text-[#E8918C] dark:border-[#5D302D]',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${map[status]}`}>
      {status}
    </span>
  );
};

export const JobTypeBadge: React.FC<{ type: JobType }> = ({ type }) => (
  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-charcoal-50 dark:bg-[#232B27] text-charcoal-700 dark:text-[#CFD6D2] whitespace-nowrap">
    {type}
  </span>
);
