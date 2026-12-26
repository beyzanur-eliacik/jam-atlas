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

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2A33]">Medya, Sertifikalar ve Sponsorlar</h1>
        <p className="text-sm text-[#1F2A33]/75">
          Etkinlik galerisi, doğrulanan sertifikalar ve sponsor bütçe özeti
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1F2A33]">Sponsorlar ve Bütçe</h2>
          <span className="rounded bg-[#6E8B74]/20 px-3 py-1 text-sm font-medium text-[#1F2A33]">
            Toplam Bütçe: {totalBudget.toLocaleString('tr-TR')} TRY
          </span>
        </div>
        {sponsors.length === 0 ? (
          <p className="text-sm text-gray-600">Henüz sponsor eklenmemiş.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {sponsors.map((s) => (
              <div
                key={s.id}
                className="rounded-lg border p-4 bg-[#F4EFE6] text-[#1F2A33] shadow-sm space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-[#1D5C7A]/15 text-[#1D5C7A]">
                    {s.tier}
                  </span>
                </div>
                <div className="text-sm text-[#B34A22] font-medium">
                  {s.contributionAmount.toLocaleString('tr-TR')} {s.currency}
                </div>
                {s.websiteUrl && (
                  <a
                    href={s.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[#1D5C7A] hover:underline"
                  >
                    Web Sitesi
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#1F2A33]">Sertifikalar</h2>
        {certificates.length === 0 ? (
          <p className="text-sm text-gray-600">Henüz sertifika oluşturulmamış.</p>
        ) : (
          <div className="grid gap-2">
            {certificates.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded border p-3 bg-[#F4EFE6] text-sm text-[#1F2A33]"
              >
                <div>
                  <span className="font-medium">{c.user?.email ?? 'Katılımcı'}</span>{' '}
                  <span className="text-xs text-[#1F2A33]/70">· {c.role}</span>
                </div>
                <code className="text-xs px-2 py-0.5 rounded bg-[#1F2A33]/10">{c.code}</code>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#1F2A33]">Medya Galerisi</h2>
        {media.length === 0 ? (
          <p className="text-sm text-gray-600">Henüz medya eklenmemiş.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {media.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33] space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{m.title}</span>
                  <span className="text-xs text-[#1D5C7A]">{m.type}</span>
                </div>
                {m.caption && <p className="text-xs text-[#1F2A33]/75">{m.caption}</p>}
                <a
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#B34A22] hover:underline"
                >
                  Medyayı Aç
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
