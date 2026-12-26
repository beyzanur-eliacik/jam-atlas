import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface TeamMemberItem {
  id: string;
  role: 'LEADER' | 'MEMBER';
  user?: { id: string; email: string };
}

interface TeamItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  status: string;
  maxMembers: number;
  tableNumber?: string | null;
  members: TeamMemberItem[];
}

export function TeamsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<TeamItem[]>(`/api/events/${eventId}/teams`)
      .then((data) => setTeams(data ?? []))
      .catch(() => setError('Takımlar yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading) return <div className="p-6">Takımlar yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Keşif Ekipleri</h1>
      {teams.length === 0 ? (
        <p className="text-gray-500">Henüz kurulmuş takım bulunmuyor.</p>
      ) : (
        <div className="grid gap-4">
          {teams.map((t) => (
            <div
              key={t.id}
              className="rounded-lg border p-4 bg-[#F4EFE6] text-[#1F2A33] shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{t.name}</h2>
                <span className="text-xs px-2 py-1 rounded bg-gray-100">{t.status}</span>
              </div>
              {t.description && <p className="text-sm text-gray-600">{t.description}</p>}
              <div className="text-xs text-gray-500 flex flex-wrap gap-4">
                <span>
                  Üyeler: {t.members.length} / {t.maxMembers}
                </span>
                {t.tableNumber && <span>Masa: {t.tableNumber}</span>}
              </div>
              <Link
                to={`/teams/${t.id}/heartbeats`}
                className="inline-block text-sm text-[#B34A22] hover:underline"
              >
                Feneri (Kalp Atışını) Görüntüle
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
