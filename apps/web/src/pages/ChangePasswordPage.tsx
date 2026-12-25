import { changePasswordSchema } from '@jam-atlas/shared';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth, type AuthUser } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../lib/api-client';

export function ChangePasswordPage() {
  const { user, applyAuthenticatedUser } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Parola kurallarını kontrol ediniz.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{
        message: string;
        user: AuthUser;
        csrfToken: string;
      }>('/api/auth/change-password', {
        method: 'POST',
        body: parsed.data,
      });
      applyAuthenticatedUser(data.user, data.csrfToken);
      setSuccess(data.message);
      setCurrentPassword('');
      setNewPassword('');
      void navigate('/profile');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Parola değiştirilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="card">
      <span className="badge">
        {user?.mustChangePassword ? 'Zorunlu İlk Giriş Güncellemesi' : 'Güvenlik'}
      </span>
      <h1 style={{ marginTop: '0.75rem' }}>Parola Değiştir</h1>
      <p style={{ color: 'var(--text-secondary)' }}>
        Parolanız güncellendiğinde güvenlik gereği diğer tüm açık oturumlarınız sonlandırılır.
      </p>

      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      <form className="form-stack" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="field">
          <label htmlFor="cp-current">Mevcut (veya Geçici) Parola</label>
          <input
            id="cp-current"
            type="password"
            className="input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="cp-new">Yeni Parola (en az 10 karakter, büyük/küçük harf ve rakam)</label>
          <input
            id="cp-new"
            type="password"
            className="input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Kaydediliyor...' : 'Parolayı Güncelle'}
        </button>
      </form>
    </main>
  );
}
