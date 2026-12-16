// Ustoz sahifasi: Integrated bo'limi (16.12) — 2-bosqich mavzuli integratsiyalashgan darslar.
// Ro'yxat + darsni guruh uchun ochish (sessions/<sid> skill:"lesson", current/<group>) + yopish.
// O'quvchilar odatdagi sinf havolasi orqali kiradi (class/index.html -> lesson/ -> lNN.html).
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const TP = () => window.CLS_TP || {};
  const base = "../lesson/";
  let L = null, cur = null, group = null;
  const randKey = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnopqrstuvwxyz23456789"[b % 33]).join("");
  const tUrl = sid => `${base}${cur && cur.test || "l01"}.html?role=t&s=${encodeURIComponent(sid)}${CLS.emu}`;

  function shell() {
    const box = $("igBox"); if (!box || box.dataset.ok) return; box.dataset.ok = 1;
    box.innerHTML = `<div id="igLive"></div><div class="card"><div class="card-header"><h3 class="card-title">Integrated lessons</h3><span class="badge b-mut">Stage 2 · topic-based</span></div><div id="igList" class="muted">Loading…</div><div class="msg" id="igMsg"></div></div>`;
    box.addEventListener("click", e => {
      const b = e.target.closest("button[data-start],button#igEnd"); if (!b) return;
      if (b.id === "igEnd") endLesson(); else startLesson(b.dataset.start);
    });
  }
  function draw() {
    if (!L) return;
    const g = TP().group ? TP().group() : null, gn = g && CLS.GROUPS[g] ? CLS.GROUPS[g].name : "";
    const open = cur && cur.sid;
    $("igLive").innerHTML = open && cur.skill === "lesson" ? `<div class="card" style="border:2px solid var(--primary,#EA580C)"><div class="card-header"><h3 class="card-title">🟢 Lesson is on: ${esc(cur.title || cur.test)}</h3><span class="badge b-mut">${esc(gn)}</span></div>
      <p class="muted">Students press the usual "Darsga kirish" button in their kabinet and land on the part you are on.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn btn-primary" target="_blank" href="${tUrl(cur.sid)}">🧑‍🏫 Open teacher view</a><button class="btn btn-secondary" id="igEnd">■ End lesson</button></div></div>` : "";
    $("igList").classList.remove("muted");
    $("igList").innerHTML = L.map(x => `<div class="ig-row${x.ready ? "" : " ig-off"}">
        <div class="ig-n">${x.n}</div>
        <div class="ig-t"><b>${x.n} · ${esc(x.title)}</b><small>${esc(x.topic)} · ${esc(x.deep)} deep${x.date ? " · " + esc(x.date) : ""}</small></div>
        ${x.ready ? `<div class="ig-b">${open ? "" : `<button class="btn btn-primary btn-sm" data-start="${x.id}">▶ Start for ${esc(gn || "group")}</button>`}<a class="btn btn-secondary btn-sm" target="_blank" href="${base}${x.id}.html">👁 Preview</a></div>` : `<span class="badge b-mut">In preparation</span>`}
      </div>`).join("");
  }
  function watch() {
    group = TP().group ? TP().group() : null;
    if (!group || !window.CLS) { cur = null; draw(); return; }
    CLS.db.ref("current/" + group).get().then(c => { cur = c.val(); draw(); }).catch(() => { cur = null; draw(); });
  }
  function startLesson(id) {
    const x = L.find(y => y.id === id); group = TP().group ? TP().group() : null;
    if (!x || !group) return;
    const busy = TP().busy && TP().busy();
    if (busy) { $("igMsg").textContent = "⚠️ Another lesson is open in this group: " + busy + ". End it first."; return; }
    const w = window.open("", "_blank");   // popup blocker: open the window during the click
    $("igMsg").textContent = "Opening…";
    CLS.db.ref("current/" + group).get().then(cs => {
      if (cs.val() && cs.val().sid) throw new Error("Another lesson is open in this group. Reload the page.");
      const d = new Date(CLS.now()), sid = `g_${id}_${group}_${d.toISOString().slice(0, 10).replace(/-/g, "")}_${randKey(5)}`;
      const s = { skill: "lesson", test: id, title: `${x.n} · ${x.title}`, group: group, chat: CLS.GROUPS[group].chat, state: "run", created: CLS.TS, startAt: CLS.TS, part: "v", partAt: CLS.TS, sl: { i: 0 } };
      return CLS.db.ref("sessions/" + sid).set(s).then(() => CLS.db.ref("current/" + group).set({ sid: sid, skill: "lesson", test: id, title: s.title })).then(() => sid);
    }).then(sid => {
      $("igMsg").textContent = ""; cur = { sid: sid, skill: "lesson", test: id, title: `${x.n} · ${x.title}` }; draw();
      if (w) w.location = tUrl(sid);
      if (TP().rewatch) TP().rewatch();
    }).catch(e => { if (w) w.close(); $("igMsg").textContent = "⚠️ " + e.message; });
  }
  function endLesson() {
    if (!cur || !cur.sid || !confirm("End the lesson for everyone?")) return;
    const sid = cur.sid;
    CLS.db.ref("sessions/" + sid).update({ state: "closed", closedAt: CLS.TS })
      .then(() => CLS.db.ref("current/" + group).remove())
      .then(() => { cur = null; draw(); if (TP().rewatch) TP().rewatch(); })
      .catch(e => { $("igMsg").textContent = "⚠️ " + e.message; });
  }
  function init() {
    shell();
    if (!L) fetch(base + "lessons.json?v=" + Date.now()).then(r => r.json()).then(x => { L = x; watch(); }).catch(() => { $("igList").textContent = "⚠️ Lesson list did not load."; });
    else watch();
  }
  const st = document.createElement("style");
  st.textContent = `.ig-row{display:flex;align-items:center;gap:14px;padding:14px 4px;border-bottom:1px solid var(--line,#ECECEA)}.ig-row:last-child{border-bottom:0}
.ig-n{width:40px;height:40px;border-radius:12px;background:#FFF1E6;color:#C2410C;font-weight:700;display:grid;place-items:center;flex:none}
.ig-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.ig-t small{color:var(--muted,#71717A)}
.ig-b{display:flex;gap:8px;flex-wrap:wrap}.ig-off{opacity:.55}
@media(max-width:600px){.ig-row{flex-wrap:wrap}.ig-b{width:100%}.ig-b a,.ig-b button{flex:1;text-align:center}}`;
  document.head.appendChild(st);
  window.addEventListener("cls-tab", e => { if (e.detail === "integrated") init(); });
  window.addEventListener("cls-group", () => { if ($("igBox") && $("igBox").dataset.ok) watch(); });
  try { if (localStorage.getItem("cls_tab") === "integrated") setTimeout(init, 0); } catch (e) {}
})();
