/* ==========================================================================
   英語バトル EIGO QUEST - 文法パターン生成エンジン (units.js)
   単語データベースと活用エンジンを組み合わせて、文法問題を無限に生成する。
   ========================================================================== */
(function (root) {
  'use strict';

  var L = (typeof module !== 'undefined' && module.exports) ? require('./lib.js') : root.EigoLib;
  var JL = (typeof module !== 'undefined' && module.exports) ? require('./jalib.js') : root.JaLib;
  var WORDS = (typeof module !== 'undefined' && module.exports) ? require('./words.js') : root.EigoWords;

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickN(arr, n) {
    var pool = arr.slice(), out = [];
    while (out.length < n && pool.length) {
      var i = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }
  function byEn(en) { return WORDS.filter(function (w) { return w.en === en; })[0]; }
  function byEnPos(en, pos) { return WORDS.filter(function (w) { return w.en === en && w.pos === pos; })[0] || byEn(en); }
  function byEnNoun(en) { return byEnPos(en, 'n'); }
  function hasTag(w, t) { return w.tags && w.tags.indexOf(t) !== -1; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------------- 単語プール ---------------- */
  var NOUNS = WORDS.filter(function (w) { return w.pos === 'n'; });
  var HUMANS = NOUNS.filter(function (w) { return hasTag(w, 'human') && !w.properNoun; });
  var ANIMALS = NOUNS.filter(function (w) { return hasTag(w, 'animal'); });
  var PLACES = NOUNS.filter(function (w) { return hasTag(w, 'place') && !w.properNoun; });
  var COUNTABLE = NOUNS.filter(function (w) { return !w.uncountable && !w.properNoun; });
  /* clothes/pants/jeans/glasses/scissors 等は常に複数扱いの語で is/a との単数一致が崩れるため除外する */
  var ALWAYS_PLURAL = { clothes: 1, pants: 1, jeans: 1, glasses: 1, scissors: 1, sunglasses: 1, chopsticks: 1, shorts: 1, jimmies: 1 };
  /* house/school カテゴリには「場所」(教室・図書館等)や「人」(先生・生徒等)、
     売買・所有の対象にならない抽象語(授業・成績・入試等)も混ざっているため、
     tag や個別の語で除外して「物として買う/欲しがる/あげる」のに自然な語だけに絞る。 */
  var GENERIC_OBJ_EXCLUDE = { class: 1, lesson: 1, test: 1, exam: 1, question: 1, answer: 1, grade: 1,
    'entrance exam': 1, club: 1, 'club activity': 1, ceremony: 1, schedule: 1, subject: 1 };
  var GENERIC_OBJ = COUNTABLE.filter(function (w) {
    return ['house', 'school', 'miscObjects', 'clothes', 'food', 'food2', 'sportsHobby', 'animals'].indexOf(w.cat) !== -1
      && !ALWAYS_PLURAL[w.en] && !hasTag(w, 'place') && !hasTag(w, 'human') && !GENERIC_OBJ_EXCLUDE[w.en];
  });
  /* 傘・財布は「clothes」カテゴリだが身につける(wear)ものではないため対象から除く */
  var CLOTHES = NOUNS.filter(function (w) { return w.cat === 'clothes' && !ALWAYS_PLURAL[w.en] && w.en !== 'umbrella' && w.en !== 'wallet'; });
  var SPORTS = NOUNS.filter(function (w) { return w.cat === 'sportsHobby' && w.uncountable && w.en !== 'practice'; });
  var SUBJECTS_SCHOOL = ['English', 'Japanese', 'math', 'science', 'social studies', 'history',
    'geography', 'music', 'art', 'P.E.'].map(byEnNoun);
  var DRINKS = ['water', 'tea', 'coffee', 'milk', 'juice'].map(byEnNoun);
  var FOOD_COUNTABLE = NOUNS.filter(function (w) { return (w.cat === 'food' || w.cat === 'food2') && !w.uncountable; });
  var ADJECTIVES = WORDS.filter(function (w) { return w.pos === 'adj'; });
  var ADJ_ER = ADJECTIVES.filter(function (w) { return !!w.comp && w.comp.indexOf(' ') === -1; });
  var ADJ_MORE = ADJECTIVES.filter(function (w) { return !w.comp || w.comp.indexOf(' ') !== -1; });
  var ADVERBS_MANNER = WORDS.filter(function (w) { return w.cat === 'adverbs' && w.pos === 'adv'; });
  /* 「It is ~ for A to ...」型に自然に収まる、難易度・重要度を表す形容詞のみに限定
     (kind/brave のような人物評価の形容詞は本来 "of" を取るため、ここには含めない) */
  var ADJ_TASK = ['difficult', 'easy', 'dangerous', 'important', 'necessary', 'hard',
    'interesting', 'useful', 'convenient', 'common', 'possible', 'impossible']
    .map(function (en) { return byEnPos(en, 'adj'); }).filter(Boolean);
  var ADJ_PERSON = ['tall', 'strong', 'fast', 'clever', 'kind', 'busy', 'young', 'old', 'tired', 'happy',
    'famous', 'friendly', 'brave', 'careful', 'diligent', 'active', 'popular', 'polite', 'honest', 'patient']
    .map(function (en) { return byEnPos(en, 'adj'); }).filter(Boolean);
  var GROUPS = [
    { en: 'in my class', ja: 'クラスで' }, { en: 'in Japan', ja: '日本で' },
    { en: 'of the three', ja: '3人の中で' }, { en: 'in the world', ja: '世界で' }
  ];
  var IDIOMS = WORDS.filter(function (w) { return w.pos === 'phrase' && (w.cat === 'idiom' || w.cat === 'idiom2' || w.cat === 'verbsAdv'); });
  var PREPS = WORDS.filter(function (w) { return w.pos === 'prep'; });
  var TIME_EXPR = ['every day', 'every morning', 'every week', 'on Sundays', 'after school', 'every year'];
  var PAST_TIME_EXPR = ['yesterday', 'last night', 'last week', 'last year', 'two days ago', 'this morning'];
  var FUTURE_TIME_EXPR = ['tomorrow', 'next week', 'next year', 'this weekend', 'next Sunday'];

  var DEMO_TRANS = ['play', 'study', 'watch', 'read', 'write', 'eat', 'drink', 'use', 'visit', 'clean',
    'practice', 'enjoy', 'buy', 'cook', 'wash', 'teach', 'learn', 'build', 'paint', 'carry',
    'catch', 'throw', 'open', 'close', 'finish', 'make', 'help', 'love', 'like', 'want',
    'need', 'know', 'remember', 'forget', 'believe', 'understand', 'choose', 'borrow', 'sell',
    'send', 'give', 'invite', 'meet', 'join', 'wear', 'kick'].map(function (en) { return byEnPos(en, 'v'); }).filter(Boolean);
  var DEMO_INTR = ['go', 'come', 'run', 'walk', 'arrive', 'leave', 'sleep', 'cry', 'smile', 'laugh',
    'dance', 'swim', 'work', 'live', 'stay', 'wait', 'talk', 'speak', 'sing', 'travel', 'rest', 'jump', 'fly']
    .map(function (en) { return byEnPos(en, 'v'); }).filter(Boolean);
  /* 「意志的な動作」だけの動詞プール: 目的節(to ~)や動名詞主語など、
     状態動詞(want/need/know 等)を使うと不自然になる文脈で使う。 */
  var STATIVE_VERBS = ['want', 'need', 'know', 'remember', 'forget', 'believe', 'understand', 'like', 'love'];
  var ACTION_TRANS = DEMO_TRANS.filter(function (v) { return STATIVE_VERBS.indexOf(v.en) === -1; });
  var ACTION_VERBS = ACTION_TRANS.concat(DEMO_INTR);
  var ADJ_THING = ['fun', 'interesting', 'difficult', 'easy', 'important', 'dangerous', 'exciting',
    'boring', 'useful', 'popular', 'necessary', 'common', 'expensive', 'convenient']
    .map(function (en) { return byEnPos(en, 'adj'); }).filter(Boolean);

  /* 英語で "play ~" と言える球技・対戦競技のみ (swimming/judo/kendo/gymnastics は "play" を取らない) */
  var PLAY_SPORTS = SPORTS.filter(function (w) { return ['swimming', 'judo', 'kendo', 'gymnastics', 'practice'].indexOf(w.en) === -1; });
  function objectFor(verb) {
    switch (verb.en) {
      case 'play': return Math.random() < 0.5 ? { word: pick(PLAY_SPORTS), article: 'none', jaVerb: 'する' } : { word: pick(['guitar', 'piano', 'drum'].map(byEnNoun)), article: 'the', jaVerb: '弾く' };
      case 'study': case 'teach': case 'learn': return { word: pick(SUBJECTS_SCHOOL), article: 'none' };
      case 'watch': return { word: pick(['TV', 'movie', 'video'].map(byEnNoun)), article: 'a' };
      case 'read': return { word: pick(['book', 'comic book', 'newspaper', 'magazine', 'story'].map(byEnNoun)), article: 'a' };
      case 'write': return { word: pick(['letter', 'story', 'email', 'song'].map(byEnNoun)), article: 'a' };
      case 'eat': case 'cook': return { word: pick(FOOD_COUNTABLE), article: 'a' };
      case 'drink': return { word: pick(DRINKS), article: 'none' };
      case 'use': return { word: pick(['computer', 'smartphone', 'dictionary', 'pen', 'bike'].map(byEnNoun)), article: 'a' };
      case 'visit': return { word: pick(PLACES), article: 'the' };
      case 'clean': return { word: pick(['room', 'house', 'classroom', 'car'].map(byEnNoun)), article: 'the' };
      case 'practice': return { word: pick(SPORTS.concat(['guitar', 'piano'].map(byEnNoun))), article: 'none' };
      case 'enjoy': return { word: pick(SPORTS.concat(FOOD_COUNTABLE)), article: 'none' };
      case 'buy': return { word: pick(GENERIC_OBJ), article: 'a' };
      case 'wash': return { word: pick(['plate', 'car', 'hand'].map(byEnNoun)), article: 'the' };
      case 'build': return { word: pick(['house', 'bridge', 'robot'].map(byEnNoun)), article: 'a' };
      case 'paint': return { word: pick(['picture', 'wall'].map(byEnNoun)), article: 'a' };
      case 'carry': return { word: pick(['bag', 'box'].map(byEnNoun)), article: 'a' };
      case 'catch': return { word: pick(['ball', 'bus', 'fish', 'train'].map(byEnNoun)), article: 'the' };
      case 'throw': return { word: pick(['ball'].map(byEnNoun)), article: 'the' };
      case 'open': case 'close': return { word: pick(['door', 'window', 'box', 'letter'].map(byEnNoun)), article: 'the' };
      case 'finish': return { word: pick(['homework', 'work', 'breakfast'].map(byEnNoun)), article: 'none' };
      case 'make': return { word: pick(['cake', 'dinner', 'plan'].map(byEnNoun)), article: 'a' };
      case 'help': case 'invite': case 'meet': return { word: pick(HUMANS), article: 'my' };
      case 'love': case 'like': {
        var useSport = Math.random() < 0.5;
        return useSport ? { word: pick(SPORTS), article: 'none' } : { word: pick(ANIMALS), article: 'plural' };
      }
      case 'want': case 'need': return { word: pick(GENERIC_OBJ), article: 'a' };
      case 'know': case 'remember': case 'forget': case 'believe': case 'understand': return { word: pick(['answer', 'rule', 'story'].map(byEnNoun)), article: 'the' };
      case 'choose': return { word: pick(GENERIC_OBJ), article: 'a' };
      case 'borrow': return { word: pick(['book', 'pen', 'umbrella'].map(byEnNoun)), article: 'a' };
      case 'sell': return { word: pick(GENERIC_OBJ), article: 'a' };
      case 'send': return { word: pick(['letter', 'email', 'message'].map(byEnNoun)), article: 'a' };
      case 'give': return { word: pick(GENERIC_OBJ), article: 'a' };
      case 'join': return { word: pick(['club', 'team'].map(byEnNoun)), article: 'the' };
      case 'wear': return { word: pick(CLOTHES), article: 'a' };
      case 'kick': return { word: pick(['ball'].map(byEnNoun)), article: 'the' };
      default: return { word: pick(GENERIC_OBJ), article: 'a' };
    }
  }
  function objectPhrase(obj) {
    if (!obj || !obj.word) return '';
    var w = obj.word;
    if (obj.article === 'none') return w.en;
    if (obj.article === 'plural') return L.pluralize(w);
    if (obj.article === 'the') return 'the ' + w.en;
    if (obj.article === 'my') return 'my ' + w.en;
    return L.withArticle(w);
  }
  /* 動詞によっては目的語に「を」ではなく「に」を取る (会う・乗る 等) */
  /* 英語では他動詞(join a team)でも、日本語訳が自動詞+に(参加する)になる動詞 */
  var NI_PARTICLE_VERBS = { meet: 1, ride: 1, join: 1 };
  function objParticle(verb) { return verb && NI_PARTICLE_VERBS[verb.en] ? 'に' : 'を'; }
  /* objectFor() が jaVerb (例: play+スポーツ→する／play+楽器→弾く) を指定した場合、
     以降の日本語生成では verb.ja の代わりにその語を使うよう verb を差し替える。
     en/transitive 等の英語生成に使うフィールドはそのまま保つため、英文には影響しない。 */
  function applyJaOverride(verb, obj) {
    if (!obj || !obj.jaVerb) return verb;
    var copy = {};
    for (var k in verb) { if (Object.prototype.hasOwnProperty.call(verb, k)) copy[k] = verb[k]; }
    copy.ja = obj.jaVerb;
    return copy;
  }
  function objectJa(obj) {
    if (!obj || !obj.word) return '';
    return obj.word.ja.split('、')[0];
  }

  /* ---------------- 主語 ---------------- */
  function subjectProfile() {
    var r = Math.floor(Math.random() * 7);
    switch (r) {
      case 0: return { en: 'I', ja: '私', person: 'I', num: 'sg' };
      case 1: return { en: 'you', ja: 'あなた', person: '2', num: 'sg' };
      case 2: return { en: 'he', ja: '彼', person: '3sg', num: 'sg' };
      case 3: return { en: 'she', ja: '彼女', person: '3sg', num: 'sg' };
      case 4: return { en: 'we', ja: '私たち', person: 'pl', num: 'pl' };
      case 5: return { en: 'they', ja: '彼ら', person: 'pl', num: 'pl' };
      default:
        var h = pick(HUMANS);
        return { en: 'my ' + h.en, ja: '私の' + h.ja.split('、')[0], person: '3sg', num: 'sg' };
    }
  }
  function personNum(subj) {
    if (subj.person === 'I') return 'I';
    if (subj.num === 'pl') return 'pl';
    if (subj.person === '3sg') return '3sg';
    return 'pl'; /* you は原形扱い(動詞は原形) */
  }
  function beFor(subj) { return subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are'); }
  function haveFor(subj) { return subj.person === '3sg' ? 'has' : 'have'; }

  /* ---------------- 動詞の日本語(ja)の丁寧形取得: want は形容詞的に処理 ---------------- */
  function jaVerbForm(verb, tense, neg) {
    if (verb.en === 'want') return JL.adjPredicate('ほしい', { negative: neg, past: tense === 'past' });
    return JL.verbForm(verb.ja, tense, neg);
  }
  /* JL.teForm / JL.taForm の薄いラッパー。want(ほしい)は形容詞なので専用の形を返す */
  function teF(verb) { return verb.en === 'want' ? 'ほしくて' : JL.teForm(verb.ja); }
  function taF(verb) { return verb.en === 'want' ? 'ほしかった' : JL.taForm(verb.ja); }
  /* ない形相当。want(ほしい)は形容詞なので「ほしくない」を返す */
  function naiF(verb) { return verb.en === 'want' ? 'ほしくない' : JL.naiForm(verb.ja); }
  /* wear/have/know/remember は辞書形の時点ですでに「〜ている」を含むため、
     進行形・完了進行形などで teF(verb)+いる を重ねると「知っていています」のように二重になる。
     この場合は jaVerbForm でそのまま丁寧形にする。 */
  var STATIVE_GLOSS_VERBS = { wear: 1, have: 1, know: 1, remember: 1 };
  function progJa(verb, tense, neg) {
    if (STATIVE_GLOSS_VERBS[verb.en]) return jaVerbForm(verb, tense, neg);
    var te = teF(verb);
    if (tense === 'past') return te + (neg ? 'いませんでした' : 'いました');
    return te + (neg ? 'いません' : 'います');
  }

  /* ---------------- 文字列組み立て ---------------- */
  function mkEn(tokens) { return L.joinSentence(tokens, '.'); }
  function mkEnQ(tokens) { return L.joinSentence(tokens, '?'); }
  function mkJa(tokens) { return JL.dictOnly ? tokens.filter(Boolean).join('') : tokens.join(''); }

  /* 選択肢の重複除去: read/put のように原形・過去形・過去分詞形が
     同じ綴りの動詞があるため、正解と同じ文字列や重複した文字列が
     誤答選択肢に紛れ込まないようにする。 */
  function dedupeDistractors(list, answer) {
    var seen = {}; seen[answer] = 1;
    var out = [];
    (list || []).forEach(function (c) {
      if (c != null && c !== '' && !seen[c]) { seen[c] = 1; out.push(c); }
    });
    return out;
  }
  function record(unit, level, tokens, blankIndex, distractors, ja, formLabel) {
    var answer = tokens[blankIndex];
    return {
      unit: unit, level: level,
      tokensEn: tokens.slice(),
      blankIndex: blankIndex,
      answer: answer,
      distractors: dedupeDistractors(distractors, answer),
      full: L.joinSentence(tokens, formLabel === 'question' ? '?' : '.'),
      ja: ja,
      form: formLabel || 'affirmative'
    };
  }

  /* ============================================================
     文法ユニット登録
     ============================================================ */
  var UNITS = [];
  function reg(id, name, level, fn) { UNITS.push({ id: id, name: name, level: level, generate: fn }); }

  /* ---- 1) be動詞 現在 ---- */
  reg('be-present', 'be動詞（現在）', 1, function () {
    var subj = subjectProfile();
    var adj = pick(ADJ_PERSON);
    var form = pick(['aff', 'neg', 'q']);
    var be = subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are');
    var jaPred = JL.adjPredicate(adj.ja, { negative: form === 'neg' });
    if (form === 'q') {
      var tokens = [cap(be), subj.en, adj.en];
      var d = record('be-present', 1, tokens, 0, ['am', 'is', 'are'].filter(function (x) { return x !== be; }), subj.ja + 'は' + JL.adjPredicate(adj.ja, {}).replace(/です$/, '') + 'ですか。', 'question');
      d.full = mkEnQ(tokens);
      return d;
    }
    var tokens2 = [subj.en, form === 'neg' ? be + ' not' : be, adj.en];
    var ans = form === 'neg' ? be + ' not' : be;
    var distractors = ['am', 'is', 'are'].filter(function (x) { return x !== be; }).map(function (x) { return form === 'neg' ? x + ' not' : x; });
    return record('be-present', 1, tokens2, 1, distractors, subj.ja + 'は' + jaPred, form === 'neg' ? 'negative' : 'affirmative');
  });

  /* ---- 2) be動詞 過去 ---- */
  reg('be-past', 'be動詞（過去）', 1, function () {
    var subj = subjectProfile();
    var adj = pick(ADJ_PERSON);
    var neg = Math.random() < 0.4;
    var was = (subj.person === 'I' || subj.person === '3sg') ? 'was' : 'were';
    var tokens = [subj.en, neg ? was + ' not' : was, adj.en];
    var distractors = ['was', 'were'].filter(function (x) { return x !== was; }).map(function (x) { return neg ? x + ' not' : x; });
    var jaPred = JL.adjPredicate(adj.ja, { negative: neg, past: true });
    return record('be-past', 1, tokens, 1, distractors, subj.ja + 'は' + jaPred, neg ? 'negative' : 'affirmative');
  });

  /* ---- 3) 一般動詞 現在 ---- */
  reg('gv-present', '一般動詞（現在）', 1, function () {
    var subj = subjectProfile();
    var useTrans = Math.random() < 0.7;
    var verb = pick(useTrans ? DEMO_TRANS : DEMO_INTR);
    var obj = useTrans ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var pn = personNum(subj);
    var form = pick(['aff', 'neg', 'q']);
    var base = L.presentForm(verb, pn);
    var time = pick(TIME_EXPR);
    if (form === 'q') {
      var doWord = pn === '3sg' ? 'Does' : 'Do';
      var tokens = [doWord, subj.en, verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
      var jaQ = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + jaVerbForm(verb, 'present', false).replace(/ます$/, 'ますか');
      var d = record('gv-present', 1, tokens, 2, [L.verbS(verb), L.verbPast(verb)], jaQ, 'question');
      d.full = mkEnQ(tokens);
      return d;
    }
    var vf = form === 'neg' ? (pn === '3sg' ? "doesn't" : "don't") + ' ' + verb.en : base;
    var tokens2 = [subj.en, vf].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
    var distractors = [L.verbBase(verb), L.verbS(verb), L.verbPast(verb)].filter(function (x) { return x !== vf; }).slice(0, 3);
    var jaAff = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + jaVerbForm(verb, 'present', form === 'neg');
    return record('gv-present', 1, tokens2, 1, distractors, jaAff, form === 'neg' ? 'negative' : 'affirmative');
  });

  /* ---- 4) 一般動詞 過去 ---- */
  reg('gv-past', '一般動詞（過去）', 1, function () {
    var subj = subjectProfile();
    var useTrans = Math.random() < 0.7;
    var verb = pick(useTrans ? DEMO_TRANS : DEMO_INTR);
    var obj = useTrans ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var form = pick(['aff', 'neg', 'q']);
    var time = pick(PAST_TIME_EXPR);
    var past = L.verbPast(verb);
    if (form === 'q') {
      var tokens = ['Did', subj.en, verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
      var jaQ = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + jaVerbForm(verb, 'present', false).replace(/ます$/, 'ましたか');
      var d = record('gv-past', 1, tokens, 2, [L.verbBase(verb), past], jaQ, 'question');
      d.full = mkEnQ(tokens);
      return d;
    }
    var vf = form === 'neg' ? "didn't " + verb.en : past;
    var tokens2 = [subj.en, vf].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
    var distractors = [L.verbBase(verb), L.verbS(verb), past].filter(function (x) { return x !== vf; }).slice(0, 3);
    var jaAff = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + jaVerbForm(verb, 'past', form === 'neg');
    return record('gv-past', 1, tokens2, 1, distractors, jaAff, form === 'neg' ? 'negative' : 'affirmative');
  });

  /* ---- 5) 現在進行形 ---- */
  reg('present-prog', '現在進行形', 2, function () {
    var subj = subjectProfile();
    var verb = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var neg = Math.random() < 0.35;
    var be = subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are');
    var ing = L.verbIng(verb);
    var tokens = [subj.en, neg ? be + ' not' : be, ing].concat(obj ? [objectPhrase(obj)] : []).concat(['now']);
    var distractors = [L.verbBase(verb), L.verbPast(verb), ing + 's'].filter(function (x) { return x !== ing; }).slice(0, 3);
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + progJa(verb, 'present', neg);
    return record('present-prog', 2, tokens, 2, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 6) 過去進行形 ---- */
  reg('past-prog', '過去進行形', 2, function () {
    var subj = subjectProfile();
    var verb = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var neg = Math.random() < 0.35;
    var was = (subj.person === 'I' || subj.person === '3sg') ? 'was' : 'were';
    var ing = L.verbIng(verb);
    var tokens = [subj.en, neg ? was + ' not' : was, ing].concat(obj ? [objectPhrase(obj)] : []).concat(['then']);
    var distractors = ['was', 'were'].filter(function (x) { return x !== was; });
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + progJa(verb, 'past', neg);
    return record('past-prog', 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 7) 未来形 (will) ---- */
  reg('future-will', '未来形（will）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(MODAL_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var neg = Math.random() < 0.35;
    var tokens = [subj.en, neg ? "will not" : 'will', verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([pick(FUTURE_TIME_EXPR)]);
    var distractors = ['can', 'must', 'may'];
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + JL.dictOnly(verb.ja) + (neg ? 'つもりはない' : 'つもりだ');
    return record('future-will', 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 8) 未来形 (be going to) ---- */
  reg('future-going', '未来形（be going to）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(MODAL_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var be = subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are');
    var neg = Math.random() < 0.35;
    var tokens = [subj.en, neg ? be + ' not' : be, 'going', 'to', verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([pick(FUTURE_TIME_EXPR)]);
    var distractors = ['am', 'is', 'are'].filter(function (x) { return x !== be; });
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + JL.dictOnly(verb.ja) + (neg ? 'つもりはありません' : 'つもりです');
    return record('future-going', 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 9-12) 現在完了 系 ---- */
  var PERFECT_KINDS = [
    { id: 'perfect-experience', name: '現在完了（経験）', adv: ['once', 'twice', 'many times', 'before'], jaSuf: 'ことがあります' },
    { id: 'perfect-result', name: '現在完了（完了・結果）', adv: ['already', 'just'], jaSuf: 'ところです' },
    { id: 'perfect-continue', name: '現在完了（継続）', adv: ['for three years', 'since last year', 'for a long time'], jaSuf: 'います' }
  ];
  PERFECT_KINDS.forEach(function (kind) {
    reg(kind.id, kind.name, 3, function () {
      var subj = subjectProfile();
      var useTrans = Math.random() < 0.6;
      var verb = pick(useTrans ? DEMO_TRANS : DEMO_INTR);
      var obj = useTrans ? objectFor(verb) : null;
      verb = applyJaOverride(verb, obj);
      var neg = Math.random() < 0.3;
      var have = haveFor(subj);
      var pp = L.verbPP(verb);
      var adv = pick(kind.adv);
      var haveTok = neg ? have + ' not' : have;
      var tokens = kind.id === 'perfect-result'
        ? [subj.en, haveTok, adv, pp].concat(obj ? [objectPhrase(obj)] : [])
        : [subj.en, haveTok, pp].concat(obj ? [objectPhrase(obj)] : []).concat([adv]);
      var blankPos = tokens.indexOf(pp);
      var distractors = [L.verbBase(verb), L.verbPast(verb)].filter(function (x) { return x !== pp; });
      var ja;
      if (kind.id === 'perfect-continue') {
        ja = subj.ja + 'はずっと' + (obj ? objectJa(obj) + objParticle(verb) : '') + progJa(verb, 'present', neg);
      } else {
        ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + taF(verb) + (neg ? 'ことがありません' : kind.jaSuf);
      }
      return record(kind.id, 3, tokens, blankPos, distractors, ja, neg ? 'negative' : 'affirmative');
    });
  });

  /* ---- 13) 現在完了進行形 ---- */
  /* "for two hours" と組み合わせると不自然な、長期間を前提とする動詞(live等)は除く */
  var ACTION_VERBS_SHORT_DURATION = ACTION_VERBS.filter(function (v) { return v.en !== 'live'; });
  reg('perfect-prog', '現在完了進行形', 3, function () {
    var subj = subjectProfile();
    var verb = pick(ACTION_VERBS_SHORT_DURATION);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var have = haveFor(subj);
    var ing = L.verbIng(verb);
    var tokens = [subj.en, have, 'been', ing].concat(obj ? [objectPhrase(obj)] : []).concat(['for two hours']);
    var distractors = [L.verbBase(verb), L.verbPP(verb)];
    var ja = subj.ja + 'は2時間' + (obj ? objectJa(obj) + objParticle(verb) : '') + progJa(verb, 'present', false);
    return record('perfect-prog', 3, tokens, 3, distractors, ja, 'affirmative');
  });

  /* ---- 14) 過去完了 ----
     2つの動作をランダムに組み合わせると意味的なつながりのない
     不自然な文になるため(例: 「傘を借りる」→「働く」)、自然な
     時系列でつながる例文を手作りする。 */
  var PAST_PERFECT_EXAMPLES = [
    { en: 'I had finished my homework before I watched TV.', ja: '私はテレビを見る前に、宿題を終えていました', pp: 'finished', d: ['finish', 'finishing'] },
    { en: 'She had cleaned her room before she went to bed.', ja: '彼女は寝る前に、部屋を掃除していました', pp: 'cleaned', d: ['clean', 'cleaning'] },
    { en: 'He had eaten breakfast before he left home.', ja: '彼は家を出る前に、朝食を食べていました', pp: 'eaten', d: ['eat', 'ate'] },
    { en: 'We had practiced a lot before we played the game.', ja: '私たちは試合をする前に、たくさん練習していました', pp: 'practiced', d: ['practice', 'practicing'] },
    { en: 'They had studied English before they visited America.', ja: '彼らはアメリカを訪れる前に、英語を勉強していました', pp: 'studied', d: ['study', 'studying'] },
    { en: 'I had washed the dishes before I watched TV.', ja: '私はテレビを見る前に、お皿を洗っていました', pp: 'washed', d: ['wash', 'washing'] },
    { en: 'She had learned the words before she took the test.', ja: '彼女はテストを受ける前に、その単語を覚えていました', pp: 'learned', d: ['learn', 'learning'] },
    { en: 'He had closed the shop before he went home.', ja: '彼は家に帰る前に、店を閉めていました', pp: 'closed', d: ['close', 'closing'] },
    { en: 'I had written the letter before I called her.', ja: '私は彼女に電話する前に、手紙を書いていました', pp: 'written', d: ['write', 'wrote'] },
    { en: 'She had made dinner before she went to work.', ja: '彼女は仕事に行く前に、夕食を作っていました', pp: 'made', d: ['make', 'making'] },
    { en: 'We had watched the movie before we went to sleep.', ja: '私たちは寝る前に、その映画を見ていました', pp: 'watched', d: ['watch', 'watching'] },
    { en: 'They had built the house before they moved in.', ja: '彼らは引っ越す前に、家を建てていました', pp: 'built', d: ['build', 'building'] }
  ];
  reg('past-perfect', '過去完了', 3, function () {
    var ex = pick(PAST_PERFECT_EXAMPLES);
    var built = tokenizeFind(ex.en, ex.pp);
    return record('past-perfect', 3, built.tokens, built.blankIndex, ex.d, ex.ja, 'affirmative');
  });

  /* ---- 15-23) 助動詞 ---- */
  var MODALS = [
    { word: 'can', neg: "can't", aff: function (v) { return JL.dictOnly(v.ja) + 'ことができます'; }, negf: function (v) { return JL.dictOnly(v.ja) + 'ことができません'; } },
    { word: 'could', neg: "couldn't", aff: function (v) { return JL.dictOnly(v.ja) + 'ことができました'; }, negf: function (v) { return JL.dictOnly(v.ja) + 'ことができませんでした'; } },
    { word: 'may', neg: 'may not', aff: function (v) { return teF(v) + 'もいいです'; }, negf: function (v) { return teF(v) + 'はいけません'; } },
    { word: 'might', neg: 'might not', aff: function (v) { return JL.dictOnly(v.ja) + 'かもしれません'; }, negf: function (v) { return naiF(v) + 'かもしれません'; } },
    { word: 'must', neg: "must not", aff: function (v) { return naiF(v).replace(/い$/, '') + 'ければなりません'; }, negf: function (v) { return teF(v) + 'はいけません'; } },
    { word: 'should', neg: 'should not', aff: function (v) { return JL.dictOnly(v.ja) + 'べきです'; }, negf: function (v) { return JL.dictOnly(v.ja) + 'べきではありません'; } }
  ];
  /* want(ほしい)は形容詞のため「〜べきだ／ことができる」等の助動詞パターンと相性が悪いので除外する */
  var MODAL_VERBS = DEMO_TRANS.concat(DEMO_INTR).filter(function (v) { return v.en !== 'want'; });
  MODALS.forEach(function (m) {
    reg('modal-' + m.word, '助動詞（' + m.word + '）', 2, function () {
      var subj = subjectProfile();
      var verb = pick(MODAL_VERBS);
      var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
      verb = applyJaOverride(verb, obj);
      var neg = Math.random() < 0.35;
      var tokens = [subj.en, neg ? m.neg : m.word, verb.en].concat(obj ? [objectPhrase(obj)] : []);
      var distractors = MODALS.map(function (x) { return x.word; }).filter(function (x) { return x !== m.word; }).slice(0, 3);
      var ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + (neg ? m.negf(verb) : m.aff(verb));
      return record('modal-' + m.word, 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
    });
  });
  reg('modal-haveto', '助動詞（have to）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var pn = personNum(subj);
    var hv = pn === '3sg' ? 'has to' : 'have to';
    var neg = Math.random() < 0.35;
    var vform = neg ? (pn === '3sg' ? "doesn't have to" : "don't have to") : hv;
    var tokens = [subj.en, vform, verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['have to', 'has to', 'had to'].filter(function (x) { return x !== vform; });
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(verb) : '') + (neg ? JL.dictOnly(verb.ja) + '必要はありません' : naiF(verb).replace(/い$/, '') + 'ければなりません');
    return record('modal-haveto', 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 24) SVC ---- */
  /* 「(主語)は(職業・身分)です」の補語には、"a"+単数形が不自然な
     集合名詞・不可算名詞(family/people/staff/couple/audience)を除く */
  var SVC_ID_EXCLUDE = { family: 1, people: 1, staff: 1, couple: 1, audience: 1 };
  var HUMANS_SVC = HUMANS.filter(function (w) { return !SVC_ID_EXCLUDE[w.en]; });
  reg('svc', 'SVC（主語+be動詞+補語）', 1, function () {
    var subj = subjectProfile();
    var noun = pick(HUMANS_SVC);
    var be = subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are');
    var tokens = [subj.en, be, L.withArticle(noun)];
    var distractors = ['am', 'is', 'are'].filter(function (x) { return x !== be; });
    var ja = subj.ja + 'は' + noun.ja.split('、')[0] + 'です';
    return record('svc', 1, tokens, 1, distractors, ja, 'affirmative');
  });

  /* ---- 25) SVOO ---- */
  /* teach の目的語は教科・技能に限る(teach a doll 等の物理的な物は不自然)、
     make の目的語は動物を除く(make a pet は作れない) */
  function svooThing(verbEn) {
    if (verbEn === 'teach') return pick(SUBJECTS_SCHOOL.concat(SPORTS));
    if (verbEn === 'make') return pick(GENERIC_OBJ.filter(function (w) { return w.cat !== 'animals'; }));
    return pick(GENERIC_OBJ);
  }
  reg('svoo', 'SVOO（二重目的語）', 2, function () {
    var subj = subjectProfile();
    var human = pick(HUMANS);
    var verb = pick(['give', 'show', 'send', 'teach', 'buy', 'make'].map(byEn));
    var thing = svooThing(verb.en);
    var to4 = ['give', 'show', 'send', 'teach'].indexOf(verb.en) !== -1;
    var prep = to4 ? 'to' : 'for';
    var vform = pick(['present', 'past']);
    var vf = vform === 'present' ? L.presentForm(verb, personNum(subj)) : L.verbPast(verb);
    var tokens = [subj.en, vf, L.withArticle(thing), prep, 'my ' + human.en];
    var distractors = [to4 ? 'for' : 'to', 'of', 'with'];
    var ja = subj.ja + 'は私の' + human.ja.split('、')[0] + 'に' + thing.ja.split('、')[0] + 'を' + JL.verbForm(verb.ja, vform, false);
    return record('svoo', 2, tokens, 3, distractors, ja, 'affirmative');
  });

  /* ---- 26) There is/are ---- */
  var THERE_IS_NOUNS = ['book', 'chair', 'table', 'cat', 'dog', 'ball', 'bag', 'pen', 'computer', 'clock', 'flower', 'picture'].map(byEnNoun);
  /* "in the ~" と自然に結びつく屋内・区画された場所だけに限定する */
  var THERE_IS_PLACES = ['room', 'kitchen', 'garden', 'classroom', 'library', 'gym', 'town', 'city',
    'village', 'park', 'store', 'museum', 'zoo', 'hotel', 'building', 'factory', 'office',
    'stadium', 'country', 'aquarium'].map(byEnNoun);
  reg('there-is', 'There is/are 構文', 1, function () {
    var noun = pick(THERE_IS_NOUNS);
    var plural = Math.random() < 0.5;
    var be = plural ? 'are' : 'is';
    var np = plural ? L.pluralize(noun) : L.withArticle(noun);
    var place = pick(THERE_IS_PLACES);
    var tokens = ['There', be, plural ? 'some ' + np : np, 'in the ' + place.en];
    var distractors = ['is', 'are'].filter(function (x) { return x !== be; });
    var ja = 'その' + place.ja.split('、')[0] + 'に' + noun.ja.split('、')[0] + 'があります';
    return record('there-is', 1, tokens, 1, distractors, ja, 'affirmative');
  });

  /* ---- 27) 命令文 肯定 / 28) 否定 / 29) Let's ---- */
  reg('imperative-pos', '命令文（肯定）', 1, function () {
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var tokens = [cap(verb.en)].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = [L.verbS(verb), L.verbPast(verb), L.verbIng(verb)];
    var ja = (obj ? objectJa(obj) + objParticle(verb) : '') + teF(verb) + 'ください';
    return record('imperative-pos', 1, tokens, 0, distractors, ja, 'affirmative');
  });
  reg('imperative-neg', '命令文（否定）', 1, function () {
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var tokens = ["Don't", verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ["Doesn't", "Isn't", "Aren't"];
    var ja = (obj ? objectJa(obj) + objParticle(verb) : '') + naiF(verb) + 'でください';
    return record('imperative-neg', 1, tokens, 0, distractors, ja, 'negative');
  });
  reg('lets', "Let's 構文", 1, function () {
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var tokens = ["Let's", verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ["Let", "Lets", "Letting"];
    var ja = (obj ? objectJa(obj) + objParticle(verb) : '') + JL.verbForm(verb.ja, 'present', false).replace(/ます$/, 'ましょう');
    return record('lets', 1, tokens, 0, distractors, ja, 'affirmative');
  });

  /* ---- 30) 比較級 / 31) 最上級 / 32) 原級 as~as / 33) 原級否定 ---- */
  reg('comparative', '比較級', 2, function () {
    var adj = pick(ADJ_PERSON);
    var n1 = pick(HUMANS), n2 = pick(HUMANS.filter(function (w) { return w.en !== n1.en; }));
    var comp = L.comparative(adj);
    var tokens = ['My ' + n1.en, 'is', comp, 'than', 'my ' + n2.en];
    var distractors = [adj.en, L.superlative(adj), 'more ' + adj.en];
    var ja = '私の' + n1.ja.split('、')[0] + 'は私の' + n2.ja.split('、')[0] + 'より' + JL.adjPredicate(adj.ja, {});
    return record('comparative', 2, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('superlative', '最上級', 2, function () {
    var adj = pick(ADJ_PERSON);
    var group = pick(GROUPS);
    var human = pick(HUMANS);
    var sup = L.superlative(adj);
    var tokens = ['My ' + human.en, 'is', 'the', sup, group.en];
    var distractors = [adj.en, L.comparative(adj)];
    var ja = '私の' + human.ja.split('、')[0] + 'は' + group.ja + '一番' + JL.adjPredicate(adj.ja, {});
    return record('superlative', 2, tokens, 3, distractors, ja, 'affirmative');
  });
  reg('as-as', '原級（as ~ as）', 2, function () {
    var adj = pick(ADJ_PERSON);
    var n1 = pick(HUMANS), n2 = pick(HUMANS.filter(function (w) { return w.en !== n1.en; }));
    var neg = Math.random() < 0.4;
    var tokens = ['My ' + n1.en, 'is', neg ? 'not as' : 'as', adj.en, 'as', 'my ' + n2.en];
    var distractors = [L.comparative(adj), L.superlative(adj)];
    var ja = '私の' + n1.ja.split('、')[0] + 'は私の' + n2.ja.split('、')[0] + (neg ? 'ほど' : 'と同じくらい') + JL.adjPredicate(adj.ja, { negative: neg });
    return record('as-as', 2, tokens, 2, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 34-36) 不定詞 3用法 ---- */
  reg('infinitive-noun', '不定詞（名詞的用法）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(['want', 'like', 'need', 'begin', 'try', 'hope', 'decide'].map(function (en) { return byEnPos(en, 'v'); }));
    var main = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(main) !== -1 ? objectFor(main) : null;
    main = applyJaOverride(main, obj);
    var pn = personNum(subj);
    var tokens = [subj.en, L.presentForm(verb, pn), 'to', main.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = [main.en + 'ing', L.verbPast(main), L.verbS(main)];
    var ja = verb.en === 'want'
      ? subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(main) : '') + JL.taiForm(main.ja) + 'です'
      : subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(main) : '') + JL.dictOnly(main.ja) + 'ことを' + jaVerbForm(verb, 'present', false);
    return record('infinitive-noun', 2, tokens, 2, distractors, ja, 'affirmative');
  });
  /* 「目的」を表す to不定詞: 2つの動作をランダムに組み合わせると
     意味的なつながりのない不自然な文になるため、自然な目的-手段の
     組み合わせを手作りする。 */
  var INF_ADVERB_EXAMPLES = [
    { en: 'I went to the store to buy some milk.', ja: '私は牛乳を買うために店に行きました', verb: 'buy', ing: 'buying', past: 'bought' },
    { en: 'She studied hard to pass the test.', ja: '彼女はテストに合格するために一生懸命勉強しました', verb: 'pass', ing: 'passing', past: 'passed' },
    { en: 'He ran to catch the bus.', ja: '彼はバスに乗るために走りました', verb: 'catch', ing: 'catching', past: 'caught' },
    { en: 'They practiced every day to win the contest.', ja: '彼らはコンテストに勝つために毎日練習しました', verb: 'win', ing: 'winning', past: 'won' },
    { en: 'I called my friend to ask a question.', ja: '私は質問をするために友達に電話しました', verb: 'ask', ing: 'asking', past: 'asked' },
    { en: 'She read a book to learn about history.', ja: '彼女は歴史について学ぶために本を読みました', verb: 'learn', ing: 'learning', past: 'learned' },
    { en: 'He saved money to buy a new bike.', ja: '彼は新しい自転車を買うためにお金を貯めました', verb: 'buy', ing: 'buying', past: 'bought' },
    { en: 'We cleaned the classroom to help the new students.', ja: '私たちは新しい生徒たちを手伝うために教室を掃除しました', verb: 'help', ing: 'helping', past: 'helped' },
    { en: 'I wrote a letter to thank my teacher.', ja: '私は先生に感謝するために手紙を書きました', verb: 'thank', ing: 'thanking', past: 'thanked' },
    { en: 'He opened the window to watch the birds.', ja: '彼は鳥を見るために窓を開けました', verb: 'watch', ing: 'watching', past: 'watched' },
    { en: 'She used a dictionary to choose the right word.', ja: '彼女は正しい単語を選ぶために辞書を使いました', verb: 'choose', ing: 'choosing', past: 'chose' },
    { en: 'I traveled to Kyoto to visit old temples.', ja: '私は古い寺を訪れるために京都へ旅行しました', verb: 'visit', ing: 'visiting', past: 'visited' }
  ];
  function buildPurposeTokens(sentence, verbWord) {
    var words = sentence.replace(/[.?!]$/, '').split(' ');
    for (var i = 0; i < words.length - 1; i++) {
      if (words[i].toLowerCase() === 'to' && words[i + 1].toLowerCase() === verbWord.toLowerCase()) {
        return { tokens: words, blankIndex: i };
      }
    }
    return null;
  }
  reg('infinitive-adverb', '不定詞（副詞的用法：目的）', 2, function () {
    var ex = pick(INF_ADVERB_EXAMPLES);
    var built = buildPurposeTokens(ex.en, ex.verb);
    var distractors = [ex.ing, ex.past];
    return record('infinitive-adverb', 2, built.tokens, built.blankIndex, distractors, ex.ja, 'affirmative');
  });
  /* 「名詞+to do」の名詞は、その動詞の意味上の目的語になっている必要があるため
     (例: work to visit ×) 、自然に組み合わさる名詞と動詞のペアだけを使う。 */
  var TASK_NOUN_VERB = [
    { nounEn: 'a lot of work', nounJa: '仕事', verb: 'finish', many: true },
    { nounEn: 'some homework', nounJa: '宿題', verb: 'finish', many: false },
    { nounEn: 'a letter', nounJa: '手紙', verb: 'write', many: false },
    { nounEn: 'a book', nounJa: '本', verb: 'read', many: false },
    { nounEn: 'a house', nounJa: '家', verb: 'build', many: false },
    { nounEn: 'a room', nounJa: '部屋', verb: 'clean', many: false },
    { nounEn: 'a cake', nounJa: 'ケーキ', verb: 'make', many: false },
    { nounEn: 'a picture', nounJa: '絵', verb: 'paint', many: false },
    { nounEn: 'a door', nounJa: 'ドア', verb: 'close', many: false },
    { nounEn: 'a dictionary', nounJa: '辞書', verb: 'use', many: false },
    { nounEn: 'a ball', nounJa: 'ボール', verb: 'catch', many: false },
    { nounEn: 'a car', nounJa: '車', verb: 'wash', many: false }
  ];
  reg('infinitive-adj', '不定詞（形容詞的用法）', 2, function () {
    var subj = subjectProfile();
    var pair = pick(TASK_NOUN_VERB);
    var verb = byEnPos(pair.verb, 'v');
    var tokens = [subj.en, haveFor(subj)].concat(pair.nounEn.split(' ')).concat(['to', verb.en]);
    var distractors = [L.verbPast(verb), L.verbIng(verb)];
    var ja = subj.ja + 'は' + JL.dictOnly(verb.ja) + 'べき' + pair.nounJa + (pair.many ? 'がたくさんあります' : 'があります');
    return record('infinitive-adj', 2, tokens, tokens.length - 1, distractors, ja, 'affirmative');
  });

  /* ---- 37) 動名詞(目的語) / 38) 動名詞(主語) ---- */
  var GERUND_OBJ_JA_OVERRIDE = { stop: 'やめる' }; /* 「やめる」(動作をやめる): stop の既定の語義(止まる)は自動詞のため */
  reg('gerund-object', '動名詞（目的語）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(['enjoy', 'finish', 'stop', 'practice', 'love', 'like'].map(function (en) { return byEnPos(en, 'v'); }));
    var main = pick(ACTION_VERBS.filter(function (v) { return v.en !== verb.en; }));
    var obj = DEMO_TRANS.indexOf(main) !== -1 ? objectFor(main) : null;
    main = applyJaOverride(main, obj);
    var pn = personNum(subj);
    var ing = L.verbIng(main);
    var tokens = [subj.en, L.presentForm(verb, pn), ing].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['to ' + main.en, L.verbPast(main), L.verbBase(main)];
    var verbJa = GERUND_OBJ_JA_OVERRIDE[verb.en] ? { ja: GERUND_OBJ_JA_OVERRIDE[verb.en] } : verb;
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + objParticle(main) : '') + JL.dictOnly(main.ja) + 'ことを' + jaVerbForm(verbJa, 'present', false);
    return record('gerund-object', 2, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('gerund-subject', '動名詞（主語）', 3, function () {
    var main = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(main) !== -1 ? objectFor(main) : null;
    main = applyJaOverride(main, obj);
    var ing = L.verbIng(main);
    var adj = pick(ADJ_THING);
    var tokens = [ing].concat(obj ? [objectPhrase(obj)] : []).concat(['is', adj.en]);
    var distractors = [main.en, 'to ' + main.en];
    var ja = (obj ? objectJa(obj) + objParticle(main) : '') + JL.dictOnly(main.ja) + 'ことは' + JL.adjPredicate(adj.ja, {});
    return record('gerund-subject', 3, tokens, 0, distractors, ja, 'affirmative');
  });

  /* ---- 39) It is ... for A to ~ / 40) too...to / 41) enough to ---- */
  reg('it-for-to', 'It is ... for A to ~', 3, function () {
    var adj = pick(ADJ_TASK);
    var human = pick(HUMANS);
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var tokens = ['It', 'is', adj.en, 'for', 'my ' + human.en, 'to', verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['of', 'with', 'to'];
    var ja = '私の' + human.ja.split('、')[0] + 'が' + (obj ? objectJa(obj) + objParticle(verb) : '') + JL.dictOnly(verb.ja) + 'ことは' + JL.adjPredicate(adj.ja, {});
    return record('it-for-to', 3, tokens, 3, distractors, ja, 'affirmative');
  });
  /* too ~ to / ~ enough to は、形容詞と動作の間に因果関係が必要
     (例: "too interesting to run" は無関係で不自然) なので、
     意味の通る組み合わせだけを手作りする。 */
  function tokenizeFind(sentence, word) {
    var words = sentence.replace(/[.?!]$/, '').split(' ');
    var idx = words.map(function (w) { return w.toLowerCase(); }).indexOf(word.toLowerCase());
    return { tokens: words, blankIndex: idx };
  }
  var TOO_TO_EXAMPLES = [
    ['I am too tired to walk anymore.', '私は疲れすぎてこれ以上歩けません'],
    ['The box is too heavy to carry.', 'その箱は重すぎて運べません'],
    ['This question is too difficult to answer.', 'この質問は難しすぎて答えられません'],
    ['He is too busy to help you today.', '彼は忙しすぎて今日あなたを手伝えません'],
    ['The soup is too hot to drink now.', 'そのスープは熱すぎて今は飲めません'],
    ['She is too young to drive a car.', '彼女は若すぎて車を運転できません'],
    ['This bag is too expensive to buy.', 'このかばんは高すぎて買えません'],
    ['I am too sleepy to study now.', '私は眠すぎて今は勉強できません'],
    ['The water is too cold to swim in.', 'その水は冷たすぎて泳げません'],
    ['He is too short to reach the shelf.', '彼は背が低すぎてその棚に届きません'],
    ['It is too dark to read a book here.', 'ここは暗すぎて本を読めません'],
    ['This box is too small to put the books in.', 'この箱は小さすぎて本を入れられません']
  ];
  reg('too-to', 'too ~ to 構文', 3, function () {
    var ex = pick(TOO_TO_EXAMPLES);
    var built = tokenizeFind(ex[0], 'too');
    var distractors = ['so', 'very', 'enough'];
    return record('too-to', 3, built.tokens, built.blankIndex, distractors, ex[1], 'affirmative');
  });
  var ENOUGH_TO_EXAMPLES = [
    ['She is old enough to drive a car.', '彼女は十分年をとっているので、車を運転することができます'],
    ['He is strong enough to carry the box.', '彼は十分強いので、その箱を運ぶことができます'],
    ['I am tall enough to reach the shelf.', '私は十分背が高いので、その棚に届きます'],
    ['You are fast enough to win the race.', 'あなたは十分速いので、そのレースに勝つことができます'],
    ['This room is warm enough to sleep in.', 'この部屋は十分暖かいので、眠ることができます'],
    ['The water is clean enough to drink.', 'その水は十分きれいなので、飲むことができます'],
    ['He is brave enough to speak in front of many people.', '彼は十分勇敢なので、多くの人の前で話すことができます'],
    ['She is calm enough to solve the problem.', '彼女は十分穏やかなので、その問題を解くことができます'],
    ['The bridge is safe enough to cross.', 'その橋は十分安全なので、渡ることができます'],
    ['I am smart enough to answer the question.', '私は十分賢いので、その質問に答えることができます'],
    ['It is quiet enough to study here.', 'ここは十分静かなので、勉強することができます'],
    ['He is young enough to run fast.', '彼は十分若いので、速く走ることができます']
  ];
  reg('enough-to', 'enough to 構文', 3, function () {
    var ex = pick(ENOUGH_TO_EXAMPLES);
    var built = tokenizeFind(ex[0], 'enough');
    var distractors = ['too', 'so', 'very'];
    return record('enough-to', 3, built.tokens, built.blankIndex, distractors, ex[1], 'affirmative');
  });

  /* ---- 42) 受動態 現在 / 43) 過去 / 44) 助動詞+受動態 ----
     受動態の主語は、その動詞が自然に取りうる目的語(objectFor)から選び、
     意味の通らない組み合わせ(例: a stamp is cooked)を避ける。 */
  reg('passive-present', '受動態（現在）', 3, function () {
    var verb = pick(ACTION_TRANS);
    var subjObj = objectFor(verb);
    verb = applyJaOverride(verb, subjObj);
    var be = 'is';
    var neg = Math.random() < 0.3;
    var pp1 = L.verbPP(verb);
    var tokens = [L.withArticle(subjObj.word), neg ? be + ' not' : be, pp1, 'by', 'many people'];
    /* 規則動詞は過去形=過去分詞形になるため、正解と同じ文字列が
       選択肢に重複しないようフィルタする */
    var distractors = [L.verbBase(verb), L.verbIng(verb), L.verbPast(verb)].filter(function (x) { return x !== pp1; });
    var ja = objectJa(subjObj) + 'は多くの人に' + JL.passivePolite(verb.ja, 'present', neg);
    return record('passive-present', 3, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });
  reg('passive-past', '受動態（過去）', 3, function () {
    var verb = pick(ACTION_TRANS);
    var subjObj = objectFor(verb);
    verb = applyJaOverride(verb, subjObj);
    var was = 'was';
    var neg = Math.random() < 0.3;
    var pp2 = L.verbPP(verb);
    var tokens = [L.withArticle(subjObj.word), neg ? was + ' not' : was, pp2, 'by', 'him'];
    var distractors = [L.verbBase(verb), L.verbIng(verb), L.verbPast(verb)].filter(function (x) { return x !== pp2; });
    var ja = objectJa(subjObj) + 'は彼に' + JL.passivePolite(verb.ja, 'past', neg);
    return record('passive-past', 3, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });
  reg('passive-modal', '受動態（助動詞+受動態）', 3, function () {
    var verb = pick(ACTION_TRANS);
    var subjObj = objectFor(verb);
    verb = applyJaOverride(verb, subjObj);
    var modal = pick(['can', 'must', 'should']);
    var pp3 = L.verbPP(verb);
    var tokens = [L.withArticle(subjObj.word), modal, 'be', pp3, 'here'];
    var distractors = [L.verbIng(verb), L.verbBase(verb), L.verbPast(verb)].filter(function (x) { return x !== pp3; });
    var ja = objectJa(subjObj) + 'はここで' + JL.passivePolite(verb.ja, 'present', false);
    return record('passive-modal', 3, tokens, 3, distractors, ja, 'affirmative');
  });

  /* ---- 45) 現在分詞の後置修飾 / 46) 過去分詞の後置修飾 ---- */
  reg('participle-ing', '現在分詞の後置修飾', 3, function () {
    var human = pick(HUMANS);
    var verb = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var ing = L.verbIng(verb);
    var tokens = ['The', human.en, ing].concat(obj ? [objectPhrase(obj)] : []).concat(['is', 'my friend']);
    var distractors = [L.verbBase(verb), L.verbPast(verb), L.verbPP(verb)];
    var ja = (obj ? objectJa(obj) + objParticle(verb) : '') + JL.dictOnly(verb.ja) + 'その' + human.ja.split('、')[0] + 'は私の友達です';
    return record('participle-ing', 3, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('participle-pp', '過去分詞の後置修飾', 3, function () {
    var verb = pick(ACTION_TRANS);
    var thingObj = objectFor(verb);
    verb = applyJaOverride(verb, thingObj);
    var thing = thingObj.word;
    var pp = L.verbPP(verb);
    var tokens = ['The', thing.en, pp, 'by', 'her', 'is', 'nice'];
    var distractors = [L.verbBase(verb), L.verbIng(verb), L.verbPast(verb)].filter(function (x) { return x !== pp; });
    var ja = '彼女に' + JL.passiveDict(verb.ja) + 'その' + thing.ja.split('、')[0] + 'は素敵です';
    return record('participle-pp', 3, tokens, 2, distractors, ja, 'affirmative');
  });

  /* ---- 47-51) 関係代名詞 ---- */
  reg('relative-who', '関係代名詞（who）', 3, function () {
    var human = pick(HUMANS);
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var tokens = ['I', 'know', L.withArticle(human), 'who', L.verbS(verb)].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['which', 'where', 'whose'];
    var ja = '私は' + (obj ? objectJa(obj) + objParticle(verb) : '') + JL.dictOnly(verb.ja) + human.ja.split('、')[0] + 'を知っています';
    return record('relative-who', 3, tokens, 3, distractors, ja, 'affirmative');
  });
  var THING_AGENTS = ['machine', 'robot', 'car', 'train', 'computer', 'phone', 'bike'].map(byEnNoun);
  var MACHINE_VERBS = ['run', 'work', 'stop', 'start', 'help', 'carry', 'arrive', 'travel']
    .map(function (en) { return byEnPos(en, 'v'); }).filter(Boolean);
  reg('relative-which', '関係代名詞（which/that）', 3, function () {
    var thing = pick(THING_AGENTS);
    var verb = pick(MACHINE_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var tokens = ['This', 'is', L.withArticle(thing), 'which', L.presentForm(verb, '3sg')].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['who', 'whose', 'where'];
    var ja = 'これは' + (obj ? objectJa(obj) + objParticle(verb) : '') + JL.dictOnly(verb.ja) + thing.ja.split('、')[0] + 'です';
    return record('relative-which', 3, tokens, 3, distractors, ja, 'affirmative');
  });
  /* whose の後の名詞ごとに、意味的に自然な形容詞だけを対応させる
     (例: 「声が長い」「自転車が暑い」のような組み合わせを避ける) */
  var POSSESSABLE_ADJ = {
    name: ['famous', 'popular', 'common'],
    bag: ['big', 'small', 'heavy', 'light', 'new', 'expensive'],
    dog: ['big', 'small', 'cute', 'friendly', 'brave', 'clever'],
    cat: ['big', 'small', 'cute', 'clever'],
    bike: ['new', 'fast', 'expensive', 'light', 'heavy'],
    phone: ['new', 'expensive', 'small', 'convenient'],
    house: ['big', 'small', 'new', 'warm', 'beautiful'],
    car: ['new', 'expensive', 'fast', 'big', 'small'],
    hair: ['long', 'short', 'beautiful'],
    voice: ['loud', 'quiet', 'beautiful', 'low', 'high']
  };
  var POSSESSABLE = Object.keys(POSSESSABLE_ADJ).map(byEnNoun);
  reg('relative-whose', '関係代名詞（whose）', 3, function () {
    var human = pick(HUMANS);
    var thing = pick(POSSESSABLE);
    var adj = byEnPos(pick(POSSESSABLE_ADJ[thing.en]), 'adj');
    var tokens = ['I', 'know', L.withArticle(human), 'whose', thing.en, 'is', adj.en];
    var distractors = ['who', 'which', 'that'];
    var ja = '私は' + thing.ja.split('、')[0] + 'が' + JL.adjAttributive(adj.ja) + human.ja.split('、')[0] + 'を知っています';
    return record('relative-whose', 3, tokens, 3, distractors, ja, 'affirmative');
  });
  reg('relative-where', '関係副詞（where）', 3, function () {
    var place = pick(PLACES);
    var human = pick(HUMANS);
    var tokens = ['This', 'is', 'the', place.en, 'where', 'my ' + human.en, 'works'];
    var distractors = ['which', 'who', 'when'];
    var ja = 'ここは私の' + human.ja.split('、')[0] + 'が働いている' + place.ja.split('、')[0] + 'です';
    return record('relative-where', 3, tokens, 4, distractors, ja, 'affirmative');
  });
  reg('relative-when', '関係副詞（when）', 3, function () {
    var timeWord = pick(['day', 'year', 'time', 'moment'].map(byEn));
    /* 主節が固定で "remember" を使うため、従属節にも remember を選ぶと
       "I remember ... when I remembered ..." のように不自然に重複する */
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR).filter(function (v) { return v.en !== 'remember'; }));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    verb = applyJaOverride(verb, obj);
    var tokens = ['I', 'remember', 'the', timeWord.en, 'when', 'I', L.verbPast(verb)].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['where', 'which', 'who'];
    var ja = '私は' + (obj ? objectJa(obj) + objParticle(verb) : '') + taF(verb) + timeWord.ja.split('、')[0] + 'を覚えています';
    return record('relative-when', 3, tokens, 4, distractors, ja, 'affirmative');
  });

  /* ---- 52) 接続詞（意味的に自然な例文を手作りし、ランダムな節同士を
     組み合わせて不自然な因果関係になるのを防ぐ） ---- */
  var CONJ_LIST = ['when', 'if', 'because', 'although', 'while', 'before', 'after', 'until', 'since', 'so that'];
  var CONJ_EXAMPLES = {
    when: [
      ['I was watching TV when the phone rang.', '電話が鳴ったとき、私はテレビを見ていました'],
      ['She was cooking dinner when I got home.', '私が家に着いたとき、彼女は夕食を作っていました'],
      ['He was sleeping when the earthquake happened.', '地震が起きたとき、彼は眠っていました'],
      ['I lived in Osaka when I was young.', '私が若かったとき、大阪に住んでいました'],
      ['We were surprised when we heard the news.', 'そのニュースを聞いたとき、私たちは驚きました'],
      ['I will call you when I arrive at the station.', '駅に着いたとき、あなたに電話します'],
      ['He smiled when he saw the dog.', '彼はその犬を見たとき、微笑みました'],
      ['They were playing soccer when it started to rain.', '雨が降り始めたとき、彼らはサッカーをしていました'],
      ['I felt happy when I passed the exam.', '試験に合格したとき、私はうれしく感じました'],
      ['She was studying English when her friend visited.', '友達が訪ねてきたとき、彼女は英語を勉強していました'],
      ['My father was young when he moved to Tokyo.', '父は東京に引っ越したとき、若かったです'],
      ['I always wash my hands when I come home.', '私は家に帰ってきたとき、いつも手を洗います']
    ],
    if: [
      ['I will stay home if it rains tomorrow.', 'もし明日雨が降るなら、私は家にいます'],
      ['You will be late if you don’t hurry.', '急がなければ、あなたは遅刻するでしょう'],
      ['I will help you if you need help.', '助けが必要なら、私が手伝います'],
      ['She will be happy if you come to the party.', 'あなたがパーティーに来るなら、彼女は喜ぶでしょう'],
      ['We can go to the beach if the weather is nice.', '天気が良ければ、私たちは海に行けます'],
      ['You will pass the test if you study hard.', '一生懸命勉強すれば、あなたはテストに合格するでしょう'],
      ['I will buy the book if it is not expensive.', 'それが高くなければ、私はその本を買います'],
      ['He will get angry if you are late.', 'あなたが遅れれば、彼は怒るでしょう'],
      ['You can use my pen if you want.', '欲しいなら、私のペンを使っていいです'],
      ['I will go camping if it doesn’t rain.', '雨が降らなければ、私はキャンプに行きます'],
      ['Please ask me if you have any questions.', '質問があれば、私に聞いてください'],
      ['We will miss the train if we don’t leave now.', '今出発しなければ、私たちは電車に乗り遅れるでしょう']
    ],
    because: [
      ['I stayed home because it was raining.', '雨が降っていたので、私は家にいました'],
      ['She was tired because she worked hard.', '一生懸命働いたので、彼女は疲れていました'],
      ['He couldn’t come because he was sick.', '病気だったので、彼は来られませんでした'],
      ['I like this song because the melody is beautiful.', 'メロディーが美しいので、私はこの歌が好きです'],
      ['We were late because the train stopped.', '電車が止まったので、私たちは遅れました'],
      ['I bought an umbrella because it started to rain.', '雨が降り始めたので、私は傘を買いました'],
      ['She studies hard because she wants to be a doctor.', '医者になりたいので、彼女は一生懸命勉強します'],
      ['He was happy because his team won the game.', 'チームが試合に勝ったので、彼はうれしかったです'],
      ['I couldn’t sleep because it was too noisy.', 'うるさすぎたので、私は眠れませんでした'],
      ['They canceled the picnic because the weather was bad.', '天気が悪かったので、彼らはピクニックを中止しました'],
      ['I trust him because he always tells the truth.', '彼はいつも本当のことを言うので、私は彼を信頼しています'],
      ['We stayed inside because it was very cold.', 'とても寒かったので、私たちは中にいました']
    ],
    although: [
      ['We went for a walk although it was raining.', '雨が降っていましたが、私たちは散歩に行きました'],
      ['He is still active although he is old.', '彼は年を取っていますが、まだ元気です'],
      ['She smiled although she was sad.', '彼女は悲しかったですが、微笑みました'],
      ['I enjoyed the movie although it was long.', 'その映画は長かったですが、私は楽しみました'],
      ['They kept playing although it was dark.', '暗かったですが、彼らは遊び続けました'],
      ['He passed the test although he didn’t study much.', 'あまり勉強しませんでしたが、彼はテストに合格しました'],
      ['I like him although he is sometimes strict.', '彼は時々厳しいですが、私は彼が好きです'],
      ['We finished the work although we were very busy.', 'とても忙しかったですが、私たちはその仕事を終えました'],
      ['She went to school although she had a headache.', '頭痛がありましたが、彼女は学校に行きました'],
      ['The plan succeeded although we had little time.', '時間があまりありませんでしたが、その計画は成功しました'],
      ['He stayed calm although he was surprised.', '驚きましたが、彼は落ち着いていました'],
      ['I trust her although I don’t know her well.', '彼女のことをよく知りませんが、私は彼女を信頼しています']
    ],
    while: [
      ['My mother was cooking while I was cleaning the room.', '私が部屋を掃除しているあいだ、母は料理をしていました'],
      ['I listened to music while I did my homework.', '宿題をしているあいだ、私は音楽を聞きました'],
      ['He fell asleep while he was watching TV.', 'テレビを見ているあいだ、彼は眠ってしまいました'],
      ['She waited outside while I was talking to the teacher.', '私が先生と話しているあいだ、彼女は外で待っていました'],
      ['Please be quiet while I am studying.', '私が勉強しているあいだ、静かにしてください'],
      ['The phone rang while we were having dinner.', '私たちが夕食を食べているあいだ、電話が鳴りました'],
      ['I took some pictures while we were traveling.', '私たちが旅行しているあいだ、私は写真を撮りました'],
      ['He read a book while he was waiting for the bus.', 'バスを待っているあいだ、彼は本を読みました'],
      ['She smiled while she was talking on the phone.', '電話で話しているあいだ、彼女は微笑んでいました'],
      ['I found my key while I was cleaning the desk.', '机を掃除しているあいだ、私は鍵を見つけました'],
      ['We sang songs while we were walking home.', '家に歩いて帰るあいだ、私たちは歌を歌いました'],
      ['He kept smiling while everyone was laughing.', 'みんなが笑っているあいだ、彼は笑い続けていました']
    ],
    before: [
      ['I always wash my hands before I eat dinner.', '夕食を食べる前に、私はいつも手を洗います'],
      ['Please finish your homework before you watch TV.', 'テレビを見る前に、宿題を終えてください'],
      ['She checked her bag before she left home.', '家を出る前に、彼女はかばんを確認しました'],
      ['We should study before we take the test.', 'テストを受ける前に、私たちは勉強するべきです'],
      ['He always stretches before he plays soccer.', 'サッカーをする前に、彼はいつもストレッチをします'],
      ['I want to visit Kyoto before I go back to America.', 'アメリカに帰る前に、私は京都を訪れたいです'],
      ['Turn off the light before you go to bed.', '寝る前に、電気を消してください'],
      ['They cleaned the room before their guests arrived.', 'お客さんが到着する前に、彼らは部屋を掃除しました'],
      ['I always check the weather before I go out.', '外に出る前に、私はいつも天気を確認します'],
      ['She practiced a lot before the concert started.', 'コンサートが始まる前に、彼女はたくさん練習しました'],
      ['Wash your hands before you cook.', '料理をする前に、手を洗いなさい'],
      ['We arrived at the station before the train left.', '電車が出る前に、私たちは駅に着きました']
    ],
    after: [
      ['I always brush my teeth after I eat breakfast.', '朝食を食べた後で、私はいつも歯を磨きます'],
      ['She felt relieved after she finished the exam.', '試験を終えた後で、彼女は安心しました'],
      ['We went home after the movie ended.', '映画が終わった後で、私たちは家に帰りました'],
      ['He took a shower after he played soccer.', 'サッカーをした後で、彼はシャワーを浴びました'],
      ['I usually do my homework after I have dinner.', '夕食を食べた後で、私はたいてい宿題をします'],
      ['They cleaned the classroom after school finished.', '学校が終わった後で、彼らは教室を掃除しました'],
      ['She called me after she arrived at the airport.', '空港に着いた後で、彼女は私に電話しました'],
      ['We talked about the trip after we came back.', '私たちが戻った後で、旅行について話しました'],
      ['He became famous after he won the contest.', 'コンテストに勝った後で、彼は有名になりました'],
      ['I felt much better after I got some sleep.', '少し眠った後で、私はずっと気分が良くなりました'],
      ['We went outside after the rain stopped.', '雨がやんだ後で、私たちは外に出ました'],
      ['She washed the dishes after everyone finished eating.', 'みんなが食べ終わった後で、彼女はお皿を洗いました']
    ],
    until: [
      ['I waited at the station until the train arrived.', '電車が着くまで、私は駅で待ちました'],
      ['Please stay here until I come back.', '私が戻るまで、ここにいてください'],
      ['She practiced the piano until it got dark.', '暗くなるまで、彼女はピアノを練習しました'],
      ['We won’t start the game until everyone is ready.', 'みんなが準備できるまで、私たちは試合を始めません'],
      ['He studied until midnight last night.', '昨夜、彼は真夜中まで勉強しました'],
      ['I will wait until you finish your work.', 'あなたが仕事を終えるまで、私は待ちます'],
      ['The children played until their mother called them.', '母親が呼ぶまで、子どもたちは遊びました'],
      ['She kept singing until the song ended.', '歌が終わるまで、彼女は歌い続けました'],
      ['We stayed at the party until it was over.', '終わるまで、私たちはパーティーにいました'],
      ['He didn’t give up until he solved the problem.', '問題を解くまで、彼はあきらめませんでした'],
      ['I will not eat until everyone arrives.', 'みんなが着くまで、私は食べません'],
      ['They worked until the sun went down.', '太陽が沈むまで、彼らは働きました']
    ],
    since: [
      ['I have lived in Tokyo since I was born.', '生まれてから、私はずっと東京に住んでいます'],
      ['She has studied English since she was five.', '5歳のときから、彼女はずっと英語を勉強しています'],
      ['We have been friends since we met in elementary school.', '小学校で出会ってから、私たちはずっと友達です'],
      ['He has worked here since he graduated from college.', '大学を卒業してから、彼はずっとここで働いています'],
      ['I haven’t seen him since he moved to Osaka.', '彼が大阪に引っ越してから、私は彼に会っていません'],
      ['She has played the piano since she was a child.', '子どものときから、彼女はずっとピアノを弾いています'],
      ['It has been raining since this morning.', '今朝から、ずっと雨が降っています'],
      ['We have known each other since we were young.', '若いときから、私たちはお互いを知っています'],
      ['He has been busy since the new project started.', '新しいプロジェクトが始まってから、彼はずっと忙しいです'],
      ['I have kept this photo since I took it in Kyoto.', '京都でそれを撮ってから、私はこの写真をずっと持っています'],
      ['She has felt better since she started exercising.', '運動を始めてから、彼女はずっと調子が良いです'],
      ['They have lived here since the house was built.', 'その家が建ってから、彼らはずっとここに住んでいます']
    ],
    'so that': [
      ['I studied hard so that I could pass the exam.', '試験に合格できるように、私は一生懸命勉強しました'],
      ['She spoke slowly so that everyone could understand.', 'みんなが理解できるように、彼女はゆっくり話しました'],
      ['He saved money so that he could buy a new bike.', '新しい自転車を買えるように、彼はお金を貯めました'],
      ['We left early so that we could catch the first train.', '始発電車に乗れるように、私たちは早く出発しました'],
      ['I wrote it down so that I would not forget it.', '忘れないように、私はそれを書き留めました'],
      ['She practiced every day so that she could win the contest.', 'コンテストに勝てるように、彼女は毎日練習しました'],
      ['He turned down the TV so that the baby could sleep.', '赤ちゃんが眠れるように、彼はテレビの音を小さくしました'],
      ['We arrived early so that we could get good seats.', '良い席が取れるように、私たちは早く着きました'],
      ['I opened the window so that fresh air could come in.', '新鮮な空気が入るように、私は窓を開けました'],
      ['She explained it again so that we could understand better.', '私たちがもっと理解できるように、彼女はもう一度説明しました'],
      ['He worked hard so that his family could live comfortably.', '家族が快適に暮らせるように、彼は一生懸命働きました'],
      ['I set an alarm so that I would not be late.', '遅刻しないように、私は目覚まし時計をセットしました']
    ]
  };
  function buildConjTokens(sentence, cw) {
    var words = sentence.replace(/[.?!]$/, '').split(' ');
    var cwWords = cw.split(' ');
    for (var i = 0; i <= words.length - cwWords.length; i++) {
      var slice = words.slice(i, i + cwWords.length).join(' ').toLowerCase();
      if (slice === cw.toLowerCase()) {
        var merged = words.slice(0, i).concat([words.slice(i, i + cwWords.length).join(' ')]).concat(words.slice(i + cwWords.length));
        return { tokens: merged, blankIndex: i };
      }
    }
    return null;
  }
  CONJ_LIST.forEach(function (cw) {
    reg('conj-' + cw.replace(/ /g, ''), '接続詞（' + cw + '）', 2, function () {
      var ex = pick(CONJ_EXAMPLES[cw]);
      var built = buildConjTokens(ex[0], cw);
      var distractors = CONJ_LIST.filter(function (x) { return x !== cw; }).slice(0, 3);
      return record('conj-' + cw, 2, built.tokens, built.blankIndex, distractors, ex[1], 'affirmative');
    });
  });

  /* ---- 疑問詞 ---- */
  var WH_LIST = [
    { w: 'what', ja: '何を', needsObj: true }, { w: 'who', ja: '誰を', needsObj: true }, { w: 'where', ja: 'どこで', needsObj: false },
    { w: 'when', ja: 'いつ', needsObj: false }, { w: 'why', ja: 'なぜ', needsObj: false }, { w: 'how', ja: 'どうやって', needsObj: false }
  ];
  var WH_VERBS = DEMO_INTR.concat(['eat', 'play', 'study', 'watch', 'read', 'buy', 'make'].map(function (en) { return byEnPos(en, 'v'); }));
  WH_LIST.forEach(function (wh) {
    reg('wh-' + wh.w, '疑問詞（' + wh.w + '）', 1, function () {
      var subj = subjectProfile();
      var pn = personNum(subj);
      var verb = wh.needsObj ? pick(DEMO_TRANS) : pick(WH_VERBS);
      var doWord = pn === '3sg' ? 'does' : 'do';
      var tokens = [cap(wh.w), doWord, subj.en, verb.en];
      var distractors = WH_LIST.map(function (x) { return x.w; }).filter(function (x) { return x !== wh.w; }).slice(0, 3);
      var ja = subj.ja + 'は' + wh.ja + jaVerbForm(verb, 'present', false) + 'か';
      var d = record('wh-' + wh.w, 1, tokens, 0, distractors, ja, 'question');
      d.full = mkEnQ(tokens);
      return d;
    });
  });

  /* ---- 相関表現 ---- */
  reg('not-only-but-also', 'not only ~ but also …', 3, function () {
    var subj = subjectProfile();
    var a1 = pick(ADJ_PERSON), a2 = pick(ADJ_PERSON.filter(function (w) { return w.en !== a1.en; }));
    var tokens = [subj.en, beFor(subj), 'not', 'only', a1.en, 'but', 'also', a2.en];
    var distractors = ['and', 'or', 'so'];
    var ja = subj.ja + 'は' + JL.adjAttributive(a1.ja) + 'だけでなく' + JL.adjPredicate(a2.ja, {});
    return record('not-only-but-also', 3, tokens, 6, distractors, ja, 'affirmative');
  });
  reg('both-and', 'both A and B', 2, function () {
    var n1 = pick(HUMANS), n2 = pick(HUMANS.filter(function (w) { return w.en !== n1.en; }));
    var tokens = ['Both', 'my ' + n1.en, 'and', 'my ' + n2.en, 'are', 'kind'];
    var distractors = ['either', 'neither', 'or'];
    var ja = '私の' + n1.ja.split('、')[0] + 'も私の' + n2.ja.split('、')[0] + 'も両方とも親切です';
    return record('both-and', 2, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('either-or', 'either A or B', 2, function () {
    var n1 = pick(HUMANS), n2 = pick(HUMANS.filter(function (w) { return w.en !== n1.en; }));
    var tokens = ['Either', 'my ' + n1.en, 'or', 'my ' + n2.en, 'is', 'right'];
    var distractors = ['both', 'neither', 'and'];
    var ja = '私の' + n1.ja.split('、')[0] + 'か私の' + n2.ja.split('、')[0] + 'のどちらかが正しいです';
    return record('either-or', 2, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('neither-nor', 'neither A nor B', 3, function () {
    var n1 = pick(HUMANS), n2 = pick(HUMANS.filter(function (w) { return w.en !== n1.en; }));
    var tokens = ['Neither', 'my ' + n1.en, 'nor', 'my ' + n2.en, 'is', 'here'];
    var distractors = ['both', 'either', 'and'];
    var ja = '私の' + n1.ja.split('、')[0] + 'も私の' + n2.ja.split('、')[0] + 'もここにいません';
    return record('neither-nor', 3, tokens, 2, distractors, ja, 'negative');
  });

  /* ---- 数量表現 ---- */
  var QTY_COUNTABLE = ['book', 'pen', 'friend', 'question', 'apple', 'chair', 'dog', 'bag', 'ball', 'letter'].map(byEnNoun);
  var QTY_UNCOUNTABLE = ['water', 'time', 'money', 'homework', 'rice', 'milk', 'information', 'bread'].map(byEnNoun);
  reg('many-much', 'many / much', 1, function () {
    var useMany = Math.random() < 0.5;
    var noun = pick(useMany ? QTY_COUNTABLE : QTY_UNCOUNTABLE);
    var np = useMany ? L.pluralize(noun) : noun.en;
    var word = useMany ? 'many' : 'much';
    var tokens = ['I', "don't", 'have', word, np];
    var distractors = ['many', 'much', 'a lot of'].filter(function (x) { return x !== word; });
    var ja = '私は' + noun.ja.split('、')[0] + 'をたくさん持っていません';
    return record('many-much', 1, tokens, 3, distractors, ja, 'negative');
  });
  reg('few-little', 'few / little', 2, function () {
    var useFew = Math.random() < 0.5;
    var noun = pick(useFew ? QTY_COUNTABLE : QTY_UNCOUNTABLE);
    var np = useFew ? L.pluralize(noun) : noun.en;
    var word = useFew ? 'few' : 'little';
    var tokens = ['I', 'have', word, np];
    var distractors = ['few', 'little', 'a few', 'a little'].filter(function (x) { return x !== word; }).slice(0, 3);
    var ja = '私は' + noun.ja.split('、')[0] + 'がほとんどありません';
    return record('few-little', 2, tokens, 1, distractors, ja, 'affirmative');
  });

  /* ---- 熟語ドリル (すべて固定の自然な例文。主語だけ安全にバリエーションさせる) ---- */
  var IDIOM_EXAMPLES = [
    { words: ['look', 'for'], objEn: 'my key', objJa: '私の鍵を' },
    { words: ['look', 'after'], objEn: 'my little sister', objJa: '妹の' },
    { words: ['look', 'forward', 'to'], objEn: 'the summer vacation', objJa: '夏休みを' },
    { words: ['take', 'care', 'of'], objEn: 'the dog', objJa: 'その犬の' },
    { words: ['get', 'on'], objEn: 'the bus', objJa: 'そのバスに' },
    { words: ['get', 'off'], objEn: 'the train', objJa: 'その電車を' },
    { words: ['get', 'along', 'with'], objEn: 'my classmates', objJa: 'クラスメートと' },
    { words: ['turn', 'on'], objEn: 'the light', objJa: '明かりを' },
    { words: ['turn', 'off'], objEn: 'the TV', objJa: 'テレビを' },
    { words: ['give', 'up'], objEn: 'the plan', objJa: 'その計画を' },
    { words: ['run', 'out', 'of'], objEn: 'time', objJa: '時間を' },
    { words: ['wait', 'for'], objEn: 'the bus', objJa: 'バスを' },
    { words: ['listen', 'to'], objEn: 'music', objJa: '音楽を' },
    { words: ['talk', 'about'], objEn: 'the movie', objJa: 'その映画について' },
    { words: ['think', 'about'], objEn: 'the future', objJa: '将来について' },
    { words: ['arrive', 'at'], objEn: 'the station', objJa: 'その駅に' },
    { words: ['graduate', 'from'], objEn: 'junior high school', objJa: '中学校を' },
    { words: ['depend', 'on'], objEn: 'his parents', objJa: '両親に' },
    { words: ['agree', 'with'], objEn: 'your idea', objJa: 'あなたの考えに' },
    { words: ['come', 'from'], objEn: 'Japan', objJa: '日本' },
    { words: ['find', 'out'], objEn: 'the truth', objJa: '真実を' },
    { words: ['pick', 'up'], objEn: 'the pen', objJa: 'そのペンを' },
    { words: ['try', 'on'], objEn: 'the shoes', objJa: 'その靴を' },
    { words: ['hand', 'in'], objEn: 'the report', objJa: 'そのレポートを' },
    { words: ['grow', 'up'], objEn: '', objJa: '' },
    { words: ['go', 'on'], objEn: '', objJa: '' },
    { words: ['stand', 'up', 'for'], objEn: 'his friend', objJa: '友達を' },
    { words: ['make', 'friends', 'with'], objEn: 'new students', objJa: '新しい生徒たちと' },
    { words: ['come', 'true'], objEn: '', objJa: '' },
    { words: ['show', 'up'], objEn: '', objJa: '' },
    { words: ['break', 'down'], objEn: '', objJa: '' },
    { words: ['calm', 'down'], objEn: '', objJa: '' },
    { words: ['carry', 'out'], objEn: 'the plan', objJa: 'その計画を' },
    { words: ['deal', 'with'], objEn: 'the problem', objJa: 'その問題に' },
    { words: ['get', 'ready'], objEn: 'for school', objJa: '学校に行く' },
    { words: ['keep', 'on'], objEn: 'studying', objJa: '勉強し' },
    { words: ['take', 'after'], objEn: 'his father', objJa: '父親に' },
    { words: ['throw', 'away'], objEn: 'the trash', objJa: 'ごみを' },
    { words: ['write', 'down'], objEn: 'the answer', objJa: 'その答えを' },
    { words: ['watch', 'out', 'for'], objEn: 'cars', objJa: '車に' },
    { words: ['believe', 'in'], objEn: 'himself', objJa: '自分自身を' }
  ];
  reg('idiom-drill', '熟語・熟定表現', 2, function () {
    var idiom = pick(IDIOM_EXAMPLES);
    var words = idiom.words;
    var keyIdx = Math.floor(words.length / 2);
    var subj = subjectProfile();
    var firstVerb = byEnPos(words[0], 'v');
    var head = firstVerb ? L.presentForm(firstVerb, personNum(subj)) : words[0];
    var restWords = words.slice(1);
    var tokens = [subj.en, head].concat(restWords);
    if (idiom.objEn) tokens = tokens.concat([idiom.objEn]);
    var idiomKeyPos = 1 + keyIdx;
    var otherPreps = pickN(['to', 'for', 'of', 'in', 'on', 'at', 'with', 'from', 'up', 'out', 'off', 'about'].filter(function (p) { return p !== words[keyIdx]; }), 3);
    var ja = subj.ja + 'は' + idiom.objJa + wordsToJa(words);
    return record('idiom-drill', 2, tokens, idiomKeyPos, otherPreps, ja, 'affirmative');
  });
  var IDIOM_JA_MAP = {
    'look for': '探します', 'look after': '世話をします', 'look forward to': '楽しみにしています',
    'take care of': '世話をします', 'get on': '乗ります', 'get off': '降ります',
    'get along with': 'うまくやっています', 'turn on': 'つけます', 'turn off': '消します',
    'give up': 'あきらめます', 'run out of': '使い果たします', 'wait for': '待ちます',
    'listen to': '聞きます', 'talk about': '話します', 'think about': '考えます',
    'arrive at': '到着します', 'graduate from': '卒業します', 'depend on': '頼ります',
    'agree with': '同意します', 'come from': '出身です', 'find out': '見つけ出します',
    'pick up': '拾います', 'try on': '試着します', 'hand in': '提出します',
    'grow up': '成長します', 'go on': '続けます', 'stand up for': '守ります',
    'make friends with': '友達になります', 'come true': '実現します', 'show up': '現れます',
    'break down': '故障します', 'calm down': '落ち着きます', 'carry out': '実行します',
    'deal with': '対処します', 'get ready': '準備をします', 'keep on': '続けます',
    'take after': '似ています', 'throw away': '捨てます', 'write down': '書き留めます',
    'watch out for': '気をつけます', 'believe in': '信じます'
  };
  function wordsToJa(words) { return IDIOM_JA_MAP[words.join(' ')] || ''; }

  /* ---- 前置詞ドリル (場所や状況に合った固定の例文) ---- */
  var PREP_EXAMPLES = [
    { tokens: ['The', 'pen', 'is', 'in', 'the', 'bag'], prep: 'in', ja: 'ペンはかばんの中にあります' },
    { tokens: ['The', 'book', 'is', 'on', 'the', 'desk'], prep: 'on', ja: '本は机の上にあります' },
    { tokens: ['The', 'cat', 'is', 'under', 'the', 'table'], prep: 'under', ja: '猫はテーブルの下にいます' },
    { tokens: ['The', 'station', 'is', 'near', 'the', 'park'], prep: 'near', ja: '駅は公園の近くにあります' },
    { tokens: ['The', 'bike', 'is', 'in', 'front', 'of', 'the', 'house'], prep: 'front', ja: '自転車は家の前にあります' },
    { tokens: ['The', 'garden', 'is', 'behind', 'the', 'house'], prep: 'behind', ja: '庭は家の後ろにあります' },
    { tokens: ['The', 'bank', 'is', 'between', 'the', 'school', 'and', 'the', 'station'], prep: 'between', ja: '銀行は学校と駅の間にあります' },
    { tokens: ['This', 'song', 'is', 'popular', 'among', 'young', 'people'], prep: 'among', ja: 'この歌は若者の間で人気があります' },
    { tokens: ['The', 'plane', 'is', 'flying', 'above', 'the', 'clouds'], prep: 'above', ja: '飛行機は雲の上を飛んでいます' },
    { tokens: ['The', 'fish', 'is', 'swimming', 'below', 'the', 'surface'], prep: 'below', ja: '魚は水面の下を泳いでいます' },
    { tokens: ['The', 'bridge', 'goes', 'across', 'the', 'river'], prep: 'across', ja: 'その橋は川を横切っています' },
    { tokens: ['The', 'train', 'goes', 'through', 'the', 'tunnel'], prep: 'through', ja: '電車はトンネルを通ります' },
    { tokens: ['The', 'cat', 'jumped', 'into', 'the', 'box'], prep: 'into', ja: '猫は箱の中へ飛び込みました' },
    { tokens: ['We', 'walked', 'along', 'the', 'river'], prep: 'along', ja: '私たちは川に沿って歩きました' },
    { tokens: ['It', 'rained', 'during', 'the', 'trip'], prep: 'during', ja: '旅行の間に雨が降りました' },
    { tokens: ['She', 'is', 'waiting', 'at', 'the', 'station'], prep: 'at', ja: '彼女は駅で待っています' },
    { tokens: ['I', 'go', 'to', 'school', 'by', 'bike'], prep: 'by', ja: '私は自転車で学校に行きます' },
    { tokens: ['He', 'wrote', 'it', 'with', 'a', 'pen'], prep: 'with', ja: '彼はそれをペンで書きました' },
    { tokens: ['I', "can't", 'live', 'without', 'my', 'phone'], prep: 'without', ja: '私はスマートフォンなしでは生きられません' },
    { tokens: ['She', 'leaned', 'against', 'the', 'wall'], prep: 'against', ja: '彼女は壁に寄りかかりました' },
    { tokens: ['He', 'ran', 'from', 'the', 'house', 'to', 'the', 'station'], prep: 'from', ja: '彼は家から駅まで走りました' },
    { tokens: ['She', 'walked', 'out', 'of', 'the', 'room'], prep: 'of', ja: '彼女は部屋の外へ歩いて行きました' }
  ];
  reg('preposition-drill', '前置詞選択', 1, function () {
    var ex = pick(PREP_EXAMPLES);
    var tokens = ex.tokens.slice();
    var blankIndex = tokens.indexOf(ex.prep === 'front' ? 'front' : ex.prep);
    var otherPreps = pickN(PREPS.map(function (p) { return p.en; }).filter(function (p) { return p !== tokens[blankIndex]; }), 3);
    return record('preposition-drill', 1, tokens, blankIndex, otherPreps, ex.ja, 'affirmative');
  });

  /* ============================================================ */
  function levelOf(u) { return u.level; }
  function allUnits() { return UNITS; }
  function generate(filter) {
    var pool = UNITS;
    if (filter && filter.level) pool = pool.filter(function (u) { return u.level === filter.level; });
    if (filter && filter.unitId) pool = pool.filter(function (u) { return u.id === filter.unitId; });
    if (!pool.length) pool = UNITS;
    var unit = pick(pool);
    var q = unit.generate();
    q.unitId = unit.id;
    q.unitName = unit.name;
    return q;
  }

  var API = { UNITS: UNITS, allUnits: allUnits, generate: generate };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.EigoUnits = API;
})(typeof window !== 'undefined' ? window : globalThis);
