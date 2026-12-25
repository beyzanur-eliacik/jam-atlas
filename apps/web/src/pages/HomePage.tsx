import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { healthResponseSchema, type HealthResponse } from '@jam-atlas/shared';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { user, activeContext } = useAuth();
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
        <span className="badge">Faz 1 • Kimlik, Oturum ve Yetki Katmanı</span>
        <h1 style={{ marginTop: '0.75rem' }}>Jam Atlas Yönetim Platformu</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Balıkesir Üniversitesi Bilgisayar Mühendisliği Oyun Geliştirme Kampı ve Game Jam
          süreçlerini başvurudan arşive yöneten modüler platform.
        </p>

        {user ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
            <span className="badge">Aktif Bağlam: {activeContext.roleCode ?? 'Rol Yok'}</span>
            <Link to="/profile" className="btn btn-primary">
              Profilime Git
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
            <Link to="/login" className="btn btn-primary">
              Giriş Yap
            </Link>
            <Link to="/register" className="btn">
              Kayıt Ol
            </Link>
          </div>
        )}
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
