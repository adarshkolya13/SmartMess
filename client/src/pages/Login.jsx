// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Leaf, Loader2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center px-4">
      <div className="w-full max-w-[400px]">
        <div className="flex items-center gap-2.5 justify-center mb-8">
          <span className="grid place-items-center w-10 h-10 rounded-full bg-brand-500">
            <Leaf size={20} className="text-white" strokeWidth={2.25} />
          </span>
          <div className="text-left">
            <p className="font-extrabold text-[20px] text-white leading-none">SmartMess</p>
            <p className="text-[12px] text-ink-300 mt-1">Eat Smart. Waste Less.</p>
          </div>
        </div>

        <div className="bg-white rounded-card shadow-card p-7 sm:p-8">
          <h1 className="text-[19px] font-extrabold text-ink-900">Admin Login</h1>
          <p className="text-[13.5px] text-ink-500 mt-1 mb-6">Sign in to manage today's mess operations.</p>

          {error && (
            <div className="flex items-center gap-2 bg-rose-bg text-rose-text rounded-xl px-3.5 py-3 text-[13px] mb-4">
              <AlertTriangle size={15} className="shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="admin@smartmess.edu" required />
            <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" required />

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 transition-colors text-white text-[14px] font-semibold rounded-xl py-3 mt-2"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? 'Signing in…' : 'Login'}
            </button>
          </form>
        </div>

        <p className="text-center text-ink-300 text-[12px] mt-6">
          No account? Register one via <code className="text-ink-300/80">POST /api/auth/register</code> — see the server README.
        </p>
      </div>
    </div>
  );
}

function Field({ label, type, value, onChange, placeholder, required }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-ink-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="mt-1.5 w-full rounded-xl border border-surface-bg bg-surface-bg focus:bg-white focus:border-brand-400 px-3.5 py-2.5 text-[14px] outline-none transition-colors"
      />
    </label>
  );
}
