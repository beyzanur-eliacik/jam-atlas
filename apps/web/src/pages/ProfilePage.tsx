import { updateProfileSchema } from '@jam-atlas/shared';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface SessionRow {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  revokedAt: string | null;
  lastSeenAt: string;
  createdAt: string;
}

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone ?? '');
      setBio(user.bio ?? '');
    }
  }, [user]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const data = await apiRequest<{
        sessions: SessionRow[];
        currentSessionId: string | null;
      }>('/api/auth/sessions');
      setSessions(data.sessions);
      setCurrentSessionId(data.currentSessionId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Oturumlar yüklenemedi.');
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSuccess(null);

    const parsed = updateProfileSchema.safeParse({
      fullName,
      phone: phone.trim() ? phone.trim() : null,
      bio: bio.trim() ? bio.trim() : null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Profil bilgilerini kontrol ediniz.');
      return;
    }

    setSaving(true);
    try {
      await apiRequest(`/api/users/${user.id}/profile`, {
        method: 'PATCH',
        body: parsed.data,
      });
      await refreshUser();
      setSuccess('Profil bilgileriniz güncellendi.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Profil güncellenemedi.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setError(null);
    try {
      await apiRequest(`/api/auth/sessions/${sessionId}`, { method: 'DELETE' });
      if (sessionId === currentSessionId) {
        await logout();
        return;
      }
      await loadSessions();
      setSuccess('Seçilen oturum iptal edildi.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Oturum iptal edilemedi.');
    }
  };

  const handleLogoutAll = async () => {
    setError(null);
    try {
      await apiRequest('/api/auth/logout-all', { method: 'POST' });
      await logout();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Oturumlar kapatılamadı.');
    }
  };

  if (!user) return null;

  return (
    <main>
      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      <div className="grid-2">
        <section className="card">
          <span className="badge">Profil Bilgileri</span>
          <h1 style={{ marginTop: '0.75rem' }}>{user.fullName}</h1>
          <p className="mono" style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {user.email}
          </p>

          <form className="form-stack" onSubmit={(e) => void handleSaveProfile(e)}>
            <div className="field">
              <label htmlFor="prof-fullname">Ad Soyad</label>
              <input
                id="prof-fullname"
                type="text"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="prof-phone">Telefon</label>
              <input
                id="prof-phone"
                type="tel"
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="prof-bio">Kısa Tanıtım</label>
              <textarea
                id="prof-bio"
                className="textarea"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Kaydediliyor...' : 'Profili Kaydet'}
              </button>
              <Link to="/change-password" className="btn">
                Parola Değiştir
              </Link>
            </div>
          </form>
        </section>

        <section className="card">
          <span className="badge">Yetki Bağlamları</span>
          <h2 style={{ marginTop: '0.75rem' }}>Atanmış Rolleriniz</h2>
          {user.roleAssignments.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>Henüz atanmış rol bulunmuyor.</p>
          ) : (
            <ul style={{ paddingLeft: '1.2rem' }}>
              {user.roleAssignments.map((r) => (
                <li key={r.id} style={{ marginBottom: '0.5rem' }}>
                  <strong className="mono">{r.roleCode}</strong> —{' '}
                  {r.event ? r.event.title : 'Global Platform'}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <span className="badge">Güvenlik</span>
            <h2 style={{ marginTop: '0.5rem', marginBottom: 0 }}>Oturum Geçmişi</h2>
          </div>
          <button type="button" className="btn btn-danger" onClick={() => void handleLogoutAll()}>
            Tüm Oturumları İptal Et
          </button>
        </div>

        {loadingSessions ? (
          <p role="status">Oturumlar yükleniyor...</p>
        ) : sessions.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Kayıtlı oturum bulunamadı.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Durum</th>
                  <th>IP</th>
                  <th>Son Görülme</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => {
                  const isCurrent = s.id === currentSessionId;
                  const isRevoked = Boolean(s.revokedAt);
                  return (
                    <tr key={s.id}>
                      <td>
                        {isRevoked ? (
                          <span className="badge">İptal Edildi</span>
                        ) : isCurrent ? (
                          <span className="badge">Aktif (Bu Cihaz)</span>
                        ) : (
                          <span className="badge">Aktif</span>
                        )}
                      </td>
                      <td className="mono">{s.ipAddress ?? '-'}</td>
                      <td>{new Date(s.lastSeenAt).toLocaleString('tr-TR')}</td>
                      <td>
                        {!isRevoked && (
                          <button
                            type="button"
                            className="btn"
                            onClick={() => void handleRevokeSession(s.id)}
                          >
                            İptal Et
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
