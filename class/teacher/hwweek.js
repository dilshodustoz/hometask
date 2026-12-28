// 📅 Home task: hafta -> dars (28.12, Dilshod "B · Dars sahifasi"). Bir darsning hamma vazifalari (drill, reading, writing, speaking, listening) birga:
// yuborilmagan bo'lsa ro'yxat + bitta Send, yuborilgan bo'lsa o'quvchilar x vazifalar jadvali.
// Server o'zgarmagan: hw_send / status / remind / hw_deadline. Vazifa darsga nomidan ("Week N · Lesson M · Step K: …") yoki
// to'plam nomidan ("Week N · Lesson M homework") biriktiriladi. Eski bo'limlar "⋯ Other tasks" ichida. index.html bilan aloqa: window.CLS_HW.
// ➕ Extra (28.12, Dilshod): har haftada 4-bo'lim — dars orasida yoki yakshanba kuni beriladigan qo'shimcha vazifalar ("Week N · Extra tasks").
// Darsga ham, to'plamga ham tegishli bo'lmagan, kurs davomida yuborilgan vazifa yuborilgan haftasining Extra bo'limida ko'rinadi.
(function () {
  const START = "2027-01-04", WEEKS = 8, DAY = 864e5, TZ = 5 * 3600e3;   // INT kursi: 1-hafta dushanbasi; darslar Du/Cho/Ju
  const FOCUS = ["Reading", "Writing", "Listening + Speaking"];
  const IC = { drill: "🎯", reading: "📖", listening: "🎧", writing: "✍️", speaking: "🎙" };
  const SKN = [["drill", "🎯 Personal Drill"], ["reading", "📖 Reading"], ["listening", "🎧 Listening"], ["writing", "✍️ Writing"], ["speaking", "🎙 Speaking"]];
  const OY = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], HK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const X = () => window.CLS_HW, E = s => CLS.esc(s), $ = id => document.getElementById(id);
  const chatOf = g => String(CLS.GROUPS[g].chat);
  // sanalar Toshkent vaqtida
  const tash = ms => new Date(ms + TZ), iso = ms => tash(ms).toISOString();
  const dTxt = ms => { const d = tash(ms); return HK[d.getUTCDay()] + " " + d.getUTCDate() + " " + OY[d.getUTCMonth()]; };
  const dlTxt = ms => dTxt(ms) + ", " + iso(ms).slice(11, 16);
  const dayMs = s => new Date(s + "T00:00:00+05:00").getTime();
  const planned = (w, l) => dayMs(START) + ((w - 1) * 7 + (l - 1) * 2) * DAY;
  const skOf = (skill, t) => skill === "writing" && X().isMM(t) ? "drill" : skill || "reading";
  const real = sk => sk === "drill" ? "writing" : sk;
  const RX = /^\s*Week\s+(\d+)\s*[·.\-–|]\s*(?:Lesson\s+(\d+)|Extra(?:\s+tasks?)?)\b/i, EX = 4;   // EX: Extra bo'limining raqami
  const wl = str => { const m = RX.exec(str || ""); return m ? { w: +m[1], l: m[2] ? +m[2] : EX } : null; };
  const lName = l => l === EX ? "Extra tasks" : `Lesson ${l} homework`;

  let week = null, les = null, other = false, sending = false, msg = "", asked = {}, dr = {};
  try { dr = JSON.parse(localStorage.getItem("cls_hwk_draft") || "{}") || {}; } catch (e) {}
  const drSave = () => { try { localStorage.setItem("cls_hwk_draft", JSON.stringify(dr)); } catch (e) {} };

  // ---------- vazifalar ----------
  function catalog() {   // hamma tayyor vazifalar: {id, sk, t, title, w, l, step}
    const C = X(), out = [], add = (sk, t, title) => {
      const m = wl(title), st = /\bStep\s+(\d+)/i.exec(title || "");
      out.push({ id: real(sk) + "_" + t, sk: sk, t: t, title: title || t, w: m ? m.w : 0, l: m ? m.l : 0, step: m && st ? +st[1] : 99 });
    };
    (window.CLASS_TESTS || []).forEach(t => add(t.skill, t.key, t.title.replace(/ · (Reading|Listening)$/, "")));
    (C.wTasks || []).forEach(t => add(skOf("writing", t.t), t.t, t.title));
    (C.sTasks || []).forEach(t => add("speaking", t.t, t.title));
    return out;
  }
  const short = x => { const s = x.title.replace(RX, "").replace(/^\s*[·\-–|:]\s*/, "").replace(/^Step\s+\d+\s*[:·]?\s*/i, "").trim() || x.title; return s[0].toUpperCase() + s.slice(1); };
  const infoOf = (id, g) => { const h = (X().log || {})[id]; return h && h.chats && h.chats[chatOf(g)]; };
  const setName = (w, l) => `Week ${w} · ${lName(l)}`;
  const weekOf = at => { const n = Math.floor((new Date(at).getTime() - dayMs(START)) / (7 * DAY)) + 1; return n >= 1 && n <= WEEKS ? n : 0; };
  function lesson(w, l) {   // {name, sent: [...], open: [...]} joriy guruh uchun
    const g = X().group, L = X().log || {}, cat = catalog(), by = {}, sent = [];
    cat.forEach(x => { by[x.id] = x; });
    const isL = (x, info) => { const m = wl(info.set) || (x.w ? x : { w: weekOf(info.at), l: EX }); return m.w === w && m.l === l; };
    Object.keys(L).forEach(id => {
      const h = L[id], info = h.chats && h.chats[chatOf(g)]; if (!info || h.cls) return;
      const m = wl(h.title), st = /\bStep\s+(\d+)/i.exec(h.title || "");
      const x = by[id] || { id: id, sk: skOf(h.skill, h.t), t: h.t, title: h.title, w: m ? m.w : 0, l: m ? m.l : 0, step: m && st ? +st[1] : 99 };
      if (isL(x, info)) sent.push(Object.assign({}, x, { info: info }));
    });
    const has = {}; sent.forEach(x => { has[x.id] = 1; });
    const open = cat.filter(x => x.w === w && x.l === l && !has[x.id] && !infoOf(x.id, g));
    ((dr[w + "_" + l] || {}).add || []).forEach(id => { if (by[id] && !has[id] && !open.some(o => o.id === id)) open.push(Object.assign({}, by[id], { extra: true })); });
    const ord = (a, b) => a.step - b.step || String((a.info || {}).at || "").localeCompare(String((b.info || {}).at || ""));
    return { w: w, l: l, name: setName(w, l), sent: sent.sort(ord), open: open.sort(ord) };
  }
  function earlier() {   // kursdan oldingi to'plamlar ("Day 2 Homework" …): eng yangisi o'ngda
    const L = X().log || {}, c = chatOf(X().group), S = {};
    Object.keys(L).forEach(id => {
      const h = L[id], info = h.chats && h.chats[c]; if (!info || h.cls || !info.set || wl(info.set) || weekOf(info.at)) return;
      const s = S[info.set] = S[info.set] || { name: info.set, sent: [], open: [], at: "" };
      s.sent.push({ id: id, sk: skOf(h.skill, h.t), t: h.t, title: h.title.replace(/^Day\s+\d+\s*[·:]\s*/i, ""), info: info, step: 99 });
      if ((info.at || "") > s.at) s.at = info.at || "";
    });
    return Object.values(S).sort((a, b) => a.at < b.at ? -1 : 1).slice(-6).map(s => { s.sent.sort((a, b) => a.info.at < b.info.at ? -1 : 1); return s; });
  }
  function pickNow() {   // bugungi (oxirgi boshlangan) dars
    const n = Math.floor((CLS.now() - dayMs(START)) / DAY);
    if (n < 0) { week = 1; les = 1; return; }
    week = Math.min(WEEKS, Math.floor(n / 7) + 1); les = n >= WEEKS * 7 ? 3 : Math.min(3, Math.floor((n % 7) / 2) + 1);
  }
  const lessons = () => week === 0 ? earlier() : [1, 2, 3, EX].map(l => lesson(week, l));

  // ---------- natijalar ----------
  function names(k) { return (X().roster[k] || {}).name || k; }
  function stOf(x) { const c = X().stC(x); return c && c.r && c.r.ok ? c.r : null; }
  function cell(x, k, R) {   // {s: v|p|l|x|n|- , t: matn}: serverdagi kartochka hisobi bilan bir xil (kechikish = muddat + 10 daqiqa)
    const ext = X().extOf(x.id, k), due = new Date(ext ? ext.at : x.info.deadline).getTime();
    const rows = R ? R.rows.filter(r => r.k === k) : [];
    const past = CLS.now() > due;
    if (!rows.length) {
      if (x.info.sent.indexOf(k) < 0) return { s: "-", t: "–" };
      if (!R) return { s: "w", t: "…" };
      const d = (R.drafts || {})[k];
      return past ? { s: "x", t: "✕" } : { s: "n", t: d ? d.pct + "%" : "not yet" };
    }
    const f = rows.reduce((a, b) => (a.at <= b.at ? a : b)), late = new Date(f.at).getTime() > due + 6e5;
    if (x.sk === "speaking" && !R.prep && +f.n < +f.total) return { s: past ? "p" : "n", t: f.n + "/" + f.total, d: 1 };
    let t = "✓";
    if (x.sk === "speaking") t = R.prep ? f.pct + "%" : f.band || "✓";
    else if (x.sk === "drill") t = isNaN(+f.words) || f.words === "" ? "✓" : f.words + "%";
    else if (x.sk === "writing") t = f.words + " words";
    else t = f.raw + "/" + X().qTotal(x.t);
    return { s: late ? "l" : f.part ? "p" : "v", t: t + (late ? " late" : ""), d: 1 };
  }
  const cTxt = c => E(c.t).replace(/ (words|late)/g, '<s> $1</s>').replace("not yet", '<s>not yet</s>');   // telefonda <s> yashirin
  const done = c => c.s === "v" || c.s === "l" || c.s === "p";
  const lateOf = x => CLS.now() > new Date(x.info.deadline).getTime();
  function students(S) {
    const u = new Set(); S.sent.forEach(x => (x.info.sent || []).forEach(k => u.add(k)));
    return X().inRoster(Array.from(u)).sort((a, b) => names(a).localeCompare(names(b)));
  }
  function pct(S) {
    let n = 0, d = 0; const ks = students(S);
    for (const x of S.sent) { const R = stOf(x); if (!R) return null; ks.forEach(k => { const c = cell(x, k, R); if (c.s === "-") return; n++; if (done(c)) d++; }); }
    return n ? Math.round(d / n * 100) : null;
  }
  function fetchAll(S, force) {   // tanlangan dars natijalari (1 daqiqalik kesh); so'ralayotgani ikki marta so'ralmaydi
    return Promise.all(S.sent.map(x => {
      const c = X().stC(x);
      if (!force && ((c && c.at > Date.now() - 60000) || asked[x.id] > Date.now() - 30000)) return null;
      asked[x.id] = Date.now();
      return X().fetch(x.sk === "drill" ? "writing" : x.sk, x.t).catch(() => null);
    }).filter(Boolean)).then(a => { if (a.length) draw(); });
  }

  // ---------- yuborish ro'yxati ----------
  function defDl(x, S) {   // odatiy muddat, 20:00: dars kunining ertasi; Task 1 +2 kun, Task 2 +5 kun, 3-darsning 2-qadamidan +2 kun
    const today = dayMs(iso(CLS.now()).slice(0, 10)), base = Math.max(today, planned(S.w, S.l === EX ? 1 : S.l));
    const add = S.l === 2 && x.sk === "writing" ? (/task\s*2|essay/i.test(x.title) ? 5 : 2) : S.l === 3 && x.step > 1 ? 2 : 1;
    return iso(base + add * DAY).slice(0, 10) + "T20:00";
  }
  function dOf(S) { const k = S.w + "_" + S.l; return dr[k] = dr[k] || { off: {}, dl: {}, add: [] }; }
  // kimga: D.who = null (hamma) yoki tanlangan o'quvchilar kalitlari; guruhlar bo'yicha bo'linadi
  const whoOf = (D, g) => { const all = X().keys(g); return D.who ? all.filter(k => D.who.indexOf(k) >= 0) : all; };
  const chips = (ks, on, attr) => ks.slice().sort((a, b) => names(a).localeCompare(names(b))).map(k => `<label class="hk-p"><input type="checkbox" ${attr}="${E(k)}" ${on(k) ? "checked" : ""}> ${E(names(k))}</label>`).join("");
  function whoHtml(D, T) {
    const n = T.reduce((s, g) => s + whoOf(D, g).length, 0);
    return `<div class="hk-who"><b>Students</b><div class="seg" id="hkWho"><button type="button" data-who="0" class="${D.who ? "" : "active"}">Everyone</button><button type="button" data-who="1" class="${D.who ? "active" : ""}">Choose students</button></div>${D.who ? `<span class="muted">${n} chosen</span><button class="hk-l" type="button" data-wall="1">all</button><button class="hk-l" type="button" data-wall="0">none</button>` : ""}
      ${D.who ? T.map(g => `<div class="hk-ps">${T.length > 1 ? `<small>${E(CLS.GROUPS[g].name)}</small>` : ""}${chips(X().keys(g), k => D.who.indexOf(k) >= 0, "data-wk")}</div>`).join("") : ""}</div>`;
  }
  const targets = () => X().both() ? ["morning", "afternoon"].filter(g => CLS.GROUPS[g]) : [X().group];
  function pickHtml(S) {
    const D = dOf(S), T = targets(), on = S.open.filter(x => !D.off[x.id]).length, realG = ["morning", "afternoon"].indexOf(X().group) >= 0;
    const load = !X().wTasks || !X().sTasks;
    return `<div class="card"><div class="hk-h"><h3>${S.sent.length ? "Not sent yet" : lName(S.l)}</h3><span class="muted">${S.open.length ? `${on} of ${S.open.length} ticked` : ""}</span></div>
      ${S.open.map((x, i) => `<div class="hk-r ${D.off[x.id] ? "off" : ""}"><label class="hk-n"><input type="checkbox" data-ck="${E(x.id)}" ${D.off[x.id] ? "" : "checked"}><span>${IC[x.sk]} <b>${E(short(x))}</b></span></label>
        <span class="hk-d">⏰ <input type="datetime-local" class="hk-dl" data-dl="${E(x.id)}" value="${E(D.dl[x.id] || defDl(x, S))}" aria-label="Deadline"></span>
        ${i === 0 && S.open.length > 1 ? `<button class="hk-l" type="button" data-same title="Copy this deadline to every task below">same for all</button>` : `<span class="hk-sp"></span>`}
        <button class="btn btn-secondary btn-sm" type="button" data-pv="${E(x.id)}" title="Open the task as a student sees it">👁</button>
        ${x.extra ? `<button class="btn btn-secondary btn-sm" type="button" data-rm="${E(x.id)}" title="Remove from the list">✕</button>` : ""}</div>`).join("")
        || `<div class="muted" style="padding:10px 0">${load ? "Loading tasks…" : S.l === EX ? "For tasks between lessons or on Sunday. Choose a task below, set its deadline and send." : "No tasks are prepared for this lesson yet. You can add one from the full list below."}</div>`}
      <div class="hk-add"><button class="hk-l" type="button" data-addb>➕ Add another task</button><span class="${S.l === EX && !S.open.length ? "" : "hide"}" id="hkAddBox"><select class="field" id="hkAddSk">${SKN.map(([v, n]) => `<option value="${v}">${n}</option>`).join("")}</select>
        <select class="field" id="hkAddT"></select><button class="btn btn-secondary btn-sm" type="button" id="hkAddOk">Add</button></span></div>
      ${S.open.length ? whoHtml(D, T) : ""}
      ${S.open.length ? `<div class="hk-s"><button class="btn btn-orange" type="button" id="hkSend" ${on && !sending && X().fresh && T.some(g => whoOf(D, g).length) ? "" : "disabled"}>📤 ${S.sent.length ? "Send these" : S.l === EX ? "Send extra tasks" : "Send Lesson " + S.l}</button>
        ${realG ? `<div class="seg" id="hkBoth"><button type="button" data-b="1" class="${X().both() ? "active" : ""}">👥 Both groups</button><button type="button" data-b="0" class="${X().both() ? "" : "active"}">Only ${E(CLS.GROUPS[X().group].name)}</button></div>` : ""}
        <span class="muted">${T.map(g => E(CLS.GROUPS[g].name) + " " + whoOf(D, g).length).join(" + ")} students · in the cabinet: “${E(S.name)}”</span></div>` : ""}</div>`;
  }
  function send(S) {
    const D = dOf(S), T = targets().filter(g => whoOf(D, g).length), rows = S.open.filter(x => !D.off[x.id]).map(x => ({ x: x, dl: D.dl[x.id] || defDl(x, S) }));
    const bad = rows.find(r => !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(r.dl)), ms = r => new Date(r.dl.slice(0, 16) + ":00+05:00").getTime(), past = !bad && rows.find(r => ms(r) < CLS.now());
    if (bad || past) { msg = `⚠️ ${short((bad || past).x)}: ${bad ? "choose the deadline" : "the deadline is in the past"}`; draw(); return; }
    const jobs = [], skip = [];
    rows.forEach(r => T.forEach(g => (infoOf(r.x.id, g) ? skip : jobs).push({ r: r, g: g })));   // boshqa guruhga oldin yuborilgan bo'lsa, qayta yuborilmaydi
    if (!confirm(`Send "${S.name}" to ${T.map(g => CLS.GROUPS[g].name + (D.who ? ` (${whoOf(D, g).map(names).join(", ")})` : "")).join(" + ")}?\n\n` + rows.map((r, i) => `${i + 1}. ${short(r.x)} · deadline ${dlTxt(ms(r))}`).join("\n") +
      (skip.length ? "\n\nAlready sent, will be skipped: " + skip.map(j => short(j.r.x) + " → " + CLS.GROUPS[j.g].name).join(", ") : ""))) return;
    sending = true; const out = []; let i = 0;
    const next = () => {
      if (i >= jobs.length) return Promise.resolve();
      const j = jobs[i++]; msg = `Sending ${i}/${jobs.length}: ${short(j.r.x)} → ${CLS.GROUPS[j.g].name}…`; draw();
      return X().api({ admin: "hw_send", skill: real(j.r.x.sk), t: j.r.x.t, chat: CLS.GROUPS[j.g].chat, date: j.r.dl.slice(0, 10), time: j.r.dl.slice(11, 16), set: S.name, ...(D.who && whoOf(D, j.g).length < X().keys(j.g).length ? { keys: whoOf(D, j.g) } : {}) })
        .then(r => out.push({ j: j, ok: !!r.ok, n: r.sent || 0, err: r.error, fail: r.fail || [] }), e => out.push({ j: j, ok: false, err: e.message })).then(next);
    };
    next().then(() => {
      sending = false; const ok = out.filter(o => o.ok).length, bads = out.filter(o => !o.ok || o.fail && o.fail.length);
      msg = (ok === out.length ? `✅ ${S.name} sent.` : `⚠️ ${ok} of ${out.length} sent. Press Refresh in a minute before trying again: a task may still have gone through.`) +
        bads.map(o => `\n⚠️ ${short(o.j.r.x)} → ${CLS.GROUPS[o.j.g].name}: ${o.ok ? "not delivered to " + o.fail.map(f => f.name).join(", ") : o.err}`).join("");
      if (ok === out.length) delete dr[S.w + "_" + S.l]; drSave();
      draw(); X().load();
    });
  }

  // ---------- kim qildi ----------
  function matrixHtml(S) {
    const ks = students(S), Rs = S.sent.map(stOf), cs = ks.map(k => S.sent.map((x, j) => cell(x, k, Rs[j])));
    const ahead = S.sent.some(x => !lateOf(x));
    return `<div class="card"><div class="hk-h"><h3>${E(S.w ? lName(S.l) : S.name)}</h3><span class="hk-b">${ahead ? `<button class="btn btn-secondary btn-sm" type="button" id="hkRem">🔔 Remind missing</button>` : ""}<button class="btn btn-secondary btn-sm" type="button" id="hkRef">Refresh</button></span></div>
      <div class="hk-w"><table class="hk-m"><thead><tr><th>Student</th>${S.sent.map((x, j) => {
        const c = cs.map(r => r[j]).filter(q => q.s !== "-"), n = c.filter(done).length;
        return `<th><button type="button" class="hk-t" data-st="${E(x.id)}" title="${E(x.title)}: who submitted, details"><span>${IC[x.sk]}</span>${E(short(x))}</button><small>${Rs[j] ? n + "/" + c.length : "…"}</small>
          <button type="button" class="hk-dd ${lateOf(x) ? "past" : ""}" data-ed="${E(x.id)}" title="Change the deadline">⏰ ${E(dlTxt(new Date(x.info.deadline).getTime()).replace(/^\w+ /, ""))}</button>
          <button type="button" class="hk-dd" data-mg="${E(x.id)}" title="Deadline, more students, delete">⚙️ Manage</button></th>`; }).join("")}<th class="tot">Done</th></tr></thead>
      <tbody>${ks.map((k, i) => { const my = cs[i].filter(c => c.s !== "-"), n = my.filter(done).length, miss = my.filter(c => c.s === "x").length;
        return `<tr class="${miss && !n ? "bad" : ""}"><td>${E(names(k))}</td>${cs[i].map((c, j) => `<td><button type="button" class="hk-c ${c.s}" data-k="${E(k)}" data-id="${E(S.sent[j].id)}" title="${c.s === "-" ? "Send this task to " + E(names(k)) : "Answers, new deadline, reopen"}">${cTxt(c)}</button>${X().extOf(S.sent[j].id, k) ? '<sup title="Deadline extended for this student">⏰</sup>' : ""}</td>`).join("")}<td class="tot"><b>${n}/${my.length}</b></td></tr>`; }).join("")}</tbody></table></div>
      <div class="hk-g"><i class="hk-c v">✓</i> done <i class="hk-c l">late</i> late <i class="hk-c p">part</i> partly done <i class="hk-c x">✕</i> missed <i class="hk-c n">not yet</i> deadline ahead <span>Press a result to see the answers, give a new deadline or reopen the task for that student</span></div></div>`;
  }
  function remind(S, btn) {   // faqat muddati o'tmagan vazifalar (muddatdan keyin havola yopiq)
    const c = CLS.GROUPS[X().group].chat, L = S.sent.filter(x => !lateOf(x)); btn.disabled = true;
    Promise.all(L.map(x => X().api({ admin: "remind", skill: real(x.sk), t: x.t, chat: c, dry: true }))).then(R => {
      const J = L.map((x, i) => ({ x: x, r: R[i] })), er = J.find(j => !j.r.ok); if (er) throw new Error(er.r.error);
      const go = J.filter(j => j.r.list.length); btn.disabled = false;
      if (!go.length) { msg = "✅ Everyone has submitted the tasks whose deadline is still ahead."; draw(); return; }
      if (!confirm(`Send a reminder in ${CLS.GROUPS[X().group].name}?\n\n` + go.map(j => `${short(j.x)} (${j.r.list.length}): ${j.r.list.map(q => q.name).join(", ")}`).join("\n\n"))) return;
      btn.disabled = true; let n = 0; const bad = [];
      return go.reduce((p, j) => p.then(() => X().api({ admin: "remind", skill: real(j.x.sk), t: j.x.t, chat: c })).then(r => { if (r.ok) n += r.sent; else bad.push(short(j.x) + ": " + r.error); }), Promise.resolve())
        .then(() => { msg = `✅ ${n} reminder(s) sent.` + bad.map(b => "\n⚠️ " + b).join(""); draw(); });
    }).catch(e => { msg = "⚠️ " + e.message; draw(); });
  }

  // ---------- oynalar: bitta o'quvchi (muddat, qayta ochish) va vazifani boshqarish ----------
  function dialog(html) {
    let d = $("hkDlg");
    if (!d) { d = document.createElement("dialog"); d.id = "hkDlg"; document.body.appendChild(d); d.addEventListener("click", e => { if (e.target === d) d.close(); }); }
    d.innerHTML = html; d.querySelectorAll("[data-x]").forEach(b => b.onclick = () => d.close());
    if (!d.open) d.showModal();
    return d;
  }
  const say = t => { const m = $("hkDm"); if (m) m.textContent = t; };
  const taskOf = id => { const h = X().log[id], info = infoOf(id, X().group), sk = skOf(h.skill, h.t); return { id: id, sk: sk, t: h.t, title: h.title, info: info, h: h }; };
  const nextEve = () => iso(dayMs(iso(CLS.now()).slice(0, 10)) + DAY).slice(0, 10) + "T20:00";   // ertaga 20:00
  function refresh(x) { X().load(); return X().fetch(real(x.sk), x.t).then(() => redraw(), () => redraw()); }

  function student(id, k) {
    const x = taskOf(id), chat = chatOf(X().group), nm = names(k);
    if (!x.info) return;
    if (x.info.sent.indexOf(k) < 0) return more(id, [k]);
    const R = stOf(x), c = cell(x, k, R), ext = X().extOf(id, k), due = new Date(ext ? ext.at : x.info.deadline).getTime(), past = CLS.now() > due;
    const voice = x.sk === "speaking" && R && !R.prep, full = c.d && c.s !== "p", has = !!c.d;
    // to'xtagan joyidan: chala ish uchun odatiy; to'liq topshirilgan drill / ovozli speaking'da davom ettiradigan narsa yo'q
    const noCont = full && (x.sk === "drill" || voice), dflt = full ? "fresh" : "resume";
    const d = dialog(`<h3>${E(nm)}</h3><div class="muted">${IC[x.sk]} ${E(short(x))}</div>
      <div class="hk-dl2"><i class="hk-c ${c.s}">${cTxt(c)}</i><span>${has ? "submitted" : past ? "not submitted" : "waiting"} · ⏰ ${E(dlTxt(due))}${ext ? " (personal)" : ""}</span>${has ? `<button class="btn btn-secondary btn-sm" type="button" id="hkAns">👁 Open the answers</button>` : ""}</div>
      <fieldset><legend>${has || past ? "↺ Reopen" : "⏰ New deadline"} for ${E(nm.split(" ")[0])}</legend>
        <label class="hk-o ${noCont ? "dis" : ""}"><input type="radio" name="hkMode" value="resume" ${dflt === "resume" ? "checked" : ""} ${noCont ? "disabled" : ""}><span><b>Continue from where they stopped</b><small>${noCont ? "Everything is already done in this task, there is nothing to continue." : x.sk === "listening" ? "The chosen answers stay, the audio plays from the beginning." : voice ? "Recorded answers stay, only the missing questions are open." : "Everything done so far stays in place."}</small></span></label>
        <label class="hk-o"><input type="radio" name="hkMode" value="fresh" ${dflt === "fresh" ? "checked" : ""}><span><b>Start from zero</b><small>The task opens empty.${has ? " The old work leaves this table; a copy stays in the archive sheet." : ""}</small></span></label>
        <label class="hk-f">New deadline <input type="datetime-local" class="hk-dl" id="hkNd" value="${E(past ? nextEve() : iso(due).slice(0, 16))}"></label>
        <label class="hk-f"><input type="checkbox" id="hkNt" checked> Tell the student in the cabinet</label>
        <button class="btn btn-orange" type="button" id="hkRo">${has || past ? "↺ Reopen" : "Save"}</button>
      </fieldset>
      ${ext ? `<button class="hk-l" type="button" id="hkXd">✕ Cancel the personal deadline (${E(ext.text)})</button>` : ""}
      <div class="msg" id="hkDm"></div><div class="hk-de"><button class="btn btn-secondary" type="button" data-x>Close</button></div>`);
    if (has) $("hkAns").onclick = () => { d.close(); X().detail(x.h, k); };
    const nd = () => {   // {date, time} | {} (muddat o'zgarmagan) | null (xato)
      const v = $("hkNd").value, ms = new Date(v.slice(0, 16) + ":00+05:00").getTime();
      if (!v || isNaN(ms)) { say("⚠️ Choose the new deadline"); return null; }
      if (ms <= CLS.now()) { say("⚠️ The new deadline is in the past"); return null; }
      if (!past && v.slice(0, 16) === iso(due).slice(0, 16)) return {};
      if (ms <= new Date(x.info.deadline).getTime()) { say("⚠️ It must be later than the group deadline (" + x.info.deadline_text + ")"); return null; }
      return { date: v.slice(0, 10), time: v.slice(11, 16) };
    };
    const run = (btn, body, done) => {
      const b = d.querySelectorAll("button"); b.forEach(q => q.disabled = true); say("Saving…");
      X().api(body).then(r => { if (!r.ok) throw new Error(r.error || "Error"); if (r.ext) X().setExt(r.ext); d.close(); msg = done(r); draw(); return refresh(x); })
        .catch(e => { b.forEach(q => q.disabled = false); say("⚠️ " + e.message); });
    };
    $("hkRo").onclick = e => {
      const n = nd(); if (!n) return; const mode = d.querySelector("[name=hkMode]:checked").value;
      if (!has && mode === "resume") {   // topshirmagan: ishi qurilmasida / qoralamada turibdi, faqat muddat kerak
        if (!n.date) { say("⚠️ Choose a later deadline first"); return; }
        run(e.currentTarget, { admin: "hw_ext", id: id, chat: chat, k: k, notify: $("hkNt").checked, ...n }, r => `✅ ${nm}: new deadline ${r.deadline_text} for ${short(x)}.`); return;
      }
      if (mode === "fresh" && has && !confirm(`${nm}: open "${short(x)}" from zero?\n\nThe submitted work leaves the table (a copy stays in the archive sheet).`)) return;
      run(e.currentTarget, { admin: "hw_reopen", skill: real(x.sk), t: x.t, k: k, chat: chat, mode: mode, notify: $("hkNt").checked, ...n }, r => `✅ ${nm}: ${short(x)} is open again, ${mode === "fresh" ? "from zero" : "continues from where they stopped"}. Deadline: ${r.deadline_text}.`);
    };
    if ($("hkXd")) $("hkXd").onclick = e => run(e.currentTarget, { admin: "hw_ext", id: id, chat: chat, k: k, del: true }, () => `✅ ${nm}: the group deadline applies again.`);
  }

  function manage(id) {
    const x = taskOf(id), g = X().group, left = X().keys(g).filter(k => x.info.sent.indexOf(k) < 0), og = ["morning", "afternoon"].filter(q => q !== g && CLS.GROUPS[q] && ["morning", "afternoon"].indexOf(g) >= 0 && infoOf(id, q))[0];
    const d = dialog(`<h3>${IC[x.sk]} ${E(short(x))}</h3><div class="muted">${E(CLS.GROUPS[g].name)} · sent to ${x.info.sent.length} · ⏰ ${E(x.info.deadline_text)}</div>
      <div class="hk-ms"><button class="btn btn-secondary" type="button" id="hkM1">⏰ Change the deadline for the group</button>
      <button class="btn btn-secondary" type="button" id="hkM2" ${left.length ? "" : "disabled"}>➕ Send to more students${left.length ? ` (${left.length} without it)` : ": everyone has it"}</button>
      <button class="btn btn-secondary" type="button" id="hkM3">📋 Who submitted, details</button>
      <button class="btn btn-secondary hk-del" type="button" id="hkM4">🗑 Delete this task</button></div>
      <div class="muted hk-n2">For one student: press their result in the table.</div>
      <div class="msg" id="hkDm"></div><div class="hk-de"><button class="btn btn-secondary" type="button" data-x>Close</button></div>`);
    $("hkM1").onclick = () => { d.close(); X().deadline(id, chatOf(g)); };
    $("hkM2").onclick = () => more(id, []);
    $("hkM3").onclick = () => { d.close(); X().status(id); $("hwStCard").scrollIntoView({ behavior: "smooth", block: "start" }); };
    $("hkM4").onclick = () => {
      dialog(`<h3>🗑 Delete “${E(short(x))}”?</h3><p>It disappears from this table and from the students' cabinets. Work already submitted stays in the results sheet, and you can send the task again later.</p>
        ${og ? `<label class="hk-f"><input type="checkbox" id="hkD2"> Also delete it in ${E(CLS.GROUPS[og].name)}</label>` : ""}
        <div class="msg" id="hkDm"></div><div class="hk-de"><button class="btn btn-secondary" type="button" data-x>Keep it</button><button class="btn hk-del" type="button" id="hkD1">🗑 Delete in ${E(CLS.GROUPS[g].name)}</button></div>`);
      if ($("hkD2")) $("hkD2").onchange = e => { $("hkD1").textContent = "🗑 Delete in " + (e.target.checked ? "both groups" : CLS.GROUPS[g].name); };
      $("hkD1").onclick = () => {
        const G = [g].concat($("hkD2") && $("hkD2").checked ? [og] : []); $("hkD1").disabled = true; say("Deleting…");
        G.reduce((p, q) => p.then(() => X().api({ admin: "hw_delete", id: id, chat: chatOf(q) })).then(r => { if (!r.ok) throw new Error(CLS.GROUPS[q].name + ": " + (r.error || "Error")); }), Promise.resolve())
          .then(() => { d.close(); X().closeSt(); msg = `✅ ${short(x)} deleted in ${G.map(q => CLS.GROUPS[q].name).join(" + ")}.`; G.forEach(q => X().drop(id, chatOf(q))); redraw(); X().load(); })
          .catch(e => { $("hkD1").disabled = false; say("⚠️ " + e.message); X().load(); });
      };
    };
  }

  function more(id, pick) {   // yuborilgan vazifani yana bir nechta o'quvchiga; guruh muddati o'zgarmaydi, o'tgan bo'lsa ularga alohida muddat
    const x = taskOf(id), g = X().group, chat = chatOf(g), left = X().keys(g).filter(k => x.info.sent.indexOf(k) < 0), past = lateOf(x), dl = tash(new Date(x.info.deadline).getTime()).toISOString();
    const d = dialog(`<h3>➕ Send to more students</h3><div class="muted">${IC[x.sk]} ${E(short(x))}</div>
      <div class="hk-ps">${chips(left, k => pick.indexOf(k) >= 0, "data-mk")}</div>
      ${past ? `<label class="hk-f">The group deadline has passed. Deadline for them <input type="datetime-local" class="hk-dl" id="hkNd" value="${E(nextEve())}"></label>` : `<div class="hk-f muted">Same deadline as the group: ⏰ ${E(x.info.deadline_text)}</div>`}
      <div class="msg" id="hkDm"></div><div class="hk-de"><button class="btn btn-secondary" type="button" data-x>Close</button><button class="btn btn-orange" type="button" id="hkMs">📤 Send</button></div>`);
    $("hkMs").onclick = () => {
      const ks = Array.from(d.querySelectorAll("[data-mk]:checked")).map(c => c.dataset.mk), v = past ? $("hkNd").value : "";
      if (!ks.length) { say("⚠️ Choose at least one student"); return; }
      if (past && !(new Date(v.slice(0, 16) + ":00+05:00").getTime() > CLS.now())) { say("⚠️ Choose a deadline in the future"); return; }
      $("hkMs").disabled = true; say("Sending…");
      X().api({ admin: "hw_send", skill: real(x.sk), t: x.t, chat: chat, date: dl.slice(0, 10), time: dl.slice(11, 16), keys: ks, add: true, ...(x.info.set ? { set: x.info.set } : {}) }).then(r => {
        if (!r.ok) throw new Error(r.error || "Error");
        return past ? ks.reduce((p, k) => p.then(() => X().api({ admin: "hw_ext", id: id, chat: chat, k: k, date: v.slice(0, 10), time: v.slice(11, 16), notify: true })).then(q => { if (!q.ok) throw new Error(names(k) + ": sent, but the deadline was not saved: " + q.error); X().setExt(q.ext); }), Promise.resolve()) : null;
      }).then(() => { d.close(); msg = `✅ ${short(x)} sent to ${ks.map(names).join(", ")}.`; draw(); return refresh(x); }).catch(e => { $("hkMs").disabled = false; say("⚠️ " + e.message); X().load(); });
    };
  }

  // ---------- chizish ----------
  function draw() {
    const box = $("hkBox"), C = X(); if (!box || !C) return;
    $("hkOld").classList.toggle("hide", !other);
    if (week == null) pickNow();
    const ae = document.activeElement;   // muddat yozilayotganda yoki ro'yxat ochiqligida fon yangilanishi xalaqit bermasin
    if (box.contains(ae) && /^(INPUT|SELECT)$/.test(ae.tagName) && ae.type !== "checkbox" && !draw.force) { draw.wait = 1; return; }
    draw.wait = 0; draw.force = 0;
    const LS = lessons(), ea = week === 0 ? LS : earlier();
    if (week === 0 && !(LS[les - 1])) les = LS.length;
    const top = `<div class="hk-top"><h2>Home task</h2>${other ? "" : `<div class="hk-wk">${ea.length ? `<button type="button" data-w="0" class="${week === 0 ? "on" : ""}">Earlier</button>` : ""}${Array.from({ length: WEEKS }, (_, i) => `<button type="button" data-w="${i + 1}" class="${week === i + 1 ? "on" : ""}" aria-label="Week ${i + 1}">${week === i + 1 ? "Week " : ""}${i + 1}</button>`).join("")}</div>`}
      <button type="button" class="btn btn-secondary btn-sm" id="hkOther">${other ? "← Back to weeks" : "⋯ Other tasks"}</button></div>`;
    if (other) { box.innerHTML = top; bind(null); return; }
    const S = LS[les - 1], wait = !C.log;
    const sw = (box.querySelector(".hk-w") || {}).scrollLeft || 0;
    box.innerHTML = top + `<div class="hk-ls ${week ? "w4" : ""}">${LS.map((s, i) => {
      const p = s.sent.length ? pct(s) : null, at = s.sent.length ? s.sent[0].info.at : "";
      return `<button type="button" data-l="${i + 1}" class="${i + 1 === les ? "on" : ""} ${s.l === EX ? "ex" : ""}"><b>${week ? (s.l === EX ? "Extra" : "Lesson " + s.l) : E(s.name)}</b><small>${s.l === EX ? (s.sent.length ? s.sent.length + (s.sent.length > 1 ? " tasks" : " task") : "Between lessons, Sunday") : dTxt(at ? new Date(at).getTime() : planned(s.w, s.l)) + (week ? " · " + FOCUS[s.l - 1] : "")}</small><em class="${s.sent.length ? "ok" : s.open.length ? "rd" : ""}">${wait ? "…" : s.sent.length ? "✓ Sent" + (p == null ? "" : " · " + p + "%") : s.open.length ? "Ready to send" : s.l === EX ? "➕ Add a task" : !C.wTasks ? "…" : "No tasks yet"}</em></button>`; }).join("")}</div>
      ${msg ? `<div class="msg hk-msg">${E(msg)}</div>` : ""}` + (wait ? `<div class="card muted">${window.HWK.err ? "⚠️ " + E(window.HWK.err) + ` <button class="btn btn-secondary btn-sm" type="button" id="hkRetry">Try again</button>` : "Loading…"}</div>` : S ? (S.sent.length ? matrixHtml(S) : "") + (week && (S.open.length || !S.sent.length) ? pickHtml(S) : S.sent.length && week ? `<div class="hk-add"><button class="hk-l" type="button" data-addb2>➕ Add another task${S.l === EX ? "" : " to this lesson"}</button></div>` : "") : "");
    const w2 = box.querySelector(".hk-w"); if (w2) w2.scrollLeft = sw;
    bind(S);
    if (C.tab() !== "hw") return;
    if (!C.wTasks && !draw.w) { draw.w = 1; C.wLoad().then(draw); }
    if (!C.sTasks && !draw.s) { draw.s = 1; C.sLoad().then(draw); }
    if (S && !wait) fetchAll(S).then(() => LS.reduce((p, s) => p.then(() => s === S ? null : fetchAll(s)), Promise.resolve()));   // avval tanlangan dars, keyin qolgan ikkitasi (foizlar)
  }
  function redraw() { draw.force = 1; draw(); }
  function bind(S) {
    const box = $("hkBox"), all = (q, f) => box.querySelectorAll(q).forEach(f), closeSt = () => X().closeSt();
    $("hkOther").onclick = () => { other = !other; msg = ""; closeSt(); redraw(); X().showList(); };
    all("[data-w]", b => b.onclick = () => { week = +b.dataset.w; les = week ? 1 : earlier().length; if (week) { const L = lessons(); les = (L.slice(0, 3).findIndex(s => !s.sent.length) + 1) || 3; } msg = ""; closeSt(); redraw(); });
    all("[data-l]", b => b.onclick = () => { les = +b.dataset.l; msg = ""; closeSt(); redraw(); });
    if ($("hkRetry")) $("hkRetry").onclick = () => { window.HWK.err = ""; redraw(); X().load(); };
    if (!S) return;
    // jadval
    all("[data-k]", b => b.onclick = () => student(b.dataset.id, b.dataset.k));
    all("[data-mg]", b => b.onclick = () => manage(b.dataset.mg));
    all("[data-st]", b => b.onclick = () => { X().status(b.dataset.st); $("hwStCard").scrollIntoView({ behavior: "smooth", block: "start" }); });
    all("[data-ed]", b => b.onclick = () => X().deadline(b.dataset.ed, chatOf(X().group)));
    if ($("hkRef")) $("hkRef").onclick = () => { msg = ""; X().load(); fetchAll(S, true); };
    if ($("hkRem")) $("hkRem").onclick = e => remind(S, e.currentTarget);
    if (!S.w) return;
    // ro'yxat
    const D = dOf(S), byId = id => S.open.find(x => x.id === id);
    all("[data-ck]", c => c.onchange = () => { if (c.checked) delete D.off[c.dataset.ck]; else D.off[c.dataset.ck] = 1; drSave(); redraw(); });
    all("[data-dl]", i => { i.onchange = () => { D.dl[i.dataset.dl] = i.value; drSave(); msg = ""; }; i.onblur = () => { if (draw.wait) setTimeout(draw, 0); }; });
    all("[data-same]", b => b.onclick = () => { const v = box.querySelector("[data-dl]").value; S.open.forEach(x => { D.dl[x.id] = v; }); drSave(); redraw(); });
    all("[data-rm]", b => b.onclick = () => { D.add = D.add.filter(i => i !== b.dataset.rm); drSave(); redraw(); });
    all("[data-pv]", b => b.onclick = () => {   // o'quvchi ko'radigan sahifa (namuna o'quvchi)
      const x = byId(b.dataset.pv), dl = D.dl[x.id] || defDl(x, S), w = window.open("", "_blank");
      X().api({ admin: "hw_send", dry: true, skill: real(x.sk), t: x.t, chat: CLS.GROUPS[X().group].chat, date: dl.slice(0, 10), time: dl.slice(11, 16), set: S.name }).then(r => {
        if (!r.ok || !r.pv_url) throw new Error(r.error || "No preview for this task");
        if (w) w.location = r.pv_url; else location.href = r.pv_url;
      }).catch(e => { if (w) w.close(); msg = "⚠️ " + e.message; redraw(); });
    });
    const fill = () => { const sk = $("hkAddSk").value, T = catalog().filter(x => x.sk === sk && !infoOf(x.id, X().group) && !S.open.some(o => o.id === x.id)); $("hkAddT").innerHTML = T.map(x => `<option value="${E(x.id)}">${E(x.title)}</option>`).join("") || "<option value=''>No tasks left</option>"; };
    all("[data-addb]", b => b.onclick = () => { $("hkAddBox").classList.toggle("hide"); fill(); });
    if ($("hkAddSk")) { if (!$("hkAddBox").classList.contains("hide")) fill(); $("hkAddSk").onchange = fill; $("hkAddOk").onclick = () => { const v = $("hkAddT").value; if (!v) return; D.add.push(v); drSave(); redraw(); }; }
    all("[data-addb2]", b => b.onclick = () => { b.parentNode.outerHTML = pickHtml(S); bind(S); $("hkAddBox").classList.remove("hide"); fillNow(); });
    const fillNow = () => { if ($("hkAddSk")) $("hkAddSk").onchange(); };
    all("#hkBoth button", b => b.onclick = () => { X().setBoth(b.dataset.b === "1"); redraw(); });
    all("[data-who]", b => b.onclick = () => { D.who = b.dataset.who === "1" ? D.who || [] : null; drSave(); redraw(); });
    all("[data-wall]", b => b.onclick = () => { D.who = b.dataset.wall === "1" ? targets().reduce((a, g) => a.concat(X().keys(g)), []) : []; drSave(); redraw(); });
    all("[data-wk]", c => c.onchange = () => { D.who = D.who.filter(k => k !== c.dataset.wk).concat(c.checked ? [c.dataset.wk] : []); drSave(); redraw(); });
    if ($("hkSend")) $("hkSend").onclick = () => send(S);
  }
  window.addEventListener("cls-tab", e => { if (e.detail === "hw") draw(); });
  window.addEventListener("cls-group", () => { if (!sending) msg = ""; X() && X().closeSt(); redraw(); });
  window.HWK = { draw: draw, weekly: () => !other, student: student };
})();
