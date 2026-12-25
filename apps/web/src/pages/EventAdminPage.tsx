import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface EventItem {
  id: string;
  slug: string;
  title: string;
  year: number;
  status: string;
}

interface SnapshotRow {
  id: string;
  version: number;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  canvasColor: string;
  layoutVariant: string;
  logoUrl: string | null;
  coverUrl: string | null;
  createdAt: string;
}

interface TemplateRow {
  id: string;
  templateKey: string;
  subjectTemplate: string;
  bodyTemplate: string;
  eventId: string | null;
}

export function EventAdminPage() {
  const { user, activeContext } = useAuth();
  const isAdmin =
    user?.roleAssignments.some((r) => r.roleCode === 'system_admin' && r.eventId === null) ?? false;

  const [tab, setTab] = useState<'event' | 'theme' | 'announcements'>('event');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedId, setSelectedId] = useState(activeContext.eventId ?? '');

  // Etkinlik olustur/kopyala form alanlari
  const [newSlug, setNewSlug] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newYear, setNewYear] = useState(2026);
  const [progQuota, setProgQuota] = useState(32);
  const [desQuota, setDesQuota] = useState(16);

  // Tema form alanlari
  const [primaryColor, setPrimaryColor] = useState('#125e8a');
  const [accentColor, setAccentColor] = useState('#c8521a');
  const [surfaceColor, setSurfaceColor] = useState('#fffdf8');
  const [canvasColor, setCanvasColor] = useState('#f6f1e6');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [snapshots, setSnapshots] = useState<SnapshotRow[]>([]);

  // Duyuru ve sablon alanlari
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [sendEmail, setSendEmail] = useState(false);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedEvent = events.find((e) => e.id === selectedId) ?? null;

  const loadEvents = useCallback(async () => {
    const res = await apiRequest<{ events: EventItem[] }>('/api/roles/events');
    setEvents(res.events);
    if (!selectedId && res.events[0]) {
      setSelectedId(res.events[0].id);
    }
  }, [selectedId]);

  const loadSelectedDetails = useCallback(async (eventId: string) => {
    if (!eventId) return;
    const [snapsRes, tplRes] = await Promise.all([
      apiRequest<{ snapshots: SnapshotRow[] }>(`/api/events/${eventId}/themes`),
      apiRequest<{ templates: TemplateRow[] }>(`/api/email-templates?eventId=${eventId}`),
    ]);
    setSnapshots(snapsRes.snapshots);
    setTemplates(tplRes.templates);
  }, []);

  useEffect(() => {
    void loadEvents().catch((err) =>
      setError(err instanceof ApiClientError ? err.message : 'Etkinlikler alınamadı.'),
    );
  }, [loadEvents]);

  useEffect(() => {
    if (selectedId) {
      void loadSelectedDetails(selectedId).catch(() => {});
    }
  }, [selectedId, loadSelectedDetails]);

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const res = await apiRequest<{ event: EventItem }>('/api/events', {
        method: 'POST',
        body: {
          slug: newSlug,
          title: newTitle,
          year: Number(newYear),
          programmerQuota: Number(progQuota),
          designerQuota: Number(desQuota),
        },
      });
      setSuccess(`"${res.event.title}" taslak olarak oluşturuldu.`);
      setNewSlug('');
      setNewTitle('');
      await loadEvents();
      setSelectedId(res.event.id);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Etkinlik oluşturulamadı.');
    }
  };

  const handleCloneEvent = async () => {
    if (!selectedId || !newSlug || !newTitle) {
      setError('Kopyalama için kaynak etkinlik, yeni slug ve başlık girin.');
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      const res = await apiRequest<{ event: EventItem }>(`/api/events/${selectedId}/clone`, {
        method: 'POST',
        body: { slug: newSlug, title: newTitle, year: Number(newYear) },
      });
      setSuccess(`"${res.event.title}" önceki ayar ve temasıyla kopyalandı.`);
      setNewSlug('');
      setNewTitle('');
      await loadEvents();
      setSelectedId(res.event.id);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Etkinlik kopyalanamadı.');
    }
  };

  const handleStatusChange = async (status: 'draft' | 'published' | 'archived') => {
    if (!selectedId) return;
    setError(null);
    try {
      await apiRequest(`/api/events/${selectedId}`, { method: 'PATCH', body: { status } });
      setSuccess(`Etkinlik durumu "${status}" olarak güncellendi.`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Durum güncellenemedi.');
    }
  };

  const handleUploadImage = async (file: File, target: 'logo' | 'cover') => {
    if (!selectedId) return;
    setError(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiRequest<{ file: { url: string } }>(
        `/api/files/events/${selectedId}/public-image`,
        { method: 'POST', body: fd },
      );
      if (target === 'logo') setLogoUrl(res.file.url);
      else setCoverUrl(res.file.url);
      setSuccess('Görsel doğrulandı ve MinIO genel deposuna yüklendi.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Görsel yüklenemedi.');
    }
  };

  const handleSaveTheme = async (e: FormEvent, publishImmediately: boolean) => {
    e.preventDefault();
    if (!selectedId) return;
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/events/${selectedId}/themes`, {
        method: 'POST',
        body: {
          primaryColor,
          accentColor,
          surfaceColor,
          canvasColor,
          logoUrl: logoUrl || null,
          coverUrl: coverUrl || null,
          publishImmediately,
        },
      });
      setSuccess(
        publishImmediately
          ? 'Yeni tema snapshot olarak kaydedildi ve yayımlandı.'
          : 'Taslak tema ön izleme için kaydedildi (mevcut tema korundu).',
      );
      await loadSelectedDetails(selectedId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Tema kaydedilemedi.');
    }
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/announcements/events/${selectedId}`, {
        method: 'POST',
        body: { title: annTitle, body: annBody, sendEmail },
      });
      setSuccess('Duyuru kaydedildi ve hedef rollere bildirim oluşturuldu.');
      setAnnTitle('');
      setAnnBody('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Duyuru oluşturulamadı.');
    }
  };

  return (
    <main>
      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      <section className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '1rem',
            alignItems: 'center',
          }}
        >
          <div>
            <span className="badge">Bölge Stüdyosu &amp; Yapılandırma</span>
            <h1 style={{ marginTop: '0.5rem', marginBottom: 0 }}>
              Etkinlik, Tema ve Duyuru Yönetimi
            </h1>
          </div>
          {selectedEvent && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Link to={`/events/${selectedEvent.slug}`} className="btn">
                Canlı Sayfa
              </Link>
              <Link to={`/events/${selectedEvent.slug}?preview=1`} className="btn btn-primary">
                Tema Ön İzleme
              </Link>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginTop: '1rem',
            alignItems: 'end',
          }}
        >
          <div className="field" style={{ minWidth: '280px' }}>
            <label htmlFor="studio-event">Yönetilen Etkinlik</label>
            <select
              id="studio-event"
              className="select"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title} ({evt.year} • {evt.status})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className={`btn ${tab === 'event' ? 'btn-primary' : ''}`}
            onClick={() => setTab('event')}
          >
            Etkinlik &amp; Kopyalama
          </button>
          <button
            type="button"
            className={`btn ${tab === 'theme' ? 'btn-primary' : ''}`}
            onClick={() => setTab('theme')}
          >
            Görsel Tema Stüdyosu
          </button>
          <button
            type="button"
            className={`btn ${tab === 'announcements' ? 'btn-primary' : ''}`}
            onClick={() => setTab('announcements')}
          >
            Duyurular &amp; Şablonlar
          </button>
          {selectedId && (
            <Link className="btn" to={`/admin/events/${selectedId}/applications`}>
              Başvurular &amp; Seçim
            </Link>
          )}
        </div>
      </section>

      {tab === 'event' && (
        <section className="card">
          {selectedEvent && (
            <div
              style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}
            >
              <button
                type="button"
                className="btn"
                onClick={() => void handleStatusChange('draft')}
              >
                Taslağa Al
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleStatusChange('published')}
              >
                Yayımla
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleStatusChange('archived')}
              >
                Arşivle
              </button>
            </div>
          )}

          <h2>
            {isAdmin
              ? 'Yeni Etkinlik Oluştur veya Seçiliden Kopyala'
              : 'Seçili Etkinlikten Yeni Taslak Kopyala'}
          </h2>
          <form className="form-stack" onSubmit={(e) => void handleCreateEvent(e)}>
            <div className="field">
              <label htmlFor="evt-slug">Slug (örn: baun-jam-2027)</label>
              <input
                id="evt-slug"
                className="input mono"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="evt-title">Etkinlik Adı</label>
              <input
                id="evt-title"
                className="input"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="evt-year">Yıl</label>
                <input
                  id="evt-year"
                  type="number"
                  className="input"
                  value={newYear}
                  onChange={(e) => setNewYear(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="evt-pq">Programcı / Tasarımcı Kontenjanı</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    id="evt-pq"
                    type="number"
                    className="input"
                    value={progQuota}
                    onChange={(e) => setProgQuota(Number(e.target.value))}
                  />
                  <input
                    aria-label="Tasarımcı kontenjanı"
                    type="number"
                    className="input"
                    value={desQuota}
                    onChange={(e) => setDesQuota(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {isAdmin && (
                <button type="submit" className="btn btn-primary">
                  Sıfırdan Oluştur
                </button>
              )}
              <button type="button" className="btn" onClick={() => void handleCloneEvent()}>
                Seçili Etkinliğin Ayar ve Temasıyla Kopyala
              </button>
            </div>
          </form>
        </section>
      )}

      {tab === 'theme' && (
        <section className="card">
          <h2>Yeni Tema Sürümü (Değişmez Snapshot)</h2>
          <form className="form-stack" onSubmit={(e) => void handleSaveTheme(e, true)}>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="th-primary">Birincil Renk</label>
                <input
                  id="th-primary"
                  type="color"
                  className="input"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="th-accent">Vurgu Rengi</label>
                <input
                  id="th-accent"
                  type="color"
                  className="input"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="th-surface">Kart Yüzeyi</label>
                <input
                  id="th-surface"
                  type="color"
                  className="input"
                  value={surfaceColor}
                  onChange={(e) => setSurfaceColor(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="th-canvas">Zemin Rengi</label>
                <input
                  id="th-canvas"
                  type="color"
                  className="input"
                  value={canvasColor}
                  onChange={(e) => setCanvasColor(e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="th-logo">Logo Yükle (PNG/JPEG/WEBP, max 5 MB)</label>
              <input
                id="th-logo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  e.target.files?.[0] && void handleUploadImage(e.target.files[0], 'logo')
                }
              />
              {logoUrl && (
                <span className="mono" style={{ fontSize: '0.8rem' }}>
                  {logoUrl}
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor="th-cover">Kapak Görseli Yükle (PNG/JPEG/WEBP, max 5 MB)</label>
              <input
                id="th-cover"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  e.target.files?.[0] && void handleUploadImage(e.target.files[0], 'cover')
                }
              />
              {coverUrl && (
                <span className="mono" style={{ fontSize: '0.8rem' }}>
                  {coverUrl}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary">
                Yeni Sürüm Oluştur ve Yayımla
              </button>
              <button type="button" className="btn" onClick={(e) => void handleSaveTheme(e, false)}>
                Ön İzleme Taslağı Kaydet
              </button>
            </div>
          </form>

          <h3 style={{ marginTop: '1.5rem' }}>Geçmiş Tema Sürümleri (Korunur)</h3>
          <ul>
            {snapshots.map((s) => (
              <li key={s.id} className="mono">
                v{s.version} — {s.primaryColor} / {s.accentColor} (
                {new Date(s.createdAt).toLocaleString('tr-TR')})
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'announcements' && (
        <section className="card">
          <h2>Yeni Duyuru Yayımla</h2>
          <form className="form-stack" onSubmit={(e) => void handleCreateAnnouncement(e)}>
            <div className="field">
              <label htmlFor="ann-title">Duyuru Başlığı</label>
              <input
                id="ann-title"
                className="input"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="ann-body">İçerik</label>
              <textarea
                id="ann-body"
                className="textarea"
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                required
              />
            </div>
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
              />
              Etkinlik katılımcılarına e-posta outbox üzerinden gönder
            </label>
            <button type="submit" className="btn btn-primary">
              Duyuruyu Gönder
            </button>
          </form>

          <h3 style={{ marginTop: '1.5rem' }}>Aktif E-posta Şablonları</h3>
          <ul>
            {templates.map((t) => (
              <li key={t.id}>
                <strong className="mono">{t.templateKey}</strong> (
                {t.eventId ? 'Etkinliğe Özel' : 'Global'}) — {t.subjectTemplate}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
