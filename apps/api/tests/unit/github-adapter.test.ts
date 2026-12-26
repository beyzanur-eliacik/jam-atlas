import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  HttpGithubAdapter,
  computeGithubActivityScore,
} from '../../src/adapters/github.adapter.js';

describe('GitHub adaptoru ve dayaniklilik (KT 15)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GitHub aktivite puanini 0-100 araliginda hesaplar', () => {
    expect(computeGithubActivityScore({ publicRepos: 4, followers: 3, totalStars: 5 })).toBe(41);
    expect(computeGithubActivityScore({ publicRepos: 50, followers: 50, totalStars: 50 })).toBe(
      100,
    );
  });

  it('GitHub API 503 veya ag hatasi verdiginde exception firlatmadan unavailable doner', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 503 }));
    const adapter = new HttpGithubAdapter();
    const res = await adapter.fetchProfileSummary('octocat');
    expect(res.status).toBe('unavailable');
    expect(res.computedScore).toBe(0);
  });
});
