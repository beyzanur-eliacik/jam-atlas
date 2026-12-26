export interface CompatibilityWeights {
  randomSeed: number;
  weightTechOverlap: number;
  enableTechOverlap: boolean;
  weightSkillBalance: number;
  enableSkillBalance: boolean;
  weightColorHarmony: number;
  enableColorHarmony: boolean;
  weightConceptMatch: number;
  enableConceptMatch: boolean;
  weightDiversity: number;
  enableDiversity: boolean;
  weightNewAcquaintance: number;
  enableNewAcquaintance: boolean;
}
export interface ParticipantProfile {
  userId: string;
  preferredRole: string;
  skills: string[];
  colors: string[];
  concepts: string[];
  oneLiner?: string | null;
  department?: string | null;
  grade?: string | null;
  pastTeammateIds?: string[];
}
export interface CompatibilityBreakdown {
  techOverlap: number;
  skillBalance: number;
  colorHarmony: number;
  conceptMatch: number;
  diversity: number;
  newAcquaintance: number;
  totalScore: number;
  reasons: string[];
}
function hexToHue(hex: string): number | null {
  const c = hex.replace('#', '');
  const f =
    c.length === 3
      ? c
          .split('')
          .map((x) => x + x)
          .join('')
      : c;
  if (f.length !== 6) return null;
  const r = parseInt(f.slice(0, 2), 16) / 255,
    g = parseInt(f.slice(2, 4), 16) / 255,
    b = parseInt(f.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn;
  if (d === 0) return 0;
  if (mx === r) return ((g - b) / d + (g < b ? 6 : 0)) * 60;
  if (mx === g) return ((b - r) / d + 2) * 60;
  return ((r - g) / d + 4) * 60;
}
function jaccard(a: string[], b: string[]): number {
  const sA = new Set(a.map((x) => x.trim().toLowerCase()).filter(Boolean)),
    sB = new Set(b.map((x) => x.trim().toLowerCase()).filter(Boolean));
  if (!sA.size || !sB.size) return 0;
  let i = 0;
  for (const x of sA) if (sB.has(x)) i++;
  return i / new Set([...sA, ...sB]).size;
}
function seedTie(seed: number, a: string, b: string): number {
  const s = [a, b].sort().join(':') + ':' + seed;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100) / 10000;
}
export function calculateCompatibility(
  a: ParticipantProfile,
  b: ParticipantProfile,
  cfg: CompatibilityWeights,
): CompatibilityBreakdown {
  const reasons: string[] = [];
  const techOverlap = cfg.enableTechOverlap ? jaccard(a.skills, b.skills) : 0;
  if (cfg.enableTechOverlap && techOverlap > 0)
    reasons.push('Tech: %' + Math.round(techOverlap * 100));
  const skillBalance = cfg.enableSkillBalance
    ? a.preferredRole.toLowerCase() !== b.preferredRole.toLowerCase()
      ? 1
      : 0.3
    : 0;
  let colorHarmony = 0;
  if (cfg.enableColorHarmony && a.colors.length && b.colors.length) {
    for (const ca of a.colors) {
      const ha = hexToHue(ca);
      if (ha === null) continue;
      for (const cb of b.colors) {
        const hb = hexToHue(cb);
        if (hb === null) continue;
        const df = Math.min(Math.abs(ha - hb), 360 - Math.abs(ha - hb));
        colorHarmony = Math.max(
          colorHarmony,
          Math.max(0, 1 - df / 60),
          Math.max(0, 1 - Math.abs(180 - df) / 60),
        );
      }
    }
  }
  const wA = [...a.concepts, ...(a.oneLiner ? a.oneLiner.split(/\s+/) : [])],
    wB = [...b.concepts, ...(b.oneLiner ? b.oneLiner.split(/\s+/) : [])];
  const conceptMatch = cfg.enableConceptMatch ? jaccard(wA, wB) : 0;
  let diversity = 0;
  if (cfg.enableDiversity) {
    if (a.department && b.department && a.department !== b.department) diversity += 0.6;
    if (a.grade && b.grade && a.grade !== b.grade) diversity += 0.4;
  }
  const met =
    (a.pastTeammateIds?.includes(b.userId) ?? false) ||
    (b.pastTeammateIds?.includes(a.userId) ?? false);
  const newAcquaintance = cfg.enableNewAcquaintance ? (met ? 0 : 1) : 0;
  const sum =
    techOverlap * (cfg.enableTechOverlap ? cfg.weightTechOverlap : 0) +
    skillBalance * (cfg.enableSkillBalance ? cfg.weightSkillBalance : 0) +
    colorHarmony * (cfg.enableColorHarmony ? cfg.weightColorHarmony : 0) +
    conceptMatch * (cfg.enableConceptMatch ? cfg.weightConceptMatch : 0) +
    diversity * (cfg.enableDiversity ? cfg.weightDiversity : 0) +
    newAcquaintance * (cfg.enableNewAcquaintance ? cfg.weightNewAcquaintance : 0);
  const tw =
    (cfg.enableTechOverlap ? cfg.weightTechOverlap : 0) +
    (cfg.enableSkillBalance ? cfg.weightSkillBalance : 0) +
    (cfg.enableColorHarmony ? cfg.weightColorHarmony : 0) +
    (cfg.enableConceptMatch ? cfg.weightConceptMatch : 0) +
    (cfg.enableDiversity ? cfg.weightDiversity : 0) +
    (cfg.enableNewAcquaintance ? cfg.weightNewAcquaintance : 0);
  const totalScore =
    Math.round(
      ((tw > 0 ? (sum / tw) * 100 : 0) + seedTie(cfg.randomSeed, a.userId, b.userId)) * 100,
    ) / 100;
  return {
    techOverlap,
    skillBalance,
    colorHarmony,
    conceptMatch,
    diversity,
    newAcquaintance,
    totalScore,
    reasons,
  };
}
export function assertHardTeamRules(
  participants: ParticipantProfile[],
  teamCount: number,
  minDesigners: number,
): void {
  if (teamCount <= 0) throw new Error('Takim sayisi en az 1 olmalidir.');
  const d = participants.filter(
    (p) =>
      p.preferredRole.toLowerCase().includes('tasar') ||
      p.preferredRole.toLowerCase().includes('design'),
  ).length;
  if (d < teamCount * minDesigners) throw new Error('Sert kural ihlali: yetersiz tasarimci.');
}
