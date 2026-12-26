import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CompassIcon, MapPinIcon } from '../components/AtlasIcons';
import type { ThemeSnapshotData } from '../components/EventThemeProvider';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface EventListItem {
  id: string;
  slug: string;
  title: string;
  year: number;
  status: string;
  description: string | null;
  location: string | null;
  programmerQuota: number;
  designerQuota: number;
  computedStage: string;
  activeThemeSnapshot: ThemeSnapshotData | null;
}

export function EventsCatalogPage() {
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [yearFilter, setYearFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const query = yearFilter ? `?year=${encodeURIComponent(yearFilter)}` : '';
    apiRequest<{ events: EventListItem[] }>(`/api/events${query}`)
      .then((res) => setEvents(res.events))
      .catch((err) =>
        setError(err instanceof ApiClientError ? err.message : 'Etkinlikler yüklenemedi.'),
      )
      .finally(() => setLoading(false));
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
        <div className="card" role="status">
          Etkinlikler yükleniyor...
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
