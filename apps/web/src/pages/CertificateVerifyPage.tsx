import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface VerifiedCertificate {
  id: string;
  code: string;
  role: string;
  issuedAt: string;
  revokedAt: string | null;
  valid: boolean;
  status: 'ACTIVE' | 'REVOKED';
  event: { id: string; title: string };
  user: { id: string; email: string; fullName?: string | null };
}

export function CertificateVerifyPage() {
  const { code: paramCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState(paramCode ?? '');
  const [cert, setCert] = useState<VerifiedCertificate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (targetCode: string) => {
    const trimmed = targetCode.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setCert(null);
    try {
      const data = await apiRequest<VerifiedCertificate>(
        `/api/certificates/verify/${encodeURIComponent(trimmed)}`,
      );
      setCert(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Bu doğrulama koduna ait bir belge bulunamadı.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramCode) {
      setCodeInput(paramCode);
      void lookup(paramCode);
    }
  }, [paramCode, lookup]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) return;
    void navigate(`/certificates/verify/${encodeURIComponent(trimmed)}`);
  };

  const revoked = cert ? !cert.valid || cert.status === 'REVOKED' : false;

  return (
    <main className="card" style={{ maxWidth: '680px', margin: '0 auto' }}>
      <span className="badge">Pasaport Damgası Doğrulama</span>
      <h1 style={{ marginTop: '0.5rem' }}>Sertifika ve Belge Doğrula</h1>
      <p style={{ color: 'var(--text-secondary)' }}>
        PDF veya sertifika kartı üzerindeki <span className="mono">JA-XXXX</span> doğrulama kodunu
        girerek belgenin geçerlilik durumunu sorgulayabilirsiniz.
      </p>

      <form
        className="atlas-inline-form"
        onSubmit={handleSubmit}
        style={{ marginBottom: '1.25rem' }}
      >
        <input
          type="text"
          className="input"
          placeholder="Örn: JA-8F3A1C90"
          aria-label="Sertifika doğrulama kodu"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          style={{ flex: 1, minWidth: '220px' }}
          required
        />
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Sorgulanıyor...' : 'Belgeyi Doğrula'}
        </button>
      </form>

      {error && <StatusBanner kind="error" message={error} />}

      {cert && (
        <section className={`passport-card ${revoked ? 'is-revoked' : ''}`}>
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
                {revoked ? 'İPTAL' : 'GEÇERLİ'}
              </text>
            </svg>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.08rem' }}>{cert.event.title}</div>
              <div className="atlas-meta" style={{ marginTop: '0.25rem' }}>
                <span>Sahibi: {cert.user.fullName || cert.user.email}</span>
                <span>Rol: {cert.role}</span>
              </div>
              <div className="atlas-meta">
                <span>Kod: {cert.code}</span>
                <span>Tarih: {new Date(cert.issuedAt).toLocaleDateString('tr-TR')}</span>
              </div>
              <span
                className="badge"
                style={{
                  marginTop: '0.45rem',
                  color: revoked ? 'var(--color-danger)' : 'var(--color-success)',
                  borderColor: revoked ? 'var(--color-danger)' : 'var(--color-success)',
                }}
              >
                {revoked ? 'İPTAL EDİLDİ (GEÇERSİZ)' : 'DOĞRULANDI (GEÇERLİ)'}
              </span>
            </div>
          </div>

          <a href={`/api/certificates/${cert.code}/pdf`} className="btn btn-primary">
            PDF İndir
          </a>
        </section>
      )}
    </main>
  );
}
