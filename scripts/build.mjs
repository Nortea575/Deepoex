import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist');
const read = file => readFile(join(root, file), 'utf8');
const manifest = JSON.parse(await read('bundle/package.json'));
const patch = JSON.parse(await read('bundle/cordis.patch.yml'));
assert.equal(patch[0].insert[0].name, manifest.name);

// DSH loads one client factory; keep its React binding shared by all features.
const base = await read('src/client/client.base.js');
// The grouping rules stay a plain ESM module for Node tests; the browser gets the
// same declarations inside the single client factory, without any module syntax.
const groups = (await read('src/client/model-groups.js')).replace(/^export\s+/gm, '');
assert.equal(/^\s*(?:export|import)\s/m.test(groups), false, 'Grouping rules must be dependency-free declarations');
const categoryRules = (await read('src/client/workspace-categories.js')).replace(/^export\s+/gm, '');
assert.equal(/^\s*(?:export|import)\s/m.test(categoryRules), false, 'Category rules must be dependency-free declarations');
const parts = await Promise.all(['controls', 'edit', 'delete', 'batch-delete', 'quota', 'model-groups'].map(
  name => read(`src/client/${name}.client.js`),
));
const categoryClient = await read('src/client/workspace-categories.client.js');
const marker = '    /* features */';
assert.equal(base.split(marker).length, 2, 'Expected a single feature insertion point');
const client = base.replace(marker, () => [groups, categoryRules, ...parts, categoryClient].join('\n'));
assert.ok(client.includes(`id: '${manifest.name}'`));
for (const slot of ['sidebar.footer.action', 'conversation.chat.user-actions', 'sidebar.workspaces.session.menu.item', 'sidebar.panellist', 'conversation.input.model']) {
  assert.ok(client.includes(slot), `Missing slot: ${slot}`);
}
assert.ok(client.includes('installWorkspaceCategories(ctx, batchDelete)'), 'Workspace categories installer is wired into apply');
assert.ok(client.includes("name: 'sidebar.workspaces'"), 'Workspace categories replace the sidebar workspace browser');
assert.ok(client.includes('installModelGroups(ctx, config)'), 'Model group installer is wired into apply');
assert.ok(client.includes('priority: -1'), 'Composer model seat shadows the native one');
assert.ok(!client.includes('conversation.input.model.label'), 'Native model child slots are not declared');
assert.equal(/^\s*(?:export|import)\s/m.test(client), false, 'Client bundle must not contain ES module syntax');

const files = ['package.json', ...manifest.files.flatMap(name =>
  name === 'locale/*.json' ? ['locale/en.json', 'locale/zh.json'] : [name],
)];
await mkdir(join(out, 'locale'), { recursive: true });
// Refuse to ship stale files; never delete user files from an existing directory.
const present = await readdir(out, { recursive: true });
const extra = present.map(p => p.replaceAll('\\', '/')).filter(p => p !== 'locale' && !files.includes(p));
assert.deepEqual(extra, [], 'Unexpected files in dist; move them out before building');
for (const file of files) {
  const target = join(out, file);
  const folder = file.endsWith('.js') ? 'src/host' : 'bundle';
  const data = file === 'client.js' ? client : await read(`${folder}/${file}`);
  if (file.startsWith('locale/')) assert.equal(JSON.parse(data).meta.title, 'Deepoex');
  await writeFile(target, data);
  if (file.endsWith('.js')) execFileSync(process.execPath, ['--check', target], { stdio: 'inherit' });
}
console.log(`Deepoex ${manifest.version}: ${files.length} files in dist/`);
