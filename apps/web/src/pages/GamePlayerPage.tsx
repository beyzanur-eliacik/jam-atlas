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

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error || !game) return <div className="p-6 text-red-600">{error ?? 'Oyun bulunamadı.'}</div>;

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
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2A33]">{game.title}</h1>
          {game.team?.name && (
            <p className="text-sm text-[#1D5C7A]">Keşif Ekibi: {game.team.name}</p>
          )}
        </div>
      </div>
      {webBuild && !isSameOriginAsApp ? (
        <div className="rounded-lg border overflow-hidden bg-black">
          <iframe
            title={game.title}
            src={webBuild.entryUrl}
            sandbox={sandbox}
            className="w-full h-[600px] border-0"
            allow="fullscreen"
          />
        </div>
      ) : webBuild ? (
        <div className="p-4 rounded bg-red-50 text-red-700">
          Güvenlik politikası gereği ana uygulama origin&apos;i üzerinden HTML5 oyun çalıştırılamaz.
        </div>
      ) : (
        <div className="p-4 rounded bg-[#F4EFE6] text-[#1F2A33]">
          Bu oyun için oynanabilir WEB derlemesi bulunmuyor.
        </div>
      )}
      <p className="text-sm text-[#1F2A33]/80">{game.description ?? game.summary}</p>
    </div>
  );
}
