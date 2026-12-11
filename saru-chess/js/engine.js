// Stockfish をバックグラウンドで動かす窓口
(function () {
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  class Engine {
    constructor() {
      this.queue = Promise.resolve();
      this.listeners = [];
      this.ready = null;
    }

    // まず速い wasm 版、ダメなら asm 版で起動する
    start() {
      if (this.ready) return this.ready;
      const boot = this.kind === 'asm' ? this.boot('asm') : this.boot('wasm').catch(() => this.boot('asm'));
      this.ready = boot.then(() => this.waitFor('isready', 'readyok'));
      this.ready.catch(() => { this.ready = null; });
      return this.ready;
    }

    boot(kind) {
      const wasm = kind === 'wasm';
      const have = wasm ? window.SF_WASM_SRC : window.SF_SRC;
      const file = wasm ? 'js/vendor/stockfish-wasm.js' : 'js/vendor/stockfish-asm.js';
      return (have ? Promise.resolve() : loadScript(file)).then(() => new Promise((res, rej) => {
        const src = wasm
          ? 'var __b=atob("' + window.SF_WASM_B64 + '"),__u=new Uint8Array(__b.length);for(var __i=0;__i<__b.length;__i++)__u[__i]=__b.charCodeAt(__i);'
            + 'self.fetch=function(){return Promise.resolve(new Response(__u,{headers:{"Content-Type":"application/wasm"}}))};'
            + '(' + window.SF_WASM_SRC.toString() + ')()'
          : '(' + window.SF_SRC.toString() + ')()';
        const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));
        let booted = false;
        const fail = (err) => { clearTimeout(timer); try { w.terminate(); } catch (e) { /* noop */ } rej(err); };
        const timer = setTimeout(() => { if (!booted) fail(new Error('timeout')); }, 20000);
        w.onerror = (e) => {
          if (e && e.preventDefault) e.preventDefault();
          if (!booted) fail(e);
          else this.crash();
        };
        w.onmessage = (e) => {
          const line = typeof e.data === 'string' ? e.data : '';
          if (!booted) {
            if (line.startsWith('uciok')) {
              booted = true;
              clearTimeout(timer);
              this.w = w;
              this.kind = kind;
              res();
            }
            return;
          }
          this.listeners.slice().forEach((fn) => fn(line));
        };
        w.postMessage('uci');
      }));
    }

    // 万一エンジンが落ちたら、待っている処理を空の結果で終わらせ、次回作り直す
    crash() {
      this.ready = null;
      try { this.w.terminate(); } catch (err) { /* noop */ }
      this.listeners.slice().forEach((fn) => fn('bestmove (none)'));
      this.listeners = [];
    }

    send(cmd) { this.w.postMessage(cmd); }

    waitFor(cmd, token) {
      return new Promise((res) => {
        const fn = (line) => {
          if (line.startsWith(token)) {
            this.listeners = this.listeners.filter((f) => f !== fn);
            res();
          }
        };
        this.listeners.push(fn);
        this.send(cmd);
      });
    }

    // 局面を調べる。返り値: { lines: [{ uci, score, pv }], best }  score は手番側から見た点数（センチポーン）
    analyze(fen, { depth = 8, multipv = 1, movetime = 1200 } = {}) {
      const job = () => new Promise((res) => {
        const lines = [];
        const fn = (line) => {
          if (line.startsWith('info') && line.includes(' pv ')) {
            const mpv = +(line.match(/ multipv (\d+)/) || [0, 1])[1];
            const cp = line.match(/ score cp (-?\d+)/);
            const mate = line.match(/ score mate (-?\d+)/);
            let score = cp ? +cp[1] : 0;
            if (mate) { const m = +mate[1]; score = m > 0 ? 10000 - m * 10 : -10000 - m * 10; }
            if (/ (lowerbound|upperbound)/.test(line)) return;
            const pv = line.split(' pv ')[1].trim().split(' ');
            lines[mpv - 1] = { uci: pv[0], score, pv };
          } else if (line.startsWith('bestmove')) {
            this.listeners = this.listeners.filter((f) => f !== fn);
            const best = line.split(' ')[1];
            res({ lines: lines.filter(Boolean), best: best === '(none)' ? null : best });
          }
        };
        this.listeners.push(fn);
        if (!this.ready) { fn('bestmove (none)'); return; }
        this.send('setoption name MultiPV value ' + multipv);
        this.send('position fen ' + fen);
        this.send(`go depth ${depth} movetime ${movetime}`);
      });
      const p = this.start().then(() => (this.queue = this.queue.then(job, job)));
      return p;
    }
  }

  window.engine = new Engine();
})();
