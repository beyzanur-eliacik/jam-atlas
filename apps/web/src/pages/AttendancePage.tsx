import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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

  if (loading) return <div className="p-6">Yoklama durumu yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Yoklama ve Devam Durumum</h1>
      {summary ? (
        <div className="rounded-lg border p-5 bg-white shadow-sm space-y-2 max-w-md">
          <div className="text-3xl font-bold">%{summary.ratePercent}</div>
          <p className="text-sm text-gray-600">
            Katılım: {summary.attendedCount} / {summary.totalRequiredSessions} zorunlu oturum
          </p>
          <span
            className={`inline-block text-xs px-2 py-1 rounded ${summary.meetsThreshold ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
          >
            {summary.meetsThreshold ? 'Devam eşiği sağlandı' : 'Devam eşiğinin altında'}
          </span>
        </div>
      ) : (
        <p className="text-gray-500">Yoklama kaydı bulunamadı.</p>
      )}
    </div>
  );
}
