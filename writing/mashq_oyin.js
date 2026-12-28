// 🎮 Mening mashqim v3: Duolingo uslubidagi o'yin (2026-11-26). Faqat me.v === 3 mashqlar uchun.
// To'g'ri javob bermaguncha keyingi kartaga o'tilmaydi; 3 xatoda yordam (hint); adashgan karta 4 kartadan keyin yana chiqadi.
// A: xato so'zni topish -> to'g'risini tanlash -> keyinroq o'zi yozish. Hammasi darhol, shifrlangan kalit (h, ah) bilan tekshiriladi: AI va 2-urinish yo'q.
// Natija: ans.st = {v:3, n, first, pct, miss} (ball = birinchi urinishda to'g'ri kartalar foizi).
(function () {
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // LC Panel mqH_ bilan bir xil: FNV-1a, 36-lik, oxirgi 5 belgi
  function H(seed) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36).slice(-5); }
  const FXP = "../kabinet/soz/fx/";
  let FX = null;
  function fx(n) {
    if (!FX) FX = { ok: new Audio((window.MQ_FX || {}).ok || FXP + "ok.mp3"), bad: new Audio((window.MQ_FX || {}).bad || FXP + "bad.mp3"), end: new Audio((window.MQ_FX || {}).end || FXP + "end.mp3"), tap: new Audio((window.MQ_FX || {}).tap || FXP + "tap.mp3") };
    const a = FX[n]; if (!a) return;
    try { a.currentTime = 0; const p = a.play(); if (p) p.catch(() => {}); } catch (e) {}
    if (n === "bad") try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
  }
  const CSS = `
  #og{--bg:#F6F6F4;--card:#FFF;--ink:#16181D;--muted:#6B6F76;--line:#E4E4E0;--soft:#F1F1EE;--primary:#E8590C;--ok:#15803D;--okbg:#ECFDF3;--bad:#DC2626;--badbg:#FEF2F2;--blue:#1CB0F6;--bluebg:rgba(28,176,246,.1);--vio:#7C3AED;--viobg:rgba(139,92,246,.13)}
  html[data-theme="dark"] #og{--bg:#13161B;--card:#1C2027;--ink:#ECEDEF;--muted:#9AA0A8;--line:#2E333C;--soft:#242931;--primary:#F2782F;--ok:#3DD47A;--okbg:#10291B;--bad:#F2645A;--badbg:#2E1513;--viobg:rgba(139,92,246,.22);--vio:#C4B5FD}
  html.og-lock,html.og-lock body{overflow:hidden}
  #og{position:fixed;inset:0;z-index:60;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;font:16px/1.5 'Plus Jakarta Sans',system-ui,-apple-system,sans-serif}
  #og.hide{display:none}
  #og button{font-family:inherit}
  .og-hd{display:flex;align-items:center;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;max-width:640px;width:100%;margin:0 auto;box-sizing:border-box}
  .og-x{border:0;background:none;font-size:1.35rem;color:var(--muted);cursor:pointer;padding:4px 6px}
  .og-pb{flex:1;height:14px;border-radius:9px;background:var(--line);overflow:hidden}
  .og-pb i{display:block;height:100%;width:0;background:var(--ok);border-radius:9px;transition:width .35s}
  .og-cb{min-width:44px;font-weight:800;color:var(--primary);text-align:right;white-space:nowrap}
  .og-body{flex:1;overflow:auto;padding:8px 16px 18px;max-width:640px;width:100%;margin:0 auto;box-sizing:border-box}
  .og-card{animation:ogIn .25s ease}
  @keyframes ogIn{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}
  .og-tag{display:inline-block;background:var(--viobg);color:var(--vio);font-weight:800;font-size:.75rem;border-radius:8px;padding:3px 9px;margin:0 6px 10px 0}
  .og-tag.or{background:rgba(232,89,12,.12);color:var(--primary)}
  .og-q{font-size:1.22rem;font-weight:800;margin:4px 0 14px;line-height:1.35}
  .og-sub{color:var(--muted);font-size:.9rem;margin:-6px 0 14px}
  .og-ex{background:var(--card);border:2px solid var(--line);border-radius:16px;padding:14px 16px;font-size:1.1rem;line-height:1.6;margin-bottom:14px}
  .og-gap{display:inline-block;min-width:64px;border-bottom:3px solid var(--primary);line-height:1.1;color:var(--primary);font-weight:800;text-align:center}
  .og-opts{display:flex;flex-direction:column;gap:10px}
  .og-o{display:flex;align-items:center;gap:12px;text-align:left;border:2px solid var(--line);border-bottom-width:4px;background:var(--card);color:var(--ink);border-radius:14px;padding:13px 14px;font-size:1.02rem;font-weight:600;cursor:pointer}
  .og-o kbd{flex:none;width:24px;height:24px;border:2px solid var(--line);border-radius:7px;font:700 .75rem system-ui;color:var(--muted);display:flex;align-items:center;justify-content:center}
  .og-o.sel{border-color:var(--blue);background:var(--bluebg)}
  .og-o.ok{border-color:var(--ok);background:var(--okbg)}.og-o.bad{border-color:var(--bad);background:var(--badbg);animation:ogSh .3s}
  .og-o:disabled{cursor:default}
  @keyframes ogSh{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
  .og-ft{padding:14px 16px calc(14px + env(safe-area-inset-bottom));border-top:2px solid var(--line);background:var(--bg)}
  .og-ft>*{max-width:608px;margin-left:auto;margin-right:auto}
  .og-ft.ok{background:var(--okbg);border-color:transparent}.og-ft.bad{background:var(--badbg);border-color:transparent}.og-ft.inf{background:var(--bluebg);border-color:transparent}
  .og-btn{display:flex;width:100%;justify-content:center;border:0;padding:15px;font-size:1.04rem;font-weight:800;border-radius:14px;background:var(--ok);color:#fff;box-shadow:0 4px 0 #0F6B32;text-transform:uppercase;letter-spacing:.03em;cursor:pointer}
  .og-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #0F6B32}
  .og-btn:disabled{background:var(--line);color:var(--muted);box-shadow:none;cursor:default;transform:none}
  .og-btn.or{background:var(--primary);box-shadow:0 4px 0 #B8460A}
  .og-btn.alt{background:var(--card);color:var(--ink);box-shadow:0 4px 0 var(--line);border:2px solid var(--line)}
  .og-ft.bad .og-btn{background:var(--bad);box-shadow:0 4px 0 #A51C1C}
  .og-ft.inf .og-btn{background:var(--blue);box-shadow:0 4px 0 #1592CC}
  html[data-theme="dark"] #og .og-btn:not(:disabled):not(.alt){color:#0B1410}
  .og-two{display:flex;gap:10px}.og-two .og-btn{flex:1}
  .og-fb{margin-bottom:12px}
  .og-fh{font-size:1.2rem;font-weight:800;color:var(--ok)}.og-ft.bad .og-fh{color:var(--bad)}.og-ft.inf .og-fh{color:var(--blue)}
  .og-fa{font-weight:700;margin-top:6px;color:var(--ink)}
  .og-fn{font-size:.88rem;color:var(--muted);margin-top:4px}
  .og-rule{background:var(--card);border:2px solid var(--line);border-left:6px solid var(--vio);border-radius:14px;padding:12px 14px;margin-bottom:12px;font-size:.98rem}
  .og-rule b{color:var(--vio)}
  .og-chips{display:flex;flex-wrap:wrap;gap:8px 6px;background:var(--card);border:2px solid var(--line);border-radius:16px;padding:14px;margin-bottom:12px}
  .og-ch{border:2px solid var(--line);border-bottom-width:4px;background:var(--card);color:var(--ink);border-radius:12px;padding:7px 11px;font-size:1.02rem;font-weight:600;cursor:pointer}
  .og-ch.hit{border-color:var(--primary);background:rgba(232,89,12,.13);color:var(--primary)}
  .og-ch.miss{border-color:var(--bad);background:var(--badbg);animation:ogSh .3s}
  .og-ch.show{text-decoration:underline wavy var(--bad) 2px;text-underline-offset:5px}
  .og-ch:disabled{cursor:default}
  .og-ed{background:var(--card);border:2px solid var(--line);border-radius:16px;padding:14px 16px;font-size:1.1rem;line-height:2.2;margin-bottom:12px}
  .og-ed input{font:inherit;font-weight:700;line-height:1.3;color:var(--primary);background:rgba(232,89,12,.08);border:0;border-bottom:3px solid var(--primary);border-radius:6px 6px 0 0;padding:2px 6px;outline:none;min-width:3ch;max-width:100%;box-sizing:content-box}
  .og-ed input:focus{background:rgba(232,89,12,.16)}
  .og-ed input.ins{border-bottom-style:dashed}
  .og-orig{font-size:.92rem;color:var(--muted);margin:-4px 0 12px}
  .og-orig s{color:var(--bad);text-decoration-thickness:2px}
  .og-ta{width:100%;box-sizing:border-box;font:inherit;font-size:1.05rem;padding:12px 14px;border:2px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);outline:none;resize:vertical;min-height:96px}
  .og-ta:focus{border-color:var(--blue)}
  .og-link{border:0;background:none;color:var(--blue);font-weight:700;cursor:pointer;padding:6px 0;font-size:.92rem}
  .og-link.mu{color:var(--muted)}
  .og-hero{text-align:center;padding-top:18px}
  .og-big{font-size:4.2rem;animation:ogPop .5s ease;line-height:1.1}
  @keyframes ogPop{0%{transform:scale(.3)}70%{transform:scale(1.15)}100%{transform:scale(1)}}
  .og-hero h2{margin:8px 0 6px;font-size:1.35rem}
  .og-hero p{color:var(--muted);margin:0 0 16px}
  .og-secs{display:flex;flex-direction:column;gap:8px;text-align:left;margin:0 0 14px}
  .og-sec{display:flex;align-items:center;gap:12px;background:var(--card);border:2px solid var(--line);border-radius:14px;padding:11px 14px}
  .og-sec i{font-style:normal;font-size:1.3rem}.og-sec div{flex:1}.og-sec b{display:block}.og-sec span{font-size:.8rem;color:var(--muted)}
  .og-sec em{font-style:normal;font-weight:800;color:var(--muted);font-size:.85rem}.og-sec em.ok{color:var(--ok)}
  .og-res{display:flex;gap:10px;margin:0 0 16px}.og-res div{flex:1;border:2px solid var(--line);border-radius:14px;padding:12px 4px;background:var(--card)}
  .og-res b{display:block;font-size:1.15rem}.og-res span{font-size:.75rem;color:var(--muted)}
  .og-stk{background:linear-gradient(135deg,#FFEDD5,#FED7AA);color:#9A3412;border-radius:14px;padding:10px 12px;font-weight:800;margin:0 0 12px;text-align:center}
  html[data-theme="dark"] .og-stk{background:linear-gradient(135deg,#4A2A12,#5C3210);color:#FED7AA}
  .og-iz{background:var(--badbg);border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:.95rem}
  .og-toast{position:fixed;left:50%;top:70px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:8px 14px;border-radius:10px;font-weight:700;font-size:.9rem;z-index:61;animation:ogIn .2s}
  @media (prefers-reduced-motion: reduce){.og-card,.og-big,.og-o.bad,.og-ch.miss{animation:none}}
  `;
  const CSS3 = `
  .og-o.no{border-color:var(--bad);background:var(--badbg);opacity:.55;text-decoration:line-through;animation:ogSh .3s}
  .og-ed .og-slot{display:inline-block;min-width:4ch;border-bottom:3px solid var(--primary);color:var(--primary);font-weight:800;text-align:center;line-height:1.3;padding:0 4px}
  .og-ed .og-slot.done{border-bottom-color:var(--ok);color:var(--ok)}
  .og-ed .og-slot.cur{background:rgba(232,89,12,.12);border-radius:6px 6px 0 0}
  .og-ed input.no{border-bottom-color:var(--bad);color:var(--bad);background:var(--badbg);animation:ogSh .3s}
  .og-ed input.ok{border-bottom-color:var(--ok);color:var(--ok);background:var(--okbg)}
  .og-hint{background:rgba(250,204,21,.16);border:2px dashed #EAB308;border-radius:14px;padding:10px 12px;margin:0 0 12px;font-size:.95rem}
  .og-mic{display:flex;align-items:center;gap:10px;margin:12px 0 4px;padding:10px 12px;border:2px solid var(--line,#E4E4E0);border-radius:14px}
  .og-mic button{flex:none;width:52px;height:52px;border-radius:50%;border:0;background:#E8590C;color:#fff;font-size:1.5rem;box-shadow:0 3px 0 #B3440A;cursor:pointer}
  .og-mic button.on{background:#DC2626;animation:ogPulse 1s infinite}.og-mic small{display:block;color:var(--muted);font-size:.85rem}
  .og-mic .hd{font-size:.92rem}.og-mic .hd i{font-style:normal;color:var(--muted)}
  @keyframes ogPulse{50%{box-shadow:0 0 0 8px rgba(220,38,38,.25)}}@media(prefers-reduced-motion:reduce){.og-mic button.on{animation:none}}
  .og-hint b{color:#A16207}html[data-theme="dark"] .og-hint b{color:#FDE047}
  .og-miss{display:flex;gap:5px;justify-content:center;margin:2px 0 10px}.og-miss i{width:9px;height:9px;border-radius:50%;background:var(--line)}.og-miss i.on{background:var(--bad)}
  .og-tops{text-align:left;background:var(--card);border:2px solid var(--line);border-radius:14px;padding:10px 14px;margin:0 0 14px;font-size:.92rem}
  .og-ctx{background:var(--card);border:2px solid var(--line);border-left:5px solid var(--vio);border-radius:14px;padding:12px 14px;font-size:1rem;line-height:1.6;margin:0 0 12px;font-family:Georgia,'Times New Roman',serif}
  .og-cmp{background:var(--bluebg);border:2px solid var(--blue);border-radius:14px;padding:12px 14px;font-size:1.02rem;font-weight:600;line-height:1.55;margin:0 0 4px}
  .og-cmp small{display:block;font:800 .72rem system-ui;color:var(--blue);text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
  .og-cmp mark{background:rgba(250,204,21,.38);color:inherit;border-radius:4px;padding:0 2px;font-weight:800}
  .og-vs{text-align:center;font-size:1.1rem;color:var(--muted);margin:0 0 4px;line-height:1}
  .og-ctx.new{border-left-color:var(--ok);background:var(--okbg)}
  .og-ctx.new small{color:var(--ok)}
  .og-word{text-align:center;background:var(--viobg);border:2px solid var(--vio);border-radius:14px;padding:10px 14px 12px;margin:0 0 10px;font:800 1.45rem system-ui;color:var(--ink)}
  .og-word small{display:block;font:800 .72rem system-ui;color:var(--vio);text-transform:uppercase;letter-spacing:.05em;margin-bottom:2px}
  .og-chk{background:rgba(250,204,21,.14);border:2px solid #EAB308;border-radius:14px;padding:12px 14px;font-size:1.05rem;font-weight:700;line-height:1.5;margin:0 0 12px}
  .og-chk small{display:block;font:800 .72rem system-ui;color:#B45309;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
  html[data-theme="dark"] #og .og-chk small{color:#FACC15}
  .og-ctx .og-yt,.og-yt{display:inline-block;margin:2px 0 6px;padding:8px 16px;border:0;border-radius:999px;background:#DC2626;color:#fff;font:700 .98rem system-ui;cursor:pointer}
  .og-ytbox{display:block}.og-ytw{display:block;position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#000;margin:4px 0 6px}.og-ytw iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
  .og-lk{display:inline-block;margin:2px 0 4px;padding:7px 14px;border-radius:999px;background:#DC2626;color:#fff !important;font:700 .95rem system-ui;text-decoration:none}
  .og-lk.url{display:inline;padding:0;background:none;color:var(--vio) !important;font:inherit;text-decoration:underline;word-break:break-all}
  .og-ctx mark{background:rgba(250,204,21,.38);color:inherit;border-radius:4px;padding:0 2px;font-weight:700}
  .og-au{display:flex;align-items:center;gap:12px;margin:0 0 12px}
  .og-aub{font:800 1rem system-ui;padding:12px 18px;border-radius:14px;border:2px solid var(--vio);background:var(--card);color:var(--vio);cursor:pointer}
  .og-aub.on{background:var(--vio);color:#fff}.og-aub:disabled{opacity:.5;cursor:default}
  #ogAuN{font-size:.85rem;color:var(--muted)}
  .og-pl{margin:0 0 14px;padding:12px 14px;border:1px solid var(--line,#ddd);border-radius:14px}
  .og-pl input{display:block;width:100%;height:32px;margin:0;accent-color:#7c3aed;cursor:pointer;touch-action:pan-y}
  .og-pt{display:flex;justify-content:space-between;font-size:.85rem;color:var(--muted);font-variant-numeric:tabular-nums;margin:0 0 8px}
  .og-pk{display:flex;justify-content:center;align-items:center;gap:10px}.og-pk .og-aub{min-width:150px}
  .og-pn{font-size:.85rem;color:var(--muted);text-align:center;margin:10px 0 0}.og-pn:empty{display:none}.og-o.lk{opacity:.45}
  .og-sk{min-width:64px;min-height:44px;border:1px solid var(--line,#ddd);border-radius:12px;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}
  .og-img{display:block;max-width:100%;border-radius:12px;border:2px solid var(--line);margin:0 0 12px}
  .og-ctx small{display:block;font:700 .72rem system-ui;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
  .og-o span{line-height:1.4}
  .og-tops div{display:flex;justify-content:space-between;gap:8px;padding:3px 0}.og-tops span{color:var(--muted)}
  `;

  window.MQ_OYIN = function (ctx) {
    // ctx: {R, ans, KEY, TID, save(), send(ph, onOk, onErr, extra), exit(), order(n, seed)}
    const R = ctx.R, M = R.me, ans = ctx.ans;
    for (const [id, css] of [["ogCss", CSS], ["ogCss3", CSS3]]) if (!document.getElementById(id)) { const st = document.createElement("style"); st.id = id; st.textContent = css; document.head.appendChild(st); }
    try { const t = localStorage.getItem("kab_theme"); if (t === "dark" || t === "light") document.documentElement.setAttribute("data-theme", t); else if (!document.documentElement.getAttribute("data-theme") && matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.setAttribute("data-theme", "dark"); } catch (e) {}
    let root = document.getElementById("og");
    if (!root) { root = document.createElement("div"); root.id = "og"; document.body.appendChild(root); }
    root.className = ""; document.documentElement.classList.add("og-lock");
    root.innerHTML = `<div class="og-hd"><button class="og-x" id="ogX" title="Exit">✕</button><div class="og-pb"><i id="ogPb"></i></div><div class="og-cb" id="ogCb"></div></div><div class="og-body" id="ogB"></div><div class="og-ft" id="ogF"></div>`;
    const $ = id => document.getElementById(id), B = $("ogB"), F = $("ogF");
    $("ogX").onclick = close;
    function close() { if (AU) { try { AU.pause(); } catch (e) {} } root.className = "hide"; root.innerHTML = ""; document.documentElement.classList.remove("og-lock"); ctx.exit(); }

    // ---------- yordamchilar ----------
    const norm = (s, cs) => { s = String(s || "").replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim().replace(/[.!?]+$/, ""); return cs ? s : s.toLowerCase(); };
    const seed = tail => ctx.TID + "|" + ctx.KEY + "|" + tail;
    const okIdx = (k, i, j) => H(seed(k + i + "|" + j)) === M[k][i].h;
    const keyOf = (k, i) => { for (let j = 0; j < M[k][i].o.length; j++) if (okIdx(k, i, j)) return j; return -1; };
    const okText = (tag, txt, ah, cs) => ah.indexOf(H(seed(tag + "|" + norm(txt, cs)))) >= 0;
    const spOk = (i, n, txt) => { const s = M.A[i].sp[n]; return okText("A" + i + "." + n, txt, s.ah, s.cs); };
    const spAns = (i, n) => { const s = M.A[i].sp[n]; return s.o.find(o => spOk(i, n, o)) || ""; };
    const cWord = i => M.C[i].o[keyOf("C", i)] || "";
    const RD = M.kind === "reading";   // 30.11: Reading drill (matn gapi + izoh)
    // 23.12: [label](https://...) and bare https links open in a new tab (Day 2 podcast drill: "▶ Play 1:11–2:42" opens YouTube at that minute)
    // 24.12: a YouTube link with &t=START s&end=END (Day 2 podcast) becomes a player INSIDE the card that plays only that part (no leaving the page)
    const ytBtn = (lab, url) => { const m = url.match(/youtube\.com\/watch\?v=([\w-]{6,20})&amp;t=(\d+)s&amp;end=(\d+)/); return m ? `<button type="button" class="og-yt" data-v="${m[1]}" data-s="${m[2]}" data-e="${m[3]}">${lab}</button><span class="og-ytbox"></span>` : null; };
    const lk = h => h.replace(/\[([^\[\]]+?)\]\((https:\/\/[^\s)<"]+)\)/g, (all, lab, url) => ytBtn(lab, url) || `<a class="og-lk" href="${url}" target="_blank" rel="noopener">${lab}</a>`)
      .replace(/(^|[\s(])(https:\/\/[^\s<)"]+)/g, '$1<a class="og-lk url" href="$2" target="_blank" rel="noopener">$2</a>');
    const mk = s => lk(esc(s).replace(/\[\[(.+?)\]\]/g, "<mark>$1</mark>")).replace(/\n/g, "<br>");
    if (!window.__ogYt) { window.__ogYt = 1; document.addEventListener("click", e => {   // 24.12 in-card YouTube player
      const b = e.target.closest && e.target.closest(".og-yt"); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const box = b.nextElementSibling; if (!box) return;
      const src = `https://www.youtube-nocookie.com/embed/${b.dataset.v}?start=${b.dataset.s}&end=${b.dataset.e}&autoplay=1&playsinline=1&rel=0&modestbranding=1&cc_load_policy=0`;
      box.innerHTML = `<span class="og-ytw"><iframe src="${src}" title="Podcast player" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></span><a class="og-lk url" href="https://www.youtube.com/watch?v=${b.dataset.v}&t=${b.dataset.s}s" target="_blank" rel="noopener">Not playing? Open it in YouTube</a>`;
      b.textContent = b.textContent.replace(/^(▶|↻) ?(Play again|Play)?/, "↻ Play again");
    }, true); }
    const NEWS = /^New sentence/;   // 20.12: new-sentence box (not from the text) = green
    const ctxBox = (x, lab) => x.ctx ? `<div class="og-ctx${NEWS.test(x.cl || "") ? " new" : ""}">${lab ? `<small>${esc(NEWS.test(lab) ? "✏️ New sentence (not from the text)" : lab === "From the text" ? "📖 The text says" : lab)}</small>` : ""}${mk(x.ctx)}</div>` : "";
    // 20.12: question vs text card. q = "§Q§<question sentence>§?§<prompt>"; ctx = the text sentence with [[...]]
    const cmpOf = x => { const m = RD && String(x.q).match(/^§Q§([\s\S]*?)§\?§([\s\S]*)$/); if (!m) return "";
      return `<div class="og-cmp"><small>❓ The question says</small>${mk(m[1])}</div>` + (x.ctx ? `<div class="og-vs">⇅</div>` + ctxBox(x, "📖 The text says") : "") + `<div class="og-q">${mk(m[2])}</div>`; };
    const izOf = x => (x.iz ? `<div class="og-fn">💡 ${esc(x.iz)}</div>` : "") + rvOf(x);
    // 8.12 🎧 Listening drill: karta audio bo'lagi (au), rasm (img, masalan xarita), javobdan keyin audio matni (rv, [[javob]] belgilangan)
    const rvOf = x => x.rv ? `<div class="og-ctx" style="margin-top:8px"><small>🎧 In the audio</small>${mk(x.rv)}</div>` : "";
    const auSrc = s => /^(https?:|data:|\/)/.test(s) ? s : "../" + s;
    const AUF = /^([^#]+)#t=([\d.]+),([\d.]+)$/, auLong = u => { const m = AUF.exec(u || ""); return !!m && m[3] - m[2] > 60; };
    const mmss = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
    // 28.12 (Dilshod): the whole podcast part = a full player: bar and 5 seconds back / forward, but only inside what was already heard; answers open after it was heard to the end
    const auHtml = x => auLong(x.au) ? (([, , s, e]) => `<div class="og-pl"><input type="range" id="ogAuR" min="0" max="${Math.floor(e - s)}" step="1" value="0" aria-label="Place in the audio"><div class="og-pt"><span id="ogAuT">0:00</span><span>${mmss(e - s)}</span></div>
      <div class="og-pk"><button class="og-sk" id="ogAuB" type="button" aria-label="Back 5 seconds">« 5 s</button><button class="og-aub" id="ogAu" type="button">▶ Listen</button><button class="og-sk" id="ogAuF" type="button" aria-label="Forward 5 seconds">5 s »</button></div><div class="og-pn" id="ogAuL"></div></div>`)(AUF.exec(x.au)) : x.au ? `<div class="og-au"><button class="og-aub" id="ogAu" type="button">▶ Listen</button><span id="ogAuN">${(x.pl | 0) > 0 ? (x.pl | 0) + " plays allowed" : ""}</span></div>${x.img ? `<img class="og-img" src="${esc(auSrc(x.img))}" alt="">` : ""}` : "";
    let AU = null; const HEARD = {};
    function auWire(x) {
      if (AU) { try { AU.pause(); } catch (e) {} AU = null; }
      const b = $("ogAu"); if (!b || !x.au) return;
      // 28.12: "https://…mp3#t=START,END" plays only that part of a long file (podcast on its own site); a part over 1 minute can be paused and continued, also after the page was closed (place kept in localStorage)
      const fr = AUF.exec(x.au), S = fr ? +fr[2] : 0, E = fr ? +fr[3] : 0, long = E - S > 60;
      const lim = x.pl | 0; let left = lim, a = new Audio(auSrc(fr ? fr[1] : x.au)); AU = a; a.preload = fr ? "metadata" : "auto";
      const PK = "og_au|" + x.au; let kept = 0; if (long) { try { kept = +localStorage.getItem(PK) || 0; } catch (e) {} if (kept > S + 1 && kept < E - 1) b.textContent = "▶ Continue"; else { kept = 0; b.textContent = "▶ Listen"; } }
      const keep = v => { kept = v; if (long) try { v ? localStorage.setItem(PK, v.toFixed(1)) : localStorage.removeItem(PK); } catch (e) {} };
      const mid = () => long && a.currentTime > S + 1 && a.currentTime < E - 1;
      // how far it was really heard (mx). Time passed is checked with the clock: it also counts with the phone screen off, but a jump ahead from the lock screen is taken back
      const MK = "og_auM|" + x.au; let mx = E, saved = 0, lw = Date.now();
      if (long) { mx = HEARD[MK] || 0; try { mx = Math.max(mx, +localStorage.getItem(MK) || 0); } catch (e) {} mx = Math.max(S, Math.min(E, mx)); saved = mx; if (kept > mx) kept = mx > S + 1 ? mx : 0; }
      const saveMx = () => { saved = HEARD[MK] = mx; try { localStorage.setItem(MK, mx.toFixed(1)); } catch (e) {} };
      const lock = on => { B.querySelectorAll(".og-o, #ogIn").forEach(o => { o.disabled = on; o.classList.toggle("lk", on); }); const n = $("ogAuL"); if (n) n.textContent = on ? "🔒 Listen to the end to open the answers. You can go back, but you can't skip ahead." : ""; };
      const heard = t => { if (t <= mx) return; mx = Math.min(t, E); if (mx >= E || mx - saved > 3) saveMx(); if (mx >= E && AU === a) lock(false); };
      if (long && mx < E) lock(true);
      const bar = long && $("ogAuR"), show = t => { const n = $("ogAuT"); if (n) n.textContent = mmss(t); }; let drag = false;
      const at = () => a.readyState && (!a.paused || mid()) ? a.currentTime : kept || S;
      if (bar) {
        const seek = t => { t = Math.max(S, Math.min(E - 2, mx, t)); if (a.readyState) a.currentTime = t; keep(t > S + 1 ? t : 0); bar.value = t - S; show(t - S); if (a.paused) b.textContent = t > S + 1 ? "▶ Continue" : "▶ Listen"; };
        bar.oninput = () => { drag = true; if (+bar.value > mx - S) bar.value = Math.floor(mx - S); show(+bar.value); }; bar.onchange = () => { drag = false; seek(S + +bar.value); };
        $("ogAuB").onclick = () => seek(at() - 5); $("ogAuF").onclick = () => seek(at() + 5);
        if (kept) { bar.value = kept - S; show(kept - S); }
      }
      if (fr) a.ontimeupdate = () => {
        const t = a.currentTime;
        if (long && !a.paused && !a.seeking) { const n = Date.now(); if (t - mx > (n - lw) / 1000 + 3) { a.currentTime = mx; return; } heard(t); lw = n; }
        if (t >= E) keep(0); else if (long && !a.paused && t > S + 1 && Math.abs(t - kept) > 3) keep(t); if (t >= E && !a.paused) a.pause(); if (bar && !drag && AU === a && t >= S && !(a.paused && t < E)) { bar.value = Math.min(t, E) - S; show(Math.min(t, E) - S); }
      };
      const lab = () => { const n = $("ogAuN"); if (n && lim > 0) n.textContent = left > 0 ? left + " plays left" : "No plays left"; };
      a.onended = a.onpause = () => { if (long && mx > saved) saveMx(); b.classList.remove("on"); b.textContent = mid() ? "▶ Continue" : left > 0 || lim <= 0 ? "▶ Listen again" : "🔇"; b.disabled = lim > 0 && left <= 0; };
      a.onerror = () => { if (long) { b.classList.remove("on"); b.textContent = "⚠️ Try again"; b.onclick = () => auWire(x); return; } b.textContent = "⚠️ Audio did not load"; b.disabled = true; };
      b.onclick = () => { if (!a.paused) { a.pause(); return; } if (lim > 0 && left <= 0) return; if (lim > 0) left--; lab(); lw = Date.now(); if (!fr) a.currentTime = 0; else if (!mid()) { const go = () => { a.currentTime = kept || S; }; if (a.readyState) go(); else a.addEventListener("loadedmetadata", go, { once: true }); } b.classList.add("on"); b.textContent = "⏸ Playing…"; a.play().catch(() => { b.classList.remove("on"); b.textContent = "▶ Listen"; }); };
    }
    const ruleOf = t => (M.rules || []).filter(r => r.type === t)[0];
    const praise = () => ["Well done!", "Great!", "Correct!", "Excellent!", "That's it!"][Math.floor(Math.random() * 5)];
    const dots = m => `<div class="og-miss">${[0, 1, 2].map(n => `<i class="${m > n ? "on" : ""}"></i>`).join("")}</div>`;
    function compose(i, vals) {
      const x = M.A[i]; let out = "", pos = 0;
      x.sp.forEach((s, n) => { out += x.s.slice(pos, s.st); const v = (vals[n] || "").trim(); out += s.t === "ins" ? (v ? v + " " : "") : v; pos = s.st + s.ln; });
      return (out + x.s.slice(pos)).replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
    }

    // ---------- 🎤 ovozli javob (4.12): brauzerning o'z nutqni tanishi (Web Speech API), AI/server yo'q ----------
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const VOICE = !!SR && (M.focus || []).indexOf("voice") >= 0;
    const CTR = { "i'm": "i am", "don't": "do not", "doesn't": "does not", "didn't": "did not", "can't": "can not", "cannot": "can not", "won't": "will not", "isn't": "is not", "aren't": "are not", "wasn't": "was not", "haven't": "have not", "hasn't": "has not", "it's": "it is", "he's": "he is", "she's": "she is", "that's": "that is", "there's": "there is", "they're": "they are", "we're": "we are", "you're": "you are", "i've": "i have", "i'd": "i would", "i'll": "i will", "let's": "let us" };
    const vW = t => String(t || "").toLowerCase().replace(/[’‘`]/g, "'").replace(/(\w)\.(\w)\./g, "$1$2").replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean)
      .flatMap(w => (CTR[w] || w).split(" ")).map(w => w.replace(/^'+|'+$/g, "").replace(/ise$/, "ize").replace(/(.{3,})our$/, "$1or").replace(/^practise$/, "practice")).filter(Boolean);
    function vScore(target, heard, keys) {   // so'z ketma-ketligi (LCS) / gap uzunligi + kalit so'zlar albatta bo'lishi kerak
      const a = vW(target), b = vW(heard);
      const L = Array(b.length + 1).fill(0);
      for (let x = 0; x < a.length; x++) { let prev = 0; for (let y = 1; y <= b.length; y++) { const t = L[y]; L[y] = a[x] === b[y - 1] ? prev + 1 : Math.max(L[y], L[y - 1]); prev = t; } }
      const ok = (keys || []).every(k => vW(k).filter(w => w.length >= 3).every(w => b.indexOf(w) >= 0));
      return { r: a.length ? L[b.length] / a.length : 0, keys: ok };
    }
    // el ichiga 🎤 tugma: target gapni aytsa onOk(heard). keys = albatta eshitilishi kerak bo'lgan so'zlar
    const MIC = { r: null, fail: 0, endAt: 0 };   // sahifa bo'yicha umumiy holat
    function micBox(el, target, keys, label, onOk) {
      if (!el || (M.focus || []).indexOf("voice") < 0) return;
      if (!SR) { if (!MIC.hint) { MIC.hint = 1; el.insertAdjacentHTML("beforeend", `<div class="og-mic"><div class="hd"><b>🎤 Voice answers don't work in this browser</b><small>To use your voice, open the page in Chrome, Safari or Edge (not inside Telegram). For now, type your answer.</small></div></div>`); } return; }
      if (/[?&]dbg=1/.test(location.search)) window.__tgt = target;   // faqat sinov uchun
      el.insertAdjacentHTML("beforeend", `<div class="og-mic"><button type="button" aria-label="Speak">🎤</button><div class="hd"><b>${esc(label)}</b><small>Press the button and say the whole sentence in English</small></div></div>`);
      const box = el.lastElementChild, btn = box.querySelector("button"), hd = box.querySelector(".hd");
      // 4.12: iPhone Safari'da isFinal/onend ba'zan kelmaydi -> oraliq natija ham tekshiriladi, 8 s da majburiy to'xtash,
      // 2 marta ishlamasa 🎤 shu qurilmada o'chadi (faqat yozish qoladi)
      // 5.12: doimiy blok olib tashlandi -> faqat shu sahifa ochiq turganda ketma-ket 3 marta ovoz eshitilmasa 🎤 yashiriladi (yangilansa qaytadi).
      // iPhone'da har safar yangi SpeechRecognition ochish 2-marta ishlamay qolishiga olib kelardi -> bitta umumiy obyekt qayta ishlatiladi.
      let rec = null, done = false, best = null, live = "", tmr = 0, fin = null;
      try { localStorage.removeItem("og_mic_fail"); } catch (e) {}
      const fails = () => MIC.fail;
      const failUp = () => { MIC.fail++; };
      if (fails() >= 3) { box.remove(); return; }
      const consider = h => { h = String(h || "").trim(); if (!h) return; const sc = vScore(target, h, keys); if (!best || sc.keys && !best.sc.keys || sc.keys === best.sc.keys && sc.r >= best.sc.r) best = { h, sc }; };
      const passed = () => best && best.sc.r >= 0.8 && best.sc.keys;
      const finish = why => {   // bir marta ishlaydi
        if (!fin) return; const f = fin; fin = null; clearTimeout(tmr);
        try { f.onresult = f.onerror = f.onend = null; f.abort(); } catch (e) {}
        MIC.endAt = Date.now();
        btn.classList.remove("on"); rec = null;
        if (passed()) { done = true; btn.disabled = true; btn.textContent = "✅"; hd.innerHTML = `<b>Great, you said it correctly!</b><small>«${esc(best.h)}»</small>`; fx("ok"); G.voice = (G.voice || 0) + 1; ctx.save(); MIC.fail = 0; onOk && onOk(best.h); return; }
        if (best) { fx("bad"); hd.innerHTML = `<b>Say it once more</b><small>I heard: «${esc(best.h)}»${best.sc.keys ? "" : " · the key word was not heard"}</small>`; return; }
        failUp();
        if (why === "nosvc") { MIC.fail = 3; hd.innerHTML = `<b>🎤 doesn't work in this browser</b><small>For voice, open the page in Chrome, Safari or Edge. For now, type your answer.</small>`; btn.disabled = true; btn.textContent = "✍️"; return; }
        if (fails() >= 3) { hd.innerHTML = `<b>🎤 is not working right now</b><small>Type your answer. If you reload the page, 🎤 will come back.</small>`; btn.disabled = true; btn.textContent = "✍️"; return; }
        hd.innerHTML = why === "perm" ? `<b>🎤 didn't work</b><small>Allow the microphone or type your answer.</small>` : `<b>No voice was heard</b><small>Press again or type your answer.</small>`;
      };
      btn.onclick = () => {
        if (done) return;
        if (rec) { finish("stop"); return; }   // 2-bosish = to'xtatish (har doim ishlaydi)
        best = null; live = "";
        if (Date.now() - MIC.endAt < 600) { hd.innerHTML = `<b>One second…</b><small>Then press 🎤 again</small>`; return; }
        try { MIC.r = MIC.r || new SR(); rec = MIC.r; } catch (e) { failUp(); box.remove(); return; }
        fin = rec; rec.lang = "en-US"; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false;
        btn.classList.add("on"); hd.innerHTML = `<b>Listening…</b><small>Speak now. Press 🎤 again to stop</small>`;
        rec.onresult = e => {
          const R = [...e.results];
          live = R.map(r => r[0].transcript).join(" ");
          hd.innerHTML = `<b>Listening…</b><small>${esc(live)}</small>`;
          consider(live);
          const last = R[R.length - 1], pre = R.slice(0, -1).map(r => r[0].transcript).join(" ");
          for (let n = 1; n < last.length; n++) consider(pre + " " + last[n].transcript);
          if (passed()) setTimeout(() => finish("ok"), 400);
        };
        rec.onerror = e => finish(e.error === "not-allowed" ? "perm" : e.error === "network" || e.error === "service-not-allowed" || e.error === "language-not-supported" ? "nosvc" : "err");
        rec.onend = () => finish("end");
        tmr = setTimeout(() => finish("time"), 8000);
        try { rec.start(); } catch (e) { finish("err"); }
      };
    }

    // ---------- holat ----------
    ans.og3 = ans.og3 || {};
    const G = ans.og3; G.xp = G.xp || 0; G.combo = G.combo || 0; G.best = G.best || 0; G.first = G.first || {}; G.miss = G.miss || {}; G.done = G.done || {}; G.extra = G.extra || [];
    // navbat: B (qoida kartasi bilan) -> A (topish+tanlash, 3 kartadan keyin yozish) -> C (tanlash, keyin yozish) -> D
    let Q = [];
    if (Array.isArray(M.order) && M.order.length) {   // reading: tartib serverdan (bo'limlar ketma-ketligi); Ct = Cm dan 1 karta keyin
      const lag = [];
      M.order.forEach(q => { Q.push(q); if (/^Cm\d+$/.test(q)) lag.push("Ct" + q.slice(2)); else if (lag.length) Q.push(lag.shift()); });
      Q.push(...lag);
    } else {
    (M.B || []).forEach((_, i) => Q.push("B" + i));
    const nA = (M.A || []).length, lagA = [];
    for (let i = 0; i < nA; i++) { Q.push("Af" + i); lagA.push("At" + i); if (i >= 1) Q.push(lagA.shift()); }
    Q.push(...lagA);
    const nC = (M.C || []).length, lagC = [];
    for (let i = 0; i < nC; i++) { Q.push("Cm" + i); lagC.push("Ct" + i); if (i >= 1) Q.push(lagC.shift()); }
    Q.push(...lagC);
    (M.D || []).forEach((_, i) => Q.push("D" + i));
    }
    const BASE = Q.length;
    // 28.11: to'g'ri javob o'rni muvozanatli — ketma-ket har 4 ta savolda 1-2-3-4 o'rinlar bir martadan (aralash),
    // shuning uchun bir o'quvchida javob bir joyga to'planib qolmaydi (o'quvchi fikri: "ko'pincha 4-variant").
    const SLOT = {};
    { let blk = [], m = 0;
      Q.forEach(q => { const k = q.replace(/\d+$/, ""), i = +q.slice(k.length);
        const ids = k === "B" || k === "D" || k === "Cm" ? [q] : k === "Af" ? ((M.A[i] || {}).sp || []).map((_, n) => q + "." + n) : [];
        ids.forEach(id => { if (!blk.length) blk = ctx.order(4, seed("slot" + (m++))); SLOT[id] = blk.shift(); });
      }); }
    const slotFor = (id, suf) => { const base = id.split("~")[0], s0 = SLOT[base + suf]; if (s0 == null || id === base) return s0;
      const o = ctx.order(4, seed("rep" + id + suf)); return o[0] !== s0 ? o[0] : o[1]; };   // takrorda boshqa o'rin
    const place = (n, ok, slot, sd) => { const o = ctx.order(n, sd); if (ok < 0 || ok >= n || slot == null) return o;
      const r = o.filter(j => j !== ok); r.splice(slot % n, 0, ok); return r; };
    Q.push(...G.extra);   // qayta chiqadigan kartalar (qayta yuklanganda ham)
    let pos = 0, shownTip = {};
    const doneN = () => Object.keys(G.done).length;
    function prog() {
      const tot = BASE + G.extra.length;
      $("ogPb").style.width = Math.round(100 * Math.min(1, doneN() / Math.max(1, tot))) + "%";
      $("ogCb").textContent = (G.combo >= 2 ? "🔥" + G.combo + " " : "") + "⭐" + G.xp;
    }
    function toast(t) { const d = document.createElement("div"); d.className = "og-toast"; d.textContent = t; root.appendChild(d); setTimeout(() => d.remove(), 1700); }
    // karta yakuni: birinchi urinishda to'g'ri bo'lmasa, 4 kartadan keyin yana chiqadi (to'g'ri yechilmaguncha, ko'pi bilan 3 marta)
    function resolve(id, miss) {
      const rep = id.indexOf("~") > 0, base = id.split("~")[0];
      if (!rep && !(base in G.first)) G.first[base] = !miss;
      G.miss[base] = (G.miss[base] || 0) + miss;
      if (miss) {
        G.combo = 0;
        const n = (id.split("~")[1] | 0) + 1;
        if (n <= 6) { const nid = base + "~" + n; G.extra.push(nid); Q.splice(Math.min(Q.length, pos + 4), 0, nid); }
      } else { G.combo++; G.best = Math.max(G.best, G.combo); G.xp += rep ? 5 : 10 + (G.combo >= 5 ? 5 : 0); }
      G.done[id] = 1; ctx.save(); prog();
    }
    // variantli savolda nechanchi marta xato qilinyapti (shu savolning barcha chiqishlari bo'yicha)
    function wrongCount(id) { const base = id.split("~")[0]; G.wr = G.wr || {}; G.wr[base] = (G.wr[base] || 0) + 1; return G.wr[base]; }
    function okFoot(id, miss, extraHtml) {
      fx(miss ? "tap" : "ok");
      F.className = "og-ft ok";
      F.innerHTML = `<div class="og-fb"><div class="og-fh">✅ ${miss ? "Correct, now you got it" : praise()}${!miss && G.combo >= 3 ? " 🔥" + G.combo : ""}</div>${extraHtml || ""}${miss ? `<div class="og-fn">This question will come back later.</div>` : ""}</div><button class="og-btn" id="ogN">${RD && /💡/.test(extraHtml || "") ? "✓ I've read the note" : "Continue"}</button>`;   // 20.12: reading drill note = read and confirm
      $("ogN").onclick = () => { fx("tap"); pos++; next(); };
    }
    function badFoot(msg) { fx("bad"); F.className = "og-ft bad"; F.innerHTML = `<div class="og-fb"><div class="og-fh">❌ ${msg || "Wrong. Try again."}</div></div>`; }

    // ---------- boshlash ----------
    function hero() {
      const started = doneN() > 0, cnt = k => (M[k] || []).length;
      B.innerHTML = `<div class="og-card og-hero"><div class="og-big">🎯</div><h2>${esc(R.name)}</h2>
        ${RD ? `<p>${mk(M.intro || "")}</p>` : `<p>This practice is made from your own mistakes. Focus: <b>${esc((M.focus || []).join(", ") || "grammar")}</b></p>`}
        <div class="og-secs">${RD ? (M.secs || []).map(s => `<div class="og-sec"><i>${esc(s.i)}</i><div><b>${esc(s.b)}</b><span>${esc(s.s)}</span></div><em>${s.n}</em></div>`).join("") : `
          ${cnt("B") ? `<div class="og-sec"><i>🧠</i><div><b>Rules</b><span>A rule, then choose the answer</span></div><em>${cnt("B")}</em></div>` : ""}
          ${nA ? `<div class="og-sec"><i>✍️</i><div><b>Find, choose, write</b><span>Mistakes from your own essays</span></div><em>${nA}</em></div>` : ""}
          ${nC ? `<div class="og-sec"><i>🔤</i><div><b>Your words</b><span>Choose, then type it yourself</span></div><em>${nC}</em></div>` : ""}
          ${cnt("D") ? `<div class="og-sec"><i>📖</i><div><b>Reading: synonyms</b><span>Find the word with the same meaning</span></div><em>${cnt("D")}</em></div>` : ""}`}
        </div>
        <div class="og-hint" style="text-align:left">🕹 <b>How it works:</b> if your answer is wrong, the question comes back a few cards later, again and again until you get it right. On typing cards you can't go on until you type it correctly. After 3 mistakes you get a hint.</div>
        ${R.deadline ? `<p style="font-size:.85rem">⏰ Deadline: <b>${esc(R.deadline)}</b>${R.closed ? " · <span style='color:var(--bad)'>passed</span>" : ""}</p>` : ""}</div>`;
      F.className = "og-ft"; F.innerHTML = `<button class="og-btn or" id="ogGo"${R.closed ? " disabled" : ""}>${started ? "Continue" : "Start"}</button>`;
      $("ogGo").onclick = () => { fx("tap"); next(); };
      prog();
    }
    function next() {
      if (AU) { try { AU.pause(); } catch (e) {} AU = null; }
      while (pos < Q.length && G.done[Q[pos]]) pos++;
      if (pos >= Q.length) return finish();
      const id = Q[pos], base = id.split("~")[0], rep = id.indexOf("~") > 0;
      B.scrollTop = 0; prog();
      const m = base.match(/^(B|D|Af|At|Cm|Ct)(\d+)$/), k = m[1], i = +m[2];
      if (k === "B" && !rep && !shownTip[M.B[i].type] && ruleOf(M.B[i].type)) { shownTip[M.B[i].type] = 1; return tip(id, i); }
      if (k === "Af" && i === 0 && !G.aIntro) return aIntro(id);
      if (k === "B" || k === "D" || k === "Cm") return mc(id, k === "Cm" ? "C" : k, i, rep);
      if (k === "Af") return rep ? choose(id, i, rep) : find(id, i);
      if (k === "At") return typeA(id, i, rep);
      if (k === "Ct") return typeC(id, i, rep);
    }
    function tip(id, i) {
      const r = ruleOf(M.B[i].type);
      B.innerHTML = `<div class="og-card"><span class="og-tag">💡 Rule</span><div class="og-q">${esc(r.type)}</div><div class="og-rule">${esc(r.rule)}</div><p class="og-sub" style="margin-top:4px">Read it: the next questions are about this.</p></div>`;
      F.className = "og-ft"; F.innerHTML = `<button class="og-btn" id="ogN">Got it</button>`;
      $("ogN").onclick = () => { fx("tap"); mc(id, "B", i, false); };
    }
    function aIntro(id) {
      B.innerHTML = `<div class="og-card og-hero"><div class="og-big">🕵️</div><h2>Now your own mistakes</h2><p>Each sentence has a mistake you made in your essays.<br><b>1.</b> Find the wrong word. <b>2.</b> Choose the correct one.<br><b>3.</b> A little later you will write the sentence correctly yourself.</p></div>`;
      F.className = "og-ft"; F.innerHTML = `<button class="og-btn or" id="ogN">Let's start</button>`;
      $("ogN").onclick = () => { G.aIntro = 1; ctx.save(); fx("tap"); next(); };
    }

    // ---------- B / C / D: variant tanlash (to'g'ri topmaguncha) ----------
    function mc(id, k, i, rep) {
      const x = M[k][i], ord = place(x.o.length, keyOf(k, i), slotFor(id, ""), ctx.KEY + k + i + (rep ? id : ""));
      const lab = RD ? { B: [x.sec || "📖 Reading", ""], C: ["✍️ Word", "Which word fits the gap? (then you will type it)"], D: ["📖 Words", ""] }[k]
        : { B: ["🧠 Rule", "Choose the correct answer"], C: ["🔤 Your word", "Which one is spelt correctly?"], D: ["📖 Reading synonym", "The text says this with another word. Which one?"] }[k];
      const q = RD ? (k === "D" ? `<div class="og-word"><small>📖 Word</small>${esc(x.q)}</div>` + ctxBox(x, "📖 In the text") + `<div class="og-q">What does it mean here?</div>`
          : k === "B" && x.type === "Check" ? `<div class="og-chk"><small>💡 From a note you read</small>${mk(String(x.q).replace(/^From an earlier 💡 note:\s*/, ""))}</div>`
          : k === "C" ? ctxBox(x, "") + `<div class="og-ex">${esc(x.q).replace(/_{2,}/, '<span class="og-gap">?</span>')}</div>`
          : x.au ? auHtml(x) + `<div class="og-q">${mk(x.q)}</div>`
          : (x.img ? `<img class="og-img" src="${esc(auSrc(x.img))}" alt="">` : "") + (cmpOf(x) || ctxBox(x, x.cl || "From the text") + `<div class="og-q">${mk(x.q)}</div>`))
        : k === "D" ? `<div class="og-q" style="font-size:1.5rem;text-align:center;margin:10px 0 18px">${esc(x.q)} = ?</div>` : `<div class="og-ex">${esc(x.q).replace(/_{2,}/, '<span class="og-gap">?</span>')}</div>`;
      let miss = 0;
      const draw = () => {
        B.innerHTML = `<div class="og-card"><span class="og-tag">${lab[0]}</span>${x.type && k === "B" ? `<span class="og-tag or">${esc(x.type)}</span>` : ""}${rep ? `<span class="og-tag or">🔁 Again</span>` : ""}
          ${lab[1] ? `<div class="og-sub" style="margin:0 0 10px">${lab[1]}</div>` : ""}${q}<div id="ogH"></div>
          <div class="og-opts">${ord.map((j, n) => `<button class="og-o" data-j="${j}"><kbd>${n + 1}</kbd><span>${esc(x.o[j])}</span></button>`).join("")}</div></div>`;
        F.className = "og-ft"; F.innerHTML = `<div class="og-fn" style="text-align:center">Tap an answer</div>`;
        B.querySelectorAll(".og-o").forEach(b => b.onclick = () => pick(b));
        auWire(x);
      };
      const pick = b => {
        const j = +b.dataset.j;
        if (okIdx(k, i, j)) {
          B.querySelectorAll(".og-o").forEach(o => o.disabled = true); b.classList.add("ok");
          if (!rep) ans[k][i] = j;
          resolve(id, miss);
          okFoot(id, miss, RD ? izOf(x) : miss && k === "B" && ruleOf(x.type) ? `<div class="og-fn">💡 ${esc(ruleOf(x.type).rule)}</div>` : "");
          const st = k === "B" && (String(x.q).match(/(?:Javob boshlanishi|Answer starts): «(.+?)»/) || [])[1];
          if (st) micBox(B.querySelector(".og-card"), st + " " + x.o[j], [], "Now read this answer aloud (optional)", null);
          return;
        }
        // xato: to'g'ri javob ko'rsatiladi, savol keyinroq aralashtirilgan variantlar bilan qaytadi (to'g'ri topmaguncha)
        // 1- va 2-xato: faqat "Xato" (javob ham, izoh ham yo'q); 3-xatoda to'g'ri javob + izoh. Har safar savol keyinroq qaytadi.
        miss++; b.classList.add("bad");
        const wn = wrongCount(id), show = wn >= 3;
        B.querySelectorAll(".og-o").forEach(o => { o.disabled = true; if (show && okIdx(k, i, +o.dataset.j)) o.classList.add("ok"); });
        resolve(id, miss);
        const r = k === "B" && !RD ? ruleOf(x.type) : RD && x.iz ? { rule: x.iz } : null;
        fx("bad"); F.className = "og-ft bad";
        F.innerHTML = `<div class="og-fb"><div class="og-fh">❌ Wrong${show ? "" : wn === 2 ? " (2nd time)" : ""}</div>${show ? `<div class="og-fa">Correct answer: ${esc(x.o[keyOf(k, i)])}</div>${r ? `<div class="og-fn">💡 ${esc(r.rule)}</div>` : ""}${RD ? rvOf(x) : ""}` : ""}<div class="og-fn">🔁 This question will come back a few cards later.</div></div><button class="og-btn" id="ogN">Continue</button>`;
        $("ogN").onclick = () => { fx("tap"); pos++; next(); };
      };
      draw();
    }

    // ---------- A1: xatoni topish ----------
    function find(id, i) {
      const x = M.A[i], xs = x.sp.map((s, n) => ({ s, n })).filter(o => o.s.t !== "ins");
      if (!xs.length) return choose(id, i, false);
      const toks = []; x.s.replace(/\S+/g, (w, at) => { toks.push({ w, at, e: at + w.length }); return w; });
      const spanOf = tk => { const f = xs.find(o => tk.at < o.s.st + Math.max(1, o.s.ln) && tk.e > o.s.st); return f ? f.n : -1; };
      const hit = []; let miss = 0;
      B.innerHTML = `<div class="og-card"><span class="og-tag">✍️ ${i + 1}-gap · 1-qadam</span><span class="og-tag or">${esc(x.type)}</span>
        <div class="og-q">Tap the wrong word${xs.length > 1 ? ` <span style="color:var(--muted);font-size:.95rem">(${xs.length} places)</span>` : ""}</div>
        <div class="og-chips">${toks.map((t, n) => `<button class="og-ch" data-n="${n}">${esc(t.w)}</button>`).join("")}</div><div id="ogH"></div></div>`;
      F.className = "og-ft"; F.innerHTML = `<div class="og-fn" style="text-align:center">Tap the word with the mistake</div>`;
      B.querySelectorAll(".og-ch").forEach(b => b.onclick = () => {
        const si = spanOf(toks[+b.dataset.n]);
        if (si >= 0) {
          if (hit.indexOf(si) < 0) hit.push(si);
          B.querySelectorAll(".og-ch").forEach(c => { if (spanOf(toks[+c.dataset.n]) === si) { c.classList.add("hit"); c.disabled = true; } });
          fx("ok");
          if (hit.length >= xs.length) { G.findMiss = G.findMiss || {}; G.findMiss[i] = miss; ctx.save(); setTimeout(() => choose(id, i, false, miss), 500); }
        } else {
          miss++; b.classList.remove("miss"); void b.offsetWidth; b.classList.add("miss"); badFoot("This word is correct. Find another one.");
          if (miss >= 3) {
            B.querySelectorAll(".og-ch").forEach(c => { if (spanOf(toks[+c.dataset.n]) >= 0 && !c.disabled) c.classList.add("show"); });
            $("ogH").innerHTML = `<div class="og-hint">💡 <b>Hint:</b> the mistake now has a red wavy line. Tap that word.</div>`;
          }
        }
      });
    }
    // ---------- A2: to'g'risini tanlash (har bir joy uchun) ----------
    function choose(id, i, rep, missIn) {
      const x = M.A[i]; let n = 0, miss = missIn || 0, spMiss = 0; const vals = [];
      const draw = () => {
        let h = "", p = 0;
        x.sp.forEach((s, k) => {
          h += esc(x.s.slice(p, s.st));
          if (k < n) h += `<span class="og-slot done">${esc(vals[k])}</span>` + (s.t === "ins" ? " " : "");
          else if (k === n) h += `<span class="og-slot cur">${s.t === "ins" ? "‸ ?" : "?"}</span>` + (s.t === "ins" ? " " : "");
          else h += s.t === "ins" ? "" : `<s style="color:var(--bad)">${esc(x.s.substr(s.st, s.ln))}</s>`;
          p = s.st + s.ln;
        });
        h += esc(x.s.slice(p));
        const s = x.sp[n], orig = s.t === "ins" ? "a word is missing here" : `instead of "${x.s.substr(s.st, s.ln)}"`;
        B.innerHTML = `<div class="og-card"><span class="og-tag">✍️ ${i + 1}-gap · ${rep ? "🔁 Takror" : "2-qadam"}</span><span class="og-tag or">${esc(x.type)}</span>
          <div class="og-q">Choose the correct one <span style="color:var(--muted);font-size:.9rem;font-weight:600">(${esc(orig)})</span></div>
          <div class="og-ed">${h}</div><div id="ogH">${spMiss >= 2 && x.izoh ? `<div class="og-hint">💡 <b>Yordam:</b> ${esc(x.izoh)}</div>` : ""}</div>
          <div class="og-opts">${place(s.o.length, s.o.indexOf(spAns(i, n)), slotFor(id, "." + n), ctx.KEY + id + n).map(j => s.o[j]).map((o, m) => `<button class="og-o" data-v="${esc(o)}"><kbd>${m + 1}</kbd><span>${esc(o)}</span></button>`).join("")}</div></div>`;
        F.className = "og-ft"; F.innerHTML = `<div class="og-fn" style="text-align:center">${x.sp.length > 1 ? `Place ${n + 1} of ${x.sp.length}` : "Tap an answer"}</div>`;
        B.querySelectorAll(".og-o").forEach(b => b.onclick = () => {
          const v = b.dataset.v;
          if (spOk(i, n, v)) { vals[n] = v; n++; spMiss = 0; fx("ok"); if (n >= x.sp.length) return done(); return setTimeout(draw, 350); }
          miss++; b.classList.add("bad");
          const wn = wrongCount(id), show = wn >= 3;
          B.querySelectorAll(".og-o").forEach(o => { o.disabled = true; if (show && spOk(i, n, o.dataset.v)) o.classList.add("ok"); });
          resolve(id, miss);
          fx("bad"); F.className = "og-ft bad";
          F.innerHTML = `<div class="og-fb"><div class="og-fh">❌ Wrong${show ? "" : wn === 2 ? " (2nd time)" : ""}</div>${show ? `<div class="og-fa">Correct: ${esc(spAns(i, n))}</div>${x.izoh ? `<div class="og-fn">💡 ${esc(x.izoh)}</div>` : ""}` : ""}<div class="og-fn">🔁 This sentence will come back a few cards later.</div></div><button class="og-btn" id="ogN">Continue</button>`;
          $("ogN").onclick = () => { fx("tap"); pos++; next(); };
        });
      };
      const done = () => {
        B.querySelectorAll(".og-o").forEach(o => o.disabled = true);
        const full = compose(i, vals);
        resolve(id, miss);
        okFoot(id, miss, `<div class="og-fa">${esc(full)}</div>${rep ? "" : `<div class="og-fn">✍️ A little later you will write this sentence yourself.</div>`}`);
      };
      draw();
    }
    // ---------- A3: o'zi yozadi ----------
    function typeA(id, i, rep) {
      const x = M.A[i]; let miss = 0; const vals = x.sp.map(() => "");
      let h = "", p = 0;
      x.sp.forEach((s, n) => {
        h += esc(x.s.slice(p, s.st));
        h += `<input data-n="${n}" class="${s.t === "ins" ? "ins" : ""}" placeholder="${s.t === "ins" ? "‸" : "?"}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="width:5ch">` + (s.t === "ins" ? " " : "");
        p = s.st + s.ln;
      });
      h += esc(x.s.slice(p));
      const orig = x.sp.map(s => s.t === "ins" ? "‸" : x.s.substr(s.st, s.ln));
      B.innerHTML = `<div class="og-card"><span class="og-tag">✍️ ${i + 1}-gap · ${rep ? "🔁 Takror" : "3-qadam"}</span><span class="og-tag or">${esc(x.type)}</span>
        <div class="og-q">Now write it yourself</div><p class="og-sub">The mistake was: ${orig.map(o => `<s style="color:var(--bad)">${esc(o)}</s>`).join(", ")}</p>
        <div class="og-ed">${h}</div><div id="ogH"></div></div>`;
      F.className = "og-ft"; F.innerHTML = `<button class="og-btn" id="ogK" disabled>Check</button>`;
      const inputs = [...B.querySelectorAll(".og-ed input")];
      inputs.forEach(inp => inp.oninput = () => { vals[+inp.dataset.n] = inp.value; inp.classList.remove("no"); inp.style.width = Math.max(5, inp.value.length + 1) + "ch"; $("ogK").disabled = vals.some((v, n) => !v.trim() && x.sp[n].t !== "ins"); });
      inputs.forEach(inp => inp.onkeydown = e => { if (e.key === "Enter" && !$("ogK").disabled) $("ogK").click(); });
      setTimeout(() => { try { inputs[0].focus(); } catch (e) {} }, 60);
      const check = () => {
        const bad = x.sp.map((_, n) => !spOk(i, n, vals[n]));
        if (!bad.some(Boolean)) {
          inputs.forEach(inp => { inp.classList.add("ok"); inp.readOnly = true; });
          if (!rep) ans.A[i] = compose(i, vals);
          resolve(id, miss);
          return okFoot(id, miss, `<div class="og-fa">${esc(compose(i, vals))}</div>`);
        }
        miss++;
        inputs.forEach((inp, n) => { inp.classList.toggle("no", bad[n]); inp.classList.toggle("ok", !bad[n]); });
        badFoot(miss >= 3 ? "Still wrong. Look at the hint." : "The red part is still wrong.");
        F.insertAdjacentHTML("beforeend", `<button class="og-btn" id="ogK">Check</button>`); $("ogK").onclick = check;
        if (miss >= 3) $("ogH").innerHTML = `<div class="og-hint">💡 <b>Hint:</b> ${x.sp.map((s, n) => bad[n] ? (s.hint || "") : "").filter(Boolean).map(esc).join(" · ")}${miss >= 5 ? `<br>Correct answer: <b>${x.sp.map((_, n) => esc(spAns(i, n))).join(" / ")}</b>. Type it.` : ""}</div>`;
        else if (miss === 2 && x.izoh) $("ogH").innerHTML = `<div class="og-hint">💡 ${esc(x.izoh)}</div>`;
      };
      const full = compose(i, x.sp.map((_, n) => spAns(i, n)));
      micBox(B.querySelector(".og-card"), full, x.sp.map((_, n) => spAns(i, n)), "Or say the whole sentence aloud", () => {
        x.sp.forEach((_, n) => { vals[n] = spAns(i, n); if (inputs[n]) { inputs[n].value = vals[n]; inputs[n].style.width = Math.max(5, vals[n].length + 1) + "ch"; } });
        $("ogK").disabled = false; check();
      });
      $("ogK").onclick = check;
    }
    // ---------- C2: so'zni o'zi yozadi ----------
    function typeC(id, i, rep) {
      const x = M.C[i], w = cWord(i); let miss = 0;
      B.innerHTML = `<div class="og-card"><span class="og-tag">${RD ? (x.au && x.sec ? esc(x.sec) : "✍️ Word · type it") : "🔤 Your word · type it"}</span>${rep ? `<span class="og-tag or">🔁 Again</span>` : ""}
        <div class="og-q">${x.au ? "Listen and type the answer you hear in the gap" : "Type the word correctly in the gap"}</div>${RD ? (x.au ? auHtml(x) : ctxBox(x, "")) : ""}
        <div class="og-ex">${esc(x.q).replace(/_{2,}/, '<span class="og-gap">?</span>')}</div>
        <input class="og-ta" id="ogIn" style="min-height:0" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type the word…"><div id="ogH" style="margin-top:12px"></div></div>`;
      F.className = "og-ft"; F.innerHTML = `<button class="og-btn" id="ogK" disabled>Check</button>`;
      const inp = $("ogIn"); auWire(x); if (!x.au) setTimeout(() => inp.focus(), 60);
      inp.oninput = () => { $("ogK").disabled = !inp.value.trim(); };
      inp.onkeydown = e => { if (e.key === "Enter" && inp.value.trim()) check(); };
      const check = () => {
        if (okText("C" + i, inp.value, x.ah || [], !!x.cs)) { inp.readOnly = true; resolve(id, miss); return okFoot(id, miss, `<div class="og-fa">${esc(w)}</div>${RD ? izOf(x) : ""}`); }
        miss++; badFoot(miss >= 3 ? "Still wrong. Look at the hint." : "Check the letters.");
        F.insertAdjacentHTML("beforeend", `<button class="og-btn" id="ogK">Check</button>`); $("ogK").onclick = check;
        if (miss >= 3) $("ogH").innerHTML = `<div class="og-hint">💡 <b>Hint:</b> ${esc(w.slice(0, Math.ceil(w.length / 2)))}${"_".repeat(Math.floor(w.length / 2))} (${w.length} letters)${miss >= 5 ? `<br>Correct spelling: <b>${esc(w)}</b>` : ""}</div>${miss >= 5 ? rvOf(x) : ""}`;
      };
      micBox(B.querySelector(".og-card"), x.q.replace(/_{2,}/, w), [w], "Or say the whole sentence aloud", () => { inp.value = w; check(); });
      $("ogK").onclick = check;
    }

    // ---------- yakun ----------
    function finish() {
      prog(); $("ogPb").style.width = "100%"; fx("end");
      const ids = Object.keys(G.first), ok = ids.filter(k => G.first[k]).length, pct = Math.round(100 * ok / Math.max(1, ids.length));
      const hard = Object.keys(G.miss).filter(k => G.miss[k] > 0).sort((a, b) => G.miss[b] - G.miss[a]).slice(0, 4);
      const nameOf = k => { const m = k.match(/^(B|D|Af|At|Cm|Ct)(\d+)$/); const i = +m[2]; return RD && m[1] === "B" ? (M.B[i].nm || M.B[i].type) : RD && m[1] === "D" ? "Word: " + M.D[i].q : m[1] === "B" ? "Rule: " + M.B[i].type : m[1][0] === "A" ? M.A[i].type + " (sentence " + (i + 1) + ")" : m[1][0] === "C" ? "Word: " + cWord(i) : "Synonym: " + M.D[i].q; };
      ans.st = { v: 3, n: ids.length, first: ok, pct: pct, miss: G.miss };
      ctx.save();
      B.innerHTML = `<div class="og-card og-hero"><div class="og-big">🏆</div><h2>Practice finished!</h2><p>You got everything right in the end. Now submit it.</p>
        ${G.best >= 5 ? `<div class="og-stk">🔥 Longest streak: ${G.best} correct in a row</div>` : ""}
        <div class="og-res"><div><b>${pct}%</b><span>on the first try</span></div><div><b>${ok}/${ids.length}</b><span>right first time</span></div><div><b>⭐${G.xp}</b><span>points</span></div></div>
        ${hard.length ? `<div class="og-tops"><b>Practise these more:</b>${hard.map(k => `<div>${esc(nameOf(k))}<span>${G.miss[k]} mistakes</span></div>`).join("")}</div>` : ""}</div>`;
      F.className = "og-ft"; F.innerHTML = `<button class="og-btn or" id="ogS">📤 Submit</button>`;
      $("ogS").onclick = () => {
        const b = $("ogS"); b.disabled = true; b.textContent = "Sending…";
        ctx.send("new", () => { root.className = "hide"; root.innerHTML = ""; document.documentElement.classList.remove("og-lock"); },
          err => { b.disabled = false; b.textContent = "📤 Try again"; toast(err || "Internet error. Your answers are saved."); });
      };
    }
    hero();
  };
})();
