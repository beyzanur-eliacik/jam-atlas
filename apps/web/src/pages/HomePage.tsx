import { useEffect, useState } from 'react';
import { healthResponseSchema, type HealthResponse } from '@jam-atlas/shared';

export function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then(async (res) => {
        const json: unknown = await res.json();
        const parsed = healthResponseSchema.parse(json);
        if (active) setHealth(parsed);
      })
      .catch(() => {
        if (active) setError('API sağlık kontrolüne şu an ulaşılamıyor.');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      <section className="card">
        <span className="badge">Faz 0 • Harita Masası İskeleti</span>
        <h1 style={{ marginTop: '0.75rem' }}>Jam Atlas Yönetim Platformu</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Balıkesir Üniversitesi Bilgisayar Mühendisliği Oyun Geliştirme Kampı ve Game Jam
          süreçlerini başvurudan arşive yöneten modüler platform iskeleti.
        </p>
      </section>

      <section className="card" aria-live="polite">
        <h2>API ve Veritabanı Durumu</h2>
        {error ? (
          <p style={{ color: 'var(--color-danger)' }}>{error}</p>
        ) : health ? (
          <p>
            Durum: <strong className="mono">{health.status}</strong> • Veritabanı:{' '}
            <strong className="mono">{health.checks.database}</strong>
          </p>
        ) : (
          <p style={{ color: 'var(--text-secondary)' }}>Bağlantı kontrol ediliyor...</p>
        )}
      </section>
    </main>
  );
}
