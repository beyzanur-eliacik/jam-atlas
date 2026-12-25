import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(apiRoot, '../..');

loadDotenv({ path: path.join(repoRoot, '.env'), quiet: true });
loadDotenv({ path: path.join(apiRoot, '.env'), quiet: true });

const args = process.argv.slice(2);
const targetTestIndex = args.indexOf('--target=test');
if (targetTestIndex !== -1) {
  args.splice(targetTestIndex, 1);
  if (!process.env['TEST_DATABASE_URL']) {
    console.error('TEST_DATABASE_URL tanimli degil.');
    process.exit(1);
  }
  process.env['DATABASE_URL'] = process.env['TEST_DATABASE_URL'];
}

const prismaBin = path.join(
  apiRoot,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'prisma.cmd' : 'prisma',
);

const result = spawnSync(prismaBin, args, {
  cwd: apiRoot,
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
});

process.exit(result.status ?? 1);
