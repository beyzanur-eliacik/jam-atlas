import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface VotingCriterionItem {
  id: string;
  name: string;
  description?: string | null;
  weight: number;
  maxScore: number;
}

interface VotingResultItem {
  submissionId: string;
  title: string;
  slug: string;
  voteCount: number;
  weightedAverage: number;
}

export function VotingResultsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [criteria, setCriteria] = useState<VotingCriterionItem[]>([]);
  const [results, setResults] = useState<VotingResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    Promise.all([
      apiRequest<VotingCriterionItem[]>(`/api/events/${eventId}/voting/criteria`),
      apiRequest<VotingResultItem[]>(`/api/events/${eventId}/voting/results`),
    ])
      .then(([critData, resData]) => {
        setCriteria(critData ?? []);
        setResults(resData ?? []);
      })
      .catch(() => setError('Oylama verileri yüklenemedi.'))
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
        <span className="badge">Jüri &amp; Halk Oylaması</span>
        <h1 style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>Oylama ve Jüri Sonuçları</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Ağırlıklı kriter ortalamalarına göre sıralama
        </p>
      </section>

      {criteria.length > 0 && (
        <section className="card">
          <h2>Değerlendirme Kriterleri</h2>
          <div className="atlas-actions">
            {criteria.map((c) => (
              <div key={c.id} className="swatch">
                <strong>{c.name}</strong>
                <div className="atlas-meta">
                  Ağırlık: {c.weight}x · Max: {c.maxScore}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <h2>Sıralama</h2>
        {results.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Bu bölgede henüz oy kullanılmamış.</p>
        ) : (
          <div className="atlas-list">
            {results.map((item, idx) => (
              <article key={item.submissionId} className="atlas-item atlas-item-head">
                <div>
                  <div className="atlas-actions">
                    <span className="badge">#{idx + 1}</span>
                    <strong>{item.title}</strong>
                  </div>
                  <div className="atlas-meta" style={{ marginTop: '0.25rem' }}>
                    Toplam {item.voteCount} oy
                  </div>
                </div>
                <div className="atlas-actions">
                  <strong style={{ color: 'var(--color-accent)', fontSize: '1.2rem' }}>
                    {item.weightedAverage}
                  </strong>
                  <Link to={`/submissions/${item.submissionId}/play`} className="btn">
                    Oyunu Aç
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
