import { readMagpieQuota } from './quota.host.js';
import { deleteSession } from './delete.host.js';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { lstat, readFile, realpath, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';
import { createFileEditor, createRules } from './rules.js';
import { createIgnoreStore } from './ignore-store.js';
import { createCategoryStore } from './category-store.js';

export const inject = ['connection', 'webServer', 'workspaceRegistry'];
const channel = '/deepoex-v1';
const windows = process.platform === 'win32';

const dshInstallDir = process.env.DSH_INSTALL_DIR?.trim() || (process.versions.electron
  ? path.join(process.resourcesPath, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh') : '');
const dshManifest = dshInstallDir ? path.join(dshInstallDir, 'package.json') : '';

function loadDshSchema() {
  if (!dshManifest || !existsSync(dshManifest)) return;
  try {
    return createRequire(dshManifest)('@deepseek-ai/schemastery');
  } catch (error) {
    if (error.code === 'MODULE_NOT_FOUND') return;
    throw error;
  }
}

const z = loadDshSchema();
const routeGroupSetting = z?.boolean().default(false);
export const Config = z?.object && routeGroupSetting?.volatile ? z.object({
  onlyReadMagpieRouteGroups: routeGroupSetting
    .description('只读取 Magpie 路由组：开启后，聊天输入框模型菜单只列出模型 ID 以 group/ 开头的 Magpie 路由组；不修改供应商配置，也不会自动切换当前模型。')
    .volatile(),
}) : undefined;

function home(variable, fallback) {
  const root = process.env[variable]?.trim() || fallback;
  return path.resolve(root.replace(/^~(?=$|[\\/])/, () => homedir()));
}

function pathKey(value) {
  const normalized = path.normalize(value).replace(/[\\/]$/, '');
  return windows ? normalized.replace(/^\\\\\?\\/, '').toLowerCase() : normalized;
}

async function projects(file) {
  let text;
  try {
    if (!(await lstat(file)).isFile()) throw new Error('fileType', { cause: file });
    text = await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('noState', { cause: file });
    throw error;
  }
  let state;
  try {
    state = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    // JSON parse errors may quote unrelated private data from the desktop state.
    throw new Error('badState', { cause: file });
  }
  const local = state?.['local-projects'];
  const order = state?.['project-order'] ?? [];
  if (!local || typeof local !== 'object' || Array.isArray(local) || !Array.isArray(order)) {
    throw new Error('badState', { cause: file });
  }
  const roots = [];
  for (const id of new Set([...order, ...Object.keys(local)])) {
    if (typeof id !== 'string' || !Object.hasOwn(local, id)) continue;
    const project = local[id];
    if (!Array.isArray(project?.rootPaths)) throw new Error('badState', { cause: file });
    for (const root of project.rootPaths) {
      if (typeof root !== 'string' || !root.trim()) throw new Error('badState', { cause: file });
      const name = typeof project.name === 'string' ? project.name.trim() : '';
      roots.push({ path: root, name: name || path.basename(root) || root });
    }
  }
  return roots;
}

async function checkRoot(root) {
  const value = root.path;
  const localPath = windows ? /^(?:\\\\\?\\)?[a-z]:[\\/]/i.test(value) : path.isAbsolute(value);
  if (!localPath || value.includes('\0')) return { ...root, reason: 'notLocal' };
  try {
    const canonical = await realpath(value);
    if (!(await stat(canonical)).isDirectory()) return { ...root, reason: 'notFolder' };
    return { ...root, canonical };
  } catch (error) {
    const reason = ['ENOENT', 'ENOTDIR'].includes(error.code) ? 'notFound' : 'inaccessible';
    return { ...root, reason, detail: error.code };
  }
}

async function workspaces(file, registry, selection, signal, ignoredStore) {
  const roots = await projects(file);
  const allRows = [];
  const seen = new Set();
  const registered = new Set(registry.list().map(workspace => pathKey(workspace.path)));
  for (const root of await Promise.all(roots.map(checkRoot))) {
    const key = pathKey(root.canonical ?? root.path);
    if (seen.has(key)) continue;
    seen.add(key);
    const id = createHash('sha256').update(key).digest('hex');
    const status = root.reason ? 'invalid' : registered.has(key) ? 'synced' : 'pending';
    allRows.push({ ...root, id, status });
  }
  const ignored = await ignoredStore.list();
  const ignoredIds = new Set(ignored.map(row => row.id));
  let added = 0, failed = 0;
  if (selection) {
    // The registry prepends. Reverse just the creates, not the displayed Codex order.
    for (const row of [...allRows].reverse()) {
      if (row.status !== 'pending' || ignoredIds.has(row.id) || !selection.has(row.id)) continue;
      signal.throwIfAborted();
      try {
        await registry.create(row.canonical, row.name);
        row.status = 'synced';
        added++;
      } catch (error) {
        row.failure = error.message;
        failed++;
      }
    }
  }
  return { file, rows: allRows.filter(row => !ignoredIds.has(row.id)), ignored, scannedAt: Date.now(),
    duplicates: roots.length - allRows.length, added, failed, skipped: selection ? selection.size - added - failed : 0 };
}

export function apply(ctx) {
  const codex = home('CODEX_HOME', '~/.codex');
  const dsh = home('DSH_HOME', '~/.dsh');
  const stateFile = path.join(codex, '.codex-global-state.json');
  const rules = createRules(path.join(codex, 'AGENTS.md'), path.join(dsh, 'AGENTS.md'));
  const ignoredStore = createIgnoreStore(path.join(dsh, 'deepoex-ignored-workspaces.json'), pathKey);
  const categoryStore = createCategoryStore(path.join(dsh, 'deepoex-workspace-categories.json'));
  const projectEditor = createFileEditor(async id => {
    if (typeof id !== 'string' || !id || id.length > 256) throw new Error('badWorkspace');
    const workspace = ctx.workspaceRegistry.get(id);
    if (!workspace) throw new Error('badWorkspace');
    const root = await realpath(workspace.path);
    if (!(await stat(root)).isDirectory()) throw new Error('workspaceUnavailable');
    return {
      workspace: { id: workspace.id, title: workspace.title, path: root },
      file: path.join(root, 'AGENTS.md'),
      workspaceVersion: createHash('sha256').update(JSON.stringify([
        workspace.id, workspace.path, root, workspace.title, workspace.updatedAt,
      ])).digest('hex'),
    };
  });
  const lifetime = new AbortController();
  ctx.effect(() => () => lifetime.abort());

  async function execute(action, input, signal) {
    switch (action) {
      case 'quota': return readMagpieQuota();
      case 'deleteSession': return deleteSession(ctx, input, signal);
      case 'scan': return workspaces(stateFile, ctx.workspaceRegistry, null, signal, ignoredStore);
      case 'register': {
        if (!Array.isArray(input?.ids) || !input.ids.length ||
            !input.ids.every(id => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id))) {
          throw new Error('badSelection');
        }
        // Never take a directory from the browser. Re-read and re-check the project set.
        return workspaces(stateFile, ctx.workspaceRegistry, new Set(input.ids), signal, ignoredStore);
      }
      case 'ignoreInvalid':
      case 'restoreIgnored': {
        if (typeof input?.id !== 'string' || !/^[a-f0-9]{64}$/.test(input.id)) throw new Error('badSelection');
        if (action === 'ignoreInvalid') {
          const scan = await workspaces(stateFile, ctx.workspaceRegistry, null, signal, ignoredStore);
          const row = scan.rows.find(item => item.id === input.id && item.status === 'invalid');
          if (!row) throw new Error('badSelection');
          await ignoredStore.add({ id: row.id, path: row.path, name: row.name });
        } else {
          if (!(await ignoredStore.list()).some(row => row.id === input.id)) throw new Error('badSelection');
          await ignoredStore.remove(input.id);
        }
        return workspaces(stateFile, ctx.workspaceRegistry, null, signal, ignoredStore);
      }
      case 'workspaceList':
        return Promise.all(ctx.workspaceRegistry.list().map(async workspace => ({
          id: workspace.id, title: workspace.title, path: workspace.path, status: await workspace.status(),
        })));
      case 'workspaceRead': return projectEditor.read(input?.id);
      case 'workspacePreview': return projectEditor.preview(input);
      case 'workspaceConfirm': return projectEditor.confirm(input, signal);
      case 'categoriesRead': return categoryStore.list();
      case 'categoryCreate': return categoryStore.create(input?.name);
      case 'categoryRename': return categoryStore.rename(input?.id, input?.name);
      case 'categoryDelete': return categoryStore.remove(input?.id);
      case 'categoryMove': return categoryStore.move(input?.id, input?.direction);
      case 'categoryToggle': {
        if (!ctx.workspaceRegistry.get(input?.workspaceId)) throw new Error('badWorkspace');
        return categoryStore.toggle(input?.id, input?.workspaceId);
      }
      case 'compare': return rules.compare();
      case 'preview': return rules.preview(input);
      case 'confirm': return rules.confirm(input, signal);
      default: throw new Error('badSelection');
    }
  }

  // Connection owns the authenticated channel and disposes it with this plugin's fiber.
  ctx.connection.rpc.handle(channel, async (action, input, request, peer) => {
    try {
      if (peer.principal.kind !== 'owner') throw new Error('ownerOnly');
      const signal = AbortSignal.any([lifetime.signal, request, peer.signal]);
      signal.throwIfAborted();
      return { ok: true, value: await execute(action, input, signal) };
    } catch (error) {
      const code = error.code ? 'ioError' : error.message;
      const message = error.code ? error.message : error.cause ?? '';
      return { ok: false, error: { code, message, details: {} } };
    }
  });
}
