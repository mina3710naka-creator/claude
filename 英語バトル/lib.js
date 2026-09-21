/* ==========================================================================
   英語バトル EIGO QUEST - 語形変化エンジン (lib.js)
   規則変化はルールで自動生成し、不規則変化のみ一覧で上書きする方式。
   ========================================================================== */
(function (root) {
  'use strict';

  /* ---------- 不規則動詞 (原形: {past, pp, s(3単現), ing}) ---------- */
  var IRREGULAR_VERBS = {
    be: { past: 'was', pastPl: 'were', pp: 'been', s: 'is', ing: 'being' },
    have: { past: 'had', pp: 'had', s: 'has', ing: 'having' },
    do: { past: 'did', pp: 'done', s: 'does', ing: 'doing' },
    go: { past: 'went', pp: 'gone' },
    come: { past: 'came', pp: 'come' },
    make: { past: 'made', pp: 'made' },
    take: { past: 'took', pp: 'taken' },
    see: { past: 'saw', pp: 'seen' },
    get: { past: 'got', pp: 'gotten' },
    give: { past: 'gave', pp: 'given' },
    know: { past: 'knew', pp: 'known' },
    think: { past: 'thought', pp: 'thought' },
    say: { past: 'said', pp: 'said' },
    tell: { past: 'told', pp: 'told' },
    find: { past: 'found', pp: 'found' },
    become: { past: 'became', pp: 'become' },
    leave: { past: 'left', pp: 'left' },
    feel: { past: 'felt', pp: 'felt' },
    bring: { past: 'brought', pp: 'brought' },
    begin: { past: 'began', pp: 'begun' },
    keep: { past: 'kept', pp: 'kept' },
    hold: { past: 'held', pp: 'held' },
    write: { past: 'wrote', pp: 'written' },
    stand: { past: 'stood', pp: 'stood' },
    hear: { past: 'heard', pp: 'heard' },
    let: { past: 'let', pp: 'let' },
    mean: { past: 'meant', pp: 'meant' },
    set: { past: 'set', pp: 'set' },
    meet: { past: 'met', pp: 'met' },
    run: { past: 'ran', pp: 'run' },
    pay: { past: 'paid', pp: 'paid' },
    sit: { past: 'sat', pp: 'sat' },
    speak: { past: 'spoke', pp: 'spoken' },
    lie: { past: 'lay', pp: 'lain', ing: 'lying' },
    lead: { past: 'led', pp: 'led' },
    read: { past: 'read', pp: 'read' },
    grow: { past: 'grew', pp: 'grown' },
    lose: { past: 'lost', pp: 'lost' },
    fall: { past: 'fell', pp: 'fallen' },
    send: { past: 'sent', pp: 'sent' },
    build: { past: 'built', pp: 'built' },
    understand: { past: 'understood', pp: 'understood' },
    draw: { past: 'drew', pp: 'drawn' },
    break: { past: 'broke', pp: 'broken' },
    spend: { past: 'spent', pp: 'spent' },
    cut: { past: 'cut', pp: 'cut' },
    rise: { past: 'rose', pp: 'risen' },
    drive: { past: 'drove', pp: 'driven' },
    buy: { past: 'bought', pp: 'bought' },
    wear: { past: 'wore', pp: 'worn' },
    choose: { past: 'chose', pp: 'chosen' },
    catch: { past: 'caught', pp: 'caught' },
    fly: { past: 'flew', pp: 'flown' },
    fight: { past: 'fought', pp: 'fought' },
    sing: { past: 'sang', pp: 'sung' },
    win: { past: 'won', pp: 'won' },
    swim: { past: 'swam', pp: 'swum' },
    teach: { past: 'taught', pp: 'taught' },
    sleep: { past: 'slept', pp: 'slept' },
    show: { past: 'showed', pp: 'shown' },
    drink: { past: 'drank', pp: 'drunk' },
    eat: { past: 'ate', pp: 'eaten' },
    ride: { past: 'rode', pp: 'ridden' },
    forget: { past: 'forgot', pp: 'forgotten' },
    put: { past: 'put', pp: 'put' },
    cost: { past: 'cost', pp: 'cost' },
    hit: { past: 'hit', pp: 'hit' },
    hurt: { past: 'hurt', pp: 'hurt' },
    shut: { past: 'shut', pp: 'shut' },
    quit: { past: 'quit', pp: 'quit' },
    cast: { past: 'cast', pp: 'cast' },
    spread: { past: 'spread', pp: 'spread' },
    broadcast: { past: 'broadcast', pp: 'broadcast' },
    upset: { past: 'upset', pp: 'upset' },
    sell: { past: 'sold', pp: 'sold' },
    shine: { past: 'shone', pp: 'shone' },
    throw: { past: 'threw', pp: 'thrown' },
    blow: { past: 'blew', pp: 'blown' },
    fit: { past: 'fit', pp: 'fit' },
    dig: { past: 'dug', pp: 'dug' },
    hang: { past: 'hung', pp: 'hung' },
    hide: { past: 'hid', pp: 'hidden' },
    shoot: { past: 'shot', pp: 'shot' },
    steal: { past: 'stole', pp: 'stolen' },
    strike: { past: 'struck', pp: 'struck' },
    swing: { past: 'swung', pp: 'swung' },
    wake: { past: 'woke', pp: 'woken' },
    weep: { past: 'wept', pp: 'wept' },
    bend: { past: 'bent', pp: 'bent' },
    bite: { past: 'bit', pp: 'bitten' },
    burn: { past: 'burned', pp: 'burned' },
    deal: { past: 'dealt', pp: 'dealt' },
    dream: { past: 'dreamed', pp: 'dreamed' },
    feed: { past: 'fed', pp: 'fed' },
    forgive: { past: 'forgave', pp: 'forgiven' },
    freeze: { past: 'froze', pp: 'frozen' },
    lay: { past: 'laid', pp: 'laid' },
    lend: { past: 'lent', pp: 'lent' },
    light: { past: 'lit', pp: 'lit' },
    mistake: { past: 'mistook', pp: 'mistaken' },
    overcome: { past: 'overcame', pp: 'overcome' },
    prove: { past: 'proved', pp: 'proven' },
    seek: { past: 'sought', pp: 'sought' },
    shake: { past: 'shook', pp: 'shaken' },
    sink: { past: 'sank', pp: 'sunk' },
    slide: { past: 'slid', pp: 'slid' },
    smell: { past: 'smelled', pp: 'smelled' },
    spell: { past: 'spelled', pp: 'spelled' },
    split: { past: 'split', pp: 'split' },
    spin: { past: 'spun', pp: 'spun' },
    spring: { past: 'sprang', pp: 'sprung' },
    stick: { past: 'stuck', pp: 'stuck' },
    sting: { past: 'stung', pp: 'stung' },
    strive: { past: 'strove', pp: 'striven' },
    sweep: { past: 'swept', pp: 'swept' },
    swell: { past: 'swelled', pp: 'swollen' },
    tear: { past: 'tore', pp: 'torn' },
    tie: { past: 'tied', pp: 'tied', ing: 'tying' },
    wind: { past: 'wound', pp: 'wound' },
    withdraw: { past: 'withdrew', pp: 'withdrawn' }
  };

  /* ---------- 単音節・語末強勢2音節で子音字を重ねる動詞 ---------- */
  var DOUBLE_CONSONANT_VERBS = {};
  [
    'stop', 'plan', 'drop', 'shop', 'chat', 'hug', 'jog', 'rob', 'trap', 'wrap',
    'grab', 'slip', 'skip', 'step', 'tap', 'pin', 'stir', 'ban', 'beg', 'nod',
    'pat', 'rub', 'tag', 'wet', 'spin', 'grin', 'knit', 'admit', 'permit',
    'occur', 'prefer', 'refer', 'submit', 'regret', 'control', 'equip',
    'transfer', 'commit', 'omit', 'plot', 'scan', 'trim', 'wed', 'clap',
    'cut', 'get', 'run', 'swim', 'sit', 'begin', 'put', 'forget', 'win', 'hit', 'forbid', 'shrug'
  ].forEach(function (w) { DOUBLE_CONSONANT_VERBS[w] = true; });

  var NO_E_DROP_ING = { see: true, agree: true, free: true, flee: true, dye: true, hoe: true, canoe: true, tiptoe: true, shoe: true, be: true };
  var OES_VERBS = { go: true, do: true, echo: true };

  var PLURAL_OVERRIDES = {
    child: 'children', man: 'men', woman: 'women', foot: 'feet', tooth: 'teeth',
    mouse: 'mice', person: 'people', sheep: 'sheep', fish: 'fish', deer: 'deer',
    ox: 'oxen', goose: 'geese', leaf: 'leaves', life: 'lives', wife: 'wives',
    knife: 'knives', shelf: 'shelves', wolf: 'wolves', half: 'halves',
    loaf: 'loaves', thief: 'thieves', potato: 'potatoes', tomato: 'tomatoes',
    hero: 'heroes', echo: 'echoes', mosquito: 'mosquitoes', species: 'species',
    series: 'series', means: 'means', aircraft: 'aircraft', fruit: 'fruit',
    scarf: 'scarves'
  };

  var IRREGULAR_ADJ = {
    good: { comp: 'better', sup: 'best' },
    well: { comp: 'better', sup: 'best' },
    bad: { comp: 'worse', sup: 'worst' },
    many: { comp: 'more', sup: 'most' },
    much: { comp: 'more', sup: 'most' },
    little: { comp: 'less', sup: 'least' },
    far: { comp: 'farther', sup: 'farthest' }
  };

  function endsWith(s, suf) { return s.slice(-suf.length) === suf; }

  /* ---------- 動詞活用 ---------- */
  function irr(en) { return IRREGULAR_VERBS[en]; }

  function verbBase(w) { return w.en; }

  function verbS(w) {
    var i = irr(w.en);
    if (i && i.s) return i.s;
    var en = w.en;
    if (/(?:[sxz]|ch|sh)$/.test(en)) return en + 'es';
    if (/[^aeiou]y$/.test(en)) return en.slice(0, -1) + 'ies';
    if (OES_VERBS[en]) return en + 'es';
    return en + 's';
  }

  function regularEd(en) {
    if (DOUBLE_CONSONANT_VERBS[en]) return en + en.slice(-1) + 'ed';
    if (endsWith(en, 'e')) return en + 'd';
    if (/[^aeiou]y$/.test(en)) return en.slice(0, -1) + 'ied';
    return en + 'ed';
  }

  function verbPast(w) {
    if (w.past) return w.past;
    var i = irr(w.en);
    if (i) return i.past;
    return regularEd(w.en);
  }

  function verbPastPlural(w) {
    // be動詞の were 用。それ以外は verbPast と同じ。
    var i = irr(w.en);
    if (i && i.pastPl) return i.pastPl;
    return verbPast(w);
  }

  function verbPP(w) {
    if (w.pp) return w.pp;
    var i = irr(w.en);
    if (i) return i.pp;
    return regularEd(w.en);
  }

  function verbIng(w) {
    if (w.ing) return w.ing;
    var i = irr(w.en);
    if (i && i.ing) return i.ing;
    var en = w.en;
    if (/ie$/.test(en)) return en.slice(0, -2) + 'ying';
    if (DOUBLE_CONSONANT_VERBS[en]) return en + en.slice(-1) + 'ing';
    if (endsWith(en, 'e') && !NO_E_DROP_ING[en]) return en.slice(0, -1) + 'ing';
    return en + 'ing';
  }

  /* 主語の人称・数に応じた be動詞・一般動詞の現在/過去形 */
  function bePresent(personNum) {
    // personNum: 'I' | '3sg' | '2' | 'pl'
    if (personNum === 'I') return 'am';
    if (personNum === '3sg') return 'is';
    return 'are';
  }
  function bePast(personNum) {
    return personNum === '3sg' || personNum === 'I' ? 'was' : 'were';
  }

  function presentForm(w, personNum) {
    if (w.en === 'be') return bePresent(personNum);
    return personNum === '3sg' ? verbS(w) : verbBase(w);
  }
  function pastForm(w, personNum) {
    if (w.en === 'be') return bePast(personNum);
    return verbPast(w);
  }

  /* ---------- 名詞複数形 ---------- */
  function pluralize(w) {
    if (w.plural) return w.plural;
    if (w.uncountable) return w.en;
    if (PLURAL_OVERRIDES[w.en]) return PLURAL_OVERRIDES[w.en];
    var en = w.en;
    if (/(?:[sxz]|ch|sh)$/.test(en)) return en + 'es';
    if (/[^aeiou]y$/.test(en)) return en.slice(0, -1) + 'ies';
    return en + 's';
  }

  /* ---------- 形容詞比較変化 ---------- */
  function comparative(w) {
    if (w.comp) return w.comp;
    if (IRREGULAR_ADJ[w.en]) return IRREGULAR_ADJ[w.en].comp;
    return 'more ' + w.en;
  }
  function superlative(w) {
    if (w.sup) return w.sup;
    if (IRREGULAR_ADJ[w.en]) return IRREGULAR_ADJ[w.en].sup;
    return 'most ' + w.en;
  }

  /* ---------- 冠詞 a/an ---------- */
  function withArticle(w) {
    if (w.uncountable || w.properNoun) return w.en;
    var article = /^[aeiouAEIOU]/.test(w.en) ? 'an' : 'a';
    return article + ' ' + w.en;
  }

  /* ---------- 文字列の仕上げ (先頭大文字化・スペース整形・ピリオド) ---------- */
  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function joinSentence(tokens, endPunct) {
    var s = tokens.filter(function (t) { return t !== '' && t != null; }).join(' ');
    s = s.replace(/\s+([,.?!])/g, '$1').replace(/\s+/g, ' ').trim();
    s = capitalize(s);
    if (endPunct && !/[.?!]$/.test(s)) s += endPunct;
    return s;
  }
  function joinJa(tokens) {
    return tokens.filter(function (t) { return t !== '' && t != null; }).join('');
  }

  var API = {
    IRREGULAR_VERBS: IRREGULAR_VERBS,
    verbBase: verbBase, verbS: verbS, verbPast: verbPast, verbPastPlural: verbPastPlural,
    verbPP: verbPP, verbIng: verbIng,
    presentForm: presentForm, pastForm: pastForm,
    bePresent: bePresent, bePast: bePast,
    pluralize: pluralize,
    comparative: comparative, superlative: superlative,
    withArticle: withArticle,
    capitalize: capitalize, joinSentence: joinSentence, joinJa: joinJa
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.EigoLib = API;
})(typeof window !== 'undefined' ? window : globalThis);
