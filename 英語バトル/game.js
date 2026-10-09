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

  /* ---------------- 英作文・和訳・英訳の採点を広くする ----------------
     1つの正解文だけに一致を求めると、短縮形や言い換え・敬体/常体の違いで
     意味が合っていても不正解になってしまう。短縮形と元の形、よくある
     言い換えのペアを明記しておき、どちらで書いても同じ扱いにする。 */
  var EN_EQUIV_PAIRS = [
    ['do not', 'dont'], ['does not', 'doesnt'], ['did not', 'didnt'],
    ['is not', 'isnt'], ['are not', 'arent'], ['was not', 'wasnt'], ['were not', 'werent'],
    ['will not', 'wont'], ['would not', 'wouldnt'], ['can not', 'cant'], ['cannot', 'cant'],
    ['could not', 'couldnt'], ['should not', 'shouldnt'], ['must not', 'mustnt'],
    ['has not', 'hasnt'], ['have not', 'havent'], ['had not', 'hadnt'],
    ['let us', 'lets'], ['it is', 'its'], ['that is', 'thats'], ['there is', 'theres'],
    ['i am', 'im'], ['you are', 'youre'], ['he is', 'hes'], ['she is', 'shes'],
    ['they are', 'theyre'], ['i have', 'ive'], ['you have', 'youve'],
    ['we have', 'weve'], ['they have', 'theyve'], ['i would', 'id']
  ];
  function normalizeEnFlexible(s) {
    var t = normalize(s);
    EN_EQUIV_PAIRS.forEach(function (pair) { t = t.split(pair[0]).join(pair[1]); });
    return t.replace(/\s+/g, ' ').trim();
  }
  /* 和訳は、敬体/常体の違いや助詞のゆれで不正解にしないよう、
     比較のときだけ丁寧語の語尾と主な助詞を取り除いて判定する。 */
  var JA_POLITE_ENDINGS = ['でした', 'ました', 'ません', 'ます', 'です'];
  var JA_PARTICLES = ['は', 'が', 'を', 'に', 'で', 'と', 'も', 'の', 'へ', 'から', 'まで', 'より'];
  function normalizeJaFlexible(s) {
    var t = normalizeJa(s);
    JA_POLITE_ENDINGS.forEach(function (e) { t = t.split(e).join(''); });
    JA_PARTICLES.forEach(function (p) { t = t.split(p).join(''); });
    return t;
  }
  /* 完全一致、またはどちらかがもう片方を含んでいれば正解とする
     (言い回しが多少違っても、核となる内容が合っていれば正解にする)。 */
  function matchesFlexible(normFn, userVal, answerVal) {
    var u = normFn(userVal), a = normFn(answerVal);
    if (!u || !a) return false;
    return u === a || u.indexOf(a) !== -1 || a.indexOf(u) !== -1;
  }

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

  /* ---------------- 単語のヒント(表記・発音のコツ) ---------------- */
  var WORD_HINT_PATTERNS = [
    { re: /^kn/, tip: '最初の"k"は発音しません（例: know, knife）。' },
    { re: /^wr/, tip: '最初の"w"は発音しません（例: write, wrong）。' },
    { re: /mb$/, tip: '語尾の"b"は発音しません（例: climb, comb）。' },
    { re: /ough/, tip: '"ough"は単語によって発音が変わるので注意（though, enough, through など）。' },
    { re: /gh/, tip: '"gh"は発音しないことが多いつづりです（例: night, light）。' },
    { re: /tion$/, tip: '語尾の"-tion"は「ション」と読みます。' },
    { re: /sion$/, tip: '語尾の"-sion"は「ジョン」または「ション」と読みます。' }
  ];
  /* 「本当に難しい」語だけに反応するチェック(活用・複数形が不規則、
     または読み方に注意が必要なつづり)。該当しなければ null を返す。
     文法文中の難語を検出して文法のコツより優先表示するのに使う。 */
  function notableWordHint(w) {
    if (!w) return null;
    if (w.pos === 'v' && w.past) {
      return '"' + w.en + '"は不規則動詞。過去形は "' + w.past + '"、過去分詞は "' + (w.pp || w.past) + '"。';
    }
    if (w.plural && w.plural !== w.en + 's') {
      return '"' + w.en + '"の複数形は "' + w.plural + '"（不規則な変化なのでそのまま覚えよう）。';
    }
    for (var i = 0; i < WORD_HINT_PATTERNS.length; i++) {
      if (WORD_HINT_PATTERNS[i].re.test(w.en)) return '"' + w.en + '": ' + WORD_HINT_PATTERNS[i].tip;
    }
    return null;
  }
  function wordHint(w) {
    return notableWordHint(w) || 'つづり(' + w.en.length + '文字)をひとかたまりで覚えましょう。';
  }
  /* 文中の単語を英単語データベースと照合し、難しい語が含まれていれば
     その語のヒントを返す(文法パターンより優先させる)。 */
  var WORDS_BY_EN = {}, WORDS_BY_EN_LC = {};
  WORDS.forEach(function (w) {
    if (!WORDS_BY_EN[w.en]) WORDS_BY_EN[w.en] = w;
    var lc = w.en.toLowerCase();
    if (!WORDS_BY_EN_LC[lc]) WORDS_BY_EN_LC[lc] = w;
  });
  function lookupWord(raw) { return WORDS_BY_EN[raw] || WORDS_BY_EN_LC[raw.toLowerCase()]; }
  /* 文中にある「本当に難しい」単語をすべて拾い、重複を除いて返す
     (1語だけでなく、文中のすべての難語をヒントに含める)。 */
  function findDifficultWordHints(tokensEn) {
    var hints = [], seen = {};
    for (var i = 0; i < (tokensEn || []).length; i++) {
      var raw = (tokensEn[i] || '').replace(/[.,!?"]/g, '');
      var parts = raw.split(' ');
      for (var j = 0; j < parts.length; j++) {
        var part = parts[j].replace(/['’]s$/, '');
        var hint = notableWordHint(lookupWord(part));
        if (hint && !seen[hint]) { seen[hint] = true; hints.push(hint); }
      }
    }
    return hints;
  }

  function generateWordQuestion(levelWords) {
    var pool = levelWords && levelWords.length ? levelWords : WORD_POOL;
    var w = pick(pool);
    var dir = Math.random() < 0.5 ? 'en2ja' : 'ja2en';
    var sameCat = WORD_POOL.filter(function (x) { return x.cat === w.cat && x.en !== w.en; });
    var distractorPool = sameCat.length >= 3 ? sameCat : WORD_POOL.filter(function (x) { return x.en !== w.en; });
    var distractors = pickN(distractorPool, 3);
    var hint = wordHint(w);
    if (dir === 'en2ja') {
      var choices = shuffle([jaFirst(w)].concat(distractors.map(jaFirst)));
      return {
        kind: 'word', dir: dir, prompt: w.en, answer: jaFirst(w), choices: choices, hint: hint,
        sub: w.pos === 'v' ? '(動詞)' : w.pos === 'adj' ? '(形容詞)' : ''
      };
    }
    var choicesEn = shuffle([w.en].concat(distractors.map(function (x) { return x.en; })));
    return { kind: 'word', dir: dir, prompt: jaFirst(w), answer: w.en, choices: choicesEn, hint: hint, sub: '' };
  }

  /* ---------------- 文法のヒント(文法パターンごとのコツ) ---------------- */
  var UNIT_HINTS = {
    'be-present': 'am/is/areの使い分けに注意。I→am、He/She/It→is、You/We/They→are。否定文はbe動詞の後ろにnotを置くだけ。',
    'be-past': 'wasとwereの使い分け: I/He/She/It→was、You/We/They→were。',
    'gv-present': '3人称単数(He/She/It)が主語のときは動詞にsをつける。否定文・疑問文はdo/doesを使う。',
    'gv-past': '一般動詞の過去形は主語が何でも同じ形。否定文・疑問文はdidを使い、動詞は原形に戻す。',
    'present-prog': 'be動詞+動詞のing形で「今〜している最中」を表す。',
    'past-prog': 'was/were+動詞のing形で「そのとき〜していた」を表す。',
    'future-will': 'will+動詞の原形。主語が何でも形は変わらない。否定はwill notまたはwon’t。',
    'future-going': 'be going to+動詞の原形。be動詞は主語によってam/is/areを使い分ける。',
    'perfect-experience': 'have/has+過去分詞。once, twice, many times, beforeなど経験を表す語とセットで使う。',
    'perfect-result': 'have/has+過去分詞。already(肯定文)・just・yet(疑問文・否定文)とセットで覚える。',
    'perfect-continue': 'have/has+過去分詞。for(期間)・since(起点)と一緒に使い「ずっと〜している」を表す。',
    'perfect-prog': 'have/has been+動詞のing形。現在完了よりも動作が続いていることを強調する。',
    'past-perfect': 'had+過去分詞。過去のさらに前に起きたことを表す。beforeなどで2つの過去の出来事の順序をはっきりさせる。',
    'modal-can': 'can+動詞の原形で「〜できる」。否定はcan’t[cannot]。',
    'modal-could': 'could+動詞の原形で「〜できた」(canの過去形)。',
    'modal-may': 'may+動詞の原形で「〜してもよい」(許可)。否定may notは「〜してはいけない」。',
    'modal-might': 'might+動詞の原形で「〜かもしれない」(mayより控えめな推量)。',
    'modal-must': 'must+動詞の原形で「〜しなければならない」。否定must notは「〜してはいけない」という意味になるので注意。',
    'modal-should': 'should+動詞の原形で「〜するべきだ」(アドバイス)。',
    'modal-haveto': 'have to/has toで「〜しなければならない」。否定のdon’t have toは「〜する必要はない」(mustと違い禁止ではない)。',
    'svc': '主語=補語の関係。be動詞のあとに名詞や形容詞がきて主語を説明する。',
    'svoo': '「(人)に(物)を〜する」の順で目的語が2つ。giveなどはto、buyなどはforを使う。',
    'there-is': 'There is+単数/数えられない名詞、There are+複数名詞。「〜がある」という意味。',
    'imperative-pos': '主語を省略し、動詞の原形から文を始める。',
    'imperative-neg': 'Don’t+動詞の原形で「〜してはいけない」。',
    'lets': 'Let’s+動詞の原形で「〜しましょう」と誘う表現。',
    'comparative': '比較級はふつう語尾に-erをつける。長い形容詞はmoreを前に置く。あとにthanを使う。',
    'superlative': '最上級はふつう語尾に-estをつけ、theをつける。長い形容詞はthe mostを使う。',
    'as-as': 'as+形容詞+asで「〜と同じくらい」。not as 〜 asで「〜ほど…ない」。',
    'infinitive-noun': 'to+動詞の原形が名詞のはたらきをする(「〜すること」)。want to, try to, begin toなど。',
    'infinitive-adverb': 'to+動詞の原形が「目的(〜するために)」を表す。',
    'infinitive-adj': 'to+動詞の原形が直前の名詞を修飾する(「〜するための…」)。',
    'gerund-object': '動詞のing形が動詞の目的語になる(「〜すること」)。enjoy, finish, stopなどはing形しかとらない。',
    'gerund-subject': '動詞のing形が主語になるときは3人称単数扱いになる。',
    'it-for-to': 'It is 形容詞 for 人 to 動詞の原形。仮の主語Itを使い、本当の主語(for以下)は後ろに置く。',
    'too-to': 'too 形容詞 to 動詞の原形で「〜すぎて…できない」という意味になる。',
    'enough-to': '形容詞 enough to 動詞の原形で「…できるほど〜だ」という意味になる。enoughは形容詞のあとに置く。',
    'passive-present': 'be動詞(is/are)+過去分詞で「〜される」。動作をする人はby〜で表す。',
    'passive-past': 'be動詞(was/were)+過去分詞で「〜された」。',
    'passive-modal': '助動詞+be+過去分詞の語順に注意(can be made など)。',
    'participle-ing': '動詞のing形が名詞を後ろから説明する(「〜している…」)。',
    'participle-pp': '過去分詞が名詞を後ろから説明する(「〜された…」)。',
    'relative-who': 'who以下が直前の人を説明する関係代名詞。whoの後ろには動詞が続く。',
    'relative-which': 'which(that)以下が直前のもの(物・動物)を説明する。',
    'relative-whose': 'whose+名詞で「〜の…」という所有の関係を表す。',
    'relative-where': '場所を表す名詞の後ろに置き、whereのあとは普通の文の形が続く。',
    'relative-when': '時を表す名詞の後ろに置き、whenのあとは普通の文の形が続く。',
    'conj-when': '「〜するとき」。〜, when …の順でも、When …, 〜の順でも使える。',
    'conj-if': '「もし〜なら」。if節の中では未来のことでも現在形を使うことが多い。',
    'conj-because': '「〜なので」。理由を表す接続詞。',
    'conj-although': '「〜だけれども」。前後で対照的な内容が続く。',
    'conj-while': '「〜している間に」。同時に起こっていることを表す。',
    'conj-before': '「〜する前に」。2つの出来事の順番に注目しよう。',
    'conj-after': '「〜した後で」。2つの出来事の順番に注目しよう。',
    'conj-until': '「〜するまで(ずっと)」。ある状態が続く期限を表す。',
    'conj-since': '「〜して以来」。現在完了(have/has+過去分詞)とセットで使うことが多い。',
    'conj-sothat': 'so that 主語+can/could〜で「〜できるように」という目的を表す。',
    'wh-what': '「何を」とたずねる疑問詞。Do/Does+主語+動詞の原形?の前に置く。',
    'wh-who': '「誰を/誰が」とたずねる疑問詞。',
    'wh-where': '「どこで」とたずねる疑問詞。',
    'wh-when': '「いつ」とたずねる疑問詞。',
    'wh-why': '「なぜ」とたずねる疑問詞。Becauseで答えることが多い。',
    'wh-how': '「どうやって/どのように」とたずねる疑問詞。',
    'not-only-but-also': 'not only A but also Bで「AだけでなくBも」という意味。',
    'both-and': 'both A and Bで「AとBの両方」。主語になるときは複数扱い(areを使う)。',
    'either-or': 'either A or Bで「AかBのどちらか」。動詞はBに合わせる。',
    'neither-nor': 'neither A nor Bで「AもBも〜ない」。すでに否定の意味を含む。',
    'many-much': 'manyは数えられる名詞、muchは数えられない名詞につく。',
    'few-little': 'fewは数えられる名詞、littleは数えられない名詞につく。どちらも「ほとんどない」という否定的な意味。',
    'idiom-drill': '熟語はひとまとまりで覚える。前置詞や副詞の部分が変わると意味も変わるので注意。',
    'preposition-drill': '前置詞は場所・時間・方向のイメージで覚えると使い分けやすい。'
  };
  function grammarHint(q) {
    /* 文法パターンより、文中に難しい単語があればそちらをすべて優先して表示する */
    var wordHints = findDifficultWordHints(q.tokensEn);
    if (wordHints.length) return wordHints.join('\n');
    return UNIT_HINTS[q.unitId] || 'この文法パターンの形をもう一度確認してみよう。';
  }

  /* ---------------- 文法クイズ整形 ---------------- */
  function grammarToFillBlank(q) {
    var display = q.tokensEn.map(function (t, i) { return i === q.blankIndex ? '〇〇〇' : t; });
    return { kind: 'fill', prompt: L.joinSentence(display, q.form === 'question' ? '?' : '.'), answer: q.answer, ja: q.ja, full: q.full, unitName: q.unitName, hint: grammarHint(q) };
  }
  function grammarToChoice(q) {
    var display = q.tokensEn.map(function (t, i) { return i === q.blankIndex ? '〇〇〇' : t; });
    /* distractors が重複除去で2個未満になることがある(read等、原形/過去形/
       過去分詞形が同じ綴りの動詞)。その場合はダミーの "-" で水増しせず、
       実際にある選択肢だけを表示する。 */
    var choices = shuffle([q.answer].concat(q.distractors.slice(0, 3)));
    return { kind: 'choice', prompt: L.joinSentence(display, q.form === 'question' ? '?' : '.'), answer: q.answer, choices: choices, ja: q.ja, full: q.full, unitName: q.unitName, hint: grammarHint(q) };
  }
  function grammarToCompose(q) {
    return { kind: 'compose', direction: 'en', prompt: q.ja, answer: q.full, unitName: q.unitName, hint: grammarHint(q) };
  }
  function grammarToTranslateJa(q) {
    return { kind: 'compose', direction: 'ja', prompt: q.full, answer: q.ja, unitName: q.unitName, hint: grammarHint(q) };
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
      appendHint(wrap, item);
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
      appendHint(wrap, item);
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
      appendHint(wrap, item);
      appendTextAnswer(wrap, function (val) {
        var ok = normalize(val) === normalize(item.answer);
        return ok;
      }, item);
    } else if (item.kind === 'compose') {
      var isEn = item.direction === 'en';
      wrap.appendChild(el('div', 'q-tag', isEn ? '次の日本語を英文にしてください' : '次の英文を日本語にしてください'));
      wrap.appendChild(el('div', 'q-main jp', esc(item.prompt)));
      appendHint(wrap, item);
      appendTextAnswer(wrap, function (val) {
        if (isEn) return matchesFlexible(normalizeEnFlexible, val, item.answer);
        return matchesFlexible(normalizeJaFlexible, val, item.answer);
      }, item);
    }
    render(wrap);
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  /* ---------------- ヒントボタン ---------------- */
  function appendHint(wrap, item) {
    if (!item.hint) return;
    var row = el('div', 'hint-row');
    var btn = el('button', 'hint-btn', '💡 ヒントを見る');
    /* 複数の単語ヒントが "\n" 区切りで入っていることがあるので、
       見やすいように1行ずつ改行して表示する */
    var hintHtml = item.hint.split('\n').map(esc).join('<br>');
    var box = el('div', 'hint-box hidden', hintHtml);
    btn.addEventListener('click', function () {
      var hidden = box.classList.toggle('hidden');
      btn.textContent = hidden ? '💡 ヒントを見る' : '💡 ヒントを隠す';
    });
    row.appendChild(btn);
    wrap.appendChild(row);
    wrap.appendChild(box);
  }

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
        return q.accept.some(function (a) { return matchesFlexible(normalizeJaFlexible, val, a); });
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
