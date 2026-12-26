import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest } from '../lib/api-client';

interface TrainingSession {
  id: string;
  title: string;
  description?: string | null;
  startsAt: string;
  endsAt: string;
  plannedMinutes: number;
  actualMinutes?: number | null;
  location?: string | null;
  isAttendanceRequired: boolean;
}

export function TrainingSessionsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<TrainingSession[]>(`/api/events/${eventId}/training/sessions`)
      .then((data) => setSessions(data ?? []))
      .catch(() => setError('Eğitim oturumları yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading)
    return (
      <div className="card" role="status">
        Eğitim oturumları yükleniyor...
      </div>
    );
  if (error) return <StatusBanner kind="error" message={error} />;

  return (
    <main className="card">
      <span className="badge">Eğitim Rotası</span>
      <h1 style={{ marginTop: '0.5rem' }}>Eğitim Kampı Oturumları</h1>
      {sessions.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>
          Henüz planlanmış eğitim oturumu bulunmuyor.
        </p>
      ) : (
        <div className="atlas-list">
          {sessions.map((s) => (
            <article key={s.id} className="atlas-item">
              <div className="atlas-item-head">
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{s.title}</h2>
                <span className="badge">
                  {s.isAttendanceRequired ? 'Yoklama Zorunlu' : 'İsteğe Bağlı'}
                </span>
              </div>
              {s.description && (
                <p style={{ margin: '0.35rem 0', color: 'var(--text-secondary)' }}>
                  {s.description}
                </p>
              )}
              <div className="atlas-meta">
                <span>Başlangıç: {new Date(s.startsAt).toLocaleString('tr-TR')}</span>
                <span>Planlanan: {s.plannedMinutes} dk</span>
                {s.actualMinutes != null && <span>Gerçekleşen: {s.actualMinutes} dk</span>}
                {s.location && <span>Konum: {s.location}</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
