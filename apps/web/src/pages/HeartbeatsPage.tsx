import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Keşif Ekibi Feneri (Kalp Atışı)</h1>
      {items.length === 0 ? (
        <p className="text-gray-500">Henüz kalp atışı kaydı bulunmuyor.</p>
      ) : (
        <div className="grid gap-3">
          {items.map((h) => (
            <div
              key={h.id}
              className="rounded-lg border p-4 bg-[#F4EFE6] text-[#1F2A33] shadow-sm space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs px-2 py-0.5 rounded bg-[#6E8B74]/20 text-[#1F2A33] font-medium">
                  {h.mood}
                </span>
                <span className="text-xs text-gray-500">
                  {new Date(h.createdAt).toLocaleString('tr-TR')}
                </span>
              </div>
              <p className="text-sm text-gray-800">{h.summary}</p>
              {h.blockers && <p className="text-xs text-red-600">Engel: {h.blockers}</p>}
              {h.author?.email && (
                <div className="text-xs text-gray-500">Gönderen: {h.author.email}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
