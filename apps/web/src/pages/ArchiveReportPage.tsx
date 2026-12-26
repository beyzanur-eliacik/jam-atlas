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

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error || !report)
    return <div className="p-6 text-red-600">{error ?? 'Veri bulunamadı.'}</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2A33]">Arşiv, Raporlar ve Dışa Aktarma</h1>
          <p className="text-sm text-[#1F2A33]/75">
            {report.event.title} · Oluşturulma:{' '}
            {new Date(report.generatedAt).toLocaleString('tr-TR')}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/api/events/${eventId}/export?format=json`}
            className="rounded bg-[#1D5C7A] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
          >
            JSON İndir
          </a>
          <a
            href={`/api/events/${eventId}/export?format=csv`}
            className="rounded bg-[#B34A22] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
          >
            CSV İndir
          </a>
          <a
            href={`/api/events/${eventId}/export?format=pdf`}
            className="rounded bg-[#1F2A33] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
          >
            PDF İndir
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Ekip</div>
          <div className="text-xl font-bold">{report.stats.teamCount}</div>
        </div>
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Oyun / Yayın</div>
          <div className="text-xl font-bold">
            {report.stats.submissionCount} / {report.stats.publishedCount}
          </div>
        </div>
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Toplam Oy</div>
          <div className="text-xl font-bold">{report.stats.voteCount}</div>
        </div>
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Bütçe (TRY)</div>
          <div className="text-xl font-bold">
            {report.stats.totalBudget.toLocaleString('tr-TR')}
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#1F2A33]">Arşivlenen Oyun Teslimleri</h2>
        {report.submissions.length === 0 ? (
          <p className="text-sm text-gray-600">Arşivde oyun teslimi bulunmuyor.</p>
        ) : (
          <div className="grid gap-2">
            {report.submissions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded border p-3 bg-[#F4EFE6] text-sm text-[#1F2A33]"
              >
                <div>
                  <span className="font-medium">{s.title}</span>{' '}
                  <span className="text-xs text-[#1D5C7A]">· {s.team.name}</span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-[#6E8B74]/20">{s.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
