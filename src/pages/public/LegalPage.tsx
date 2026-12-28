import React from 'react';
import { Link } from 'react-router-dom';

export const LegalPage: React.FC<{ kind: 'privacy' | 'terms' }> = ({ kind }) => {
  const isPrivacy = kind === 'privacy';
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-emeraldBrand">
          Legal &amp; Governance
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
          {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
        </h1>
        <p className="text-xs text-charcoal-500 mt-1">Last updated: December 2026</p>
      </div>

      <div className="cc-card p-6 space-y-5 text-sm text-charcoal-700 dark:text-[#C8D0CC] leading-relaxed">
        {isPrivacy ? (
          <>
            <section className="space-y-1.5">
              <h2 className="font-extrabold text-charcoal dark:text-[#F4F2EC]">1. Local-First Data Storage</h2>
              <p>
                In this local build of CareerConnect, account profiles, job postings, applications,
                notifications, and uploaded PDF resumes are stored exclusively inside your browser
                using LocalStorage and IndexedDB. No personal data is transmitted to external servers
                or third-party analytics platforms.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="font-extrabold text-charcoal dark:text-[#F4F2EC]">2. Credential Security</h2>
              <p>
                Passwords are salted and stretched via SHA-256 before persistence and are never stored
                as plain text. Public registration is strictly restricted to Job Seeker accounts.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="font-extrabold text-charcoal dark:text-[#F4F2EC]">3. Notification Isolation</h2>
              <p>
                Application updates and admin remarks are scoped strictly to each candidate&apos;s user
                ID. One job seeker cannot inspect another candidate&apos;s private applications or
                notifications.
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="space-y-1.5">
              <h2 className="font-extrabold text-charcoal dark:text-[#F4F2EC]">1. Platform Purpose</h2>
              <p>
                CareerConnect provides a unified portal for discovering active employment openings,
                submitting applications, tracking recruitment progress, and generating shareable job
                posters.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="font-extrabold text-charcoal dark:text-[#F4F2EC]">2. Accurate Submissions</h2>
              <p>
                Candidates agree to submit truthful qualification, contact, and resume information.
                Duplicate submissions for the same job posting and submissions past the published
                deadline are automatically prevented.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="font-extrabold text-charcoal dark:text-[#F4F2EC]">3. External Links</h2>
              <p>
                Some job postings optionally reference external employer application URLs. Those
                external portals operate independently of CareerConnect.
              </p>
            </section>
          </>
        )}
        <div className="pt-3 border-t border-[#EFEBE2] dark:border-[#242D28]">
          <Link to="/" className="text-xs font-bold text-emeraldBrand hover:underline">
            ← Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
};
