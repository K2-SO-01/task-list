// 効果音（ファイルを使わず、その場で合成する）
(function () {
  const KEY = 'saruchess.sound';
  let ctx = null;
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* noop */ }

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // iPad は最初のタップで音を解禁する必要がある
  const unlock = () => {
    const c = getCtx();
    if (c) {
      const b = c.createBuffer(1, 1, 22050);
      const s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(0);
    }
    ['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => document.removeEventListener(ev, unlock, true));
  };
  ['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, unlock, true));

  // 木の駒を置いたような短い音
  function knock(c, t, freq, vol) {
    const len = 0.06;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 3;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  }

  function tone(c, t, freq, dur, vol, type) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function play(kind) {
    if (!on) return;
    const c = getCtx();
    if (!c || c.state !== 'running') return;
    const t = c.currentTime + 0.005;
    if (kind === 'move') knock(c, t, 1400, 1.6);
    else if (kind === 'capture') { knock(c, t, 900, 2.2); knock(c, t + 0.045, 1600, 1.2); }
    else if (kind === 'good') { tone(c, t, 1046.5, 0.18, 0.18); tone(c, t + 0.09, 1318.5, 0.28, 0.18); }
    else if (kind === 'clear') { [784, 988, 1175, 1568].forEach((fq, i) => tone(c, t + i * 0.09, fq, 0.3, 0.16)); }
    else if (kind === 'bad') tone(c, t, 196, 0.22, 0.16, 'triangle');
  }

  function render() {
    const b = document.getElementById('sound-btn');
    if (b) b.textContent = on ? '音：ON' : '音：OFF';
  }

  document.addEventListener('DOMContentLoaded', () => {
    render();
    const b = document.getElementById('sound-btn');
    if (b) b.onclick = () => {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* noop */ }
      render();
      if (on) play('good');
    };
  });

  window.Sound = { play };
})();
