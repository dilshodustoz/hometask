// Ustoz sahifasi: 🧩 Integrated bo'limi (16.12) — 2-bosqich mavzuli integratsiyalashgan darslar ro'yxati.
// Hozircha: ro'yxat + dars sahifasini o'quvchi / ustoz ko'rinishida ochish. Jonli sinf rejimi (Firebase) keyingi bosqichda.
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const base = "../lesson/";
  let done = false;
  function init() {
    const box = $("igBox"); if (!box || done) return; done = true;
    box.innerHTML = `<div class="card"><div class="card-header"><h3 class="card-title">Integrated lessons</h3><span class="badge b-mut">Stage 2 · topic-based</span></div><div id="igList" class="muted">Loading…</div></div>`;
    fetch(base + "lessons.json?v=" + Date.now()).then(r => r.json()).then(L => {
      $("igList").classList.remove("muted");
      $("igList").innerHTML = L.map(x => `<div class="ig-row${x.ready ? "" : " ig-off"}">
        <div class="ig-n">${x.n}</div>
        <div class="ig-t"><b>${x.n} · ${esc(x.title)}</b><small>${esc(x.topic)} · ${esc(x.deep)} deep${x.date ? " · " + esc(x.date) : ""}</small></div>
        ${x.ready ? `<div class="ig-b"><a class="btn btn-secondary btn-sm" target="_blank" href="${base}${x.id}.html">👁 Student view</a><a class="btn btn-primary btn-sm" target="_blank" href="${base}${x.id}.html?role=t">🧑‍🏫 Teacher view</a></div>` : `<span class="badge b-mut">In preparation</span>`}
      </div>`).join("");
    }).catch(() => { $("igList").textContent = "⚠️ Lesson list did not load."; });
  }
  const st = document.createElement("style");
  st.textContent = `.ig-row{display:flex;align-items:center;gap:14px;padding:14px 4px;border-bottom:1px solid var(--line,#ECECEA)}.ig-row:last-child{border-bottom:0}
.ig-n{width:40px;height:40px;border-radius:12px;background:#FFF1E6;color:#C2410C;font-weight:700;display:grid;place-items:center;flex:none}
.ig-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.ig-t small{color:var(--muted,#71717A)}
.ig-b{display:flex;gap:8px;flex-wrap:wrap}.ig-off{opacity:.55}
@media(max-width:600px){.ig-row{flex-wrap:wrap}.ig-b{width:100%}.ig-b a{flex:1;text-align:center}}`;
  document.head.appendChild(st);
  window.addEventListener("cls-tab", e => { if (e.detail === "integrated") init(); });
  try { if (localStorage.getItem("cls_tab") === "integrated") setTimeout(init, 0); } catch (e) {}
})();
