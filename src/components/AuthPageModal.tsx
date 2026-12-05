import { Lock, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { validateStudentSignupForm } from '../utils/commerce';

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  countryCity: string;
  educationLevel: string;
  targetGoal: string;
  whatsapp: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

interface AuthPanelProps {
  initialMode?: 'login' | 'signup';
  reasonMessage?: string | null;
  authError: string | null;
  onEmailLogin: (payload: LoginPayload) => Promise<void>;
  onEmailSignup: (payload: SignupPayload) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onClose?: () => void;
}

const EDUCATION_LEVELS = [
  'High School / A-Levels / FSc',
  'Undergraduate Student',
  'Graduate / Master’s Applicant',
  'Gap Year / Independent Scholar',
];

const TARGET_GOALS = [
  'IELTS / DET Test Prep',
  'SAT Digital Prep',
  'International University Admissions',
  'Research Mentorship & Scientific Writing',
  'Full Scholarship & Fee-Waiver Strategy',
];

export function AuthPanel({
  initialMode = 'signup',
  reasonMessage,
  authError,
  onEmailLogin,
  onEmailSignup,
  onGoogleSignIn,
  onClose,
}: AuthPanelProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [busy, setBusy] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Signup onboarding fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [countryCity, setCountryCity] = useState('');
  const [educationLevel, setEducationLevel] = useState(EDUCATION_LEVELS[0]);
  const [targetGoal, setTargetGoal] = useState(TARGET_GOALS[0]);
  const [whatsapp, setWhatsapp] = useState('');
  const [signupErrors, setSignupErrors] = useState<Record<string, string>>({});

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || loginPassword.length < 6) {
      setLoginError('Enter your email and password (minimum 6 characters).');
      return;
    }
    setLoginError(null);
    setBusy(true);
    try {
      await onEmailLogin({
        email: loginEmail.trim(),
        password: loginPassword,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateStudentSignupForm({
      name,
      email,
      password,
      countryCity,
      educationLevel,
      targetGoal,
      whatsapp,
    });

    if (!validation.isValid) {
      setSignupErrors(validation.errors as Record<string, string>);
      return;
    }

    setSignupErrors({});
    setBusy(true);
    try {
      await onEmailSignup({
        name: name.trim(),
        email: email.trim(),
        password,
        countryCity: countryCity.trim(),
        educationLevel,
        targetGoal,
        whatsapp: whatsapp.trim(),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Private Student Account</span>
          </div>
          <h2 className="mt-1.5 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
            {mode === 'signup'
              ? 'Create Your Scholar Account'
              : 'Sign In to Your Dashboard'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
            {reasonMessage ||
              'Access private course vaults, unlimited AI mock exams, and strictly isolated personal progress.'}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in modal"
            className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:bg-[#F8F7F4] dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-1 dark:border-slate-800 dark:bg-[#0B111E]">
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
            mode === 'signup'
              ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#111C2D] dark:text-white'
              : 'text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Up</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('login')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
            mode === 'login'
              ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#111C2D] dark:text-white'
              : 'text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Log In</span>
        </button>
      </div>

      {(authError || loginError) && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          {loginError || authError}
        </div>
      )}

      {mode === 'signup' ? (
        <form onSubmit={handleSignupSubmit} noValidate className="mt-5 space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="auth-signup-name"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Full Name *
              </label>
              <input
                id="auth-signup-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Amina Yusuf"
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              {signupErrors.name && (
                <p className="mt-1 text-[11px] text-red-600">{signupErrors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-signup-email"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Email Address *
              </label>
              <input
                id="auth-signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              {signupErrors.email && (
                <p className="mt-1 text-[11px] text-red-600">{signupErrors.email}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="auth-signup-password"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Password (6+ chars) *
              </label>
              <input
                id="auth-signup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              {signupErrors.password && (
                <p className="mt-1 text-[11px] text-red-600">{signupErrors.password}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-signup-country"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Country / City *
              </label>
              <input
                id="auth-signup-country"
                type="text"
                value={countryCity}
                onChange={(e) => setCountryCity(e.target.value)}
                placeholder="e.g. Pakistan / Chakdara"
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              {signupErrors.countryCity && (
                <p className="mt-1 text-[11px] text-red-600">
                  {signupErrors.countryCity}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="auth-signup-edu"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Current Education Level *
              </label>
              <select
                id="auth-signup-edu"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] py-2 pr-8 pl-3 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              >
                {EDUCATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="auth-signup-goal"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Target Goal *
              </label>
              <select
                id="auth-signup-goal"
                value={targetGoal}
                onChange={(e) => setTargetGoal(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] py-2 pr-8 pl-3 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              >
                {TARGET_GOALS.map((goal) => (
                  <option key={goal} value={goal}>
                    {goal}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-signup-wa"
              className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
            >
              WhatsApp / Phone (Optional)
            </label>
            <input
              id="auth-signup-wa"
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+92 300 1234567"
              className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
            />
            {signupErrors.whatsapp && (
              <p className="mt-1 text-[11px] text-red-600">{signupErrors.whatsapp}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="cta-tactile inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? 'Creating Account...' : 'Create Student Account'}</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleLoginSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="auth-login-email"
              className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
            >
              Email Address
            </label>
            <input
              id="auth-login-email"
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="auth-login-password"
              className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
            >
              Password
            </label>
            <input
              id="auth-login-password"
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="cta-tactile inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? 'Signing In...' : 'Log In with Email'}</span>
          </button>
        </form>
      )}

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#E5E2DC] dark:bg-slate-800" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
          OR
        </span>
        <span className="h-px flex-1 bg-[#E5E2DC] dark:bg-slate-800" />
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => void onGoogleSignIn()}
        className="cta-tactile inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-gray-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
      >
        <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
        <span>Continue with Google</span>
      </button>

      <p className="mt-4 text-[11px] leading-relaxed text-[#64748B] dark:text-slate-400">
        Your enrollments, study notes, and AI mock exam history are strictly isolated to your authenticated account ID.
      </p>
    </div>
  );
}

export function AuthModal({
  isOpen,
  onClose,
  ...props
}: AuthPanelProps & { isOpen: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Student Authentication"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <AuthPanel {...props} onClose={onClose} />
      </div>
    </div>
  );
}
