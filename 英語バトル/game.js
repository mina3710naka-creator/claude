/* ==========================================================================
   英語バトル EIGO QUEST - ゲーム本体 (game.js)
   ========================================================================== */
(function () {
  'use strict';

  var L = window.EigoLib;
  var JL = window.JaLib;
  var WORDS = window.EigoWords;
  var QUESTIONS = window.EigoQuestions;
  var READING = window.EigoReading;

  /* ---------------- ユーティリティ ---------------- */
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickN(arr, n) {
    var pool = arr.slice(), out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }
  function shuffle(arr) { return pickN(arr, arr.length); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function normalize(s) {
    return (s || '').toLowerCase().replace(/[.,!?'"]/g, '').replace(/\s+/g, ' ').trim();
  }
  function normalizeJa(s) {
    return (s || '').replace(/[。、\s]/g, '').trim();
  }
  var CHOICE_LABELS = ['ア', 'イ', 'ウ', 'エ'];

  /* ---------------- localStorage 統計 ---------------- */
  var STORAGE_KEY = 'eigo_quest_stats_v1';
  function loadStats() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { totalAnswered: 0, totalCorrect: 0, bestStreak: 0, plays: 0 };
    } catch (e) { return { totalAnswered: 0, totalCorrect: 0, bestStreak: 0, plays: 0 }; }
  }
  function saveStats(s) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  }
  var stats = loadStats();

  /* ---------------- 単語クイズ生成 ---------------- */
  var WORD_POOL = WORDS.filter(function (w) { return w.pos !== 'num' && w.ja && w.en; });
  function jaFirst(w) { return w.ja.split('、')[0]; }
  function generateWordQuestion(levelWords) {
    var pool = levelWords && levelWords.length ? levelWords : WORD_POOL;
    var w = pick(pool);
    var dir = Math.random() < 0.5 ? 'en2ja' : 'ja2en';
    var sameCat = WORD_POOL.filter(function (x) { return x.cat === w.cat && x.en !== w.en; });
    var distractorPool = sameCat.length >= 3 ? sameCat : WORD_POOL.filter(function (x) { return x.en !== w.en; });
    var distractors = pickN(distractorPool, 3);
    if (dir === 'en2ja') {
      var choices = shuffle([jaFirst(w)].concat(distractors.map(jaFirst)));
      return {
        kind: 'word', dir: dir, prompt: w.en, answer: jaFirst(w), choices: choices,
        sub: w.pos === 'v' ? '(動詞)' : w.pos === 'adj' ? '(形容詞)' : ''
      };
    }
    var choicesEn = shuffle([w.en].concat(distractors.map(function (x) { return x.en; })));
    return { kind: 'word', dir: dir, prompt: jaFirst(w), answer: w.en, choices: choicesEn, sub: '' };
  }

  /* ---------------- 文法クイズ整形 ---------------- */
  function grammarToFillBlank(q) {
    var display = q.tokensEn.map(function (t, i) { return i === q.blankIndex ? '〇〇〇' : t; });
    return { kind: 'fill', prompt: L.joinSentence(display, q.form === 'question' ? '?' : '.'), answer: q.answer, ja: q.ja, full: q.full, unitName: q.unitName };
  }
  function grammarToChoice(q) {
    var display = q.tokensEn.map(function (t, i) { return i === q.blankIndex ? '〇〇〇' : t; });
    /* distractors が重複除去で2個未満になることがある(read等、原形/過去形/
       過去分詞形が同じ綴りの動詞)。その場合はダミーの "-" で水増しせず、
       実際にある選択肢だけを表示する。 */
    var choices = shuffle([q.answer].concat(q.distractors.slice(0, 3)));
    return { kind: 'choice', prompt: L.joinSentence(display, q.form === 'question' ? '?' : '.'), answer: q.answer, choices: choices, ja: q.ja, full: q.full, unitName: q.unitName };
  }
  function grammarToCompose(q) {
    return { kind: 'compose', direction: 'en', prompt: q.ja, answer: q.full, unitName: q.unitName };
  }
  function grammarToTranslateJa(q) {
    return { kind: 'compose', direction: 'ja', prompt: q.full, answer: q.ja, unitName: q.unitName };
  }

  /* ---------------- ゲーム状態 ---------------- */
  var STATE = {
    mode: null, level: null, total: 10, index: 0, score: 0, streak: 0, bestStreakSession: 0,
    items: [], wrongList: [], current: null, readingPassage: null, readingQIndex: 0
  };

  /* ---------------- DOM ルート ---------------- */
  var root = document.getElementById('app');

  function render(view) { root.innerHTML = ''; root.appendChild(view); }

  /* ================= ホーム画面 ================= */
  var MODES = [
    { id: 'word', label: '単語クイズ', desc: '2500語以上の単語を選択式で学べる', icon: '📚' },
    { id: 'fill', label: '穴埋め問題', desc: '文法パターンの穴を埋めよう', icon: '✏️' },
    { id: 'choice', label: '記号選択問題', desc: '4選肢から正しい語を選ぶ', icon: '🔤' },
    { id: 'compose', label: '英作文', desc: '日本語を見て英文を作る', icon: '📝' },
    { id: 'jtranslate', label: '和訳', desc: '英文を日本語に訳す', icon: '🇯🇵' },
    { id: 'etranslate', label: '英訳', desc: '日本語を英文に訳す', icon: '🇬🇧' },
    { id: 'reading', label: '長文読解', desc: 'オリジナル英文を読んで設問に答える', icon: '📖' },
    { id: 'mix', label: 'ランダム総合', desc: 'すべての出題形式をランダムに', icon: '🎲' }
  ];

  function homeScreen() {
    var wrap = el('div', 'screen home');
    var header = el('div', 'header');
    header.appendChild(el('h1', 'title', '英語バトル <span class="accent">EIGO QUEST</span>'));
    header.appendChild(el('p', 'subtitle', '中2・中3向け 高校受験対応 · 単語約2500 × 文法パターン2000以上'));
    wrap.appendChild(header);

    var statBar = el('div', 'stat-bar');
    statBar.appendChild(statChip('累計回答', stats.totalAnswered + '問'));
    statBar.appendChild(statChip('正答率', stats.totalAnswered ? Math.round(stats.totalCorrect / stats.totalAnswered * 100) + '%' : '--'));
    statBar.appendChild(statChip('最高連続正解', stats.bestStreak + '問'));
    wrap.appendChild(statBar);

    var grid = el('div', 'mode-grid');
    MODES.forEach(function (m) {
      var card = el('button', 'mode-card');
      card.innerHTML = '<span class="mode-icon">' + m.icon + '</span><span class="mode-label">' + m.label + '</span><span class="mode-desc">' + m.desc + '</span>';
      card.addEventListener('click', function () { openSetup(m.id); });
      grid.appendChild(card);
    });
    wrap.appendChild(grid);

    var footer = el('div', 'home-footer');
    var unitCount = {};
    QUESTIONS.forEach(function (q) { unitCount[q.unitId] = 1; });
    footer.innerHTML = '文法ユニット ' + Object.keys(unitCount).length + '種、厳選・検証済みの文法問題を' + QUESTIONS.length + '問収録しています。';
    wrap.appendChild(footer);
    return wrap;
  }
  function statChip(label, value) {
    var c = el('div', 'stat-chip');
    c.innerHTML = '<span class="stat-value">' + value + '</span><span class="stat-label">' + label + '</span>';
    return c;
  }

  /* ================= セットアップ画面 ================= */
  function openSetup(modeId) {
    STATE.mode = modeId;
    var wrap = el('div', 'screen setup');
    var modeInfo = MODES.filter(function (m) { return m.id === modeId; })[0];
    wrap.appendChild(el('h2', 'setup-title', modeInfo.icon + ' ' + modeInfo.label));
    wrap.appendChild(el('p', 'setup-desc', modeInfo.desc));

    if (modeId !== 'reading') {
      var levelBox = el('div', 'option-box');
      levelBox.appendChild(el('div', 'option-label', '難易度'));
      var levelRow = el('div', 'option-row');
      var levels = [{ id: null, label: 'すべて' }, { id: 1, label: '基本(中2)' }, { id: 2, label: '標準(中2〜3)' }, { id: 3, label: '発展(中3〜入試)' }];
      var selectedLevel = null;
      levels.forEach(function (lv) {
        var b = el('button', 'chip-btn' + (lv.id === selectedLevel ? ' active' : ''), lv.label);
        b.addEventListener('click', function () {
          selectedLevel = lv.id;
          Array.prototype.forEach.call(levelRow.children, function (c) { c.classList.remove('active'); });
          b.classList.add('active');
        });
        if (lv.id === null) b.classList.add('active');
        levelRow.appendChild(b);
      });
      levelBox.appendChild(levelRow);
      wrap.appendChild(levelBox);

      var countBox = el('div', 'option-box');
      countBox.appendChild(el('div', 'option-label', '問題数'));
      var countRow = el('div', 'option-row');
      var counts = [5, 10, 20];
      var selectedCount = 10;
      counts.forEach(function (c0) {
        var b = el('button', 'chip-btn' + (c0 === 10 ? ' active' : ''), c0 + '問');
        b.addEventListener('click', function () {
          selectedCount = c0;
          Array.prototype.forEach.call(countRow.children, function (cc) { cc.classList.remove('active'); });
          b.classList.add('active');
        });
        countRow.appendChild(b);
      });
      countBox.appendChild(countRow);
      wrap.appendChild(countBox);

      var startBtn = el('button', 'primary-btn', 'スタート！');
      startBtn.addEventListener('click', function () { startQuiz(modeId, selectedLevel, selectedCount); });
      wrap.appendChild(startBtn);
    } else {
      var list = el('div', 'passage-list');
      READING.PASSAGES.forEach(function (p) {
        var card = el('button', 'passage-card');
        card.innerHTML = '<span class="passage-title">' + p.title + '</span><span class="passage-titleja">' + p.titleJa + '</span><span class="passage-level">Lv.' + p.level + '</span>';
        card.addEventListener('click', function () { startReading(p); });
        list.appendChild(card);
      });
      wrap.appendChild(list);
    }
    var backBtn = el('button', 'link-btn', '← モード選択に戻る');
    backBtn.addEventListener('click', function () { render(homeScreen()); });
    wrap.appendChild(backBtn);
    render(wrap);
  }

  /* ================= クイズ開始 =================
     文法問題は questions.js に事前生成・検証済みの固定データとして
     持たせてあり、プレイ中に単語をランダムに組み合わせて文を作ることはしない。
     ここではその固定プールから出題形式(穴埋め/選択/英作文/和訳)に整形するだけ。 */
  function applyKind(kind, q) {
    if (kind === 'fill') return grammarToFillBlank(q);
    if (kind === 'choice') return grammarToChoice(q);
    if (kind === 'compose') return grammarToCompose(q);
    if (kind === 'jtranslate') return grammarToTranslateJa(q);
    if (kind === 'etranslate') return grammarToCompose(q);
    return grammarToFillBlank(q);
  }
  function questionPool(level) {
    var pool = level ? QUESTIONS.filter(function (q) { return q.level === level; }) : QUESTIONS;
    return pool.length ? pool : QUESTIONS;
  }
  /* 同じ問題プールから count 問選ぶ。プールが十分あれば重複なしで選ぶ。 */
  function pickQuestions(level, count) {
    var pool = questionPool(level);
    var picked = pickN(pool, Math.min(count, pool.length));
    while (picked.length < count) picked.push(pick(pool));
    return picked;
  }

  function startQuiz(mode, level, count) {
    STATE.total = count; STATE.index = 0; STATE.score = 0; STATE.streak = 0; STATE.bestStreakSession = 0; STATE.wrongList = [];
    STATE.items = [];
    if (mode === 'word') {
      for (var i = 0; i < count; i++) STATE.items.push(generateWordQuestion());
    } else if (mode === 'mix') {
      var kinds = ['word', 'fill', 'choice', 'compose', 'jtranslate', 'etranslate'];
      var grammarQueue = shuffle(questionPool(level));
      var gi = 0;
      for (var j = 0; j < count; j++) {
        var k = pick(kinds);
        if (k === 'word') { STATE.items.push(generateWordQuestion()); continue; }
        var q = grammarQueue[gi % grammarQueue.length]; gi++;
        STATE.items.push(applyKind(k, q));
      }
    } else {
      STATE.items = pickQuestions(level, count).map(function (q) { return applyKind(mode, q); });
    }
    showQuestion();
  }

  function progressBar() {
    var wrap = el('div', 'progress-wrap');
    var bar = el('div', 'progress-bar');
    var fill = el('div', 'progress-fill');
    fill.style.width = Math.round((STATE.index) / STATE.total * 100) + '%';
    bar.appendChild(fill);
    wrap.appendChild(bar);
    wrap.appendChild(el('div', 'progress-text', (STATE.index + 1) + ' / ' + STATE.total + '　スコア: ' + STATE.score + '　🔥' + STATE.streak));
    return wrap;
  }

  function showQuestion() {
    if (STATE.index >= STATE.total) { showResult(); return; }
    var item = STATE.items[STATE.index];
    STATE.current = item;
    var wrap = el('div', 'screen quiz');
    wrap.appendChild(progressBar());

    if (item.kind === 'word') {
      wrap.appendChild(el('div', 'q-tag', item.dir === 'en2ja' ? 'この英単語の意味は？' : 'この日本語の英単語は？'));
      wrap.appendChild(el('div', 'q-main', item.prompt + (item.sub ? ' <span class="q-sub">' + item.sub + '</span>' : '')));
      var choiceWrap = el('div', 'choice-grid');
      item.choices.forEach(function (c, i) {
        var b = el('button', 'choice-btn');
        b.innerHTML = '<span class="choice-label">' + CHOICE_LABELS[i] + '</span>' + c;
        b.addEventListener('click', function () { answerChoice(c === item.answer, b, choiceWrap, item.answer); });
        choiceWrap.appendChild(b);
      });
      wrap.appendChild(choiceWrap);
    } else if (item.kind === 'choice') {
      wrap.appendChild(el('div', 'q-tag', '空所に入る語を選びなさい'));
      wrap.appendChild(el('div', 'q-main', esc(item.prompt)));
      var choiceWrap2 = el('div', 'choice-grid');
      item.choices.forEach(function (c, i) {
        var b = el('button', 'choice-btn');
        b.innerHTML = '<span class="choice-label">' + CHOICE_LABELS[i] + '</span>' + esc(c);
        b.addEventListener('click', function () { answerChoiceGrammar(c === item.answer, b, choiceWrap2, item); });
        choiceWrap2.appendChild(b);
      });
      wrap.appendChild(choiceWrap2);
    } else if (item.kind === 'fill') {
      wrap.appendChild(el('div', 'q-tag', '〇〇〇 に入る語を入力してください'));
      wrap.appendChild(el('div', 'q-main', esc(item.prompt)));
      appendTextAnswer(wrap, function (val) {
        var ok = normalize(val) === normalize(item.answer);
        return ok;
      }, item);
    } else if (item.kind === 'compose') {
      var isEn = item.direction === 'en';
      wrap.appendChild(el('div', 'q-tag', isEn ? '次の日本語を英文にしてください' : '次の英文を日本語にしてください'));
      wrap.appendChild(el('div', 'q-main jp', esc(item.prompt)));
      appendTextAnswer(wrap, function (val) {
        if (isEn) return normalize(val) === normalize(item.answer);
        return normalizeJa(val) === normalizeJa(item.answer);
      }, item);
    }
    render(wrap);
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  function appendTextAnswer(wrap, checkFn, item) {
    var inputRow = el('div', 'input-row');
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'text-input';
    input.autocomplete = 'off';
    input.placeholder = 'ここに入力...';
    var submitBtn = el('button', 'primary-btn small', '回答する');
    var handled = false;
    function submit() {
      if (handled) return; handled = true;
      var val = input.value;
      var auto = checkFn(val);
      showFeedback(wrap, auto, item, val, true);
    }
    submitBtn.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    inputRow.appendChild(input);
    inputRow.appendChild(submitBtn);
    wrap.appendChild(inputRow);
    setTimeout(function () { input.focus(); }, 50);
  }

  function answerChoice(correct, btn, choiceWrap, answer) {
    Array.prototype.forEach.call(choiceWrap.children, function (b) { b.disabled = true; if (b.textContent.indexOf(answer) !== -1) b.classList.add('correct'); });
    if (!correct) btn.classList.add('wrong');
    registerResult(correct, STATE.current, null);
    appendNextButton(choiceWrap.parentNode);
  }
  function answerChoiceGrammar(correct, btn, choiceWrap, item) {
    Array.prototype.forEach.call(choiceWrap.children, function (b) { b.disabled = true; if (b.textContent.replace(/^[アイウエ]/, '') === item.answer) b.classList.add('correct'); });
    if (!correct) btn.classList.add('wrong');
    registerResult(correct, item, null);
    var box = el('div', 'reveal-box');
    box.innerHTML = '<div class="reveal-en">' + esc(item.full) + '</div><div class="reveal-ja">' + esc(item.ja) + '</div>' + (item.unitName ? '<div class="reveal-unit">文法: ' + esc(item.unitName) + '</div>' : '');
    choiceWrap.parentNode.appendChild(box);
    appendNextButton(choiceWrap.parentNode);
  }

  function showFeedback(wrap, correct, item, userVal, showReveal) {
    var box = el('div', correct ? 'reveal-box ok' : 'reveal-box ng');
    var head = correct ? '✅ 正解！' : '❌ 不正解';
    var body = '';
    if (item.kind === 'fill') {
      body = '<div class="reveal-en">正解: ' + esc(item.answer) + '</div><div class="reveal-full">' + esc(item.full) + '</div><div class="reveal-ja">' + esc(item.ja) + '</div>';
    } else if (item.kind === 'compose') {
      body = '<div class="reveal-en">模範解答：' + esc(item.answer) + '</div>';
    }
    box.innerHTML = '<div class="reveal-head">' + head + '</div>' + body + (item.unitName ? '<div class="reveal-unit">文法: ' + esc(item.unitName) + '</div>' : '');

    if (item.kind === 'compose' && !correct) {
      var selfRow = el('div', 'self-grade-row');
      selfRow.innerHTML = '<span>意味が合っていれば正解にしてOK：</span>';
      var yesBtn = el('button', 'chip-btn', '正解にする');
      var noBtn = el('button', 'chip-btn active', '不正解のまま');
      yesBtn.addEventListener('click', function () {
        if (STATE.selfGraded) return; STATE.selfGraded = true;
        STATE.score++; stats.totalCorrect++; saveStats(stats);
        box.classList.remove('ng'); box.classList.add('ok');
        yesBtn.disabled = true; noBtn.disabled = true;
      });
      noBtn.addEventListener('click', function () { yesBtn.disabled = true; noBtn.disabled = true; });
      selfRow.appendChild(yesBtn); selfRow.appendChild(noBtn);
      box.appendChild(selfRow);
    }

    registerResult(correct, item, userVal);
    wrap.appendChild(box);
    appendNextButton(wrap);
  }

  function registerResult(correct, item, userVal) {
    STATE.selfGraded = false;
    stats.totalAnswered++;
    if (correct) {
      STATE.score++; STATE.streak++; stats.totalCorrect++;
      if (STATE.streak > STATE.bestStreakSession) STATE.bestStreakSession = STATE.streak;
      if (STATE.streak > stats.bestStreak) stats.bestStreak = STATE.streak;
    } else {
      STATE.streak = 0;
      STATE.wrongList.push({ item: item, userVal: userVal });
    }
    saveStats(stats);
  }

  function appendNextButton(wrap) {
    var btn = el('button', 'primary-btn', STATE.index + 1 >= STATE.total ? '結果を見る' : '次へ →');
    btn.addEventListener('click', function () { STATE.index++; showQuestion(); });
    wrap.appendChild(btn);
    setTimeout(function () { btn.focus(); }, 50);
  }

  /* ================= 長文読解 ================= */
  function startReading(passage) {
    STATE.readingPassage = passage;
    STATE.readingQIndex = 0;
    STATE.readingScore = 0;
    showReadingQuestion();
  }
  function showReadingQuestion() {
    var p = STATE.readingPassage;
    var wrap = el('div', 'screen reading');
    wrap.appendChild(el('h2', 'setup-title', '📖 ' + p.title));
    wrap.appendChild(el('div', 'passage-body', p.body.split('\n').map(function (para) { return '<p>' + esc(para) + '</p>'; }).join('')));

    if (STATE.readingQIndex >= p.questions.length) {
      var doneBox = el('div', 'reveal-box ok');
      doneBox.innerHTML = '<div class="reveal-head">読解問題完了！</div><div class="reveal-en">スコア: ' + STATE.readingScore + ' / ' + p.questions.length + '</div>';
      wrap.appendChild(doneBox);
      var backBtn = el('button', 'primary-btn', '長文一覧に戻る');
      backBtn.addEventListener('click', function () { openSetup('reading'); });
      wrap.appendChild(backBtn);
      render(wrap); return;
    }

    var q = p.questions[STATE.readingQIndex];
    wrap.appendChild(el('div', 'q-tag', '設問 ' + (STATE.readingQIndex + 1) + ' / ' + p.questions.length));
    wrap.appendChild(el('div', 'q-main', esc(q.q)));

    if (q.type === 'mc') {
      var cw = el('div', 'choice-grid');
      q.choices.forEach(function (c, i) {
        var b = el('button', 'choice-btn');
        b.innerHTML = '<span class="choice-label">' + CHOICE_LABELS[i] + '</span>' + esc(c);
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(cw.children, function (bb, idx) { bb.disabled = true; if (idx === q.answer) bb.classList.add('correct'); });
          var correct = i === q.answer;
          if (!correct) b.classList.add('wrong');
          if (correct) STATE.readingScore++;
          appendNextReadingButton(wrap);
        });
        cw.appendChild(b);
      });
      wrap.appendChild(cw);
    } else if (q.type === 'tf') {
      var cw2 = el('div', 'choice-grid two-col');
      [['正（True）', true], ['誤（False）', false]].forEach(function (pair) {
        var b = el('button', 'choice-btn', pair[0]);
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(cw2.children, function (bb) { bb.disabled = true; });
          var correct = pair[1] === q.answer;
          if (correct) b.classList.add('correct'); else b.classList.add('wrong');
          if (correct) STATE.readingScore++;
          appendNextReadingButton(wrap);
        });
        cw2.appendChild(b);
      });
      wrap.appendChild(cw2);
    } else if (q.type === 'short') {
      appendTextAnswer(wrap, function (val) {
        var nv = normalizeJa(val);
        var ok = q.accept.some(function (a) { return normalizeJa(a) === nv || nv.indexOf(normalizeJa(a)) !== -1; });
        return ok;
      }, { kind: 'reading-short', answer: q.accept[0] });
    }
    render(wrap);
  }
  function appendNextReadingButton(wrap) {
    var btn = el('button', 'primary-btn', '次の設問 →');
    btn.addEventListener('click', function () { STATE.readingQIndex++; showReadingQuestion(); });
    wrap.appendChild(btn);
  }

  /* ---- 長文読解の記述式は appendTextAnswer 経由で showFeedback を呼ぶため、
     読解専用のフィードバック処理に差し替える ---- */
  var originalShowFeedback = showFeedback;
  showFeedback = function (wrap, correct, item, userVal, showReveal) {
    if (item.kind === 'reading-short') {
      var box = el('div', correct ? 'reveal-box ok' : 'reveal-box ng');
      box.innerHTML = '<div class="reveal-head">' + (correct ? '✅ 正解！' : '❌ 惜しい') + '</div><div class="reveal-en">解答例: ' + esc(item.answer) + '</div>';
      if (correct) STATE.readingScore++;
      wrap.appendChild(box);
      appendNextReadingButton(wrap);
      return;
    }
    originalShowFeedback(wrap, correct, item, userVal, showReveal);
  };

  /* ================= 結果画面 ================= */
  function showResult() {
    stats.plays++; saveStats(stats);
    var wrap = el('div', 'screen result');
    wrap.appendChild(el('h2', 'setup-title', '🏁 結果'));
    var pct = Math.round(STATE.score / STATE.total * 100);
    var big = el('div', 'result-score');
    big.innerHTML = STATE.score + ' <span class="result-total">/ ' + STATE.total + '</span>';
    wrap.appendChild(big);
    wrap.appendChild(el('div', 'result-pct', '正答率 ' + pct + '%　最大連続正解 ' + STATE.bestStreakSession));

    if (STATE.wrongList.length) {
      wrap.appendChild(el('div', 'option-label', '見直しリスト'));
      var list = el('div', 'wrong-list');
      STATE.wrongList.forEach(function (w) {
        var row = el('div', 'wrong-item');
        var item = w.item;
        if (item.kind === 'word') {
          row.innerHTML = '<div class="reveal-en">' + esc(item.prompt) + ' → ' + esc(item.answer) + '</div>';
        } else if (item.full) {
          row.innerHTML = '<div class="reveal-en">' + esc(item.full) + '</div><div class="reveal-ja">' + esc(item.ja || '') + '</div>';
        } else {
          row.innerHTML = '<div class="reveal-en">' + esc(item.prompt || '') + ' → ' + esc(item.answer || '') + '</div>';
        }
        list.appendChild(row);
      });
      wrap.appendChild(list);
    }

    var retryBtn = el('button', 'primary-btn', 'もう一度 🔁');
    retryBtn.addEventListener('click', function () { openSetup(STATE.mode); });
    wrap.appendChild(retryBtn);
    var homeBtn = el('button', 'link-btn', 'モード選択に戻る');
    homeBtn.addEventListener('click', function () { render(homeScreen()); });
    wrap.appendChild(homeBtn);
    render(wrap);
  }

  /* ================= 起動 ================= */
  render(homeScreen());
})();
