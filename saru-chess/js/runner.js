// レッスン進行役
(function () {
  const { fenToPos, chessToPos } = window.BoardUtil;
  const NAMES = { K: 'キング', Q: 'クイーン', R: 'ルーク', B: 'ビショップ', N: 'ナイト', P: 'ポーン' };
  const strip = (san) => san.replace(/[+#]/g, '');
  const GOOD = ['いいね！', 'ナイス！', '正解！', 'その通り！'];

  class Runner {
    constructor(board, ui) {
      this.board = board;
      this.ui = ui; // { setText, setFeedback, setDots, showNext, onLessonDone }
      this.timers = [];
    }

    later(fn, ms) {
      const t = setTimeout(fn, ms);
      this.timers.push(t);
    }

    clearTimers() {
      this.timers.forEach(clearTimeout);
      this.timers = [];
    }

    start(lesson) {
      this.lesson = lesson;
      this.loadStep(0);
    }

    loadStep(i) {
      this.clearTimers();
      this.i = i;
      this.step = this.lesson.steps[i];
      this.hintLevel = 0;
      this.done = false;
      this.board.interactive = false;
      this.board.onSquareClick = null;
      this.board.clearSelection();
      this.ui.setDots(this.lesson.steps.length, i);
      this.ui.setText(this.step.text);
      this.ui.setFeedback('');
      this.ui.showNext(false);
      this.ui.showHint(this.step.type !== 'info');
      const s = this.step;
      if (s.type === 'info') this.setupInfo();
      else if (s.type === 'click') this.setupClick();
      else if (s.type === 'stars') this.setupStars();
      else if (s.type === 'move') this.setupMove();
    }

    reset() { this.loadStep(this.i); }

    next() {
      if (this.i + 1 < this.lesson.steps.length) this.loadStep(this.i + 1);
      else this.ui.onLessonDone(this.lesson);
    }

    succeed(msg, autoNext) {
      this.done = true;
      this.board.interactive = false;
      this.board.onSquareClick = null;
      this.ui.setFeedback(msg || GOOD[Math.floor(Math.random() * GOOD.length)], 'good');
      if (autoNext) this.later(() => this.next(), 900);
      else this.ui.showNext(true);
    }

    fail(msg) {
      this.ui.setFeedback(msg, 'bad');
    }

    // ---- 読むだけ ----
    setupInfo() {
      this.board.setPosition(fenToPos(this.step.fen), false);
      this.board.setMarks(this.step.marks || {});
      this.ui.showNext(true);
    }

    // ---- 駒をタップ ----
    setupClick() {
      const s = this.step;
      this.board.setPosition(fenToPos(s.fen), false);
      this.board.setMarks({});
      this.board.onSquareClick = (sq) => {
        if (this.done) return;
        if (s.answer.includes(sq)) {
          this.board.setMarks({ good: sq });
          this.succeed(null, true);
        } else {
          const p = this.board.pos[sq];
          this.board.setMarks({ bad: sq });
          this.fail(p ? `それは${p[0] === 'b' ? '黒の' : ''}${NAMES[p[1]]}。` : 'そこには駒がないよ。');
        }
      };
    }

    // ---- ★を取る ----
    setupStars() {
      const s = this.step;
      this.pos = Mini.parse(s.pieces);
      this.mover = s.mover || Object.keys(this.pos)[0];
      this.stars = (s.stars || []).slice();
      this.goal = s.goal || 'stars';
      this.moves = 0;
      this.par = (Mini.solve(this.pos, this.mover, this.stars, this.goal) || []).length;
      this.board.setPosition(this.pos, false);
      this.board.setMarks({ stars: this.stars });
      this.board.interactive = true;
      this.board.canSelect = (sq) => sq === this.mover && !this.done;
      this.board.getDests = (sq) => Mini.dests(this.pos, sq);
      this.board.onMove = (from, to) => {
        const code = this.pos[from];
        delete this.pos[from];
        this.pos[to] = code;
        this.mover = to;
        this.stars = this.stars.filter((x) => x !== to);
        this.moves++;
        this.hintLevel = 0;
        this.board.setPosition(this.pos);
        this.board.setMarks({ stars: this.stars, last: [from, to] });
        const left = this.goal === 'captureAll'
          ? Object.values(this.pos).filter((c) => c[0] === 'b').length
          : this.stars.length;
        if (left === 0) {
          const best = this.moves <= this.par;
          this.succeed(best ? `${this.moves}手でクリア！最短！` : `クリア！（最短は${this.par}手）`, best);
        } else if (Mini.dests(this.pos, to).length === 0 || !Mini.solve(this.pos, to, this.stars, this.goal)) {
          this.fail('もう取りきれない…。やり直そう。');
          this.later(() => this.reset(), 1400);
        } else {
          this.ui.setFeedback(this.goal === 'captureAll' ? `あと${left}個` : `あと${left}個`);
        }
      };
      this.ui.setFeedback(this.goal === 'captureAll' ? '黒の駒を全部取ろう' : `★あと${this.stars.length}個`);
    }

    starsHintMove() {
      const path = Mini.solve(this.pos, this.mover, this.stars, this.goal);
      return path && path[0];
    }

    // ---- 本物のルールで1手 ----
    setupMove() {
      const s = this.step;
      this.chess = new ChessLib.Chess(s.fen);
      this.board.setPosition(chessToPos(this.chess), false);
      this.board.setMarks(this.baseMarks());
      this.board.canSelect = (sq) => {
        const p = this.chess.get(sq);
        return !this.done && p && p.color === this.chess.turn();
      };
      this.board.getDests = (sq) => this.chess.moves({ square: sq, verbose: true }).map((m) => m.to);
      this.board.onMove = (from, to) => this.tryMove(from, to);
      if (s.pre && s.pre.length) {
        let delay = 500;
        s.pre.forEach((uci) => {
          this.later(() => {
            const m = this.chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
            this.board.setPosition(chessToPos(this.chess));
            this.board.setMarks(this.baseMarks([m.from, m.to]));
          }, delay);
          delay += 700;
        });
        this.later(() => { this.board.interactive = true; }, delay);
      } else {
        this.board.interactive = true;
      }
    }

    baseMarks(last) {
      const m = {};
      if (last) m.last = last;
      if (this.chess.inCheck()) m.check = this.kingSq(this.chess.turn());
      return m;
    }

    kingSq(color) {
      let res = null;
      this.chess.board().forEach((row) => row.forEach((p) => {
        if (p && p.type === 'k' && p.color === color) res = p.square;
      }));
      return res;
    }

    goalOk(move) {
      const g = this.step.goal;
      const c = this.chess;
      if (g === 'any') return true;
      if (g === 'check') return c.inCheck();
      if (g === 'mate') return c.isCheckmate();
      if (g === 'promote-q') return move.promotion === 'q';
      if (g && g.san) return g.san.map(strip).includes(strip(move.san));
      return false;
    }

    async tryMove(from, to, promo) {
      if (this.done) return;
      const cands = this.chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
      if (!cands.length) return;
      if (!promo && cands[0].promotion) {
        const tmp = Object.assign({}, this.board.pos);
        delete tmp[from];
        this.board.setPosition(tmp, false);
        promo = await this.board.askPromotion(to, this.chess.turn());
      }
      const move = this.chess.move({ from, to, promotion: promo });
      this.board.setPosition(chessToPos(this.chess));
      this.board.setMarks(this.baseMarks([move.from, move.to]));
      this.hintLevel = 0;
      if (this.goalOk(move)) {
        this.succeed(this.step.success, !this.step.success);
        return;
      }
      // 不正解：理由を出して戻す
      const w = this.step.wrong || {};
      let msg = w[strip(move.san)] || w['*'];
      const g = this.step.goal;
      if (!msg) {
        if (this.chess.isStalemate()) msg = 'ステイルメイト！相手が動けないけどチェックじゃないから引き分け。やり直し！';
        else if (g === 'mate' && this.chess.inCheck()) msg = 'チェックだけど、まだ逃げ道がある。';
        else if (g === 'mate') msg = 'それだとチェックメイトにならない。';
        else if (g === 'check') msg = 'それだとチェックになってない。';
        else if (g === 'promote-q') msg = '昇格は基本クイーン。もう一度。';
        else msg = 'ちょっと違う。もう一度。';
      }
      this.fail(msg);
      this.board.interactive = false;
      this.later(() => {
        this.chess.undo();
        this.board.setPosition(chessToPos(this.chess));
        this.board.setMarks(this.baseMarks());
        this.board.interactive = true;
      }, 1100);
    }

    moveHint() {
      const moves = this.chess.moves({ verbose: true });
      for (const m of moves) {
        this.chess.move(m);
        const ok = this.goalOk(m);
        this.chess.undo();
        if (ok) return [m.from, m.to, m.promotion];
      }
      return null;
    }

    // ---- ヒント（1回目：動かす駒、2回目：行き先） ----
    hint() {
      if (this.done) return;
      const s = this.step;
      if (s.type === 'click') {
        this.board.setMarks({ hint: s.answer });
        if (s.hint) this.ui.setFeedback(s.hint);
        return;
      }
      const mv = s.type === 'stars' ? this.starsHintMove() : this.moveHint();
      if (!mv) return;
      this.hintLevel = Math.min(this.hintLevel + 1, 2);
      const marks = Object.assign({}, this.board.marks);
      marks.hint = this.hintLevel === 1 ? [mv[0]] : [mv[0], mv[1]];
      this.board.setMarks(marks);
      this.ui.setFeedback(this.hintLevel === 1 ? '光ってる駒を動かそう。' : '光ってるマスへ！');
    }

    // ---- 自動テスト用：正解を1手指す ----
    autoStep() {
      const s = this.step;
      if (this.done || s.type === 'info') { this.next(); return; }
      if (s.type === 'click') { this.board.onSquareClick(s.answer[0]); return; }
      if (s.type === 'stars') {
        const mv = this.starsHintMove();
        if (mv) this.board.onMove(mv[0], mv[1]);
        return;
      }
      if (s.type === 'move' && this.board.interactive) {
        const mv = this.moveHint();
        if (mv) this.tryMove(mv[0], mv[1], mv[2]);
      }
    }
  }

  window.Runner = Runner;
})();
