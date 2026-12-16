import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import path from 'node:path';

function identity(value, normalize) {
  return createHash('sha256').update(normalize(value)).digest('hex');
}

export function createIgnoreStore(file, normalize) {
  let queue = Promise.resolve();

  async function list() {
    let info;
    try {
      info = await lstat(file);
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
    if (!info.isFile() || info.size > 2 * 1024 * 1024) throw new Error('badIgnoreStore');
    let data;
    try {
      data = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
    } catch {
      throw new Error('badIgnoreStore');
    }
    if (data?.version !== 1 || !Array.isArray(data.ignored)) throw new Error('badIgnoreStore');
    const seen = new Set();
    for (const row of data.ignored) {
      if (!row || typeof row.id !== 'string' || !/^[a-f0-9]{64}$/.test(row.id) ||
          typeof row.path !== 'string' || !row.path ||
          typeof row.name !== 'string' || !row.name || identity(row.path, normalize) !== row.id || seen.has(row.id)) {
        throw new Error('badIgnoreStore');
      }
      seen.add(row.id);
    }
    return data.ignored;
  }

  async function save(ignored) {
    await mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${randomUUID()}.tmp`;
    const handle = await open(tmp, 'wx', 0o600);
    let staged = true;
    try {
      try {
        await handle.writeFile(JSON.stringify({ version: 1, ignored }), 'utf8');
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
      const ignored = await list();
      await save(change(ignored));
    });
    queue = result.catch(() => {});
    return result;
  }

  return {
    list,
    add(record) {
      if (record.id !== identity(record.path, normalize)) throw new Error('badSelection');
      return update(rows => rows.some(row => row.id === record.id) ? rows : [...rows, record]);
    },
    remove(id) {
      return update(rows => rows.filter(row => row.id !== id));
    },
  };
}
