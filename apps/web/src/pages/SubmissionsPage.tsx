import { type FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GamepadIcon } from '../components/AtlasIcons';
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

  const [teamId, setTeamId] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [buildUrls, setBuildUrls] = useState<Record<string, string>>({});

  const loadItems = () => {
    if (!eventId) return;
    apiRequest<SubmissionItem[]>(`/api/events/${eventId}/submissions`)
      .then((data) => setItems(data ?? []))
      .catch(() => setError('Oyun teslimleri yüklenemedi.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadItems();
  }, [eventId]);

  const handleCreateSubmission = async (e: FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/api/events/${eventId}/submissions`, {
        method: 'POST',
        body: { teamId, title, slug, summary },
      });
      setTeamId('');
      setTitle('');
      setSlug('');
      setSummary('');
      loadItems();
    } catch {
      setError('Oyun teslimi oluşturulamadı. Alanları kontrol edin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddBuild = async (submissionId: string) => {
    const entryUrl = buildUrls[submissionId]?.trim();
    if (!entryUrl) return;
    setError(null);
    try {
      await apiRequest(`/api/submissions/${submissionId}/builds`, {
        method: 'POST',
        body: { platform: 'WEB', version: '1.0.0', entryUrl, isPlayable: true },
      });
      setBuildUrls((prev) => ({ ...prev, [submissionId]: '' }));
      loadItems();
    } catch {
      setError('Build eklenemedi. Geçerli bir URL girdiğinizden emin olun.');
    }
  };

  if (loading)
    return (
      <div className="card" role="status">
        Yükleniyor...
      </div>
    );

  return (
    <main>
      <section className="card">
        <span className="badge">Game Jam Teslimleri</span>
        <h1 className="atlas-icon-row" style={{ marginTop: '0.5rem', display: 'flex' }}>
          <GamepadIcon size={24} />
          Oyun Teslimleri ve Yayın
        </h1>
        {error && (
          <div className="banner banner-error" role="alert">
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={(e) => void handleCreateSubmission(e)}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: 0 }}>Yeni Oyun Teslimi Ekle</h2>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="sub-team-id">Takım UUID</label>
              <input
                id="sub-team-id"
                required
                className="input"
                placeholder="Takım UUID"
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="sub-title">Oyun Başlığı</label>
              <input
                id="sub-title"
                required
                className="input"
                placeholder="Oyun Başlığı"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="sub-slug">Slug</label>
              <input
                id="sub-slug"
                required
                className="input"
                placeholder="ör. uzay-atlasi"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="sub-summary">Kısa Özet</label>
              <input
                id="sub-summary"
                required
                className="input"
                placeholder="Kısa Özet"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>
          </div>
          <div>
            <button type="submit" disabled={submitting} className="btn btn-primary">
              {submitting ? 'Ekleniyor...' : 'Oyunu Kaydet'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        {items.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>
            Bu bölgede henüz oyun teslimi bulunmuyor.
          </p>
        ) : (
          <div className="atlas-list">
            {items.map((item) => {
              const hasWebBuild = item.builds.some((b) => b.platform === 'WEB' && b.isPlayable);
              return (
                <article key={item.id} className="atlas-item">
                  <div className="atlas-item-head">
                    <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{item.title}</h2>
                    <span className="badge">{item.status}</span>
                  </div>
                  <p style={{ margin: '0.35rem 0', color: 'var(--text-secondary)' }}>
                    {item.summary}
                  </p>
                  {item.team?.name && (
                    <div className="atlas-meta" style={{ marginBottom: '0.5rem' }}>
                      Keşif Ekibi: {item.team.name}
                    </div>
                  )}
                  {hasWebBuild && (
                    <Link to={`/submissions/${item.id}/play`} className="btn btn-primary">
                      İzole Oynatıcıda Aç
                    </Link>
                  )}
                  <div className="atlas-inline-form">
                    <input
                      placeholder="WEB Build URL (https://...)"
                      value={buildUrls[item.id] ?? ''}
                      onChange={(e) =>
                        setBuildUrls((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="input"
                      style={{ flex: 1, minWidth: '220px' }}
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddBuild(item.id)}
                      className="btn"
                    >
                      Build Ekle
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
