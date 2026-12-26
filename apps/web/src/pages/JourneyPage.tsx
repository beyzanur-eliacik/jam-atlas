import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface JourneySummary {
  teamCount: number;
  submissionCount: number;
  votesCast: number;
  certificateCount: number;
}

interface JourneyCertificate {
  id: string;
  role: string;
  code: string;
  issuedAt: string;
  status: string;
}

interface TimelineEntry {
  date: string;
  category: string;
  title: string;
  detail: string;
}

interface JourneyResponse {
  event: { id: string; title: string; createdAt: string };
  summary: JourneySummary;
  certificates: JourneyCertificate[];
  timeline: TimelineEntry[];
}

export function JourneyPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [data, setData] = useState<JourneyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<JourneyResponse>(`/api/events/${eventId}/journey/me`)
      .then((res) => setData(res))
      .catch(() => setError('Kişisel yolculuk verileri yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading)
    return (
      <div className="card" role="status">
        Yükleniyor...
      </div>
    );
  if (error || !data)
    return <div className="banner banner-error">{error ?? 'Veri bulunamadı.'}</div>;

  return (
    <main>
      <section className="card">
        <span className="badge">Pasaport &amp; Yolculuk</span>
        <h1 style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>Kişisel Yolculuğum</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          {data.event.title} — Yalnızca size ait başvuru, görev ve belge çizelgesi
        </p>
      </section>

      <section className="atlas-stat-grid">
        <div className="atlas-stat">
          <div className="atlas-stat-label">Ekip</div>
          <div className="atlas-stat-value">{data.summary.teamCount}</div>
        </div>
        <div className="atlas-stat">
          <div className="atlas-stat-label">Oyun Teslimi</div>
          <div className="atlas-stat-value">{data.summary.submissionCount}</div>
        </div>
        <div className="atlas-stat">
          <div className="atlas-stat-label">Kullanılan Oy</div>
          <div className="atlas-stat-value">{data.summary.votesCast}</div>
        </div>
        <div className="atlas-stat">
          <div className="atlas-stat-label">Belge / Sertifika</div>
          <div className="atlas-stat-value">{data.summary.certificateCount}</div>
        </div>
      </section>

      <section className="card">
        <h2>Zaman Çizelgesi</h2>
        <div className="atlas-timeline">
          {data.timeline.map((item, idx) => (
            <article key={idx} className="atlas-item">
              <div className="atlas-item-head">
                <span className="badge" style={{ color: 'var(--color-accent)' }}>
                  {item.category}
                </span>
                <span className="atlas-meta">
                  {new Date(item.date).toLocaleDateString('tr-TR')}
                </span>
              </div>
              <div style={{ fontWeight: 700 }}>{item.title}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {item.detail}
              </div>
            </article>
          ))}
        </div>
      </section>

      {data.certificates.length > 0 && (
        <section className="card">
          <h2>Belgelerim (Pasaport Damgası)</h2>
          <div className="atlas-list">
            {data.certificates.map((c) => {
              const revoked = c.status === 'İPTAL';
              return (
                <div key={c.id} className={`passport-card ${revoked ? 'is-revoked' : ''}`}>
                  <div className="passport-stamp">
                    <svg
                      className="passport-seal-svg"
                      viewBox="0 0 80 80"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <circle cx="40" cy="40" r="34" strokeDasharray="4 3" />
                      <circle cx="40" cy="40" r="26" />
                      <polygon
                        points="40,17 44,33 60,33 47,42 52,58 40,48 28,58 33,42 20,33 36,33"
                        fill="currentColor"
                        fillOpacity="0.16"
                      />
                      <text
                        x="40"
                        y="44"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="currentColor"
                        stroke="none"
                      >
                        {revoked ? 'İPTAL' : 'BAÜN'}
                      </text>
                    </svg>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{c.role}</div>
                      <div className="atlas-meta">
                        <span>Kod: {c.code}</span>
                        <span>Tarih: {new Date(c.issuedAt).toLocaleDateString('tr-TR')}</span>
                      </div>
                      <span
                        className="badge"
                        style={{
                          marginTop: '0.35rem',
                          color: revoked ? 'var(--color-danger)' : 'var(--color-success)',
                          borderColor: revoked ? 'var(--color-danger)' : 'var(--color-success)',
                        }}
                      >
                        {revoked ? 'İPTAL EDİLDİ' : 'GEÇERLİ DAMGA'}
                      </span>
                    </div>
                  </div>
                  <div className="atlas-actions">
                    <Link to={`/certificates/verify/${c.code}`} className="btn">
                      Doğrula
                    </Link>
                    <a href={`/api/certificates/${c.code}/pdf`} className="btn btn-primary">
                      PDF İndir
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
