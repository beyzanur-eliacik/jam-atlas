import { loginSchema, registerSchema } from '@jam-atlas/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth, type AuthUser } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface LoginPageProps {
  initialMode?: 'login' | 'register';
}

export function LoginPage({ initialMode = 'login' }: LoginPageProps) {
  const { applyAuthenticatedUser } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Giris alanlari
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Kayit alanlari
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError(null);
    setSuccess(null);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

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

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email: regEmail,
      phone,
      password: regPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Form alanlarını kontrol ediniz.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{ message: string }>('/api/auth/register', {
        method: 'POST',
        body: parsed.data,
      });
      setSuccess(data.message);
      setRegPassword('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Kayıt işlemi başarısız oldu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="card" style={{ maxWidth: '580px', margin: '0 auto' }}>
      <div
        role="tablist"
        aria-label="Hesap işlemleri"
        style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={`btn ${mode === 'login' ? 'btn-primary' : ''}`}
          onClick={() => switchMode('login')}
        >
          Giriş Yap
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={`btn ${mode === 'register' ? 'btn-primary' : ''}`}
          onClick={() => switchMode('register')}
        >
          Kayıt Ol
        </button>
      </div>

      {mode === 'login' ? (
        <>
          <span className="badge">Harita Masasına Giriş</span>
          <h1 style={{ marginTop: '0.75rem' }}>Hesabınıza Giriş Yapın</h1>

          {error && <StatusBanner kind="error" message={error} />}

          <form className="form-stack" onSubmit={(e) => void handleLoginSubmit(e)} noValidate>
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

            <div
              style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}
            >
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
              </button>
              <Link to="/forgot-password">Parolamı unuttum</Link>
            </div>
          </form>
        </>
      ) : (
        <>
          <span className="badge">Yeni Keşifçi Kaydı</span>
          <h1 style={{ marginTop: '0.75rem' }}>Hesap Oluştur</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Kayıt sonrası e-postanıza (geliştirmede Mailpit) tek kullanımlık aktivasyon bağlantısı
            gönderilir. Güvenlik gereği tüm yeni kayıtlar yalnızca <strong>Başvuru Sahibi</strong>{' '}
            rolüyle açılır; katılımcı, organizatör, eğitmen ve jüri yetkileri kabul veya yetkili
            atamasıyla tanımlanır.
          </p>

          {error && <StatusBanner kind="error" message={error} />}
          {success && <StatusBanner kind="success" message={success} />}

          <form className="form-stack" onSubmit={(e) => void handleRegisterSubmit(e)} noValidate>
            <div className="field">
              <label htmlFor="reg-fullname">Ad Soyad</label>
              <input
                id="reg-fullname"
                type="text"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-email">E-posta</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-phone">Telefon (isteğe bağlı)</label>
              <input
                id="reg-phone"
                type="tel"
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="reg-password">
                Parola (en az 10 karakter, büyük/küçük harf ve rakam)
              </label>
              <input
                id="reg-password"
                type="password"
                className="input"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Kaydediliyor...' : 'Kayıt Ol'}
              </button>
            </div>
          </form>
        </>
      )}
    </main>
  );
}
