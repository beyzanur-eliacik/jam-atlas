import { loginSchema } from '@jam-atlas/shared';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth, type AuthUser } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../lib/api-client';

export function LoginPage() {
  const { applyAuthenticatedUser } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Bilgilerinizi kontrol ediniz.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{ user: AuthUser; csrfToken: string }>('/api/auth/login', {
        method: 'POST',
        body: parsed.data,
      });
      applyAuthenticatedUser(data.user, data.csrfToken);
      if (data.user.mustChangePassword) {
        void navigate('/change-password');
      } else {
        void navigate('/profile');
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Giriş yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="card">
      <span className="badge">Harita Masasına Giriş</span>
      <h1 style={{ marginTop: '0.75rem' }}>Hesabınıza Giriş Yapın</h1>

      {error && <StatusBanner kind="error" message={error} />}

      <form className="form-stack" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="field">
          <label htmlFor="login-email">E-posta</label>
          <input
            id="login-email"
            type="email"
            className="input"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Parola</label>
          <input
            id="login-password"
            type="password"
            className="input"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
          <Link to="/forgot-password">Parolamı unuttum</Link>
          <Link to="/register">Hesap oluştur</Link>
        </div>
      </form>
    </main>
  );
}
