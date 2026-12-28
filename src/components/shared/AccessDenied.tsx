import React from 'react';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const AccessDenied: React.FC<{ requiredRole: 'admin' | 'job_seeker' }> = ({
  requiredRole,
}) => {
  const { currentUser } = useApp();
  const fallback =
    currentUser?.role === 'admin'
      ? '/admin'
      : currentUser?.role === 'job_seeker'
        ? '/seeker'
        : '/login';

  return (
    <div className="min-h-screen bg-warm dark:bg-[#111513] flex items-center justify-center p-6">
      <div className="cc-card max-w-md w-full p-7 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#F8EAE9] dark:bg-[#3A201E] text-[#A5352E] dark:text-[#E8918C] flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-extrabold text-charcoal dark:text-[#F4F2EC]">
          Access Denied
        </h1>
        <p className="text-sm text-charcoal-600 dark:text-[#B5BFB9] mt-2 leading-relaxed">
          {requiredRole === 'admin'
            ? 'This area is restricted to authorized CareerConnect Administrators. Job Seeker accounts cannot access admin management pages.'
            : 'This page is reserved for registered Job Seeker accounts.'}
        </p>
        <div className="mt-5 flex justify-center gap-2.5">
          <Link to={fallback} className="cc-btn-primary">
            <ArrowLeft className="w-4 h-4" />
            {currentUser ? 'Return to My Dashboard' : 'Sign In'}
          </Link>
        </div>
      </div>
    </div>
  );
};
