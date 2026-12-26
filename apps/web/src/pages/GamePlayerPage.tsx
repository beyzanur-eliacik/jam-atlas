import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface GameBuildItem {
  id: string;
  platform: string;
  version: string;
  entryUrl: string;
  isPlayable: boolean;
  sandboxFlags?: string | null;
}

interface SubmissionDetail {
  id: string;
  title: string;
  summary: string;
  description?: string | null;
  team?: { name: string };
  builds: GameBuildItem[];
}

export function GamePlayerPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const [game, setGame] = useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!submissionId) return;
    apiRequest<SubmissionDetail>(`/api/submissions/${submissionId}`)
      .then((data) => setGame(data))
      .catch(() => setError('Oyun bilgisi yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [submissionId]);

  if (loading)
    return (
      <div className="card" role="status">
        Yükleniyor...
      </div>
    );
  if (error || !game)
    return <div className="banner banner-error">{error ?? 'Oyun bulunamadı.'}</div>;

  const webBuild = game.builds.find((b) => b.platform === 'WEB' && b.isPlayable);
  const rawFlags = webBuild?.sandboxFlags ?? 'allow-scripts allow-pointer-lock';
  const safeTokens = rawFlags
    .split(/\s+/)
    .filter((f) => f && f !== 'allow-same-origin' && !f.startsWith('allow-top-navigation'));
  const sandbox = safeTokens.length > 0 ? safeTokens.join(' ') : 'allow-scripts allow-pointer-lock';
  const isSameOriginAsApp = (() => {
    if (!webBuild) return false;
    try {
      return new URL(webBuild.entryUrl, window.location.origin).origin === window.location.origin;
    } catch {
      return true;
    }
  })();

  return (
    <main className="card">
      <div className="atlas-item-head" style={{ marginBottom: '1rem' }}>
        <div>
          <span className="badge">İzole HTML5 Oynatıcı</span>
          <h1 style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>{game.title}</h1>
          {game.team?.name && (
            <p className="atlas-meta" style={{ margin: 0 }}>
              Keşif Ekibi: {game.team.name}
            </p>
          )}
        </div>
      </div>
      {webBuild && !isSameOriginAsApp ? (
        <div className="atlas-iframe-frame">
          <iframe title={game.title} src={webBuild.entryUrl} sandbox={sandbox} allow="fullscreen" />
        </div>
      ) : webBuild ? (
        <div className="banner banner-error">
          Güvenlik politikası gereği ana uygulama origin&apos;i üzerinden HTML5 oyun çalıştırılamaz.
        </div>
      ) : (
        <div className="banner banner-info">Bu oyun için oynanabilir WEB derlemesi bulunmuyor.</div>
      )}
      <p style={{ color: 'var(--text-secondary)', marginTop: '1rem', marginBottom: 0 }}>
        {game.description ?? game.summary}
      </p>
    </main>
  );
}
