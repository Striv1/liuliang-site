// 交互音效，全部用 Web Audio 实时合成。
// 浏览器要等第一次点击或按键才放行声音，所以悬停音从那之后才会响。
(() => {
  let ctx = null;
  let noise = null;
  let master = null;
  // 默认静音：在办公室、地铁里打开不会突然出声。访客点开过一次，之后记住
  let enabled = false;
  try { enabled = localStorage.getItem("liuliang-sound") === "on"; } catch {}
  const t = window.SITE[document.documentElement.dataset.lang];
  const button = document.querySelector(".sound-toggle");
  const speaker = '<path d="M3 9h4l5-4v14l-5-4H3z"/>';
  const syncButton = () => {
    button.title = enabled ? t.soundOff : t.soundOn;
    button.setAttribute("aria-label", button.title);
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${speaker}${enabled ? '<path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>' : '<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`;
  };
  syncButton();
  const live = new Set();

  const ready = () => {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.03), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.18));
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx.state === "running" ? ctx : null;
  };

  const burst = (at, { gain, hz, q = 1, hp = 0, rate = 1 }) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = rate * (0.92 + Math.random() * 0.16);
    let node = src;
    if (hp) {
      const high = ctx.createBiquadFilter();
      high.type = "highpass";
      high.frequency.value = hp;
      node = node.connect(high);
    }
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = hz;
    band.Q.value = q;
    const level = ctx.createGain();
    level.gain.value = gain;
    node.connect(band).connect(level).connect(master);
    src.start(at);
    return src;
  };

  const tone = (at, { gain, from, to, ms }) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + ms / 1000);
    const level = ctx.createGain();
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(gain, at + 0.003);
    level.gain.exponentialRampToValueAtTime(0.0001, at + ms / 1000);
    osc.connect(level).connect(master);
    osc.start(at);
    osc.stop(at + ms / 1000 + 0.02);
  };

  const sound = {
    tap() {
      if (!ready()) return;
      const at = ctx.currentTime + 0.002;
      tone(at, { gain: 0.16, from: 1250, to: 720, ms: 70 });
      burst(at, { gain: 0.1, hz: 3400, q: 0.8 });
    },
    tick() {
      if (!ready()) return;
      const at = ctx.currentTime + 0.002;
      burst(at, { gain: 0.14, hz: 4200, q: 1.6, hp: 2000, rate: 1.4 });
    },
    flap(last = false) {
      if (!ready()) return;
      const src = burst(ctx.currentTime + 0.005, { gain: last ? 0.5 : 0.3, hz: last ? 2300 : 3200 + Math.random() * 900, q: 0.7, hp: 1400, rate: 1.3 });
      live.add(src);
      src.onended = () => live.delete(src);
    },
    flapStop() {
      for (const src of live) { try { src.stop(); } catch {} }
      live.clear();
    },
  };
  window.SOUND = sound;
  button.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem("liuliang-sound", enabled ? "on" : "off"); } catch {}
    if (master) master.gain.setValueAtTime(enabled ? 1 : 0, ctx.currentTime);
    if (!enabled) sound.flapStop();
    syncButton();
    if (enabled) {
      ready();
      if (ctx) ctx.resume().then(() => { if (enabled) sound.tap(); }).catch(() => {});
    }
  });

  for (const type of ["pointerdown", "keydown", "touchstart"]) addEventListener(type, () => ready(), { once: true, capture: true, passive: true });
  for (const el of document.querySelectorAll("[data-sfx]")) {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") sound.tick(); });
    el.addEventListener("pointerdown", () => sound.tap());
    el.addEventListener("click", (e) => { if (e.detail === 0) sound.tap(); });
  }
})();
