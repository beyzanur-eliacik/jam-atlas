import type { ThemeSnapshotData } from '../components/EventThemeProvider';

export interface CachedEventListItem {
  id: string;
  slug: string;
  title: string;
  year: number;
  status: string;
  description: string | null;
  location: string | null;
  programmerQuota: number;
  designerQuota: number;
  computedStage: string;
  activeThemeSnapshot: ThemeSnapshotData | null;
}

const CACHE_PREFIX = 'jam_atlas_events_catalog_v1:';

export function readCachedEvents(yearFilter = ''): CachedEventListItem[] | null {
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${yearFilter || 'all'}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CachedEventListItem[]) : null;
  } catch {
    return null;
  }
}

export function writeCachedEvents(yearFilter: string, events: CachedEventListItem[]): void {
  try {
    window.localStorage.setItem(`${CACHE_PREFIX}${yearFilter || 'all'}`, JSON.stringify(events));
  } catch {
    // Depolama dolu veya gizli modda erisilemez olabilir; yoksay
  }
}
