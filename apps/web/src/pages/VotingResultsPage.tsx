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

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2A33]">Oylama ve Jüri Sonuçları</h1>
        <p className="text-sm text-[#1F2A33]/75">Ağırlıklı kriter ortalamalarına göre sıralama</p>
      </div>

      {criteria.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-[#1F2A33]">Değerlendirme Kriterleri</h2>
          <div className="flex flex-wrap gap-2">
            {criteria.map((c) => (
              <div
                key={c.id}
                className="rounded border px-3 py-1.5 bg-[#F4EFE6] text-sm text-[#1F2A33]"
              >
                <span className="font-medium">{c.name}</span>{' '}
                <span className="text-xs text-[#1D5C7A]">
                  (Ağırlık: {c.weight}x · Max: {c.maxScore})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-[#1F2A33]">Sıralama</h2>
        {results.length === 0 ? (
          <p className="text-gray-600">Bu bölgede henüz oy kullanılmamış.</p>
        ) : (
          <div className="grid gap-3">
            {results.map((item, idx) => (
              <div
                key={item.submissionId}
                className="flex items-center justify-between rounded-lg border p-4 bg-[#F4EFE6] text-[#1F2A33] shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1D5C7A] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="font-semibold">{item.title}</span>
                  </div>
                  <div className="text-xs text-[#1F2A33]/70">Toplam {item.voteCount} oy</div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-lg font-bold text-[#B34A22]">{item.weightedAverage}</div>
                  <Link
                    to={`/submissions/${item.submissionId}/play`}
                    className="inline-block text-xs font-medium text-[#1D5C7A] hover:underline"
                  >
                    Oyunu Aç
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
