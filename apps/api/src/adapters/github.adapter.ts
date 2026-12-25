import { getEnv } from '../config/env.js';
import { logger } from '../lib/logger.js';

export type GithubFetchResult =
  | {
      status: 'ok';
      profileData: {
        login: string;
        publicRepos: number;
        followers: number;
        totalStars: number;
        createdAt: string | null;
      };
      computedScore: number;
      lastError: null;
    }
  | {
      status: 'not_found';
      profileData: Record<string, never>;
      computedScore: 0;
      lastError: string;
    }
  | {
      status: 'unavailable';
      profileData: Record<string, never>;
      computedScore: 0;
      lastError: string;
    };

export interface GithubAdapter {
  fetchProfileSummary(username: string): Promise<GithubFetchResult>;
}

/**
 * GitHub profil ozetinden 0-100 arasi basit ve seffaf bir etkinlik puani hesaplar.
 */
export function computeGithubActivityScore(stats: {
  publicRepos: number;
  followers: number;
  totalStars: number;
}): number {
  const repoScore = Math.min(50, stats.publicRepos * 5);
  const starScore = Math.min(35, stats.totalStars * 3);
  const followerScore = Math.min(15, stats.followers * 2);
  return Math.min(100, Math.round(repoScore + starScore + followerScore));
}

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export class HttpGithubAdapter implements GithubAdapter {
  async fetchProfileSummary(rawUsername: string): Promise<GithubFetchResult> {
    const username = rawUsername.trim().toLowerCase();
    const env = getEnv();
    const baseUrl = env.GITHUB_API_BASE_URL.replace(/\/+$/, '');
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'JamAtlas/0.3',
    };
    if (env.GITHUB_API_TOKEN) {
      headers['Authorization'] = `Bearer ${env.GITHUB_API_TOKEN}`;
    }

    let lastErr = 'GitHub API erişilemiyor';

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const userRes = await fetchJsonWithTimeout(
          `${baseUrl}/users/${encodeURIComponent(username)}`,
          headers,
          env.GITHUB_REQUEST_TIMEOUT_MS,
        );

        if (userRes.status === 404) {
          return {
            status: 'not_found',
            profileData: {},
            computedScore: 0,
            lastError: 'GitHub kullanıcısı bulunamadı.',
          };
        }

        if (userRes.status === 403 || userRes.status === 429 || userRes.status >= 500) {
          lastErr = `GitHub API HTTP ${userRes.status}`;
          continue;
        }

        if (!userRes.ok) {
          return {
            status: 'unavailable',
            profileData: {},
            computedScore: 0,
            lastError: `GitHub API HTTP ${userRes.status}`,
          };
        }

        const userJson = (await userRes.json()) as {
          login?: string;
          public_repos?: number;
          followers?: number;
          created_at?: string;
        };

        let totalStars = 0;
        try {
          const reposRes = await fetchJsonWithTimeout(
            `${baseUrl}/users/${encodeURIComponent(username)}/repos?per_page=30&sort=updated`,
            headers,
            env.GITHUB_REQUEST_TIMEOUT_MS,
          );
          if (reposRes.ok) {
            const repos = (await reposRes.json()) as Array<{ stargazers_count?: number }>;
            if (Array.isArray(repos)) {
              totalStars = repos.reduce((sum, repo) => sum + (repo.stargazers_count ?? 0), 0);
            }
          }
        } catch {
          // Repo istatistikleri alinamasa bile kullanici profiliyle devam edilir
        }

        const publicRepos = Math.max(0, Number(userJson.public_repos ?? 0));
        const followers = Math.max(0, Number(userJson.followers ?? 0));
        const computedScore = computeGithubActivityScore({ publicRepos, followers, totalStars });

        return {
          status: 'ok',
          profileData: {
            login: userJson.login ?? username,
            publicRepos,
            followers,
            totalStars,
            createdAt: userJson.created_at ?? null,
          },
          computedScore,
          lastError: null,
        };
      } catch (err) {
        lastErr = err instanceof Error ? err.message.slice(0, 200) : 'GitHub bağlantı hatası';
      }
    }

    logger.warn({ username, reason: lastErr }, 'GitHub profil ozeti alinamadi; degrade ediliyor');
    return {
      status: 'unavailable',
      profileData: {},
      computedScore: 0,
      lastError: lastErr,
    };
  }
}

let activeGithubAdapter: GithubAdapter | null = null;

export function getGithubAdapter(): GithubAdapter {
  if (!activeGithubAdapter) {
    activeGithubAdapter = new HttpGithubAdapter();
  }
  return activeGithubAdapter;
}

export function setGithubAdapterForTests(adapter: GithubAdapter | null): void {
  activeGithubAdapter = adapter;
}
