// 第6章 実戦モード：AIと対局。毎手の良し悪しと、タダで取られる駒を知らせる
(function () {
  const { chessToPos } = window.BoardUtil;
  const NAMES = { k: 'キング', q: 'クイーン', r: 'ルーク', b: 'ビショップ', n: 'ナイト', p: 'ポーン' };
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  // rand: 適当な手を指す確率 / within: 最善からどれだけ悪い手まで選ぶか（センチポーン）
  const LEVELS = {
    1: { rand: 0.55, within: 9999, note: 'ほぼ適当に指す' },
    2: { rand: 0.25, within: 9999, note: 'よく駒をタダで渡す' },
    3: { rand: 0.08, within: 160, note: 'たまにチェスをする一般人くらい' },
    4: { rand: 0.02, within: 60, note: 'そこそこ強い' },
    5: { rand: 0, within: 0, note: '腕試し' },
  };
  const clamp = (x) => Math.max(-1000, Math.min(1000, x));
  const $ = (id) => document.getElementById(id);

  // その色の駒で、取られそうなもの（守りがない、または安い駒に狙われている）
  function hanging(chess, color) {
    const opp = color === 'w' ? 'b' : 'w';
    const out = [];
    chess.board().forEach((row) => row.forEach((p) => {
      if (!p || p.color !== color || p.type === 'k') return;
      const att = chess.attackers(p.square, opp);
      if (!att.length) return;
      const def = chess.attackers(p.square, color);
      const minAtt = Math.min(...att.map((s) => VAL[chess.get(s).type]));
      if (!def.length || minAtt < VAL[p.type]) out.push(p);
    }));
    return out.sort((a, b) => VAL[b.type] - VAL[a.type]);
  }

  function judge(loss, isBest) {
    if (isBest || loss <= 15) return { label: '最善手！', cls: 'best', mark: '' };
    if (loss <= 50) return { label: '良い手', cls: 'good', mark: '' };
    if (loss <= 120) return { label: 'まあまあ', cls: 'ok', mark: '' };
    if (loss <= 280) return { label: '疑問手', cls: 'dubious', mark: '?' };
    return { label: '悪手', cls: 'blunder', mark: '??' };
  }

  const uciToSan = (fen, uci) => {
    try {
      return new ChessLib.Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
    } catch (e) { return uci; }
  };

  class Game {
    constructor(onResult) {
      this.board = new Board($('gboard'));
      this.onResult = onResult;
      this.gen = 0;
      $('g-start').onclick = () => this.start();
      $('g-undo').onclick = () => this.undo();
      $('g-hint').onclick = () => this.hint();
      $('g-resign').onclick = () => { $('g-resign-confirm').hidden = false; };
      $('g-resign-no').onclick = () => { $('g-resign-confirm').hidden = true; };
      $('g-resign-yes').onclick = () => { $('g-resign-confirm').hidden = true; this.finish('lose', '投了'); };
      $('g-again').onclick = () => this.showSetup(this.level);
      document.querySelectorAll('#g-levels button').forEach((b) => {
        b.onclick = () => this.pickLevel(+b.dataset.lv);
      });
      document.querySelectorAll('#g-colors button').forEach((b) => {
        b.onclick = () => {
          this.color = b.dataset.c;
          document.querySelectorAll('#g-colors button').forEach((x) => x.classList.toggle('on', x === b));
        };
      });
      this.color = 'w';
      this.pickLevel(1);
    }

    pickLevel(lv) {
      this.level = lv;
      document.querySelectorAll('#g-levels button').forEach((x) => x.classList.toggle('on', +x.dataset.lv === lv));
      $('g-lvnote').textContent = `レベル${lv}：${LEVELS[lv].note}`;
    }

    showSetup(lv) {
      this.gen++;
      if (lv) this.pickLevel(lv);
      $('g-setup').hidden = false;
      $('g-live').hidden = true;
      $('g-review').hidden = true;
      const c = new ChessLib.Chess();
      this.board.setOrientation('w');
      this.board.interactive = false;
      this.board.setPosition(chessToPos(c), false);
      this.board.setMarks({});
      engine.start().catch(() => {});
    }

    start() {
      this.gen++;
      this.chess = new ChessLib.Chess();
      this.user = this.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : this.color;
      this.ai = this.user === 'w' ? 'b' : 'w';
      this.history = [];
      this.cur = null;
      this.over = false;
      $('g-setup').hidden = true;
      $('g-live').hidden = false;
      $('g-review').hidden = true;
      $('g-title').textContent = `レベル${this.level}と対局（あなたは${this.user === 'w' ? '白' : '黒'}）`;
      this.setJudge('', '');
      this.setWarn([]);
      this.board.setOrientation(this.user);
      this.board.setPosition(chessToPos(this.chess), false);
      this.board.setMarks({});
      this.board.canSelect = (sq) => {
        const p = this.chess.get(sq);
        return !this.over && p && p.color === this.user && this.chess.turn() === this.user;
      };
      this.board.getDests = (sq) => this.chess.moves({ square: sq, verbose: true }).map((m) => m.to);
      this.board.onMove = (from, to) => this.userMove(from, to);
      this.renderMoves();
      this.status('AIを準備中…');
      engine.start().then(() => {
        if (this.user === 'w') this.prepareUserTurn();
        else this.aiTurn();
      }, () => this.status('AIを読み込めなかった。ページを開き直してみて。'));
    }

    status(t) { $('g-status').textContent = t; }

    setJudge(text, cls) {
      const el = $('g-judge');
      el.textContent = text;
      el.className = 'g-judge ' + (cls || '');
    }

    setWarn(items) {
      $('g-warn').innerHTML = items.map(([cls, t]) => `<li class="${cls}">${t}</li>`).join('');
    }

    marks(last) {
      const m = {};
      if (last) m.last = last;
      if (this.chess.inCheck()) {
        this.chess.board().forEach((row) => row.forEach((p) => {
          if (p && p.type === 'k' && p.color === this.chess.turn()) m.check = p.square;
        }));
      }
      return m;
    }

    lastMarks() {
      const h = this.chess.history({ verbose: true });
      const l = h[h.length - 1];
      return this.marks(l ? [l.from, l.to] : null);
    }

    // 自分の番：局面を調べて、注意とチャンスを出す
    prepareUserTurn() {
      const g = this.gen;
      this.status('あなたの番');
      this.board.interactive = false;
      const fen = this.chess.fen();
      const warn = [];
      hanging(this.chess, this.user).forEach((p) => warn.push(['danger', `注意：あなたの${NAMES[p.type]}（${p.square}）が取られそう`]));
      hanging(this.chess, this.ai).forEach((p) => warn.push(['chance', `チャンス：相手の${NAMES[p.type]}（${p.square}）がタダで取れるかも`]));
      this.setWarn(warn.slice(0, 4));
      this.board.interactive = true;
      this.cur = null;
      engine.analyze(fen, { depth: 13, movetime: 1200 }).then((r) => {
        if (g !== this.gen || fen !== this.chess.fen()) return;
        this.cur = { score: r.lines[0] ? r.lines[0].score : 0, best: r.best };
      });
    }

    async userMove(from, to, promoArg) {
      if (this.over || this.chess.turn() !== this.user || this.busy) return;
      const cands = this.chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
      if (!cands.length) return;
      let promo = promoArg;
      if (cands[0].promotion && !promo) {
        const tmp = Object.assign({}, this.board.pos);
        delete tmp[from];
        this.board.setPosition(tmp, false);
        promo = await this.board.askPromotion(to, this.user);
      }
      const g = ++this.gen;
      const fenBefore = this.chess.fen();
      const move = this.chess.move({ from, to, promotion: promo });
      this.board.interactive = false;
      this.board.setPosition(chessToPos(this.chess));
      this.board.setMarks(this.marks([move.from, move.to]));
      // 自分の番の解析がまだなら、ここで待つ
      let before = this.cur;
      if (!before) {
        this.status('判定中…');
        const r = await engine.analyze(fenBefore, { depth: 13, movetime: 1000 });
        if (g !== this.gen) return;
        before = { score: r.lines[0] ? r.lines[0].score : 0, best: r.best };
      }
      const entry = { by: 'user', fenBefore, san: move.san, uci: move.from + move.to + (move.promotion || ''), before };
      this.history.push(entry);
      this.renderMoves();
      if (this.checkEnd()) { this.judgeLast(entry, null); return; }
      // 置いた直後の危険チェック
      const warn = hanging(this.chess, this.user).map((p) => ['danger', `今の手で${NAMES[p.type]}（${p.square}）がタダで取られる状態に！「待った」もできる`]);
      this.setWarn(warn.slice(0, 3));
      this.status('AIが考え中…');
      const r = await engine.analyze(this.chess.fen(), { depth: 13, multipv: 4, movetime: 1500 });
      if (g !== this.gen) return;
      this.judgeLast(entry, r);
      // 悪手のときは少し待って、待ったのチャンスを与える
      const wait = entry.judge && entry.judge.cls === 'blunder' ? 1500 : 450;
      this.pending = setTimeout(() => { if (g === this.gen) this.aiMove(r); }, wait);
    }

    judgeLast(entry, r) {
      if (r && !r.lines.length && !this.chess.isGameOver()) { this.setJudge('', ''); return; }
      let after;
      if (r && r.lines[0]) after = -r.lines[0].score;
      else if (this.chess.isCheckmate()) after = 10000;
      else after = 0;
      const loss = Math.max(0, clamp(entry.before.score) - clamp(after));
      const isBest = entry.before.best === entry.uci;
      entry.loss = loss;
      entry.judge = judge(loss, isBest);
      entry.bestSan = entry.before.best ? uciToSan(entry.fenBefore, entry.before.best) : '';
      let text = `${entry.san}：${entry.judge.label}`;
      if (['dubious', 'blunder'].includes(entry.judge.cls) && entry.bestSan) text += `（${entry.bestSan} が良かった）`;
      this.setJudge(text, entry.judge.cls);
      this.renderMoves();
    }

    aiTurn() {
      const g = ++this.gen;
      this.status('AIが考え中…');
      this.board.interactive = false;
      engine.analyze(this.chess.fen(), { depth: 13, multipv: 4, movetime: 1500 }).then((r) => {
        if (g === this.gen) this.aiMove(r);
      });
    }

    aiMove(r) {
      const cfg = LEVELS[this.level];
      const legal = this.chess.moves({ verbose: true });
      let mv;
      if (!r.lines.length || Math.random() < cfg.rand) {
        mv = legal[Math.floor(Math.random() * legal.length)];
      } else {
        const top = r.lines[0].score;
        const cands = r.lines.filter((l) => top - l.score <= cfg.within);
        const pick = cands[Math.floor(Math.random() * cands.length)].uci;
        mv = { from: pick.slice(0, 2), to: pick.slice(2, 4), promotion: pick[4] };
      }
      const fenBefore = this.chess.fen();
      const m = this.chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
      this.history.push({ by: 'ai', fenBefore, san: m.san });
      this.board.setPosition(chessToPos(this.chess));
      this.board.setMarks(this.marks([m.from, m.to]));
      this.renderMoves();
      if (this.checkEnd()) return;
      this.prepareUserTurn();
    }

    checkEnd() {
      const c = this.chess;
      if (!c.isGameOver()) return false;
      if (c.isCheckmate()) this.finish(c.turn() === this.user ? 'lose' : 'win', 'チェックメイト');
      else if (c.isStalemate()) this.finish('draw', 'ステイルメイト');
      else if (c.isThreefoldRepetition()) this.finish('draw', '同じ局面の3回くり返し');
      else if (c.isInsufficientMaterial()) this.finish('draw', 'メイトできる駒がない');
      else this.finish('draw', '50手ルール');
      return true;
    }

    undo() {
      if (this.over || !this.history.length) return;
      clearTimeout(this.pending);
      this.gen++;
      // 自分の手まで戻す
      let n = 0;
      while (this.history.length) {
        const e = this.history.pop();
        this.chess.undo();
        n++;
        if (e.by === 'user') break;
      }
      if (!n) return;
      this.board.setPosition(chessToPos(this.chess));
      this.board.setMarks(this.lastMarks());
      this.setJudge('待った。もう一度考えよう。', '');
      this.renderMoves();
      if (this.chess.turn() === this.user) this.prepareUserTurn();
      else this.aiTurn();
    }

    hint() {
      if (this.over || this.chess.turn() !== this.user) return;
      const show = (best) => {
        this.board.setMarks(Object.assign(this.lastMarks(), { hint: [best.slice(0, 2), best.slice(2, 4)] }));
        this.setJudge('ヒント：光ってる手がおすすめ。', '');
      };
      if (this.cur && this.cur.best) { show(this.cur.best); return; }
      this.status('考え中…');
      const fen = this.chess.fen();
      engine.analyze(fen, { depth: 13, movetime: 1200 }).then((r) => {
        if (fen === this.chess.fen() && r.best) { show(r.best); this.status('あなたの番'); }
      });
    }

    renderMoves() {
      const h = this.history;
      const parts = [];
      let ply = 0;
      if (h.length && h[0].by === 'ai' && this.ai === 'b') ply = 0;
      h.forEach((e, i) => {
        const moveNo = Math.floor(i / 2) + 1;
        const mark = e.judge ? e.judge.mark : '';
        const cls = e.judge ? e.judge.cls : '';
        if (i % 2 === 0) parts.push(`<span class="mno">${moveNo}.</span>`);
        parts.push(`<span class="mv ${cls}">${e.san}${mark}</span>`);
      });
      $('g-moves').innerHTML = parts.join(' ');
      $('g-moves').scrollTop = 99999;
    }

    finish(result, reason) {
      this.over = true;
      this.gen++;
      clearTimeout(this.pending);
      this.board.interactive = false;
      $('g-live').hidden = true;
      $('g-review').hidden = false;
      const title = { win: 'あなたの勝ち！', lose: 'あなたの負け', draw: '引き分け' }[result];
      $('g-result').textContent = `${title}（${reason}）`;
      $('g-result').className = 'g-result ' + result;
      if (window.Sound) Sound.play(result === 'win' ? 'clear' : result === 'lose' ? 'bad' : 'good');
      const mine = this.history.filter((e) => e.by === 'user' && e.judge);
      const cnt = (c) => mine.filter((e) => e.judge.cls === c).length;
      $('g-summary').textContent = `あなたの手：${mine.length}手　最善・良い手 ${cnt('best') + cnt('good')}／疑問手 ${cnt('dubious')}／悪手 ${cnt('blunder')}`;
      const bad = this.history.map((e, i) => ({ e, i })).filter(({ e }) => e.by === 'user' && e.judge && ['dubious', 'blunder'].includes(e.judge.cls));
      $('g-badlist').innerHTML = bad.length
        ? bad.map(({ e, i }) => `<li><button class="badmv ${e.judge.cls}" data-i="${i}"><b>${Math.floor(i / 2) + 1}手目 ${e.san}${e.judge.mark}</b><span>${e.judge.label}。${e.bestSan ? e.bestSan + ' が良かった' : ''}</span></button></li>`).join('')
        : '<li class="nobad">悪手なし。いい対局だった！</li>';
      document.querySelectorAll('.badmv').forEach((b) => {
        b.onclick = () => this.showReview(+b.dataset.i, b);
      });
      $('g-final').onclick = () => {
        document.querySelectorAll('.badmv').forEach((x) => x.classList.remove('on'));
        this.board.setPosition(chessToPos(this.chess), false);
        this.board.setMarks(this.lastMarks());
      };
      this.onResult(this.level, result);
    }

    showReview(i, btn) {
      document.querySelectorAll('.badmv').forEach((x) => x.classList.toggle('on', x === btn));
      const e = this.history[i];
      const c = new ChessLib.Chess(e.fenBefore);
      const played = c.move(e.san);
      this.board.setPosition(chessToPos(new ChessLib.Chess(e.fenBefore)), false);
      const m = { bad: played.to, last: [played.from] };
      if (e.before.best) m.hint = [e.before.best.slice(0, 2), e.before.best.slice(2, 4)];
      this.board.setMarks(m);
    }
  }

  window.Game = Game;
  window.GameUtil = { hanging, judge };
})();
