import React, { useState } from 'react';
import { Lock, ShieldCheck, User, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EXPERIENCE_LEVELS, JOB_CATEGORIES, QUALIFICATIONS } from '../../constants';
import { useApp } from '../../context/AppContext';
import { registerJobSeeker, signIn } from '../../services/authService';
import { ExperienceLevel, JobCategory } from '../../types';
import { SkillTagInput } from '../../components/ui';

export const SignUpPage: React.FC = () => {
  const { refresh, toast } = useApp();
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState<'job_seeker' | 'admin'>('job_seeker');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [qualification, setQualification] = useState(QUALIFICATIONS[0]);
  const [skills, setSkills] = useState<string[]>(['React', 'SQL']);
  const [preferredCategory, setPreferredCategory] = useState<JobCategory>('Software Development');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('Fresher (0-1 yrs)');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      registerJobSeeker({
        fullName,
        email,
        phone,
        password,
        confirmPassword,
        qualification,
        skills,
        preferredCategory,
        experienceLevel,
        location,
      });
      // Automatically sign the newly registered candidate in
      signIn({ email, password, expectedRole: 'job_seeker' });
      refresh();
      toast('success', 'Account created!', 'Welcome to CareerConnect.');
      navigate('/seeker', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="text-center mb-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-terracotta">
          Join CareerConnect
        </p>
        <h1 className="font-display text-3xl font-semibold mt-1">Create an Account</h1>
        <p className="text-xs text-charcoal-500 dark:text-[#98A49D] mt-1">
          Select your account type to get started.
        </p>
      </div>

      <div className="cc-card p-6 space-y-5">
        {/* Account Type Selector */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAccountType('job_seeker')}
            className={`p-3.5 rounded-lg border text-left transition-colors ${
              accountType === 'job_seeker'
                ? 'border-emeraldBrand bg-emeraldBrand-50/70 dark:bg-emeraldBrand/15'
                : 'border-[#E4DFD4] dark:border-[#2C3530] hover:bg-warm-100'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <User className="w-4 h-4 text-emeraldBrand" />
              Job Seeker
            </div>
            <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D] mt-1">
              Discover roles, apply, and track status updates.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setAccountType('admin')}
            className={`p-3.5 rounded-lg border text-left transition-colors ${
              accountType === 'admin'
                ? 'border-charcoal bg-charcoal-50 dark:bg-[#232B27]'
                : 'border-[#E4DFD4] dark:border-[#2C3530] hover:bg-warm-100'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-terracotta" />
              Admin
            </div>
            <p className="text-[11px] text-charcoal-500 dark:text-[#98A49D] mt-1">
              Invite-only recruitment administration.
            </p>
          </button>
        </div>

        {accountType === 'admin' ? (
          <div className="rounded-lg border border-terracotta-200 dark:border-terracotta/40 bg-terracotta-50/60 dark:bg-terracotta/10 p-6 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-terracotta/15 text-terracotta flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-charcoal dark:text-[#F4F2EC]">
              Public Admin Registration Disabled
            </h2>
            <p className="text-xs sm:text-sm text-charcoal-600 dark:text-[#C0C8C3] max-w-md mx-auto leading-relaxed">
              For platform security, Administrator accounts cannot be created publicly. An initial
              administrator account is provisioned via development seed configuration.
            </p>
            <div className="pt-2 flex justify-center gap-2.5 flex-wrap">
              <Link to="/login" className="cc-btn-dark">
                Go to Admin Sign In
              </Link>
              <button
                type="button"
                onClick={() => setAccountType('job_seeker')}
                className="cc-btn-secondary"
              >
                Register as Job Seeker
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-[#F8EAE9] dark:bg-[#3A201E] border border-[#E8C8C6] text-xs font-semibold text-[#8F302B] dark:text-[#E8918C]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="su-name" className="cc-label">Full Name *</label>
                <input
                  id="su-name"
                  className="cc-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Kulkarni"
                  required
                />
              </div>
              <div>
                <label htmlFor="su-email" className="cc-label">Email Address *</label>
                <input
                  id="su-email"
                  type="email"
                  className="cc-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@example.com"
                  required
                />
              </div>
              <div>
                <label htmlFor="su-phone" className="cc-label">Phone Number *</label>
                <input
                  id="su-phone"
                  className="cc-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  required
                />
              </div>
              <div>
                <label htmlFor="su-location" className="cc-label">Location *</label>
                <input
                  id="su-location"
                  className="cc-input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Bengaluru, Karnataka"
                  required
                />
              </div>
              <div>
                <label htmlFor="su-pw" className="cc-label">Password *</label>
                <input
                  id="su-pw"
                  type="password"
                  className="cc-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, letters + numbers"
                  required
                />
              </div>
              <div>
                <label htmlFor="su-cpw" className="cc-label">Confirm Password *</label>
                <input
                  id="su-cpw"
                  type="password"
                  className="cc-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                />
              </div>
              <div>
                <label htmlFor="su-qual" className="cc-label">Qualification *</label>
                <select
                  id="su-qual"
                  className="cc-input"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                >
                  {QUALIFICATIONS.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="su-exp" className="cc-label">Experience Level *</label>
                <select
                  id="su-exp"
                  className="cc-input"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                >
                  {EXPERIENCE_LEVELS.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="su-cat" className="cc-label">Preferred Job Category *</label>
                <select
                  id="su-cat"
                  className="cc-input"
                  value={preferredCategory}
                  onChange={(e) => setPreferredCategory(e.target.value as JobCategory)}
                >
                  {JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <p className="cc-label">Skills *</p>
                <SkillTagInput skills={skills} onChange={setSkills} />
              </div>
            </div>

            <button type="submit" disabled={loading} className="cc-btn-primary w-full py-2.5">
              {loading ? 'Creating account...' : 'Create Job Seeker Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>

      <p className="text-center text-xs text-charcoal-600 dark:text-[#B5BFB9] mt-4">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-emeraldBrand hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
};
