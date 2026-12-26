import { type FormEvent, useEffect, useState } from 'react';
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

  if (loading) return <div className="p-6">Yükleniyor...</div>;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-[#1F2A33]">Oyun Teslimleri ve Yayın</h1>
      {error && <div className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <form
        onSubmit={(e) => void handleCreateSubmission(e)}
        className="rounded-lg border p-4 bg-[#F4EFE6] space-y-3"
      >
        <h2 className="text-base font-semibold text-[#1F2A33]">Yeni Oyun Teslimi Ekle</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            required
            placeholder="Takım UUID"
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="rounded border px-3 py-1.5 text-sm bg-white"
          />
          <input
            required
            placeholder="Oyun Başlığı"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded border px-3 py-1.5 text-sm bg-white"
          />
          <input
            required
            placeholder="Slug (ör. uzay-atlasi)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded border px-3 py-1.5 text-sm bg-white"
          />
          <input
            required
            placeholder="Kısa Özet"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="rounded border px-3 py-1.5 text-sm bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-[#1D5C7A] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? 'Ekleniyor...' : 'Oyunu Kaydet'}
        </button>
      </form>

      {items.length === 0 ? (
        <p className="text-gray-600">Bu bölgede henüz oyun teslimi bulunmuyor.</p>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => {
            const hasWebBuild = item.builds.some((b) => b.platform === 'WEB' && b.isPlayable);
            return (
              <div
                key={item.id}
                className="rounded-lg border p-4 bg-[#F4EFE6] text-[#1F2A33] shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                  <span className="text-xs px-2 py-1 rounded bg-[#6E8B74]/20 text-[#1F2A33]">
                    {item.status}
                  </span>
                </div>
                <p className="text-sm text-[#1F2A33]/80">{item.summary}</p>
                {item.team?.name && (
                  <div className="text-xs text-[#1D5C7A]">Keşif Ekibi: {item.team.name}</div>
                )}
                {hasWebBuild && (
                  <Link
                    to={`/submissions/${item.id}/play`}
                    className="inline-block text-sm font-medium text-[#B34A22] hover:underline"
                  >
                    İzole Oynatıcıda Aç
                  </Link>
                )}
                <div className="flex gap-2 pt-2 border-t border-[#1F2A33]/10">
                  <input
                    placeholder="WEB Build URL (https://...)"
                    value={buildUrls[item.id] ?? ''}
                    onChange={(e) =>
                      setBuildUrls((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="flex-1 rounded border px-3 py-1 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddBuild(item.id)}
                    className="rounded bg-[#B34A22] px-3 py-1 text-xs font-medium text-white hover:opacity-90"
                  >
                    Build Ekle
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
