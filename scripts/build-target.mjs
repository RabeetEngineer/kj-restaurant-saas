import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const targetArg = process.argv.find((arg) => arg.startsWith('--target='));
const target = targetArg ? targetArg.split('=')[1] : process.env.BUILD_TARGET || 'web';

if (target !== 'web' && target !== 'android') {
  console.error(`Invalid build target "${target}". Expected "web" or "android".`);
  process.exit(1);
}

const rootDir = process.cwd();
const cacheDir = path.join(rootDir, '.build-cache');
const publicMenuDir = path.join(rootDir, 'src', 'app', '(public)', 'm');
const cachedMenuDir = path.join(cacheDir, 'm');
const middlewareFile = path.join(rootDir, 'src', 'middleware.ts');
const cachedMiddlewareFile = path.join(cacheDir, 'middleware.ts');

const parkedEntries = [];

function parkPath(source, destination) {
  if (!fs.existsSync(source)) return;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.renameSync(source, destination);
  parkedEntries.push({ source, destination });
}

function restoreParkedPaths() {
  for (const { source, destination } of parkedEntries.reverse()) {
    if (fs.existsSync(destination)) {
      fs.mkdirSync(path.dirname(source), { recursive: true });
      fs.renameSync(destination, source);
    }
  }
  if (fs.existsSync(cacheDir) && fs.readdirSync(cacheDir).length === 0) {
    fs.rmdirSync(cacheDir);
  }
}

let exitCode = 0;

try {
  if (target === 'android') {
    // Exclude dynamic public QR storefront (/m/[slug]) and Next middleware from static Android export.
    parkPath(publicMenuDir, cachedMenuDir);
    parkPath(middlewareFile, cachedMiddlewareFile);
  }

  const nextBin = path.join(
    rootDir,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'next.cmd' : 'next'
  );

  const result = spawnSync(nextBin, ['build'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      BUILD_TARGET: target,
    },
  });

  if (result.error) {
    console.error(result.error);
    exitCode = 1;
  } else {
    exitCode = result.status ?? 0;
  }
} finally {
  restoreParkedPaths();
}

process.exit(exitCode);
