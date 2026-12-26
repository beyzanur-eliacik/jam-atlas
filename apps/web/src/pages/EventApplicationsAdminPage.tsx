import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { SelectionScoreBreakdown } from '@jam-atlas/shared';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface CriterionRow {
  code: string;
  label: string;
  weight: number;
  maxScore: number;
  sortOrder: number;
  isActive: boolean;
}

interface ApplicationRow {
  id: string;
  email: string;
  fullName: string;
  studentNumber: string | null;
  department: string | null;
  studyYear: number | null;
  roleTrack: 'programmer' | 'designer';
  githubUsername: string | null;
  githubSummary: { status: string; computedScore: number; lastError: string | null } | null;
  motivation: string | null;
  hasTranscript: boolean;
  transcriptName: string | null;
  status: string;
  waitlistRank: number | null;
  totalScore: number | null;
  selectionScoreBreakdown: Partial<SelectionScoreBreakdown>;
  myReview: {
    criterionScores: Record<string, number>;
    weightedScore: number;
    privateNote: string | null;
  } | null;
}

export function EventApplicationsAdminPage() {
  const { eventId } = useParams();
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [criteria, setCriteria] = useState<CriterionRow[]>([]);
  const [quotas, setQuotas] = useState<{
    programmer: { limit: number; occupied: number };
    designer: { limit: number; occupied: number };
  } | null>(null);
  const [selectedApp, setSelectedApp] = useState<ApplicationRow | null>(null);
  const [scoresDraft, setScoresDraft] = useState<Record<string, number>>({});
  const [noteDraft, setNoteDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!eventId) return;
    const [appsRes, cfgRes] = await Promise.all([
      apiRequest<{
        quotas: {
          programmer: { limit: number; occupied: number };
          designer: { limit: number; occupied: number };
        };
        applications: ApplicationRow[];
      }>(`/api/applications/manage/${eventId}`),
      apiRequest<{ criteria: CriterionRow[] }>(`/api/applications/manage/${eventId}/config`),
    ]);
    setQuotas(appsRes.quotas);
    setApplications(appsRes.applications);
    setCriteria(cfgRes.criteria);
  }, [eventId]);

  useEffect(() => {
    void loadAll().catch((err) =>
      setError(err instanceof ApiClientError ? err.message : 'Başvurular yüklenemedi.'),
    );
  }, [loadAll]);

  function selectForReview(row: ApplicationRow) {
    setSelectedApp(row);
    setScoresDraft({ ...(row.myReview?.criterionScores ?? {}) });
    setNoteDraft(row.myReview?.privateNote ?? '');
  }

  async function saveReview(e: FormEvent) {
    e.preventDefault();
    if (!selectedApp) return;
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/applications/${selectedApp.id}/review`, {
        method: 'PUT',
        body: { criterionScores: scoresDraft, privateNote: noteDraft },
      });
      setSuccess('Değerlendirme puanınız ve özel notunuz kaydedildi.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Değerlendirme kaydedilemedi.');
    }
  }

  async function decide(appId: string, action: 'accept' | 'waitlist' | 'reject') {
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/applications/${appId}/decide`, {
        method: 'POST',
        body: { action },
      });
      setSuccess(`Başvuru durumu güncellendi (${action}).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Karar kaydedilemedi.');
    }
  }

  async function openTranscript(appId: string) {
    setError(null);
    try {
      const res = await apiRequest<{ url: string }>(`/api/applications/${appId}/transcript-url`);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Transkript bağlantısı alınamadı.');
    }
  }

  async function refreshGithub(appId: string) {
    setError(null);
    try {
      await apiRequest(`/api/applications/${appId}/github-refresh`, { method: 'POST' });
      setSuccess('GitHub özeti güncellendi.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'GitHub yenileme başarısız.');
    }
  }

  return (
    <section className="stack">
      <div className="card">
        <p style={{ margin: 0 }}>
          <Link to="/admin/events">← Etkinlik Yönetimi</Link>
        </p>
        <h1 style={{ marginTop: 8 }}>Aday Değerlendirme ve Seçim</h1>
        {quotas && (
          <p>
            Programcı Kontenjanı:{' '}
            <strong>
              {quotas.programmer.occupied}/{quotas.programmer.limit}
            </strong>{' '}
            | Tasarımcı Kontenjanı:{' '}
            <strong>
              {quotas.designer.occupied}/{quotas.designer.limit}
            </strong>
          </p>
        )}
        {error && <StatusBanner kind="error" message={error} />}
        {success && <StatusBanner kind="success" message={success} />}
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Aday</th>
              <th>Alan / Sınıf</th>
              <th>Toplam Puan</th>
              <th>Kendi Puanım</th>
              <th>Durum</th>
              <th>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((row) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.fullName}</strong>
                  <br />
                  <small>{row.email}</small>
                </td>
                <td>
                  {row.roleTrack} / {row.studyYear ?? '-'}
                </td>
                <td>
                  <strong>{row.totalScore ?? '-'}</strong>
                </td>
                <td>{row.myReview ? row.myReview.weightedScore : '-'}</td>
                <td>
                  <code>{row.status}</code>
                </td>
                <td style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button className="btn" type="button" onClick={() => selectForReview(row)}>
                    Puanla
                  </button>
                  {row.hasTranscript && (
                    <button
                      className="btn"
                      type="button"
                      onClick={() => void openTranscript(row.id)}
                    >
                      Transkript PDF
                    </button>
                  )}
                  {row.githubUsername && (
                    <button
                      className="btn"
                      type="button"
                      onClick={() => void refreshGithub(row.id)}
                    >
                      GitHub Yenile
                    </button>
                  )}
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => void decide(row.id, 'accept')}
                  >
                    Kabul Et
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => void decide(row.id, 'waitlist')}
                  >
                    Yedeğe Al
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => void decide(row.id, 'reject')}
                  >
                    Reddet
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedApp && (
        <form onSubmit={(e) => void saveReview(e)} className="card stack">
          <h2>Bağımsız Değerlendirme: {selectedApp.fullName}</h2>
          <p className="muted">
            Bu puan ve not yalnızca sizin hesabınıza özeldir; diğer organizatörler göremez.
          </p>
          {criteria.map((c) => (
            <label key={c.code}>
              {c.label} (Ağırlık: {c.weight}, Maks: {c.maxScore})
              <input
                type="number"
                min={0}
                max={c.maxScore}
                value={scoresDraft[c.code] ?? 0}
                onChange={(e) =>
                  setScoresDraft((prev) => ({ ...prev, [c.code]: Number(e.target.value) }))
                }
              />
            </label>
          ))}
          <label>
            Özel Değerlendirme Notum
            <textarea rows={3} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
          </label>
          <button className="btn btn-primary" type="submit">
            Değerlendirmeyi Kaydet
          </button>
        </form>
      )}
    </section>
  );
}
