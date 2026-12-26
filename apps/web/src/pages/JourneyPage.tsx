import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error || !data) return <div className="p-6 text-red-600">{error ?? 'Veri bulunamadı.'}</div>;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2A33]">Kişisel Yolculuğum</h1>
        <p className="text-sm text-[#1F2A33]/75">
          {data.event.title} — Yalnızca size ait başvuru, görev ve belge çizelgesi
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Ekip</div>
          <div className="text-xl font-bold">{data.summary.teamCount}</div>
        </div>
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Oyun Teslimi</div>
          <div className="text-xl font-bold">{data.summary.submissionCount}</div>
        </div>
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Kullanılan Oy</div>
          <div className="text-xl font-bold">{data.summary.votesCast}</div>
        </div>
        <div className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33]">
          <div className="text-xs text-[#1D5C7A]">Belge / Sertifika</div>
          <div className="text-xl font-bold">{data.summary.certificateCount}</div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#1F2A33]">Zaman Çizelgesi</h2>
        <div className="space-y-3 border-l-2 border-[#1D5C7A]/40 pl-4">
          {data.timeline.map((item, idx) => (
            <div key={idx} className="rounded-lg border p-3 bg-[#F4EFE6] text-[#1F2A33] space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#B34A22]">{item.category}</span>
                <span className="text-[#1F2A33]/65">
                  {new Date(item.date).toLocaleDateString('tr-TR')}
                </span>
              </div>
              <div className="font-medium">{item.title}</div>
              <div className="text-xs text-[#1F2A33]/75">{item.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {data.certificates.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#1F2A33]">Belgelerim</h2>
          <div className="grid gap-2">
            {data.certificates.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded border p-3 bg-[#F4EFE6] text-sm text-[#1F2A33]"
              >
                <div>
                  <span className="font-medium">{c.role}</span>{' '}
                  <span className="text-xs px-2 py-0.5 rounded bg-[#6E8B74]/20">{c.status}</span>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-xs px-2 py-0.5 rounded bg-[#1F2A33]/10">{c.code}</code>
                  <a
                    href={`/api/certificates/${c.code}/pdf`}
                    className="text-xs font-medium text-[#1D5C7A] hover:underline"
                  >
                    PDF İndir
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
