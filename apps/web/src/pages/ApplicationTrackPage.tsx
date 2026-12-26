import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { ApplicationTrack } from '@jam-atlas/shared';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface TrackedApplication {
  id: string;
  event: {
    id: string;
    slug: string;
    title: string;
    year: number;
    applicationEndsAt: string | null;
  };
  email: string;
  fullName: string;
  roleTrack: ApplicationTrack;
  studentNumber: string | null;
  department: string | null;
  studyYear: number | null;
  githubUsername: string | null;
  motivation: string | null;
  experienceSummary: string | null;
  hasTranscript: boolean;
  transcriptName: string | null;
  status: string;
  canEdit: boolean;
}

export function ApplicationTrackPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tokenInput, setTokenInput] = useState(searchParams.get('token') ?? '');
  const [app, setApp] = useState<TrackedApplication | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [roleTrack, setRoleTrack] = useState<ApplicationTrack>('programmer');
  const [githubUsername, setGithubUsername] = useState('');
  const [motivation, setMotivation] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);

  async function fetchByToken(token: string) {
    if (!token.trim()) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await apiRequest<{ application: TrackedApplication }>(
        `/api/applications/track?token=${encodeURIComponent(token.trim())}`,
      );
      setApp(res.application);
      setFullName(res.application.fullName);
      setRoleTrack(res.application.roleTrack);
      setGithubUsername(res.application.githubUsername ?? '');
      setMotivation(res.application.motivation ?? '');
      setExperienceSummary(res.application.experienceSummary ?? '');
    } catch (err) {
      setApp(null);
      setError(err instanceof ApiClientError ? err.message : 'Başvuru bulunamadı.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initial = searchParams.get('token');
    if (initial) {
      void fetchByToken(initial);
    }
  }, [searchParams]);

  function handleLookup(e: FormEvent) {
    e.preventDefault();
    setSearchParams({ token: tokenInput.trim() });
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!app) return;
    setError(null);
    setSuccess(null);
    try {
      const fd = new FormData();
      fd.append('token', tokenInput.trim());
      fd.append('fullName', fullName);
      fd.append('roleTrack', roleTrack);
      fd.append('githubUsername', githubUsername);
      fd.append('motivation', motivation);
      fd.append('experienceSummary', experienceSummary);
      if (transcriptFile) fd.append('transcript', transcriptFile);

      const res = await apiRequest<{ application: TrackedApplication }>('/api/applications/track', {
        method: 'PATCH',
        body: fd,
      });
      setApp(res.application);
      setSuccess('Başvurunuz güncellendi.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Başvuru güncellenemedi.');
    }
  }

  return (
    <section className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h1>Başvuru Takip ve Güncelleme</h1>
      <form onSubmit={handleLookup} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)}
          placeholder="Başvuru takip anahtarınızı yapıştırın"
          style={{ flex: 1 }}
        />
        <button className="btn btn-primary" type="submit" disabled={loading}>
          Sorgula
        </button>
      </form>

      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      {app && (
        <div className="stack">
          <p>
            <strong>Etkinlik:</strong> {app.event.title} ({app.event.year}) —{' '}
            <strong>Durum:</strong> <code>{app.status}</code>
          </p>
          <p className="muted">
            E-posta: {app.email} | Transkript: {app.hasTranscript ? app.transcriptName : 'Yok'}
          </p>

          <form onSubmit={(e) => void handleUpdate(e)} className="stack">
            <label>
              Ad Soyad
              <input
                type="text"
                disabled={!app.canEdit}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
            <label>
              Alan
              <select
                disabled={!app.canEdit}
                value={roleTrack}
                onChange={(e) => setRoleTrack(e.target.value as ApplicationTrack)}
              >
                <option value="programmer">Programcı</option>
                <option value="designer">Tasarımcı</option>
              </select>
            </label>
            <label>
              GitHub Kullanıcı Adı
              <input
                type="text"
                disabled={!app.canEdit}
                value={githubUsername}
                onChange={(e) => setGithubUsername(e.target.value)}
              />
            </label>
            <label>
              Motivasyon
              <textarea
                rows={4}
                disabled={!app.canEdit}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
              />
            </label>
            <label>
              Deneyim Özeti
              <textarea
                rows={3}
                disabled={!app.canEdit}
                value={experienceSummary}
                onChange={(e) => setExperienceSummary(e.target.value)}
              />
            </label>
            {app.canEdit && (
              <label>
                Yeni Transkript PDF (isteğe bağlı, maks. 10 MB)
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setTranscriptFile(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
            <button className="btn btn-primary" type="submit" disabled={!app.canEdit}>
              {app.canEdit ? 'Bilgileri Güncelle' : 'Güncelleme Süresi Kapalı'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
