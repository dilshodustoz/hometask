// Telefon (<=760px) uchun pastki menyu: 4 asosiy bo'lim + "Ko'proq" (qolganlari pastdan chiqadigan oynada).
// Faqat ko'rinish: asl .tab-btn tugmalarini bosadi, server/auth bilan ishi yo'q. Kompyuter/iPad'da o'zgarish yo'q.
(function () {
  const T = { home: ["📈", "Bosh sahifa", "Bosh"], listening: ["🎧", "Listening"], reading: ["📖", "Reading"], writing: ["✍️", "Writing"], speaking: ["🗣️", "Speaking"],
    hw: ["🏠", "Home task", "Vazifa"], self: ["🧩", "Self Study"], attend: ["📅", "Yo'qlama"], grades: ["📊", "Baholar"], students: ["👥", "O'quvchilar"], setup: ["⚙️", "Sozlash"] };
  const MAIN = ["home", "hw", "attend", "grades"];
  const MORE = [["Darslar", ["listening", "reading", "writing", "speaking"]], ["Boshqa", ["self", "students", "setup"]]];
  const tabs = document.getElementById("tabs"); if (!tabs) return;
  const mq = matchMedia("(max-width:760px)");
  const st = document.createElement("style");
  st.textContent = `
#mnBar,#mnSheet,#mnShade{display:none}
@media (max-width:760px){
 body.mn-on #tabs{display:none!important}
 body.mn-on header.topbar{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;pointer-events:none;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
 body.mn-on header.topbar>*{pointer-events:auto}
 body.mn-on header.topbar::after{content:none!important}
 body.mn-on #tbRight{gap:8px}
 body.mn-on #tbRight .seg{flex:1;display:flex;min-width:0}
 body.mn-on #tbRight .seg button{flex:1;padding:8px 6px!important;font-size:.84rem!important;white-space:nowrap;text-align:center}
 body.mn-on #tbRight .lim-pill{display:none!important}
 body.mn-on .container{padding-bottom:110px!important}
 body.mn-on #mnBar{position:fixed;left:0;right:0;bottom:0;z-index:90;display:grid;grid-template-columns:repeat(5,1fr);background:rgba(255,255,255,.97);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid #E3E8F0;box-shadow:0 -6px 24px rgba(15,23,42,.07);padding:6px 2px calc(8px + env(safe-area-inset-bottom))}
 #mnBar button{position:relative;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:3px;font-family:inherit;font-weight:600;font-size:.68rem;line-height:1.1;letter-spacing:-.01em;color:#6B7280;padding:5px 0;border-radius:14px;min-width:0;cursor:pointer}
 #mnBar button i{font-style:normal;font-size:1.4rem;line-height:1;width:52px;height:32px;display:grid;place-items:center;border-radius:16px;transition:background .15s}
 #mnBar button span{max-width:100%;text-align:center;overflow-wrap:anywhere}
 #mnBar button.on{color:var(--primary)} #mnBar button.on i{background:#FFEDE3}
 #mnBar b.mn-dot,#mnSheet b.mn-dot{position:absolute;top:4px;right:calc(50% - 22px);width:9px;height:9px;border-radius:50%;background:#22C55E;box-shadow:0 0 0 2px #fff}
 body.mn-on #mnShade{display:block;position:fixed;inset:0;background:rgba(15,17,21,.38);z-index:95;opacity:0;pointer-events:none;transition:opacity .2s}
 body.mn-on #mnSheet{display:block;position:fixed;left:0;right:0;bottom:0;z-index:96;background:#fff;border-radius:24px 24px 0 0;padding:10px 18px calc(20px + env(safe-area-inset-bottom));transform:translateY(105%);transition:transform .25s;box-shadow:0 -10px 40px rgba(0,0,0,.15)}
 body.mn-open #mnShade{opacity:1;pointer-events:auto} body.mn-open #mnSheet{transform:none}
 #mnSheet .mn-grab{width:40px;height:5px;border-radius:3px;background:#D1D5DB;margin:0 auto 12px}
 #mnSheet h5{margin:6px 2px 10px;font-size:.76rem;color:#9AA3AF;text-transform:uppercase;letter-spacing:.06em}
 #mnSheet .mn-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}
 #mnSheet .mn-g button{position:relative;min-width:0;border:0;background:#F4F6FA;border-radius:18px;padding:14px 4px 11px;display:flex;flex-direction:column;align-items:center;gap:7px;font-family:inherit;font-weight:600;font-size:.74rem;line-height:1.15;color:#1F2937;text-align:center;cursor:pointer}
 #mnSheet .mn-g button i{font-style:normal;font-size:1.7rem;line-height:1}
 #mnSheet .mn-g button.on{background:#FFEDE3;color:var(--primary);box-shadow:inset 0 0 0 2px var(--primary)}
}`;
  document.head.appendChild(st);
  const bar = document.createElement("nav"); bar.id = "mnBar";
  bar.innerHTML = MAIN.map(t => `<button type="button" data-t="${t}"><i>${T[t][0]}</i><span>${T[t][1]}</span></button>`).join("") +
    `<button type="button" data-more="1"><i>☰</i><span>Ko'proq</span></button>`;
  const shade = document.createElement("div"); shade.id = "mnShade";
  const sheet = document.createElement("div"); sheet.id = "mnSheet";
  sheet.innerHTML = '<div class="mn-grab"></div>' + MORE.map(([h, ts]) => `<h5>${h}</h5><div class="mn-g">${ts.map(t => `<button type="button" data-t="${t}"><i>${T[t][0]}</i>${T[t][1]}</button>`).join("")}</div>`).join("");
  document.body.append(bar, shade, sheet);
  const close = () => document.body.classList.remove("mn-open");
  const go = t => { close(); const b = tabs.querySelector(`.tab-btn[data-tab="${t}"]`); if (b) b.click(); };
  bar.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.more) document.body.classList.toggle("mn-open"); else go(b.dataset.t); });
  sheet.addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(b.dataset.t); });
  shade.addEventListener("click", close);
  let y0 = null;   // pastga surib yopish
  sheet.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener("touchend", e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 60) close(); y0 = null; }, { passive: true });
  function sync() {
    const on = mq.matches && !tabs.classList.contains("hide");
    document.body.classList.toggle("mn-on", on); if (!on) close();
    const a = tabs.querySelector(".tab-btn.active"), cur = a ? a.dataset.tab : "home";
    const live = new Set([...tabs.querySelectorAll(".tab-btn")].filter(b => b.querySelector(".dot")).map(b => b.dataset.tab));
    const mark = (b, t) => { b.classList.toggle("on", t === cur); const d = b.querySelector(".mn-dot"); if (live.has(t) && !d) b.insertAdjacentHTML("beforeend", '<b class="mn-dot"></b>'); else if (!live.has(t) && d) d.remove(); };
    bar.querySelectorAll("button[data-t]").forEach(b => mark(b, b.dataset.t));
    sheet.querySelectorAll("button[data-t]").forEach(b => mark(b, b.dataset.t));
    const m = bar.querySelector("[data-more]"), inMore = !MAIN.includes(cur) && T[cur];
    m.classList.toggle("on", !!inMore);
    m.querySelector("i").textContent = inMore ? T[cur][0] : "☰";
    m.querySelector("span").textContent = inMore ? T[cur][1] : "Ko'proq";
    const anyLive = [...live].some(t => !MAIN.includes(t)), d = m.querySelector(".mn-dot");
    if (anyLive && !d) m.insertAdjacentHTML("beforeend", '<b class="mn-dot"></b>'); else if (!anyLive && d) d.remove();
    // telefonda guruh nomi qisqa: "Test guruhi" -> "Test"
    document.querySelectorAll("#grpSeg button").forEach(b => { if (on && b.textContent === "Test guruhi") { b.dataset.full = b.textContent; b.textContent = "Test"; } else if (!on && b.dataset.full) { b.textContent = b.dataset.full; delete b.dataset.full; } });
  }
  new MutationObserver(sync).observe(tabs, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  const gs = document.getElementById("grpSeg"); if (gs) new MutationObserver(() => { if (document.body.classList.contains("mn-on")) sync(); }).observe(gs, { childList: true });
  (mq.addEventListener ? mq.addEventListener("change", sync) : mq.addListener(sync));
  sync();
})();
