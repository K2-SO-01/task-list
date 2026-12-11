// 第2章 鉄板の序盤（白：イタリアン／黒：鏡うつし）
// line: moves は開始局面からの全手順。side 側の手だけを自分で指し、相手の手は自動。
// notes[手の番号] は、その手を指す直前に出す一言。
(function () {
  const W_MAIN = {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'h3'],
    notes: {
      0: 'まずはe4。中央にポーンを2マス。',
      2: 'Nf3。ナイトを出して、e5のポーンを狙う。',
      4: 'Bc4。ビショップは黒の弱点f7をにらむ場所へ。',
      6: 'c3。次にd4と押し出す準備。',
      8: 'd3。e4を守って、もう1つのビショップの道を開ける。',
      10: 'O-O（キャスリング）。キングを安全に。',
      12: 'h3。相手のBg4（ナイトのピン）を防ぐ。これで型の完成。',
    },
  };
  const W_TWO_KNIGHTS = {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Bc5', 'c3', 'd6', 'O-O', 'O-O', 'h3'],
    notes: {
      0: 'e4。', 2: 'Nf3。', 4: 'Bc4。',
      6: 'Nf6でe4を狙われた。d3で守るだけ。',
      8: 'c3。あとはいつもの形。',
      10: 'O-O。', 12: 'h3で完成。',
    },
  };
  const W_D5 = {
    moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'Nf3', 'Nf6', 'Bc4', 'c6', 'd3', 'Bf5', 'O-O'],
    notes: {
      0: 'e4。',
      2: 'd5でぶつけてきた。取れるポーンは取る。exd5。',
      4: 'クイーンが出てきた。Nc3でクイーンを追い払いつつナイトを出す。',
      6: 'Nf3。いつもの場所へ。',
      8: 'Bc4。ここもいつもの場所。',
      10: 'd3。',
      12: 'O-O。結局いつもの形になった。',
    },
  };

  const B_MAIN = {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'h3', 'h6'],
    notes: {
      1: 'e4にはe5。白と同じく中央にポーン2マス。',
      3: 'Nc6。e5を守りつつナイトを出す。',
      5: 'Bc5。白のビショップの鏡うつし。f2をにらむ。',
      7: 'Nf6。もう1つのナイトでe4を狙う。',
      9: 'd6。e5を守ってビショップの道を開ける。',
      11: 'O-O。',
      13: 'h6。白のBg5（ナイトのピン）を防いで完成。',
    },
  };
  const B_BB5 = {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
    notes: {
      1: 'e5。', 3: 'Nc6。',
      5: 'Bb5でナイトを狙われた。a6でビショップに「どうする？」と聞く。',
      7: 'Nf6。いつものナイト。',
      9: 'この形ではBe7で安全に。',
      11: 'b5。もう一度ビショップを追い払う。',
      13: 'd6。e5を守る。',
      15: 'O-O。完成。',
    },
  };
  const B_D4 = {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nc3', 'Bb4', 'Nxc6', 'bxc6', 'Bd3', 'd5'],
    notes: {
      1: 'e5。', 3: 'Nc6。',
      5: 'd4でぶつけてきた。取れるポーンは取る。',
      7: 'Nf6。ナイトを出してe4を狙う。',
      9: 'Bb4。白のナイトをピンして、e4への守りを弱める。',
      11: 'ナイトを取られた。bxc6で取り返す。',
      13: 'd5。中央にポーンを出して完成。',
    },
  };
  const B_QGD = {
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'Nbd7', 'Rc1', 'c6'],
    notes: {
      1: 'd4にはd5。ここも鏡うつし。',
      3: 'c4でd5を狙われた。e6でガッチリ守る。',
      5: 'Nf6。',
      7: 'Bg5でナイトをピンされた。Be7でピンを外す。',
      9: 'O-O。',
      11: 'Nbd7。もう1つのナイトも出す。',
      13: 'c6。d5をさらに固めて完成。',
    },
  };
  const B_LONDON = {
    moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'c5', 'c3', 'Nc6'],
    notes: {
      1: 'd5。',
      3: 'Nf6。', 5: 'e6。いつもの形。',
      7: 'Bd6。白のビショップにぶつけて、取るなら取れの構え。',
      9: 'O-O。',
      11: 'c5。横から中央をつつく。',
      13: 'Nc6。完成。',
    },
  };

  const guided = (line, side, text) => ({ type: 'line', side, guided: true, moves: line.moves, notes: line.notes, text });
  const clean = (lines, side, text) => ({ type: 'line', side, clean: true, lines, text });

  const lessons = [
    {
      id: 'o1', title: '白：イタリアンの型', desc: 'これだけ覚えれば白は迷わない',
      steps: [
        { type: 'info', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', text: '序盤の決まりは3つだけ。\n①中央にポーンを出す\n②ナイトとビショップを出す\n③早めにキャスリング\nこれを手順として体に入れよう。' },
        guided(W_MAIN, 'w', '白の型。光ってる手をなぞって指そう。'),
        clean([W_MAIN], 'w', '今度はヒントなし。ノーミスでいけたら合格。'),
      ],
    },
    {
      id: 'o2', title: '白：Nf6が来たら', desc: 'e4を狙われてもあわてない',
      steps: [
        guided(W_TWO_KNIGHTS, 'w', '黒が3手目にNf6を指してくる形。'),
        clean([W_TWO_KNIGHTS], 'w', 'ヒントなしでもう一度。'),
      ],
    },
    {
      id: 'o3', title: '白：d5が来たら', desc: 'いきなりぶつけてくる相手',
      steps: [
        guided(W_D5, 'w', '黒が1手目からd5でぶつけてくる形。'),
        clean([W_D5], 'w', 'ヒントなしでもう一度。'),
      ],
    },
    {
      id: 'o4', title: '白：総復習', desc: '相手の手はランダム',
      steps: [
        clean([W_MAIN, W_TWO_KNIGHTS, W_D5], 'w', '相手がどれで来るかはランダム。ノーミスで指そう。'),
        clean([W_MAIN, W_TWO_KNIGHTS, W_D5], 'w', 'もう1局。'),
        clean([W_MAIN, W_TWO_KNIGHTS, W_D5], 'w', 'ラスト。'),
      ],
    },
    {
      id: 'o5', title: '黒：e4には鏡うつし', desc: '白の型をそのまま真似る',
      steps: [
        { type: 'info', fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', orientation: 'b', text: '黒番は盤が逆さになる。\ne4で来たらe5、d4で来たらd5。相手の真似から始めればいい。' },
        guided(B_MAIN, 'b', '白がイタリアンで来た形。白の型とほぼ同じ。'),
        clean([B_MAIN], 'b', 'ヒントなしでもう一度。'),
      ],
    },
    {
      id: 'o6', title: '黒：Bb5やd4が来たら', desc: 'e4のよくある別ルート',
      steps: [
        guided(B_BB5, 'b', '白がBb5でナイトを狙ってくる形。'),
        guided(B_D4, 'b', '白が3手目にd4でぶつけてくる形。'),
        clean([B_BB5, B_D4], 'b', 'どっちが来るかはランダム。ノーミスで。'),
      ],
    },
    {
      id: 'o7', title: '黒：d4にはd5', desc: 'ガッチリ守って完成させる',
      steps: [
        guided(B_QGD, 'b', '白がd4→c4で来る形。'),
        guided(B_LONDON, 'b', '白がd4→Bf4で来る形。'),
        clean([B_QGD, B_LONDON], 'b', 'どっちが来るかはランダム。ノーミスで。'),
      ],
    },
    {
      id: 'o8', title: '黒：総復習', desc: '相手の手はランダム',
      steps: [
        clean([B_MAIN, B_BB5, B_D4, B_QGD, B_LONDON], 'b', '白が何で来るかはランダム。ノーミスで指そう。'),
        clean([B_MAIN, B_BB5, B_D4, B_QGD, B_LONDON], 'b', 'もう1局。'),
        clean([B_MAIN, B_BB5, B_D4, B_QGD, B_LONDON], 'b', 'ラスト。'),
      ],
    },
  ];

  window.CHAPTERS = window.CHAPTERS || [];
  window.CHAPTERS.push({ id: 'opening', no: 2, title: '鉄板の序盤', short: '序盤の型', lessons });
  window.OPENING_LINES = { W_MAIN, W_TWO_KNIGHTS, W_D5, B_MAIN, B_BB5, B_D4, B_QGD, B_LONDON };
})();
