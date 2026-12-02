import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/journal';
  const [form, setForm] = useState({ username: '', displayName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Start a diary · Reel Diary';
  }, []);

  if (user) return <Navigate to={from} replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[a-zA-Z0-9_.]{3,24}$/.test(form.username)) {
      return setError('Username must be 3–24 characters: letters, numbers, dots or underscores.');
    }
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      await register(form);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout quote="Some people keep photographs. You keep the credits." cite="— the house rules">
      <form className="auth-card" onSubmit={submit}>
        <p className="eyebrow">Admit one</p>
        <h1>Start your diary</h1>
        {error && <p className="form-error">{error}</p>}
        <div className="field-row">
          <div className="field">
            <label htmlFor="rg-user">Username</label>
            <input id="rg-user" className="input" autoComplete="username" value={form.username} onChange={set('username')} placeholder="e.g. kurosawa_fan" required />
          </div>
          <div className="field">
            <label htmlFor="rg-name">Display name</label>
            <input id="rg-name" className="input" value={form.displayName} onChange={set('displayName')} placeholder="Optional" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="rg-email">Email</label>
          <input id="rg-email" type="email" className="input" autoComplete="email" value={form.email} onChange={set('email')} required />
        </div>
        <div className="field">
          <label htmlFor="rg-pw">Password</label>
          <input id="rg-pw" type="password" className="input" autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="At least 8 characters" required />
        </div>
        <button className="btn btn--primary btn--block" disabled={busy}>
          {busy ? 'Creating your diary…' : 'Create account'}
        </button>
        <p className="auth-card__alt">
          Already have one?{' '}
          <Link to="/login" state={location.state}>
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
