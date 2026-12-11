猿でも勝てるチェス
==================
index.html をブラウザで開くだけで遊べます（ネット接続なしでもOK）。
進み具合はブラウザに保存されます。

フォルダ構成
  index.html          画面
  css/                見た目（pieces.css は駒の絵）
  js/board.js         盤の表示と操作
  js/mini.js          「★を取れ」練習用のミニルール
  js/runner.js        レッスンの進行
  js/app.js           メニューと進み具合の保存
  js/engine.js        Stockfish（AI）の窓口
  js/game.js          第6章 実戦モード
  js/lessons/         各章の問題データ
  js/vendor/          chess.js（ルール判定）／stockfish-wasm.js（AI・速い版）／stockfish-asm.js（AI・予備）
  js/sound.js         効果音

素材
  駒の絵: Colin M.L. Burnett (CC BY-SA 3.0)
  chess.js: Jeff Hlywa (BSD-2-Clause)
  Stockfish.js 19 (asm版): GPLv3（js/vendor/stockfish-LICENSE.txt）
