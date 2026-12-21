// Quiz sound effects, copied from the DIEP LMS vocab game (public/oyin/sfx.js) and adapted for the lesson quiz.
// Everything is made with Web Audio (no audio files). Browsers allow sound only after the first click/key: call SFX.unlock() then.
// The question music is an ORIGINAL suspense loop (heartbeat pulse, low drone, tense minor motif that climbs every bar).
(function () {
  let ctx = null, master = null, musicOn = false, musicTimer = null, beat = 0, nextAt = 0, fast = false;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const S = window.SFX = {
    on: store('lq_snd') !== '0',
    music: store('lq_mus') !== '0',
    vol: 0.6,
  };
  function ac() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      ctx = new A(); master = ctx.createGain(); master.gain.value = S.vol; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  S.unlock = () => { ac(); };
  S.setOn = v => { S.on = !!v; store('lq_snd', v ? '1' : '0'); if (!v) S.stopMusic(); };
  S.setMusic = v => { S.music = !!v; store('lq_mus', v ? '1' : '0'); if (!v) S.stopMusic(); };

  // bitta nota: tur, chastota (yoki [boshi, oxiri]), boshlanish, davomiylik, balandlik
  function tone(type, f, t, d, g = 0.25) {
    const c = ac(); if (!c || !S.on) return;
    const o = c.createOscillator(), v = c.createGain(), at = c.currentTime + t;
    o.type = type;
    if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], at); o.frequency.exponentialRampToValueAtTime(f[1], at + d); } else o.frequency.setValueAtTime(f, at);
    v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, at + d);
    o.connect(v); v.connect(master); o.start(at); o.stop(at + d + 0.05);
  }
  function noise(t, d, g = 0.2, hp = 1200) {
    const c = ac(); if (!c || !S.on) return;
    const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), at = c.currentTime + t;
    f.type = 'highpass'; f.frequency.value = hp; v.gain.value = g;
    s.buffer = b; s.connect(f); f.connect(v); v.connect(master); s.start(at);
  }
  const N = { C4: 261.6, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, C6: 1046.5 };

  S.tap = () => tone('triangle', 900, 0, 0.06, 0.12);
  S.join = () => { tone('sine', [420, 840], 0, 0.12, 0.22); tone('sine', 1260, 0.07, 0.1, 0.1); };
  S.start = () => [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone('triangle', f, i * 0.09, 0.22, 0.22));
  S.tick = last => { tone('square', last ? 1320 : 990, 0, 0.05, 0.09); noise(0, 0.03, 0.05, 4000); };
  S.timeUp = () => { tone('sine', [330, 110], 0, 0.7, 0.35); tone('triangle', 165, 0, 0.9, 0.2); };
  S.reveal = () => { tone('sine', N.G5, 0, 0.5, 0.22); tone('sine', N.C6, 0.12, 0.7, 0.2); };
  S.ok = () => { tone('triangle', N.E5, 0, 0.16, 0.25); tone('triangle', N.A5, 0.11, 0.35, 0.25); };
  S.part = () => { tone('triangle', N.E5, 0, 0.16, 0.22); tone('triangle', N.G5, 0.11, 0.3, 0.18); };
  S.bad = () => { tone('sawtooth', [220, 130], 0, 0.35, 0.16); tone('square', [180, 110], 0.02, 0.33, 0.06); };
  S.drum = () => { for (let i = 0; i < 14; i++) noise(i * 0.045, 0.05, 0.06 + i * 0.008, 600); tone('triangle', N.C5, 0.66, 0.4, 0.2); tone('triangle', N.G5, 0.66, 0.5, 0.18); };
  S.fanfare = () => {
    [[N.C5, 0], [N.E5, .14], [N.G5, .28], [N.C6, .42]].forEach(([f, t]) => tone('triangle', f, t, 0.3, 0.24));
    [N.C5, N.E5, N.G5, N.C6].forEach(f => tone('triangle', f, 0.62, 1.4, 0.15));
    for (let i = 0; i < 6; i++) noise(0.62 + i * 0.12, 0.15, 0.05, 3000);
  };

  // question music: original suspense loop. 16 steps per bar; heartbeat on 0/3, drone every bar,
  // a minor-second motif (A-Bb, then up a step) that climbs each bar; faster with ticks in the last seconds
  const MOT = [220, 233.1, 220, 233.1, 246.9, 261.6, 246.9, 261.6];
  function drone(t, d) {
    const c = ac(); if (!c || !S.on) return;
    [55, 82.4].forEach((f, i) => {
      const o = c.createOscillator(), v = c.createGain(), lp = c.createBiquadFilter(), at = c.currentTime + t;
      o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(180, at); lp.frequency.linearRampToValueAtTime(420, at + d);
      v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(i ? 0.035 : 0.05, at + d * 0.4); v.gain.linearRampToValueAtTime(0.0001, at + d);
      o.connect(lp); lp.connect(v); v.connect(master); o.start(at); o.stop(at + d + 0.05);
    });
  }
  function step() {
    const c = ac(); if (!c || !musicOn) return;
    const spb = fast ? 0.095 : 0.14;   // time between steps (s)
    while (nextAt < c.currentTime + 0.25) {
      const t = Math.max(0, nextAt - c.currentTime), k = beat % 16, bar = Math.floor(beat / 16), up = Math.pow(2, Math.min(bar, 6) / 12);
      if (S.on && S.music) {
        if (k === 0) drone(t, spb * 16);
        if (k === 0 || k === 3) tone('sine', [k ? 70 : 80, 38], t, 0.22, k ? 0.32 : 0.42);   // heartbeat
        if (k % 2 === 0) tone('triangle', MOT[(k / 2) % 8] * up, t, spb * 0.9, 0.07);
        if (k % 4 === 2) noise(t, 0.03, 0.025, 7000);
        if (fast && k % 4 === 0) tone('sine', 1760 * up, t, 0.05, 0.05);
      }
      nextAt += spb; beat++;
    }
  }
  S.startMusic = () => {
    const c = ac(); if (!c || musicOn) return;
    musicOn = true; fast = false; beat = 0; nextAt = c.currentTime + 0.05;
    musicTimer = setInterval(step, 90); step();
  };
  S.fast = v => { fast = !!v; };
  S.stopMusic = () => { musicOn = false; if (musicTimer) clearInterval(musicTimer); musicTimer = null; };
  S.playing = () => musicOn;
  S.ready = () => !!ctx && ctx.state === 'running';
  S.vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
})();
