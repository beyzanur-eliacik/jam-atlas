import { forgotPasswordSchema } from '@jam-atlas/shared';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Geçerli bir e-posta giriniz.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: parsed.data,
      });
      setSuccess(data.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Talep gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="card">
      <span className="badge">Parola Kurtarma</span>
      <h1 style={{ marginTop: '0.75rem' }}>Parolamı Unuttum</h1>
      <p style={{ color: 'var(--text-secondary)' }}>
        Hesabınıza bağlı e-postayı girin; tek kullanımlık sıfırlama bağlantısı gönderilecektir.
      </p>

      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      <form className="form-stack" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="field">
          <label htmlFor="forgot-email">E-posta</label>
          <input
            id="forgot-email"
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
          </button>
          <Link to="/login">Girişe dön</Link>
        </div>
      </form>
    </main>
  );
}
