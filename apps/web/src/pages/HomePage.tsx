import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface HealthStatus {
  status?: string;
  db?: string;
  database?: string;
}

export function HomePage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    apiRequest<HealthStatus>('/api/health')
      .then((data) => setHealth(data))
      .catch(() => setHealth({ status: 'offline', db: 'down' }))
      .finally(() => setChecking(false));
  }, []);

  const apiOk = health?.status === 'ok';
  const dbStatus = health?.db ?? health?.database ?? (apiOk ? 'up' : 'down');
  const dbOk = dbStatus === 'up' || dbStatus === 'ok';

  return (
    <div style={{ maxWidth: '880px', margin: '40px auto', padding: '0 16px' }}>
      <div
        style={{
          background: 'rgba(15, 23, 32, 0.85)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '14px',
          overflow: 'hidden',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.35)',
        }}
      >
        {/* Üst Koordinat ve Canlı Durum Şeridi */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 24px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            fontSize: '12px',
            fontFamily: 'monospace',
            color: '#94A3B8',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#B34A22',
                display: 'inline-block',
              }}
            />
            <span>JAM ATLAS</span>
            <span style={{ opacity: 0.4 }}>·</span>
            <span>39.6484° N, 27.8826° E</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: checking ? '#F59E0B' : apiOk ? '#6E8B74' : '#B34A22',
                  display: 'inline-block',
                }}
              />
              API: {checking ? '...' : (health?.status ?? 'offline')}
            </span>
            <span style={{ opacity: 0.4 }}>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: checking ? '#F59E0B' : dbOk ? '#6E8B74' : '#B34A22',
                  display: 'inline-block',
                }}
              />
              DB: {checking ? '...' : dbStatus}
            </span>
          </div>
        </div>

        {/* Ana Karşılama Alanı */}
        <div
          style={{
            padding: '36px 24px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '24px',
          }}
        >
          <div style={{ maxWidth: '520px' }}>
            <h1
              style={{
                margin: '0 0 10px 0',
                fontSize: '28px',
                fontWeight: 700,
                color: '#F4EFE6',
                letterSpacing: '-0.02em',
              }}
            >
              Jam Atlas Harita Masası
            </h1>
            <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: '#94A3B8' }}>
              Başvurudan takım eşleşmesine, oyun tesliminden sertifika ve arşive kadar tüm game jam
              bölgelerini tek panelden takip et.
            </p>
          </div>

          <Link
            to="/events"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '11px 22px',
              borderRadius: '8px',
              background: '#B34A22',
              color: '#F4EFE6',
              fontSize: '14px',
              fontWeight: 600,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            Etkinlikleri Keşfet
          </Link>
        </div>
      </div>
    </div>
  );
}
