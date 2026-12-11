// 第6章 実戦モード。勝つとクリア（上のレベルで勝てば下のレベルもクリア）
(function () {
  const lessons = [
    { id: 'g1', kind: 'game', level: 1, title: 'レベル1に勝つ', desc: 'ほぼ適当に指す相手' },
    { id: 'g2', kind: 'game', level: 2, title: 'レベル2に勝つ', desc: 'よく駒をタダで渡す相手' },
    { id: 'g3', kind: 'game', level: 3, title: 'レベル3に勝つ', desc: 'たまにチェスをする一般人くらい' },
    { id: 'g4', kind: 'game', level: 4, title: 'レベル4に勝つ', desc: 'ここからはおまけ。そこそこ強い' },
    { id: 'g5', kind: 'game', level: 5, title: 'レベル5に勝つ', desc: '腕試し' },
  ];
  window.CHAPTERS = window.CHAPTERS || [];
  window.CHAPTERS.push({ id: 'play', no: 6, title: '実戦モード', short: '実戦', lessons });
})();
