import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Harita masasi tema ve tipografi tokenlari', () => {
  it('acik ve koyu tema degiskenlerini tanimlar', () => {
    const tokensPath = path.resolve(process.cwd(), 'src/styles/tokens.css');
    const css = fs.readFileSync(tokensPath, 'utf8');

    expect(css).toContain("[data-theme='light']");
    expect(css).toContain("[data-theme='dark']");
    expect(css).toContain('--bg-canvas');
    expect(css).toContain('--color-primary');
    expect(css).toContain('--color-accent');
    expect(css).toContain('Fraunces');
    expect(css).toContain('IBM Plex Sans');
    expect(css).toContain('JetBrains Mono');
  });
});
