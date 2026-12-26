import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest } from '../lib/api-client';

interface CreativeInputItem {
  id: string;
  ideaTitle: string;
  pitch: string;
  preferredRole: string;
  skills: string[];
  availability?: string | null;
  user?: { id: string; email: string };
}

export function CreativeInputPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [items, setItems] = useState<CreativeInputItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<CreativeInputItem[]>(`/api/events/${eventId}/creative-inputs`)
      .then((data) => setItems(data ?? []))
      .catch(() => setError('Yaratıcı girdiler yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading)
    return (
      <div className="card" role="status">
        Yükleniyor...
      </div>
    );
  if (error) return <StatusBanner kind="error" message={error} />;

  return (
    <main className="card">
      <span className="badge">Keşif Öncesi</span>
      <h1 style={{ marginTop: '0.5rem' }}>Yaratıcı Girdiler</h1>
      {items.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>Henüz yaratıcı girdi eklenmemiş.</p>
      ) : (
        <div className="atlas-list">
          {items.map((item) => (
            <article key={item.id} className="atlas-item">
              <div className="atlas-item-head">
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{item.ideaTitle}</h2>
                <span className="badge">{item.preferredRole}</span>
              </div>
              <p style={{ margin: '0.35rem 0', color: 'var(--text-secondary)' }}>{item.pitch}</p>
              <div className="atlas-actions">
                {item.skills.map((skill) => (
                  <span key={skill} className="badge">
                    {skill}
                  </span>
                ))}
              </div>
              {item.user?.email && (
                <div className="atlas-meta" style={{ marginTop: '0.5rem' }}>
                  Katılımcı: {item.user.email}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
