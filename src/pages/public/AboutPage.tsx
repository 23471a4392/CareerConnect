import React from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <div className="space-y-3">
      <p className="text-[11px] font-bold uppercase tracking-widest text-terracotta">About Us</p>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-charcoal dark:text-[#F4F2EC]">
        Built for clarity across every stage of hiring.
      </h1>
      <p className="text-sm sm:text-base text-charcoal-600 dark:text-[#C0C8C3] leading-relaxed max-w-3xl">
        CareerConnect bridges job seekers and recruitment administrators inside a single, structured
        platform. From publishing a role and auto-generating its promotional QR poster to reviewing
        resumes and delivering private status notifications, every workflow is connected live.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="cc-card p-6 space-y-3">
        <h2 className="text-base font-extrabold">What Job Seekers Gain</h2>
        <ul className="space-y-2 text-xs sm:text-sm text-charcoal-600 dark:text-[#B5BFB9]">
          {[
            'Unified profile with PDF resume upload & portfolio links',
            'Transparent skill & category matching with Match Score %',
            'Bookmarking, deadline reminders, and duplicate-safe applications',
            'Real-time timeline updates with direct administrator remarks',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emeraldBrand mt-0.5 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="cc-card p-6 space-y-3">
        <h2 className="text-base font-extrabold">What Administrators Gain</h2>
        <ul className="space-y-2 text-xs sm:text-sm text-charcoal-600 dark:text-[#B5BFB9]">
          {[
            'Full job lifecycle CRUD with automatic expiration handling',
            'Instant HTML5 Canvas poster generation with scannable QR codes',
            'Centralized candidate directory, resume preview & PDF downloads',
            'Live Recharts analytics, category filters & CSV report exports',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emeraldBrand mt-0.5 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>

    <div className="cc-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h3 className="text-base font-extrabold">Local-First Architecture</h3>
        <p className="text-xs text-charcoal-600 dark:text-[#B5BFB9] mt-1">
          Runs completely locally without paid API keys, persisting data in browser LocalStorage &amp;
          IndexedDB with salted SHA-256 authentication hashing. Designed with modular service layers
          ready for backend API integration.
        </p>
      </div>
      <Link to="/jobs" className="cc-btn-primary shrink-0">
        Explore Jobs
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  </div>
);
