import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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

  if (loading) return <div className="p-6">Eğitim oturumları yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Eğitim Kampı Oturumları</h1>
      {sessions.length === 0 ? (
        <p className="text-gray-500">Henüz planlanmış eğitim oturumu bulunmuyor.</p>
      ) : (
        <div className="grid gap-4">
          {sessions.map((s) => (
            <div key={s.id} className="rounded-lg border p-4 shadow-sm bg-white">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{s.title}</h2>
                <span className="text-xs px-2 py-1 rounded bg-gray-100">
                  {s.isAttendanceRequired ? 'Yoklama Zorunlu' : 'İsteğe Bağlı'}
                </span>
              </div>
              {s.description && <p className="text-sm text-gray-600 mt-1">{s.description}</p>}
              <div className="text-xs text-gray-500 mt-2 flex flex-wrap gap-4">
                <span>Başlangıç: {new Date(s.startsAt).toLocaleString('tr-TR')}</span>
                <span>Planlanan: {s.plannedMinutes} dk</span>
                {s.actualMinutes != null && <span>Gerçekleşen: {s.actualMinutes} dk</span>}
                {s.location && <span>Konum: {s.location}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}