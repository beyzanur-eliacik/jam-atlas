export interface HeartbeatTeamInput {
  id: string;
  githubRepoUrl: string | null;
  activeThresholdHours: number;
  slowThresholdHours: number;
}
export interface HeartbeatUpdateResult {
  teamId: string;
  status: 'ACTIVE' | 'SLOW' | 'SILENT';
  lastCommitAt: Date | null;
  stale: boolean;
}
function parseGitHubRepo(url: string): { owner: string; repo: string } | null {
  const m = url.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  return m && m[1] && m[2] ? { owner: m[1], repo: m[2].replace(/\.git$/i, '') } : null;
}
export async function fetchTeamHeartbeat(team: HeartbeatTeamInput): Promise<HeartbeatUpdateResult> {
  if (!team.githubRepoUrl)
    return { teamId: team.id, status: 'SILENT', lastCommitAt: null, stale: false };
  const parsed = parseGitHubRepo(team.githubRepoUrl);
  if (!parsed) return { teamId: team.id, status: 'SILENT', lastCommitAt: null, stale: true };
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'jam-atlas-worker',
    };
    const token = process.env.GITHUB_TOKEN;
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(
      'https://api.github.com/repos/' + parsed.owner + '/' + parsed.repo + '/commits?per_page=1',
      { headers },
    );
    if (!res.ok) return { teamId: team.id, status: 'SILENT', lastCommitAt: null, stale: true };
    const data = (await res.json()) as Array<{ commit?: { author?: { date?: string } } }>;
    const dateStr = data[0]?.commit?.author?.date;
    if (!dateStr) return { teamId: team.id, status: 'SILENT', lastCommitAt: null, stale: false };
    const lastCommitAt = new Date(dateStr);
    const ageHours = (Date.now() - lastCommitAt.getTime()) / (1000 * 60 * 60);
    const status: 'ACTIVE' | 'SLOW' | 'SILENT' =
      ageHours <= team.activeThresholdHours
        ? 'ACTIVE'
        : ageHours <= team.slowThresholdHours
          ? 'SLOW'
          : 'SILENT';
    return { teamId: team.id, status, lastCommitAt, stale: false };
  } catch {
    return { teamId: team.id, status: 'SILENT', lastCommitAt: null, stale: true };
  }
}
