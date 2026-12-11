// Kurs bo'limlari: Yo'qlama (davomat + hisob-kitob) va Baholar (ASSESSMENT).  (16.11: "Bugungi davomat" oynasi — Keldi/Sababli/Kelmadi/Kechikdi)
// Manba: Google Sheet "Course" (yagona manba; har kuni Drive "Hometask/Course zaxira" ga .xlsx nusxa olinadi).
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const OY = { january: "Yanvar", february: "Fevral", march: "Mart", april: "Aprel", may: "May", june: "Iyun", july: "Iyul", august: "Avgust",
    september: "Sentabr", october: "Oktabr", november: "Noyabr", december: "Dekabr" };
  const OYQ = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
  const SK = { listening: "🎧", reading: "📖", writing: "✍️", speaking: "🎙" };
  let data = null, loading = null, month = null, skill = "all", summer = false, pick = null, edAt = false, edBh = false, curAt = null, curBh = null;
  try { month = localStorage.getItem("cls_c_month"); skill = localStorage.getItem("cls_c_skill") || "all"; } catch (e) {}

  const ST = [["+", "Keldi", "y"], ["s", "Sababli", "s"], ["-", "Kelmadi", "n"], ["k", "Kechikdi", "k"]];
  const isMark = v => /^[+\-sk]$/i.test(String(v || "").trim());
  const T = () => window.CLS_TP;   // asosiy skript beradi: api, group(), groups
  const norm = s => String(s || "").toLowerCase().replace(/[‘’ʻʼ`']/g, "'").replace(/\s+/g, " ").trim();
  const dOf = s => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(s).trim()); return m ? new Date(+m[3], m[2] - 1, +m[1]) : null; };
  const num = v => { const s = String(v == null ? "" : v).trim().replace(",", "."); return s === "" || isNaN(+s) ? null : +s; };
  const money = s => +(String(s || "").replace(/[^\d]/g, "")) || 0;
  const fmtMoney = n => n.toLocaleString("en-US") + " so'm";

  // ---------- yuklash ----------
  function load(force) {
    if (data && !force) return Promise.resolve(data);
    if (loading) return loading;
    ["atMsg", "bhMsg"].forEach(i => $(i).textContent = "Course jadvalidan o'qilmoqda…");
    loading = T().api({ admin: "course_get" }).then(r => {
      loading = null;
      if (!r.ok) throw new Error(r.error);
      data = r; ["atMsg", "bhMsg"].forEach(i => $(i).textContent = ""); return r;
    }).catch(e => { loading = null; ["atMsg", "bhMsg"].forEach(i => $(i).textContent = "⚠️ " + e.message); throw e; });
    return loading;
  }
  function label() {
    const g = T().group(), gs = (data && data.groups) || {};
    return (gs[g] || {}).course || null;
  }
  // bitta guruh bloki: sarlavha qatorida "(MORNING GROUP)" bor; keyin ustunlar, "Kunlar:"/"Topshiriqlar:" va o'quvchilar
  function block(vals, lbl) {
    const L = norm(lbl);
    const t = vals.findIndex(r => r && norm(r[0]).includes(L));
    if (t < 0) return null;
    let h = t + 1; while (h < vals.length && !/ism/i.test((vals[h] || [])[1] || "")) h++;
    if (h >= vals.length) return null;
    const head = vals[h], sub = vals[h + 1] || [], rows = []; let tot = null;
    for (let i = h + 2; i < vals.length; i++) {
      const r = vals[i] || [];
      if (/JAMI/i.test(r[0] || "")) { tot = r; break; }
      if (!/^\d+$/.test(String(r[0] || "").trim()) || !String(r[1] || "").trim()) break;
      rows.push(r);
    }
    return { head, sub, rows, tot };
  }
  // guruhdan o'chirilgan/arxivlangan o'quvchilar (LC Panel roster_removed.json): ism kaliti -> qachon
  const nKey = s => norm(s).split(" ").filter(Boolean).sort().join(" ");
  function gone(g) {
    const chat = String(((data.groups || {})[g] || T().groups[g] || {}).chat || ""), out = {};
    Object.values(data.removed || {}).forEach(x => { if (x && x.name && x.at && (!chat || String(x.chat) === chat)) out[nKey(x.name)] = new Date(x.at); });
    return out;
  }
  const ddm = d => String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0");
  const months = () => (data.order || Object.keys(data.sheets)).filter(n => n !== "ASSESSMENT" && OY[norm(n)]);

  // ---------- YO'QLAMA ----------
  let sxOpen = null, keepX = false;
  function drawAt() {
    const g = T().group(), gname = T().groups[g].name;
    $("atGroup").textContent = "· " + gname;
    if (!data) return;
    const ms = months();
    if (!ms.includes(month)) month = ms.find(n => norm(n) === Object.keys(OY)[new Date().getMonth()]) || ms[ms.length - 1];
    $("atMonths").innerHTML = ms.map(n => `<button data-m="${esc(n)}" class="${n === month ? "active" : ""}">${OY[norm(n)]}</button>`).join("");
    $("atMonths").querySelectorAll("button").forEach(b => b.onclick = () => { month = b.dataset.m; try { localStorage.setItem("cls_c_month", month); } catch (e) {} drawAt(); });
    $("atAt").textContent = "Course · " + new Date(data.at).toTimeString().slice(0, 5);
    const lbl = label(), B = lbl && block(data.sheets[month] || [], lbl);
    $("atBody").classList.toggle("hide", !B); $("atMoneyCard").classList.toggle("hide", !B);
    // 11.12: Students bo'limida bitta jadval. Course bloki yo'q guruhda (Test) eski ro'yxat ko'rinadi.
    $("sxCard").classList.toggle("hide", !B); $("stListCard").classList.toggle("hide", !!B);
    if (!B) { $("atMsg").textContent = lbl ? `${OY[norm(month)]} varag'ida "${lbl}" bloki topilmadi.` : `${gname} guruhining Course jadvalida bloki yo'q.`; return; }
    const H = B.head, ci = re => H.findIndex(x => re.test(x || ""));
    const dc = H.map((x, i) => dOf(x) ? i : -1).filter(i => i >= 0);
    // ketganlar: oy boshlanishidan oldin ketgan — umuman ko'rsatilmaydi; shu oyda ketgan — yo'qlamada yo'q, hisob-kitobda o'sha kungacha qoladi
    const GN = gone(g), m0 = dc.length ? dOf(H[dc[0]]) : null, m1 = dc.length ? new Date(dOf(H[dc[dc.length - 1]]).getTime() + 864e5) : null;
    const left = r => { const d = GN[nKey(r[1])]; return !d || !m0 ? null : d < m0 ? "before" : d < m1 ? "during" : null; };
    const rowsAt = B.rows.filter(r => !left(r)), rowsMn = B.rows.filter(r => left(r) !== "before");
    const cK = ci(/Keldi/i), cM = ci(/Kelmadi/i), cP = ci(/Davomat/i), cD = ci(/To.lov kun/i), cS = ci(/O.quvchi to.lov/i), cT = ci(/O.qituvchi/i);
    // o'tilgan darslar: kamida bitta belgi qo'yilgan sana
    const held = dc.filter(i => B.rows.some(r => isMark(r[i])));
    const last = held[held.length - 1];
    const pct = r => { const k = +r[cK] || 0, m = +r[cM] || 0; return k + m ? Math.round(100 * k / (k + m)) : null; };
    const low = rowsAt.filter(r => { const p = pct(r); return p != null && p < 70; });
    const here = v => /^[+k]$/i.test(String(v || "").trim());   // keldi yoki kechikdi = darsda bo'lgan
    const lastIn = last != null ? B.rows.filter(r => here(r[last])).length : 0, lastAll = last != null ? B.rows.filter(r => isMark(r[last])).length : 0;
    $("atStats").innerHTML = [
      ["O'rtacha davomat", B.tot && B.tot[cP] || "—", "c-big"],
      ["O'tilgan darslar", held.length + " / " + dc.length, ""],
      ["Oxirgi dars" + (last != null ? " · " + H[last].slice(0, 5) : ""), last != null ? `${lastIn} / ${lastAll}` : "—", ""],
      ["Davomati 70% dan past", low.length, low.length ? "c-bad" : ""]].map(s => `<div class="stat ${s[2]}"><b>${esc(s[1])}</b>${esc(s[0])}</div>`).join("");
    const wd = i => { const d = dOf(H[i]); return `<th class="c-d${i === last ? " c-last" : ""}"><b>${d.getDate()}</b><span>${esc(String(B.sub[i] || "").slice(0, 4))}</span></th>`; };
    $("atMsg").textContent = "";   // 24.11: "Guruhdan chiqqanlar..." eslatmasi olib tashlandi (Dilshod so'rovi)
    curAt = { sheet: month, B };
    $("atBody").classList.toggle("c-editing", edAt);
    const SX = window.CLS_SX || null, ncol = dc.length + 5;
    $("atTbody").closest("table").style.setProperty("--n", dc.length);
    $("atHead").innerHTML = `<tr><th class="c-n">#</th><th class="c-nm">O'quvchi</th>${dc.map(wd).join("")}<th class="c-pc">Davomat</th><th class="sx-kc">Kartochkalar</th><th class="sx-ch"></th></tr>`;
    const mark = v => { v = String(v || "").trim().toLowerCase(); return v === "+" ? '<i class="m-y">✓</i>' : v === "-" ? '<i class="m-n">✕</i>' : v === "s" ? '<i class="m-s" title="Sababli">S</i>' : v === "k" ? '<i class="m-k" title="Kechikdi">K</i>' : '<i class="m-0"></i>'; };
    const bar = p => p == null ? '<span class="muted">—</span>' : `<div class="c-bar ${p < 70 ? "lo" : p < 85 ? "mid" : "hi"}"><span style="width:${p}%"></span></div><b>${p}%</b>`;
    const dl = i => { const d = dOf(H[i]); return String(d.getDate()).padStart(2, "0"); };
    const sum = r => { const k = +r[cK] || 0, m = +r[cM] || 0; return k + m ? `<span class="sx-km">${k}/${k + m}</span>` : ""; };
    // roster'da bor, lekin Course blokida qatori yo'q o'quvchilar (davomat qo'yib bo'lmaydi)
    const extra = SX ? SX.missing(rowsAt.map(r => r[1])) : [];
    const row = (nm, n, cells, pc) => { const op = sxOpen === nKey(nm);
      return `<tr class="sx-r${op ? " sx-on" : ""}"><td class="c-n">${n + 1}</td><td class="c-nm" data-sx="${esc(nm)}"><span class="sx-nm">${esc(nm)}</span>${SX ? SX.sub(nm) : ""}</td>${cells}
      <td class="c-pc">${pc}</td><td class="sx-kc" data-sx="${esc(nm)}">${SX ? SX.cards(nm) : ""}</td><td class="sx-ch" data-sx="${esc(nm)}">${op ? "▲" : "▾"}</td></tr>` +
      (op && SX ? `<tr class="sx-exp"><td colspan="${ncol}"><div class="sx-box">${SX.detail(nm)}</div></td></tr>` : ""); };
    $("atTbody").innerHTML = rowsAt.map((r, n) => row(r[1], n, dc.map(i => `<td class="c-d${i === last ? " c-last" : ""}${edAt ? " c-ed" : ""}" data-r="${esc(r[1])}" data-c="${i}" data-dl="${dl(i)}">${mark(r[i])}</td>`).join(""), sum(r) + bar(pct(r)))).join("") +
      extra.map((nm, j) => row(nm, rowsAt.length + j, dc.map(i => `<td class="c-d${i === last ? " c-last" : ""}" data-dl="${dl(i)}"><i class="m-0"></i></td>`).join(""), '<span class="muted" title="Course jadvalida qatori yo\'q">Course\'da yo\'q</span>')).join("");
    const perDay = i => { const n = B.rows.filter(r => here(r[i])).length, a = B.rows.filter(r => isMark(r[i])).length; return a ? `${n}<span>/${a}</span>` : ""; };
    $("atFoot").innerHTML = `<tr><td class="c-n"></td><td class="c-nm">Guruh bo'yicha jami</td>${dc.map(i => `<td class="c-d c-day${i === last ? " c-last" : ""}">${perDay(i)}</td>`).join("")}
      <td class="c-pc"><b>${esc(B.tot ? B.tot[cP] : "")}</b></td><td class="sx-kc"></td><td class="sx-ch"></td></tr>`;
    const w = $("atTbody").closest(".c-wrap"); if (!keepX) requestAnimationFrame(() => { const c = w.querySelector("th.c-last"); if (c) w.scrollLeft = Math.max(0, c.offsetLeft + c.offsetWidth - w.clientWidth + 4); });   // oxirgi darslar ko'rinib tursin
    // hisob-kitob
    const vals = data.sheets[month], grand = vals.find(r => r && /UMUMIY JAMI/i.test(r[0] || ""));
    const sumS = B.tot ? money(B.tot[cS]) : B.rows.reduce((a, r) => a + money(r[cS]), 0), sumT = B.tot ? money(B.tot[cT]) : B.rows.reduce((a, r) => a + money(r[cT]), 0);
    $("mnStats").innerHTML = [
      ["O'quvchilar to'lovi · " + gname, fmtMoney(sumS)],
      ["O'qituvchi ulushi · 60%", fmtMoney(sumT)],
      ["To'lov kunlari", B.tot ? B.tot[cD] : ""],
      grand ? ["Ikkala guruh · o'qituvchiga", grand[cT] || ""] : null].filter(Boolean).map(s => `<div class="stat"><b>${esc(s[1])}</b>${esc(s[0])}</div>`).join("");
    $("mnHead").innerHTML = `<tr><th class="c-n">#</th><th class="c-nm">O'quvchi</th><th class="c-r">Kelgan</th><th class="c-r">To'lov kunlari</th><th class="c-r">O'quvchi to'lovi</th><th class="c-r">O'qituvchiga 60%</th></tr>
      <tr class="c-subh"><th></th><th></th><th></th><th class="c-r">${esc(B.sub[cD] || "")}</th><th class="c-r">${esc(B.sub[cS] || "")}</th><th class="c-r">${esc(B.sub[cT] || "")}</th></tr>`;
    $("mnBody").innerHTML = rowsMn.map((r, n) => `<tr${left(r) ? ' class="c-left"' : ""}><td class="c-n">${n + 1}</td><td class="c-nm">${esc(r[1])}${left(r) ? ` <span class="c-lefttag">🗑 ${ddm(GN[nKey(r[1])])} da chiqdi</span>` : ""}</td><td class="c-r">${esc(r[cK])}</td><td class="c-r">${esc(r[cD])}</td><td class="c-r c-m">${esc(r[cS])}</td><td class="c-r c-m">${esc(r[cT])}</td></tr>`).join("");
    $("mnFoot").innerHTML = (B.tot ? `<tr><td></td><td class="c-nm">Guruh bo'yicha jami</td><td class="c-r">${esc(B.tot[cK])}</td><td class="c-r">${esc(B.tot[cD])}</td><td class="c-r c-m">${esc(B.tot[cS])}</td><td class="c-r c-m">${esc(B.tot[cT])}</td></tr>` : "") +
      (grand ? `<tr class="c-grand"><td></td><td class="c-nm">🏆 Umumiy jami (ikkala guruh)</td><td></td><td class="c-r">${esc(grand[cD])}</td><td class="c-r c-m">${esc(grand[cS])}</td><td class="c-r c-m">${esc(grand[cT])}</td></tr>` : "");
  }
  function moneyShow(on) {
    $("atMoneyCard").classList.toggle("c-hidden", !on);
    $("mnEye").textContent = on ? "🙈 Yashirish" : "👁 Ko'rsatish";
    try { localStorage.setItem("cls_c_money", on ? "1" : ""); } catch (e) {}
  }

  // ---------- BAHOLAR ----------
  const skillOf = n => { const m = /^\s*(listening|reading|writing|speaking)/i.exec(n || ""); return m ? m[1].toLowerCase() : null; };
  const scaleOf = n => /out of 40|\/\s*40|cd mock|in-class/i.test(n) && !/error log/i.test(n) ? 40 : /^\s*(writing|speaking)/i.test(n) && !/out of 100/i.test(n) ? 9 : 100;
  const lvl = (v, s) => { const r = s === 40 ? v / 40 * 100 : s === 9 ? (v >= 7 ? 90 : v >= 6 ? 65 : 30) : v; return r >= 75 ? "hi" : r >= 50 ? "mid" : "lo"; };
  const short = n => String(n).replace(/\n/g, " + ").replace(/^Writing Task 2:?\s*/i, "W · ").replace(/^Listening\s*/i, "").replace(/^Reading\s*/i, "").replace(/^Speaking\s*/i, "")
    .replace(/ out of (40|100)/i, " /$1").replace(/error log/i, "error log").replace(/ Essay$/i, "").replace(/CD mock/i, "mock");
  // o'quvchi kursga qachon kelgan: oylik varaqlardagi birinchi belgi
  function starts(lbl) {
    const st = {};
    months().forEach(m => {
      const B = block(data.sheets[m] || [], lbl); if (!B) return;
      const dc = B.head.map((x, i) => dOf(x) ? i : -1).filter(i => i >= 0);
      B.rows.forEach(r => { const i = dc.find(i => isMark(r[i])); if (i == null) return;
        const k = norm(r[1]), d = dOf(B.head[i]); if (!st[k] || d < st[k]) st[k] = d; });
    });
    return st;
  }
  const AVG_SC = { listening: 40, reading: 40, writing: 9, speaking: 9 };
  const SKN = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking" };
  function model() {
    const lbl = label(); if (!lbl) return null;
    const B = block(data.sheets.ASSESSMENT || [], lbl); if (!B) return null;
    const st = starts(lbl);
    // kursdan chiqib ketganlar Baholarda ko'rinmaydi: oxirgi oylik varaqda yo'q yoki o'chirilgan (roster_removed) o'quvchilar
    const lastM = months().map(m => block(data.sheets[m] || [], lbl)).filter(Boolean).pop(), gn = gone(T().group());
    const now = lastM ? new Set(lastM.rows.map(r => norm(r[1]))) : null;
    const rows = B.rows.filter(r => (!now || now.has(norm(r[1]))) && !gn[nKey(r[1])]);
    let lastD = null; const cols = [];
    B.head.forEach((h, i) => { if (i < 2) return; const d = dOf(h); if (d) lastD = d; const name = String(B.sub[i] || "").trim(); if (!name) return;
      const sk = skillOf(name); cols.push({ i, name, d: d || lastD, sk, scale: scaleOf(name), summer: !sk || /daily total/i.test(name) }); });
    cols.forEach(c => { c.n = rows.filter(r => String(r[c.i] || "").trim() !== "").length; c.counts = c.n >= 3 && !c.summer; });
    const studs = rows.map(r => {
      const s = st[norm(r[1])] || (() => { const c = cols.find(c => !c.summer && String(r[c.i] || "").trim() !== ""); return c ? c.d : null; })();
      const due = cols.filter(c => c.counts && (!s || !c.d || c.d >= s)), done = due.filter(c => (num(r[c.i]) || 0) > 0);
      const w = cols.filter(c => c.sk === "writing" && !c.summer && (num(r[c.i]) || 0) > 0).map(c => num(r[c.i]));
      // har bir skill bo'yicha o'rtacha: Listening/Reading — /40 lik ballar, Writing/Speaking — band /9 (error log /100 kirmaydi)
      const sAvg = {};
      ["listening", "reading", "writing", "speaking"].forEach(k => {
        const sc = AVG_SC[k], v = cols.filter(c => c.sk === k && !c.summer && c.scale === sc && (num(r[c.i]) || 0) > 0 && num(r[c.i]) <= sc).map(c => num(r[c.i]));
        sAvg[k] = v.length ? (sc === 9 ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 2) / 2 : Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10) : null;
      });
      return { r, name: r[1], start: s, due, done, pct: due.length ? Math.round(100 * done.length / due.length) : null, sAvg,
        wAvg: sAvg.writing, wLast: w.length ? w[w.length - 1] : null };
    });
    return { B, cols, studs };
  }
  function drawBh() {
    const g = T().group(), gname = T().groups[g].name;
    $("bhGroup").textContent = "· " + gname;
    document.querySelectorAll("#bhSkills button").forEach(b => b.classList.toggle("active", b.dataset.s === skill));
    $("bhSummer").checked = summer;
    if (!data) return;
    $("bhAt").textContent = "Course · ASSESSMENT · " + new Date(data.at).toTimeString().slice(0, 5);
    const M = model();
    ["bhBody", "bhAttn"].forEach(i => $(i).classList.toggle("hide", !M));
    if (!M) { $("bhMsg").textContent = label() ? `ASSESSMENT varag'ida "${label()}" bloki topilmadi.` : `${gname} guruhining Course jadvalida bloki yo'q.`; $("bhDet").classList.add("hide"); return; }
    $("bhMsg").textContent = "";
    const { cols, studs } = M;
    const shown = cols.filter(c => (summer ? c.summer : !c.summer) && (skill === "all" || c.sk === skill || (skill === "reading" && /reading/i.test(c.name)))).reverse();   // yangisi chapda
    const ps = studs.filter(s => s.pct != null), avg = ps.length ? Math.round(ps.reduce((a, s) => a + s.pct, 0) / ps.length) : null;
    const lastOf = re => cols.filter(c => c.counts && re.test(c.name)).pop();
    const colAvg = c => { const v = studs.map(s => num(s.r[c.i])).filter(v => v != null && v > 0); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; };
    const lw = lastOf(/^\s*writing/i), ll = lastOf(/^\s*listening.*(out of 40|mock)/i), lr = lastOf(/^\s*reading.*out of 40/i);
    const attn = studs.filter(s => s.pct != null && s.pct < 70).sort((a, b) => a.pct - b.pct);
    $("bhStats").innerHTML = [
      ["Topshiriqlar bajarilishi", avg != null ? avg + "%" : "—", "c-big"],
      [lw ? "Oxirgi essay · o'rtacha band" : "Writing", lw ? colAvg(lw) : "—", ""],
      [ll ? "Oxirgi Listening · /40" : "Listening", ll ? colAvg(ll) : "—", ""],
      [lr ? "Oxirgi Reading · /40" : "Reading", lr ? colAvg(lr) : "—", ""],
      ["E'tibor kerak (<70%)", attn.length, attn.length ? "c-bad" : ""]].map(s => `<div class="stat ${s[2]}"><b>${esc(s[1])}</b>${esc(s[0])}</div>`).join("");
    // o'rtacha ustuni tanlangan skill bo'yicha; "Hammasi" va Yozgi rejimda ko'rsatilmaydi (shkalalar aralash)
    const avSk = !summer && AVG_SC[skill] ? skill : null;
    const grpAv = avSk ? (v => v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null)(studs.map(s => s.sAvg[avSk]).filter(v => v != null)) : null;
    const th = c => `<th class="c-t" title="${esc(c.name)}"><span class="c-sk">${SK[c.sk] || "☀️"}</span><b>${esc(short(c.name))}</b><span class="c-dt">${c.d ? c.d.getDate() + "-" + OYQ[c.d.getMonth()] : ""}</span></th>`;
    $("bhHead").innerHTML = `<tr><th class="c-n">#</th><th class="c-nm">O'quvchi</th><th class="c-pc">Bajarildi</th>${avSk ? `<th class="c-r">${SKN[avSk]}<br><span class="c-dt">o'rtacha /${AVG_SC[avSk]}</span></th>` : ""}${shown.map(th).join("")}</tr>`;
    const cell = (s, c) => edBh ? cellE(s, c).replace("<td class=\"c-v\">", `<td class="c-v c-ed" data-r="${esc(s.name)}" data-c="${c.i}">`) : cellE(s, c);
    const cellE = (s, c) => {
      const raw = String(s.r[c.i] || "").trim(), v = num(raw);
      if (raw === "") return `<td class="c-v">${!s.start || !c.d || c.d >= s.start ? (c.counts ? '<i class="v-miss">—</i>' : "") : '<i class="v-na">·</i>'}</td>`;
      if (v == null) return `<td class="c-v"><i class="v-txt">${esc(raw)}</i></td>`;
      if (v === 0) return `<td class="c-v"><i class="v-p v-0">0</i></td>`;
      return `<td class="c-v"><i class="v-p v-${lvl(v, c.scale)}">${esc(raw)}</i></td>`;
    };
    const bar = p => p == null ? '<span class="muted">—</span>' : `<div class="c-bar ${p < 70 ? "lo" : p < 85 ? "mid" : "hi"}"><span style="width:${p}%"></span></div><b>${p}%</b>`;
    $("bhTbody").innerHTML = studs.map((s, k) => `<tr data-k="${k}" class="${pick === norm(s.name) ? "c-pick" : ""}"><td class="c-n">${k + 1}</td><td class="c-nm"><a>${esc(s.name)}</a></td><td class="c-pc">${bar(s.pct)}</td>
      ${avSk ? `<td class="c-r">${s.sAvg[avSk] != null ? `<i class="v-p v-${lvl(s.sAvg[avSk], AVG_SC[avSk])}">${s.sAvg[avSk]}</i>` : '<span class="muted">—</span>'}</td>` : ""}${shown.map(c => cell(s, c)).join("")}</tr>`).join("");
    $("bhFoot").innerHTML = `<tr><td></td><td class="c-nm">Guruh o'rtachasi</td><td class="c-pc"><b>${avg != null ? avg + "%" : ""}</b></td>${avSk ? `<td class="c-r c-day">${grpAv != null ? grpAv : ""}</td>` : ""}${shown.map(c => { const a = colAvg(c);
      return `<td class="c-v c-day">${a != null ? a : ""}<span>${c.n}/${studs.length}</span></td>`; }).join("")}</tr>`;
    curBh = { sheet: "ASSESSMENT", B: M.B };
    $("bhBody").classList.toggle("c-editing", edBh);
    $("bhTbody").querySelectorAll("tr").forEach(tr => tr.onclick = e => { if (e.target.closest(".c-ed")) return; const s = studs[+tr.dataset.k]; pick = pick === norm(s.name) ? null : norm(s.name); drawBh(); });
    // e'tibor kerak
    $("bhAttnList").innerHTML = attn.length ? attn.map(s => { const miss = s.due.filter(c => !((num(s.r[c.i]) || 0) > 0)).slice(-3).reverse();
      return `<div class="c-att"><div><b>${esc(s.name)}</b><span class="muted">${s.done.length} / ${s.due.length} topshiriq</span></div><div class="c-bar lo"><span style="width:${s.pct}%"></span></div><b class="c-attp">${s.pct}%</b>
        <div class="c-miss">${miss.map(c => `<span>${SK[c.sk] || ""} ${esc(short(c.name))}</span>`).join("")}</div></div>`; }).join("")
      : '<div class="muted">Hamma o\'quvchi topshiriqlarning 70% dan ko\'pini bajargan. 👏</div>';
    // tanlangan o'quvchi
    const sel = studs.find(s => norm(s.name) === pick);
    $("bhDet").classList.toggle("hide", !sel);
    if (sel) {
      const groups = ["listening", "reading", "writing", "speaking"].map(k => {
        const cs = cols.filter(c => !c.summer && c.sk === k); if (!cs.length) return "";
        const vs = cs.map(c => ({ c, v: num(sel.r[c.i]), raw: String(sel.r[c.i] || "").trim() }));
        const pts = vs.filter(x => x.v != null && x.v > 0), sc = cs[cs.length - 1].scale;
        const spark = pts.length > 1 ? (() => { const W = 160, Hh = 36, mx = k === "writing" ? 9 : 100, mn = k === "writing" ? 4 : 0;
          const y = x => { const p = x.c.scale === 40 ? x.v / 40 * 100 : x.v; return Hh - 3 - (Math.max(mn, Math.min(mx, p)) - mn) / (mx - mn) * (Hh - 6); };
          const P = pts.map((x, i) => `${(3 + i * (W - 6) / (pts.length - 1)).toFixed(1)},${y(x).toFixed(1)}`);
          return `<svg class="c-spark" viewBox="0 0 ${W} ${Hh}"><polyline points="${P.join(" ")}"/>${P.map(p => `<circle cx="${p.split(",")[0]}" cy="${p.split(",")[1]}" r="2.6"/>`).join("")}</svg>`; })() : "";
        return `<div class="c-sk-row"><div class="c-sk-h">${SK[k]} <b>${k[0].toUpperCase() + k.slice(1)}</b>${spark}</div><div class="c-chips">${vs.map(x =>
          `<span class="c-chip" title="${esc(x.c.name)}"><em>${esc(short(x.c.name))}</em>${x.raw === "" ? '<i class="v-miss">—</i>' : x.v === 0 ? '<i class="v-p v-0">0</i>' : x.v == null ? esc(x.raw) : `<i class="v-p v-${lvl(x.v, x.c.scale)}">${esc(x.raw)}</i>`}</span>`).join("")}</div></div>`;
      }).join("");
      $("bhDet").innerHTML = `<div class="card-header"><h3 class="card-title">${esc(sel.name)} <small>${sel.start ? "kursda " + [sel.start.getDate(), sel.start.getMonth() + 1].map(x => String(x).padStart(2, "0")).join(".") + "." + sel.start.getFullYear() + " dan" : ""}</small></h3>
        <div class="stats" style="margin:0"><div class="stat"><b>${sel.pct != null ? sel.pct + "%" : "—"}</b>bajarildi</div><div class="stat"><b>${sel.wLast != null ? sel.wLast : "—"}</b>oxirgi essay</div></div>
        <button class="btn btn-secondary btn-sm" id="bhDetX">✕ Yopish</button></div>${groups}`;
      $("bhDetX").onclick = () => { pick = null; drawBh(); };
    }
  }

  // ---------- saytdan kiritish: katak → Course (Google Sheet) ----------
  let popAt = 0;
  function popClose() { $("cPop").classList.add("hide"); }
  function popOpen(td, html) {
    const P = $("cPop"); P.innerHTML = html; P.classList.remove("hide"); popAt = Date.now();
    const r = td.getBoundingClientRect(), w = P.offsetWidth, h = P.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.bottom + 6;
    if (y + h > innerHeight - 8) y = r.top - h - 6;
    P.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px"; P.style.top = Math.max(8, y) + "px";
  }
  function save(cur, td, value, redraw) {
    const col = +td.dataset.c, name = td.dataset.r;
    popClose(); td.classList.add("c-wait");
    T().api({ admin: "course_set", sheet: cur.sheet, label: label(), name: name, col: col, head: cur.B.head[col], sub: cur.B.sub[col], value: value }).then(r => {
      if (!r.ok) throw new Error(r.error);
      data.sheets[r.sheet] = r.values; data.at = r.at; redraw();
    }).catch(e => { td.classList.remove("c-wait"); alert("Jadvalga yozilmadi: " + e.message); });
  }
  function onAt(e) {
    const td = e.target.closest("td.c-ed"); if (!td || !edAt) return;
    const d = curAt.B.head[+td.dataset.c];
    popOpen(td, `<div class="c-pop-h">${esc(td.dataset.r)} · ${esc(d.slice(0, 5))}</div><div class="c-pop-b">
      <button class="btn btn-sm c-py" data-v="+">✓ Keldi</button><button class="btn btn-sm c-ps" data-v="s">Sababli</button><button class="btn btn-sm c-pn" data-v="-">✕ Kelmadi</button><button class="btn btn-sm c-pk" data-v="k">Kechikdi</button><button class="btn btn-secondary btn-sm" data-v="">Bo'sh</button></div>`);
    $("cPop").querySelectorAll("button").forEach(b => b.onclick = () => save(curAt, td, b.dataset.v, drawAt));
  }
  function onBh(e) {
    const td = e.target.closest("td.c-ed"); if (!td || !edBh) return;
    e.stopPropagation();
    const c = +td.dataset.c, row = curBh.B.rows.find(r => r[1] === td.dataset.r), name = String(curBh.B.sub[c] || "");
    popOpen(td, `<div class="c-pop-h">${esc(td.dataset.r)}</div><div class="c-pop-s">${esc(name)}</div><div class="c-pop-b">
      <input class="field" id="cPopIn" inputmode="decimal" value="${esc(row ? row[c] : "")}" placeholder="${scaleOf(name) === 40 ? "0–40" : scaleOf(name) === 9 ? "band 0–9" : "0–100"}">
      <button class="btn btn-primary btn-sm" id="cPopOk">Saqlash</button></div>`);
    const go = () => { const v = $("cPopIn").value.trim().replace(",", ".");
      if (v !== "" && (isNaN(+v) || +v < 0 || +v > scaleOf(name))) { $("cPopIn").classList.add("c-bad-in"); return; }
      save(curBh, td, v, drawBh); };
    $("cPopOk").onclick = go; $("cPopIn").onkeydown = k => { if (k.key === "Enter") go(); if (k.key === "Escape") popClose(); };
    setTimeout(() => $("cPopIn").focus({ preventScroll: true }), 30);
  }
  function edBtn(id, on) { $(id).textContent = on ? "✓ Tayyor" : "✎ Kiritish"; $(id).classList.toggle("btn-orange", on); $(id).classList.toggle("btn-secondary", !on); }

  // ---------- yangi oy varag'i (Yo'qlama) ----------
  const EN = Object.keys(OY);   // january … december
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const dd = d => [d.getDate(), d.getMonth() + 1].map(x => String(x).padStart(2, "0")).join(".") + "." + d.getFullYear();
  function monthPlan() {   // oxirgi oy varag'idan: keyingi oy va o'sha hafta kunlaridagi sanalar
    const ms = months(), last = ms[ms.length - 1], lbl = label();
    const B = last && (block(data.sheets[last] || [], lbl || "") || (() => { const v = data.sheets[last] || []; const h = v.findIndex(r => r && /ism/i.test(r[1] || "")); return h >= 0 ? { head: v[h] } : null; })());
    const ds = B ? B.head.map(dOf).filter(Boolean) : [];
    const wd = new Set(ds.map(d => d.getDay()));
    let mi = (EN.indexOf(norm(last)) + 1) % 12, y = ds.length ? ds[0].getFullYear() + (mi === 0 ? 1 : 0) : new Date().getFullYear();
    const out = [];
    for (let d = new Date(y, mi, 1); d.getMonth() === mi; d.setDate(d.getDate() + 1)) if (!wd.size || wd.has(d.getDay())) out.push(dd(d));
    return { last, mi, y, dates: out };
  }
  function monthOpen() {
    const box = $("atTool");
    if (!box.classList.contains("hide") && box.dataset.k === "m") { box.classList.add("hide"); return; }
    load(false).then(() => {
      const P = monthPlan();
      box.dataset.k = "m"; box.classList.remove("hide");
      box.innerHTML = `<div class="card-header"><h3 class="card-title">Yangi oy varag'i <small>${esc(OY[norm(P.last)] || "")} varag'idan nusxa: o'quvchilar, formulalar, to'lov</small></h3><button class="btn btn-secondary btn-sm" id="mnX">✕</button></div>
        <div class="row" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
          <label><span class="field-label">Oy</span><select class="field" id="mnM">${EN.map((m, i) => `<option value="${i}" ${i === P.mi ? "selected" : ""}>${OY[m]}</option>`).join("")}</select></label>
          <label><span class="field-label">Yil</span><input class="field" id="mnY" value="${P.y}" style="width:90px" inputmode="numeric"></label>
          <button class="btn btn-secondary" id="mnRe">Sanalarni qayta hisoblash</button></div>
        <label style="display:block;margin-top:10px"><span class="field-label">Dars kunlari (vergul bilan; bayram yoki qo'shimcha darsni shu yerda o'zgartiring)</span>
          <textarea class="field" id="mnD" rows="3" style="width:100%">${P.dates.join(", ")}</textarea></label>
        <div class="muted" id="mnInfo" style="margin:6px 0 10px"></div>
        <button class="btn btn-orange" id="mnGo">Varaqni yaratish</button>
        <div class="msg" id="mnMsg"></div>`;
      const wdOf = () => { const s = new Set(); P.dates.forEach(x => s.add(dOf(x).getDay())); return s; };
      const days = wdOf();
      const info = () => { const n = $("mnD").value.split(/[,\s]+/).filter(Boolean).length; $("mnInfo").textContent = `${n} ta dars. To'lov formulasi "oylik / ${n}" bo'lib yangilanadi, yo'qlama bo'sh bo'ladi.`; };
      $("mnRe").onclick = () => { const mi = +$("mnM").value, y = +$("mnY").value || new Date().getFullYear(), out = [];
        for (let d = new Date(y, mi, 1); d.getMonth() === mi; d.setDate(d.getDate() + 1)) if (!days.size || days.has(d.getDay())) out.push(dd(d));
        $("mnD").value = out.join(", "); info(); };
      $("mnM").onchange = $("mnRe").onclick; $("mnY").onchange = $("mnRe").onclick; $("mnD").oninput = info; info();
      $("mnX").onclick = () => box.classList.add("hide");
      $("mnGo").onclick = () => {
        const mi = +$("mnM").value, dates = $("mnD").value.split(/[,\s]+/).filter(Boolean);
        if (!confirm(`${OY[EN[mi]]} varag'i yaratilsinmi? (${dates.length} ta dars)`)) return;
        $("mnGo").disabled = true; $("mnMsg").textContent = "Yaratilmoqda… (10-20 soniya)";
        T().api({ admin: "course_month", month: cap(EN[mi]), dates }).then(r => {
          $("mnGo").disabled = false;
          if (!r.ok) { $("mnMsg").textContent = "⚠️ " + r.error; return; }
          box.classList.add("hide");
          return load(true).then(() => { month = r.sheet; drawAt(); $("atMsg").textContent = `✅ ${OY[norm(r.sheet)]} varag'i yaratildi: ${r.n} ta dars, ${r.students} ta o'quvchi (${OY[norm(r.from)]} dan).`; });
        }).catch(e => { $("mnGo").disabled = false; $("mnMsg").textContent = "⚠️ " + e.message; });
      };
    }).catch(() => {});
  }

  // ---------- Yo'qlama: "Bugungi davomat" oynasi (16.11) ----------
  // Har o'quvchiga 4 holat: Keldi "+", Sababli "s", Kelmadi "-", Kechikdi "k" (Course oy varag'iga shu belgilar yoziladi).
  // Kartochka faqat "-" ga beriladi, shuning uchun "Sababli" = o'sha kun uchun kartochka yo'q. Bosilgan belgi darhol
  // (0,7 s yig'ib) LC Panel course_att orqali jadvalga yoziladi. Ketgan o'quvchilar ro'yxatda yo'q; yangi o'quvchi
  // (shu kungacha belgisi yo'q) "Hammasi keldi" ga qo'shilmaydi — birinchi kuni belgilanmaydi.
  function attOpen() {
    load(false).then(() => {
      const ms0 = months();
      if (!ms0.includes(month)) month = ms0.find(n => norm(n) === Object.keys(OY)[new Date().getMonth()]) || ms0[ms0.length - 1];
      const lbl = label(), B = lbl && block(data.sheets[month] || [], lbl);
      if (!B) { alert("Bu oy varag'ida guruh bloki topilmadi."); return; }
      const H = B.head, dc = H.map((x, i) => dOf(x) ? i : -1).filter(i => i >= 0);
      if (!dc.length) { alert("Bu varaqda dars sanalari yo'q."); return; }
      const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const past = dc.filter(i => dOf(H[i]) <= t0), today = dc.find(i => +dOf(H[i]) === +t0);
      let col = today != null ? today : past.length ? past[past.length - 1] : dc[0];
      const GN = gone(T().group()), gname = T().groups[T().group()].name;
      const ms = months(), pv = ms[ms.indexOf(month) - 1], PB = pv && block(data.sheets[pv] || [], lbl);
      const WD = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
      const OYG = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
      let q = "", onlyEmpty = false, sel = 0, pend = {}, busy = false, timer = null, err = "", allBusy = false, saved = {}, okT = null;
      const cur = () => block(data.sheets[month] || [], lbl) || B;
      const rowsOf = () => { const d = dOf(H[col]); return cur().rows.filter(r => { const g = GN[nKey(r[1])]; return !g || g > d; }); };
      const fresh = r => {
        if (dc.some(i => i < col && isMark(r[i]))) return false;
        const pr = PB && PB.rows.find(x => nKey(x[1]) === nKey(r[1]));
        return !(pr && pr.some((v, i) => i > 1 && isMark(v)));
      };
      const val = r => r[1] in pend ? pend[r[1]] : String(r[col] || "").trim().toLowerCase();
      const ini = s => String(s).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
      const ov = document.createElement("div"); ov.className = "at-ov"; document.body.appendChild(ov);
      document.body.style.overflow = "hidden";
      const close = () => {
        if (Object.keys(pend).length && !confirm("Hali yozilmagan belgilar bor. Baribir yopilsinmi?")) return;
        document.removeEventListener("keydown", key); ov.remove(); document.body.style.overflow = ""; drawAt();
      };
      const flush = () => {
        clearTimeout(timer); timer = null;
        const names = Object.keys(pend); if (!names.length || busy) return;
        busy = true; const batch = names.map(n => [n, pend[n]]), c = col; draw();
        T().api({ admin: "course_att", sheet: month, label: lbl, col: c, head: H[c], sub: B.sub[c], marks: batch }).then(r => {
          if (!r.ok) throw new Error(r.error);
          data.sheets[r.sheet] = r.values; data.at = r.at; err = "";
          const t = Date.now(); batch.forEach(([n, v]) => { if (pend[n] === v) { delete pend[n]; saved[n] = t; } });
          clearTimeout(okT); okT = setTimeout(() => { saved = {}; if (ov.isConnected) draw(); }, 1800);   // "✓ saqlandi" 1,8 s ko'rinadi
        }).catch(e => { err = "⚠️ Jadvalga yozilmadi: " + e.message + " — qayta urinish uchun istalgan belgini bosing."; })
          .then(() => { busy = false; if (!Object.keys(pend).length || err) allBusy = false; draw(); if (Object.keys(pend).length && !err) flush(); });
      };
      // 23.11: bosilgan belgi darhol ekranda ko'rinadi (optimistik), 0,4 s ichidagi bosishlar bitta so'rovga yig'iladi
      const set = (name, v) => { pend[name] = v; err = ""; delete saved[name]; clearTimeout(timer); timer = setTimeout(flush, 400); draw(); };
      const SP = '<i class="at-sp" aria-hidden="true"></i>';
      const draw = () => {
        const all = rowsOf(), d = dOf(H[col]);
        const news = all.filter(r => !isMark(val(r)) && fresh(r));
        const cnt = { "+": 0, s: 0, "-": 0, k: 0, "": 0 };
        all.forEach(r => { const v = val(r); cnt[isMark(v) ? v : ""]++; });
        const qq = norm(q), list = all.filter(r => (!qq || norm(r[1]).includes(qq)) && (!onlyEmpty || !isMark(val(r))));
        if (sel >= list.length) sel = Math.max(0, list.length - 1);
        const empties = all.filter(r => !isMark(val(r)) && !fresh(r)).length;
        // 23.11: qayta chizishda ro'yxat tepaga sakramasin — scroll joyini saqlab, keyin qaytaramiz
        const l0 = $("atL"), m0 = ov.querySelector(".at-m"), sT = l0 ? l0.scrollTop : 0, mT = m0 ? m0.scrollTop : 0;
        const pn = Object.keys(pend).length;
        ov.innerHTML = `<div class="at-m" role="dialog" aria-label="Bugungi davomat">
          <div class="at-h"><div><h3>${col === today ? "Bugungi davomat" : "Davomat"}</h3>
            <div class="at-sub">${esc(gname)} · ${WD[d.getDay()]}, ${d.getDate()} ${OYG[d.getMonth()]}
              <select id="atDay">${dc.map(i => `<option value="${i}" ${i === col ? "selected" : ""}>${esc(H[i].slice(0, 5))}${i === today ? " · bugun" : ""}</option>`).join("")}</select></div></div>
            <button class="at-x" id="atX" aria-label="Yopish">✕</button></div>
          ${news.length ? `<div class="at-note">Bu kunga davomat qo'yilmaydi (yangi o'quvchi, birinchi kuni): ${news.map(r => esc(r[1])).join(", ")}. Kerak bo'lsa qatordan o'zingiz belgilang.</div>` : ""}
          <div class="at-cnt"><span><i class="d-y"></i>Keldi <b>${cnt["+"]}</b></span><span><i class="d-s"></i>Sababli <b>${cnt.s}</b></span><span><i class="d-n"></i>Kelmadi <b>${cnt["-"]}</b></span><span><i class="d-k"></i>Kechikdi <b>${cnt.k}</b></span><span><i class="d-0"></i>Belgilanmagan <b>${cnt[""]}</b></span></div>
          <div class="at-tools"><label class="at-q"><span>🔍</span><input id="atQ" placeholder="O'quvchini qidirish…" value="${esc(q)}"></label>
            <button class="at-f${onlyEmpty ? " on" : ""}" id="atF">☰ Faqat belgilanmaganlar</button>
            <button class="at-all${allBusy ? " busy" : ""}" id="atAllGo" ${empties && !allBusy ? "" : "disabled"}>${allBusy ? SP + "Yozilmoqda…" : "✓ Hammasi keldi"}</button></div>
          <div class="at-hint">Qatorni tanlab 1 · 2 · 3 · 4 tugmalarini bosing (↑ ↓ — qator almashtirish)</div>
          <div class="at-l" id="atL">${list.map((r, i) => { const v = val(r), st = ST.find(s => s[0] === v), nw = !isMark(v) && fresh(r), p = r[1] in pend;
            return `<div class="at-r${i === sel ? " sel" : ""}" data-i="${i}"><span class="at-av${st ? " a-" + st[2] : ""}">${esc(ini(r[1]))}</span>
              <span class="at-nm">${esc(r[1])}${nw ? '<small class="c-new">🆕 yangi — birinchi kuni</small>' : ""}${p ? `<small class="at-pd">${SP}${busy ? "yozilmoqda…" : "navbatda…"}</small>` : saved[r[1]] ? '<small class="at-ok">✓ saqlandi</small>' : ""}</span>
              <span class="at-seg">${ST.map((s, k) => `<button data-n="${esc(r[1])}" data-v="${s[0]}" class="b-${s[2]}${v === s[0] ? " on" : ""}${v === s[0] && p ? " wr" : ""}" title="${k + 1}">${v === s[0] ? (p ? SP : "✓ ") : ""}${s[1]}</button>`).join("")}</span></div>`; }).join("") || '<div class="muted" style="padding:16px">Hech kim topilmadi.</div>'}</div>
          <div class="at-ft"><span>${all.length - cnt[""]}/${all.length} belgilandi${err ? ` <b class="at-err">${esc(err)}</b>` : busy || pn ? ` · <span class="at-pd">${SP}yozilmoqda… (${pn})</span>` : " · ✓ jadvalda saqlangan"}</span><button class="at-close" id="atC">Yopish</button></div></div>`;
        $("atX").onclick = close; $("atC").onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
        $("atDay").onchange = () => { if (Object.keys(pend).length) flush(); col = +$("atDay").value; sel = 0; draw(); };
        const qi = $("atQ"); qi.oninput = () => { q = qi.value; sel = 0; draw(); const n = $("atQ"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
        $("atF").onclick = () => { onlyEmpty = !onlyEmpty; sel = 0; draw(); };
        $("atAllGo").onclick = () => { all.forEach(r => { if (!isMark(val(r)) && !fresh(r)) { pend[r[1]] = "+"; delete saved[r[1]]; } }); err = ""; allBusy = true; flush(); draw(); };
        ov.querySelectorAll(".at-seg button").forEach(b => b.onclick = () => { sel = +b.closest(".at-r").dataset.i; set(b.dataset.n, b.dataset.v); });
        ov.querySelectorAll(".at-r").forEach(x => x.onmousedown = e => { if (!e.target.closest("button")) { sel = +x.dataset.i; ov.querySelectorAll(".at-r").forEach(y => y.classList.toggle("sel", y === x)); } });
        ov._list = list;
        { const l1 = $("atL"), m1 = ov.querySelector(".at-m"); if (l1) l1.scrollTop = sT; if (m1) m1.scrollTop = mT; }
      };
      const key = e => {
        if (e.target && e.target.id === "atQ" && !/^(ArrowUp|ArrowDown|Escape)$/.test(e.key)) return;
        if (e.target && e.target.tagName === "SELECT") return;
        const list = ov._list || [];
        if (e.key === "Escape") { close(); return; }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, Math.min(list.length - 1, sel + (e.key === "ArrowDown" ? 1 : -1))); draw();
          const s = ov.querySelector(".at-r.sel"); if (s) s.scrollIntoView({ block: "nearest" }); return; }
        const k = "1234".indexOf(e.key);
        if (k >= 0 && list[sel]) { e.preventDefault(); set(list[sel][1], ST[k][0]); if (sel < list.length - 1 && !onlyEmpty) sel++; draw();
          const s = ov.querySelector(".at-r.sel"); if (s) s.scrollIntoView({ block: "nearest" }); }
      };
      document.addEventListener("keydown", key);
      draw();
    }).catch(() => {});
  }

  // ---------- Baholar: yangi ustun va natijalarni Course'ga yozish ----------
  const KIND = { hw: "uy vazifasi", cls: "sinf darsi", log: "error log (to'liqlik %)", sp: "Speaking bahosi" };
  const todayDD = () => dd(new Date());
  function bhTool(k, html) {
    const box = $("bhTool");
    if (!box.classList.contains("hide") && box.dataset.k === k && !html) { box.classList.add("hide"); return null; }
    box.dataset.k = k; box.classList.remove("hide"); box.innerHTML = html || `<span class="muted">Yuklanmoqda…</span>`;
    return box;
  }
  function colOpen() {
    const box = bhTool("c"); if (!box) return;
    bhTool("c", `<div class="card-header"><h3 class="card-title">Yangi ustun <small>ASSESSMENT · har bir guruh blokiga</small></h3><button class="btn btn-secondary btn-sm" id="ncX">✕</button></div>
      <div class="row" style="align-items:flex-end;gap:10px;flex-wrap:wrap">
        <label style="flex:1;min-width:240px"><span class="field-label">Topshiriq nomi</span><input class="field" id="ncT" placeholder="Reading C16 T1 in-class out of 40" style="width:100%"></label>
        <label><span class="field-label">Sana</span><input class="field" id="ncD" value="${todayDD()}" style="width:130px"></label>
        <button class="btn btn-orange" id="ncGo">Qo'shish</button></div>
      <div class="muted" style="margin-top:8px">Nom ko'nikmadan boshlansin (Listening / Reading / Writing / Speaking). "out of 40" yozilsa 40 ballik, Writing va Speaking band (0-9), qolgani 100 ballik deb ko'rsatiladi.</div>
      <div class="msg" id="ncMsg"></div>`);
    $("ncX").onclick = () => $("bhTool").classList.add("hide");
    $("ncGo").onclick = () => {
      const title = $("ncT").value.trim(), date = $("ncD").value.trim();
      if (!title) { $("ncMsg").textContent = "⚠️ Nomini yozing"; return; }
      $("ncGo").disabled = true; $("ncMsg").textContent = "Qo'shilmoqda…";
      T().api({ admin: "course_col", title, date }).then(r => {
        $("ncGo").disabled = false;
        if (!r.ok) { $("ncMsg").textContent = "⚠️ " + r.error; return; }
        data.sheets.ASSESSMENT = r.values; data.at = r.at; $("bhTool").classList.add("hide"); drawBh();
        $("bhMsg").textContent = `✅ ${r.col} ustuni qo'shildi: ${title}. "✎ Kiritish" bilan ball qo'yasiz.`;
      }).catch(e => { $("ncGo").disabled = false; $("ncMsg").textContent = "⚠️ " + e.message; });
    };
  }
  function impOpen() {
    const box = bhTool("i"); if (!box) return;
    T().api({ admin: "course_sources" }).then(r => {
      if (!r.ok) { box.innerHTML = "⚠️ " + esc(r.error); return; }
      const S = r.sources;
      const lab = x => `${SK[(/^(listening|reading|speaking)/.exec(x.title.toLowerCase()) || [])[1]] || "📄"} ${x.title.replace(/ out of (40|100)$/, "").replace(/ homework band$/, "")} · ${KIND[x.kind]}${x.date ? " · " + x.date : ""} · ${x.n} ta`;
      bhTool("i", `<div class="card-header"><h3 class="card-title">Natijalarni Course'ga yozish <small>Home task va sinf testlari → ASSESSMENT</small></h3><button class="btn btn-secondary btn-sm" id="imX">✕</button></div>
        ${S.length ? `<label style="display:block"><span class="field-label">Manba</span><select class="field" id="imS" style="width:100%">${S.map((x, i) => `<option value="${i}">${esc(lab(x))}</option>`).join("")}</select></label>
        <div class="row" style="align-items:flex-end;gap:10px;flex-wrap:wrap;margin-top:10px">
          <label style="flex:1;min-width:240px"><span class="field-label">Ustun nomi (shu nomli ustun bo'lsa, o'shanga yoziladi)</span><input class="field" id="imT" style="width:100%"></label>
          <label><span class="field-label">Sana</span><input class="field" id="imD" style="width:130px"></label></div>
        <label class="muted" style="display:block;margin:8px 0"><input type="checkbox" id="imZ"> Topshirmaganlarga 0 yozilsin (bo'sh qolsa ham "bajarilmagan" hisoblanadi)</label>
        <button class="btn btn-secondary" id="imPrev">Ko'rish</button>
        <div id="imOut" style="margin-top:12px"></div>` : `<div class="muted">Hali natija yo'q.</div>`}
        <div class="msg" id="imMsg"></div>`);
      $("imX").onclick = () => $("bhTool").classList.add("hide");
      if (!S.length) return;
      const fill = () => { const x = S[+$("imS").value]; $("imT").value = x.title; $("imD").value = x.date || todayDD(); $("imOut").innerHTML = ""; };
      $("imS").onchange = fill; fill();
      const body = () => ({ src: S[+$("imS").value].src, title: $("imT").value.trim(), date: $("imD").value.trim(), zero: $("imZ").checked });
      $("imPrev").onclick = () => {
        $("imMsg").textContent = "Tekshirilmoqda…"; $("imOut").innerHTML = "";
        T().api(Object.assign({ admin: "course_scores", dry: true }, body())).then(p => {
          if (!p.ok) { $("imMsg").textContent = "⚠️ " + p.error; return; }
          $("imMsg").textContent = "";
          $("imOut").innerHTML = `<div style="margin-bottom:8px">${p.col ? `Mavjud <b>${esc(p.col)}</b> ustuniga yoziladi.` : "<b>Yangi ustun</b> ochiladi."} O'zgaradi: <b>${p.changes}</b> ta katak.</div>
            ${p.miss.length ? `<div class="msg" style="margin:0 0 8px">⚠️ Course'da topilmadi (ismni tekshiring): ${p.miss.map(esc).join(", ")}</div>` : ""}
            <div class="tbl-wrap"><table><thead><tr><th>Guruh</th><th>O'quvchi</th><th>Hozir</th><th>Yangi</th></tr></thead><tbody>
            ${p.rows.map(x => `<tr><td>${esc(x.group)}</td><td>${esc(x.name)}</td><td>${esc(x.old) || "—"}</td><td><b>${esc(x.value)}</b>${x.zero ? ' <span class="muted">(topshirmagan)</span>' : ""}</td></tr>`).join("")}</tbody></table></div>
            <button class="btn btn-orange" id="imGo" style="margin-top:10px" ${p.changes ? "" : "disabled"}>Course'ga yozish (${p.changes})</button>`;
          const go = $("imGo"); if (!go) return;
          go.onclick = () => {
            go.disabled = true; $("imMsg").textContent = "Yozilmoqda…";
            T().api(Object.assign({ admin: "course_scores" }, body())).then(w => {
              if (!w.ok) { go.disabled = false; $("imMsg").textContent = "⚠️ " + w.error; return; }
              data.sheets.ASSESSMENT = w.values; data.at = w.at; $("bhTool").classList.add("hide"); drawBh();
              $("bhMsg").textContent = `✅ ${w.written} ta ball ${w.col} ustuniga yozildi.` + (w.miss.length ? " Topilmadi: " + w.miss.join(", ") : "");
            }).catch(e => { go.disabled = false; $("imMsg").textContent = "⚠️ " + e.message; });
          };
        }).catch(e => { $("imMsg").textContent = "⚠️ " + e.message; });
      };
    }).catch(e => { box.innerHTML = "⚠️ " + esc(e.message); });
  }

  // ---------- ulash ----------
  function show(t) {
    if (t !== "students" && t !== "grades") return;
    if (!T().verified()) return;
    load(false).then(() => t === "students" ? drawAt() : drawBh()).catch(() => { if (t === "students") { $("sxCard").classList.remove("hide"); $("stListCard").classList.remove("hide"); } });
  }
  window.addEventListener("cls-tab", e => show(e.detail));
  window.addEventListener("cls-group", () => { pick = null; sxOpen = null; if (data) { drawAt(); drawBh(); } else { drawAt(); drawBh(); } });
  document.addEventListener("DOMContentLoaded", init);
  if (document.readyState !== "loading") init();
  let inited = false;
  function init() {
    if (inited || !$("atReload")) return; inited = true;
    $("atReload").onclick = () => load(true).then(drawAt).catch(() => {});
    $("bhReload").onclick = () => load(true).then(drawBh).catch(() => {});
    $("mnEye").onclick = () => moneyShow($("atMoneyCard").classList.contains("c-hidden"));
    let mon = false; try { mon = localStorage.getItem("cls_c_money") === "1"; } catch (e) {}
    moneyShow(mon);
    document.querySelectorAll("#bhSkills button").forEach(b => b.onclick = () => { skill = b.dataset.s; try { localStorage.setItem("cls_c_skill", skill); } catch (e) {} drawBh(); });
    $("bhSummer").onchange = () => { summer = $("bhSummer").checked; drawBh(); };
    $("atEdit").onclick = () => { edAt = !edAt; edBtn("atEdit", edAt); popClose(); drawAt(); };
    $("bhEdit").onclick = () => { edBh = !edBh; edBtn("bhEdit", edBh); popClose(); drawBh(); };
    $("atTbody").addEventListener("click", onAt);
    // 11.12: ism / kartochka ustiga bosilsa tagida o'quvchi oynasi (kartochkalar, kabinet, amallar) ochiladi
    $("atTbody").addEventListener("click", e => {
      if (e.target.closest(".sx-exp")) return;
      const c = e.target.closest("[data-sx]"); if (!c) return;
      const k = nKey(c.dataset.sx); sxOpen = sxOpen === k ? null : k;
      keepX = true; try { drawAt(); } finally { keepX = false; }
    });
    $("atNewM").onclick = monthOpen;
    $("atAll").onclick = attOpen;
    $("bhCol").onclick = colOpen;
    $("bhImp").onclick = impOpen;
    $("bhTbody").addEventListener("click", onBh, true);
    document.addEventListener("click", e => { if (!e.target.closest("#cPop") && !e.target.closest("td.c-ed")) popClose(); });
    window.addEventListener("scroll", () => { if (Date.now() - popAt > 600) popClose(); }, true);
  }
  // Bosh sahifa (home.js) uchun: shu yuklangan Course ma'lumoti va Baholar modeli (qayta so'rov yo'q)
  // 10.12: bosh sahifa qurilmadagi oxirgi nusxani (yangisi kelguncha) ko'rsatishi uchun: hisob vaqtincha shu ma'lumot bilan bajariladi.
  // Yo'qlama/Baholar (tahrirlanadigan jadvallar) doim faqat serverdan kelgan yangi ma'lumot bilan ishlaydi.
  function withData(d, f) { const o = data; data = d; try { return f(); } finally { data = o; } }
  // 10.12: darsdagi test natijalari yuborilganda ASSESSMENT avtomatik yoziladi; shu yangi qiymatlar darhol Baholar'ga
  function putAssessment(values, at) { if (!data || !values) return; data.sheets.ASSESSMENT = values; if (at) data.at = at; try { drawBh(); } catch (e) {} }
  window.CLS_COURSE = { redrawAt() { if (data && $("sxCard")) { keepX = true; try { drawAt(); } finally { keepX = false; } } }, nKey, load, withData, putAssessment, model: () => data ? model() : null, months: () => data ? months() : [], block, label, isMark, dOf, num, norm, scaleOf,
    open(name) { pick = norm(name); const b = document.querySelector('.tab-btn[data-tab="grades"]'); if (b) b.click(); } };
})();
