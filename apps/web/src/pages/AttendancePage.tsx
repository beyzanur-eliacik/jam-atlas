import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest } from '../lib/api-client';

interface AttendanceSummary {
  ratePercent: number;
  attendedCount: number;
  totalRequiredSessions: number;
  meetsThreshold: boolean;
}

export function AttendancePage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<AttendanceSummary>(`/api/events/${eventId}/attendance/me`)
      .then((data) => setSummary(data ?? null))
      .catch(() => setError('Yoklama özeti yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading)
    return (
      <div className="card" role="status">
        Yoklama durumu yükleniyor...
      </div>
    );
  if (error) return <StatusBanner kind="error" message={error} />;

  return (
    <main className="card">
      <span className="badge">Rota Devam Durumu</span>
      <h1 style={{ marginTop: '0.5rem' }}>Yoklama ve Devam Durumum</h1>
      {summary ? (
        <div className="atlas-stat" style={{ maxWidth: '380px' }}>
          <div className="atlas-stat-label">Katılım Oranı</div>
          <div className="atlas-stat-value">%{summary.ratePercent}</div>
          <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0' }}>
            Katılım: {summary.attendedCount} / {summary.totalRequiredSessions} zorunlu oturum
          </p>
          <span
            className="badge"
            style={{
              color: summary.meetsThreshold ? 'var(--color-success)' : 'var(--color-danger)',
              borderColor: summary.meetsThreshold ? 'var(--color-success)' : 'var(--color-danger)',
            }}
          >
            {summary.meetsThreshold ? 'Devam eşiği sağlandı' : 'Devam eşiğinin altında'}
          </span>
        </div>
      ) : (
        <p style={{ color: 'var(--text-secondary)' }}>Yoklama kaydı bulunamadı.</p>
      )}
    </main>
  );
}
