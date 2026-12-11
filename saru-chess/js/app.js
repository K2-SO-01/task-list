// 画面の切り替えと進み具合の保存
(function () {
  const KEY = 'saruchess.v1';
  const PLAN = [
    { no: 1, short: 'ルール' },
    { no: 2, short: '序盤の型' },
    { no: 3, short: '罠' },
    { no: 4, short: '戦術' },
    { no: 5, short: '勝ち切る' },
    { no: 6, short: '実戦' },
  ];

  // ---- 保存 ----
  let saved = { done: {} };
  try { saved = JSON.parse(localStorage.getItem(KEY)) || saved; } catch (e) { /* 保存できない環境でも動かす */ }
  if (!saved.done) saved.done = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* noop */ } };

  const $ = (id) => document.getElementById(id);
  const chapters = window.CHAPTERS;
  const chapterDone = (ch) => ch.lessons.filter((l) => saved.done[l.id]).length;
  const chapterOf = (lessonId) => chapters.find((c) => c.lessons.some((l) => l.id === lessonId));

  // 今やるべきレッスン
  function nextLesson() {
    for (const ch of chapters) for (const l of ch.lessons) if (!saved.done[l.id]) return l;
    return null;
  }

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
        const st = saved.done[l.id] ? 'done' : cur && cur.id === l.id ? 'now' : '';
        return `<li><button class="lesson ${st}" data-id="${l.id}"><span class="mark"></span><span class="lt">${i + 1}. ${l.title}</span><span class="ld">${l.desc}</span></button></li>`;
      }).join('');
      return `<section class="chap"><h2><span class="cno">${ch.no}</span>${ch.title}<span class="count">${d}/${ch.lessons.length}</span></h2>
        <div class="bar"><i style="width:${(d / ch.lessons.length) * 100}%"></i></div><ol class="lessons">${items}</ol></section>`;
    }).join('');
    document.querySelectorAll('.lesson').forEach((b) => { b.onclick = () => openLesson(b.dataset.id); });
    show('home');
  }

  function show(view) {
    $('home').hidden = view !== 'home';
    $('play').hidden = view !== 'play';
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

  function openLesson(id) {
    const ch = chapterOf(id);
    const lesson = ch.lessons.find((l) => l.id === id);
    $('done-panel').hidden = true;
    $('panel-main').hidden = false;
    $('ltitle').textContent = `${ch.no}-${ch.lessons.indexOf(lesson) + 1} ${lesson.title}`;
    show('play');
    runner.start(lesson);
  }

  function finishLesson(lesson) {
    saved.done[lesson.id] = true;
    save();
    renderRoad();
    const nx = nextLesson();
    $('panel-main').hidden = true;
    $('done-panel').hidden = false;
    $('done-msg').textContent = `「${lesson.title}」クリア！`;
    $('done-next').hidden = !nx;
    if (nx) {
      $('done-next').textContent = `次へ：${nx.title}`;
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
  $('wipe-yes').onclick = () => { saved = { done: {} }; save(); $('wipe-confirm').hidden = true; renderHome(); };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !$('next').hidden && !$('play').hidden) runner.next();
  });

  window.SaruDebug = { runner, openLesson, saved: () => saved };
  renderHome();
})();
