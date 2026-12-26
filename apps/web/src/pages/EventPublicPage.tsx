import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AwardIcon,
  CalendarIcon,
  CompassIcon,
  GamepadIcon,
  MapPinIcon,
  RouteIcon,
  ScrollPenIcon,
} from '../components/AtlasIcons';
import { EventThemeProvider, type ThemeSnapshotData } from '../components/EventThemeProvider';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface EventDetail {
  id: string;
  slug: string;
  title: string;
  year: number;
  status: string;
  description: string | null;
  location: string | null;
  contactEmail: string | null;
  rulesMarkdown: string | null;
  programmerQuota: number;
  designerQuota: number;
  computedStage: string;
  isPreviewMode: boolean;
  countdown: { label: string; targetAt: string } | null;
  activeThemeSnapshot: ThemeSnapshotData | null;
  config: {
    sponsors?: Array<{ name: string; category: string }>;
    featuredOrganizers?: Array<{ name: string; title: string }>;
    featuredInstructors?: Array<{ name: string; title: string }>;
  };
  faqs: Array<{ id: string; question: string; answer: string }>;
  scheduleItems: Array<{
    id: string;
    stage: string;
    title: string;
    startsAt: string;
    endsAt: string;
  }>;
}

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  scheduledAt: string | null;
  createdAt: string;
}

const ROUTE_STAGES = [
  { key: 'application', code: '01', label: 'Başvuru' },
  { key: 'training', code: '02', label: 'Eğitim Kampı' },
  { key: 'jam', code: '03', label: 'Game Jam' },
  { key: 'results', code: '04', label: 'Sonuçlar & Arşiv' },
] as const;

function getStageIndex(stage: string): number {
  if (stage === 'application') return 0;
  if (stage === 'training') return 1;
  if (stage === 'jam') return 2;
  if (stage === 'results' || stage === 'completed') return 3;
  return -1;
}

function formatRemaining(targetIso: string): string {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  return `${days}g ${hours}s ${mins}dk`;
}

export function EventPublicPage() {
  const { user } = useAuth();
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const preview = searchParams.get('preview') === '1';

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [remainingText, setRemainingText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);

    apiRequest<{ event: EventDetail }>(
      `/api/events/by-slug/${encodeURIComponent(slug)}${preview ? '?preview=1' : ''}`,
    )
      .then(async (res) => {
        setEvent(res.event);
        const annRes = await apiRequest<{ announcements: AnnouncementItem[] }>(
          `/api/announcements/events/${res.event.id}`,
        ).catch(() => ({ announcements: [] }));
        setAnnouncements(annRes.announcements);
      })
      .catch((err) =>
        setError(err instanceof ApiClientError ? err.message : 'Etkinlik yüklenemedi.'),
      )
      .finally(() => setLoading(false));
  }, [slug, preview]);

  useEffect(() => {
    if (!event?.countdown) return;
    const target = event.countdown.targetAt;
    setRemainingText(formatRemaining(target));
    const timer = setInterval(() => setRemainingText(formatRemaining(target)), 30_000);
    return () => clearInterval(timer);
  }, [event?.countdown]);

  if (loading)
    return (
      <div className="card" role="status">
        Etkinlik yükleniyor...
      </div>
    );
  if (error) return <StatusBanner kind="error" message={error} />;
  if (!event) return <div className="card">Etkinlik bulunamadı.</div>;

  const theme = event.activeThemeSnapshot;

  return (
    <EventThemeProvider theme={theme}>
      <main>
        {event.isPreviewMode && (
          <StatusBanner
            kind="info"
            message="Ön izleme modu aktif: Yayımlanmamış son tema taslağını görüyorsunuz."
          />
        )}

        <section className="card">
          {theme?.coverUrl && (
            <img
              src={theme.coverUrl}
              alt={`${event.title} kapak görseli`}
              style={{
                width: '100%',
                maxHeight: '240px',
                objectFit: 'cover',
                borderRadius: '10px',
                marginBottom: '1rem',
              }}
            />
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {theme?.logoUrl && (
              <img
                src={theme.logoUrl}
                alt={`${event.title} logosu`}
                style={{ width: '64px', height: '64px', objectFit: 'contain', borderRadius: '8px' }}
              />
            )}
            <div>
              <div
                style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}
              >
                <span className="badge">{event.year}</span>
                <span className="badge">Aşama: {event.computedStage}</span>
                {theme && <span className="badge">Tema v{theme.version}</span>}
              </div>
              <h1 style={{ marginBottom: '0.25rem' }}>{event.title}</h1>
              <div
                className="atlas-actions"
                style={{ marginTop: '0.65rem', marginBottom: '0.5rem' }}
              >
                <Link className="btn btn-primary" to={`/events/${event.slug}/apply`}>
                  <ScrollPenIcon />
                  Başvur
                </Link>
                <Link className="btn" to="/applications/track">
                  <CompassIcon />
                  Başvuru Takip
                </Link>
                {user && (
                  <Link className="btn" to={`/events/${event.id}/journey`}>
                    <RouteIcon />
                    Kişisel Yolculuğum
                  </Link>
                )}
              </div>
              {user && (
                <div className="atlas-module-grid" style={{ marginBottom: '0.85rem' }}>
                  <div className="atlas-module-group">
                    <h3 className="atlas-icon-row">
                      <RouteIcon size={15} />
                      Eğitim &amp; Yoklama
                    </h3>
                    <div className="atlas-actions">
                      <Link className="btn" to={`/events/${event.id}/training`}>
                        Eğitim Rotası
                      </Link>
                      <Link className="btn" to={`/events/${event.id}/attendance`}>
                        Yoklama
                      </Link>
                      <Link className="btn" to={`/events/${event.id}/payouts`}>
                        Hakedişler
                      </Link>
                    </div>
                  </div>
                  <div className="atlas-module-group">
                    <h3 className="atlas-icon-row">
                      <GamepadIcon size={15} />
                      Keşif &amp; Teslim
                    </h3>
                    <div className="atlas-actions">
                      <Link className="btn" to={`/events/${event.id}/creative-inputs`}>
                        Yaratıcı Girdi
                      </Link>
                      <Link className="btn" to={`/events/${event.id}/teams`}>
                        Keşif Ekipleri
                      </Link>
                      <Link className="btn" to={`/events/${event.id}/submissions`}>
                        Oyun Teslimleri
                      </Link>
                    </div>
                  </div>
                  <div className="atlas-module-group">
                    <h3 className="atlas-icon-row">
                      <AwardIcon size={15} />
                      Oylama &amp; Arşiv
                    </h3>
                    <div className="atlas-actions">
                      <Link className="btn" to={`/events/${event.id}/voting`}>
                        Oylama &amp; Sonuçlar
                      </Link>
                      <Link className="btn" to={`/events/${event.id}/showcase`}>
                        Vitrin &amp; Sponsorlar
                      </Link>
                      <Link className="btn" to={`/events/${event.id}/archive`}>
                        Arşiv &amp; Rapor
                      </Link>
                    </div>
                  </div>
                </div>
              )}
              <p className="atlas-icon-row" style={{ color: 'var(--text-secondary)', margin: 0 }}>
                <MapPinIcon size={15} />
                <span>
                  {event.location ?? 'Konum açıklanacak'} •{' '}
                  {event.contactEmail ?? 'İletişim eklenmedi'}
                </span>
              </p>
            </div>
          </div>

          <p style={{ marginTop: '1rem' }}>{event.description}</p>

          <div className="atlas-stepper" aria-label="Etkinlik aşama rotası">
            {ROUTE_STAGES.map((st, idx) => {
              const currentIdx = getStageIndex(event.computedStage);
              const isDone = currentIdx > idx;
              const isActive = currentIdx === idx;
              return (
                <div
                  key={st.key}
                  className={`atlas-step-node ${isActive ? 'is-active' : isDone ? 'is-done' : ''}`}
                >
                  <div className="atlas-step-code">
                    {st.code} · {isActive ? 'AKTİF' : isDone ? 'TAMAMLANDI' : 'BEKLİYOR'}
                  </div>
                  <div className="atlas-step-label">{st.label}</div>
                </div>
              );
            })}
          </div>

          {event.countdown && (
            <div className="banner banner-info">
              <strong>{event.countdown.label}:</strong>{' '}
              <span className="mono">{remainingText}</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <span className="badge">Programcı Kontenjanı: {event.programmerQuota}</span>
            <span className="badge">Tasarımcı Kontenjanı: {event.designerQuota}</span>
          </div>
        </section>

        <div className="grid-2">
          <section className="card">
            <h2 className="atlas-icon-row">
              <CalendarIcon size={18} />
              Kurallar ve Program
            </h2>
            <p style={{ whiteSpace: 'pre-wrap' }}>
              {event.rulesMarkdown ?? 'Kurallar henüz eklenmedi.'}
            </p>
            {event.scheduleItems.length > 0 && (
              <ul>
                {event.scheduleItems.map((item) => (
                  <li key={item.id}>
                    <strong>{item.title}</strong> ({item.stage}) —{' '}
                    {new Date(item.startsAt).toLocaleString('tr-TR')}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>Duyurular</h2>
            {announcements.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>Henüz yayımlanmış duyuru yok.</p>
            ) : (
              announcements.map((a) => (
                <div
                  key={a.id}
                  style={{
                    borderBottom: '1px solid var(--border-subtle)',
                    paddingBottom: '0.75rem',
                    marginBottom: '0.75rem',
                  }}
                >
                  <strong>{a.title}</strong>
                  <p style={{ margin: '0.25rem 0' }}>{a.body}</p>
                </div>
              ))
            )}
          </section>
        </div>

        <div className="grid-2">
          <section className="card">
            <h2>Organizatör, Eğitmen ve Sponsorlar</h2>
            {(event.config.featuredOrganizers ?? []).map((p, i) => (
              <p key={`org-${i}`}>
                Organizatör: <strong>{p.name}</strong> — {p.title}
              </p>
            ))}
            {(event.config.featuredInstructors ?? []).map((p, i) => (
              <p key={`ins-${i}`}>
                Eğitmen: <strong>{p.name}</strong> — {p.title}
              </p>
            ))}
            {(event.config.sponsors ?? []).map((s, i) => (
              <p key={`sp-${i}`}>
                Sponsor: <strong>{s.name}</strong> ({s.category})
              </p>
            ))}
          </section>

          <section className="card">
            <h2>Sıkça Sorulan Sorular</h2>
            {event.faqs.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>SSS öğesi yok.</p>
            ) : (
              event.faqs.map((faq) => (
                <details key={faq.id} style={{ marginBottom: '0.75rem' }}>
                  <summary style={{ fontWeight: 600, cursor: 'pointer' }}>{faq.question}</summary>
                  <p style={{ marginTop: '0.35rem' }}>{faq.answer}</p>
                </details>
              ))
            )}
          </section>
        </div>
      </main>
    </EventThemeProvider>
  );
}
