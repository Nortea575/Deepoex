import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const release = join(root, 'release');
const { version } = JSON.parse(await readFile(join(dist, 'package.json'), 'utf8'));
const file = `Deepoex-v${version}.zip`;
const archive = join(release, file);
await mkdir(release, { recursive: true });
// Windows ships bsdtar with ZIP support. Put the DSH manifest at archive root.
execFileSync('tar', ['-a', '-cf', archive, '-C', dist, '.'], { stdio: 'inherit' });
const digest = createHash('sha256').update(await readFile(archive)).digest('hex');
await writeFile(`${archive}.sha256`, `${digest}  ${file}\n`);
console.log(`${digest}  release/${file}`);
