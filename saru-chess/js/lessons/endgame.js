// 第5章 勝ち切る技術（クイーン・ルークでのチェックメイト）
// endgame: 相手のキングはエンジンが逃がす。limit 手以内にメイトできたら合格
(function () {
  const lessons = [
    {
      id: 'e1', title: 'クイーンのメイトの形', desc: '最後の1手を覚える',
      steps: [
        { type: 'info', fen: '7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', marks: { hint: ['g6'], targets: ['h8'] }, text: 'クイーンでメイトするには、<b>自分のキングの助け</b>が必要。\n相手のキングを盤の端に追い詰めて、自分のキングで逃げ道をふさぐ。' },
        { type: 'move', fen: '7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', goal: 'mate', text: 'メイトしよう。' },
        { type: 'move', fen: '4k3/8/4K3/8/8/8/8/1Q6 w - - 0 1', goal: 'mate', text: 'キング同士が向かい合っている。クイーンで端の列をふさごう。' },
        { type: 'move', fen: '3k4/8/3K4/8/8/8/8/6Q1 w - - 0 1', goal: 'mate', text: 'もう1問。' },
      ],
    },
    {
      id: 'e2', title: 'クイーンで追い詰める', desc: '箱を小さくしていく',
      steps: [
        { type: 'info', fen: '8/8/8/3k4/8/2Q5/8/4K3 w - - 0 1', marks: { hint: ['c3'], targets: ['d5'] }, text: 'コツは<b>「箱」</b>。\n①クイーンを相手キングから<b>ナイトが跳ぶ位置</b>に置くと、キングは箱から出られない\n②キングが動いたら、クイーンも同じように付いていって箱を狭める\n③端に追い詰めたら、自分のキングを近づけてメイト' },
        { type: 'info', fen: 'k7/8/1Q6/8/8/8/8/4K3 b - - 0 1', marks: { targets: ['a8'] }, text: '注意！箱を狭めすぎて相手が動けなくなると<b>ステイルメイト</b>（引き分け）。\n端まで追い詰めたら、クイーンは止めて自分のキングを近づけよう。' },
        { type: 'endgame', fen: '8/8/8/4k3/8/8/8/1Q2K3 w - - 0 1', limit: 20, text: '20手以内にメイトしよう。迷ったらヒント。' },
        { type: 'endgame', fen: '8/8/2k5/8/8/8/8/3QK3 w - - 0 1', limit: 20, text: 'もう1回。20手以内。' },
      ],
    },
    {
      id: 'e3', title: 'ルークのメイトの形', desc: 'キング同士を向かい合わせる',
      steps: [
        { type: 'info', fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1', marks: { hint: ['e6'], targets: ['e8'] }, text: 'ルークのメイトは、<b>キング同士を向かい合わせて</b>、ルークで端の列にチェックする形。' },
        { type: 'move', fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1', goal: 'mate', text: 'メイトしよう。' },
        { type: 'move', fen: '6k1/8/6K1/8/8/8/8/R7 w - - 0 1', goal: 'mate', text: 'もう1問。' },
        { type: 'move', fen: '7k/8/7K/8/8/8/8/1R6 w - - 0 1', goal: 'mate', text: '隅でも同じ。' },
      ],
    },
    {
      id: 'e4', title: 'ルークで追い詰める', desc: '少し根気がいる',
      steps: [
        { type: 'info', fen: '8/8/8/3k4/8/8/4R3/4K3 w - - 0 1', marks: { hint: ['e2'], targets: ['d5'] }, text: 'ルークは1本の線で「壁」を作れる。\n①ルークで壁を作って相手キングの居場所を狭める\n②自分のキングを近づける\n③キング同士が向かい合ったら、ルークでチェックして壁を1列進める\nルークが相手キングに取られないよう、遠くに置くのがコツ。' },
        { type: 'endgame', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', limit: 35, text: '35手以内にメイトしよう。迷ったらヒント。' },
        { type: 'endgame', fen: '8/8/3k4/8/8/8/8/4K2R w - - 0 1', limit: 35, text: 'もう1回。35手以内。' },
      ],
    },
  ];

  window.CHAPTERS = window.CHAPTERS || [];
  window.CHAPTERS.push({ id: 'endgame', no: 5, title: '勝ち切る技術', short: '勝ち切る', lessons });
})();
