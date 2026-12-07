// 7.12: "Scroll joyida qolsin". Jonli yangilanadigan bo'limlar (Speaking natijalari, jadval, ro'yxatlar)
// qayta chizilganda sahifa yoki ichki ro'yxat boshiga sakrab ketmasin.
// Qoida: foydalanuvchi o'zi aylantirmagan (oxirgi 0.8 s da sichqoncha/teginish/klaviatura yo'q) holda
// DOM yangilanishi bilan birga scroll keskin tepaga tushsa, oldingi joy qaytariladi.
(function () {
  let lastInput = 0, lastMut = 0;
  const now = () => Date.now();
  const pos = new Map();   // kalit -> oxirgi scrollTop
  ["wheel", "touchmove"].forEach(e => addEventListener(e, () => { lastInput = window.__sgInput = now(); }, { capture: true, passive: true }));
  // bosish (tab almashtirish, tugma) = yangi holat: eski joylar unutiladi
  ["touchstart", "keydown", "pointerdown"].forEach(e => addEventListener(e, () => { lastInput = window.__sgInput = now(); pos.clear(); }, { capture: true, passive: true }));
  const keyOf = el => {
    if (el === document || el === document.documentElement || el === document.body || el === window) return "#win";
    if (el.id) return "#" + el.id;
    const c = el.className && typeof el.className === "string" ? el.className.trim().split(/\s+/).sort().join(".") : "";
    if (!c) return null;
    const same = document.getElementsByClassName(el.className.trim().split(/\s+/)[0]);
    return "." + c + "@" + Array.prototype.indexOf.call(same, el);
  };
  const topOf = k => k === "#win" ? (window.scrollY || document.documentElement.scrollTop) : null;
  const elOf = k => {
    if (k === "#win") return null;
    if (k[0] === "#") return document.getElementById(k.slice(1));
    const m = k.match(/^\.(.*)@(\d+)$/); if (!m) return null;
    const first = m[1].split(".")[0], list = Array.prototype.filter.call(document.getElementsByClassName(first), e => e.className.trim().split(/\s+/).sort().join(".") === m[1]);
    return list[+m[2]] || null;
  };
  const guarded = () => now() - lastInput > 800 && now() - lastMut < 1500;
  addEventListener("scroll", ev => {
    const t = ev.target, k = keyOf(t); if (!k) return;
    const cur = k === "#win" ? topOf(k) : t.scrollTop, old = pos.get(k) || 0;
    if (guarded() && old > 150 && cur < old - 120) {
      if (k === "#win") window.scrollTo(0, old); else t.scrollTop = old;
      return;
    }
    pos.set(k, cur);
  }, { capture: true, passive: true });
  // ichki ro'yxat butunlay yangi element bilan almashsa (innerHTML), uning joyini tiklaymiz
  const fix = () => {
    pos.forEach((old, k) => {
      if (old < 30) return;
      if (k === "#win") { const c = topOf(k); if (c < old - 120 && now() - lastInput > 800) window.scrollTo(0, old); return; }
      const el = elOf(k); if (el && el.scrollTop < old - 120 && el.scrollHeight > el.clientHeight && now() - lastInput > 800) el.scrollTop = old;
    });
  };
  new MutationObserver(() => { lastMut = now(); fix(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
