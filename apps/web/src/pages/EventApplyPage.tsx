import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ApplicationFieldRules, ApplicationTrack } from '@jam-atlas/shared';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface FormConfigResponse {
  event: {
    id: string;
    slug: string;
    title: string;
    year: number;
    applicationEndsAt: string | null;
    programmerQuota: number;
    designerQuota: number;
  };
  form: {
    allowedEmailDomains: string[];
    fieldRules: ApplicationFieldRules;
    requireTranscript: boolean;
    decisionWindowHours: number;
    isOpen: boolean;
    closedReason: string | null;
  };
}

export function EventApplyPage() {
  const { slug } = useParams();
  const [config, setConfig] = useState<FormConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [roleTrack, setRoleTrack] = useState<ApplicationTrack>('programmer');
  const [studentNumber, setStudentNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [studyYear, setStudyYear] = useState('2');
  const [githubUsername, setGithubUsername] = useState('');
  const [motivation, setMotivation] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [transcriptFile, setTranscriptFile] = useState<File | null>(null);

  const [submittedToken, setSubmittedToken] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiRequest<FormConfigResponse>(`/api/applications/events/${encodeURIComponent(slug)}/form`)
      .then(setConfig)
      .catch((err) =>
        setError(err instanceof ApiClientError ? err.message : 'Başvuru formu yüklenemedi.'),
      )
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!slug) return;
    setError(null);
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('email', email.trim());
      fd.append('fullName', fullName.trim());
      fd.append('roleTrack', roleTrack);
      if (studentNumber.trim()) fd.append('studentNumber', studentNumber.trim());
      if (department.trim()) fd.append('department', department.trim());
      if (studyYear) fd.append('studyYear', studyYear);
      if (githubUsername.trim()) fd.append('githubUsername', githubUsername.trim());
      if (motivation.trim()) fd.append('motivation', motivation.trim());
      if (experienceSummary.trim()) fd.append('experienceSummary', experienceSummary.trim());
      if (transcriptFile) fd.append('transcript', transcriptFile);

      const res = await apiRequest<{ trackingToken: string }>(
        `/api/applications/events/${encodeURIComponent(slug)}/submit`,
        { method: 'POST', body: fd },
      );
      setSubmittedToken(res.trackingToken);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Başvuru gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="card">Başvuru formu yükleniyor...</div>;
  if (!config) return <StatusBanner kind="error" message={error ?? 'Etkinlik bulunamadı.'} />;

  const rules = config.form.fieldRules;

  return (
    <section className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <p style={{ margin: 0, color: 'var(--color-muted)' }}>
        <Link to={`/events/${config.event.slug}`}>← {config.event.title}</Link>
      </p>
      <h1 style={{ marginTop: 8 }}>Etkinlik Başvuru Formu</h1>
      <p className="muted">
        Hesap oluşturmadan başvurabilirsiniz. İzinli e-posta alan adları:{' '}
        <code>{config.form.allowedEmailDomains.join(', ')}</code>
      </p>

      {!config.form.isOpen && (
        <StatusBanner
          kind="error"
          message={config.form.closedReason ?? 'Başvuru dönemi şu anda kapalı.'}
        />
      )}

      {submittedToken ? (
        <div className="card" style={{ marginTop: 16 }}>
          <StatusBanner
            kind="success"
            message="Başvurunuz alındı! Takip anahtarınızı güvenli bir yerde saklayın."
          />
          <p>
            Başvuru süresi bitene kadar aşağıdaki bağlantıdan bilgilerinizi görüntüleyip
            güncelleyebilirsiniz:
          </p>
          <p>
            <code style={{ wordBreak: 'break-all' }}>{submittedToken}</code>
          </p>
          <Link
            className="btn btn-primary"
            to={`/applications/track?token=${encodeURIComponent(submittedToken)}`}
          >
            Başvurumu Takip Et / Güncelle
          </Link>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="stack" style={{ marginTop: 16 }}>
          {error && <StatusBanner kind="error" message={error} />}

          <label>
            Üniversite E-posta Adresi *
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`adiniz@${config.form.allowedEmailDomains[0] ?? 'ogr.balikesir.edu.tr'}`}
            />
          </label>

          <label>
            Ad Soyad *
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </label>

          <label>
            Başvuru Alanı *
            <select
              value={roleTrack}
              onChange={(e) => setRoleTrack(e.target.value as ApplicationTrack)}
            >
              <option value="programmer">
                Programcı (Kontenjan: {config.event.programmerQuota})
              </option>
              <option value="designer">Tasarımcı (Kontenjan: {config.event.designerQuota})</option>
            </select>
          </label>

          {rules.studentNumber !== 'hidden' && (
            <label>
              Öğrenci Numarası {rules.studentNumber === 'required' ? '*' : ''}
              <input
                type="text"
                required={rules.studentNumber === 'required'}
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
              />
            </label>
          )}

          {rules.department !== 'hidden' && (
            <label>
              Bölüm {rules.department === 'required' ? '*' : ''}
              <input
                type="text"
                required={rules.department === 'required'}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </label>
          )}

          {rules.studyYear !== 'hidden' && (
            <label>
              Sınıf (2–3. sınıflar seçim önceliği alır) {rules.studyYear === 'required' ? '*' : ''}
              <select
                required={rules.studyYear === 'required'}
                value={studyYear}
                onChange={(e) => setStudyYear(e.target.value)}
              >
                <option value="1">1. Sınıf</option>
                <option value="2">2. Sınıf</option>
                <option value="3">3. Sınıf</option>
                <option value="4">4. Sınıf</option>
                <option value="5">Yüksek Lisans / Uzatma</option>
              </select>
            </label>
          )}

          {rules.githubUsername !== 'hidden' && (
            <label>
              GitHub Kullanıcı Adı {rules.githubUsername === 'required' ? '*' : ''}
              <input
                type="text"
                required={rules.githubUsername === 'required'}
                value={githubUsername}
                onChange={(e) => setGithubUsername(e.target.value)}
                placeholder="ornek-kullanici"
              />
            </label>
          )}

          {rules.motivation !== 'hidden' && (
            <label>
              Motivasyon {rules.motivation === 'required' ? '*' : ''}
              <textarea
                rows={4}
                required={rules.motivation === 'required'}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
              />
            </label>
          )}

          {rules.experienceSummary !== 'hidden' && (
            <label>
              Deneyim ve Projeler {rules.experienceSummary === 'required' ? '*' : ''}
              <textarea
                rows={3}
                required={rules.experienceSummary === 'required'}
                value={experienceSummary}
                onChange={(e) => setExperienceSummary(e.target.value)}
              />
            </label>
          )}

          <label>
            Transkript (Yalnızca PDF, maks. 10 MB){config.form.requireTranscript ? ' *' : ''}
            <input
              type="file"
              accept="application/pdf,.pdf"
              required={config.form.requireTranscript}
              onChange={(e) => setTranscriptFile(e.target.files?.[0] ?? null)}
            />
          </label>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={submitting || !config.form.isOpen}
          >
            {submitting ? 'Gönderiliyor...' : 'Başvuruyu Gönder'}
          </button>
        </form>
      )}
    </section>
  );
}
