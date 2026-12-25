import { useCallback, useEffect, useState } from 'react';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface MyApplicationItem {
  id: string;
  roleTrack: string;
  status: string;
  decisionDeadlineAt: string | null;
  invitedAt: string | null;
  respondedAt: string | null;
  event: { id: string; slug: string; title: string; year: number };
}

export function ApplicationDecisionPage() {
  const [items, setItems] = useState<MyApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ applications: MyApplicationItem[] }>('/api/applications/my');
      setItems(res.applications);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Başvurular yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function respond(applicationId: string, decision: 'accept' | 'decline') {
    setError(null);
    setSuccess(null);
    try {
      const res = await apiRequest<{ status: string }>(
        `/api/applications/${applicationId}/respond`,
        { method: 'POST', body: { decision } },
      );
      setSuccess(
        res.status === 'confirmed'
          ? 'Katılımınız onaylandı! Etkinlik katılımcı rolünüz tanımlandı.'
          : 'Daveti reddettiniz; kontenjan sıradaki yedek adaya açıldı.',
      );
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Yanıt kaydedilemedi.');
    }
  }

  return (
    <section className="card" style={{ maxWidth: 760, margin: '0 auto' }}>
      <h1>Kabul ve Davet Yanıtlarım</h1>
      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}
      {loading ? (
        <p>Yükleniyor...</p>
      ) : items.length === 0 ? (
        <p className="muted">Hesabınıza bağlı kabul veya başvuru kaydı bulunmuyor.</p>
      ) : (
        <div className="stack">
          {items.map((item) => {
            const awaiting = item.status === 'accepted' || item.status === 'waitlist_invited';
            return (
              <article key={item.id} className="card">
                <h3>
                  {item.event.title} ({item.event.year})
                </h3>
                <p>
                  Alan: <strong>{item.roleTrack}</strong> | Durum: <code>{item.status}</code>
                </p>
                {item.decisionDeadlineAt && (
                  <p className="muted">
                    Son Yanıt Tarihi: {new Date(item.decisionDeadlineAt).toLocaleString('tr-TR')}
                  </p>
                )}
                {awaiting && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-primary"
                      type="button"
                      onClick={() => void respond(item.id, 'accept')}
                    >
                      Katılımı Onayla
                    </button>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => void respond(item.id, 'decline')}
                    >
                      Reddet
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
