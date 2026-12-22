// Ustoz sahifasi: Integrated bo'limi — 2-bosqich mavzuli darslar (dizayn A "Course map", 16.12).
// Ro'yxat: "Next lesson" kartasi + 8 hafta x 3 dars xaritasi. Dars ochilsa ustoz ko'rinishi shu panel ichida (iframe, embed=1).
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const TP = () => window.CLS_TP || {};
  const base = "../lesson/";
  const PARTS = [["Vocab", 10], ["Grammar", 20], ["Reading", 30], ["Listening", 10], ["Writing", 10], ["Speaking", 20]];
  const IC = { Reading: "📖", Writing: "✍️", "Listening + Speaking": "🎧🗣️" };
  const DAY = [["Lesson A", "📖 Reading"], ["Lesson B", "✍️ Writing"], ["Lesson C", "🎧🗣️ L + S"]];
  let D = null, cur = null, group = null;
  const randKey = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnopqrstuvwxyz23456789"[b % 33]).join("");
  const gName = () => { const g = TP().group ? TP().group() : null; return g && CLS.GROUPS[g] ? CLS.GROUPS[g].name : "group"; };

  function shell() {
    const box = $("igBox"); if (!box || box.dataset.ok) return; box.dataset.ok = 1;
    box.innerHTML = `<div id="igMain" class="muted">Loading…</div><div class="msg" id="igMsg"></div>`;
    box.addEventListener("click", e => {
      const b = e.target.closest("button[data-start],button#igEnd,button#igScr"); if (!b) return;
      if (b.id === "igScr") { const w = window.open(`${base}${cur.test || "l01"}.html?screen=1&s=${encodeURIComponent(cur.sid)}${CLS.emu}`, "lessonScreen", "popup,width=1280,height=760"); if (w) w.focus(); return; }
      if (b.id === "igEnd") endLesson(); else startLesson(b.dataset.start);
    });
  }
  function parts(deep, mins, names) { return `<div class="ig-parts">${(names ? names.map(x => [x, 10]) : PARTS).map((p0, i) => [p0[0], mins && mins[i] != null ? mins[i] : p0[1]]).map(p => `<div class="${deep.indexOf(p[0]) === 0 || (deep.indexOf("Listening") === 0 && p[0] === "Speaking") ? "dp" : ""}" style="flex:${p[1] + 14}">${p[0]} ${p[1]}′</div>`).join("")}</div>`; }
  function drawList() {
    const pilots = D.lessons.filter(x => x.pilot), L = D.lessons.filter(x => !x.pilot), nx = L.find(x => x.ready) || L[0], wk = D.weeks[nx.w - 1] || ["", ""];
    $("igMain").classList.remove("muted");
    $("igMain").innerHTML = `<div class="ig-head"><div><h2>Integrated lessons</h2><div class="muted">Stage 2 · 8 weeks · 24 lessons · one topic a week</div></div></div>
    ${pilots.map(x => `<div class="card ig-pilot"><div class="ig-k">Pilot lesson</div><div class="ig-h">${esc(x.n)} · ${esc(x.title)}</div>
      <div class="muted">2 hours</div>${parts("", x.parts, x.names)}<div class="ig-sm"><b>Grammar:</b> ${esc(x.grammar)}</div>
      <div class="ig-btns"><button class="btn btn-primary" data-start="${x.id}">▶ Start for ${esc(gName())}</button><a class="btn btn-secondary" target="_blank" href="${base}${x.id}.html">👁 Preview</a></div></div>`).join("")}
    <div class="ig-hero"><div class="card ig-next"><div class="ig-k">Next lesson</div><div class="ig-h">${nx.n} · ${esc(nx.title)}</div>
      <div class="muted">Week ${nx.w} · ${esc(wk[0])} · ${IC[nx.deep] || ""} ${esc(nx.deep)} deep · 2 hours</div>${parts(nx.deep, nx.parts)}
      ${nx.grammar ? `<div class="ig-sm"><b>Grammar:</b> ${esc(nx.grammar)}</div>` : ""}
      <div class="ig-btns">${nx.ready ? `<button class="btn btn-primary" data-start="${nx.id}">▶ Start for ${esc(gName())}</button><a class="btn btn-secondary" target="_blank" href="${base}${nx.id}.html">👁 Preview</a>` : `<span class="badge b-mut">In preparation</span>`}</div></div>
      <div class="card"><b>Before class</b><div class="ig-sm muted" style="margin:4px 0 12px">Shown here once stage 2 starts</div>
      <div class="ig-kv"><span>Pre-class words learned</span><span class="muted">—</span></div><div class="ig-kv"><span>Last lesson summary</span><span class="muted">—</span></div><div class="ig-kv"><span>Drill from last lesson</span><span class="muted">—</span></div></div></div>
    <h3 class="ig-mh">Course map</h3>
    ${D.weeks.map((w, i) => `<div class="ig-week"><div class="ig-wk"><b>${w[1]} Week ${i + 1}</b><span>${esc(w[0])}</span></div>${[0, 1, 2].map(j => {
      const l = L.find(x => x.w === i + 1 && x.n === i * 3 + j + 1);
      if (!l) return `<div class="ig-l soon"><span class="ig-dl">${DAY[j][1]}</span><span class="ig-t">${i * 3 + j + 1}</span></div>`;
      return `<div class="ig-l ${l === nx && l.ready ? "on" : l.ready ? "" : "prep"}"><span class="ig-dl">${IC[l.deep] || ""} ${esc(l.deep)}</span><span class="ig-t">${l.n} · ${esc(l.title)}</span>${l.ready ? `<span class="ig-row2"><span class="ig-ok">Ready</span>${l === nx ? "" : `<button class="btn btn-secondary btn-sm" data-start="${l.id}">▶ Start</button>`}</span>` : `<span class="ig-sm muted">In preparation</span>`}</div>`;
    }).join("")}</div>`).join("")}`;
  }
  function drawLive() {
    const url = `${base}${cur.test || "l01"}.html?role=t&embed=1&s=${encodeURIComponent(cur.sid)}${CLS.emu}`;
    if ($("igFrame") && $("igFrame").dataset.sid === cur.sid) return;
    $("igMain").classList.remove("muted");
    $("igMain").innerHTML = `<div class="ig-livebar"><span class="muted">${esc(gName())} · lesson is on</span><span style="flex:1"></span><button class="btn btn-primary btn-sm" id="igScr">🖥 Open presentation window</button><a class="btn btn-secondary btn-sm" target="_blank" href="${url.replace("&embed=1", "")}">⧉ Teacher view in new tab</a><button class="btn btn-secondary btn-sm" id="igEnd">■ End lesson</button></div>
    <iframe id="igFrame" data-sid="${esc(cur.sid)}" src="${url}" title="Lesson"></iframe>`;
    fit();
  }
  function fit() { const f = $("igFrame"); if (!f) return; const top = f.getBoundingClientRect().top + scrollY; f.style.height = Math.max(560, innerHeight - Math.min(top, 140) - 16) + "px"; }
  addEventListener("resize", fit);
  function draw() { if (!D) return; if (cur && cur.sid && cur.skill === "lesson") drawLive(); else drawList(); }
  function watch() {
    group = TP().group ? TP().group() : null;
    if (!group || !window.CLS) { cur = null; draw(); return; }
    CLS.db.ref("current/" + group).get().then(c => { cur = c.val(); draw(); }).catch(() => { cur = null; draw(); });
  }
  function startLesson(id) {
    const x = D.lessons.find(y => y.id === id); group = TP().group ? TP().group() : null;
    if (!x || !group) return;
    const busy = TP().busy && TP().busy();
    if (busy) { $("igMsg").textContent = "⚠️ Another lesson is open in this group: " + busy + ". End it first."; return; }
    $("igMsg").textContent = "Opening…";
    CLS.db.ref("current/" + group).get().then(cs => {
      if (cs.val() && cs.val().sid) throw new Error("Another lesson is open in this group. Reload the page.");
      const d = new Date(CLS.now()), sid = `g_${id}_${group}_${d.toISOString().slice(0, 10).replace(/-/g, "")}_${randKey(5)}`;
      const s = { skill: "lesson", test: id, title: `${x.n} · ${x.title}`, group: group, chat: CLS.GROUPS[group].chat, state: "run", created: CLS.TS, startAt: CLS.TS, part: x.start || "v", partAt: CLS.TS, sl: { i: 0 } };
      return CLS.db.ref("sessions/" + sid).set(s).then(() => CLS.db.ref("current/" + group).set({ sid: sid, skill: "lesson", test: id, title: s.title })).then(() => sid);
    }).then(sid => {
      $("igMsg").textContent = ""; cur = { sid: sid, skill: "lesson", test: id, title: `${x.n} · ${x.title}` }; draw();
      if (TP().rewatch) TP().rewatch();
    }).catch(e => { $("igMsg").textContent = "⚠️ " + e.message; });
  }
  function endLesson() {
    if (!cur || !cur.sid || !confirm("End the lesson for everyone?")) return;
    CLS.db.ref("sessions/" + cur.sid).update({ state: "closed", closedAt: CLS.TS })
      .then(() => CLS.db.ref("current/" + group).remove())
      .then(() => { cur = null; draw(); if (TP().rewatch) TP().rewatch(); })
      .catch(e => { $("igMsg").textContent = "⚠️ " + e.message; });
  }
  function init() {
    shell();
    if (!D) fetch(base + "lessons.json?v=" + Date.now()).then(r => r.json()).then(x => { D = x; watch(); }).catch(() => { $("igMain").textContent = "⚠️ Lesson list did not load."; });
    else watch();
  }
  const st = document.createElement("style");
  st.textContent = `#igBox h2{margin:0 0 2px;font-size:1.6rem;letter-spacing:-.02em}
.ig-head{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:16px}
.ig-pilot{margin-bottom:18px}
.ig-hero{display:grid;grid-template-columns:1.35fr 1fr;gap:18px;margin-bottom:22px}
.ig-next{background:linear-gradient(135deg,#FFF4EC,#fff 60%)!important;border:2px solid #FFD9C2!important}
.ig-k{font-size:.8rem;font-weight:700;color:var(--primary,#E8590C);letter-spacing:.06em;text-transform:uppercase}
.ig-h{font-size:1.9rem;font-weight:800;letter-spacing:-.02em;margin:4px 0 2px}
.ig-parts{display:flex;gap:4px;margin:14px 0 10px}.ig-parts div{height:32px;border-radius:9px;display:grid;place-items:center;font-size:.72rem;font-weight:700;color:#52525B;background:#F1F1EF;white-space:nowrap;overflow:hidden;min-width:0;padding:0 4px}
.ig-parts div.dp{background:var(--primary,#E8590C);color:#fff}
.ig-sm{font-size:.85rem}.ig-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.ig-kv{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #F1F1EF}
.ig-mh{margin:0 0 12px}
.ig-week{display:grid;grid-template-columns:140px repeat(3,1fr);gap:10px;margin-bottom:10px}
.ig-wk{padding:10px 2px}.ig-wk b{display:block}.ig-wk span{font-size:.82rem;color:var(--muted,#71717A)}
.ig-l{background:#fff;border-radius:16px;padding:12px 14px;border:1px solid var(--border,#E7E7E4);display:flex;flex-direction:column;gap:5px;min-height:84px}
.ig-l .ig-t{font-weight:700}.ig-l.on{border:2px solid var(--primary,#E8590C);box-shadow:0 6px 18px rgba(232,89,12,.14)}
.ig-l.prep{opacity:.65}.ig-l.soon{opacity:.45;border-style:dashed;background:transparent}
.ig-dl{font-size:.75rem;font-weight:700;color:var(--muted,#71717A)}
.ig-row2{display:flex;align-items:center;justify-content:space-between;gap:6px}.ig-ok{background:#FFF1E6;color:#C2410C;border-radius:999px;padding:2px 10px;font-size:.78rem;font-weight:700}
.ig-livebar{display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap}
#igFrame{width:100%;border:0;border-radius:18px;background:#F3F3F0;display:block}
@media(max-width:860px){.ig-hero{grid-template-columns:1fr}.ig-week{grid-template-columns:1fr 1fr 1fr}.ig-wk{grid-column:1/-1;padding:4px 2px 0}.ig-parts div{font-size:.62rem}}`;
  document.head.appendChild(st);
  window.addEventListener("cls-tab", e => { if (e.detail === "integrated") { init(); setTimeout(fit, 50); } });
  window.addEventListener("cls-group", () => { if ($("igBox") && $("igBox").dataset.ok) watch(); });
  try { if (localStorage.getItem("cls_tab") === "integrated") setTimeout(init, 0); } catch (e) {}
})();
