import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const release = join(root, 'release');
const { version, files } = JSON.parse(await readFile(join(dist, 'package.json'), 'utf8'));
const tar = join(process.env.SystemRoot, 'System32', 'tar.exe');
const file = `Deepoex-v${version}.zip`;
const archive = join(release, file);
await mkdir(release, { recursive: true });
// Windows ships bsdtar with ZIP support. Put the DSH manifest at archive root.
const entries = ['package.json', ...files.flatMap(name =>
  name === 'locale/*.json' ? ['locale/en.json', 'locale/zh.json'] : [name],
)];
execFileSync(tar, ['-a', '-cf', archive, '-C', dist, ...entries], { stdio: 'inherit' });
const zip = await readFile(archive);
assert.equal(zip.readUInt32LE(0), 0x04034b50, 'Expected a ZIP archive');
const names = execFileSync(tar, ['-tf', archive], { encoding: 'utf8' }).trim().split(/\r?\n/);
assert.deepEqual(names.sort(), entries.sort(), 'Unexpected ZIP contents');
const digest = createHash('sha256').update(zip).digest('hex');
await writeFile(`${archive}.sha256`, `${digest}  ${file}\n`);
console.log(`${digest}  release/${file}`);
