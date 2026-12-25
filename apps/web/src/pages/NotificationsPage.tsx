import { useCallback, useEffect, useState } from 'react';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  event: { slug: string; title: string } | null;
}

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ notifications: NotificationRow[] }>(
        '/api/announcements/notifications/me',
      );
      setItems(res.notifications);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Bildirimler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const markRead = async (id: string) => {
    try {
      await apiRequest(`/api/announcements/notifications/${id}/read`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Bildirim güncellenemedi.');
    }
  };

  return (
    <main className="card">
      <span className="badge">Bildirim Merkezi</span>
      <h1 style={{ marginTop: '0.5rem' }}>Bildirimlerim</h1>
      {error && <StatusBanner kind="error" message={error} />}
      {loading ? (
        <p role="status">Yükleniyor...</p>
      ) : items.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>Henüz bildiriminiz yok.</p>
      ) : (
        <div className="form-stack" style={{ maxWidth: '100%' }}>
          {items.map((n) => (
            <div
              key={n.id}
              className="swatch"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '1rem',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <strong>{n.title}</strong>
                  <span className="badge">{n.readAt ? 'Okundu' : 'Yeni'}</span>
                  {n.event && <span className="badge">{n.event.title}</span>}
                </div>
                <p style={{ margin: '0.35rem 0 0' }}>{n.body}</p>
              </div>
              {!n.readAt && (
                <button type="button" className="btn" onClick={() => void markRead(n.id)}>
                  Okundu İşaretle
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
