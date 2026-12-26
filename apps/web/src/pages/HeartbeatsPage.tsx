import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest } from '../lib/api-client';

interface HeartbeatItem {
  id: string;
  mood: 'GREAT' | 'GOOD' | 'STRUGGLING' | 'BLOCKED';
  summary: string;
  blockers?: string | null;
  createdAt: string;
  author?: { id: string; email: string };
}

export function HeartbeatsPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const [items, setItems] = useState<HeartbeatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!teamId) return;
    apiRequest<HeartbeatItem[]>(`/api/teams/${teamId}/heartbeats`)
      .then((data) => setItems(data ?? []))
      .catch(() => setError('Kalp atışları yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [teamId]);

  if (loading)
    return (
      <div className="card" role="status">
        Yükleniyor...
      </div>
    );
  if (error) return <StatusBanner kind="error" message={error} />;

  return (
    <main className="card">
      <span className="badge">Jam Kalp Atışı</span>
      <h1 style={{ marginTop: '0.5rem' }}>Keşif Ekibi Feneri</h1>
      {items.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>Henüz kalp atışı kaydı bulunmuyor.</p>
      ) : (
        <div className="atlas-list">
          {items.map((h) => (
            <article key={h.id} className="atlas-item">
              <div className="atlas-item-head">
                <span className={`beacon-badge mood-${h.mood}`}>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M9 21h6M10 21l1-11h2l1 11M9 10h6M12 3v3M5 7l2 1.5M19 7l-2 1.5" />
                  </svg>
                  {h.mood}
                </span>
                <span className="atlas-meta">{new Date(h.createdAt).toLocaleString('tr-TR')}</span>
              </div>
              <p style={{ margin: '0.35rem 0' }}>{h.summary}</p>
              {h.blockers && (
                <p
                  style={{ margin: '0.25rem 0', fontSize: '0.88rem', color: 'var(--color-danger)' }}
                >
                  Engel: {h.blockers}
                </p>
              )}
              {h.author?.email && <div className="atlas-meta">Gönderen: {h.author.email}</div>}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
