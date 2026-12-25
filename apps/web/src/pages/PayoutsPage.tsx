import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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

  if (loading) return <div className="p-6">Hakediş defteri yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Eğitmen Hakediş Defteri</h1>
        <a
          href={`/api/events/${eventId}/payouts/export.csv`}
          className="px-3 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          CSV İndir
        </a>
      </div>
      {entries.length === 0 ? (
        <p className="text-gray-500">Görüntülenecek hakediş kaydı bulunmuyor.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="p-3">Tür</th>
                <th className="p-3">Süre (dk)</th>
                <th className="p-3">Saatlik Ücret</th>
                <th className="p-3">Tutar</th>
                <th className="p-3">Durum</th>
                <th className="p-3">Not</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="p-3">{e.entryType}</td>
                  <td className="p-3">{e.appliedMinutes}</td>
                  <td className="p-3">
                    {e.appliedHourlyRate} {e.currency}
                  </td>
                  <td className="p-3 font-medium">
                    {e.amount} {e.currency}
                  </td>
                  <td className="p-3">{e.status}</td>
                  <td className="p-3 text-gray-600">{e.note ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}