import type { CSSProperties, ReactNode } from 'react';

export interface ThemeSnapshotData {
  id: string;
  version: number;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  canvasColor: string;
  fontDisplay: string;
  fontSans: string;
  layoutVariant: string;
  logoUrl: string | null;
  coverUrl: string | null;
  backgroundUrl: string | null;
}

const FONT_STACKS: Record<string, string> = {
  Fraunces: "'Fraunces', Georgia, serif",
  'IBM Plex Sans': "'IBM Plex Sans', system-ui, sans-serif",
  'JetBrains Mono': "'JetBrains Mono', monospace",
};

export function buildEventThemeVars(theme: ThemeSnapshotData | null | undefined): CSSProperties {
  if (!theme) return {};

  const isDarkMode =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'dark';

  return {
    '--color-primary': theme.primaryColor,
    '--color-accent': theme.accentColor,
    ...(!isDarkMode
      ? {
          '--bg-surface': theme.surfaceColor,
          '--bg-canvas': theme.canvasColor,
          backgroundColor: theme.canvasColor,
        }
      : {}),
    '--font-display': FONT_STACKS[theme.fontDisplay] ?? FONT_STACKS['Fraunces'],
    '--font-sans': FONT_STACKS[theme.fontSans] ?? FONT_STACKS['IBM Plex Sans'],
    padding: '1rem',
    borderRadius: '14px',
    ...(theme.backgroundUrl
      ? {
          backgroundImage: `url(${theme.backgroundUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : {}),
  } as CSSProperties;
}

export function EventThemeProvider({
  theme,
  children,
}: {
  theme: ThemeSnapshotData | null | undefined;
  children: ReactNode;
}) {
  return <div style={buildEventThemeVars(theme)}>{children}</div>;
}
