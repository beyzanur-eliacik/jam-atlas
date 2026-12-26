import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AwardIcon,
  CompassIcon,
  GamepadIcon,
  KeyIcon,
  MapPinIcon,
  RouteIcon,
  ScrollPenIcon,
} from '../components/AtlasIcons';
import { apiRequest } from '../lib/api-client';

interface HealthStatus {
  status?: string;
  db?: string;
  database?: string;
}

interface HomeEventSummary {
  id: string;
  slug: string;
  title: string;
  year: number;
  status: string;
  description: string | null;
  programmerQuota: number;
  designerQuota: number;
  computedStage: string;
}

const STAGE_LABELS: Record<string, string> = {
  upcoming: 'Yaklaşıyor',
  application: 'Başvuru Açık',
  training: 'Eğitim Kampı',
  jam: 'Game Jam',
  results: 'Sonuçlar',
  completed: 'Arşiv',
};

export function HomePage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [events, setEvents] = useState<HomeEventSummary[]>([]);

  useEffect(() => {
    apiRequest<HealthStatus>('/api/health')
      .then((data) => setHealth(data))
      .catch(() => setHealth({ status: 'offline', db: 'down' }));

    apiRequest<{ events: HomeEventSummary[] }>('/api/events')
      .then((res) => setEvents(res.events.slice(0, 2)))
      .catch(() => setEvents([]));
  }, []);

  const apiOk = health?.status === 'ok';
  const dbStatus = health?.db ?? health?.database ?? (apiOk ? 'up' : 'down');

  return (
    <main>
      <section className="atlas-hero">
        <div>
          <div className="atlas-kicker">
            <span>Balıkesir Üniversitesi</span>
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>
            Oyun Geliştirme Kampı ve Game Jam Atlası
          </h1>
          <p className="atlas-lead">
            Başvurudan eğitim rotasına, takım eşleşmesinden izole HTML5 oyun teslimine ve pasaport
            damgalı sertifikalara kadar tüm dönemi tek harita masasında yönetin.
          </p>
          <div className="atlas-actions">
            <Link to="/events" className="btn btn-primary">
              <MapPinIcon />
              Bölgeleri Keşfet
            </Link>
            <Link to="/applications/track" className="btn">
              <CompassIcon />
              Başvuru Takip
            </Link>
            <Link to="/certificates/verify" className="btn">
              <AwardIcon />
              Belge Doğrula
            </Link>
            <Link to="/login" className="btn">
              <KeyIcon />
              Hesaba Giriş / Kayıt
            </Link>
          </div>
        </div>

        <aside className="atlas-hero-compass" aria-label="Kamp koordinat özeti">
          <svg
            width="92"
            height="92"
            viewBox="0 0 100 100"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="40" strokeDasharray="3 3" />
            <circle cx="50" cy="50" r="28" />
            <polygon
              points="50,12 57,43 88,50 57,57 50,88 43,57 12,50 43,43"
              opacity="0.22"
              fill="currentColor"
            />
            <polygon points="50,18 54,46 50,50 46,46" fill="#c8521a" stroke="none" />
            <polygon
              points="50,82 54,54 50,50 46,54"
              fill="currentColor"
              stroke="none"
              opacity="0.6"
            />
          </svg>
          <div className="mono" style={{ fontSize: '0.78rem', marginTop: '0.5rem' }}>
            39.6484° N · 27.8826° E
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Harita Masası · Dönem Arşivi
          </div>
        </aside>
      </section>

      <section className="card">
        <div className="atlas-item-head" style={{ marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Kamp Rotası</h2>
          <span className="badge">4 Aşamalı Süreç</span>
        </div>
        <div className="atlas-route-grid">
          <div className="atlas-route-step">
            <div className="atlas-step-icon">
              <ScrollPenIcon size={17} />
            </div>
            <div className="atlas-step-num">01 · BAŞVURU</div>
            <strong>Adaylık &amp; Seçim</strong>
            <p
              style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}
            >
              BAÜN e-postası, PDF transkript doğrulaması ve ağırlıklı kriter değerlendirmesi.
            </p>
          </div>
          <div className="atlas-route-step">
            <div className="atlas-step-icon">
              <RouteIcon size={17} />
            </div>
            <div className="atlas-step-num">02 · ROTA</div>
            <strong>Eğitim &amp; Yoklama</strong>
            <p
              style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}
            >
              Oturum materyalleri, süreli QR yoklama takibi ve şeffaf eğitmen hakediş defteri.
            </p>
          </div>
          <div className="atlas-route-step">
            <div className="atlas-step-icon">
              <GamepadIcon size={17} />
            </div>
            <div className="atlas-step-num">03 · KEŞİF</div>
            <strong>Takım &amp; Game Jam</strong>
            <p
              style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}
            >
              Sert kurallı uyumluluk skoru, fener kalp atışı ve izole HTML5 oyun teslimi.
            </p>
          </div>
          <div className="atlas-route-step">
            <div className="atlas-step-icon">
              <AwardIcon size={17} />
            </div>
            <div className="atlas-step-num">04 · DAMGA</div>
            <strong>Oylama &amp; Atlas</strong>
            <p
              style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}
            >
              Ağırlıklı jüri puanları, QR doğrulamalı PDF sertifika ve kalıcı etkinlik arşivi.
            </p>
          </div>
        </div>
      </section>

      {events.length > 0 && (
        <section className="card">
          <div className="atlas-item-head" style={{ marginBottom: '1rem' }}>
            <h2 style={{ margin: 0 }}>Güncel Etkinlik Bölgeleri</h2>
            <Link to="/events">Tümünü gör</Link>
          </div>
          <div className="grid-2">
            {events.map((evt) => (
              <article key={evt.id} className="atlas-item">
                <div className="atlas-item-head">
                  <span className="badge">{evt.year}</span>
                  <span className="badge">
                    {STAGE_LABELS[evt.computedStage] ?? evt.computedStage}
                  </span>
                </div>
                <h3 className="atlas-icon-row" style={{ marginBottom: '0.35rem' }}>
                  <MapPinIcon size={17} />
                  {evt.title}
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 0 }}>
                  {evt.description ?? 'Etkinlik detaylarını inceleyin.'}
                </p>
                <div className="atlas-actions">
                  <Link className="btn btn-primary" to={`/events/${evt.slug}`}>
                    <CompassIcon />
                    Bölgeyi İncele
                  </Link>
                  <Link className="btn" to={`/events/${evt.slug}/apply`}>
                    <ScrollPenIcon />
                    Başvur
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <footer className="atlas-footer-status">
        <span>Jam Atlas · Balıkesir Üniversitesi</span>
        <span className="mono">
          Servis: {health ? (apiOk ? 'Çevrimiçi' : 'Çevrimdışı') : '...'} · Veritabanı:{' '}
          {health ? dbStatus : '...'}
        </span>
      </footer>
    </main>
  );
}
