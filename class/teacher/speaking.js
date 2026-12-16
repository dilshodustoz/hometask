// Ustoz sahifasi: 🗣️ Speaking bo'limi (24.11) — sinfda juftlikda Part 1/2/3 aylanma mashqi.
// Ustoz sahifasi "miya": juftlaydi, savollar tartibini va kartalarni tanlaydi, raundlarni almashtiradi, natijani hisoblaydi.
// Faqat Firebase (sessions/<sid>, live/<sid>); LC Panel'ga so'rov yo'q.
(function () {
  const $ = id => document.getElementById(id), esc = SP.esc, db = CLS.db;
  const TP = () => window.CLS_TP || {};
  let group = null, sid = null, sess = null, live = {}, les = null, roster = null, offS = null, offL = null;
  // 7.12: avtomatik sozlamalar shu qurilmada eslab qolinadi (standart: ikkalasi yoqilgan)
  const lsB = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v === "1"; } catch (e) { return d; } };
  let auto = lsB("sp_auto", true), autoR = lsB("sp_autoR", true);
  let k2p = {}, p2k = {}, tickT = null, lastDraw = "", busy = false, hs = null, view = null;
  const cfgLS = "cls_sp_cfg";

  // ---------- yordamchilar ----------
  const nm = p => sess && sess.ppl && sess.ppl[p] ? sess.ppl[p].n : "?";
  const devOf = p => sess && sess.ppl && sess.ppl[p] ? sess.ppl[p].dev : "phone";
  const icon = p => ({ pc: "💻", phone: "📱", none: "🙋" })[devOf(p)] || "📱";
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const randKey = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnopqrstuvwxyz23456789"[b % 33]).join("");
  function cfgGet() { try { return Object.assign({}, SP.DEF, JSON.parse(localStorage.getItem(cfgLS) || "{}")); } catch (e) { return SP.DEF; } }

  // ---------- sahifa skeleti ----------
  function shell() {
    const box = $("spBox"); if (!box || box.dataset.ok) return; box.dataset.ok = 1;
    const c = cfgGet();
    box.innerHTML = `
    <div class="card" id="spOpen">
      <div class="card-header"><h3 class="card-title">Open a Speaking class</h3><span class="badge b-mut">Rotating pair practice</span></div>
      <div class="row">
        <label><span class="field-label">Lesson (prep material)</span><select class="field" id="spLes"></select></label>
        <button class="btn btn-primary" id="spOpenBtn" style="min-height:38px">Open class</button>

      </div>
      <div class="row" style="margin-top:12px">
        <label><span class="field-label">Part 1 rounds</span><input class="field" id="spP1r" type="number" min="0" max="12" value="${c.p1.r}" style="width:90px"></label>
        <label><span class="field-label">Part 1 seconds (per person)</span><input class="field" id="spP1s" type="number" min="30" max="300" step="10" value="${c.p1.s}" style="width:110px"></label>
        <label><span class="field-label">Part 2 rounds</span><input class="field" id="spP2c" type="number" min="0" max="8" value="${c.p2.r != null ? c.p2.r : 3}" style="width:90px"></label>
        <label><span class="field-label">Part 3 rounds</span><input class="field" id="spP3r" type="number" min="0" max="12" value="${c.p3.r}" style="width:90px"></label>
        <label><span class="field-label">Part 3 seconds (per person)</span><input class="field" id="spP3s" type="number" min="30" max="300" step="10" value="${c.p3.s}" style="width:110px"></label>
      </div>
      <div class="muted" id="spPlanHint" style="margin-top:8px"></div>
      <div class="msg" id="spMsg"></div>
      <hr class="divider"><div id="spPast"></div>
    </div>
    <div id="spLive" class="hide"></div>
    <div id="spView" class="hide"></div>`;
    SP.lessons().then(L => { $("spLes").innerHTML = L.map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join(""); try { const v = localStorage.getItem("cls_sp_les"); if (v) $("spLes").value = v; } catch (e) {} }).catch(() => { $("spMsg").textContent = "⚠️ The lesson list did not load."; });
    ["spP1r", "spP1s", "spP2c", "spP3r", "spP3s"].forEach(id => $(id).oninput = planHint);
    planHint();
    $("spOpenBtn").onclick = openLesson;

  }
  function readCfg() {
    const n = (id, a, b, d) => { const v = parseInt($(id).value, 10); return Math.max(a, Math.min(b, isNaN(v) ? d : v)); };
    const c = { p1: { r: n("spP1r", 0, 12, 6), s: n("spP1s", 30, 300, 120) }, p2: Object.assign({}, SP.DEF.p2, { r: n("spP2c", 0, 8, 3) }), p3: { r: n("spP3r", 0, 12, 5), s: n("spP3s", 30, 300, 150) } };
    if (!$("spP1r").value) c.p1.r = 0; if (!$("spP2c").value) c.p2.r = 0; if (!$("spP3r").value) c.p3.r = 0;
    return c;
  }
  function planHint() {
    const c = readCfg(), p = SP.plan(c), rounds = new Set(p.map(s => s.r)).size;
    $("spPlanHint").textContent = `Plan: Part 1 — ${c.p1.r} rounds, Part 2 — ${c.p2.r} rounds (1 min preparation + 2 min speaking, a new card each round), Part 3 — ${c.p3.r} rounds. ${rounds} rounds in total, speaking time ≈ ${SP.minutes(p) + Math.round(rounds * 20 / 60)} min (+ breaks).`;
  }

  // ---------- dars ochish ----------
  function openLesson() {
    const busyOther = TP().busy && TP().busy();
    if (busyOther) { $("spMsg").textContent = "⚠️ Another class is open in this group: " + busyOther + ". Close it first."; return; }
    const c = readCfg(), plan = SP.plan(c), lid = $("spLes").value;
    if (!plan.length) { $("spMsg").textContent = "⚠️ At least one round is needed."; return; }
    try { localStorage.setItem(cfgLS, JSON.stringify(c)); localStorage.setItem("cls_sp_les", lid); } catch (e) {}
    $("spMsg").textContent = "Opening…";
    SP.lesson(lid).then(L => db.ref("current/" + group).get().then(cs => {
      if (cs.val() && cs.val().sid) throw new Error("Another class is open in this group. Refresh the page.");
      const d = new Date(CLS.now()), id = `s_${lid}_${group}_${d.toISOString().slice(0, 10).replace(/-/g, "")}_${randKey(5)}`;
      const s = { skill: "speaking", test: lid, title: L.title, group: group, chat: CLS.GROUPS[group].chat, state: "run", created: CLS.TS, cfg: c, plan: plan, cur: { i: -1 } };
      return db.ref("sessions/" + id).set(s).then(() => db.ref("current/" + group).set({ sid: id, skill: "speaking", test: lid })).then(() => id);
    })).then(id => { $("spMsg").textContent = ""; attach(id); if (TP().rewatch) TP().rewatch(); })
      .catch(e => { $("spMsg").textContent = "⚠️ " + e.message; });
  }

  // ---------- kuzatish ----------
  function detach() {
    if (offS) offS(); if (offL) offL(); offS = offL = null;
    sid = null; sess = null; live = {}; k2p = {}; p2k = {}; hs = null;
    if ($("spLive")) { $("spLive").classList.add("hide"); $("spOpen").classList.remove("hide"); }
    loadPast();
  }
  function watch() {
    if (!group) return;
    db.ref("current/" + group).get().then(c => {
      const cur = c.val();
      if (cur && cur.sid && cur.skill === "speaking") { if (cur.sid !== sid) attach(cur.sid); }
      else if (sid) detach(); else loadPast();
    }).catch(() => {});
  }
  function attach(id) {
    if (offS) offS(); if (offL) offL();
    sid = id; view = null; lastDraw = "";
    const sr = db.ref("sessions/" + id), lr = db.ref("live/" + id);
    const f1 = sr.on("value", async s => {
      sess = s.val();
      if (!sess || sess.state === "closed") { detach(); return; }
      if (!les || les.id !== sess.test) les = await SP.lesson(sess.test);
      if (!roster) { roster = (await db.ref("roster").get()).val() || {}; syncPeople(); }
      $("spOpen").classList.add("hide"); $("spView").classList.add("hide"); $("spLive").classList.remove("hide");
      lastDraw = ""; draw();
    });
    const f2 = lr.on("value", s => { live = s.val() || {}; syncPeople(); lastDraw = ""; draw(); });
    offS = () => sr.off("value", f1); offL = () => lr.off("value", f2);
  }

  // kirgan o'quvchilarni sessiyaga (pid bilan) qo'shish, qurilma turi, "sherigim ketdi" xabarlari
  let syncing = false, syncAgain = false;
  async function syncPeople() {
    if (!sess || !roster) return;
    if (syncing) { syncAgain = true; return; }   // 15.12: band paytida kelgan o'zgarish yo'qolmasin
    syncing = true; syncAgain = false;
    try {
      const up = {};
      for (const k in live) {
        const v = live[k] || {};
        if (!k2p[k]) { k2p[k] = await SP.pid(k, sid); p2k[k2p[k]] = k; }
        const p = k2p[k], cur = (sess.ppl || {})[p];
        if (isOn(v) && (!cur || (v.dev && cur.dev !== v.dev && cur.dev !== "none")))
          up["ppl/" + p] = { n: (roster[k] || {}).name || v.name || "?", dev: v.dev || "phone" };
        if (isOn(v) && cur && cur.dev === "none" && v.dev) up["ppl/" + p + "/dev"] = v.dev;   // qurilmasiz deb belgilangan, keyin kirdi
        if (v.flag && v.flag.at && !((sess.flagDone || {})[k] >= v.flag.at)) { up["flagDone/" + k] = v.flag.at; goneLater.push(v.flag.p); }
      }
      if (Object.keys(up).length) await db.ref("sessions/" + sid).update(up);
      while (goneLater.length) await markGone(goneLater.shift(), true);
    } catch (e) { console.warn(e); } finally { syncing = false; if (syncAgain) { syncAgain = false; setTimeout(syncPeople, 50); } }
  }
  const goneLater = [];

  // ---------- juftlash ----------
  // 25.11: o'quvchi "ichkarida" = ulangan YOKI oxirgi 60 s ichida signal (seen) yuborgan. Qisqa uzilish/yangilash chiqarib yubormaydi.
  // 15.12: mock — ustoz o'quvchini aylanmadan chaqirib oladi (sessions/<sid>/mk/<pid> = {st:"on"|"done", at, end, p, ps, qi, q:{p1,p2,p3}})
  const mkOn = p => !!(sess && sess.mk && sess.mk[p] && sess.mk[p].st === "on");
  const isOn = v => !!v && (v.online === true || (typeof v.seen === "number" && CLS.now() - v.seen < 60000));
  function present() {
    const ppl = sess.ppl || {}, gone = sess.gone || {};
    return Object.keys(ppl).filter(p => !gone[p] && !mkOn(p) && (ppl[p].dev === "none" || isOn(live[p2k[p]])));
  }
  function pairUp(people) {
    const met = sess.met || {}, trio = sess.trio || {};
    const ord = x => ({ none: 0, pc: 1, phone: 2 })[devOf(x)] ?? 2;
    let rest = shuffle(people).sort((a, b) => ord(a) - ord(b));
    // 7.12: toq sonda uchlikka tushadigan o'quvchi oldindan tanlanadi - eng kam uchlikda bo'lgan (har doim bitta odam tushmasin)
    let odd = null;
    if (rest.length > 2 && rest.length % 2) {
      const mn = Math.min(...rest.map(x => trio[x] || 0));
      const cand = shuffle(rest.filter(x => (trio[x] || 0) === mn));
      odd = cand.find(x => devOf(x) !== "none") || cand[0];
      rest = rest.filter(x => x !== odd);
    }
    const cost = (a, b) => ((met[a] || {})[b] || 0) * 10 + (devOf(a) === "pc" && devOf(b) === "pc" ? 30 : 0) + (devOf(a) === "none" && devOf(b) === "none" ? 1000 : 0) + Math.random();
    const g = [];
    while (rest.length > 1) {
      const a = rest.shift(); let bi = 0, bc = 1e9;
      rest.forEach((b, i) => { const c = cost(a, b); if (c < bc) { bc = c; bi = i; } });
      g.push([a, rest.splice(bi, 1)[0]]);
    }
    if (odd) rest.push(odd);
    if (rest.length) {
      const x = rest[0];
      if (!g.length) g.push([x]);
      else { let bi = 0, bc = 1e9; g.forEach((gr, i) => { const c = gr.reduce((s, m) => s + cost(x, m), 0) + (trio[x] || 0) * 8 + Math.random(); if (c < bc) { bc = c; bi = i; } }); g[bi].push(x); }
    }
    return g;
  }
  // nomzodga hali berilmagan savollar oldinda (har juftlikda tartib boshqacha)
  function askedBy(p) {
    const s = new Set();
    for (const k in live) for (const i in (live[k].sp || {})) { const r = live[k].sp[i]; if (r && r.c === p) Object.keys(r.a || {}).forEach(q => s.add(q)); }
    return s;
  }
  function qList(b, cand) {
    const all = les[b].map(x => x.id), asked = askedBy(cand);
    return shuffle(all.filter(q => !asked.has(q))).concat(shuffle(all.filter(q => asked.has(q)))).slice(0, 16);
  }
  function fillRound(step, round, prev) {
    round.q = {}; round.card = round.card || {};
    round.g.forEach((g, gi) => {
      if (step.b !== "p2") round.q[gi] = { 0: qList(step.b, SP.roles(g, 0).c), 1: g.length > 1 ? qList(step.b, SP.roles(g, 1).c) : [] };
      else g.forEach(p => { if (!round.card[p]) round.card[p] = pickCard(p, step, prev); });
    });
    return round;
  }
  function pickCard(p, step, prev) {
    if (step.att > 1 && prev && prev.card && prev.card[p]) return prev.card[p];
    const had = new Set(Object.values(sess.rounds || {}).filter(Boolean).map(r => (r.card || {})[p]).filter(Boolean));
    const free = les.p2.map(c => c.id).filter(id => !had.has(id));
    return shuffle(free.length ? free : les.p2.map(c => c.id))[0];
  }
  function metUpd(g, up) {
    g.forEach(gr => {
      gr.forEach(a => gr.forEach(b => { if (a !== b) up[`met/${a}/${b}`] = (((sess.met || {})[a] || {})[b] || 0) + 1; }));
      if (gr.length > 2) gr.forEach(a => { up["trio/" + a] = ((sess.trio || {})[a] || 0) + 1; });
    });
  }

  // ---------- qadamlar ----------
  async function go(ni, opt) {
    if (busy || !sess) return; busy = true;
    try {
      const plan = sess.plan, cur = sess.cur || { i: -1 }, step = plan[ni];
      if (!step) return;
      const lock = await db.ref(`sessions/${sid}/adv`).transaction(v => (v == null || v < ni || (opt && opt.force)) ? ni : undefined);
      if (!lock.committed) return;
      const up = {}, prevStep = plan[cur.i], now = CLS.now();
      if (!prevStep || prevStep.r !== step.r || !(sess.rounds || {})[step.r] || (opt && opt.repair)) {
        const ppl = present();
        if (ppl.length < 2) { alert("Pairing needs at least 2 students (joined, or marked 🙋 no device)."); await db.ref(`sessions/${sid}/adv`).set(cur.i); return; }
        const g = pairUp(ppl);
        const prev = prevStep && prevStep.b === "p2" ? (sess.rounds || {})[prevStep.r] : null;
        up["rounds/" + step.r] = fillRound(step, { g: g, at: now }, prev);
        metUpd(g, up);
        up.cur = { i: ni, at: now + 20000 };
      } else up.cur = { i: ni, at: now + (step.h !== prevStep.h ? 5000 : 3000) };
      await db.ref("sessions/" + sid).update(up);
    } catch (e) { alert("Error: " + e.message); } finally { busy = false; }
  }
  function pause() {
    const c = sess.cur; if (!c || c.i < 0) return;
    const now = CLS.now();
    db.ref(`sessions/${sid}/cur`).set(c.pz ? { i: c.i, at: c.at + (now - c.pz) } : { i: c.i, at: c.at, pz: now });
  }
  function restartStep() { const c = sess.cur; if (!c || c.i < 0) return; db.ref(`sessions/${sid}/cur`).set({ i: c.i, at: CLS.now() + 3000 }); }
  function repair() {
    const c = sess.cur; if (!c || c.i < 0) return;
    if (!confirm("Re-pair this round? (Everyone who joined is split into new pairs.)")) return;
    const st = sess.plan[c.i]; let first = c.i; while (first > 0 && sess.plan[first - 1].r === st.r) first--;
    go(first, { force: true, repair: true });
  }
  function closeLesson() {
    if (!confirm("Close the Speaking class? Students will see \"Class finished\" on their screens. Results stay in this section (Past classes).")) return;
    const id = sid;
    db.ref("sessions/" + id).update({ state: "closed", closedAt: CLS.TS }).then(() => db.ref("current/" + group).remove()).then(() => { if (sid) detach(); if (TP().rewatch) TP().rewatch(); openView(id); });
  }

  // kech kelgan / qurilmasiz / chiqib ketgan
  async function addNow(p) {
    const c = sess.cur, st = c && sess.plan[c.i]; if (!st) return;
    const round = JSON.parse(JSON.stringify(sess.rounds[st.r])), up = {};
    round.g = round.g || []; round.card = round.card || {};
    if ((sess.gone || {})[p]) up["gone/" + p] = null;
    const metC = (a, b) => (((sess.met || {})[a] || {})[b] || 0) * 10 + (devOf(a) === "none" && devOf(b) === "none" ? 1000 : 0) + (devOf(a) === "pc" && devOf(b) === "pc" ? 30 : 0);
    const inG = new Set([].concat(...round.g.filter(Boolean)));
    const waiting = present().filter(x => x !== p && !inG.has(x));
    const touched = [];
    let gi = round.g.findIndex(g => g && g.length === 1);
    if (gi >= 0) { round.g[gi].push(p); touched.push(gi); }
    else if (waiting.length && waiting.some(x => metC(p, x) < 1000)) {
      // 25.11: kutayotgan boshqa o'quvchi bor - ikkalasi alohida juftlik bo'ladi
      const mate = waiting.slice().sort((a, b) => metC(p, a) - metC(p, b))[0];
      round.g.push([p, mate]); touched.push(round.g.length - 1);
    } else {
      const ti = round.g.findIndex(g => g && g.length > 2 && g.some(m => metC(p, m) < 1000));
      if (ti >= 0) {
        // uchlikdagi hozirgi kuzatuvchi yangi kelgan bilan juftlik bo'ladi
        const R = SP.roles(round.g[ti], st.h), o = R.o.find(m => metC(p, m) < 1000) || R.o[0];
        round.g[ti] = round.g[ti].filter(m => m !== o); round.g.push([p, o]); touched.push(ti, round.g.length - 1);
      } else {
        let bc = 1e9; gi = -1;
        round.g.forEach((g, i) => { if (!g) return; const c2 = g.length * 100 + g.reduce((s2, m) => s2 + metC(p, m), 0); if (c2 < bc) { bc = c2; gi = i; } });
        if (gi < 0) return;
        // oxirgi bo'lib emas: keyingi yarimda yangi kelgan javob beradi
        const g = round.g[gi], pos = Math.min(g.length, (st.h + 1) % (g.length + 1));
        g.splice(pos, 0, p); touched.push(gi);
      }
    }
    round.q = round.q || {};
    touched.forEach(i => {
      const g = round.g[i];
      if (st.b === "p2") g.forEach(m => { if (!round.card[m]) round.card[m] = pickCard(m, st, null); });
      else round.q[i] = { 0: qList(st.b, SP.roles(g, 0).c), 1: g.length > 1 ? qList(st.b, SP.roles(g, 1).c) : [] };
    });
    up["rounds/" + st.r] = round; metUpd(touched.map(i => round.g[i]), up);
    await db.ref("sessions/" + sid).update(up);
  }
  // 15.12: o'quvchini hozirgi raund juftligidan olib tashlash (chiqib ketdi yoki mockka chaqirildi). Sherigi qayta joylanadi.
  function dropFromRound(p, up) {
    const c = sess.cur, st = c && sess.plan[c.i];
    if (!st || !sess.rounds || !sess.rounds[st.r]) return;
    const round = JSON.parse(JSON.stringify(sess.rounds[st.r])), gi = SP.findGroup(round, p);
    if (gi < 0) return;
    // 15.12: tarkibi o'zgarmagan juftliklarning savollari o'zgarmaydi (faqat yangi tuzilganlarga yangi ro'yxat)
    const oldQ = {}; (round.g || []).forEach((g, i) => { if (g && round.q && round.q[i]) oldQ[g.join(",")] = round.q[i]; });
    round.g[gi] = round.g[gi].filter(x => x !== p);
    const left = round.g[gi];
    const nn = (a, b) => devOf(a) === "none" && devOf(b) === "none";
    const ti = left.length === 1 ? round.g.findIndex((g, i) => i !== gi && g && g.length > 2 && g.some(m => !nn(m, left[0]))) : -1;
    if (ti >= 0) {   // 25.11: yolg'iz qoldi va uchlik bor - uchlikdagi kuzatuvchi unga sherik bo'ladi
      const R = SP.roles(round.g[ti], st.h), o = R.o.find(m => !nn(m, left[0])) || R.o[0];
      round.g[ti] = round.g[ti].filter(m => m !== o); round.g[gi].push(o);
    } else if (left.length === 1) {   // yolg'iz qoldi: boshqa juftlikka uchinchi bo'lib qo'shiladi
      const x = left[0]; let bi = -1, bc = 1e9;
      round.g.forEach((g, i) => { if (i === gi || !g || g.length !== 2) return; const cc = g.reduce((s, m) => s + (devOf(m) === "none" && devOf(x) === "none" ? 1000 : 0) + (((sess.met || {})[x] || {})[m] || 0) * 10, 0) + Math.random(); if (cc < bc) { bc = cc; bi = i; } });
      if (bi >= 0) { round.g[bi].push(x); round.g.splice(gi, 1); if (st.b === "p2") { round.card = round.card || {}; round.card[x] = round.card[x] || pickCard(x, st, null); } }
    }
    // 25.11: ikkita uchlik bo'lib qolsa, ikkala kuzatuvchi o'zaro juftlik bo'ladi
    for (;;) {
      const tr = round.g.map((g, i) => g && g.length > 2 ? i : -1).filter(i => i >= 0);
      if (tr.length < 2) break;
      const o1 = SP.roles(round.g[tr[0]], st.h).o[0], o2 = SP.roles(round.g[tr[1]], st.h).o.find(m => !nn(m, o1));
      if (!o2) break;
      round.g[tr[0]] = round.g[tr[0]].filter(m => m !== o1); round.g[tr[1]] = round.g[tr[1]].filter(m => m !== o2); round.g.push([o1, o2]);
    }
    round.g = round.g.filter(g => g && g.length);   // 15.12: bo'sh guruh qolmasin
    if (st.b === "p2") { round.card = round.card || {}; round.g.forEach(g => g.forEach(m => { round.card[m] = round.card[m] || pickCard(m, st, null); })); }
    if (st.b !== "p2") { round.q = {}; round.g.forEach((g, i) => { round.q[i] = oldQ[g.join(",")] || { 0: qList(st.b, SP.roles(g, 0).c), 1: g.length > 1 ? qList(st.b, SP.roles(g, 1).c) : [] }; }); }
    up["rounds/" + st.r] = round;
  }
  async function markGone(p, fromFlag) {
    if (!p || !sess || (sess.gone || {})[p]) return;
    const up = { ["gone/" + p]: 1 };
    dropFromRound(p, up);
    await db.ref("sessions/" + sid).update(up);
    if (fromFlag) toast(`🚪 ${nm(p)} was marked as left (their partner reported it). If they come back, press "Add".`);
  }
  function toggleNone(k) {
    // 16.12: darsga kirgan, keyin telefoni o'chgan (uzilgan) o'quvchi ham "Qurilmasiz" qilinadi (oldin hech narsa bo'lmasdi).
    // ✕ bosilsa: darsga kirgan bo'lsa oldingi qurilmasi qaytadi, kirmagan bo'lsa belgi olib tashlanadi.
    const p = k2p[k], cur = p && (sess.ppl || {})[p], lv = live[k];
    const set = () => {
      const ref = db.ref(`sessions/${sid}/ppl/${k2p[k]}`);
      if (!cur) return ref.set({ n: roster[k].name, dev: "none" });
      if (cur.dev !== "none") return ref.update({ dev: "none" });
      return lv && lv.joined ? ref.update({ dev: lv.dev || "phone" }) : ref.set(null);
    };
    if (p) set(); else SP.pid(k, sid).then(x => { k2p[k] = x; p2k[x] = k; set(); });
  }
  function toast(t) { const el = $("tpToast"); if (!el) return; el.textContent = t; el.classList.add("on"); setTimeout(() => { el.classList.remove("on"); el.textContent = "✓ Done"; }, 4000); }

  // 25.11: dars oxirida ekranga umumiy tahlil (ismlar faqat ijobiy "faollar" ro'yxatida)
  function toggleSum() {
    if (sess.sumOn) { db.ref("sessions/" + sid).update({ sumOn: null }); return; }
    const keep = spPart; spPart = "all"; const st = stats(sess, live, les); spPart = keep;
    const act = st.rows.filter(r => r.ans || r.tl.length);
    const ans = act.reduce((a, r) => a + r.ans, 0), ext = act.reduce((a, r) => a + (r.er || 0) * r.ans, 0);
    const ts = act.filter(r => r.t != null).map(r => r.t), p2t = ts.length ? Math.round(ts.reduce((a, x) => a + x, 0) / ts.length) : null;
    const er = ans ? ext / ans : null, used = st.nT - st.unused.length;
    const top = act.slice().sort((a, b) => ((b.er || 0) * b.ans + b.ans * .3 + b.tu * 2) - ((a.er || 0) * a.ans + a.ans * .3 + a.tu * 2)).slice(0, 3).map(r => SP.short(r.n));
    const pz = act.reduce((a, r) => a + r.pz, 0), uz = act.reduce((a, r) => a + r.uz, 0), turns = Math.max(1, act.reduce((a, r) => a + r.turns, 0));
    const tips = [];
    if (er != null && er < .6) tips.push("Extend your answer: answer → reason → example (2–4 sentences).");
    if (p2t != null && p2t < 105) tips.push("In Part 2 speak for the full 2 minutes: 2–3 sentences for each point on the card.");
    if (used < st.nT * .5) tips.push("Use the phrases from your prep: 1 per answer, where it fits.");
    if (uz / turns > .5) tips.push("Instead of an Uzbek word, explain it in simple English.");
    if (pz / turns > 1) tips.push("Instead of a long pause: \"Well, let me think…\", \"That's an interesting question…\"");
    if (!tips.length) tips.push("Great! Next class we'll continue with new phrases and longer answers.");
    const sum = { at: CLS.TS, n: act.length, ans: ans, er: er, p2t: p2t, used: used, nT: st.nT, top: top, tips: tips.slice(0, 3), unused: st.unused.map(t => ({ e: t.e, u: t.u || "", ex: t.ex || "", w: t.w || "" })) };
    db.ref("sessions/" + sid).update({ sum: sum, sumOn: true });
  }
  // ---------- natijalar ----------
  // 25.11: natijalarni Part bo'yicha ko'rish (spPart: all | p1 | p2 | p3)
  let spPart = "all", lastViewArgs = null, statsCtx = null;
  function stats(S, LV, L) {
    const plan = S.plan || [], tgt = {}, R = {}, P = {}, inP = b => spPart === "all" || spPart === b;
    ["p1", "p2", "p3"].forEach(b => { if (inP(b)) L[b].forEach(x => x.ch.forEach((c, j) => { if (c.t) tgt[x.id + ":" + j] = c.e; })); });
    const recs = [];
    for (const k in LV) for (const i in (LV[k].sp || {})) { const r = LV[k].sp[i]; if (r && r.c && plan[i] && inP(plan[i].b)) recs.push({ i: +i, r: r, st: plan[i] }); }
    // baholovchi xolisligi: hammaga doim "kengaytirdi" (yoki doim "qisqa") bosgan bo'lsa, vazni yarim
    recs.forEach(({ r }) => { const by = r.by || "?"; const a = Object.values(r.a || {}); R[by] = R[by] || { n: 0, y: 0 }; R[by].n += a.length; R[by].y += a.filter(x => x).length; });
    const w = by => { const x = R[by]; return x && x.n >= 8 && (x.y / x.n >= .95 || x.y / x.n <= .05) ? .5 : 1; };
    const used = new Set();
    recs.forEach(({ r, st }) => {
      const p = P[r.c] = P[r.c] || { ans: 0, ext: 0, wsum: 0, turns: {}, t: [], cov: [], u: new Set(), tu: new Set(), pz: 0, uz: 0 };
      const wt = w(r.by), a = Object.values(r.a || {});
      p.ans += a.length * wt; p.ext += a.filter(x => x).length * wt;
      p.turns[r.i] = Math.max(p.turns[r.i] || 0, a.length);
      if (st.b === "p2") { if (r.t != null) p.t.push({ att: st.att, t: r.t }); const card = L.p2.find(c => c.id === ((S.rounds || {})[st.r] || {}).card?.[r.c]); if (card) p.cov.push(Object.keys(r.cv || {}).length / card.cue.length); }
      Object.keys(r.u || {}).forEach(id => { p.u.add(id); if (tgt[id]) { p.tu.add(tgt[id]); used.add(tgt[id]); } });
      p.pz += r.pz || 0; p.uz += r.uz || 0;
    });
    const tr = S.tr || {}, nT = new Set(Object.values(tgt)).size;
    const rows = Object.keys(S.ppl || {}).map(pid => {
      const p = P[pid] || { ans: 0, ext: 0, turns: {}, t: [], cov: [], u: new Set(), tu: new Set(), pz: 0, uz: 0 };
      const er = p.ans ? p.ext / p.ans : null, nt = Object.keys(p.turns).length, t = p.t.length ? p.t.reduce((s, x) => s + x.t, 0) / p.t.length : null;
      const tv = Object.values(spPart === "all" ? (tr[pid] || {}) : {}), tavg = tv.length ? tv.reduce((s, x) => s + x, 0) / tv.length : null;
      let score = null;
      if (p.ans || p.t.length) score = (er == null ? 20 : (1 - er) * 40) + (t == null ? 15 : Math.max(0, 110 - t) / 110 * 30) + (1 - Math.min(1, p.tu.size / Math.max(3, nT / 3))) * 20 + Math.min(10, (p.pz + p.uz) / Math.max(1, nt) * 5) + (tavg == null ? 0 : (2 - tavg) * 15);
      return { pid, n: S.ppl[pid].n, dev: S.ppl[pid].dev, gone: !!(S.gone || {})[pid], er, ans: Math.round(p.ans), ansRaw: p.ans, tavgV: tavg, turns: nt, t, tl: p.t, cov: p.cov.length ? p.cov.reduce((s, x) => s + x, 0) / p.cov.length : null, tu: p.tu.size, nT, pz: p.pz, uz: p.uz, tavg, score };
    }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    // 25.11: faollik foizi (0-100) ASSESSMENT uchun: javoblar soni 30 + kengaytirish 30 + Part 2 vaqti 20 + target iboralar 20; ustoz bahosi bo'lsa 30% ulush
    const maxAns = Math.max(1, ...rows.map(r => r.ansRaw || 0)), hasP2 = rows.some(r => r.t != null);
    rows.forEach(r => {
      const parts = [[30, Math.min(1, (r.ansRaw || 0) / (maxAns * .8))], [30, r.er == null ? 0 : r.er], [20, Math.min(1, r.tu / Math.max(3, nT / 3))]];
      if (hasP2) parts.push([20, r.t == null ? 0 : Math.min(1, r.t / 120)]);
      const W = parts.reduce((a, x) => a + x[0], 0); let f = parts.reduce((a, x) => a + x[0] * x[1], 0) / W * 100;
      if (r.tavgV != null) f = f * .7 + (r.tavgV - 1) / 2 * 100 * .3;
      r.fa = Math.round(Math.max(0, Math.min(100, f)));
    });
    // 25.11: ishlatilmagan iboralar - Pre-Class jadvalidan tarjima, qayerdaligi va Band 8 javobidan misol bilan
    const nz = x => String(x || "").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
    const tvBy = {}; (L.tv || []).forEach(t => { tvBy[nz(t.e)] = t; });
    const chU = {}; ["p1", "p2", "p3"].forEach(b => L[b].forEach(x => x.ch.forEach(c => { if (c.t) chU[nz(c.e)] = chU[nz(c.e)] || { e: c.e, u: c.u, w: b.toUpperCase() + " " + (x.topic || x.short || "") }; })));
    const unused = [...new Set(Object.values(tgt))].filter(e => !used.has(e)).map(e => tvBy[nz(e)] || chU[nz(e)] || { e: e });
    return { rows, unused, nT, biased: Object.keys(R).filter(by => w(by) < 1).map(by => (S.ppl || {})[by] ? S.ppl[by].n : "?") };
  }
  function unusedHtml(list) {
    const hl = (ex, e) => { const t = esc(ex); const w = esc(e).split(" ")[0].slice(0, 5); const re = new RegExp("(" + esc(e).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "i"); return re.test(t) ? t.replace(re, "<mark>$1</mark>") : t.replace(new RegExp("\\b(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\\w'-]*(?:\\s[\\w'-]+){0," + Math.max(0, e.split(" ").length - 1) + "})", "i"), "<mark>$1</mark>"); };
    const part = t => (/^P([123])/.exec(t.w || "") || [])[1] || "?";
    const groups = { 1: [], 2: [], 3: [], "?": [] }; list.forEach(t => groups[part(t)].push(t));
    const name = { 1: "Part 1", 2: "Part 2", 3: "Part 3", "?": "Boshqa" };
    let h = `<div class="sp-unused"><div class="sp-unused-h"><b>💎 Phrases nobody used (${list.length})</b><span class="muted">To finish the class with these phrases or review them next class</span><button class="btn btn-secondary btn-sm" id="spUnusedCopy">📋 Copy</button></div>`;
    ["1", "2", "3", "?"].forEach(k => {
      if (!groups[k].length) return;
      h += `<div class="sp-unused-part">${name[k]}</div><div class="sp-unused-grid">` + groups[k].map(t => `<div class="sp-vc"><div class="sp-vc-e">${esc(t.e)}</div>${t.u ? `<div class="sp-vc-u">${esc(t.u)}</div>` : ""}${t.ex ? `<div class="sp-vc-ex">“${hl(t.ex, t.e)}”</div>` : ""}${t.w ? `<div class="sp-vc-w">📍 ${esc(t.w)}</div>` : ""}</div>`).join("") + `</div>`;
    });
    h += `</div>`;
    unusedTxt = list.map((t, i) => `${i + 1}. ${t.e}${t.u ? " — " + t.u : ""}${t.ex ? "\n   Example: " + t.ex : ""}`).join("\n");
    return h;
  }
  let unusedTxt = "";
  (function () { const st = document.createElement("style"); st.textContent = `
    .sp-asm{margin-top:14px}
    .sp-asm-box{position:fixed;inset:0;z-index:60;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}
    .sp-asm-box.hide{display:none}
    .sp-asm-in{background:var(--card,#fff);border-radius:18px;padding:16px 18px;width:min(760px,100%);max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)}
    .sp-parts{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}
    .sp-unused{margin-top:16px;border:1px solid var(--border);border-radius:16px;padding:14px 16px;background:var(--card,#fff)}
    .sp-unused-h{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:6px}
    .sp-unused-h .muted{font-size:.8rem;flex:1;min-width:200px}
    .sp-unused-part{font-size:.72rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:12px 0 6px}
    .sp-unused-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
    .sp-vc{border:1px solid var(--border);border-left:4px solid var(--primary,#EA580C);border-radius:12px;padding:10px 12px;background:var(--bg,#fafafa)}
    .sp-vc-e{font-weight:800;font-size:1.02rem}
    .sp-vc-u{color:var(--muted);font-size:.86rem;margin-top:1px}
    .sp-vc-ex{font-style:italic;font-size:.86rem;margin-top:6px;line-height:1.4}
    .sp-vc-ex mark{background:rgba(234,88,12,.16);color:inherit;font-weight:700;font-style:normal;border-radius:4px;padding:0 2px}
    .sp-vc-w{font-size:.72rem;color:var(--muted);margin-top:6px}`; document.head.appendChild(st); })();
  document.addEventListener("click", e => {
    const b = e.target && e.target.closest && e.target.closest("[data-sppart]"); if (!b) return;
    spPart = b.dataset.sppart;
    if (lastViewArgs && b.closest("#spView")) { const v = $("spViewStats"); if (v) v.innerHTML = statsHtml(stats(...lastViewArgs), null); }
    else if (sid && sess) draw();
  });
  // 25.11: ASSESSMENT ga faollik foizini yozish (LC Panel course_scores, src "client")
  document.addEventListener("click", async e => {
    const btn = e.target && e.target.closest && e.target.closest("#spAsm, #spAsmGo"); if (!btn || !statsCtx) return;
    // natija oynasi qayta chiziladigan panel ichida emas, alohida oynada (jonli darsda yo'qolib qolmasin)
    let box = $("spAsmBox");
    if (!box) { box = document.createElement("div"); box.id = "spAsmBox"; box.className = "sp-asm-box"; document.body.appendChild(box); }
    if (btn.id === "spAsm") box.innerHTML = `<div class="sp-asm-in"><div class="card-header"><h3 class="card-title">📤 Write to ASSESSMENT</h3><button class="btn btn-secondary btn-sm" id="spAsmX">✕</button></div><div id="spAsmOut"></div></div>`;
    box.classList.remove("hide"); $("spAsmX").onclick = () => box.classList.add("hide");
    const out = $("spAsmOut"), C = statsCtx, keep = spPart; spPart = "all";
    const L = await SP.lesson(C.S.test), st = stats(C.S, C.LV, L); spPart = keep;
    const k4 = {}; for (const k of Object.keys(C.LV || {})) k4[await SP.pid(k, C.sid)] = k;
    const have = new Set(Object.values(k4));
    for (const k of Object.keys(roster || {})) { if (have.has(k) || roster[k].group !== C.S.group) continue; const p = await SP.pid(k, C.sid); if (C.S.ppl && C.S.ppl[p] && !k4[p]) k4[p] = k; }
    const scores = {}, list = []; st.rows.forEach(r => { const k = k4[r.pid]; if (k) { scores[k] = r.fa; list.push(r); } });
    const d = new Date(C.S.created || Date.now()), date = String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
    const title = "Speaking " + String(C.S.test || "").toUpperCase() + " class activity out of 100";
    const body = { admin: "course_scores", src: "client", scores: scores, title: title, date: date };
    btn.disabled = true; out.innerHTML = `<div class="muted" style="margin-top:8px">${btn.id === "spAsm" ? "Checking…" : "Writing…"}</div>`;
    try {
      if (btn.id === "spAsm") {
        const p = await TP().api(Object.assign({ dry: true }, body)); btn.disabled = false;
        if (!p.ok) { out.innerHTML = `<div class="msg">⚠️ ${esc(p.error)}</div>`; return; }
        out.innerHTML = `<div style="margin:10px 0 6px">Column: <b>${esc(title)}</b> · ${esc(date)} · ${p.col ? `into existing column <b>${esc(p.col)}</b>` : "a <b>new column</b> is created"} · changes: <b>${p.changes}</b></div>
          <div class="muted" style="font-size:.8rem;margin-bottom:6px">Activity = number of answers 30% + extending 30% + Part 2 time 20% + target phrases 20%; if there is a teacher rating it takes a 30% share.</div>
          ${p.miss.length ? `<div class="msg" style="margin:0 0 8px">⚠️ Not found in Course: ${p.miss.map(esc).join(", ")}</div>` : ""}
          <div class="tbl-wrap"><table><thead><tr><th>Group</th><th>Student</th><th>Now</th><th>Activity</th></tr></thead><tbody>${p.rows.map(x => `<tr><td>${esc(x.group)}</td><td>${esc(x.name)}</td><td>${esc(x.old) || "—"}</td><td><b>${esc(x.value)}%</b></td></tr>`).join("")}</tbody></table></div>
          <button class="btn btn-orange" id="spAsmGo" style="margin-top:10px" ${p.changes ? "" : "disabled"}>Write to Course (${p.changes})</button>`;
      } else {
        const w = await TP().api(body);
        out.innerHTML = w.ok ? `<div class="notice" style="margin-top:8px">✅ ${w.written} scores written to column ${esc(w.col)}.${w.miss && w.miss.length ? " Not found: " + esc(w.miss.join(", ")) : ""}</div>` : `<div class="msg">⚠️ ${esc(w.error)}</div>`;
      }
    } catch (x) { btn.disabled = false; out.innerHTML = `<div class="msg">⚠️ ${esc(x.message)}</div>`; }
  });
  document.addEventListener("click", e => { if (e.target && e.target.id === "spUnusedCopy") { const b = e.target; (navigator.clipboard ? navigator.clipboard.writeText("Unused phrases:\n" + unusedTxt) : Promise.reject()).then(() => { b.textContent = "✓ Copied"; setTimeout(() => { b.textContent = "📋 Copy"; }, 2000); }).catch(() => { b.textContent = "⚠️ Failed"; }); } });
  function statsHtml(st, live) {
    const pct = v => v == null ? "—" : Math.round(v * 100) + "%";
    const weak = st.rows.filter(r => r.score != null).slice(0, 5);
    let h = `<div class="card"><div class="card-header"><h3 class="card-title">📊 Results</h3><div class="sp-parts">${[["all", "All"], ["p1", "Part 1"], ["p2", "Part 2"], ["p3", "Part 3"]].map(([k, t]) => `<button class="btn btn-sm ${spPart === k ? "btn-primary" : "btn-secondary"}" data-sppart="${k}">${t}</button>`).join("")}</div><span class="muted" style="font-size:.8rem">Students don't give bands: only "extended / short", phrases used, Part 2 time. Not written to ASSESSMENT.</span></div>`;
    if (weak.length) h += `<div class="notice" style="margin-bottom:12px"><span>🎯 <b>Need listening to (call to mock):</b> ${weak.map(r => esc(r.n)).join(", ")}</span></div>`;
    h += `<div class="tbl-wrap"><table><thead><tr><th>Student</th><th title="Part 1 and Part 3 answers">Answers</th><th title="Share of extended answers">Extended</th><th>Part 2 time</th><th title="Coverage of the card points">Points</th><th>Target phrases</th><th title="Long silence / Uzbek word">⏸ / 🇺🇿</th><th>Teacher</th><th title="Activity % written to ASSESSMENT (only in the All view)">Activity</th></tr></thead><tbody>`;
    st.rows.forEach(r => {
      const on = live ? (r.dev === "none" || isOn(live[p2k[r.pid]])) : true;
      h += `<tr${r.gone ? ' style="opacity:.5"' : ""}><td>${weak.includes(r) ? "🎯 " : ""}${esc(r.n)} <span class="muted">${({ pc: "💻", phone: "📱", none: "🙋" })[r.dev] || ""}${on ? "" : " · left"}</span></td><td>${r.ans}</td><td>${pct(r.er)}</td>
        <td>${r.tl.length ? r.tl.map(x => `<span class="badge ${x.t < 90 ? "b-bad" : x.t < 110 ? "b-warn" : "b-ok"}" title="${x.att ? SP.ATT[x.att] : "Part 2"}">${SP.fmt(x.t)}</span>`).join(" ") : "—"}</td><td>${pct(r.cov)}</td><td>${r.tu} / ${r.nT}</td><td>${r.pz} / ${r.uz}</td><td>${r.tavg == null ? "—" : ["", "Weak", "OK", "Good"][Math.round(r.tavg)]}</td><td>${spPart === "all" && r.fa != null ? `<b>${r.fa}%</b>` : "—"}</td></tr>`;
    });
    h += `</tbody></table></div>`;
    if (st.unused.length) h += unusedHtml(st.unused);
    if (statsCtx && spPart === "all") h += `<div class="sp-asm"><button class="btn btn-secondary" id="spAsm">📤 Write to ASSESSMENT (activity %)</button></div>`;
    if (st.biased.length) h += `<div class="muted" style="margin-top:6px;font-size:.8rem">Raters with reduced weight (gave everyone the same): ${st.biased.map(esc).join(", ")}</div>`;
    return h + `</div>`;
  }

  // ---------- jonli panel ----------
  function draw() {
    if (!sess || !les || !$("spLive")) return;
    const cur = sess.cur || { i: -1 }, plan = sess.plan, step = plan[cur.i], now = CLS.now(), ck = SP.clock(cur, step, now);
    // avtomatik: rollar almashinuvi (va xohlasa yangi raund)
    if (step && ck.over && !cur.pz && ck.el > step.dur + 2) { const nx = plan[cur.i + 1]; if (nx && ((nx.r === step.r && auto) || (nx.r !== step.r && autoR))) go(cur.i + 1); }
    const key = JSON.stringify([sess.cur, sess.rounds && step && sess.rounds[step.r], sess.ppl, sess.gone, sess.tr, Object.keys(live).map(k => [k, isOn(live[k]), live[k].sp && Object.keys(live[k].sp).length, JSON.stringify(live[k].sp || {}).length]), hs, auto, autoR, ck && ck.over, ck && ck.wait > 0, spPart, sess.sumOn, sess.mk]);
    if (key === lastDraw) { tickTimer(step, ck); return; }
    lastDraw = key;
    const round = step && (sess.rounds || {})[step.r], ppl = sess.ppl || {}, gone = sess.gone || {};
    const inG = new Set(round ? [].concat(...round.g.filter(Boolean)) : []);
    const nx = plan[cur.i + 1], newRound = !step || !nx || nx.r !== step.r;
    // 7.12: hozirgi qism ko'zga tashlanadigan banner + qismlar bo'yicha progress chizig'i
    const PC = { p1: ["#2563eb", "#dbeafe"], p2: ["#ea580c", "#ffedd5"], p3: ["#7c3aed", "#ede9fe"] };
    const pc = step ? PC[step.b] || PC.p1 : ["#6b7280", "#f3f4f6"];
    const nR = step ? Math.max(...plan.filter(x => x.b === step.b).map(x => x.br || 1)) : 0;
    const segs = [];
    plan.forEach((x, i) => { const L = segs[segs.length - 1]; if (L && L.b === x.b) L.n++; else segs.push({ b: x.b, n: 1, s: i }); });
    const bar = `<div style="display:flex;gap:6px;margin-top:12px">${segs.map(sg => {
      const c = PC[sg.b] || PC.p1, done = cur.i >= sg.s + sg.n, now = cur.i >= sg.s && cur.i < sg.s + sg.n;
      const pct = done ? 100 : now ? Math.round((cur.i - sg.s + 1) / sg.n * 100) : 0;
      return `<div style="flex:${sg.n}"><div style="font-size:.72rem;font-weight:700;color:${now ? c[0] : "#9ca3af"};margin-bottom:3px">${SP.BN[sg.b]}${now ? " ◀ now" : done ? " ✓" : ""}</div><div style="height:8px;border-radius:6px;background:${c[1]};overflow:hidden"><div style="height:100%;width:${pct}%;background:${c[0]}"></div></div></div>`;
    }).join("")}</div>`;
    let h = `<div class="card"><div class="card-header"><div><h3 class="card-title">🗣️ ${esc(sess.title)} · ${esc(CLS.GROUPS[sess.group].name)}</h3><div class="muted" style="font-size:.8rem">${step ? `step ${cur.i + 1}/${plan.length}` : "Not started yet"}</div></div></div>
      <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;background:${pc[1]};border:2px solid ${pc[0]};border-radius:16px;padding:14px 20px;margin-bottom:12px">
        <div style="background:${pc[0]};color:#fff;border-radius:12px;padding:8px 18px;font:800 2rem/1 system-ui,sans-serif;letter-spacing:.02em">${step ? SP.BN[step.b].toUpperCase() : "—"}</div>
        <div style="flex:1;min-width:200px">
          <div style="font-size:1.35rem;font-weight:800;color:${pc[0]}">${step ? (step.b === "p2" && step.att ? SP.stepLabel(step).replace(/^Part 2 · /, "") : `round ${step.br} / ${nR}`) : "Press Start"}</div>
          <div style="font-size:1rem;font-weight:600;margin-top:2px">${step ? (step.h ? "🔄 2nd half: roles swapped" : "1st half") : ""}${cur.pz ? ' · <span style="color:#dc2626">⏸ PAUSED</span>' : ""}</div>
        </div>
        <div style="text-align:right"><div id="spPh" style="font-weight:700;color:${pc[0]};font-size:.95rem"></div><b id="spTm" style="font:800 3rem/1 'JetBrains Mono',monospace;color:${pc[0]}">—</b></div>
      </div>${step ? bar : ""}<div style="height:12px"></div>
      <div class="row" style="align-items:center">
        <button class="btn btn-primary" id="spNext">${!step ? "▶ Start (pairing)" : !nx ? "✓ Last step" : newRound ? "⏭ Next round (new pairs)" : "🔄 Swap roles"}</button>
        ${step ? `<button class="btn btn-secondary" id="spPause">${cur.pz ? "▶ Resume" : "⏸ Pause"}</button><button class="btn btn-secondary" id="spRe">↺ Restart step</button><button class="btn btn-secondary" id="spRep">🔀 Re-pair</button>` : ""}
        <button class="btn btn-secondary" id="spScr">🖥 Open screen</button>

        ${step ? `<button class="btn ${sess.sumOn ? "btn-primary" : "btn-secondary"}" id="spSum">${sess.sumOn ? "✕ Remove summary from screen" : "📊 Final summary (on screen)"}</button>` : ""}
        <label class="muted" style="font-size:.82rem;display:flex;gap:6px;align-items:center"><input type="checkbox" id="spAuto"${auto ? " checked" : ""}> Swap roles automatically</label>
        <label class="muted" style="font-size:.82rem;display:flex;gap:6px;align-items:center"><input type="checkbox" id="spAutoR"${autoR ? " checked" : ""}> Rounds automatically too</label>
        <span style="flex:1"></span><button class="btn btn-secondary btn-sm" id="spClose">Close class</button>
      </div>
      <div class="muted" style="margin-top:8px;font-size:.82rem">Students join via the permanent class link in their cabinet. Open the screen link on the projector.</div></div>`;
    // 15.12: mock oynasi (kim chaqirilgan bo'lsa) - eng tepada, ustoz ko'zi oldida
    const mkP = Object.keys(sess.mk || {}).find(mkOn);
    if (mkP && (sess.ppl || {})[mkP]) h += mockWin(mkP);
    // juftliklar
    if (round) {
      h += `<div class="card"><div class="card-header"><h3 class="card-title">👥 Pairs (${round.g.filter(Boolean).length})</h3><span class="muted" style="font-size:.8rem">Teacher rating: as you walk around and listen, tap the student who is answering.</span></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">`;
      round.g.forEach((g, gi) => {
        if (!g) return;
        const R = SP.roles(g, step.h), r = recFor(cur.i, R.c), q = r && step.b !== "p2" ? (((round.q || {})[gi] || {})[step.h] || [])[r.pos || 0] : null, qq = q ? (les[step.b].find(x => x.id === q) || {}).q : "";
        const card = step.b === "p2" ? les.p2.find(c => c.id === (round.card || {})[R.c]) : null;
        h += `<div style="border:1px solid var(--border);border-radius:12px;padding:10px 12px"><div class="muted" style="font-size:.75rem;font-weight:700">Pair ${gi + 1}</div>
          ${g.map(p => `<div style="display:flex;gap:6px;align-items:center;padding:2px 0"><b>${esc(nm(p))}</b> ${icon(p)}<span class="badge ${p === R.c ? "b-warn" : p === R.e ? "b-blue" : "b-mut"}" style="margin-left:auto">${p === R.c ? "🎤 answers" : p === R.e ? "asks" : "observes"}</span></div>`).join("")}
          <div class="muted" style="font-size:.78rem;margin-top:4px">${card ? "Card: " + esc(card.short) : qq ? "Now: " + esc(qq) : ""}${r ? ` · ${Object.keys(r.a || {}).length} answers, ${Object.keys(r.u || {}).length} phrases${r.t != null ? ", " + SP.fmt(r.t) : ""}` : ""}</div>
          <div class="row" style="margin-top:6px;gap:6px">${[1, 2, 3].map(v => `<button class="btn btn-secondary btn-sm" data-tr="${R.c}" data-v="${v}" style="${((sess.tr || {})[R.c] || {})["s" + cur.i] === v ? "background:var(--ink);color:#fff" : ""}">${["", "Weak", "OK", "Good"][v]}</button>`).join("")}</div></div>`;
      });
      h += `</div></div>`;
    }
    // ishtirokchilar
    const gk = Object.keys(roster || {}).filter(k => roster[k].group === sess.group).sort((a, b) => String(roster[a].name).localeCompare(roster[b].name));
    // 7.12: holat bo'yicha guruhlangan ro'yxat (juftlikda / kutmoqda / qurilmasiz / uzilgan / kirmagan) + "qayta kirdi" belgisi
    const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
    const sec = { mk: [], inG: [], wait: [], none: [], off: [], gone: [], no: [] };
    gk.forEach(k => {
      const p = k2p[k], pp = p && ppl[p], lv = live[k], g = p && gone[p];
      const on = pp && (pp.dev === "none" || isOn(lv));
      let s0;
      if (g) s0 = "gone";
      else if (p && mkOn(p)) s0 = "mk";
      else if (pp && pp.dev === "none") s0 = "none";
      else if (on) s0 = step && !inG.has(p) ? "wait" : "inG";
      else if (lv && lv.joined) s0 = "off";
      else s0 = "no";
      sec[s0].push(k);
    });
    const chip = (k, s0) => {
      const p = k2p[k], pp = p && ppl[p], lv = live[k] || {};
      const back = (s0 === "inG" || s0 === "wait") && lv.leftAt ? `<span class="badge b-blue" title="Dropped and rejoined">↻ rejoined${typeof lv.leftAt === "number" ? " · dropped at " + hm(lv.leftAt) : ""}</span>` : "";
      const offT = s0 === "off" ? `<span class="muted" style="font-size:.78rem">${typeof lv.seen === "number" ? "last signal " + hm(lv.seen) : "disconnected"}</span>` : "";
      return `<div style="border:1px solid var(--border);border-radius:10px;padding:6px 10px;display:flex;gap:6px;align-items:center;background:var(--card,#fff)"><span>${esc(roster[k].name)}</span>${pp ? `<span>${icon(p)}</span>` : ""}${back}${offT}
        ${s0 === "gone" ? `<button class="btn btn-secondary btn-sm" data-add="${p}">Bring back</button>` : ""}
        ${s0 === "wait" || (s0 === "none" && step && !inG.has(p)) ? `<button class="btn btn-secondary btn-sm" data-add="${p}">Add now</button>` : ""}
        ${s0 === "off" || s0 === "no" ? `<button class="btn btn-secondary btn-sm" data-none="${k}">🙋 No device</button>` : ""}
        ${s0 === "none" ? `<button class="btn btn-secondary btn-sm" data-none="${k}" title="Remove the no-device mark">✕</button>` : ""}
        ${s0 === "inG" || s0 === "wait" || s0 === "none" ? `<button class="btn btn-secondary btn-sm" data-mkcall="${p}" title="Call to mock (leaves the rotation)">🎤</button>` : ""}
        ${(s0 === "inG" || s0 === "none") && step && inG.has(p) ? `<button class="btn btn-secondary btn-sm" data-gone="${p}" title="Left the class">🚪</button>` : ""}</div>`;
    };
    const SECS = [
      ["mk", "🎤 In mock (with the teacher)", "#ea580c"], ["inG", "🟢 In a pair", "#16a34a"], ["wait", "🟡 Waiting (not in a pair)", "#d97706"], ["none", "🙋 No device", "#6b7280"],
      ["off", "🔴 Disconnected (joined, no signal now)", "#dc2626"], ["gone", "🚪 Left", "#dc2626"], ["no", "⚪ Not joined", "#9ca3af"]
    ];
    const nOn = sec.inG.length + sec.wait.length + sec.none.length + sec.mk.length;
    h += `<div class="card"><div class="card-header"><h3 class="card-title">🙋 Participants · ${nOn}/${gk.length} in class</h3><span class="muted" style="font-size:.8rem">↻ = dropped and rejoined. Mark a student without a device as "🙋 No device".</span></div>`;
    SECS.forEach(([id, t, c]) => {
      if (!sec[id].length) return;
      h += `<div style="margin:10px 0 4px;font-weight:700;font-size:.9rem;color:${c}">${t} · ${sec[id].length}</div><div style="display:flex;flex-wrap:wrap;gap:8px;${id === "no" || id === "gone" ? "opacity:.6" : ""}">${sec[id].map(k => chip(k, id)).join("")}</div>`;
    });
    h += `</div>`;
    h += mockQueue(gk, inG, round, step);
    statsCtx = { S: sess, LV: live, sid: sid }; const st = stats(sess, live, les);
    h += statsHtml(st, live);
    // 7.12: qayta chizishda sahifa joyi saqlansin (oyna + ichki jadvallarning gorizontal scrolli)
    const y0 = window.scrollY, xs = Array.from($("spLive").querySelectorAll(".tbl-wrap")).map(e => e.scrollLeft);
    $("spLive").innerHTML = h;
    if (window.scrollY !== y0) window.scrollTo(0, y0);
    $("spLive").querySelectorAll(".tbl-wrap").forEach((e, i) => { if (xs[i]) e.scrollLeft = xs[i]; });
    requestAnimationFrame(() => { if (Math.abs(window.scrollY - y0) > 40 && Date.now() - (window.__sgInput || 0) > 800) window.scrollTo(0, y0); });
    bindLive();
    tickTimer(step, ck);
  }
  function recFor(i, c) { for (const k in live) { const r = (live[k].sp || {})[i]; if (r && r.c === c) return r; } return null; }
  function tickTimer(step, ck) {
    mockTick();
    const tm = $("spTm"), ph = $("spPh"); if (!tm) return;
    if (!step) { tm.textContent = "—"; ph.textContent = ""; return; }
    if (ck.wait > 0) { tm.textContent = SP.fmt(ck.wait); ph.textContent = "change seats"; return; }
    if (ck.over) { tm.textContent = "0:00"; ph.textContent = "⏱ time up"; return; }
    if (step.b === "p2") { const p = SP.p2phase(step, ck.el); tm.textContent = SP.fmt(p.left); ph.textContent = (sess.cur.pz ? "⏸ " : "") + p.n; }
    else { tm.textContent = SP.fmt(ck.left); ph.textContent = sess.cur.pz ? "⏸ paused" : "speaking"; }
  }
  function bindLive() {
    const cur = sess.cur || { i: -1 };
    $("spNext").onclick = () => { if (sess.plan[cur.i + 1]) go(cur.i + 1); };
    if ($("spPause")) { $("spPause").onclick = pause; $("spRe").onclick = restartStep; $("spRep").onclick = repair; }
    $("spScr").onclick = () => window.open("../speaking/screen.html?s=" + encodeURIComponent(sid) + CLS.emu, "_blank");
    $("spAuto").onchange = e => { auto = e.target.checked; try { localStorage.setItem("sp_auto", auto ? "1" : "0"); } catch (x) {} lastDraw = ""; };
    $("spAutoR").onchange = e => { autoR = e.target.checked; try { localStorage.setItem("sp_autoR", autoR ? "1" : "0"); } catch (x) {} lastDraw = ""; };
    $("spClose").onclick = closeLesson;

    if ($("spSum")) $("spSum").onclick = toggleSum;
    document.querySelectorAll("#spLive [data-tr]").forEach(b => b.onclick = () => { const p = b.dataset.tr, v = +b.dataset.v, ref = db.ref(`sessions/${sid}/tr/${p}/s${cur.i}`); ref.set(((sess.tr || {})[p] || {})["s" + cur.i] === v ? null : v); });
    document.querySelectorAll("#spLive [data-add]").forEach(b => b.onclick = () => addNow(b.dataset.add));
    document.querySelectorAll("#spLive [data-gone]").forEach(b => b.onclick = () => { if (confirm("Has " + nm(b.dataset.gone) + " left the class?")) markGone(b.dataset.gone); });
    document.querySelectorAll("#spLive [data-none]").forEach(b => b.onclick = () => toggleNone(b.dataset.none));
    bindMock();
  }

  // ---------- 🎤 Mock (15.12) ----------
  // Ustoz o'quvchini aylanmadan chaqiradi: u juftligidan chiqadi (sherigi qayta joylanadi), ekranida "Ustoz oldiga boring".
  // Ustozda Part 1 + 2 + 3 savollari, taymer va cue card. "✅ Tugatish" -> o'quvchi keyingi raundda o'zi juftlikka qaytadi.
  const MKT = { p1: 270, p3: 270 };   // Part 1 va Part 3 uchun mo'ljal (4.5 daqiqa)
  function mockSet(p) {
    const asked = askedBy(p), un = (arr) => shuffle(arr.filter(x => !asked.has(x.id))).concat(shuffle(arr.filter(x => asked.has(x.id))));
    const byTopic = (arr, maxT, per) => {
      const T = {}; arr.forEach(x => { const t = x.topic || "—"; (T[t] = T[t] || []).push(x); });
      const ts = Object.keys(T).sort((a, b) => T[b].filter(x => !asked.has(x.id)).length - T[a].filter(x => !asked.has(x.id)).length || Math.random() - .5).slice(0, maxT);
      return [].concat(...ts.map((t, i) => un(T[t]).slice(0, per[i] || per[per.length - 1]))).map(x => x.id);
    };
    const had = new Set(Object.values(sess.rounds || {}).filter(Boolean).map(r => (r.card || {})[p]).filter(Boolean));
    const cards = les.p2.filter(c => !had.has(c.id)), card = shuffle(cards.length ? cards : les.p2)[0];
    // 15.12: savollar soni va mavzular soni ustoz sozlamasidan (masalan tezkor: Part 1 = 1 mavzu, 3 savol)
    const c = mkCfg(), split = (n, t) => { t = Math.max(1, Math.min(t, n)); const a = []; for (let i = 0; i < t; i++) a.push(Math.floor(n / t) + (i < n % t ? 1 : 0)); return a; };
    const pick = (arr, n, t) => { const per = split(n, t), ids = byTopic(arr, per.length, per); un(arr.filter(x => !ids.includes(x.id))).forEach(x => { if (ids.length < n) ids.push(x.id); }); return ids.slice(0, n); };
    return { p1: pick(les.p1, c.p1n, c.p1t), p2: card ? card.id : null, p3: pick(les.p3, c.p3n, c.p3t) };
  }
  // 15.12: mock sozlamasi (shu qurilmada eslab qolinadi)
  const MKDEF = { p1n: 10, p1t: 3, p3n: 7, p3t: 2 };
  const MKPRE = { tez: { p1n: 3, p1t: 1, p3n: 3, p3t: 1 }, orta: { p1n: 6, p1t: 2, p3n: 4, p3t: 1 }, toliq: MKDEF };
  function mkCfg() { try { return Object.assign({}, MKDEF, JSON.parse(localStorage.getItem("sp_mk_cfg") || "{}")); } catch (e) { return Object.assign({}, MKDEF); } }
  function mkCfgSet(c) { try { localStorage.setItem("sp_mk_cfg", JSON.stringify(c)); } catch (e) {} lastDraw = ""; }
  function mkCfgHtml() {
    const c = mkCfg(), sel = (k, a, b, suf) => `<select class="field" data-mkcfg="${k}" style="width:auto;min-height:32px;padding:2px 8px">${Array.from({ length: b - a + 1 }, (_, i) => a + i).map(v => `<option value="${v}"${c[k] === v ? " selected" : ""}>${v} ${suf}</option>`).join("")}</select>`;
    const cur = Object.keys(MKPRE).find(k => ["p1n", "p1t", "p3n", "p3t"].every(x => MKPRE[k][x] === c[x]));
    return `<div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;background:var(--bg,#fafafa);border:1px solid var(--border);border-radius:12px;padding:8px 12px;margin-bottom:10px;font-size:.88rem">
      <b>⚙️ Mock length:</b>
      ${[["tez", "⚡ Quick"], ["orta", "Medium"], ["toliq", "Full"]].map(([k, t]) => `<button class="btn btn-sm ${cur === k ? "btn-primary" : "btn-secondary"}" data-mkpre="${k}">${t}</button>`).join("")}
      <span style="display:flex;gap:6px;align-items:center"><span style="color:#2563eb;font-weight:700">Part 1:</span>${sel("p1n", 1, 14, "questions")}${sel("p1t", 1, 3, "topics")}</span>
      <span style="display:flex;gap:6px;align-items:center"><span style="color:#7c3aed;font-weight:700">Part 3:</span>${sel("p3n", 1, 10, "questions")}${sel("p3t", 1, 3, "topics")}</span>
      <span class="muted" style="font-size:.78rem">Applies to the next student called. During the mock you can add more with "➕ Question".</span></div>`;
  }
  async function mockCall(p) {
    if (!sess || !les) return;
    const on = Object.keys(sess.mk || {}).find(mkOn);
    if (on && on !== p && !confirm(`${nm(on)} is still in the mock. Send them back to the rotation and call ${nm(p)}?`)) return;
    const now = CLS.now(), up = {};
    if (on && on !== p) Object.assign(up, mockEndUp(on, true));
    const old = (sess.mk || {})[p];
    up["mk/" + p] = { st: "on", at: now, p: "p1", ps: now, qi: 0, q: mockSet(p), n: ((old && old.n) || 0) + 1, prev: old && old.st === "done" ? { st: "done", at: old.at, end: old.end, q: old.q || null, n: old.n || 1 } : null };
    dropFromRound(p, up);
    await db.ref("sessions/" + sid).update(up);
    toast(`🎤 ${nm(p)} called to the mock. Their partner joined another pair.`);
  }
  function mockEndUp(p, done) {
    const m = (sess.mk || {})[p] || {}, now = CLS.now();
    if (!done) return { ["mk/" + p]: m.prev || null };   // bekor: oldingi holat (bo'lsa) tiklanadi
    return { ["mk/" + p]: { st: "done", at: m.at || now, end: now, q: m.q || null, n: m.n || 1, p2t: m.p2t || null } };
  }
  async function mockEnd(p, done) {
    await db.ref("sessions/" + sid).update(mockEndUp(p, done));
    toast(done ? `✅ ${nm(p)} finished the mock. They rejoin a pair next round (or press "Add now").` : `✕ ${nm(p)}'s mock cancelled.`);
  }
  function mockMove(p, upd) { db.ref(`sessions/${sid}/mk/${p}`).update(upd); }
  // navbat: kim mock topshirdi, kim yo'q; keyingi tavsiya = kutayotgan > uchlikda kuzatuvchi > zaif natijali
  function mockQueue(gk, inG, round, step) {
    const mk = sess.mk || {}, gone = sess.gone || {};
    const ps = gk.map(k => k2p[k]).filter(p => p && (sess.ppl || {})[p] && !gone[p]);
    const done = ps.filter(p => mk[p] && mk[p].st === "done"), now = ps.filter(mkOn);
    const todo = ps.filter(p => !mk[p] || (mk[p].st !== "done" && mk[p].st !== "on"));
    const avail = new Set(present());
    const keep = spPart; spPart = "all"; const sc = {}; try { stats(sess, live, les).rows.forEach(r => { sc[r.pid] = r.score; }); } catch (e) {} spPart = keep;
    const trioObs = new Set(); if (round && step) round.g.forEach(g => { if (g && g.length > 2) SP.roles(g, step.h).o.forEach(o => trioObs.add(o)); });
    const rank = p => (!avail.has(p) ? 1000 : 0) + (step && !inG.has(p) ? 0 : trioObs.has(p) ? 10 : 20) + (sc[p] == null ? 5 : sc[p] * 5);
    const order = todo.slice().sort((a, b) => rank(a) - rank(b) || nm(a).localeCompare(nm(b)));
    const sug = order.find(p => avail.has(p));
    const why = p => !step || !inG.has(p) ? "not in a pair now" : trioObs.has(p) ? "observer in a trio — nobody is left alone" : "lower results";
    const mm = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    let h = `<div class="card"><div class="card-header"><h3 class="card-title">🎤 Mock queue · ${done.length}/${ps.length} done</h3><span class="muted" style="font-size:.8rem">The called student leaves the rotation; their partner is re-paired automatically.</span></div>`;
    h += mkCfgHtml();
    // 15.12: ustoz telefoni uchun "Karta ekrani" (doimiy havola, guruh bo'yicha) — Part 2 da telefonni o'quvchi oldiga qo'yasiz
    h += `<div style="display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:10px;font-size:.88rem"><b>📱 Card screen (for your phone):</b><button class="btn btn-secondary btn-sm" id="spCardQr">Show QR code</button><button class="btn btn-secondary btn-sm" id="spCardOpen">Open</button><span class="muted" style="font-size:.78rem">Open it once: the Part 2 card and timer appear by themselves in every mock.</span></div>`;
    if (sug && !now.length) h += `<div class="notice" style="margin-bottom:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span>👉 <b>Suggested next: ${esc(nm(sug))}</b> <span class="muted">(${why(sug)})</span></span><button class="btn btn-primary btn-sm" data-mkcall="${sug}">🎤 Call</button></div>`;
    const row = (p, kind) => `<div style="border:1px solid var(--border);border-radius:10px;padding:6px 10px;display:flex;gap:6px;align-items:center;background:var(--card,#fff)">${kind === "done" ? "✅" : kind === "on" ? "🎤" : "⏳"} <span>${esc(nm(p))}</span>
      ${kind === "done" ? `<span class="muted" style="font-size:.78rem">${mk[p].end && mk[p].at ? mm(mk[p].end - mk[p].at) : ""}</span><button class="btn btn-secondary btn-sm" data-mkcall="${p}" title="Call again">↻</button>` : ""}
      ${kind === "todo" ? (avail.has(p) || (step && inG.has(p)) ? `<button class="btn btn-secondary btn-sm" data-mkcall="${p}">Call</button>` : `<span class="muted" style="font-size:.75rem">not in class</span>`) : ""}</div>`;
    [["on", now, "🎤 In mock now", "#ea580c"], ["todo", order, "⏳ Not done yet", "#d97706"], ["done", done, "✅ Done", "#16a34a"]].forEach(([k, arr, t, c]) => {
      if (!arr.length) return;
      h += `<div style="margin:10px 0 4px;font-weight:700;font-size:.9rem;color:${c}">${t} · ${arr.length}</div><div style="display:flex;flex-wrap:wrap;gap:8px">${arr.map(p => row(p, k)).join("")}</div>`;
    });
    return h + `</div>`;
  }
  // mock oynasi (ustozda): qism tugmalari, savol, cue card, taymer
  function mockWin(p) {
    const m = sess.mk[p], q = m.q || {}, part = m.p || "p1", PC = { p1: "#2563eb", p2: "#ea580c", p3: "#7c3aed" }, c = PC[part];
    const tabs = ["p1", "p2", "p3"].map(b => `<button class="btn btn-sm ${b === part ? "btn-primary" : "btn-secondary"}" data-mkpart="${b}" style="${b === part ? `background:${PC[b]};border-color:${PC[b]}` : ""}">${SP.BN[b]}</button>`).join("");
    let body = "";
    const chips = x => x.ch && x.ch.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${x.ch.map(t => `<span class="badge ${t.t ? "b-warn" : "b-mut"}" title="${esc(t.u || "")}">${esc(t.e)}${t.u ? " — " + esc(t.u) : ""}</span>`).join("")}</div>` : "";
    if (part === "p2") {
      const card = les.p2.find(x => x.id === q.p2);
      body = card ? `<div style="border:2px solid ${c};border-radius:14px;padding:14px 16px;margin-top:10px"><div style="font-size:1.25rem;font-weight:800">${esc(card.q)}</div><div class="muted" style="margin-top:6px">You should say:</div><ul style="margin:4px 0 0 20px;font-size:1.05rem">${card.cue.map(x => `<li>${esc(x)}</li>`).join("")}</ul><div class="muted" style="margin-top:6px">and explain ${esc(card.cue[card.cue.length - 1] || "")}</div>${chips(card)}</div>
        <div class="muted" style="margin-top:8px;font-size:.85rem">📱 This card and timer also show on the student's phone and on the "Card screen" (your phone).</div>${p2ctl(m, card)}` : `<div class="muted">No card.</div>`;
    } else {
      const ids = q[part] || [], qi = Math.min(m.qi || 0, Math.max(0, ids.length - 1)), x = les[part].find(y => y.id === ids[qi]);
      body = x ? `<div class="muted" style="margin-top:10px;font-size:.8rem;font-weight:700">${esc(x.topic || "")} · question ${qi + 1}/${ids.length}</div><div style="font-size:1.45rem;font-weight:800;margin:4px 0;line-height:1.3">${esc(x.q)}</div>${x.v && x.v.length ? `<div class="muted" style="font-size:.88rem">or: ${x.v.map(esc).join(" / ")}</div>` : ""}${chips(x)}
        <div class="row" style="margin-top:12px;gap:6px"><button class="btn btn-secondary" data-mkq="-1" ${qi ? "" : "disabled"}>← Previous</button><button class="btn btn-primary" data-mkq="1">${qi + 1 < ids.length ? "Next question →" : part === "p1" ? "Go to Part 2 →" : "✅ Finish"}</button><button class="btn btn-secondary btn-sm" data-mkswap="${part}">🔄 Another question</button><button class="btn btn-secondary btn-sm" data-mkadd="${part}">➕ Question</button>${ids.length > 1 ? `<button class="btn btn-secondary btn-sm" data-mkdel="${part}" title="Remove this question from the list">➖ Question</button>` : ""}</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:10px">${ids.map((id, j) => { const y = les[part].find(z => z.id === id); return `<span class="badge ${j === qi ? "b-blue" : j < qi ? "b-ok" : "b-mut"}" title="${esc(y ? y.q : "")}" data-mkgo="${j}" style="cursor:pointer">${j + 1}</span>`; }).join("")}</div>` : `<div class="muted">No questions.</div>`;
    }
    return `<div class="card" style="border:2px solid ${c}"><div class="card-header" style="flex-wrap:wrap;gap:8px"><div><h3 class="card-title">🎤 Mock: ${esc(nm(p))}</h3><div class="muted" style="font-size:.8rem">Total: <b id="spMkAll">—</b></div></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${tabs}</div>
      <div style="text-align:right;margin-left:auto"><div id="spMkPh" style="font-weight:700;color:${c};font-size:.9rem"></div><b id="spMkTm" style="font:800 2.4rem/1 'JetBrains Mono',monospace;color:${c}">—</b></div></div>
      ${body}
      <div class="row" style="margin-top:14px;gap:8px;border-top:1px solid var(--border);padding-top:12px"><button class="btn btn-orange" data-mkend="1">✅ Finish and return to rotation</button><button class="btn btn-secondary btn-sm" data-mkend="0">✕ Cancel</button><span class="muted" style="font-size:.8rem">The returning student is paired automatically next round.</span></div></div>`;
  }
  // 15.12: QR yordamchisi (qrcode.min.js kerak bo'lganda yuklanadi)
  function qrLoad() { return window.qrcode ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "qrcode.min.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function qrSvg(text) { const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; }
  // 15.12: Test guruhi o'quvchilarining sinf havolasi QR kodlari — sinash uchun har qurilmadan bittasini skanerlash
  async function testQr() {
    let box = $("spTqBox");
    if (!box) { box = document.createElement("div"); box.id = "spTqBox"; box.className = "sp-asm-box"; document.body.appendChild(box); box.onclick = e => { if (e.target === box) box.classList.add("hide"); }; }
    box.classList.remove("hide");
    box.innerHTML = `<div class="sp-asm-in" style="width:min(980px,100%)"><div class="card-header"><h3 class="card-title">🧪 Test group: log in as a student</h3><button class="btn btn-secondary btn-sm" id="spTqX">✕</button></div><div id="spTqIn" class="muted">Loading…</div></div>`;
    $("spTqX").onclick = () => box.classList.add("hide");
    try {
      const R = (await db.ref("roster").get()).val() || {};
      const ks = Object.keys(R).filter(k => R[k].group === "test").sort((a, b) => String(R[a].name).localeCompare(R[b].name));
      await qrLoad();
      const url = k => new URL("../index.html?k=" + encodeURIComponent(k) + CLS.emu, location.href).href;
      $("spTqIn").innerHTML = ks.length ? `<div style="font-size:.88rem;margin-bottom:10px;color:var(--ink)">Scan one QR on each device: the class page opens as that student and goes straight into the open class (Reading, Listening, Writing, Speaking). Don't open the same student on two devices.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px">${ks.map((k, i) => `<div style="border:1px solid var(--border);border-radius:14px;padding:10px;text-align:center;background:#fff"><div style="font-weight:800;margin-bottom:6px;color:#111">${i + 1}. ${esc(R[k].name)}</div><div style="width:160px;margin:0 auto">${qrSvg(url(k))}</div><a href="${esc(url(k))}" target="_blank" style="font-size:.75rem">open link</a></div>`).join("")}</div>`
        : `<div class="msg">No students in the Test group.</div>`;
    } catch (e) { $("spTqIn").textContent = "⚠️ " + (e.message || "QR failed"); }
  }
  function cardQr(url) {
    let box = $("spQrBox");
    if (!box) { box = document.createElement("div"); box.id = "spQrBox"; box.className = "sp-asm-box"; document.body.appendChild(box); box.onclick = e => { if (e.target === box) box.classList.add("hide"); }; }
    box.classList.remove("hide");
    box.innerHTML = `<div class="sp-asm-in" style="width:min(420px,100%);text-align:center"><div class="card-header"><h3 class="card-title">📱 Card screen</h3><button class="btn btn-secondary btn-sm" id="spQrX">✕</button></div><div id="spQrImg" style="width:260px;margin:8px auto">Loading QR…</div><div class="muted" style="font-size:.82rem;word-break:break-all">${esc(url)}</div><div style="margin-top:8px;font-size:.88rem">Scan with your phone camera. This link works for every Speaking class of this group (${esc(CLS.GROUPS[sess.group].name)}), so save it.</div></div>`;
    $("spQrX").onclick = () => box.classList.add("hide");
    const go = () => { try { const q = qrcode(0, "M"); q.addData(url); q.make(); const n = q.getModuleCount(); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; $("spQrImg").innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; } catch (e) { $("spQrImg").textContent = "QR failed, use the link."; } };
    if (window.qrcode) go(); else { const s = document.createElement("script"); s.src = "qrcode.min.js"; s.onload = go; s.onerror = () => { $("spQrImg").textContent = "QR failed, use the link."; }; document.head.appendChild(s); }
  }
  // 15.12: Part 2 tugmalari bosqichga qarab: tayyorlanish -> "Gapirishni boshlash"; gapirish -> "Gapirib bo'ldi"; keyin follow-up savollar + "Part 3 ga o'tish"
  function p2ctl(m, card) {
    const z = SP.mkP2(m, CLS.now()), b = [];
    if (z.k === "prep") b.push(`<button class="btn btn-primary" data-mkp2="talk">▶ Start speaking</button>`);
    if (z.k === "talk") b.push(`<button class="btn btn-primary" data-mkp2="stop">⏹ Finished speaking</button>`);
    let fu = "";
    if (z.k === "fu") {
      fu = `<div style="margin-top:12px;border:1px dashed #ea580c;border-radius:12px;padding:10px 14px;background:#fff7ed"><div style="font-weight:800;color:#ea580c;font-size:.85rem">❓ Follow-up (rounding-off) questions · spoke ${SP.fmt(z.spoke)}</div>${(card.fu || []).length ? `<ol style="margin:6px 0 0 20px;font-size:1.15rem;font-weight:700">${card.fu.map(q => `<li style="margin:4px 0">${esc(q)}</li>`).join("")}</ol>` : `<div class="muted">This card has no follow-up questions.</div>`}</div>`;
      b.push(`<button class="btn btn-primary" data-mkpart="p3">Go to Part 3 →</button>`);
    }
    b.push(`<button class="btn btn-secondary btn-sm" data-mkp2="re">↺ Restart Part 2</button>`);
    if (z.k === "prep") b.push(`<button class="btn btn-secondary btn-sm" data-mkswap="p2">🔄 Another card</button>`);
    return fu + `<div class="row" style="margin-top:10px;gap:6px;align-items:center">${b.join("")}</div>`;
  }
  let mkSig = "";
  function mockTick() {
    const tm = $("spMkTm"); if (!tm || !sess) return;
    const p = Object.keys(sess.mk || {}).find(mkOn); if (!p) return;
    const m = sess.mk[p], now = CLS.now(), el = (now - (m.ps || now)) / 1000;
    $("spMkAll").textContent = SP.fmt((now - m.at) / 1000);
    let t, ph, sig = m.p, warn = false;
    if (m.p === "p2") {
      const z = SP.mkP2(m, now); sig += ":" + z.k;
      if (z.k === "prep") { t = z.left; ph = "⏳ Preparation (1 minute)"; }
      else if (z.k === "talk") { t = z.left; ph = `🎤 Speaking · ${SP.fmt(z.spoke)} spoken`; warn = t <= 10; }
      else { t = z.spoke; ph = z.auto ? "⏱ 2 minutes up · spoke" : "✅ Finished speaking · spoke"; warn = z.spoke < 90; }
      tm.textContent = SP.fmt(t);
    } else { tm.textContent = SP.fmt(el); ph = `⏱ target ${Math.round(MKT[m.p] / 60 * 10) / 10} min`; warn = el > MKT[m.p]; if (warn) ph = "⏱ time is over — move to the next part"; sig += warn ? ":over" : ""; }
    $("spMkPh").textContent = ph; tm.style.color = warn ? "#dc2626" : "";
    const key = p + "|" + sig;
    if (mkSig && key !== mkSig && mkSig.split("|")[0] === p) { SP.ding(); lastDraw = ""; }   // bosqich o'zgarsa tugmalar ham yangilansin
    mkSig = key;
  }
  function bindMock() {
    const p = Object.keys(sess.mk || {}).find(mkOn), m = p && sess.mk[p];
    const cardUrl = new URL("../speaking/card.html?g=" + encodeURIComponent(sess.group) + CLS.emu, location.href).href;
    if ($("spCardOpen")) $("spCardOpen").onclick = () => window.open(cardUrl, "_blank");
    if ($("spCardQr")) $("spCardQr").onclick = () => cardQr(cardUrl);
    document.querySelectorAll("#spLive [data-mkcall]").forEach(b => b.onclick = () => mockCall(b.dataset.mkcall));
    document.querySelectorAll("#spLive [data-mkpre]").forEach(b => b.onclick = () => { mkCfgSet(Object.assign({}, MKPRE[b.dataset.mkpre])); draw(); });
    document.querySelectorAll("#spLive [data-mkcfg]").forEach(el => el.onchange = () => { const c = mkCfg(); c[el.dataset.mkcfg] = +el.value; mkCfgSet(c); draw(); });
    if (!m) return;
    const now = () => CLS.now();
    document.querySelectorAll("#spLive [data-mkpart]").forEach(b => b.onclick = () => { if (b.dataset.mkpart !== m.p) mockMove(p, { p: b.dataset.mkpart, ps: now(), qi: 0, tt: null, te: null }); });
    document.querySelectorAll("#spLive [data-mkq]").forEach(b => b.onclick = () => {
      const d = +b.dataset.mkq, n = ((m.q || {})[m.p] || []).length, qi = (m.qi || 0) + d;
      if (qi < 0) return;
      if (qi < n) return mockMove(p, { qi: qi });
      if (m.p === "p1") return mockMove(p, { p: "p2", ps: now(), qi: 0, tt: null, te: null });
      if (confirm(`Finish ${nm(p)}'s mock and return them to the rotation?`)) mockEnd(p, true);
    });
    // 15.12: mock paytida savol qo'shish / olib tashlash
    document.querySelectorAll("#spLive [data-mkadd]").forEach(b => b.onclick = () => {
      const part = b.dataset.mkadd, q = Object.assign({}, m.q || {}), ids = (q[part] || []).slice(), cur = les[part].find(x => x.id === ids[ids.length - 1]), asked = askedBy(p);
      const pool = les[part].filter(x => !ids.includes(x.id)); if (!pool.length) return;
      const pk = arr => shuffle(arr.filter(x => !asked.has(x.id)))[0] || shuffle(arr)[0];
      ids.push((pk(pool.filter(x => cur && x.topic === cur.topic)) || pk(pool)).id); q[part] = ids; mockMove(p, { q: q });
    });
    document.querySelectorAll("#spLive [data-mkdel]").forEach(b => b.onclick = () => {
      const part = b.dataset.mkdel, q = Object.assign({}, m.q || {}), ids = (q[part] || []).slice(), qi = Math.min(m.qi || 0, ids.length - 1);
      if (ids.length < 2) return; ids.splice(qi, 1); q[part] = ids; mockMove(p, { q: q, qi: Math.min(qi, ids.length - 1) });
    });
    document.querySelectorAll("#spLive [data-mkgo]").forEach(b => b.onclick = () => mockMove(p, { qi: +b.dataset.mkgo }));
    document.querySelectorAll("#spLive [data-mkp2]").forEach(b => b.onclick = () => {
      const a = b.dataset.mkp2, z = SP.mkP2(m, now());
      if (a === "talk" && z.k === "prep") mockMove(p, { tt: now() });
      else if (a === "stop" && z.k === "talk") { const t = now(); mockMove(p, { tt: m.tt || (m.ps + 60000), te: t, p2t: Math.round((t - (m.tt || m.ps + 60000)) / 1000) }); }
      else if (a === "re") mockMove(p, { ps: now(), tt: null, te: null, p2t: null });
    });
    document.querySelectorAll("#spLive [data-mkswap]").forEach(b => b.onclick = () => {
      const part = b.dataset.mkswap, q = Object.assign({}, m.q || {});
      if (part === "p2") { const f = les.p2.filter(c => c.id !== q.p2); if (f.length) q.p2 = shuffle(f)[0].id; mockMove(p, { q: q, ps: now(), tt: null, te: null }); return; }
      const ids = (q[part] || []).slice(), qi = m.qi || 0, cur = les[part].find(x => x.id === ids[qi]), asked = askedBy(p);
      const pool = les[part].filter(x => !ids.includes(x.id)), same = pool.filter(x => cur && x.topic === cur.topic);
      const pick = arr => shuffle(arr.filter(x => !asked.has(x.id)))[0] || shuffle(arr)[0];
      const nx = pick(same) || pick(pool); if (!nx) return;
      ids[qi] = nx.id; q[part] = ids; mockMove(p, { q: q });
    });
    document.querySelectorAll("#spLive [data-mkend]").forEach(b => b.onclick = () => { const d = b.dataset.mkend === "1"; if (d || confirm("Cancel the mock? The student returns to the rotation and it doesn't count as done.")) mockEnd(p, d); });
  }

  // ---------- oldingi darslar (natijalarni qayta ko'rish) ----------
  function loadPast() {
    const el = $("spPast"); if (!el || !group) return;
    db.ref("sessions").orderByChild("group").equalTo(group).limitToLast(40).once("value").then(s => {
      const all = s.val() || {}, ids = Object.keys(all).filter(id => all[id] && all[id].skill === "speaking").sort((a, b) => (all[b].created || 0) - (all[a].created || 0)).slice(0, 8);
      el.innerHTML = ids.length ? `<b style="font-size:.88rem">Past Speaking classes:</b> ` + ids.map(id => { const d = new Date(all[id].created || 0); return `<button class="btn btn-secondary btn-sm" data-past="${id}" style="margin:3px">${esc(all[id].title.split(":")[0])} · ${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}</button>`; }).join("") : "";
      el.querySelectorAll("[data-past]").forEach(b => b.onclick = () => openView(b.dataset.past));
    }).catch(() => {});
  }
  async function openView(id) {
    const [s, l] = await Promise.all([db.ref("sessions/" + id).get(), db.ref("live/" + id).get()]);
    const S = s.val(), LV = l.val() || {}; if (!S) return;
    const L = await SP.lesson(S.test);
    view = id; statsCtx = { S: S, LV: LV, sid: id };
    $("spView").innerHTML = `<div class="card"><div class="card-header"><h3 class="card-title">${esc(S.title)} · ${new Date(S.created).toLocaleDateString("en-GB")}</h3><button class="btn btn-secondary btn-sm" id="spViewX">Close</button></div><div class="muted">Participants: ${Object.keys(S.ppl || {}).length} · Rounds: ${Object.keys(S.rounds || {}).length}</div></div>` + `<div id="spViewStats">${statsHtml(stats(S, LV, L), null)}</div>`; lastViewArgs = [S, LV, L];
    $("spView").classList.remove("hide");
    $("spViewX").onclick = () => { view = null; $("spView").classList.add("hide"); };
    $("spView").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- ulanish ----------
  function init() {
    if (!$("spBox") || !(TP().verified && TP().verified())) return;
    shell();
    const g = TP().group && TP().group();
    if (g && g !== group) { group = g; if (sid) detach(); watch(); }

    if (!tickT) tickT = setInterval(() => { if (sid && sess) draw(); }, 500);
  }
  // sahifa ochilganda Speaking bo'limi tanlangan bo'lsa (kirish tasdiqlangach) o'zi ishga tushadi
  const boot = setInterval(() => { const pane = document.querySelector('[data-pane="speaking"]'); if (pane && !pane.classList.contains("hide") && TP().verified && TP().verified()) { init(); if (group) { clearInterval(boot); } } }, 1000);
  window.addEventListener("cls-tab", e => { if (e.detail === "speaking") { init(); watch(); } });
  window.addEventListener("cls-group", () => { group = null; init(); });
  window.CLS_SP = { testQr: testQr, rewatch: () => { if (group) watch(); }, open: () => !!sid };
})();
