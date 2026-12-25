// Where documents live. Everything is written on this device first, then to the cloud store of the artifact
// (`db` for documents and drawings, `assets` for files), so nothing is lost when the connection drops.
// Without the cloud (the page opened somewhere else) it works on the device alone.
let idb = null, mem = new Map();
const open = () => new Promise(ok => {
  try {
    const r = indexedDB.open('dnotes', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null);
  } catch { ok(null); }
});
const run = (mode, f) => new Promise((ok, no) => { const t = idb.transaction('kv', mode), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
const kv = {
  async get(k) { if (mem.has(k)) return mem.get(k); try { return idb ? await run('readonly', s => s.get(k)) : undefined; } catch { return undefined; } },
  async set(k, v) { try { if (idb) { await run('readwrite', s => s.put(v, k)); mem.delete(k); return true; } } catch { } mem.set(k, v); return false; },
  async del(k) { mem.delete(k); try { if (idb) await run('readwrite', s => s.delete(k)); } catch { } },
  async keys(pre) {
    const r = [...mem.keys()].filter(k => k.startsWith(pre));
    try { if (idb) r.push(...await run('readonly', s => s.getAllKeys(IDBKeyRange.bound(pre, pre + '\uffff')))); } catch { }
    return [...new Set(r)];
  }
};

export const status = { mode: 'local', busy: 0, error: '', lasting: true };
const watchers = new Set();
export const onStatus = f => watchers.add(f);
const tell = () => watchers.forEach(f => f(status));

let db = null, assets = null, root = '';
export let connected = null;       // resolves when the cloud answers, even late

export async function init(wait = 12000) {
  idb = await open();
  status.lasting = !!idb;
  if (!window.claude?.use) return;
  status.mode = 'waiting'; tell();
  connected = (async () => {
    const [d, u, a] = await Promise.all(['db', 'user', 'assets'].map(n => window.claude.use(n).catch(() => null)));
    const id = await u?.id();
    if (!d || !id) { status.mode = 'local'; status.error = 'nocloud'; tell(); return false; }
    db = d; assets = a; root = 'data/users/' + id;
    status.mode = 'cloud'; tell(); flush();
    return true;
  })();
  await Promise.race([connected, new Promise(r => setTimeout(r, wait))]);
}

// Paths are relative: "d_x" is a document of the root, "d_x/ink/p" one page of its drawings.
const V = 'v:', dirty = new Set(), going = new Map();
const late = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), ms))]);

// The last thing written here to each path: an answer of the cloud that was asked for earlier must not replace it.
let turn = Date.now(); const wrote = new Map();
const mine = async (path, since) => { const w = wrote.get(path); if (w && w.dirty > since) return w; const l = await kv.get(V + path); return l?.dirty ? l : null; };
const accept = async (path, data) => { const t = turn; const l = await kv.get(V + path); if (!l?.dirty && !(wrote.get(path)?.dirty > t)) await kv.set(V + path, { data }); };

export async function get(path) {
  const t0 = turn, own = await mine(path, t0);
  if (own || !db) { const l = own || await kv.get(V + path); return l?.del ? null : l?.data ?? null; }
  try {
    const s = await late(db.doc(root + '/' + path).get(), 10000), now = await mine(path, t0);
    if (now) return now.del ? null : now.data;
    if (!s.exists) return s.metadata?.fromCache ? (await kv.get(V + path))?.data ?? null : null;
    const d = s.data(); accept(path, d); return d;
  } catch { return (await kv.get(V + path))?.data ?? null; }
}
/** All documents of a collection ('' is the root): [id, data]. */
export async function list(coll) {
  const pre = coll ? coll + '/' : '', out = new Map(), t0 = turn, pending = new Set(dirty);
  let cloud = false;
  if (db) try {
    const s = await late(db.collection(root + (coll ? '/' + coll : '')).get(), 15000);
    if (!(s.empty && s.metadata?.fromCache)) { cloud = true; for (const d of s.docs) out.set(d.id, d.data()); }
  } catch { }
  const seen = new Set([...out.keys()]);
  for (const k of [...await kv.keys(V + pre), ...[...wrote.keys()].filter(k => k.startsWith(pre)).map(k => V + k)]) { const id = k.slice(V.length + pre.length); if (!id.includes('/')) seen.add(id); }
  for (const id of seen) {
    // A write that was on its way when the cloud was asked may be missing from its answer.
    const own = pending.has(pre + id) && wrote.get(pre + id) || await mine(pre + id, t0);
    if (own) own.del ? out.delete(id) : out.set(id, own.data);
    else if (!cloud) { const l = await kv.get(V + pre + id); if (l && !l.del) out.set(id, l.data); }
    else if (out.has(id)) accept(pre + id, out.get(id)); else kv.del(V + pre + id);
  }
  return [...out];
}
export const set = (path, data) => put(path, { data: JSON.parse(JSON.stringify(data)), dirty: ++turn });
export const del = path => put(path, { del: true, dirty: ++turn });
async function put(path, v) {
  wrote.set(path, v);
  if (status.mode === 'local') { v.del ? await kv.del(V + path) : await kv.set(V + path, v); tell(); return; }
  dirty.add(path); await kv.set(V + path, v); send(path);
}
/** One write at a time for a document; what changed meanwhile goes next. */
async function send(path) {
  if (!db || going.has(path)) return;
  going.set(path, 1); status.busy++; tell();
  try {
    for (;;) {
      const v = await kv.get(V + path);
      if (!v?.dirty) break;
      const ref = db.doc(root + '/' + path);
      await (v.del ? ref.delete() : ref.set(v.data));
      const now = await kv.get(V + path);
      if (now?.dirty === v.dirty) { v.del ? await kv.del(V + path) : await kv.set(V + path, { data: v.data }); break; }
    }
    dirty.delete(path); if (!dirty.size) status.error = '';
  } catch (e) { status.error = e?.code || 'unavailable'; }
  going.delete(path); status.busy--; tell();
  if (!status.error && (await kv.get(V + path))?.dirty) { dirty.add(path); send(path); }
}
async function flush() {
  for (const k of await kv.keys(V)) { const v = await kv.get(k); if (v?.dirty) { dirty.add(k.slice(2)); await send(k.slice(2)); } }
}
setInterval(() => { if (db && dirty.size) for (const p of dirty) send(p); }, 12000);
addEventListener('online', () => db && flush());
export const unsent = () => dirty.size;

// Files. A file has a key of its own; the asset id it gets in the cloud is kept in its document.
export const MAX = 30 * 1024 * 1024;
export async function keepFile(key, bytes) { return kv.set('b:' + key, bytes); }
export async function upload(key, type) {
  if (!assets) return null;
  const b = await kv.get('b:' + key);
  if (!b) return null;
  status.busy++; tell();
  try {
    const blob = new Blob([b], { type });
    let r; try { r = await assets.upload(blob, { type }); } catch (e) { if (e?.code !== 'store_unavailable') throw e; await new Promise(o => setTimeout(o, 1500)); r = await assets.upload(blob, { type }); }
    return r.id;
  } finally { status.busy--; tell(); }
}
export async function file(key, asset) {
  const b = await kv.get('b:' + key);
  if (b) return b;
  if (!asset) return null;
  const r = await fetch('/_blob/' + asset);
  if (!r.ok) return null;
  const a = await r.arrayBuffer();
  kv.set('b:' + key, a);
  return a;
}
export async function dropFile(key, asset) { await kv.del('b:' + key); if (asset && assets) try { await assets.delete(asset); } catch { } }
export const canUpload = () => !!assets;
export async function usage() { try { return assets ? (await assets.list()).usage : null; } catch { return null; } }
