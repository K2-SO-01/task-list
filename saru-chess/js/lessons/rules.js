// 第1章 ルール講座
// type: info（読むだけ） / click（駒を当てる） / stars（★を取る・駒を取る） / move（本物のルールで1手指す）
(function () {
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const lessons = [
    {
      id: 'r1',
      title: '盤と駒',
      desc: '6種類の駒の名前を覚える',
      steps: [
        { type: 'info', fen: START, text: 'チェスは8×8の盤で、白と黒が1手ずつ交互に動かすゲーム。先に動くのは白。\n相手のキングを「もう逃げられない」状態にしたら勝ち。' },
        { type: 'click', fen: START, text: '一番大事な駒は<b>キング</b>。これを詰まされたら負け。\n白のキングをタップしよう。', answer: ['e1'], hint: '頭に十字架がついてる駒。' },
        { type: 'click', fen: START, text: '最強の駒は<b>クイーン</b>。\n白のクイーンはどれ？', answer: ['d1'], hint: '頭がギザギザの王冠。キングのとなり。' },
        { type: 'click', fen: START, text: 'お城の形をした<b>ルーク</b>は？', answer: ['a1', 'h1'], hint: '一番はじっこ。' },
        { type: 'click', fen: START, text: 'とんがり帽子の<b>ビショップ</b>は？', answer: ['c1', 'f1'], hint: 'キングとクイーンのすぐ外側。' },
        { type: 'click', fen: START, text: '馬の形の<b>ナイト</b>は？', answer: ['b1', 'g1'], hint: 'ルークのすぐ内側。' },
        { type: 'click', fen: START, text: '一番小さい<b>ポーン</b>は？', answer: ['a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2'], hint: '前に8個並んでる。' },
        { type: 'info', fen: START, marks: { hint: ['d1', 'd8', 'h1'] }, text: '並べ方のコツは2つだけ。\n・盤は右下が白マスになるように置く\n・クイーンは自分と同じ色のマスに置く（白のクイーンは白マス）' },
      ],
    },
    {
      id: 'r2',
      title: 'ルークとビショップ',
      desc: 'まっすぐ進む駒、斜めに進む駒',
      steps: [
        { type: 'stars', pieces: 'Rb2', stars: ['b7'], text: '<b>ルーク</b>は縦か横に、何マスでも進める。\n★まで動かそう。' },
        { type: 'stars', pieces: 'Ra1', stars: ['a6', 'f6', 'f2'], text: '曲がるときは2回に分けて動く。\n★を全部取ろう。' },
        { type: 'stars', pieces: 'Ra1 Pc1 Pa5', mover: 'a1', stars: ['b1', 'b8', 'h8', 'h3'], text: '味方の駒は飛び越せない。\nポーンをよけて★を全部取ろう。' },
        { type: 'stars', pieces: 'Bc1', stars: ['h6'], text: '<b>ビショップ</b>は斜めに、何マスでも進める。' },
        { type: 'stars', pieces: 'Bf1', stars: ['b5', 'e8', 'h5'], text: '斜めにジグザグ。★を全部取ろう。' },
        { type: 'stars', pieces: 'Bc1', stars: ['a3', 'f8', 'h6'], text: 'ビショップは最初にいた色のマスから一生出られない。\nだから★も全部同じ色のマスにある。' },
      ],
    },
    {
      id: 'r3',
      title: 'クイーンとキング',
      desc: '最強の駒と、一番大事な駒',
      steps: [
        { type: 'stars', pieces: 'Qd1', stars: ['d6', 'a3'], text: '<b>クイーン</b>はルーク＋ビショップ。\n縦・横・斜め、どこへでも何マスでも進める。' },
        { type: 'stars', pieces: 'Qd1', stars: ['a4', 'a8', 'h1'], text: '★を3手で全部取ろう。' },
        { type: 'stars', pieces: 'Qa1 Pb2 Pa3', mover: 'a1', stars: ['e5', 'b8', 'h8'], text: 'ポーンが邪魔。うまく回り込もう。' },
        { type: 'stars', pieces: 'Ke1', stars: ['d2', 'd3', 'e4'], text: '<b>キング</b>は全方向に1マスだけ。\n遅いけど、取られたら負けの一番大事な駒。' },
        { type: 'stars', pieces: 'Ka1', stars: ['c3', 'e3'], text: '斜めにも1マス進める。' },
      ],
    },
    {
      id: 'r4',
      title: 'ナイト',
      desc: 'L字に跳ぶクセ者',
      steps: [
        { type: 'stars', pieces: 'Nb1', stars: ['c3'], text: '<b>ナイト</b>はL字に跳ぶ。\n「2マス進んで1マス横」の場所に着地する。' },
        { type: 'stars', pieces: 'Ng1', stars: ['f3', 'e5', 'g6'], text: 'ピョンピョン跳んで★を全部取ろう。' },
        { type: 'stars', pieces: 'Nb1 Pa2 Pb2 Pc2 Pd2', mover: 'b1', stars: ['a3', 'b5', 'd4'], text: 'ナイトだけは駒を飛び越せる！\nポーンの壁なんて関係ない。' },
        { type: 'stars', pieces: 'Ne4', stars: ['d6', 'b5', 'c3'], text: '着地できるマスは最大8つ。\nナイトの動きに慣れよう。' },
      ],
    },
    {
      id: 'r5',
      title: 'ポーン',
      desc: '小さいけど侮れない',
      steps: [
        { type: 'stars', pieces: 'Pe3', stars: ['e5'], text: '<b>ポーン</b>は前に1マスずつ進む。\n後ろには戻れない。' },
        { type: 'stars', pieces: 'Pd2', stars: ['d4', 'd6'], text: '最初の1回だけ、2マス進める。' },
        { type: 'stars', pieces: 'Pd2 ne3', mover: 'd2', stars: ['e5'], text: 'ポーンが相手の駒を取るときだけは、<b>斜め前</b>に進む。\nナイトを取って★へ。' },
        { type: 'stars', pieces: 'Pc4 pc5 nd5', mover: 'c4', stars: ['d7'], text: 'ポーンは真正面の駒は取れない。\n正面をふさがれたら、斜めに取れる駒を探す。' },
      ],
    },
    {
      id: 'r6',
      title: '駒を取る',
      desc: '相手の駒をいただく',
      steps: [
        { type: 'stars', pieces: 'Ra1 na6 bf6 pf2', mover: 'a1', goal: 'captureAll', text: '相手の駒がいるマスに動くと、その駒を取れる。\n黒の駒を全部取ろう（今回は相手は動かない）。' },
        { type: 'stars', pieces: 'Qd1 ng4 rc8 pa4', mover: 'd1', goal: 'captureAll', text: 'クイーンで全部いただこう。' },
        { type: 'stars', pieces: 'Nb1 pc3 be4 rf6', mover: 'b1', goal: 'captureAll', text: 'ナイトで順番に取っていこう。' },
        { type: 'stars', pieces: 'Pe2 nd3 bc4 rb5', mover: 'e2', goal: 'captureAll', text: 'ポーンは斜め前に取る。\n3つ続けて取れる？' },
      ],
    },
    {
      id: 'r7',
      title: 'チェック',
      desc: 'キングへの攻撃と、その逃げ方',
      steps: [
        { type: 'info', fen: '4k3/8/8/8/4R3/8/8/4K3 b - - 0 1', marks: { check: 'e8', hint: ['e4'] }, text: 'キングが攻撃されている状態を<b>チェック</b>と言う。\n今、白のルークが黒のキングをにらんでいる。' },
        { type: 'move', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', goal: 'check', text: '黒のキングにチェックをかけよう。' },
        { type: 'move', fen: '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1', goal: 'check', text: '今度はナイトでチェック。' },
        { type: 'info', fen: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1', marks: { check: 'e1', hint: ['e8'] }, text: 'チェックされたら、次の手で必ず解除しないといけない。方法は3つ。\n①キングが逃げる\n②間に駒を入れる\n③攻撃している駒を取る' },
        { type: 'move', fen: '4r2k/8/8/8/8/8/8/4K3 w - - 0 1', goal: 'any', text: '①白のキングがチェックされた！\nキングを横に逃がそう。', success: 'そう、ルークの通り道からどけばいい。' },
        { type: 'move', fen: 'k7/8/8/8/8/3B4/5PPP/r5K1 w - - 0 1', goal: 'any', text: '②キングは逃げ場がない。\nルークとキングの間に駒を入れて守ろう。', success: 'これで黒ルークの攻撃は届かない。' },
        { type: 'move', fen: 'k7/8/8/8/8/5n2/5PPP/6K1 w - - 0 1', goal: { san: ['gxf3'] }, text: '③チェックしている駒を取ろう。', wrong: { '*': '逃げるのもアリだけど、取れるならタダで駒が手に入る。ポーンで取ってみよう。' } },
      ],
    },
    {
      id: 'r8',
      title: 'チェックメイト',
      desc: 'これで勝ち。でもステイルメイトに注意',
      steps: [
        { type: 'info', fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', marks: { check: 'g8', hint: ['a8'] }, text: 'チェックされて、どうやっても解除できない状態が<b>チェックメイト</b>。\nこれで勝ち。キングを実際に取ることはない。' },
        { type: 'move', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: 'mate', text: '1手でチェックメイトしよう。\n黒のキングは自分のポーンが邪魔で逃げられない。' },
        { type: 'move', fen: 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1', goal: 'mate', text: 'キングとクイーンが協力してメイトしよう。' },
        { type: 'move', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: 'mate', text: 'ナイトでメイト！\n黒のキングは自分の駒に囲まれている。' },
        { type: 'info', fen: 'k7/8/1Q6/2K5/8/8/8/8 b - - 0 1', marks: { targets: ['a7', 'b7', 'b8'] }, text: '注意！チェックされていないのに、動かせる手が1つもない状態は<b>ステイルメイト</b>＝引き分け。\n勝ってたのに引き分けにする、初心者が一番やらかすミス。' },
        { type: 'move', fen: 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1', goal: 'mate', text: 'メイトしよう。ステイルメイトに気をつけて。' },
      ],
    },
    {
      id: 'r9',
      title: 'キャスリング',
      desc: 'キングとルークの合体技',
      steps: [
        { type: 'info', fen: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', text: '<b>キャスリング</b>は、キングを安全な隅に移して、ルークも働かせる特別な手。\n1回の対局で1度だけ使える。' },
        { type: 'move', fen: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', goal: { san: ['O-O'] }, text: 'キングを右に<b>2マス</b>（g1）動かそう。\nルークが勝手に飛び越えてくる。', wrong: { '*': 'キングを右に2マス、g1へ。' } },
        { type: 'move', fen: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', goal: { san: ['O-O-O'] }, text: '反対側にもできる。キングを左に2マス（c1）。', wrong: { '*': 'キングを左に2マス、c1へ。' } },
        { type: 'info', fen: '4k3/8/8/8/2b5/8/PPP2PPP/R3K2R w KQ - 0 1', marks: { targets: ['f1'], hint: ['c4'] }, text: 'キャスリングできないとき：\n・キングかそのルークが一度でも動いた\n・間に駒がある\n・チェックされている／キングの通り道が狙われている' },
        { type: 'move', fen: '4k3/8/8/8/2b5/8/PPP2PPP/R3K2R w KQ - 0 1', goal: { san: ['O-O-O'] }, text: 'f1が黒のビショップに狙われているから、右にはキャスリングできない。\nできる方でキャスリングしよう。', wrong: { '*': '左側（c1）へキャスリングしよう。' } },
        { type: 'move', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', goal: { san: ['O-O'] }, text: '実戦でよく出る形。ナイトとビショップがどいたから、もうキャスリングできる。\nキングを安全な場所へ。', wrong: { '*': 'キングをg1へ2マス動かしてキャスリング。' }, success: '序盤のうちにキャスリング。これが鉄則。' },
      ],
    },
    {
      id: 'r10',
      title: 'アンパッサンと昇格',
      desc: 'ポーンの特別ルール2つ',
      steps: [
        { type: 'move', fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', pre: ['d7d5'], goal: { san: ['exd6'] }, text: '黒のポーンが2マス進んで、白のポーンの真横に来た。\nこの直後だけ、<b>斜め前に進んで取れる</b>。これがアンパッサン。', wrong: { '*': 'e5のポーンを斜め前のd6へ。真横のポーンが消える。' } },
        { type: 'move', fen: '4k3/5p2/8/6P1/8/8/8/4K3 b - - 0 1', pre: ['f7f5'], goal: { san: ['gxf6'] }, text: 'もう1回。真横に来たポーンをアンパッサンで取ろう。\n（次の手まで待つと、もう取れない）', wrong: { '*': 'g5のポーンを斜め前のf6へ。' } },
        { type: 'info', fen: '4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', marks: { hint: ['b8'] }, text: 'ポーンが一番奥まで進むと、好きな駒に変身できる。これが<b>昇格</b>（プロモーション）。\nほぼ必ずクイーンを選ぶ。' },
        { type: 'move', fen: '4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', goal: 'promote-q', text: 'ポーンを一番奥へ進めて、クイーンに変身させよう。' },
        { type: 'move', fen: '1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1', goal: { san: ['axb8=Q+'] }, text: '取りながらでも昇格できる。\nルークを取ってクイーンになろう。', wrong: { 'a8=Q': '昇格はできたけど、ルークを取りながらの方がお得。', '*': 'b8のルークを斜めに取りながらクイーンへ。' } },
        { type: 'move', fen: '6k1/P4ppp/8/8/8/8/8/6K1 w - - 0 1', goal: 'mate', text: '仕上げ。昇格して、そのままチェックメイト！' },
      ],
    },
  ];

  window.CHAPTERS = window.CHAPTERS || [];
  window.CHAPTERS.push({ id: 'rules', no: 1, title: 'ルール講座', short: 'ルール', lessons });
})();
