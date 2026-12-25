import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const entryFile = path.join(repoRoot, 'src', 'utils', 'limsRules.test.ts');
const cacheDir = path.join(repoRoot, 'node_modules', '.cache');
const outFile = path.join(cacheDir, 'limsRules.test.bundle.mjs');

fs.mkdirSync(cacheDir, { recursive: true });

let exitCode = 0;
try {
  await esbuild.build({
    entryPoints: [entryFile],
    outfile: outFile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    external: ['node:*'],
    logLevel: 'warning',
  });

  execFileSync(process.execPath, ['--test', outFile], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
} catch (err) {
  exitCode = typeof err?.status === 'number' && err.status !== 0 ? err.status : 1;
} finally {
  if (fs.existsSync(outFile)) {
    fs.unlinkSync(outFile);
  }
}

process.exit(exitCode);
