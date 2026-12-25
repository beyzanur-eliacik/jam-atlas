import { passwordSchema } from '@jam-atlas/shared';
import { describe, expect, it } from 'vitest';
import { generateTemporaryPassword, hashPassword, verifyPassword } from '../../src/lib/password.js';

describe('parola ozeti ve dogrulama (argon2id)', () => {
  it('argon2id formatinda ozet uretir ve dogrular', async () => {
    const hash = await hashPassword('GucluParola2026!');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(hash, 'GucluParola2026!')).toBe(true);
    expect(await verifyPassword(hash, 'YanlisParola2026!')).toBe(false);
  });

  it('null hash ile cagrilinca hata firlatmadan false doner', async () => {
    expect(await verifyPassword(null, 'HerhangiBirParola1')).toBe(false);
  });

  it('uretilen gecici parola tum karma kurallarina uyar', () => {
    const temp = generateTemporaryPassword();
    expect(passwordSchema.safeParse(temp).success).toBe(true);
  });
});
