import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest } from '../lib/api-client';

interface PayoutEntry {
  id: string;
  sessionId: string;
  instructorId: string;
  entryType: 'ORIGINAL' | 'ADJUSTMENT';
  appliedHourlyRate: string;
  appliedMinutes: number;
  amount: string;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'PAID';
  note?: string | null;
  createdAt: string;
}

export function PayoutsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [entries, setEntries] = useState<PayoutEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<PayoutEntry[]>(`/api/events/${eventId}/payouts/me`)
      .then((data) => setEntries(data ?? []))
      .catch(() => setError('Hakediş kayıtları yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading)
    return (
      <div className="card" role="status">
        Hakediş defteri yükleniyor...
      </div>
    );
  if (error) return <StatusBanner kind="error" message={error} />;

  return (
    <main className="card">
      <div className="atlas-item-head" style={{ marginBottom: '1rem' }}>
        <div>
          <span className="badge">Şeffaf Defter (Append-Only)</span>
          <h1 style={{ marginTop: '0.5rem', marginBottom: 0 }}>Eğitmen Hakediş Defteri</h1>
        </div>
        <a href={`/api/events/${eventId}/payouts/export.csv`} className="btn btn-primary">
          CSV İndir
        </a>
      </div>
      {entries.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>Görüntülenecek hakediş kaydı bulunmuyor.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tür</th>
                <th>Süre (dk)</th>
                <th>Saatlik Ücret</th>
                <th>Tutar</th>
                <th>Durum</th>
                <th>Not</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td>{e.entryType}</td>
                  <td>{e.appliedMinutes}</td>
                  <td>
                    {e.appliedHourlyRate} {e.currency}
                  </td>
                  <td>
                    <strong>
                      {e.amount} {e.currency}
                    </strong>
                  </td>
                  <td>
                    <span className="badge">{e.status}</span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{e.note ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
