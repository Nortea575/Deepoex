import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import path from 'node:path';

const MAX_NAME = 60;
const MAX_FILE = 4 * 1024 * 1024;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function normalizeName(value) {
  if (typeof value !== 'string') throw new Error('badCategoryName');
  const name = value.trim();
  if (!name || name.length > MAX_NAME || /[\u0000-\u001f\u007f]/.test(name)) throw new Error('badCategoryName');
  return name;
}

function sameName(left, right) {
  return left.toLocaleLowerCase() === right.toLocaleLowerCase();
}

function validate(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.categories)) throw new Error('badCategoryStore');
  const ids = new Set();
  const names = new Set();
  for (const category of data.categories) {
    if (!category || typeof category.id !== 'string' || !ID.test(category.id)
      || typeof category.name !== 'string' || !category.name.trim() || category.name.length > MAX_NAME
      || typeof category.workspaceIds !== 'undefined' && !Array.isArray(category.workspaceIds)) {
      throw new Error('badCategoryStore');
    }
    const name = normalizeName(category.name);
    if (name !== category.name || ids.has(category.id) || names.has(name.toLocaleLowerCase())) {
      throw new Error('badCategoryStore');
    }
    ids.add(category.id);
    names.add(name.toLocaleLowerCase());
    const members = new Set();
    for (const workspaceId of category.workspaceIds ?? []) {
      if (typeof workspaceId !== 'string' || !workspaceId || workspaceId.length > 256 || members.has(workspaceId)) {
        throw new Error('badCategoryStore');
      }
      members.add(workspaceId);
    }
  }
  return {
    version: 1,
    categories: data.categories.map(category => ({
      id: category.id,
      name: category.name,
      workspaceIds: [...(category.workspaceIds ?? [])],
    })),
  };
}

export function createCategoryStore(file) {
  let queue = Promise.resolve();

  async function list() {
    let info;
    try {
      info = await lstat(file);
    } catch (error) {
      if (error.code === 'ENOENT') return { version: 1, categories: [] };
      throw error;
    }
    if (!info.isFile() || info.size > MAX_FILE) throw new Error('badCategoryStore');
    let data;
    try {
      data = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
    } catch {
      throw new Error('badCategoryStore');
    }
    return validate(data);
  }

  async function save(state) {
    await mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${randomUUID()}.tmp`;
    const handle = await open(tmp, 'wx', 0o600);
    let staged = true;
    try {
      try {
        await handle.writeFile(JSON.stringify(state), 'utf8');
        await handle.sync();
      } finally {
        await handle.close();
      }
      await rename(tmp, file);
      staged = false;
    } finally {
      if (staged) await unlink(tmp);
    }
  }

  function update(change) {
    const result = queue.then(async () => {
      const current = await list();
      const next = validate(change(current));
      await save(next);
      return next;
    });
    queue = result.catch(() => {});
    return result;
  }

  function find(state, id) {
    const index = state.categories.findIndex(category => category.id === id);
    if (index < 0) throw new Error('badCategory');
    return index;
  }

  function checkName(state, name, exceptId = null) {
    if (state.categories.some(category => category.id !== exceptId && sameName(category.name, name))) {
      throw new Error('categoryNameTaken');
    }
    return name;
  }

  return {
    list,
    create(name) {
      return update(state => {
        const value = checkName(state, normalizeName(name));
        return {
          version: 1,
          categories: [...state.categories, { id: randomUUID(), name: value, workspaceIds: [] }],
        };
      });
    },
    rename(id, name) {
      return update(state => {
        const index = find(state, id);
        const value = checkName(state, normalizeName(name), id);
        const categories = state.categories.slice();
        categories[index] = { ...categories[index], name: value };
        return { version: 1, categories };
      });
    },
    remove(id) {
      return update(state => {
        find(state, id);
        return { version: 1, categories: state.categories.filter(category => category.id !== id) };
      });
    },
    move(id, direction) {
      if (direction !== -1 && direction !== 1) throw new Error('badCategory');
      return update(state => {
        const index = find(state, id);
        const target = index + direction;
        if (target < 0 || target >= state.categories.length) return state;
        const categories = state.categories.slice();
        [categories[index], categories[target]] = [categories[target], categories[index]];
        return { version: 1, categories };
      });
    },
    toggle(id, workspaceId) {
      if (typeof workspaceId !== 'string' || !workspaceId || workspaceId.length > 256) throw new Error('badWorkspace');
      return update(state => {
        const index = find(state, id);
        const category = state.categories[index];
        const has = category.workspaceIds.includes(workspaceId);
        const workspaceIds = has
          ? category.workspaceIds.filter(candidate => candidate !== workspaceId)
          : [...category.workspaceIds, workspaceId];
        const categories = state.categories.slice();
        categories[index] = { ...category, workspaceIds };
        return { version: 1, categories };
      });
    },
  };
}
