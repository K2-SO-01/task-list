// 第4章 戦術の型（パズル）。正解手順はエンジンで確認済み
(function () {
  const pz = (fen, moves, text, alt) => ({ type: 'line', puzzle: true, fen, moves, text, alt });

  const FORK = [
    pz('r3k3/7p/8/1N6/8/8/6PP/4K3 w - - 0 1', ['Nc7+', 'Kd7', 'Nxa8'], 'ナイトでキングとルークを同時に狙おう。'),
    pz('2q3k1/8/8/3N4/8/8/8/6K1 w - - 0 1', ['Ne7+', 'Kf7', 'Nxc8'], 'キングとクイーンを同時に狙えるマスは？'),
    pz('4k3/1q6/8/8/4N3/8/8/4K3 w - - 0 1', ['Nd6+', 'Kd7', 'Nxb7'], 'チェックしながらクイーンも狙う。'),
    pz('r5k1/6pp/8/8/8/8/6PP/3Q2K1 w - - 0 1', ['Qd5+', 'Kf8', 'Qxa8+'], 'クイーンでも両取りできる。キングとルークを一直線に狙おう。'),
  ];
  const PIN = [
    pz('6k1/6pp/4q3/8/8/1P6/8/5BK1 w - - 0 1', ['Bc4'], 'クイーンの後ろにキング。ビショップでクイーンを動けなくしよう。'),
    pz('4k3/8/4q3/8/8/8/3K4/R7 w - - 0 1', ['Re1', 'Qxe1+', 'Kxe1'], 'ルークでクイーンをキングに縛りつけよう。'),
    pz('4k3/8/2n5/1B6/3P4/8/8/4K3 w - - 0 1', ['d5', 'Kd7', 'Bxc6+'], 'ナイトはピンされて動けない。ポーンで攻撃しよう。', { 2: ['dxc6+'] }),
    pz('k7/8/8/8/q7/8/1K6/3R4 w - - 0 1', ['Ra1', 'Qxa1+', 'Kxa1'], 'クイーンとキングが同じ列に並んでいる。'),
  ];
  const SKEWER = [
    pz('8/8/8/3k3q/8/8/8/R5K1 w - - 0 1', ['Ra5+', 'Kd4', 'Rxh5'], 'キングとクイーンが横一列。チェックでキングをどかして、後ろのクイーンを取ろう。'),
    pz('1r6/8/8/4k3/8/8/7P/4B1K1 w - - 0 1', ['Bg3+', 'Kf5', 'Bxb8'], 'キングの斜め後ろにルーク。ビショップで串刺し。'),
    pz('r3k3/6p1/8/8/8/8/6P1/6KR w - - 0 1', ['Rh8+', 'Kf7', 'Rxa8'], 'キングの後ろにルークが隠れてる。'),
    pz('8/7B/4k3/8/2q5/8/8/6K1 w - - 0 1', ['Bg8+', 'Kd6', 'Bxc4'], '斜めにキングとクイーン。'),
  ];
  const FREE = [
    pz('6k1/5ppp/8/3b4/8/2N5/5PPP/6K1 w - - 0 1', ['Nxd5'], 'タダで取れる駒がある。'),
    pz('6k1/5ppp/4p3/3b4/6n1/8/5PPP/3Q2K1 w - - 0 1', ['Qxg4'], '取れる駒は2つ。でも片方は守られてる。タダの方を取ろう。'),
    pz('3r2k1/5ppp/8/3n4/8/8/3R1PPP/3R2K1 w - - 0 1', ['Rxd5', 'Rxd5', 'Rxd5'], 'ナイトを狙ってるのはルーク2つ、守ってるのはルーク1つ。数で勝ってるなら取れる。'),
    pz('r5k1/5ppp/8/8/8/8/5PBP/6K1 w - - 0 1', ['Bxa8'], '盤の端から端まで見よう。'),
  ];

  const mix = (list, text) => ({ type: 'line', puzzle: true, pool: list, text });
  const ALL = FORK.concat(PIN, SKEWER, FREE);

  const lessons = [
    {
      id: 'k1', title: 'フォーク（両取り）', desc: '1手で2つの駒を狙う',
      steps: [{ type: 'info', fen: '2q3k1/8/8/8/8/8/8/6K1 w - - 0 1', marks: { targets: ['c8', 'g8'], hint: ['e7'] }, text: '<b>フォーク</b>は1つの駒で2つを同時に狙う技。相手は片方しか逃がせない。\n特にナイトのフォークは見落とされやすい。' }].concat(FORK),
    },
    {
      id: 'k2', title: 'ピン', desc: '後ろの駒で動けなくする',
      steps: [{ type: 'info', fen: '6k1/8/4q3/8/2B5/8/8/6K1 w - - 0 1', marks: { targets: ['e6', 'g8'], hint: ['c4'] }, text: '<b>ピン</b>は、駒の後ろにもっと大事な駒（キングなど）がいるせいで、動けなくする技。\n動けない駒は、あとでゆっくり取ればいい。' }].concat(PIN),
    },
    {
      id: 'k3', title: '串刺し', desc: 'ピンの逆。前の大物をどかす',
      steps: [{ type: 'info', fen: '8/8/8/3k3q/8/8/8/R5K1 w - - 0 1', marks: { targets: ['d5', 'h5'], hint: ['a5'] }, text: '<b>串刺し</b>はピンの逆。前にいる大物（キング）を攻撃してどかし、後ろの駒を取る。' }].concat(SKEWER),
    },
    {
      id: 'k4', title: 'タダ取り', desc: '守られてない駒を見逃さない',
      steps: [{ type: 'info', fen: '6k1/5ppp/4p3/3b4/6n1/8/5PPP/3Q2K1 w - - 0 1', marks: { targets: ['g4'], hint: ['d5'] }, text: '一般人との対局で一番多い勝ち方は、相手の<b>守られてない駒</b>をタダで取ること。\n取る前に「その駒は守られてる？」を確認するクセをつけよう。' }].concat(FREE),
    },
    {
      id: 'k5', title: '総合問題', desc: 'どの技かは自分で見抜く',
      steps: [1, 2, 3, 4, 5, 6].map(() => mix(ALL, 'どの技が使えるか見抜いて、駒を得しよう。')),
    },
  ];

  window.CHAPTERS = window.CHAPTERS || [];
  window.CHAPTERS.push({ id: 'tactics', no: 4, title: '戦術の型', short: '戦術', lessons });
})();
