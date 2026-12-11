// 第3章 初心者がよく引っかかる罠
// punish: 間違えたときに相手が実際に指してくる手順（見せてから戻す）
(function () {
  const SCHOLAR_A = {
    moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'g6', 'Qf3', 'Nf6'],
    notes: {
      1: 'e5。', 3: 'Nc6。',
      5: 'クイーンとビショップの2つでf7を狙われてる！g6でクイーンを追い払いつつ守る。',
      7: 'またf7狙い。Nf6でクイーンの通り道をふさぐ。',
    },
    punish: {
      '5:Nf6': { play: ['Qxf7#'], msg: 'Qxf7#でチェックメイト。これがスカラーズメイト。' },
      '5:Bc5': { play: ['Qxf7#'], msg: 'Qxf7#でチェックメイト。f7を守らないと4手で負ける。' },
      '5:d6': { play: ['Qxf7#'], msg: 'Qxf7#でチェックメイト。f7を守らないと4手で負ける。' },
      '7:Bg7': { play: ['Qxf7#'], msg: 'Qxf7#でチェックメイト。まだf7は狙われてた。' },
      '7:d6': { play: ['Qxf7#'], msg: 'Qxf7#でチェックメイト。まだf7は狙われてた。' },
    },
  };
  const SCHOLAR_B = {
    moves: ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'g6', 'Qf3', 'Nf6'],
    notes: {
      1: 'e5。',
      3: 'クイーンがいきなり出てきた。まずNc6でe5を守る。',
      5: 'ビショップも来てf7を2つで狙われた！g6でクイーンを追い払う。',
      7: 'またf7狙い。Nf6でふさぐ。',
    },
    punish: SCHOLAR_A.punish,
  };
  const F7_DEFENSE = {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Ng5', 'Nh6', 'Qh5', 'O-O'],
    notes: {
      1: 'e5。', 3: 'Nc6。', 5: 'Bc5。いつもの型。',
      7: 'Ng5でf7を2つで狙われた！Nh6でf7を守る。',
      9: 'クイーンまで来た。キャスリングでルークも守りに参加させる。',
    },
    punish: {
      '7:Nf6': { play: ['Nxf7'], msg: 'Nxf7でポーンを取られて、クイーンとルークの両取り（フォーク）。Nh6が正解。' },
      '7:d6': { play: ['Nxf7'], msg: 'Nxf7でクイーンとルークの両取り。f7を守ろう。' },
      '7:d5': { play: ['exd5'], msg: 'ポーンで取られて、まだf7も狙われたまま。Nh6でf7を守ろう。' },
    },
  };
  const ND4_TRAP = {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxd4', 'exd4', 'O-O'],
    notes: {
      0: 'e4。', 2: 'Nf3。', 4: 'Bc4。',
      6: 'Nd4…e5のポーンがタダに見えるけど、それが罠。ナイト同士で取り合う。',
      8: 'O-O。駒を出してキャスリングすれば白が楽しい。',
    },
    punish: {
      '6:Nxe5': { play: ['Qg5', 'Nxf7', 'Qxg2', 'Rf1', 'Qxe4+', 'Be2', 'Nf3#'], msg: 'e5を取ると、Qg5からの猛攻でチェックメイトされる。Nd4にはNxd4！' },
    },
  };
  const DAMIANO = {
    moves: ['e4', 'e5', 'Nf3', 'f6', 'Nxe5', 'fxe5', 'Qh5+', 'g6', 'Qxe5+', 'Qe7', 'Qxh8'],
    notes: {
      0: 'e4。', 2: 'Nf3。',
      4: 'f6はキングの守りをスカスカにする悪手。ナイトでe5を取る！取り返されてもOK。',
      6: '取り返してきた。Qh5+でチェック！',
      8: 'g6で防いできた。Qxe5+でキングとルークの両取り！',
      10: 'ルークをいただき。',
    },
  };
  const LEGAL = {
    moves: ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'Nxe5', 'Bxd1', 'Bxf7+', 'Ke7', 'Nd5#'],
    notes: {
      0: 'e4。', 2: 'Nf3。', 4: 'Bc4。',
      6: 'Bg4でナイトをピンされた。気にせずNc3。',
      8: 'ここでNxe5！ピンされたナイトが動くからクイーンはタダで取られる。でも…',
      10: 'クイーンを取ってきた。Bxf7+でチェック！',
      12: 'Nd5でチェックメイト！クイーンを捨てて勝つ、有名な罠。',
    },
  };

  const guided = (line, side, text) => Object.assign({ type: 'line', side, guided: true, text }, line);
  const clean = (lines, side, text) => ({ type: 'line', side, clean: true, lines, text });

  const lessons = [
    {
      id: 't1', title: 'スカラーズメイトを防ぐ', desc: '4手で負ける最悪のパターン',
      steps: [
        { type: 'info', fen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4', orientation: 'b', marks: { check: 'e8', hint: ['f7', 'c4'] }, text: 'これが<b>スカラーズメイト</b>。たった4手で黒が負けた形。\nf7はキングしか守ってない弱点。クイーンとビショップでそこを突かれた。' },
        guided(SCHOLAR_A, 'b', 'ビショップが先に来るパターン。正しく守ろう。'),
        guided(SCHOLAR_B, 'b', 'クイーンが先に来るパターン。'),
        clean([SCHOLAR_A, SCHOLAR_B], 'b', 'どっちが来るかはランダム。ノーミスで守り切れ。'),
      ],
    },
    {
      id: 't2', title: 'f7を守れ', desc: 'Ng5でf7を狙われたとき',
      steps: [
        guided(F7_DEFENSE, 'b', '黒の型の途中で、白がNg5でf7を狙ってくる。'),
        clean([F7_DEFENSE], 'b', 'ヒントなしでもう一度。'),
      ],
    },
    {
      id: 't3', title: 'タダのポーンの罠', desc: 'Nd4が来てもe5を取るな',
      steps: [
        guided(ND4_TRAP, 'w', '白の型の途中で、黒がNd4と変な手を指してくる。'),
        clean([ND4_TRAP], 'w', 'ヒントなしでもう一度。'),
      ],
    },
    {
      id: 't4', title: 'f6を咎める', desc: '一般人がやりがちな悪手を罰する',
      steps: [
        guided(DAMIANO, 'w', '黒が2手目にf6でe5を守ってきた。これは悪手。'),
        clean([DAMIANO], 'w', 'ヒントなしでもう一度。'),
      ],
    },
    {
      id: 't5', title: 'レガールの罠', desc: 'クイーンを捨ててメイト',
      steps: [
        guided(LEGAL, 'w', '黒がピンで調子に乗ってきたら、このワナが決まる。'),
        clean([LEGAL], 'w', 'ヒントなしでもう一度。'),
      ],
    },
  ];

  window.CHAPTERS = window.CHAPTERS || [];
  window.CHAPTERS.push({ id: 'traps', no: 3, title: '初心者の罠', short: '罠', lessons });
  window.TRAP_LINES = { SCHOLAR_A, SCHOLAR_B, F7_DEFENSE, ND4_TRAP, DAMIANO, LEGAL };
})();
