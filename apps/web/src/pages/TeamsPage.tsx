import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { UsersIcon } from '../components/AtlasIcons';
import { StatusBanner } from '../components/StatusBanner';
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

  if (loading)
    return (
      <div className="card" role="status">
        Takımlar yükleniyor...
      </div>
    );
  if (error) return <StatusBanner kind="error" message={error} />;

  return (
    <main className="card">
      <span className="badge">Keşif Ekipleri</span>
      <h1 className="atlas-icon-row" style={{ marginTop: '0.5rem', display: 'flex' }}>
        <UsersIcon size={24} />
        Keşif Ekipleri
      </h1>
      {teams.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>Henüz kurulmuş takım bulunmuyor.</p>
      ) : (
        <div className="grid-2">
          {teams.map((t) => (
            <article key={t.id} className="atlas-item">
              <div className="atlas-item-head">
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{t.name}</h2>
                <span className="badge">{t.status}</span>
              </div>
              {t.description && (
                <p style={{ margin: '0.35rem 0', color: 'var(--text-secondary)' }}>
                  {t.description}
                </p>
              )}
              <div className="atlas-meta" style={{ marginBottom: '0.75rem' }}>
                <span>
                  Üyeler: {t.members.length} / {t.maxMembers}
                </span>
                {t.tableNumber && <span>Masa: {t.tableNumber}</span>}
              </div>
              <Link to={`/teams/${t.id}/heartbeats`} className="btn">
                Feneri (Kalp Atışını) Görüntüle
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
