import React, { useState } from 'react';
import { ShieldCheck, User, Eye, EyeOff, ArrowRight, KeyRound } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_HINT_PW,
  DEMO_SEEKER_EMAIL,
  DEMO_SEEKER_HINT_PW,
} from '../../constants';
import { useApp } from '../../context/AppContext';
import { signIn } from '../../services/authService';
import { UserRole } from '../../types';

export const SignInPage: React.FC = () => {
  const { refresh, toast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [roleTab, setRoleTab] = useState<UserRole>('job_seeker');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = signIn({ email, password, expectedRole: roleTab });
      refresh();
      toast('success', `Welcome back, ${user.fullName.split(' ')[0]}!`);
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate(fromPath && fromPath.startsWith('/jobs') ? fromPath : '/seeker', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: UserRole) => {
    setRoleTab(role);
    setError(null);
    if (role === 'admin') {
      setEmail(DEMO_ADMIN_EMAIL);
      setPassword(DEMO_ADMIN_HINT_PW);
    } else {
      setEmail(DEMO_SEEKER_EMAIL);
      setPassword(DEMO_SEEKER_HINT_PW);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="text-center mb-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-emeraldBrand">
          CareerConnect Account
        </p>
        <h1 className="font-display text-3xl font-semibold mt-1">Sign In</h1>
        <p className="text-xs text-charcoal-500 dark:text-[#98A49D] mt-1">
          Role-protected access for Job Seekers and Administrators.
        </p>
      </div>

      <div className="cc-card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-warm-200/80 dark:bg-[#141916]">
          <button
            type="button"
            onClick={() => {
              setRoleTab('job_seeker');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-bold transition-colors ${
              roleTab === 'job_seeker'
                ? 'bg-white dark:bg-[#232B27] text-charcoal dark:text-white shadow-sm'
                : 'text-charcoal-500 dark:text-[#98A49D]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Job Seeker
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleTab('admin');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-bold transition-colors ${
              roleTab === 'admin'
                ? 'bg-charcoal text-white shadow-sm'
                : 'text-charcoal-500 dark:text-[#98A49D]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#F8EAE9] dark:bg-[#3A201E] border border-[#E8C8C6] dark:border-[#5D302D] text-xs font-semibold text-[#8F302B] dark:text-[#E8918C]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="cc-label">Email Address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="cc-input"
              placeholder={roleTab === 'admin' ? DEMO_ADMIN_EMAIL : 'you@example.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="cc-label">Password</label>
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                className="cc-input pr-10"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={roleTab === 'admin' ? 'cc-btn-dark w-full py-2.5' : 'cc-btn-primary w-full py-2.5'}
          >
            {loading ? 'Signing in...' : `Sign In as ${roleTab === 'admin' ? 'Administrator' : 'Job Seeker'}`}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Local Demo Seed Quick Fill */}
        <div className="pt-4 border-t border-[#EFEBE2] dark:border-[#242D28] space-y-2">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D]">
            <KeyRound className="w-3 h-3" />
            Local Development Seed Access
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('job_seeker')}
              className="cc-btn-secondary py-1.5 text-[11px]"
            >
              Fill Demo Seeker
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="cc-btn-secondary py-1.5 text-[11px]"
            >
              Fill Demo Admin
            </button>
          </div>
          <p className="text-[11px] text-charcoal-500 dark:text-[#8E9B94] leading-snug">
            Stored passwords use salted SHA-256 hashes. Admin accounts are seeded via config only.
          </p>
        </div>
      </div>

      <p className="text-center text-xs text-charcoal-600 dark:text-[#B5BFB9] mt-4">
        New to CareerConnect?{' '}
        <Link to="/signup" className="font-bold text-emeraldBrand hover:underline">
          Create a Job Seeker account
        </Link>
      </p>
    </div>
  );
};
