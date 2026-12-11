// 画面の切り替えと進み具合の保存
(function () {
  // ---- 保存（storage.js） ----
  const save = () => Store.save();

  const $ = (id) => document.getElementById(id);
  const chapters = window.CHAPTERS.slice().sort((a, b) => a.no - b.no);
  const PLAN = chapters.map((c) => ({ no: c.no, short: c.short }));
  const chapterDone = (ch) => ch.lessons.filter((l) => Store.data.done[l.id]).length;
  const chapterOf = (lessonId) => chapters.find((c) => c.lessons.some((l) => l.id === lessonId));

  const ORDER = chapters.flatMap((c) => c.lessons);
  const firstUndone = () => ORDER.find((l) => !Store.data.done[l.id]) || null;
  // あるレッスンのすぐ次（順番どおり）
  const after = (id) => ORDER[ORDER.findIndex((l) => l.id === id) + 1] || null;
  // 今やるべきレッスン：最後にクリアしたレッスンの次。なければ、まだやってない最初のレッスン
  function nextLesson() {
    const last = Store.data.last;
    const nx = last && after(last.id);
    if (nx && ORDER.some((l) => !Store.data.done[l.id])) return nx;
    return firstUndone();
  }
  const markLast = (id) => { Store.data.last = { id, t: Date.now() }; };

  // ---- 上部の進み具合バー ----
  function renderRoad() {
    const cur = nextLesson();
    const curCh = cur ? chapterOf(cur.id).no : 99;
    $('road').innerHTML = PLAN.map((p) => {
      const ch = chapters.find((c) => c.no === p.no);
      let state = 'locked';
      let sub = '準備中';
      if (ch) {
        const d = chapterDone(ch);
        sub = `${d}/${ch.lessons.length}`;
        state = d === ch.lessons.length ? 'clear' : p.no === curCh ? 'now' : 'open';
      }
      return `<li class="${state}"><span class="no">${p.no}</span><span class="nm">${p.short}</span><span class="sub">${sub}</span></li>`;
    }).join('');
  }

  // ---- ホーム ----
  function renderHome() {
    renderRoad();
    const cur = nextLesson();
    $('continue').innerHTML = cur
      ? `<button class="btn big" id="go-next">続きから：${chapterOf(cur.id).title}「${cur.title}」</button>`
      : '<p class="allclear">今ある練習は全部クリア！次の章をお楽しみに。</p>';
    if (cur) $('go-next').onclick = () => openLesson(cur.id);

    $('chapters').innerHTML = PLAN.map((p) => {
      const ch = chapters.find((c) => c.no === p.no);
      if (!ch) {
        return `<section class="chap locked"><h2><span class="cno">${p.no}</span>${p.short}</h2><p class="soon">準備中</p></section>`;
      }
      const d = chapterDone(ch);
      const items = ch.lessons.map((l, i) => {
        const st = Store.data.done[l.id] ? 'done' : cur && cur.id === l.id ? 'now' : '';
        let desc = l.desc;
        if (l.kind === 'game') {
          const st2 = Store.data.games[l.level];
          if (st2) desc += `（${st2.w}勝${st2.l}敗${st2.d ? st2.d + '分' : ''}）`;
        }
        return `<li><button class="lesson ${st}" data-id="${l.id}"><span class="mark"></span><span class="lt">${i + 1}. ${l.title}</span><span class="ld">${desc}</span></button></li>`;
      }).join('');
      return `<section class="chap"><h2><span class="cno">${ch.no}</span>${ch.title}<span class="count">${d}/${ch.lessons.length}</span></h2>
        <div class="bar"><i style="width:${(d / ch.lessons.length) * 100}%"></i></div><ol class="lessons">${items}</ol></section>`;
    }).join('');
    document.querySelectorAll('.lesson').forEach((b) => { b.onclick = () => openLesson(b.dataset.id); });
    renderSave();
    show('home');
  }

  function show(view) {
    $('home').hidden = view !== 'home';
    $('play').hidden = view !== 'play';
    $('game').hidden = view !== 'game';
    document.body.classList.toggle('in-play', view !== 'home');
    window.scrollTo(0, 0);
  }

  // ---- レッスン画面 ----
  const board = new Board($('board'));
  const ui = {
    setText: (t) => { $('instr').innerHTML = t.replace(/\n/g, '<br>'); },
    setFeedback: (t, kind) => { const f = $('feedback'); f.textContent = t; f.className = 'feedback ' + (kind || ''); },
    setDots: (n, i) => { $('dots').innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join(''); },
    showNext: (on) => { $('next').hidden = !on; },
    showHint: (on) => { $('hint').hidden = !on; $('reset').hidden = !on; },
    onLessonDone: (lesson) => finishLesson(lesson),
  };
  const runner = new Runner(board, ui);

  // ---- 実戦 ----
  const game = new Game((level, result) => {
    const st = Store.data.games[level] || (Store.data.games[level] = { w: 0, l: 0, d: 0 });
    st[{ win: 'w', lose: 'l', draw: 'd' }[result]]++;
    if (result === 'win') {
      const gl = chapters.find((c) => c.id === 'play').lessons;
      gl.forEach((l) => { if (l.level <= level) Store.data.done[l.id] = true; });
      const me = gl.find((l) => l.level === level);
      if (me) markLast(me.id);
    }
    save();
    renderRoad();
  });
  function openGame(level) {
    show('game');
    game.showSetup(level);
  }
  $('g-back').onclick = () => { game.gen++; clearTimeout(game.pending); renderHome(); };

  function openLesson(id) {
    const ch = chapterOf(id);
    const lesson = ch.lessons.find((l) => l.id === id);
    if (lesson.kind === 'game') { openGame(lesson.level); return; }
    $('done-panel').hidden = true;
    $('panel-main').hidden = false;
    $('ltitle').textContent = `${ch.no}-${ch.lessons.indexOf(lesson) + 1} ${lesson.title}`;
    show('play');
    runner.start(lesson);
  }

  function finishLesson(lesson) {
    if (window.Sound) Sound.play('clear');
    Store.data.done[lesson.id] = true;
    markLast(lesson.id);
    save();
    renderRoad();
    // 今やったレッスンのすぐ次へ。最後まで来たら、飛ばしたレッスンへ
    const nx = after(lesson.id) || firstUndone();
    $('panel-main').hidden = true;
    $('done-panel').hidden = false;
    $('done-msg').textContent = `「${lesson.title}」クリア！`;
    $('done-next').hidden = !nx;
    if (nx) {
      const nch = chapterOf(nx.id);
      $('done-next').textContent = nch.no !== chapterOf(lesson.id).no ? `第${nch.no}章「${nch.title}」へ進む` : `次へ：${nx.title}`;
      $('done-next').onclick = () => openLesson(nx.id);
    }
  }

  $('next').onclick = () => runner.next();
  $('hint').onclick = () => runner.hint();
  $('reset').onclick = () => runner.reset();
  $('back').onclick = () => { runner.clearTimers(); renderHome(); };
  $('done-home').onclick = () => renderHome();
  $('wipe').onclick = () => { $('wipe-confirm').hidden = false; };
  $('wipe-no').onclick = () => { $('wipe-confirm').hidden = true; };
  $('wipe-yes').onclick = () => { Store.reset(); $('wipe-confirm').hidden = true; renderHome(); };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !$('next').hidden && !$('play').hidden) runner.next();
  });

  // ---- セーブ欄 ----
  function renderSave() {
    const st = { connecting: 'クラウドに接続中…', on: 'この端末＋あなたのClaudeアカウントに自動保存中。別の端末や、この端末の記録が消えても続きから遊べる。', off: 'この端末にだけ保存中。消えたときのために、下の「復活の呪文」をメモしておこう。' }[Store.cloud];
    $('save-status').textContent = st;
    $('save-status').className = 'save-status ' + Store.cloud;
    $('save-code').textContent = Store.code();
  }
  $('code-copy').onclick = () => {
    const t = Store.code();
    Promise.resolve().then(() => navigator.clipboard.writeText(t)).then(
      () => { $('code-msg').textContent = 'コピーした。メモ帳などに貼っておこう。'; },
      () => { $('code-msg').textContent = 'コピーできなかった。紙に書き写しておこう。'; });
  };
  $('code-form').onsubmit = (e) => {
    e.preventDefault();
    const n = Store.restore($('code-input').value);
    $('code-msg').textContent = n < 0 ? '呪文が違うみたい。もう一度確かめて。' : `復活！${n}レッスン分の記録を戻した。`;
    if (n >= 0) $('code-input').value = '';
  };
  Store.onChange(() => {
    renderRoad();
    if (!$('home').hidden) renderHome();
    else renderSave();
  });
  Store.connect();

  window.SaruDebug = { runner, game, openLesson, saved: () => Store.data };
  renderHome();
})();
