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

    start() {
      if (this.ready) return this.ready;
      this.ready = (window.SF_SRC ? Promise.resolve() : loadScript('js/vendor/stockfish-asm.js')).then(() => {
        const blob = new Blob(['(' + window.SF_SRC.toString() + ')()'], { type: 'application/javascript' });
        this.w = new Worker(URL.createObjectURL(blob));
        // 万一エンジンが落ちたら、待っている処理を空の結果で終わらせ、次回作り直す
        this.w.onerror = (e) => {
          if (e && e.preventDefault) e.preventDefault();
          this.ready = null;
          try { this.w.terminate(); } catch (err) { /* noop */ }
          this.listeners.slice().forEach((fn) => fn('bestmove (none)'));
          this.listeners = [];
        };
        this.w.onmessage = (e) => {
          const line = typeof e.data === 'string' ? e.data : '';
          this.listeners.slice().forEach((fn) => fn(line));
        };
        return this.waitFor('uci', 'uciok');
      }).then(() => this.waitFor('isready', 'readyok'));
      return this.ready;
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
