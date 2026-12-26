import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface MediaAssetItem {
  id: string;
  title: string;
  type: string;
  url: string;
  caption?: string | null;
}

interface CertificateItem {
  id: string;
  role: string;
  code: string;
  issuedAt: string;
  user?: { email: string };
}

interface SponsorItem {
  id: string;
  name: string;
  tier: string;
  contributionAmount: number;
  currency: string;
  websiteUrl?: string | null;
}

interface SponsorsResponse {
  sponsors: SponsorItem[];
  totalBudget: number;
}

export function EventShowcasePage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [media, setMedia] = useState<MediaAssetItem[]>([]);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [sponsors, setSponsors] = useState<SponsorItem[]>([]);
  const [totalBudget, setTotalBudget] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    Promise.all([
      apiRequest<MediaAssetItem[]>(`/api/events/${eventId}/media`),
      apiRequest<CertificateItem[]>(`/api/events/${eventId}/certificates`).catch(() => []),
      apiRequest<SponsorsResponse>(`/api/events/${eventId}/sponsors`),
    ])
      .then(([mediaData, certData, sponsorData]) => {
        setMedia(mediaData ?? []);
        setCertificates(certData ?? []);
        setSponsors(sponsorData?.sponsors ?? []);
        setTotalBudget(sponsorData?.totalBudget ?? 0);
      })
      .catch(() => setError('Etkinlik vitrin verileri yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading)
    return (
      <div className="card" role="status">
        Yükleniyor...
      </div>
    );
  if (error) return <div className="banner banner-error">{error}</div>;

  return (
    <main>
      <section className="card">
        <span className="badge">Etkinlik Vitrini</span>
        <h1 style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>
          Medya, Sertifikalar ve Sponsorlar
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Etkinlik galerisi, doğrulanan sertifikalar ve sponsor bütçe özeti
        </p>
      </section>

      <section className="card">
        <div className="atlas-item-head" style={{ marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Sponsorlar ve Bütçe</h2>
          <span className="badge">Toplam Bütçe: {totalBudget.toLocaleString('tr-TR')} TRY</span>
        </div>
        {sponsors.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Henüz sponsor eklenmemiş.</p>
        ) : (
          <div className="grid-2">
            {sponsors.map((s) => (
              <article key={s.id} className="atlas-item">
                <div className="atlas-item-head">
                  <strong>{s.name}</strong>
                  <span className="badge">{s.tier}</span>
                </div>
                <div style={{ color: 'var(--color-accent)', fontWeight: 700, margin: '0.25rem 0' }}>
                  {s.contributionAmount.toLocaleString('tr-TR')} {s.currency}
                </div>
                {s.websiteUrl && (
                  <a href={s.websiteUrl} target="_blank" rel="noreferrer">
                    Web Sitesi
                  </a>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Sertifikalar</h2>
        {certificates.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Henüz sertifika oluşturulmamış.</p>
        ) : (
          <div className="atlas-list">
            {certificates.map((c) => (
              <div key={c.id} className="atlas-item atlas-item-head">
                <div>
                  <strong>{c.user?.email ?? 'Katılımcı'}</strong>{' '}
                  <span className="atlas-meta" style={{ display: 'inline' }}>
                    · {c.role}
                  </span>
                </div>
                <code className="badge">{c.code}</code>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Medya Galerisi</h2>
        {media.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Henüz medya eklenmemiş.</p>
        ) : (
          <div className="grid-2">
            {media.map((m) => (
              <article key={m.id} className="atlas-item">
                <div className="atlas-item-head">
                  <strong>{m.title}</strong>
                  <span className="badge">{m.type}</span>
                </div>
                {m.caption && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{m.caption}</p>
                )}
                <a href={m.url} target="_blank" rel="noreferrer">
                  Medyayı Aç
                </a>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
