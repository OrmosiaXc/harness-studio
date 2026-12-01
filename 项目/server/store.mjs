import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

export const dataDir = resolve(process.env.HARNESS_DATA_DIR || fileURLToPath(new URL('../../数据/', import.meta.url)));
mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(dataDir, 'studio.sqlite'));
db.exec(`PRAGMA busy_timeout=5000;
 PRAGMA journal_mode=WAL;
 PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS workspace (
   revision INTEGER PRIMARY KEY,
   content TEXT NOT NULL,
   saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
 );`);
const latest = db.prepare('SELECT revision, content FROM workspace ORDER BY revision DESC LIMIT 1');

// 按同一行读取版本及配置，避免跨版本拼接。
export function readWorkspace() {
  const row = latest.get();
  return row ? { revision: row.revision, state: JSON.parse(row.content) } : { revision: 0, state: null };
}

function validState(state) {
  if (!state || !Array.isArray(state.resources) || !Array.isArray(state.templates) || !state.templates.length || !Array.isArray(state.instances)) return false;
  const refs = list => Array.isArray(list) && list.every(id => Number.isInteger(id) && id >= 0 && id < state.resources.length);
  const strings = list => Array.isArray(list) && list.every(v => typeof v === 'string');
  return state.resources.every(r => Array.isArray(r) && r.length >= 3 && strings(r.slice(0, 3)))
    && state.templates.every(t => Array.isArray(t) && strings(t.slice(0, 3)) && refs(t[3]) && (t[4] == null || strings(t[4])))
    && state.instances.every(x => x && typeof x.name === 'string' && typeof x.path === 'string' && Number.isInteger(x.t) && !!state.templates[x.t] && refs(x.refs ?? []) && (x.directories == null || strings(x.directories)));
}

// 在同一写事务中比对版本、提交快照并保留最近五版。
export function saveWorkspace({revision, state}) {
  if (!Number.isSafeInteger(revision) || !validState(state)) throw Object.assign(Error('工作区数据格式或资源引用无效'), {status: 400});
  db.exec('BEGIN IMMEDIATE');
  try {
    const current = db.prepare('SELECT coalesce(max(revision),0) AS n FROM workspace').get().n;
    if (revision !== current) throw Object.assign(Error('其他页面已保存新版本，请刷新后再编辑。'), {status: 409});
    const next = current + 1;
    db.prepare('INSERT INTO workspace(revision,content) VALUES (?,?)').run(next, JSON.stringify(state));
    db.prepare('DELETE FROM workspace WHERE revision <= ?').run(next - 5);
    db.exec('COMMIT');
    return {revision: next};
  } catch (err) { db.exec('ROLLBACK'); throw err; }
}
export function backupWorkspace(path) {
  db.prepare('VACUUM INTO ?').run(resolve(path));
}
export function probe() { return db.prepare('SELECT coalesce(max(revision),0) AS revision FROM workspace').get(); }

// 过程草稿与正式工作区分表保存，使草稿输入不产生工作区版本。
db.exec('CREATE TABLE IF NOT EXISTS drafts (client TEXT PRIMARY KEY, revision INTEGER NOT NULL, content TEXT NOT NULL)');
const draftKeys = new Set(['current-template','assembly-draft','board-selections','instance-tree-drafts','template-builder-draft-v1']);

export function readDrafts({client}) {
  if (typeof client !== 'string' || !/^[a-f0-9-]{36}$/i.test(client)) throw Object.assign(Error('草稿标识无效'), {status:400});
  const row = db.prepare('SELECT revision,content FROM drafts WHERE client=?').get(client);
  return row ? {revision:row.revision, values:JSON.parse(row.content)} : {revision:0, values:{}};
}

// 仅在页面持有当前版本时更新，防止多个标签页覆盖彼此的修改。
export function writeDrafts({client,revision,values}) {
  if (!values || typeof values !== 'object' || Array.isArray(values) || !Object.entries(values).every(([key,v])=>draftKeys.has(key) && typeof v==='string')) throw Object.assign(Error('草稿格式错误'),{status:400});
  db.exec('BEGIN IMMEDIATE');
  try {
    if(readDrafts({client}).revision !== revision) throw Object.assign(Error('其他页面更新了草稿，请刷新。'),{status:409});
    db.prepare('INSERT OR REPLACE INTO drafts VALUES (?,?,?)').run(client,revision+1,JSON.stringify(values));
    db.exec('COMMIT');
    return {revision:revision+1};
  } catch(err){db.exec('ROLLBACK');throw err}
}
