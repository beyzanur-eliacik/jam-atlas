import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface GameBuildItem {
  id: string;
  platform: string;
  version: string;
  entryUrl: string;
  isPlayable: boolean;
}

interface SubmissionItem {
  id: string;
  title: string;
  summary: string;
  status: string;
  team?: { id: string; name: string };
  builds: GameBuildItem[];
}

export function SubmissionsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [items, setItems] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<SubmissionItem[]>(`/api/events/${eventId}/submissions`)
      .then((data) => setItems(data ?? []))
      .catch(() => setError('Oyun teslimleri yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold text-[#1F2A33]">Oyun Teslimleri ve Yayın</h1>
      {items.length === 0 ? (
        <p className="text-gray-600">Bu bölgede henüz oyun teslimi bulunmuyor.</p>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => {
            const hasWebBuild = item.builds.some((b) => b.platform === 'WEB' && b.isPlayable);
            return (
              <div key={item.id} className="rounded-lg border p-4 bg-[#F4EFE6] text-[#1F2A33] shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                  <span className="text-xs px-2 py-1 rounded bg-[#6E8B74]/20 text-[#1F2A33]">{item.status}</span>
                </div>
                <p className="text-sm text-[#1F2A33]/80">{item.summary}</p>
                {item.team?.name && <div className="text-xs text-[#1D5C7A]">Keşif Ekibi: {item.team.name}</div>}
                {hasWebBuild && (
                  <Link to={`/submissions/${item.id}/play`} className="inline-block text-sm font-medium text-[#B34A22] hover:underline">
                    İzole Oynatıcıda Aç
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
