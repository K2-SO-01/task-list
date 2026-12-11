// 「★を取れ」練習用のミニルール
// 白の駒1つ（mover）だけが動く。他の白駒は壁、黒駒は取れる的（相手は動かない）。
(function () {
  const F = 'abcdefgh';
  const fr = (sq) => [F.indexOf(sq[0]), parseInt(sq[1], 10) - 1];
  const toSq = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? F[f] + (r + 1) : null);

  const DIRS = {
    R: [[1, 0], [-1, 0], [0, 1], [0, -1]],
    B: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  };
  DIRS.Q = DIRS.R.concat(DIRS.B);
  const KING = DIRS.Q;
  const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

  // pos: { sq: 'wR' }、from の駒の行き先
  function dests(pos, from) {
    const code = pos[from];
    if (!code) return [];
    const t = code[1];
    const [f, r] = fr(from);
    const out = [];
    const canLand = (sq) => sq && (!pos[sq] || pos[sq][0] === 'b');
    if (t === 'R' || t === 'B' || t === 'Q') {
      DIRS[t].forEach(([df, dr]) => {
        let nf = f + df, nr = r + dr;
        for (;;) {
          const sq = toSq(nf, nr);
          if (!sq) break;
          if (pos[sq]) { if (pos[sq][0] === 'b') out.push(sq); break; }
          out.push(sq);
          nf += df; nr += dr;
        }
      });
    } else if (t === 'K' || t === 'N') {
      (t === 'K' ? KING : KNIGHT).forEach(([df, dr]) => {
        const sq = toSq(f + df, r + dr);
        if (canLand(sq)) out.push(sq);
      });
    } else if (t === 'P') {
      const one = toSq(f, r + 1);
      if (one && !pos[one]) {
        out.push(one);
        const two = toSq(f, r + 2);
        if (r === 1 && two && !pos[two]) out.push(two);
      }
      [-1, 1].forEach((df) => {
        const sq = toSq(f + df, r + 1);
        if (sq && pos[sq] && pos[sq][0] === 'b') out.push(sq);
      });
    }
    return out;
  }

  // 'Ra1 Pc1 ne5' → { a1:'wR', c1:'wP', e5:'bN' }
  function parse(str) {
    const pos = {};
    str.trim().split(/\s+/).forEach((tok) => {
      const ch = tok[0];
      pos[tok.slice(1)] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase();
    });
    return pos;
  }

  // 最短手順を探す（ヒントと自動テスト用）
  // goal: 'stars'（★を全部）か 'captureAll'（黒駒を全部取る）
  function solve(pos, mover, stars, goal) {
    // ★と黒駒をまとめて「取ったかどうか」で管理する
    const blacks = Object.keys(pos).filter((s) => pos[s][0] === 'b');
    const targets = stars.concat(blacks);
    let full = 0;
    targets.forEach((s, i) => {
      if (goal === 'captureAll' ? i >= stars.length : i < stars.length) full |= 1 << i;
    });
    const key = (sq, mask) => sq + ':' + mask;
    const start = { sq: mover, mask: 0, path: [] };
    const seen = new Set([key(mover, 0)]);
    const queue = [start];
    const code = pos[mover];
    while (queue.length) {
      const cur = queue.shift();
      if ((cur.mask & full) === full) return cur.path;
      if (cur.path.length > 20) continue;
      // 現在の盤面を復元
      const p = Object.assign({}, pos);
      delete p[mover];
      Object.keys(pos).forEach((s) => {
        const i = targets.indexOf(s);
        if (i >= 0 && cur.mask & (1 << i)) delete p[s];
      });
      p[cur.sq] = code;
      dests(p, cur.sq).forEach((to) => {
        let mask = cur.mask;
        const i = targets.indexOf(to);
        if (i >= 0) mask |= 1 << i;
        const k = key(to, mask);
        if (seen.has(k)) return;
        seen.add(k);
        queue.push({ sq: to, mask, path: cur.path.concat([[cur.sq, to]]) });
      });
    }
    return null;
  }

  window.Mini = { dests, parse, solve };
})();
