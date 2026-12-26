import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface ReportStats {
  teamCount: number;
  submissionCount: number;
  publishedCount: number;
  voteCount: number;
  certificateCount: number;
  sponsorCount: number;
  totalBudget: number;
}

interface ReportSubmission {
  id: string;
  title: string;
  slug: string;
  status: string;
  team: { name: string };
}

interface EventReportResponse {
  event: { id: string; title: string; createdAt: string };
  stats: ReportStats;
  submissions: ReportSubmission[];
  generatedAt: string;
}

export function ArchiveReportPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [report, setReport] = useState<EventReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<EventReportResponse>(`/api/events/${eventId}/reports`)
      .then((res) => setReport(res))
      .catch(() => setError('Rapor ve arşiv verileri yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading)
    return (
      <div className="card" role="status">
        Yükleniyor...
      </div>
    );
  if (error || !report)
    return <div className="banner banner-error">{error ?? 'Veri bulunamadı.'}</div>;

  return (
    <main>
      <section className="card">
        <div className="atlas-item-head">
          <div>
            <span className="badge">Atlas Arşivi &amp; Raporlar</span>
            <h1 style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>
              Arşiv, Raporlar ve Dışa Aktarma
            </h1>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              {report.event.title} · Oluşturulma:{' '}
              {new Date(report.generatedAt).toLocaleString('tr-TR')}
            </p>
          </div>
          <div className="atlas-actions">
            <a href={`/api/events/${eventId}/export?format=json`} className="btn">
              JSON İndir
            </a>
            <a href={`/api/events/${eventId}/export?format=csv`} className="btn">
              CSV İndir
            </a>
            <a href={`/api/events/${eventId}/export?format=pdf`} className="btn btn-primary">
              PDF İndir
            </a>
          </div>
        </div>
      </section>

      <section className="atlas-stat-grid">
        <div className="atlas-stat">
          <div className="atlas-stat-label">Ekip</div>
          <div className="atlas-stat-value">{report.stats.teamCount}</div>
        </div>
        <div className="atlas-stat">
          <div className="atlas-stat-label">Oyun / Yayın</div>
          <div className="atlas-stat-value">
            {report.stats.submissionCount} / {report.stats.publishedCount}
          </div>
        </div>
        <div className="atlas-stat">
          <div className="atlas-stat-label">Toplam Oy</div>
          <div className="atlas-stat-value">{report.stats.voteCount}</div>
        </div>
        <div className="atlas-stat">
          <div className="atlas-stat-label">Bütçe (TRY)</div>
          <div className="atlas-stat-value">{report.stats.totalBudget.toLocaleString('tr-TR')}</div>
        </div>
      </section>

      <section className="card">
        <h2>Arşivlenen Oyun Teslimleri</h2>
        {report.submissions.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Arşivde oyun teslimi bulunmuyor.</p>
        ) : (
          <div className="atlas-list">
            {report.submissions.map((s) => (
              <div key={s.id} className="atlas-item atlas-item-head">
                <div>
                  <strong>{s.title}</strong>{' '}
                  <span className="atlas-meta" style={{ display: 'inline' }}>
                    · {s.team.name}
                  </span>
                </div>
                <span className="badge">{s.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
