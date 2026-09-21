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
  var GENERIC_OBJ = COUNTABLE.filter(function (w) {
    return ['house', 'school', 'miscObjects', 'clothes', 'food', 'food2', 'sportsHobby', 'animals'].indexOf(w.cat) !== -1;
  });
  var CLOTHES = NOUNS.filter(function (w) { return w.cat === 'clothes'; });
  var SPORTS = NOUNS.filter(function (w) { return w.cat === 'sportsHobby' && w.uncountable; });
  var SUBJECTS_SCHOOL = NOUNS.filter(function (w) { return w.cat === 'school' && w.uncountable; });
  var DRINKS = NOUNS.filter(function (w) { return (w.cat === 'food' || w.cat === 'food2') && w.uncountable; });
  var FOOD_COUNTABLE = NOUNS.filter(function (w) { return (w.cat === 'food' || w.cat === 'food2') && !w.uncountable; });
  var ADJECTIVES = WORDS.filter(function (w) { return w.pos === 'adj'; });
  var ADJ_ER = ADJECTIVES.filter(function (w) { return !!w.comp && w.comp.indexOf(' ') === -1; });
  var ADJ_MORE = ADJECTIVES.filter(function (w) { return !w.comp || w.comp.indexOf(' ') !== -1; });
  var ADVERBS_MANNER = WORDS.filter(function (w) { return w.cat === 'adverbs' && w.pos === 'adv'; });
  var ADJ_TASK = ['difficult', 'easy', 'dangerous', 'important', 'necessary', 'hard', 'busy', 'tired', 'young',
    'old', 'heavy', 'expensive', 'cold', 'hot', 'late', 'early', 'kind', 'brave', 'strong', 'weak']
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
  var ACTION_VERBS = DEMO_TRANS.filter(function (v) { return STATIVE_VERBS.indexOf(v.en) === -1; }).concat(DEMO_INTR);
  var ADJ_THING = ['fun', 'interesting', 'difficult', 'easy', 'important', 'dangerous', 'exciting',
    'boring', 'useful', 'popular', 'necessary', 'common', 'expensive', 'convenient']
    .map(function (en) { return byEnPos(en, 'adj'); }).filter(Boolean);

  function objectFor(verb) {
    switch (verb.en) {
      case 'play': return Math.random() < 0.5 ? { word: pick(SPORTS), article: 'none' } : { word: pick(['guitar', 'piano', 'drum'].map(byEnNoun)), article: 'the' };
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
      case 'love': case 'like': return { word: pick(SPORTS.concat(ANIMALS)), article: 'none' };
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
    if (obj.article === 'the') return 'the ' + w.en;
    if (obj.article === 'my') return 'my ' + w.en;
    return L.withArticle(w);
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

  /* ---------------- 文字列組み立て ---------------- */
  function mkEn(tokens) { return L.joinSentence(tokens, '.'); }
  function mkEnQ(tokens) { return L.joinSentence(tokens, '?'); }
  function mkJa(tokens) { return JL.dictOnly ? tokens.filter(Boolean).join('') : tokens.join(''); }

  function record(unit, level, tokens, blankIndex, distractors, ja, formLabel) {
    var answer = tokens[blankIndex];
    return {
      unit: unit, level: level,
      tokensEn: tokens.slice(),
      blankIndex: blankIndex,
      answer: answer,
      distractors: distractors || [],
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
    var adj = pick(ADJECTIVES);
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
    var adj = pick(ADJECTIVES);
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
    var pn = personNum(subj);
    var form = pick(['aff', 'neg', 'q']);
    var base = L.presentForm(verb, pn);
    var time = pick(TIME_EXPR);
    if (form === 'q') {
      var doWord = pn === '3sg' ? 'Does' : 'Do';
      var tokens = [doWord, subj.en, verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
      var jaQ = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + jaVerbForm(verb, 'present', false).replace(/ます$/, 'ますか');
      var d = record('gv-present', 1, tokens, 2, [L.verbS(verb), L.verbPast(verb)], jaQ, 'question');
      d.full = mkEnQ(tokens);
      return d;
    }
    var vf = form === 'neg' ? (pn === '3sg' ? "doesn't" : "don't") + ' ' + verb.en : base;
    var tokens2 = [subj.en, vf].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
    var distractors = [L.verbBase(verb), L.verbS(verb), L.verbPast(verb)].filter(function (x) { return x !== vf; }).slice(0, 3);
    var jaAff = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + jaVerbForm(verb, 'present', form === 'neg');
    return record('gv-present', 1, tokens2, 1, distractors, jaAff, form === 'neg' ? 'negative' : 'affirmative');
  });

  /* ---- 4) 一般動詞 過去 ---- */
  reg('gv-past', '一般動詞（過去）', 1, function () {
    var subj = subjectProfile();
    var useTrans = Math.random() < 0.7;
    var verb = pick(useTrans ? DEMO_TRANS : DEMO_INTR);
    var obj = useTrans ? objectFor(verb) : null;
    var form = pick(['aff', 'neg', 'q']);
    var time = pick(PAST_TIME_EXPR);
    var past = L.verbPast(verb);
    if (form === 'q') {
      var tokens = ['Did', subj.en, verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
      var jaQ = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + jaVerbForm(verb, 'present', false).replace(/ます$/, 'ましたか');
      var d = record('gv-past', 1, tokens, 2, [L.verbBase(verb), past], jaQ, 'question');
      d.full = mkEnQ(tokens);
      return d;
    }
    var vf = form === 'neg' ? "didn't " + verb.en : past;
    var tokens2 = [subj.en, vf].concat(obj ? [objectPhrase(obj)] : []).concat([time]);
    var distractors = [L.verbBase(verb), L.verbS(verb), past].filter(function (x) { return x !== vf; }).slice(0, 3);
    var jaAff = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + jaVerbForm(verb, 'past', form === 'neg');
    return record('gv-past', 1, tokens2, 1, distractors, jaAff, form === 'neg' ? 'negative' : 'affirmative');
  });

  /* ---- 5) 現在進行形 ---- */
  reg('present-prog', '現在進行形', 2, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var neg = Math.random() < 0.35;
    var be = subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are');
    var ing = L.verbIng(verb);
    var tokens = [subj.en, neg ? be + ' not' : be, ing].concat(obj ? [objectPhrase(obj)] : []).concat(['now']);
    var distractors = [L.verbBase(verb), L.verbPast(verb), ing + 's'].filter(function (x) { return x !== ing; }).slice(0, 3);
    var jaBase = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja);
    var jaTe = JL.teForm(verb.ja);
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + jaTe + (neg ? 'いません' : 'います');
    return record('present-prog', 2, tokens, 2, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 6) 過去進行形 ---- */
  reg('past-prog', '過去進行形', 2, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var neg = Math.random() < 0.35;
    var was = (subj.person === 'I' || subj.person === '3sg') ? 'was' : 'were';
    var ing = L.verbIng(verb);
    var tokens = [subj.en, neg ? was + ' not' : was, ing].concat(obj ? [objectPhrase(obj)] : []).concat(['then']);
    var distractors = ['was', 'were'].filter(function (x) { return x !== was; });
    var jaTe = JL.teForm(verb.ja);
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + jaTe + (neg ? 'いませんでした' : 'いました');
    return record('past-prog', 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 7) 未来形 (will) ---- */
  reg('future-will', '未来形（will）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var neg = Math.random() < 0.35;
    var tokens = [subj.en, neg ? "will not" : 'will', verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([pick(FUTURE_TIME_EXPR)]);
    var distractors = ['can', 'must', 'may'];
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + (neg ? 'つもりはない' : 'つもりだ');
    return record('future-will', 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 8) 未来形 (be going to) ---- */
  reg('future-going', '未来形（be going to）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var be = subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are');
    var neg = Math.random() < 0.35;
    var tokens = [subj.en, neg ? be + ' not' : be, 'going', 'to', verb.en].concat(obj ? [objectPhrase(obj)] : []).concat([pick(FUTURE_TIME_EXPR)]);
    var distractors = ['am', 'is', 'are'].filter(function (x) { return x !== be; });
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + (neg ? 'つもりはありません' : 'つもりです');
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
      var neg = Math.random() < 0.3;
      var have = (subj.person === 'I' || subj.num === 'pl') ? 'have' : 'has';
      var pp = L.verbPP(verb);
      var adv = pick(kind.adv);
      var tokens = [subj.en, neg ? have + ' not' : have, pp].concat(obj ? [objectPhrase(obj)] : []).concat([adv]);
      var distractors = [L.verbBase(verb), L.verbPast(verb)].filter(function (x) { return x !== pp; });
      var ja;
      if (kind.id === 'perfect-continue') {
        ja = subj.ja + 'はずっと' + (obj ? objectJa(obj) + 'を' : '') + JL.teForm(verb.ja) + (neg ? 'いません' : 'います');
      } else {
        ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + JL.taForm(verb.ja) + (neg ? 'ことがありません' : kind.jaSuf);
      }
      return record(kind.id, 3, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
    });
  });

  /* ---- 13) 現在完了進行形 ---- */
  reg('perfect-prog', '現在完了進行形', 3, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var have = (subj.person === 'I' || subj.num === 'pl') ? 'have' : 'has';
    var ing = L.verbIng(verb);
    var tokens = [subj.en, have, 'been', ing].concat(obj ? [objectPhrase(obj)] : []).concat(['for two hours']);
    var distractors = [L.verbBase(verb), L.verbPP(verb)];
    var ja = subj.ja + 'は2時間' + (obj ? objectJa(obj) + 'を' : '') + JL.teForm(verb.ja) + 'います';
    return record('perfect-prog', 3, tokens, 3, distractors, ja, 'affirmative');
  });

  /* ---- 14) 過去完了 ---- */
  reg('past-perfect', '過去完了', 3, function () {
    var v1 = pick(DEMO_TRANS.concat(DEMO_INTR));
    var v2 = pick(DEMO_INTR);
    var obj1 = DEMO_TRANS.indexOf(v1) !== -1 ? objectFor(v1) : null;
    var subj = subjectProfile();
    var tokens = [subj.en, 'had', L.verbPP(v1)].concat(obj1 ? [objectPhrase(obj1)] : []).concat(['before', subj.en, L.verbPast(v2)]);
    var distractors = [L.verbBase(v1), L.verbPast(v1)];
    var ja = subj.ja + 'は' + JL.dictOnly(v2.ja) + '前に、' + (obj1 ? objectJa(obj1) + 'を' : '') + JL.teForm(v1.ja) + 'いました';
    return record('past-perfect', 3, tokens, 2, distractors, ja, 'affirmative');
  });

  /* ---- 15-23) 助動詞 ---- */
  var MODALS = [
    { word: 'can', neg: "can't", aff: function (v) { return JL.dictOnly(v.ja) + 'ことができます'; }, negf: function (v) { return JL.dictOnly(v.ja) + 'ことができません'; } },
    { word: 'could', neg: "couldn't", aff: function (v) { return JL.dictOnly(v.ja) + 'ことができました'; }, negf: function (v) { return JL.dictOnly(v.ja) + 'ことができませんでした'; } },
    { word: 'may', neg: 'may not', aff: function (v) { return JL.teForm(v.ja) + 'もいいです'; }, negf: function (v) { return JL.teForm(v.ja) + 'はいけません'; } },
    { word: 'might', neg: 'might not', aff: function (v) { return JL.dictOnly(v.ja) + 'かもしれません'; }, negf: function (v) { return JL.naiForm(v.ja) + 'かもしれません'; } },
    { word: 'must', neg: "must not", aff: function (v) { return JL.naiForm(v.ja).replace(/い$/, '') + 'ければなりません'; }, negf: function (v) { return JL.teForm(v.ja) + 'はいけません'; } },
    { word: 'should', neg: 'should not', aff: function (v) { return JL.dictOnly(v.ja) + 'べきです'; }, negf: function (v) { return JL.dictOnly(v.ja) + 'べきではありません'; } }
  ];
  MODALS.forEach(function (m) {
    reg('modal-' + m.word, '助動詞（' + m.word + '）', 2, function () {
      var subj = subjectProfile();
      var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
      var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
      var neg = Math.random() < 0.35;
      var tokens = [subj.en, neg ? m.neg : m.word, verb.en].concat(obj ? [objectPhrase(obj)] : []);
      var distractors = MODALS.map(function (x) { return x.word; }).filter(function (x) { return x !== m.word; }).slice(0, 3);
      var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + (neg ? m.negf(verb) : m.aff(verb));
      return record('modal-' + m.word, 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
    });
  });
  reg('modal-haveto', '助動詞（have to）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var pn = personNum(subj);
    var hv = pn === '3sg' ? 'has to' : 'have to';
    var neg = Math.random() < 0.35;
    var vform = neg ? (pn === '3sg' ? "doesn't have to" : "don't have to") : hv;
    var tokens = [subj.en, vform, verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['have to', 'has to', 'had to'].filter(function (x) { return x !== vform; });
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + (neg ? JL.dictOnly(verb.ja) + '必要はありません' : JL.naiForm(verb.ja).replace(/い$/, '') + 'ければなりません');
    return record('modal-haveto', 2, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });

  /* ---- 24) SVC ---- */
  reg('svc', 'SVC（主語+be動詞+補語）', 1, function () {
    var subj = subjectProfile();
    var noun = pick(HUMANS);
    var be = subj.person === 'I' ? 'am' : (subj.person === '3sg' ? 'is' : 'are');
    var tokens = [subj.en, be, L.withArticle(noun)];
    var distractors = ['am', 'is', 'are'].filter(function (x) { return x !== be; });
    var ja = subj.ja + 'は' + noun.ja.split('、')[0] + 'です';
    return record('svc', 1, tokens, 1, distractors, ja, 'affirmative');
  });

  /* ---- 25) SVOO ---- */
  reg('svoo', 'SVOO（二重目的語）', 2, function () {
    var subj = subjectProfile();
    var human = pick(HUMANS);
    var thing = pick(GENERIC_OBJ);
    var verb = pick(['give', 'show', 'send', 'teach', 'buy', 'make'].map(byEn));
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
  reg('there-is', 'There is/are 構文', 1, function () {
    var noun = pick(COUNTABLE);
    var plural = Math.random() < 0.5;
    var be = plural ? 'are' : 'is';
    var np = plural ? L.pluralize(noun) : L.withArticle(noun);
    var place = pick(PLACES);
    var tokens = ['There', be, plural ? 'some ' + np : np, 'in the ' + place.en];
    var distractors = ['is', 'are'].filter(function (x) { return x !== be; });
    var ja = 'その' + place.ja.split('、')[0] + 'に' + noun.ja.split('、')[0] + 'があります';
    return record('there-is', 1, tokens, 1, distractors, ja, 'affirmative');
  });

  /* ---- 27) 命令文 肯定 / 28) 否定 / 29) Let's ---- */
  reg('imperative-pos', '命令文（肯定）', 1, function () {
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = [cap(verb.en)].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = [L.verbS(verb), L.verbPast(verb), L.verbIng(verb)];
    var ja = (obj ? objectJa(obj) + 'を' : '') + JL.teForm(verb.ja) + 'ください';
    return record('imperative-pos', 1, tokens, 0, distractors, ja, 'affirmative');
  });
  reg('imperative-neg', '命令文（否定）', 1, function () {
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = ["Don't", verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ["Doesn't", "Isn't", "Aren't"];
    var ja = (obj ? objectJa(obj) + 'を' : '') + JL.naiForm(verb.ja) + 'でください';
    return record('imperative-neg', 1, tokens, 0, distractors, ja, 'negative');
  });
  reg('lets', "Let's 構文", 1, function () {
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = ["Let's", verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ["Let", "Lets", "Letting"];
    var ja = (obj ? objectJa(obj) + 'を' : '') + JL.verbForm(verb.ja, 'present', false).replace(/ます$/, 'ましょう');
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
    var pn = personNum(subj);
    var tokens = [subj.en, L.presentForm(verb, pn), 'to', main.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = [main.en + 'ing', L.verbPast(main), L.verbS(main)];
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(main.ja) + 'ことを' + jaVerbForm(verb, 'present', false);
    return record('infinitive-noun', 2, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('infinitive-adverb', '不定詞（副詞的用法：目的）', 2, function () {
    var subj = subjectProfile();
    var main = pick(ACTION_VERBS);
    var mObj = DEMO_TRANS.indexOf(main) !== -1 ? objectFor(main) : null;
    var purpose = pick(ACTION_VERBS.filter(function (v) { return DEMO_TRANS.indexOf(v) !== -1; }));
    var pObj = objectFor(purpose);
    var pn = personNum(subj);
    var tokens = [subj.en, L.presentForm(main, pn)].concat(mObj ? [objectPhrase(mObj)] : []).concat(['to', purpose.en, objectPhrase(pObj)]);
    var distractors = [purpose.en + 'ing', L.verbPast(purpose)];
    var ja = subj.ja + 'は' + objectJa(pObj) + 'を' + JL.dictOnly(purpose.ja) + 'ために' + (mObj ? objectJa(mObj) + 'を' : '') + jaVerbForm(main, 'present', false);
    return record('infinitive-adverb', 2, tokens, tokens.indexOf('to'), distractors, ja, 'affirmative');
  });
  reg('infinitive-adj', '不定詞（形容詞的用法）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(DEMO_TRANS);
    var tokens = [subj.en, haveFor(subj), 'a', 'lot', 'of', 'work', 'to', verb.en];
    var distractors = [L.verbPast(verb), L.verbIng(verb)];
    var ja = subj.ja + 'は' + JL.dictOnly(verb.ja) + 'べき仕事がたくさんあります';
    return record('infinitive-adj', 2, tokens, 6, distractors, ja, 'affirmative');
  });

  /* ---- 37) 動名詞(目的語) / 38) 動名詞(主語) ---- */
  reg('gerund-object', '動名詞（目的語）', 2, function () {
    var subj = subjectProfile();
    var verb = pick(['enjoy', 'finish', 'stop', 'practice', 'love', 'like'].map(function (en) { return byEnPos(en, 'v'); }));
    var main = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(main) !== -1 ? objectFor(main) : null;
    var pn = personNum(subj);
    var ing = L.verbIng(main);
    var tokens = [subj.en, L.presentForm(verb, pn), ing].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['to ' + main.en, L.verbPast(main), L.verbBase(main)];
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(main.ja) + 'ことを' + jaVerbForm(verb, 'present', false);
    return record('gerund-object', 2, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('gerund-subject', '動名詞（主語）', 3, function () {
    var main = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(main) !== -1 ? objectFor(main) : null;
    var ing = L.verbIng(main);
    var adj = pick(ADJ_THING);
    var tokens = [ing].concat(obj ? [objectPhrase(obj)] : []).concat(['is', adj.en]);
    var distractors = [main.en, 'to ' + main.en];
    var ja = (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(main.ja) + 'ことは' + JL.adjPredicate(adj.ja, {});
    return record('gerund-subject', 3, tokens, 0, distractors, ja, 'affirmative');
  });

  /* ---- 39) It is ... for A to ~ / 40) too...to / 41) enough to ---- */
  reg('it-for-to', 'It is ... for A to ~', 3, function () {
    var adj = pick(ADJ_TASK);
    var human = pick(HUMANS);
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = ['It', 'is', adj.en, 'for', 'my ' + human.en, 'to', verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['of', 'with', 'to'];
    var ja = '私の' + human.ja.split('、')[0] + 'が' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + 'ことは' + JL.adjPredicate(adj.ja, {});
    return record('it-for-to', 3, tokens, 3, distractors, ja, 'affirmative');
  });
  reg('too-to', 'too ~ to 構文', 3, function () {
    var subj = subjectProfile();
    var adj = pick(ADJ_TASK);
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = [subj.en, beFor(subj), 'too', adj.en, 'to', verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['so', 'very', 'enough'];
    var ja = subj.ja + 'は' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + 'には' + JL.adjAttributive(adj.ja).replace(/[いな]$/, '') + 'すぎます';
    return record('too-to', 3, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('enough-to', 'enough to 構文', 3, function () {
    var subj = subjectProfile();
    var adj = pick(ADJ_TASK);
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = [subj.en, beFor(subj), adj.en, 'enough', 'to', verb.en].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['too', 'so', 'very'];
    var ja = subj.ja + 'は' + JL.adjAttributive(adj.ja) + 'ので' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + 'ことができます';
    return record('enough-to', 3, tokens, 3, distractors, ja, 'affirmative');
  });

  /* ---- 42) 受動態 現在 / 43) 過去 / 44) 助動詞+受動態 ----
     受動態の主語は、その動詞が自然に取りうる目的語(objectFor)から選び、
     意味の通らない組み合わせ(例: a stamp is cooked)を避ける。 */
  reg('passive-present', '受動態（現在）', 3, function () {
    var verb = pick(DEMO_TRANS);
    var subjObj = objectFor(verb);
    var be = 'is';
    var neg = Math.random() < 0.3;
    var tokens = [L.withArticle(subjObj.word), neg ? be + ' not' : be, L.verbPP(verb), 'by', 'many people'];
    var distractors = [L.verbBase(verb), L.verbIng(verb), L.verbPast(verb)];
    var ja = objectJa(subjObj) + 'は多くの人に' + JL.passivePolite(verb.ja, 'present', neg);
    return record('passive-present', 3, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });
  reg('passive-past', '受動態（過去）', 3, function () {
    var verb = pick(DEMO_TRANS);
    var subjObj = objectFor(verb);
    var was = 'was';
    var neg = Math.random() < 0.3;
    var tokens = [L.withArticle(subjObj.word), neg ? was + ' not' : was, L.verbPP(verb), 'by', 'him'];
    var distractors = [L.verbBase(verb), L.verbIng(verb)];
    var ja = objectJa(subjObj) + 'は彼に' + JL.passivePolite(verb.ja, 'past', neg);
    return record('passive-past', 3, tokens, 1, distractors, ja, neg ? 'negative' : 'affirmative');
  });
  reg('passive-modal', '受動態（助動詞+受動態）', 3, function () {
    var verb = pick(DEMO_TRANS);
    var subjObj = objectFor(verb);
    var modal = pick(['can', 'must', 'should']);
    var tokens = [L.withArticle(subjObj.word), modal, 'be', L.verbPP(verb), 'here'];
    var distractors = [L.verbIng(verb), L.verbBase(verb)];
    var ja = objectJa(subjObj) + 'はここで' + JL.passivePolite(verb.ja, 'present', false);
    return record('passive-modal', 3, tokens, 3, distractors, ja, 'affirmative');
  });

  /* ---- 45) 現在分詞の後置修飾 / 46) 過去分詞の後置修飾 ---- */
  reg('participle-ing', '現在分詞の後置修飾', 3, function () {
    var human = pick(HUMANS);
    var verb = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var ing = L.verbIng(verb);
    var tokens = ['The', human.en, ing].concat(obj ? [objectPhrase(obj)] : []).concat(['is', 'my friend']);
    var distractors = [L.verbBase(verb), L.verbPast(verb), L.verbPP(verb)];
    var ja = (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + 'その' + human.ja.split('、')[0] + 'は私の友達です';
    return record('participle-ing', 3, tokens, 2, distractors, ja, 'affirmative');
  });
  reg('participle-pp', '過去分詞の後置修飾', 3, function () {
    var verb = pick(DEMO_TRANS);
    var thingObj = objectFor(verb);
    var thing = thingObj.word;
    var pp = L.verbPP(verb);
    var tokens = ['The', thing.en, pp, 'by', 'her', 'is', 'nice'];
    var distractors = [L.verbBase(verb), L.verbIng(verb), L.verbPast(verb)];
    var ja = '彼女に' + JL.passiveDict(verb.ja) + 'その' + thing.ja.split('、')[0] + 'は素敵です';
    return record('participle-pp', 3, tokens, 2, distractors, ja, 'affirmative');
  });

  /* ---- 47-51) 関係代名詞 ---- */
  reg('relative-who', '関係代名詞（who）', 3, function () {
    var human = pick(HUMANS);
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = ['I', 'know', L.withArticle(human), 'who', L.verbS(verb)].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['which', 'where', 'whose'];
    var ja = '私は' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + human.ja.split('、')[0] + 'を知っています';
    return record('relative-who', 3, tokens, 3, distractors, ja, 'affirmative');
  });
  var THING_AGENTS = ['machine', 'robot', 'car', 'train', 'computer', 'phone', 'bike'].map(byEnNoun);
  reg('relative-which', '関係代名詞（which/that）', 3, function () {
    var thing = pick(THING_AGENTS);
    var verb = pick(ACTION_VERBS);
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = ['This', 'is', L.withArticle(thing), 'which', L.presentForm(verb, '3sg')].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['who', 'whose', 'where'];
    var ja = 'これは' + (obj ? objectJa(obj) + 'を' : '') + JL.dictOnly(verb.ja) + thing.ja.split('、')[0] + 'です';
    return record('relative-which', 3, tokens, 3, distractors, ja, 'affirmative');
  });
  var POSSESSABLE = ['name', 'bag', 'dog', 'cat', 'bike', 'phone', 'house', 'car', 'hair', 'voice'].map(byEnNoun);
  reg('relative-whose', '関係代名詞（whose）', 3, function () {
    var human = pick(HUMANS);
    var thing = pick(POSSESSABLE);
    var adj = pick(ADJ_PERSON.concat(ADJECTIVES.filter(function (w) { return w.cat === 'colorShape'; })));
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
    var verb = pick(DEMO_TRANS.concat(DEMO_INTR));
    var obj = DEMO_TRANS.indexOf(verb) !== -1 ? objectFor(verb) : null;
    var tokens = ['I', 'remember', 'the', timeWord.en, 'when', 'I', L.verbPast(verb)].concat(obj ? [objectPhrase(obj)] : []);
    var distractors = ['where', 'which', 'who'];
    var ja = '私は' + (obj ? objectJa(obj) + 'を' : '') + JL.taForm(verb.ja) + timeWord.ja.split('、')[0] + 'を覚えています';
    return record('relative-when', 3, tokens, 4, distractors, ja, 'affirmative');
  });

  /* ---- 52) 接続詞 ---- */
  var CONJ_LIST = ['when', 'if', 'because', 'although', 'while', 'before', 'after', 'until', 'since', 'so that'];
  /* 節をつなぐ助詞ごとに、辞書形／て形／た形のどれを取るかが異なるための変換表 */
  var CONJ_JA_FORM = {
    when: function (v) { return JL.dictOnly(v.ja) + 'とき'; },
    if: function (v) { return JL.dictOnly(v.ja) + 'なら'; },
    because: function (v) { return jaVerbForm(v, 'present', false) + 'ので'; },
    although: function (v) { return jaVerbForm(v, 'present', false) + 'けれども'; },
    while: function (v) { return JL.dictOnly(v.ja) + 'あいだ'; },
    before: function (v) { return JL.dictOnly(v.ja) + '前に'; },
    after: function (v) { return JL.taForm(v.ja) + '後で'; },
    until: function (v) { return JL.dictOnly(v.ja) + 'まで'; },
    since: function (v) { return JL.teForm(v.ja) + 'から'; },
    'so that': function (v) { return JL.dictOnly(v.ja) + 'ように'; }
  };
  CONJ_LIST.forEach(function (cw) {
    reg('conj-' + cw.replace(/ /g, ''), '接続詞（' + cw + '）', 2, function () {
      var subj1 = subjectProfile(), subj2 = subjectProfile();
      var v1 = pick(DEMO_TRANS.concat(DEMO_INTR)), v2 = pick(DEMO_TRANS.concat(DEMO_INTR));
      var o1 = DEMO_TRANS.indexOf(v1) !== -1 ? objectFor(v1) : null;
      var o2 = DEMO_TRANS.indexOf(v2) !== -1 ? objectFor(v2) : null;
      var pn1 = personNum(subj1);
      var main = [subj1.en, L.presentForm(v1, pn1)].concat(o1 ? [objectPhrase(o1)] : []);
      var sub = [cw, subj2.en, L.presentForm(v2, personNum(subj2))].concat(o2 ? [objectPhrase(o2)] : []);
      var tokens = main.concat(sub);
      var distractors = CONJ_LIST.filter(function (x) { return x !== cw; }).slice(0, 3);
      var ja = subj2.ja + 'が' + (o2 ? objectJa(o2) + 'を' : '') + CONJ_JA_FORM[cw](v2) + '、' + subj1.ja + 'は' + (o1 ? objectJa(o1) + 'を' : '') + jaVerbForm(v1, 'present', false);
      return record('conj-' + cw, 2, tokens, main.length, distractors, ja, 'affirmative');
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
  reg('many-much', 'many / much', 1, function () {
    var useMany = Math.random() < 0.5;
    var noun = useMany ? pick(COUNTABLE) : pick(WORDS.filter(function (w) { return w.pos === 'n' && w.uncountable; }));
    var np = useMany ? L.pluralize(noun) : noun.en;
    var word = useMany ? 'many' : 'much';
    var tokens = ['I', "don't", 'have', word, np];
    var distractors = ['many', 'much', 'a lot of'].filter(function (x) { return x !== word; });
    var ja = '私は' + noun.ja.split('、')[0] + 'を' + (useMany ? 'たくさん' : 'たくさん') + '持っていません';
    return record('many-much', 1, tokens, 3, distractors, ja, 'negative');
  });
  reg('few-little', 'few / little', 2, function () {
    var useFew = Math.random() < 0.5;
    var noun = useFew ? pick(COUNTABLE) : pick(WORDS.filter(function (w) { return w.pos === 'n' && w.uncountable; }));
    var np = useFew ? L.pluralize(noun) : noun.en;
    var word = useFew ? 'few' : 'little';
    var tokens = ['I', 'have', word, np];
    var distractors = ['few', 'little', 'a few', 'a little'].filter(function (x) { return x !== word; }).slice(0, 3);
    var ja = '私は' + noun.ja.split('、')[0] + 'がほとんどありません';
    return record('few-little', 2, tokens, 1, distractors, ja, 'affirmative');
  });

  /* ---- 熟語ドリル ---- */
  reg('idiom-drill', '熟語・熟定表現', 2, function () {
    var idiom = pick(IDIOMS);
    var words = idiom.en.split(' ');
    var keyIdx = words.length > 1 ? Math.floor(words.length / 2) : 0;
    var subj = subjectProfile();
    var firstVerb = byEnPos(words[0], 'v');
    var head = firstVerb ? L.presentForm(firstVerb, personNum(subj)) : words[0];
    var restWords = words.slice(1);
    var objWord = pick(GENERIC_OBJ);
    var tokens = [subj.en, head].concat(restWords).concat([L.withArticle(objWord)]);
    var idiomKeyPos = 1 + keyIdx;
    var otherPreps = pickN(['to', 'for', 'of', 'in', 'on', 'at', 'with', 'from', 'up', 'out', 'off', 'about'].filter(function (p) { return p !== words[keyIdx]; }), 3);
    var ja = subj.ja + 'は' + idiom.ja;
    return record('idiom-drill', 2, tokens, idiomKeyPos, otherPreps, ja, 'affirmative');
  });

  /* ---- 前置詞ドリル ---- */
  reg('preposition-drill', '前置詞選択', 1, function () {
    var prep = pick(PREPS);
    var place = pick(PLACES.concat(GENERIC_OBJ));
    var tokens = ['The', 'cat', 'is', prep.en, 'the', place.en];
    var otherPreps = pickN(PREPS.filter(function (p) { return p.en !== prep.en; }), 3).map(function (p) { return p.en; });
    var ja = '猫は' + place.ja.split('、')[0] + prep.ja.split('、')[0].replace(/^～/, '') + 'います';
    return record('preposition-drill', 1, tokens, 3, otherPreps, ja, 'affirmative');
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
