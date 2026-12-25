import { registerSchema } from '@jam-atlas/shared';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

export function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = registerSchema.safeParse({ fullName, email, phone, password });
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
      setPassword('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Kayıt işlemi başarısız oldu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="card">
      <span className="badge">Yeni Keşifçi Kaydı</span>
      <h1 style={{ marginTop: '0.75rem' }}>Hesap Oluştur</h1>
      <p style={{ color: 'var(--text-secondary)' }}>
        Kayıt sonrası e-postanıza (geliştirmede Mailpit) tek kullanımlık aktivasyon bağlantısı
        gönderilir.
      </p>

      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      <form className="form-stack" onSubmit={(e) => void handleSubmit(e)} noValidate>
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Kaydediliyor...' : 'Kayıt Ol'}
          </button>
          <Link to="/login">Zaten hesabım var</Link>
        </div>
      </form>
    </main>
  );
}
