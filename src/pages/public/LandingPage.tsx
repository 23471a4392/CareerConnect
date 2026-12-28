import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { JOB_CATEGORIES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { getPortalStats } from '../../services/analyticsService';
import { HeroIllustration } from '../../components/shared/HeroIllustration';
import { JobCard } from '../../components/shared/JobCard';

export const LandingPage: React.FC = () => {
  const { jobs, currentUser } = useApp();
  const navigate = useNavigate();

  // Dynamic portal statistics computed strictly from live application data
  const stats = useMemo(() => {
    void jobs;
    return getPortalStats();
  }, [jobs]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of JOB_CATEGORIES) counts[cat] = 0;
    for (const job of jobs) {
      if (job.status === 'Active') {
        counts[job.category] = (counts[job.category] || 0) + 1;
      }
    }
    return counts;
  }, [jobs]);

  const featuredJobs = useMemo(
    () => jobs.filter((j) => j.status === 'Active').slice(0, 6),
    [jobs],
  );

  const features = [
    {
      icon: <Search className="w-5 h-5" />,
      title: 'Easy Job Search',
      desc: 'Filter open positions by keyword, category, job type, location, salary, and experience level in seconds.',
    },
    {
      icon: <LayoutGrid className="w-5 h-5" />,
      title: 'Multiple Job Categories',
      desc: 'Explore 11 specialized domains from AI, Machine Learning, and Software Engineering to Finance and HR.',
    },
    {
      icon: <Zap className="w-5 h-5" />,
      title: 'Quick Job Applications',
      desc: 'Submit applications using your saved profile and PDF resume with instant duplicate and deadline protection.',
    },
    {
      icon: <ClipboardCheck className="w-5 h-5" />,
      title: 'Application Tracking',
      desc: 'Follow every stage visually from Applied through Under Review, Shortlisted, Accepted, or Rejected.',
    },
    {
      icon: <Bell className="w-5 h-5" />,
      title: 'Real-Time Notifications',
      desc: 'Receive user-specific in-app alerts for new applications, admin remarks, status changes, and updates.',
    },
    {
      icon: <Sparkles className="w-5 h-5" />,
      title: 'Job Alerts',
      desc: 'Get automatically notified whenever new roles match your preferred categories or approach their closing date.',
    },
    {
      icon: <ShieldCheck className="w-5 h-5" />,
      title: 'Centralized Recruitment Management',
      desc: 'Administrators oversee jobs, candidate directories, resumes, analytics, and status updates from one console.',
    },
    {
      icon: <ImageIcon className="w-5 h-5" />,
      title: 'Job Poster Generation',
      desc: 'Automatically render high-resolution promotional PNG posters with scannable QR codes on every new job post.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Create an Account',
      desc: 'Register as a Job Seeker with your qualification, skills, preferred categories, and PDF resume.',
      icon: <UserCheck className="w-5 h-5" />,
    },
    {
      num: '02',
      title: 'Discover and Apply for Jobs',
      desc: 'Browse curated active openings or matched recommendations and apply directly with one clean form.',
      icon: <FileSearch className="w-5 h-5" />,
    },
    {
      num: '03',
      title: 'Track Applications and Receive Updates',
      desc: 'Monitor your live progress timeline and receive instant acceptance, shortlist, or review notifications.',
      icon: <Rocket className="w-5 h-5" />,
    },
  ];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E4DFD4] dark:border-[#242D28]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emeraldBrand-50 dark:bg-emeraldBrand/15 border border-emeraldBrand-200 dark:border-emeraldBrand/30 text-emeraldBrand-700 dark:text-[#7FD5B3] text-[11px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-terracotta" />
                Smart Recruitment &amp; Career Portal
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-semibold leading-[1.08] tracking-tight text-charcoal dark:text-[#F4F2EC]">
                Your Career Journey Starts Here.
              </h1>

              <p className="text-base sm:text-lg text-charcoal-600 dark:text-[#C0C8C3] leading-relaxed max-w-xl">
                Discover opportunities, connect with employers, and take the next step towards your
                dream career with CareerConnect.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/jobs" className="cc-btn-primary px-6 py-3 text-sm">
                  Explore Jobs
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={currentUser ? (currentUser.role === 'admin' ? '/admin' : '/seeker') : '/signup'}
                  className="cc-btn-dark px-6 py-3 text-sm"
                >
                  Get Started
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-charcoal-500 dark:text-[#98A49D]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emeraldBrand" />
                  Role-based dashboards
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emeraldBrand" />
                  Auto QR job posters
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emeraldBrand" />
                  Real-time status alerts
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroIllustration
                activeJobs={stats.activeJobs}
                placements={stats.acceptedApplications}
              />
            </div>
          </div>
        </div>
      </section>

      {/* DYNAMIC STATISTICS STRIP */}
      <section className="bg-charcoal text-warm py-8 border-b border-charcoal-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Total Jobs', value: stats.totalJobs, sub: `${stats.activeJobs} currently active`, icon: <Briefcase className="w-4 h-4 text-[#6CC7A2]" /> },
              { label: 'Registered Job Seekers', value: stats.totalSeekers, sub: 'Verified candidate profiles', icon: <Users className="w-4 h-4 text-[#6CC7A2]" /> },
              { label: 'Total Applications', value: stats.totalApplications, sub: `${stats.pendingApplications} awaiting review`, icon: <Layers className="w-4 h-4 text-[#E69A72]" /> },
              { label: 'Successful Placements', value: stats.acceptedApplications, sub: 'Accepted applications', icon: <TrendingUp className="w-4 h-4 text-[#6CC7A2]" /> },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  {item.icon}
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums text-white leading-none">
                    {item.value}
                  </p>
                  <p className="text-xs font-bold text-[#DDE3DF] mt-1">{item.label}</p>
                  <p className="text-[11px] text-[#98A79F]">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT CAREERCONNECT */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 scroll-mt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-widest text-terracotta">
              About CareerConnect
            </p>
            <h2 className="font-display text-3xl font-semibold text-charcoal dark:text-[#F4F2EC] leading-tight">
              A complete recruitment workflow, without scattered spreadsheets or missed updates.
            </h2>
            <p className="text-sm text-charcoal-600 dark:text-[#C0C8C3] leading-relaxed">
              CareerConnect is a unified job portal and recruitment management system designed for
              transparent hiring. Every role posted by an administrator immediately publishes to
              candidates, generates a shareable QR poster, and triggers category-matched job alerts.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                title: 'Why It Is Useful',
                body: 'Eliminates manual email back-and-forth by tying job listings, PDF resumes, status timelines, remarks, and analytics to one shared source of truth.',
              },
              {
                title: 'For Job Seekers',
                body: 'Build one rich profile, receive smart category recommendations, apply in seconds, bookmark openings, and receive private notifications at every step.',
              },
              {
                title: 'For Administrators',
                body: 'Post and manage jobs, review candidate profiles & downloadable resumes, add evaluation remarks, export analytics CSVs, and control user access.',
              },
              {
                title: 'Simplified Applications',
                body: 'Automatic duplicate checks, deadline enforcement, unique Application IDs, and clear separation between portal and external employer links.',
              },
            ].map((card) => (
              <div key={card.title} className="cc-card p-5">
                <h3 className="text-sm font-extrabold text-charcoal dark:text-[#F4F2EC]">
                  {card.title}
                </h3>
                <p className="text-xs text-charcoal-600 dark:text-[#B5BFB9] mt-2 leading-relaxed">
                  {card.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section
        id="features"
        className="bg-warm-200/55 dark:bg-[#151B18] border-y border-[#E4DFD4] dark:border-[#242D28] py-14 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-8">
            <p className="text-[11px] font-bold uppercase tracking-widest text-emeraldBrand">
              Platform Capabilities
            </p>
            <h2 className="font-display text-3xl font-semibold text-charcoal dark:text-[#F4F2EC] mt-1">
              Everything required for modern job discovery &amp; hiring.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((f) => (
              <div key={f.title} className="cc-card p-4 flex flex-col gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand dark:text-[#7FD5B3] flex items-center justify-center">
                  {f.icon}
                </div>
                <h3 className="text-sm font-bold text-charcoal dark:text-[#F4F2EC]">{f.title}</h3>
                <p className="text-xs text-charcoal-600 dark:text-[#B5BFB9] leading-relaxed">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 scroll-mt-16">
        <div className="text-center max-w-xl mx-auto mb-9">
          <p className="text-[11px] font-bold uppercase tracking-widest text-terracotta">
            How It Works
          </p>
          <h2 className="font-display text-3xl font-semibold text-charcoal dark:text-[#F4F2EC] mt-1">
            Three steps from profile to placement.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((s) => (
            <div key={s.num} className="cc-card p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-charcoal text-warm flex items-center justify-center">
                  {s.icon}
                </div>
                <span className="font-mono text-2xl font-bold text-warm-400 dark:text-[#3A4740]">
                  {s.num}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-charcoal dark:text-[#F4F2EC]">
                {s.title}
              </h3>
              <p className="text-xs sm:text-sm text-charcoal-600 dark:text-[#B5BFB9] mt-2 leading-relaxed">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* JOB CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-emeraldBrand">
              Explore by Domain
            </p>
            <h2 className="font-display text-3xl font-semibold text-charcoal dark:text-[#F4F2EC] mt-1">
              Job Categories
            </h2>
          </div>
          <Link to="/jobs" className="text-xs font-bold text-emeraldBrand hover:underline inline-flex items-center gap-1">
            Browse all active roles
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {JOB_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => navigate(`/jobs?category=${encodeURIComponent(category)}`)}
              className="cc-card p-3.5 text-left hover:border-emeraldBrand transition-colors flex items-center justify-between gap-2 group"
            >
              <span className="text-xs sm:text-[13px] font-bold text-charcoal dark:text-[#F4F2EC] group-hover:text-emeraldBrand transition-colors truncate">
                {category}
              </span>
              <span className="px-2 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-[11px] font-bold text-charcoal-600 dark:text-[#C8CFCB] tabular-nums shrink-0">
                {categoryCounts[category] || 0}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* FEATURED ACTIVE OPENINGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-terracotta">
              Live Listings
            </p>
            <h2 className="font-display text-3xl font-semibold text-charcoal dark:text-[#F4F2EC] mt-1">
              Latest Open Roles
            </h2>
          </div>
          <Link to="/jobs" className="cc-btn-secondary py-1.5 text-xs">
            View All ({stats.activeJobs})
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredJobs.map((job) => (
            <JobCard key={job.id} job={job} detailPath={`/jobs/${job.id}`} />
          ))}
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-4">
        <div className="rounded-xl bg-emeraldBrand text-white p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
              Ready to discover your next role or streamline hiring?
            </h2>
            <p className="text-sm text-emerald-50/90">
              Create your Job Seeker account in under a minute, upload your PDF resume, and start
              applying with live status visibility.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-warm text-charcoal hover:bg-white px-5 py-2.5 text-sm font-bold transition-colors"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-white/40 hover:bg-white/10 text-white px-5 py-2.5 text-sm font-bold transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
