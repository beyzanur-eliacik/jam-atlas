import { activateAccountSchema } from '@jam-atlas/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

export function ActivatePage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';

  const [token, setToken] = useState(initialToken);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const runActivation = async (candidateToken: string) => {
    setError(null);
    setSuccess(null);

    const parsed = activateAccountSchema.safeParse({ token: candidateToken });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Geçersiz aktivasyon kodu.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{ message: string }>('/api/auth/activate', {
        method: 'POST',
        body: parsed.data,
      });
      setSuccess(data.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Aktivasyon başarısız oldu.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (initialToken) {
      void runActivation(initialToken);
    }
  }, [initialToken]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runActivation(token);
  };

  return (
    <main className="card">
      <span className="badge">Hesap Aktivasyonu</span>
      <h1 style={{ marginTop: '0.75rem' }}>Hesabınızı Etkinleştirin</h1>

      {submitting && <StatusBanner kind="info" message="Aktivasyon doğrulanıyor..." />}
      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="activate-token">Aktivasyon Kodu</label>
          <input
            id="activate-token"
            type="text"
            className="input mono"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            Hesabı Etkinleştir
          </button>
          <Link to="/login">Giriş sayfasına dön</Link>
        </div>
      </form>
    </main>
  );
}
