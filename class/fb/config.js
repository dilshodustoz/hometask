// Firebase loyihasi: dilshod-ielts-class (Spark, bepul). Bu ma'lumot maxfiy emas; xavfsizlik bazadagi qoidalarda.
window.FB_CONFIG = {
  apiKey: "AIzaSyBiXp24U4XhvNDxhgf5PABDVfzBJdgc8yg",
  authDomain: "dilshod-ielts-class.firebaseapp.com",
  databaseURL: "https://dilshod-ielts-class-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "dilshod-ielts-class",
  storageBucket: "dilshod-ielts-class.firebasestorage.app",
  messagingSenderId: "677688345891",
  appId: "1:677688345891:web:237b9e23b65c71ae243896"
};

// 4.01.2027: jonli sinf bazasi (Firebase Realtime Database o'rniga) Cloudflare'da: lc-server /rt (Durable Object).
// Quyidagi qator bo'lsa, sahifalardagi firebase.database() va firebase.auth() Cloudflare'ga ulanadi.
// Favqulodda Firebase'ga qaytish: shu bitta qatorni o'chirish (yoki boshiga // qo'yish) kifoya.
window.RT_BASE = "https://lc-server.ielts-lms.workers.dev";

// RT_ (26.12.2026): Firebase Realtime Database o'rniga Cloudflare jonli bazasi (lc-server /rt, Durable Object).
// Sahifalarda ishlatiladigan firebase.database() qismi bilan bir xil: ref/child/parent/root/key, on("value")/off/once/get,
// set/update/push/remove/transaction/onDisconnect, orderByChild/equalTo/limitToLast/limitToFirst, ServerValue.TIMESTAMP,
// .info/connected, .info/serverTimeOffset. Internet uzilsa yozuvlar navbatda turadi va ulanganda qayta yuboriladi.
// Ustoz kirishi: parol (firebase.auth() bilan bir xil ko'rinishda), token qurilmada 1 yil saqlanadi.
(function () {
  if (!window.RT_BASE || !window.firebase) return;
  const BASE = window.RT_BASE.replace(/\/+$/, ""), WSURL = BASE.replace(/^http/, "ws") + "/rt/ws";
  const TS = { ".sv": "timestamp" };
  const segs = p => String(p == null ? "" : p).split("/").filter(Boolean);
  const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const clone = v => v == null ? null : JSON.parse(JSON.stringify(v));
  const J = v => JSON.stringify(v === undefined ? null : v);
  const under = (a, b) => b.length <= a.length && b.every((x, i) => a[i] === x);   // a b ning ichida (yoki teng)
  function norm(v) {   // Firebase kabi: massiv -> obyekt, null va bo'sh obyektlar olib tashlanadi; {".sv"} saqlanadi
    if (v === undefined || v === null) return null;
    if (Array.isArray(v)) { const o = {}; v.forEach((x, i) => { const n = norm(x); if (n !== null) o[i] = n; }); return Object.keys(o).length ? o : null; }
    if (typeof v === "object") { if (v[".sv"] !== undefined) return v; const o = {}; for (const k in v) { const n = norm(v[k]); if (n !== null) o[k] = n; } return Object.keys(o).length ? o : null; }
    if (typeof v === "number" && !isFinite(v)) return null;
    return v;
  }
  function getAt(root, s) { let c = root; for (const k of s) { if (!isObj(c)) return null; c = c[k]; if (c === undefined) return null; } return c === undefined ? null : c; }
  function setImm(root, s, v) {   // o'zgarmas (yo'l bo'ylab nusxa): eski snapshotlar buzilmaydi
    if (!s.length) return v === undefined ? null : v;
    const base = isObj(root) ? root : {}, k = s[0];
    const ch = setImm(base[k], s.slice(1), v);
    if (ch === null && !(k in base)) return isObj(root) ? root : null;
    const out = Object.assign({}, base);
    if (ch === null) delete out[k]; else out[k] = ch;
    return Object.keys(out).length ? out : null;
  }
  let offset = 0;
  const now = () => Date.now() + offset;
  function resolveTS(v) {
    if (isObj(v)) { if (v[".sv"] === "timestamp") return now(); const o = {}; for (const k in v) o[k] = resolveTS(v[k]); return o; }
    return v;
  }
  const INTK = /^-?(0|[1-9]\d{0,9})$/;
  function keyCmp(a, b) {
    const ia = INTK.test(a) && Math.abs(+a) <= 2147483647, ib = INTK.test(b) && Math.abs(+b) <= 2147483647;
    if (ia && ib) return +a - +b; if (ia) return -1; if (ib) return 1; return a < b ? -1 : a > b ? 1 : 0;
  }
  function valCmp(x, y) {
    const rank = v => v == null ? 0 : v === false ? 1 : v === true ? 2 : typeof v === "number" ? 3 : typeof v === "string" ? 4 : 5;
    const rx = rank(x), ry = rank(y); if (rx !== ry) return rx - ry;
    if (rx === 3) return x - y; if (rx === 4) return x < y ? -1 : x > y ? 1 : 0; return 0;
  }
  function orderKeys(v, q) {
    if (!isObj(v)) return [];
    const ks = Object.keys(v);
    if (q && q.oc) { const cv = k => isObj(v[k]) && v[k][q.oc] !== undefined ? v[k][q.oc] : null; ks.sort((a, b) => valCmp(cv(a), cv(b)) || keyCmp(a, b)); }
    else ks.sort(keyCmp);
    return ks;
  }
  function runQuery(v, q) {
    if (!q || !isObj(v)) return v;
    let ks = orderKeys(v, q);
    if (q.has_eq) ks = ks.filter(k => { const c = isObj(v[k]) && v[k][q.oc] !== undefined ? v[k][q.oc] : null; return c === q.eq; });
    if (q.l) ks = ks.slice(-q.l);
    if (q.f) ks = ks.slice(0, q.f);
    const o = {}; ks.forEach(k => { o[k] = v[k]; }); return ks.length ? o : null;
  }
  function exportArr(v) {   // Firebase kabi: 0..n kalitli obyekt -> massiv
    if (!isObj(v)) return v;
    const ks = Object.keys(v); let max = -1, allInt = ks.length > 0;
    for (const k of ks) { if (!/^(0|[1-9]\d*)$/.test(k)) { allInt = false; break; } if (+k > max) max = +k; }
    const o = allInt && max < 2 * ks.length ? [] : {};   // bo'sh joylar "teshik" (Firebase kabi): Object.keys ularni sanamaydi
    for (const k of ks) o[k] = exportArr(v[k]);
    return o;
  }
  // push kalitlari (Firebase algoritmi: vaqt bo'yicha tartiblangan 20 belgi)
  const PCH = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";
  let lastPush = 0; const lastRand = [];
  function pushId() {
    let t = now(); const dup = t === lastPush; lastPush = t;
    const tc = new Array(8); for (let i = 7; i >= 0; i--) { tc[i] = PCH.charAt(t % 64); t = Math.floor(t / 64); }
    let id = tc.join("");
    if (!dup) for (let i = 0; i < 12; i++) lastRand[i] = Math.floor(Math.random() * 64);
    else { let i = 11; for (; i >= 0 && lastRand[i] === 63; i--) lastRand[i] = 0; if (i >= 0) lastRand[i]++; }
    for (let i = 0; i < 12; i++) id += PCH.charAt(lastRand[i]);
    return id;
  }

  // ---------- ulanish ----------
  const CID = Math.random().toString(36).slice(2, 12);   // shu sahifa nusxasi (qayta ulanganda serverdagi eski ulanish yopiladi)
  let ws = null, open = false, ready = false, tok = null, authKnown = true, rq = 0, sid = 0, lastMsg = 0, pingAt = 0, retry = 0, rtimer = 0;
  const waiting = new Map();          // r -> {res, rej, msg}
  const subs = new Map();             // key -> {key, id, p, q, val, loaded, last, big, dirty, cbs}
  const subById = new Map();
  const pending = [];                 // tasdiqlanmagan yozuvlar: [{r, ops:[[segs, v]], msg}]
  const ods = new Map();              // onDisconnect: path -> {op, p, v}
  const parts = new Map();

  function rawSend(o) {
    const s = JSON.stringify(o);
    if (s.length <= 600000) ws.send(s);
    else { const id = Math.random().toString(36).slice(2), n = Math.ceil(s.length / 600000); for (let i = 0; i < n; i++) ws.send(JSON.stringify({ t: "part", id, i, n, s: s.slice(i * 600000, (i + 1) * 600000) })); }
  }
  function send(o) { if (ready && ws) { try { rawSend(o); } catch (e) {} } }
  function request(o) {   // javob kutiladigan so'rov (ulanish bo'lmasa navbatda turadi, ulanganda yuboriladi)
    o.r = ++rq;
    return new Promise((res, rej) => { waiting.set(o.r, { res, rej, msg: o }); send(o); });
  }
  function connect() {
    if (ws) return;
    clearTimeout(rtimer);
    let me;
    try { me = ws = new WebSocket(WSURL); } catch (e) { ws = null; rtimer = setTimeout(connect, 2000); return; }
    me.onopen = () => { if (ws !== me) return; open = true; lastMsg = Date.now(); pingAt = 0; hello(); };
    me.onmessage = ev => {
      if (ws !== me) return;
      lastMsg = Date.now();
      if (ev.data === "pong") return;
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      try { onMsg(m); } catch (e) { setTimeout(() => { throw e; }); }
    };
    me.onclose = me.onerror = () => {
      if (ws !== me) return;
      try { me.close(); } catch (e) {}
      ws = null; open = false; const was = ready; ready = false;
      if (was) setConn(false);
      rtimer = setTimeout(connect, Math.min(10000, 400 * Math.pow(2, retry++)) + Math.random() * 400);
    };
  }
  function drop() { if (ws && ws.onclose) ws.onclose(); }
  function hello() {
    if (!open || !authKnown || !ws) return;
    try { ws.send(JSON.stringify({ t: "hello", tok: tok || "", cid: CID })); } catch (e) {}
  }
  function ping() {
    if (!ws || !open) return;
    if (pingAt && lastMsg < pingAt && Date.now() - pingAt > 15000) { drop(); return; }   // pong kelmadi: ulanish o'lik
    if (!pingAt || lastMsg >= pingAt) { pingAt = Date.now(); try { ws.send("ping"); } catch (e) { drop(); } }
  }
  setInterval(ping, 20000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (!ws) { retry = 0; connect(); } else { pingAt = 0; ping(); } });
  window.addEventListener("online", () => { retry = 0; if (!ws) connect(); else { pingAt = 0; ping(); } });

  function afterHello() {
    const first = !ready; ready = true; retry = 0;
    for (const S of subs.values()) if (!S.info) rawSend({ t: "sub", id: S.id, p: S.p.join("/"), q: S.q || undefined });
    for (const x of pending) rawSend(x.msg);
    for (const [, w] of waiting) if (w.msg.t !== "set" && w.msg.t !== "upd" && w.msg.t !== "rm") rawSend(w.msg);
    for (const x of ods.values()) rawSend({ t: "od", op: x.op, p: x.p, v: x.v });
    if (first) setConn(true);
  }
  function setConn(v) { for (const S of subs.values()) if (S.info === "connected") { S.val = v; S.loaded = true; fire(S); } }

  function onMsg(m) {
    if (m.t === "part") {
      const P = parts.get(m.id) || []; P[m.i] = m.s; parts.set(m.id, P);
      if (P.filter(x => x !== undefined).length < m.n) return;
      parts.delete(m.id); m = JSON.parse(P.join(""));
    }
    if (m.t === "many") { m.m.forEach(onMsg); return; }
    if (m.t === "hi") {
      offset = m.now - Date.now();
      for (const S of subs.values()) if (S.info === "offset") { S.val = offset; S.loaded = true; fire(S); }
      if (tok && String(tok).indexOf("tp:") === 0 && !m.admin) { AUTH.signOut(); return; }   // parol tokeni bekor qilingan
      afterHello(); return;
    }
    if (m.t === "snap") {
      const S = subById.get(m.id); if (!S) return;
      const j = J(m.v); S.big = j.length > 100000;
      if (S.loaded && S.big && j === S.srvJ) return;
      S.val = m.v; S.srvJ = S.big ? j : null; S.loaded = true; S.dirty = true; fire(S); return;
    }
    if (m.t === "d") {
      const S = subById.get(m.id); if (!S || !S.loaded) return;
      const p = segs(m.p);
      if (under(p, S.p)) {
        const rel = p.slice(S.p.length);
        if (J(getAt(S.val, rel)) === J(m.v)) return;
        S.val = setImm(S.val, rel, m.v);
      } else {
        if (J(S.val) === J(m.v)) return;
        S.val = m.v;
      }
      S.srvJ = null; S.dirty = true; fire(S); return;
    }
    if (m.t === "cancel") {
      const S = subById.get(m.id); if (!S) return;
      const e = new Error("permission_denied at /" + S.p.join("/") + ": Client doesn't have permission to access the desired data."); e.code = "PERMISSION_DENIED";
      const cbs = S.cbs.slice(); dropSub(S, true);
      cbs.forEach(c => { if (c.err) try { c.err(e); } catch (x) {} });
      return;
    }
    const w = waiting.get(m.r); if (!w) return;
    waiting.delete(m.r);
    const i = pending.findIndex(x => x.r === m.r);
    if (i >= 0) { const x = pending[i]; const before = snapOf(x.ops); pending.splice(i, 1); changed(x.ops, before, m.t === "err"); }
    if (m.t === "err") {
      const perm = /permission/i.test(String(m.e));
      const e = new Error(perm ? "PERMISSION_DENIED: Permission denied" : String(m.e)); e.code = perm ? "PERMISSION_DENIED" : "ERROR";
      w.rej(e); return;
    }
    w.res(m);
  }

  // ---------- ko'rinadigan qiymat va hodisalar ----------
  function visible(S) {
    if (S.info) return S.val;
    let v = S.val, touched = false;
    for (const x of pending) for (const [s, val] of x.ops) {
      if (under(s, S.p)) { v = setImm(v, s.slice(S.p.length), val === null ? null : resolveTS(val)); touched = true; }
      else if (under(S.p, s)) { v = getAt(resolveTS(val), S.p.slice(s.length)); touched = true; }
    }
    return S.q && touched ? runQuery(v, S.q) : v;
  }
  const relOf = (S, s) => under(s, S.p) ? s.slice(S.p.length) : under(S.p, s) ? [] : null;
  function snapOf(ops) {   // yozuv oldidan ta'sirlangan katta obunalarning holati
    const out = new Map();
    for (const S of subs.values()) if (S.loaded && !S.info && S.big) { const v = visible(S); out.set(S, ops.map(([s]) => { const r = relOf(S, s); return r ? J(getAt(v, r)) : null; })); }
    return out;
  }
  function changed(ops, before, force) {
    for (const S of subs.values()) {
      if (!S.loaded || S.info) continue;
      if (!ops.some(([s]) => relOf(S, s))) continue;
      if (S.big) {
        const b = before.get(S); if (!b) { S.dirty = true; fire(S); continue; }
        const v = visible(S);
        if (force || ops.some(([s], i) => { const r = relOf(S, s); return r && J(getAt(v, r)) !== b[i]; })) { S.dirty = true; fire(S); }
      } else fire(S);
    }
  }
  const fireQ = new Set(); let fireT = 0;
  function fire(S) { fireQ.add(S); if (!fireT) fireT = Promise.resolve().then(flushFire); }
  function flushFire() {
    fireT = 0; const L = [...fireQ]; fireQ.clear();
    for (const S of L) {
      if (!S.loaded || subs.get(S.key) !== S) continue;
      const v = visible(S);
      if (S.big) { if (!S.dirty) continue; S.last = null; }
      else { const j = J(v); if (j === S.last) continue; S.last = j; }
      S.dirty = false;
      const snap = new Snap(S.p, v, S.q);
      for (const c of S.cbs.slice()) { try { c.cb(snap); } catch (e) { setTimeout(() => { throw e; }); } }
    }
  }
  function dropSub(S, silent) { subs.delete(S.key); subById.delete(S.id); if (!S.info && !silent) send({ t: "unsub", id: S.id }); }
  const keyOf = (p, q) => p.join("/") + "|" + (q ? JSON.stringify(q) : "");

  function listen(p, q, cb, err) {
    const key = keyOf(p, q);
    let S = subs.get(key);
    if (!S) {
      S = { key, id: ++sid, p, q, val: null, loaded: false, last: undefined, big: false, dirty: false, cbs: [] };
      if (p[0] === ".info") { S.info = p[1] === "connected" ? "connected" : "offset"; S.val = S.info === "connected" ? ready : offset; S.loaded = true; }
      subs.set(key, S); subById.set(S.id, S);
      if (!S.info) send({ t: "sub", id: S.id, p: p.join("/"), q: q || undefined });
    }
    const c = { cb, err }; S.cbs.push(c);
    if (S.loaded) {   // darhol joriy qiymat (asinxron, Firebase kabi)
      const v = visible(S);
      if (S.last === undefined && !S.big) S.last = J(v);
      Promise.resolve().then(() => { if (S.cbs.indexOf(c) >= 0) try { cb(new Snap(p, v, q)); } catch (e) { setTimeout(() => { throw e; }); } });
    }
    return c;
  }
  function unlisten(p, q, cb) {
    const S = subs.get(keyOf(p, q)); if (!S) return;
    S.cbs = cb ? S.cbs.filter(c => c.cb !== cb) : [];
    if (!S.cbs.length) dropSub(S);
  }
  function readOnce(p, q) {
    if (p[0] === ".info") return Promise.resolve(new Snap(p, p[1] === "connected" ? ready : p[1] === "serverTimeOffset" ? offset : null));
    for (const S of subs.values()) if (S.loaded && !S.q && !S.info && under(p, S.p)) { const v = getAt(visible(S), p.slice(S.p.length)); return Promise.resolve(new Snap(p, q ? runQuery(v, q) : v, q)); }
    return request({ t: "get", p: p.join("/"), q: q || undefined }).then(m => new Snap(p, m.v, q));
  }
  function write(t, p, v) {
    if (p[0] === ".info") return Promise.reject(new Error("PERMISSION_DENIED"));
    const ops = t === "upd" ? Object.keys(v || {}).map(k => [p.concat(segs(k)), norm(v[k])]) : [[p, t === "rm" ? null : norm(v)]];
    if (t === "upd" && !ops.length) return Promise.resolve();
    const msg = { t, p: p.join("/") };
    if (t === "upd") msg.v = Object.fromEntries(ops.map(([s, x]) => [s.slice(p.length).join("/"), x]));
    else if (t === "set") msg.v = ops[0][1];
    const before = snapOf(ops);
    const pr = request(msg);
    pending.push({ r: msg.r, ops, msg });
    changed(ops, before, false);
    return pr.then(() => undefined);
  }

  // ---------- Snapshot / Ref / Query ----------
  function Snap(p, v, q) { this._p = p; this._v = v === undefined ? null : v; this._q = q; this.key = p.length ? p[p.length - 1] : null; this.ref = new Ref(p); }
  Snap.prototype.val = function () { return exportArr(clone(this._v)); };
  Snap.prototype.exportVal = Snap.prototype.val;
  Snap.prototype.toJSON = function () { return this.val(); };
  Snap.prototype.exists = function () { return this._v !== null; };
  Snap.prototype.child = function (c) { const s = segs(c); return new Snap(this._p.concat(s), getAt(this._v, s)); };
  Snap.prototype.hasChild = function (c) { return getAt(this._v, segs(c)) !== null; };
  Snap.prototype.hasChildren = function () { return isObj(this._v) && Object.keys(this._v).length > 0; };
  Snap.prototype.numChildren = function () { return isObj(this._v) ? Object.keys(this._v).length : 0; };
  Snap.prototype.forEach = function (fn) {
    for (const k of orderKeys(this._v, this._q)) if (fn(new Snap(this._p.concat([k]), this._v[k])) === true) return true;
    return false;
  };

  function Query(p, q) { this._p = p; this._q = q; }
  Object.defineProperty(Query.prototype, "ref", { get() { return new Ref(this._p); } });
  Query.prototype.on = function (ev, cb, err) { if (ev === "value") listen(this._p, this._q, cb, typeof err === "function" ? err : null); return cb; };
  Query.prototype.off = function (ev, cb) { unlisten(this._p, this._q, cb); };
  Query.prototype.once = function (ev, cb, err) { const pr = readOnce(this._p, this._q); if (typeof cb === "function") pr.then(cb, typeof err === "function" ? err : () => {}); return pr; };
  Query.prototype.get = function () { return readOnce(this._p, this._q); };
  Query.prototype.orderByChild = function (c) { return new Query(this._p, Object.assign({}, this._q, { oc: c })); };
  Query.prototype.orderByKey = function () { return new Query(this._p, Object.assign({}, this._q)); };
  Query.prototype.equalTo = function (v) { return new Query(this._p, Object.assign({}, this._q, { eq: v, has_eq: true })); };
  Query.prototype.limitToLast = function (n) { return new Query(this._p, Object.assign({}, this._q, { l: n })); };
  Query.prototype.limitToFirst = function (n) { return new Query(this._p, Object.assign({}, this._q, { f: n })); };
  Query.prototype.toString = function () { return BASE + "/rt/" + this._p.join("/"); };
  Query.prototype.isEqual = function (o) { return !!o && !!o._p && o._p.join("/") === this._p.join("/") && J(o._q) === J(this._q); };

  function Ref(p) { this._p = p; this._q = null; this.key = p.length ? p[p.length - 1] : null; }
  Ref.prototype = Object.create(Query.prototype);
  Object.defineProperty(Ref.prototype, "ref", { get() { return this; } });
  Object.defineProperty(Ref.prototype, "parent", { get() { return this._p.length ? new Ref(this._p.slice(0, -1)) : null; } });
  Object.defineProperty(Ref.prototype, "root", { get() { return new Ref([]); } });
  Ref.prototype.child = function (c) { return new Ref(this._p.concat(segs(c))); };
  Ref.prototype.set = function (v, cb) { const pr = write("set", this._p, v); if (cb) pr.then(() => cb(null), cb); return pr; };
  Ref.prototype.update = function (v, cb) { const pr = write("upd", this._p, v); if (cb) pr.then(() => cb(null), cb); return pr; };
  Ref.prototype.remove = function (cb) { const pr = write("rm", this._p); if (cb) pr.then(() => cb(null), cb); return pr; };
  Ref.prototype.push = function (v, cb) {
    const r = this.child(pushId());
    const pr = v === undefined ? Promise.resolve() : r.set(v, cb);
    r.then = pr.then.bind(pr); r.catch = pr.catch.bind(pr);
    return r;
  };
  Ref.prototype.transaction = function (fn, done) {
    const p = this._p;
    const run = async () => {
      let cur = (await request({ t: "get", p: p.join("/") })).v;
      for (let i = 0; i < 25; i++) {
        const nv = fn(exportArr(clone(cur)));
        if (nv === undefined) return { committed: false, snapshot: new Snap(p, cur) };
        const m = await request({ t: "tx", p: p.join("/"), exp: cur, v: norm(nv) });
        if (m.ok) return { committed: true, snapshot: new Snap(p, m.cur) };
        cur = m.cur;
      }
      throw new Error("maxretry");
    };
    const pr = run();
    if (done) pr.then(r => done(null, r.committed, r.snapshot), e => done(e, false, null));
    return pr;
  };
  Ref.prototype.onDisconnect = function () {
    const p = this._p.join("/");
    const reg = (op, v) => {
      if (op === "cancel") { for (const k of [...ods.keys()]) if (k === p || k.indexOf(p + "/") === 0) ods.delete(k); }
      else ods.set(p, { op, p, v });
      return request({ t: "od", op, p, v }).then(() => undefined);
    };
    return { set: v => reg("set", norm(v)), update: v => reg("upd", v), remove: () => reg("rm"), cancel: () => reg("cancel") };
  };
  Ref.prototype.setWithPriority = function (v) { return this.set(v); };

  // ---------- ustoz kirishi: parol (Google o'rniga). firebase.auth() bilan bir xil ko'rinish ----------
  const TK = "rt_tok", EM = "dtogaymurod@gmail.com";
  // 29.12: Google bilan kirish (parolga qo'shimcha). Haqiqiy Firebase Auth faqat bir lahza Google ID tokenini olish uchun ishlatiladi:
  // server uni tekshirib, parol bilan bir xil 1 yillik token beradi; Firebase'dagi kirish darhol o'chiriladi (Safari muammosi qaytmaydi).
  const REAL = typeof firebase.auth === "function" ? firebase.auth : null;
  let gA = null;
  const gAuth = () => {
    if (!gA && REAL && firebase.apps && firebase.apps.length) { try { gA = REAL(); gA.setPersistence("none").catch(() => {}); } catch (e) { gA = null; } }
    return gA;
  };
  if (REAL) { const pre = () => { try { gAuth(); } catch (e) {} }; if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pre); else setTimeout(pre, 0); }
  function googleIn() {
    const a = gAuth();
    if (!a) { const e = new Error("Google sign-in is not available on this page. Use the password."); e.code = "auth/no-google"; return Promise.reject(e); }
    const p = new REAL.GoogleAuthProvider(); p.setCustomParameters({ login_hint: EM });
    return a.signInWithPopup(p).then(c => c.user.getIdToken())
      .then(idt => fetch(BASE + "/rt/.login", { method: "POST", headers: { "content-type": "text/plain;charset=utf-8" }, body: JSON.stringify({ google: idt }) }))
      .then(r => r.json())
      .then(j => {
        a.signOut().catch(() => {});
        if (!j.ok) { const e = new Error(j.error || "Error"); e.code = "auth/rt"; throw e; }
        try { localStorage.setItem(TK, j.tok); } catch (e) {}
        const u = mkUser(j.tok); setUser(u, j.tok); return { user: u };
      }, e => { try { a.signOut().catch(() => {}); } catch (x) {} throw e; });
  }
  const authCbs = [], idCbs = [];
  let user = null;
  function mkUser(t) { return { uid: "teacher", email: EM, emailVerified: true, displayName: "Dilshod", providerData: [], getIdToken: () => Promise.resolve(t), getIdTokenResult: () => Promise.resolve({ token: t, claims: { email: EM } }), reload: () => Promise.resolve(), toJSON: () => ({ uid: "teacher", email: EM }) }; }
  try { const t = localStorage.getItem(TK); if (t) { user = mkUser(t); tok = t; } } catch (e) {}
  function setUser(u, t) {
    user = u; tok = u ? t : null; authKnown = true;
    if (open) { ready = false; hello(); }
    authCbs.concat(idCbs).forEach(cb => { try { cb(u); } catch (e) { setTimeout(() => { throw e; }); } });
  }
  function askPass() {
    return new Promise((res, rej) => {
      const bg = document.createElement("div");
      bg.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;z-index:99999;font-family:system-ui,-apple-system,sans-serif";
      bg.innerHTML = '<form style="background:#fff;color:#0f172a;border-radius:14px;padding:22px;width:min(340px,90vw);box-shadow:0 10px 40px rgba(0,0,0,.25)"><div style="font-weight:700;font-size:17px;margin-bottom:12px">🔑 Teacher password</div><input type="password" name="password" autocomplete="current-password" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #cbd5e1;border-radius:9px;font-size:16px"><div class="m" style="color:#b91c1c;font-size:13px;min-height:18px;margin:8px 0"></div><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">' + (REAL ? '<button type="button" class="g" style="padding:9px 14px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;cursor:pointer;font-size:14px;margin-right:auto">G Google</button>' : '') + '<button type="button" class="c" style="padding:9px 14px;border:0;border-radius:9px;background:#e2e8f0;cursor:pointer;font-size:14px">Cancel</button><button type="submit" style="padding:9px 16px;border:0;border-radius:9px;background:#111827;color:#fff;font-weight:600;cursor:pointer;font-size:14px">Sign in</button></div></form>';
      document.body.appendChild(bg);
      const f = bg.querySelector("form"), inp = bg.querySelector("input"), msg = bg.querySelector(".m"), btn = bg.querySelector("button[type=submit]");
      setTimeout(() => inp.focus(), 50);
      bg.querySelector(".c").onclick = () => { bg.remove(); const e = new Error("Cancelled"); e.code = "auth/popup-closed-by-user"; rej(e); };
      const gb = bg.querySelector(".g");
      if (gb) gb.onclick = () => {
        msg.style.color = "#475569"; msg.textContent = "Signing in with Google…"; gb.disabled = true;
        googleIn().then(r => { bg.remove(); res(r); }, e => { gb.disabled = false; msg.style.color = "#b91c1c"; msg.textContent = /popup-closed|cancelled-popup/.test(e.code || "") ? "" : (e.message || "Error"); });
      };
      f.onsubmit = ev => {
        ev.preventDefault(); if (!inp.value) return;
        msg.style.color = "#475569"; msg.textContent = "Checking…"; btn.disabled = true;
        fetch(BASE + "/rt/.login", { method: "POST", headers: { "content-type": "text/plain;charset=utf-8" }, body: JSON.stringify({ pass: inp.value }) })
          .then(r => r.json()).then(j => {
            btn.disabled = false;
            if (!j.ok) { msg.style.color = "#b91c1c"; msg.textContent = j.error || "Error"; inp.select(); return; }
            try { localStorage.setItem(TK, j.tok); } catch (e) {}
            bg.remove(); const u = mkUser(j.tok); setUser(u, j.tok); res({ user: u });
          }).catch(() => { btn.disabled = false; msg.style.color = "#b91c1c"; msg.textContent = "No internet. Please try again."; });
      };
    });
  }
  const AUTH = {
    get currentUser() { return user; },
    onAuthStateChanged(cb) { authCbs.push(cb); setTimeout(() => cb(user), 0); return () => { const i = authCbs.indexOf(cb); if (i >= 0) authCbs.splice(i, 1); }; },
    onIdTokenChanged(cb) { idCbs.push(cb); setTimeout(() => cb(user), 0); return () => { const i = idCbs.indexOf(cb); if (i >= 0) idCbs.splice(i, 1); }; },
    signInWithPopup: () => askPass(), signInWithGoogle: () => googleIn(), hasGoogle: () => !!REAL, signInWithRedirect: () => askPass(), getRedirectResult: () => Promise.resolve({ user: null, credential: null }),
    setPersistence: () => Promise.resolve(), useEmulator() {}, languageCode: null, useDeviceLanguage() {},
    signOut() {
      let t = null; try { t = localStorage.getItem(TK); localStorage.removeItem(TK); } catch (e) {}
      if (t) fetch(BASE + "/rt/.logout", { method: "POST", headers: { "content-type": "text/plain;charset=utf-8" }, body: JSON.stringify({ tok: t }) }).catch(() => {});
      setUser(null, null); return Promise.resolve();
    }
  };
  const af = function () { return AUTH; };
  af.GoogleAuthProvider = function () { this.setCustomParameters = () => this; this.addScope = () => this; };
  af.GoogleAuthProvider.PROVIDER_ID = "google.com";
  af.Auth = { Persistence: { LOCAL: "local", SESSION: "session", NONE: "none" } };
  firebase.auth = af;
  const relabel = () => { const b = document.getElementById("btnLogin"); if (b) b.textContent = "🔑 Sign in with password"; };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", relabel); else relabel();

  const DB = {
    ref: p => new Ref(segs(p)),
    refFromURL: u => new Ref(segs(String(u).replace(/^https?:\/\/[^/]+/, "").replace(/^\/rt\//, ""))),
    goOffline: () => { drop(); },
    goOnline: () => { if (!ws) connect(); },
    useEmulator: () => {},
    app: null
  };
  let started = false;
  const dbFn = function () { if (!started) { started = true; connect(); } return DB; };
  dbFn.ServerValue = { TIMESTAMP: TS, increment: n => ({ ".sv": { increment: n } }) };
  firebase.database = dbFn;
  window.RT_DB = { status: () => ({ ready, open, subs: subs.size, pending: pending.length, waiting: waiting.size }), cid: CID };
})();
