import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { HeartPulse, Lock, Mail, ShieldCheck, User, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('role') === 'admin' ? 'admin' : 'staff';
  const [authAction, setAuthAction] = useState('login');
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();

  if (!loading && user) {
    return <Navigate to="/staff/overview" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (authAction === 'register') {
        await register(fullName, email, password);
      } else {
        await login(email, password);
      }
      navigate('/staff/overview');
    } catch (err) {
      setError(
        err.response?.data?.error ||
          (authAction === 'register' ? 'Unable to register account.' : 'Invalid email or password.')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0b2545] via-[#133868] to-[#0f4c75] p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-8">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-200 mb-5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0b2545] via-[#1d4ed8] to-[#0d9488] text-white flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0b2545]">
              {authAction === 'register'
                ? 'Create Staff Account'
                : mode === 'admin'
                  ? 'Admin Portal Login'
                  : 'Staff Portal Login'}
            </h1>
            <p className="text-xs text-slate-500">CarePlus Multispeciality Hospital</p>
          </div>
        </div>

        {authAction === 'login' && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-5" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'staff'}
              onClick={() => { setMode('staff'); setError(''); }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                mode === 'staff'
                  ? 'bg-white text-[#0b2545] shadow-xs'
                  : 'text-slate-600 hover:text-[#0b2545]'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Staff
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'admin'}
              onClick={() => { setMode('admin'); setError(''); }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                mode === 'admin'
                  ? 'bg-white text-[#0b2545] shadow-xs'
                  : 'text-slate-600 hover:text-[#0b2545]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {authAction === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. / Staff Full Name"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              {authAction === 'register'
                ? 'Email'
                : mode === 'admin'
                  ? 'Admin Email'
                  : 'Staff Email'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  authAction === 'login' && mode === 'admin'
                    ? 'admin@careplushospital.com'
                    : 'staff@careplushospital.com'
                }
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={authAction === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={authAction === 'register' ? 'At least 6 characters' : 'Enter your password'}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold text-sm shadow-sm transition disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? authAction === 'register'
                ? 'Creating account...'
                : 'Signing in...'
              : authAction === 'register'
                ? 'Register Account'
                : mode === 'admin'
                  ? 'Sign In as Admin'
                  : 'Sign In as Staff'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-600">
          {authAction === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => { setAuthAction('register'); setError(''); }}
                className="text-[#1d4ed8] font-semibold hover:underline cursor-pointer"
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setAuthAction('login'); setError(''); }}
                className="text-[#1d4ed8] font-semibold hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-200 text-center">
          <Link to="/" className="text-xs text-[#1d4ed8] font-medium hover:underline">
            ← Back to Hospital Website
          </Link>
        </div>
      </div>
    </div>
  );
}
