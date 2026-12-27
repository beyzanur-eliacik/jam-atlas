import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CompassIcon, MapPinIcon } from '../components/AtlasIcons';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';
import {
  readCachedEvents,
  writeCachedEvents,
  type CachedEventListItem,
} from '../lib/events-cache';

export function EventsCatalogPage() {
  const [yearFilter, setYearFilter] = useState('');
  const [events, setEvents] = useState<CachedEventListItem[]>(() => readCachedEvents('') ?? []);
  const [loading, setLoading] = useState(() => readCachedEvents('') === null);
  const [slowLoad, setSlowLoad] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const cached = readCachedEvents(yearFilter);
    if (cached) {
      setEvents(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setSlowLoad(false);
    setError(null);

    const slowTimer = window.setTimeout(() => {
      if (active) setSlowLoad(true);
    }, 2500);

    const query = yearFilter ? `?year=${encodeURIComponent(yearFilter)}` : '';
    apiRequest<{ events: CachedEventListItem[] }>(`/api/events${query}`)
      .then((res) => {
        if (!active) return;
        setEvents(res.events);
        writeCachedEvents(yearFilter, res.events);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof ApiClientError ? err.message : 'Etkinlikler yüklenemedi.';
        setError(msg);
      })
      .finally(() => {
        window.clearTimeout(slowTimer);
        if (active) {
          setLoading(false);
          setSlowLoad(false);
        }
      });

    return () => {
      active = false;
      window.clearTimeout(slowTimer);
    };
  }, [yearFilter]);

  return (
    <main>
      <section className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div>
            <span className="badge">Atlas Bölgeleri</span>
            <h1 style={{ marginTop: '0.5rem' }}>Etkinlikler ve Arşiv</h1>
          </div>
          <div className="field" style={{ width: '160px' }}>
            <label htmlFor="year-filter">Yıl Filtresi</label>
            <input
              id="year-filter"
              type="number"
              className="input"
              placeholder="Tümü"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            />
          </div>
        </div>
      </section>

      {error && <StatusBanner kind="error" message={error} />}
      {loading ? (
        <div role="status" aria-live="polite">
          {slowLoad && (
            <div className="card" style={{ marginBottom: '1rem' }}>
              Sunucu uyandırılıyor, etkinlikler birkaç saniye içinde yüklenecek...
            </div>
          )}
          <div className="grid-2" aria-hidden="true">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="card skeleton-card">
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.85rem' }}>
                  <div className="skeleton-line" style={{ width: '56px', height: '1.35rem' }} />
                  <div className="skeleton-line" style={{ width: '76px', height: '1.35rem' }} />
                </div>
                <div
                  className="skeleton-line"
                  style={{ width: '78%', height: '1.5rem', marginBottom: '0.75rem' }}
                />
                <div className="skeleton-line" style={{ width: '100%', marginBottom: '0.45rem' }} />
                <div className="skeleton-line" style={{ width: '65%', marginBottom: '1rem' }} />
                <div className="skeleton-line" style={{ width: '140px', height: '2.25rem' }} />
              </div>
            ))}
          </div>
        </div>
      ) : events.length === 0 ? (
        <div className="card">Seçili kritere uygun etkinlik bulunamadı.</div>
      ) : (
        <div className="grid-2">
          {events.map((evt) => (
            <article
              key={evt.id}
              className="card"
              style={{
                borderTop: `6px solid ${evt.activeThemeSnapshot?.primaryColor ?? 'var(--color-primary)'}`,
              }}
            >
              <div
                style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}
              >
                <span className="badge">{evt.year}</span>
                <span className="badge">{evt.status}</span>
                <span className="badge">{evt.computedStage}</span>
              </div>
              <h2 className="atlas-icon-row">
                <MapPinIcon size={18} />
                {evt.title}
              </h2>
              <p style={{ color: 'var(--text-secondary)' }}>{evt.description ?? 'Açıklama yok.'}</p>
              <p style={{ fontSize: '0.9rem' }}>
                Kontenjan: <strong>{evt.programmerQuota}</strong> Programcı /{' '}
                <strong>{evt.designerQuota}</strong> Tasarımcı
              </p>
              <Link to={`/events/${evt.slug}`} className="btn btn-primary">
                <CompassIcon />
                Bölgeyi İncele
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
