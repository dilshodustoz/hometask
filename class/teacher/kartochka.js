// Qizil kartochkalar (O'quvchilar bo'limi): LC Panel kk_get / kk_run / kk_set
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T = () => window.CLS_TP;
  let data = null, busy = false, open = {};
  const LV = { ok: ["b-ok", "joyida"], warn: ["b-warn", "ogohlantirish"], final: ["b-bad", "oxirgi ogohlantirish"], out: ["b-bad", "chegaraga yetdi"] };
  function call(b) {
    if (busy) return; busy = true; $("kkBox").classList.add("muted");
    return T().api(b).then(r => { busy = false; if (!r.ok) throw new Error(r.error); data = r; draw(); redraw(); })
      .catch(e => { busy = false; $("kkBox").textContent = "⚠️ " + e.message; $("kkAt").textContent = "· ⚠️ " + e.message; });
  }
  function draw() {
    if (!data) return;
    const g = T().group(), chat = String(((T().groups || {})[g] || {}).chat || "");
    $("kkAt").textContent = data.at ? "· hisoblandi " + new Date(data.at).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "· hali hisoblanmagan";
    const list = data.list.filter(x => !chat || x.chat === chat).sort((a, b) => b.red - a.red || b.yel - a.yel || (a.name < b.name ? -1 : 1));
    const slots = x => Array.from({ length: data.limit }, (_, i) => `<span style="display:inline-block;width:12px;height:17px;border-radius:3px;margin-right:3px;${i < x.red ? "background:#d23a3f" : i === x.red && x.yel ? "background:#eab308" : "border:1.5px dashed #ccc"}"></span>`).join("");
    $("kkBox").classList.remove("muted");
    $("kkBox").innerHTML = (data.errs && data.errs.length ? `<div class="muted">⚠️ ${esc(data.errs.join("; "))}</div>` : "") +
      `<div class="tbl-wrap"><table><thead><tr><th>O'quvchi</th><th>Kartochkalar</th><th>Holat</th><th></th></tr></thead><tbody>` +
      list.map(x => {
        const [bc, bl] = LV[x.level] || LV.ok, n = x.items.length + (x.off || []).length;
        const det = open[x.k] ? `<tr><td colspan="4" style="background:var(--soft,#f6f6f4)">` +
          x.items.map(it => `<div style="display:flex;gap:8px;align-items:center;padding:3px 0"><span class="muted" style="min-width:42px">${esc(it.d)}</span>${it.c === "r" ? "🟥" : "🟨"} <span style="flex:1">${esc(it.why)}${it.hand ? " <i class='muted'>(qo'lda)</i>" : ""}</span>${it.hand ? `<button class="btn btn-secondary btn-sm" data-del="${esc(it.id)}">O'chirish</button>` : `<button class="btn btn-secondary btn-sm" data-off="${esc(it.id)}">✕ Bekor qilish</button>`}</div>`).join("") +
          (x.off || []).map(it => `<div style="display:flex;gap:8px;align-items:center;padding:3px 0;opacity:.6"><span class="muted" style="min-width:42px">${esc(it.d)}</span>${it.c === "r" ? "🟥" : "🟨"} <s style="flex:1">${esc(it.why)}</s><button class="btn btn-secondary btn-sm" data-on="${esc(it.id)}">↺ Qaytarish</button></div>`).join("") +
          `<div class="row" style="margin-top:6px;gap:6px"><select class="field" data-c="${x.k}" style="width:auto"><option value="r">🟥 Qizil</option><option value="y">🟨 Sariq</option></select><input class="field" data-why="${x.k}" placeholder="Sabab" style="flex:1;min-width:140px"><button class="btn btn-sm" data-add="${x.k}">+ Qo'shish</button></div></td></tr>` : "";
        return `<tr data-k="${x.k}" style="cursor:pointer"><td>${esc(x.name)}</td><td>${slots(x)} <b>${x.red} / ${data.limit}</b>${x.yel ? " <span class='muted'>+🟨" + x.yel + "</span>" : ""}${x.removed ? " <span class='muted'>(" + x.removed + " o'chgan)</span>" : ""}${x.rule === "dars" && (x.red || x.yel) ? " <span class='muted' title='ketma-ket toza darslar (3 ta = 1 kartochka o&#39;chadi)'>· toza " + (x.clean || 0) + "/" + (x.need || 3) + "</span>" : ""}</td><td><span class="badge ${bc}">${bl}</span></td><td class="muted">${n ? (open[x.k] ? "▲" : "▼ " + n) : "▼"}</td></tr>` + det;
      }).join("") + `</tbody></table></div>`;
    $("kkBox").querySelectorAll("tr[data-k]").forEach(tr => tr.onclick = () => { open[tr.dataset.k] = !open[tr.dataset.k]; draw(); });
    $("kkBox").querySelectorAll("[data-off]").forEach(b => b.onclick = e => { e.stopPropagation(); call({ admin: "kk_set", id: b.dataset.off, off: true }); });
    $("kkBox").querySelectorAll("[data-on]").forEach(b => b.onclick = e => { e.stopPropagation(); call({ admin: "kk_set", id: b.dataset.on, off: false }); });
    $("kkBox").querySelectorAll("[data-del]").forEach(b => b.onclick = e => { e.stopPropagation(); call({ admin: "kk_set", del: b.dataset.del }); });
    $("kkBox").querySelectorAll("[data-add]").forEach(b => b.onclick = e => {
      e.stopPropagation(); const k = b.dataset.add, why = $("kkBox").querySelector(`[data-why="${k}"]`).value.trim();
      if (!why) { $("kkBox").querySelector(`[data-why="${k}"]`).focus(); return; }
      if (!confirm("O'quvchiga kartochka qo'shilsinmi? Unga kabinetda xabar boradi.")) return;
      call({ admin: "kk_set", k: k, c: $("kkBox").querySelector(`[data-c="${k}"]`).value, why: why });
    });
  }
  // 11.12: Students jadvali (course.js) uchun: ism bo'yicha kartochka katakchasi va ochiladigan tafsilot
  const key = n => (window.CLS_COURSE && CLS_COURSE.nKey ? CLS_COURSE.nKey(n) : String(n || "").toLowerCase().trim());
  function find(name) {
    if (!data) return null;
    const g = T().group(), chat = String(((T().groups || {})[g] || {}).chat || ""), k = key(name);
    return data.list.find(x => (!chat || x.chat === chat) && key(x.name) === k) || null;
  }
  const slots2 = x => Array.from({ length: data.limit }, (_, i) => `<i class="${i < x.red ? "r" : i === x.red && x.yel ? "y" : ""}"></i>`).join("");
  function cell(name) {
    if (!data) return `<span class="muted">${busy ? "…" : ""}</span>`;
    const x = find(name); if (!x) return `<span class="muted">—</span>`;
    const lv = x.level === "final" || x.level === "out" ? "b" : x.red || x.yel ? "w" : "z";
    return `<span class="sx-kk ${lv}" title="${esc((LV[x.level] || LV.ok)[1])}"><span class="sx-sl">${slots2(x)}</span><b>${x.red}/${data.limit}</b>${x.yel ? `<em>+🟨${x.yel}</em>` : ""}</span>`;
  }
  function detail(name) {
    if (!data) return `<div class="sx-sec"><h4>Kartochkalar</h4><div class="muted">Yuklanmoqda…</div></div>`;
    const x = find(name); if (!x) return `<div class="sx-sec"><h4>Kartochkalar</h4><div class="muted">Bu o'quvchi kartochka ro'yxatida yo'q.</div></div>`;
    const [bc, bl] = LV[x.level] || LV.ok;
    return `<div class="sx-sec sx-kkd" data-k="${esc(x.k)}"><h4>Kartochkalar · ${x.red}/${data.limit} <span class="badge ${bc}">${bl}</span></h4>` +
      (x.items.length || (x.off || []).length ? "" : `<div class="muted">Kartochka yo'q.</div>`) +
      x.items.map(it => `<div class="sx-it"><span class="muted">${esc(it.d)}</span>${it.c === "r" ? "🟥" : "🟨"}<span class="sx-w">${esc(it.why)}${it.hand ? " <i class='muted'>(qo'lda)</i>" : ""}</span>${it.hand ? `<button class="btn btn-secondary btn-sm" data-kkdel="${esc(it.id)}">O'chirish</button>` : `<button class="btn btn-secondary btn-sm" data-kkoff="${esc(it.id)}">✕ Bekor qilish</button>`}</div>`).join("") +
      (x.off || []).map(it => `<div class="sx-it" style="opacity:.6"><span class="muted">${esc(it.d)}</span>${it.c === "r" ? "🟥" : "🟨"}<s class="sx-w">${esc(it.why)}</s><button class="btn btn-secondary btn-sm" data-kkon="${esc(it.id)}">↺ Qaytarish</button></div>`).join("") +
      `<div class="sx-add"><select class="field" data-kkc><option value="r">🟥 Qizil</option><option value="y">🟨 Sariq</option></select><input class="field" data-kkwhy placeholder="Sabab"><button class="btn btn-sm" data-kkadd="${esc(x.k)}">+ Qo'shish</button></div>` +
      (x.rule === "dars" && (x.red || x.yel) ? `<div class="muted sx-note">Ketma-ket toza darslar: ${x.clean || 0}/${x.need || 3} (3 ta = 1 kartochka o'chadi)</div>` : "") +
      (x.removed ? `<div class="muted sx-note">${x.removed} ta kartochka o'chgan</div>` : "") + `</div>`;
  }
  window.CLS_KK = { cell, detail, loaded: () => !!data };
  const redraw = () => { if (window.CLS_COURSE && CLS_COURSE.redrawAt) CLS_COURSE.redrawAt(); };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-kkoff],[data-kkon],[data-kkdel],[data-kkadd]"); if (!b) return;
    e.stopPropagation();
    if (b.dataset.kkoff) call({ admin: "kk_set", id: b.dataset.kkoff, off: true });
    else if (b.dataset.kkon) call({ admin: "kk_set", id: b.dataset.kkon, off: false });
    else if (b.dataset.kkdel) call({ admin: "kk_set", del: b.dataset.kkdel });
    else {
      const box = b.closest(".sx-kkd"), why = box.querySelector("[data-kkwhy]").value.trim();
      if (!why) { box.querySelector("[data-kkwhy]").focus(); return; }
      if (!confirm("O'quvchiga kartochka qo'shilsinmi? Unga kabinetda xabar boradi.")) return;
      call({ admin: "kk_set", k: b.dataset.kkadd, c: box.querySelector("[data-kkc]").value, why: why });
    }
  });
  window.addEventListener("cls-tab", e => { if (e.detail === "students" && T() && T().verified() && !data) call({ admin: "kk_get" }); });
  window.addEventListener("cls-group", draw);
  document.addEventListener("click", e => { if (e.target && e.target.id === "kkRun") call({ admin: "kk_run" }); });
})();
