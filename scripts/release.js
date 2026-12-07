#!/usr/bin/env bun
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const argv = process.argv.slice(2);

let version = null;
let note = null;
let force = false;
let shouldPush = false;

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === '--force') {
    force = true;
  } else if (arg === '--push') {
    shouldPush = true;
  } else if (arg === '--note' || arg === '-n') {
    note = argv[++i] ?? '';
  } else if (arg.startsWith('--note=')) {
    note = arg.slice('--note='.length);
  } else if (arg === '-h' || arg === '--help') {
    console.log('Usage: bun run release <x.y.z> --note "Release summary" [--force] [--push]');
    process.exit(0);
  } else if (!arg.startsWith('-') && !version) {
    version = arg.replace(/^v/, '');
  } else {
    console.error(`Unknown argument: ${arg}`);
    process.exit(1);
  }
}

if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Error: Provide a valid SemVer version (e.g. 2.3.0).');
  console.error('Usage: bun run release <x.y.z> --note "Release summary" [--force] [--push]');
  process.exit(1);
}

if (!note || !note.trim()) {
  if (force) {
    note = `Release v${version}`;
  } else {
    console.error('Error: --note "..." is required (or pass --force to use default note).');
    process.exit(1);
  }
}
note = note.trim();

const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { cwd: root, stdio: 'inherit', ...opts });

const runQuiet = (cmd, args) =>
  execFileSync(cmd, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

// 1. Pre-flight Git validation (before mutating any files)
try {
  const inside = runQuiet('git', ['rev-parse', '--is-inside-work-tree']);
  if (inside !== 'true') throw new Error('Not inside git work tree');
} catch {
  console.error('Error: Current directory is not a Git repository.');
  process.exit(1);
}

const tagName = `v${version}`;
let tagExists = false;
try {
  runQuiet('git', ['rev-parse', '-q', '--verify', `refs/tags/${tagName}`]);
  tagExists = true;
} catch {
  tagExists = false;
}

if (tagExists && !force) {
  console.error(`Error: Tag ${tagName} already exists. Pass --force to move it.`);
  process.exit(1);
}

const pending = runQuiet('git', ['status', '--porcelain']);
if (pending) {
  console.log('Pending working tree changes detected (will be included in the release commit):');
  console.log(pending);
}

const currentBranch = runQuiet('git', ['branch', '--show-current']);
if (!currentBranch) {
  console.error('Error: Detached HEAD state; checkout a branch before releasing.');
  process.exit(1);
}

// 2. Version bumps across project files
const nowIso = new Date().toISOString();

const pkgPath = resolve(root, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
pkg.version = version;
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`Updated package.json -> ${version}`);

const indexPath = resolve(root, 'index.html');
if (existsSync(indexPath)) {
  const html = readFileSync(indexPath, 'utf8');
  const updatedHtml = html.replace(
    /("softwareVersion"\s*:\s*")\d+\.\d+\.\d+(")/,
    `$1${version}$2`
  );
  if (updatedHtml !== html) {
    writeFileSync(indexPath, updatedHtml);
    console.log(`Updated index.html softwareVersion -> ${version}`);
  }
}

const readmePath = resolve(root, 'README.md');
if (existsSync(readmePath)) {
  const readme = readFileSync(readmePath, 'utf8');
  const updatedReadme = readme.replace(
    /(https:\/\/img\.shields\.io\/badge\/release-v)\d+\.\d+\.\d+(-[a-zA-Z0-9._-]+)/g,
    `$1${version}$2`
  );
  if (updatedReadme !== readme) {
    writeFileSync(readmePath, updatedReadme);
    console.log(`Updated README.md release badge -> v${version}`);
  }
}

const tauriConfPath = resolve(root, 'src-tauri/tauri.conf.json');
if (existsSync(tauriConfPath)) {
  const tauriConf = JSON.parse(readFileSync(tauriConfPath, 'utf8'));
  tauriConf.version = version;
  writeFileSync(tauriConfPath, `${JSON.stringify(tauriConf, null, 2)}\n`);
  console.log(`Updated src-tauri/tauri.conf.json -> ${version}`);
}

// 3. Write public/release-info.json & public/releases.json BEFORE build
const publicDir = resolve(root, 'public');
mkdirSync(publicDir, { recursive: true });

const releaseEntry = { version, note, date: nowIso };
const releaseInfoPath = resolve(publicDir, 'release-info.json');
writeFileSync(releaseInfoPath, `${JSON.stringify(releaseEntry, null, 2)}\n`);
console.log(`Wrote public/release-info.json -> v${version}`);

const releasesPath = resolve(publicDir, 'releases.json');
let releases = { current: version, history: [] };
if (existsSync(releasesPath)) {
  try {
    const parsed = JSON.parse(readFileSync(releasesPath, 'utf8'));
    if (Array.isArray(parsed.history)) releases = parsed;
  } catch {
    // Reinitialize if corrupt
  }
}
releases.current = version;
releases.history = [
  releaseEntry,
  ...releases.history.filter((entry) => entry?.version !== version),
];
writeFileSync(releasesPath, `${JSON.stringify(releases, null, 2)}\n`);
console.log(`Updated public/releases.json -> current v${version}`);

// 4. Pre-commit dependency & build verification (fail fast)
console.log('\nVerifying dependencies...');
try {
  run('bun', ['install', '--frozen-lockfile']);
} catch {
  run('bun', ['install']);
}

if (pkg.scripts?.typecheck) {
  console.log('\nRunning typecheck...');
  run('bun', ['run', 'typecheck']);
}

console.log('\nBuilding production bundle...');
run('bun', ['run', 'build']);

// 5. Commit & Tag (using argument arrays — safe for any characters in --note)
console.log('\nCreating Git commit and tag...');
run('git', ['add', '-A']);
run('git', ['commit', '-m', `release: ${tagName} - ${note}`]);
run('git', force ? ['tag', '-f', tagName] : ['tag', tagName]);

// 6. Publish or print exact push command
if (shouldPush) {
  console.log(`\nPushing ${currentBranch} and tags to origin...`);
  run('git', ['push', 'origin', currentBranch, '--tags']);
} else {
  console.log(`\nRelease ${tagName} created locally. To publish, run:\n`);
  console.log(`  git push origin ${currentBranch} --tags\n`);
}
