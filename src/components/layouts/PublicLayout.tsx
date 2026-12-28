import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LayoutDashboard, Github, Linkedin, Mail, Search, Twitter } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandMark, ThemeToggle } from '../shared/BrandMark';

export const PublicLayout: React.FC = () => {
  const { currentUser, toast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const dashboardPath = currentUser?.role === 'admin' ? '/admin' : '/seeker';

  const navLinks = [
    { label: 'Home', action: () => (location.pathname === '/' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : navigate('/')) },
    { label: 'About Us', action: () => scrollToSection('about') },
    { label: 'Features', action: () => scrollToSection('features') },
    { label: 'How It Works', action: () => scrollToSection('how-it-works') },
    { label: 'Explore Jobs', to: '/jobs' },
    { label: 'Companies', to: '/companies' },
    { label: 'Contact', to: '/contact' },
  ];

  const openCommandPalette = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
  };

  const handleSocialClick = (platform: string, handle: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(handle).catch(() => undefined);
    }
    toast('info', `${platform} handle copied`, handle);
  };

  return (
    <div className="min-h-screen flex flex-col bg-warm dark:bg-[#111513] text-charcoal dark:text-[#F4F2EC]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 bg-warm/90 dark:bg-[#111513]/90 backdrop-blur-md border-b border-[#E4DFD4] dark:border-[#242D28]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="CareerConnect home">
            <BrandMark />
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navLinks.map((item) =>
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                    location.pathname === item.to
                      ? 'text-emeraldBrand bg-emeraldBrand-50 dark:bg-emeraldBrand/15'
                      : 'text-charcoal-600 dark:text-[#C0C8C3] hover:text-charcoal dark:hover:text-white hover:bg-warm-200/60 dark:hover:bg-[#1F2622]'
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="px-3 py-1.5 rounded-lg text-[13px] font-semibold text-charcoal-600 dark:text-[#C0C8C3] hover:text-charcoal dark:hover:text-white hover:bg-warm-200/60 dark:hover:bg-[#1F2622] transition-colors"
                >
                  {item.label}
                </button>
              ),
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openCommandPalette}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D2C6] dark:border-[#34403A] bg-white/80 dark:bg-[#181E1B] text-xs text-charcoal-500 dark:text-[#98A49D] hover:text-charcoal dark:hover:text-white transition-colors"
              aria-label="Open quick search (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
              <kbd className="text-[10px] font-mono px-1 rounded bg-warm-200 dark:bg-[#232B27]">
                Ctrl K
              </kbd>
            </button>
            <ThemeToggle />
            {currentUser ? (
              <Link to={dashboardPath} className="cc-btn-primary">
                <LayoutDashboard className="w-4 h-4" />
                {currentUser.role === 'admin' ? 'Admin Dashboard' : 'My Dashboard'}
              </Link>
            ) : (
              <>
                <Link to="/login" className="cc-btn-secondary">
                  Sign In
                </Link>
                <Link to="/signup" className="cc-btn-dark">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-1">
            <button
              type="button"
              onClick={openCommandPalette}
              className="p-2 rounded-lg hover:bg-warm-200 dark:hover:bg-[#232B27]"
              aria-label="Open quick search"
            >
              <Search className="w-4 h-4" />
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="p-2 rounded-lg hover:bg-warm-200 dark:hover:bg-[#232B27]"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E4DFD4] dark:border-[#242D28] bg-white dark:bg-[#181E1B] px-4 py-3 space-y-1">
            {navLinks.map((item) =>
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-semibold hover:bg-warm-100 dark:hover:bg-[#232B27]"
                >
                  {item.label}
                </Link>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="block w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-warm-100 dark:hover:bg-[#232B27]"
                >
                  {item.label}
                </button>
              ),
            )}
            <div className="pt-2 mt-2 border-t border-[#EFEBE2] dark:border-[#242D28] flex gap-2">
              {currentUser ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="cc-btn-primary w-full"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="cc-btn-secondary flex-1"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="cc-btn-dark flex-1"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="bg-charcoal text-[#DCE1DE] border-t border-charcoal-800 mt-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <BrandMark inverted subtitle="Smart Job Portal & Recruitment" />
              <p className="text-xs leading-relaxed text-[#A5B1AA] max-w-sm">
                Connecting ambitious candidates with verified roles through transparent application
                tracking, instant status notifications, and automated recruitment poster creation.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSocialClick('LinkedIn', 'https://linkedin.com/company/careerconnect-portal')}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-emeraldBrand transition-colors flex items-center justify-center"
                  aria-label="CareerConnect LinkedIn"
                >
                  <Linkedin className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialClick('X / Twitter', '@CareerConnectHQ')}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-emeraldBrand transition-colors flex items-center justify-center"
                  aria-label="CareerConnect Twitter"
                >
                  <Twitter className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSocialClick('GitHub', 'https://github.com/careerconnect-portal')}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-emeraldBrand transition-colors flex items-center justify-center"
                  aria-label="CareerConnect GitHub"
                >
                  <Github className="w-4 h-4" />
                </button>
                <Link
                  to="/contact"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-emeraldBrand transition-colors flex items-center justify-center"
                  aria-label="Email CareerConnect"
                >
                  <Mail className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">Portal</h4>
              <ul className="space-y-1.5 text-xs text-[#A5B1AA]">
                <li>
                  <Link to="/jobs" className="hover:text-white transition-colors">
                    Explore Jobs
                  </Link>
                </li>
                <li>
                  <Link to="/companies" className="hover:text-white transition-colors">
                    Companies
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">Account</h4>
              <ul className="space-y-1.5 text-xs text-[#A5B1AA]">
                <li>
                  <Link to="/login" className="hover:text-white transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="hover:text-white transition-colors">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to={dashboardPath} className="hover:text-white transition-colors">
                    Dashboard
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">Legal &amp; Storage</h4>
              <ul className="space-y-1.5 text-xs text-[#A5B1AA]">
                <li>
                  <Link to="/privacy" className="hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-white transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
              <p className="text-[11px] text-[#7D8C84] pt-1">
                Local-first demo mode: data persists in your browser without external APIs.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#8E9C94]">
            <span>© {new Date().getFullYear()} CareerConnect. All rights reserved.</span>
            <span>Smart Job Portal &amp; Recruitment Management System</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
