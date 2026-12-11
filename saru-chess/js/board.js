// 盤の表示と操作（クリック・ドラッグ両対応）
// 位置は { e1: 'wK', d8: 'bQ', ... } の形で渡す
(function () {
  const FILES = 'abcdefgh';

  function sqToXY(sq, orientation) {
    const f = FILES.indexOf(sq[0]);
    const r = parseInt(sq[1], 10) - 1;
    return orientation === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
  }

  function xyToSq(x, y, orientation) {
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    return orientation === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
  }

  class Board {
    constructor(el, opts = {}) {
      this.el = el;
      this.orientation = opts.orientation || 'w';
      this.pos = {};
      this.pieceEls = {};
      this.marks = {};
      this.selected = null;
      this.dests = [];
      // 呼び出し側から差し替えるコールバック
      this.canSelect = () => false; // (sq) => bool
      this.getDests = () => []; // (sq) => ['e4', ...]
      this.onMove = () => {}; // (from, to)
      this.onSquareClick = null; // (sq) => void （クリック問題用）
      this.interactive = false;
      this.build();
      // 入力の受付は1回だけ登録する（盤を作り直しても増えない）
      this.el.addEventListener('pointerdown', (e) => this.handleDown(e));
      window.addEventListener('pointermove', (e) => this.handleMoveEvt(e));
      window.addEventListener('pointerup', (e) => this.handleUp(e));
      window.addEventListener('pointercancel', () => this.cancelDrag());
      this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    build() {
      this.el.innerHTML = '';
      this.el.classList.add('board');
      this.sqLayer = document.createElement('div');
      this.sqLayer.className = 'sq-layer';
      this.pcLayer = document.createElement('div');
      this.pcLayer.className = 'pc-layer';
      this.el.append(this.sqLayer, this.pcLayer);
      this.sqEls = {};
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const sq = xyToSq(x, y, this.orientation);
          const d = document.createElement('div');
          const f = FILES.indexOf(sq[0]);
          const r = parseInt(sq[1], 10) - 1;
          d.className = 'sq ' + ((f + r) % 2 === 0 ? 'dark' : 'light');
          d.dataset.sq = sq;
          if (y === 7) {
            const c = document.createElement('span');
            c.className = 'coord file';
            c.textContent = sq[0];
            d.appendChild(c);
          }
          if (x === 0) {
            const c = document.createElement('span');
            c.className = 'coord rank';
            c.textContent = sq[1];
            d.appendChild(c);
          }
          this.sqLayer.appendChild(d);
          this.sqEls[sq] = d;
        }
      }
    }

    setOrientation(o) {
      if (o === this.orientation) return;
      this.orientation = o;
      const pos = this.pos;
      const marks = this.marks;
      this.pos = {};
      this.pieceEls = {};
      this.build();
      this.setPosition(pos, false);
      this.setMarks(marks);
    }

    placeEl(el, sq) {
      const { x, y } = sqToXY(sq, this.orientation);
      el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
    }

    // 盤面更新。動いた駒はアニメーションする
    setPosition(pos, animate = true) {
      const oldEls = this.pieceEls;
      const newEls = {};
      const leftover = {};
      for (const sq in oldEls) {
        if (pos[sq] === this.pos[sq]) newEls[sq] = oldEls[sq];
        else leftover[sq] = oldEls[sq];
      }
      for (const sq in pos) {
        if (newEls[sq]) continue;
        const code = pos[sq];
        // 同じ種類の駒で、消えた場所から来たものを探す
        let from = null;
        for (const osq in leftover) {
          if (this.pos[osq] === code) { from = osq; break; }
        }
        if (from && animate) {
          const el = leftover[from];
          delete leftover[from];
          el.classList.remove('dragging');
          el.style.zIndex = 3;
          this.placeEl(el, sq);
          setTimeout(() => { el.style.zIndex = ''; }, 250);
          newEls[sq] = el;
        } else {
          const el = document.createElement('div');
          el.className = 'pc ' + code;
          this.placeEl(el, sq);
          this.pcLayer.appendChild(el);
          newEls[sq] = el;
        }
      }
      if (animate && window.Sound) {
        const moved = Object.keys(pos).some((sq) => this.pos[sq] !== pos[sq]);
        const captured = Object.keys(leftover).length > 0;
        if (captured) window.Sound.play('capture');
        else if (moved) window.Sound.play('move');
      }
      for (const sq in leftover) {
        const el = leftover[sq];
        if (!animate) { el.remove(); continue; }
        el.classList.add('gone');
        setTimeout(() => el.remove(), 200);
      }
      this.pos = Object.assign({}, pos);
      this.pieceEls = newEls;
      // 位置ずれの保険（ドラッグ中の見た目を戻す）
      for (const sq in newEls) {
        newEls[sq].classList.remove('dragging');
        this.placeEl(newEls[sq], sq);
      }
    }

    // marks: { last:[a,b], check:'e1', stars:[], hint:[], targets:[], good:'e4', bad:'e4' }
    setMarks(marks = {}) {
      this.marks = marks;
      this.renderMarks();
    }

    renderMarks() {
      const m = this.marks || {};
      for (const sq in this.sqEls) {
        const d = this.sqEls[sq];
        d.classList.remove('last', 'check', 'star', 'hint', 'target', 'sel', 'dest', 'dest-cap', 'good', 'bad');
      }
      const add = (list, cls) => (list || []).forEach((sq) => this.sqEls[sq] && this.sqEls[sq].classList.add(cls));
      add(m.last, 'last');
      add(m.check ? [m.check] : [], 'check');
      add(m.stars, 'star');
      add(m.hint, 'hint');
      add(m.targets, 'target');
      add(m.good ? [m.good] : [], 'good');
      add(m.bad ? [m.bad] : [], 'bad');
      if (this.selected) {
        add([this.selected], 'sel');
        this.dests.forEach((sq) => this.sqEls[sq].classList.add(this.pos[sq] ? 'dest-cap' : 'dest'));
      }
    }

    clearSelection() {
      this.selected = null;
      this.dests = [];
      this.renderMarks();
    }

    select(sq) {
      this.selected = sq;
      this.dests = this.getDests(sq) || [];
      this.renderMarks();
    }

    eventSq(e) {
      const rect = this.el.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * 8);
      return xyToSq(x, y, this.orientation);
    }

    handleDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      const sq = this.eventSq(e);
      if (!sq) return;
      if (this.onSquareClick) {
        this.onSquareClick(sq);
        return;
      }
      e.preventDefault();
      if (!this.interactive) {
        if (this.pos[sq]) this.nope(sq);
        return;
      }
      // 選択中で行き先をクリック → 移動
      if (this.selected && this.dests.includes(sq)) {
        const from = this.selected;
        this.clearSelection();
        this.onMove(from, sq);
        return;
      }
      if (this.pos[sq] && this.canSelect(sq)) {
        const wasSelected = this.selected === sq;
        this.select(sq);
        this.drag = { from: sq, startX: e.clientX, startY: e.clientY, moved: false, wasSelected, touch: e.pointerType !== 'mouse' };
        return;
      }
      if (this.pos[sq]) this.nope(sq);
      this.clearSelection();
    }

    // 動かせない駒を触ったら、ぷるっと震わせる
    nope(sq) {
      const el = this.pieceEls[sq];
      if (!el) return;
      el.classList.remove('nope');
      void el.offsetWidth;
      el.classList.add('nope');
      setTimeout(() => el.classList.remove('nope'), 350);
    }

    setOver(sq) {
      if (this.overSq === sq) return;
      if (this.overSq && this.sqEls[this.overSq]) this.sqEls[this.overSq].classList.remove('over');
      this.overSq = sq;
      if (sq && this.sqEls[sq]) this.sqEls[sq].classList.add('over');
    }

    cancelDrag() {
      if (!this.drag) return;
      const el = this.pieceEls[this.drag.from];
      if (el) { el.classList.remove('dragging'); this.placeEl(el, this.drag.from); }
      this.drag = null;
      this.setOver(null);
    }

    handleMoveEvt(e) {
      if (!this.drag) return;
      const d = this.drag;
      // 指のブレをドラッグと勘違いしないよう、指は少し大きめに動いてから
      if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < (d.touch ? 10 : 5)) return;
      d.moved = true;
      const el = this.pieceEls[d.from];
      if (!el) return;
      const rect = this.el.getBoundingClientRect();
      const size = rect.width / 8;
      el.classList.add('dragging');
      if (d.touch) el.classList.add('lift');
      const px = ((e.clientX - rect.left - size / 2) / size) * 100;
      // 指で隠れないよう、タッチのときは駒を指より上に浮かせる
      const py = ((e.clientY - rect.top - size / 2) / size) * 100 - (d.touch ? 55 : 0);
      el.style.transform = `translate(${px}%, ${py}%)` + (d.touch ? ' scale(1.35)' : '');
      const over = this.eventSq(e);
      this.setOver(over && this.dests.includes(over) ? over : null);
    }

    handleUp(e) {
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      this.setOver(null);
      const el = this.pieceEls[d.from];
      if (el) el.classList.remove('lift');
      if (!d.moved) {
        // 同じ駒をもう一度クリックしたら選択解除
        if (d.wasSelected) this.clearSelection();
        return;
      }
      const sq = this.eventSq(e);
      if (el) {
        el.classList.remove('dragging');
        this.placeEl(el, d.from);
      }
      if (sq && sq !== d.from && this.dests.includes(sq)) {
        this.clearSelection();
        // ドラッグで置いた駒は瞬時に移動させる
        if (el) {
          el.style.transition = 'none';
          this.placeEl(el, sq);
          el.getBoundingClientRect();
          el.style.transition = '';
        }
        this.onMove(d.from, sq);
      }
    }

    // 昇格する駒を選ぶ小窓
    askPromotion(sq, color) {
      return new Promise((resolve) => {
        const ov = document.createElement('div');
        ov.className = 'promo-overlay';
        const box = document.createElement('div');
        box.className = 'promo-box';
        const title = document.createElement('div');
        title.className = 'promo-title';
        title.textContent = '何に変身する？';
        box.appendChild(title);
        const row = document.createElement('div');
        row.className = 'promo-row';
        [['q', 'Q', 'クイーン'], ['r', 'R', 'ルーク'], ['b', 'B', 'ビショップ'], ['n', 'N', 'ナイト']].forEach(([p, P, name]) => {
          const b = document.createElement('button');
          b.className = 'promo-btn';
          b.innerHTML = `<span class="pc ${color}${P}"></span><span>${name}</span>`;
          b.addEventListener('click', (ev) => {
            ev.stopPropagation();
            ov.remove();
            resolve(p);
          });
          row.appendChild(b);
        });
        box.appendChild(row);
        ov.appendChild(box);
        ov.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        this.el.appendChild(ov);
      });
    }
  }

  // FEN の駒配置部分だけを読む（盤の表示用）
  function fenToPos(fen) {
    const pos = {};
    const rows = fen.split(' ')[0].split('/');
    rows.forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { f += parseInt(ch, 10); continue; }
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        pos[FILES[f] + (8 - i)] = color + ch.toUpperCase();
        f++;
      }
    });
    return pos;
  }

  // chess.js のオブジェクトから位置を作る
  function chessToPos(chess) {
    const pos = {};
    chess.board().forEach((row) => row.forEach((p) => {
      if (p) pos[p.square] = p.color + p.type.toUpperCase();
    }));
    return pos;
  }

  window.Board = Board;
  window.BoardUtil = { fenToPos, chessToPos, FILES };
})();
