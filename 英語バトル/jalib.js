/* ==========================================================================
   英語バトル EIGO QUEST - 日本語活用エンジン (jalib.js)
   words.js の ja フィールド(辞書形の和訳)から、文法問題生成に使う
   丁寧形(です・ます体)を機械的に組み立てる。
   ========================================================================== */
(function (root) {
  'use strict';

  var I_ROW = { 'い': 1, 'き': 1, 'し': 1, 'ち': 1, 'に': 1, 'ひ': 1, 'み': 1, 'り': 1, 'ぎ': 1, 'じ': 1, 'ぢ': 1, 'び': 1, 'ぴ': 1 };
  var E_ROW = { 'え': 1, 'け': 1, 'せ': 1, 'て': 1, 'ね': 1, 'へ': 1, 'め': 1, 'れ': 1, 'げ': 1, 'ぜ': 1, 'で': 1, 'べ': 1, 'ぺ': 1 };

  /* 「イ段/エ段+る」なのに実際は五段活用の例外動詞 (辞書形の末尾を照合) */
  var GODAN_RU_EXCEPTIONS = ['切る', '入る', '走る', '蹴る', 'ねじる', '滑る', '要る', '知る', '限る', '茂る', '減る', '散る', '帰る', '交じる', '練る', '照る'];

  /* る の直前が漢字1文字などで行の判定ができない一段活用動詞 (辞書形の末尾を照合) */
  var ICHIDAN_KANJI_EXCEPTIONS = ['見る', '得る', '出る', '寝る', '着る', '似る', '煮る'];

  var U_TO_I = { 'う': 'い', 'く': 'き', 'ぐ': 'ぎ', 'す': 'し', 'つ': 'ち', 'ぬ': 'に', 'ぶ': 'び', 'む': 'み', 'る': 'り' };
  var U_TO_A = { 'う': 'わ', 'く': 'か', 'ぐ': 'が', 'す': 'さ', 'つ': 'た', 'ぬ': 'な', 'ぶ': 'ば', 'む': 'ま', 'る': 'ら' };
  var TE_MAP = {
    'う': 'って', 'つ': 'って', 'る': 'って',
    'む': 'んで', 'ぶ': 'んで', 'ぬ': 'んで',
    'く': 'いて', 'ぐ': 'いで', 'す': 'して'
  };
  var TA_MAP = {
    'う': 'った', 'つ': 'った', 'る': 'った',
    'む': 'んだ', 'ぶ': 'んだ', 'ぬ': 'んだ',
    'く': 'いた', 'ぐ': 'いだ', 'す': 'した'
  };

  function endsWithAny(s, list) {
    for (var i = 0; i < list.length; i++) if (s.slice(-list[i].length) === list[i]) return true;
    return false;
  }

  /* 動詞の辞書形文字列(接頭語つきでも可)から活用タイプを判定する */
  function classify(dict) {
    if (dict === 'ある') return 'aru'; // 「ある」は特殊 (否定形が「ない」)
    if (/来る$/.test(dict) || /くる$/.test(dict)) return 'kuru';
    if (/する$/.test(dict)) return 'suru';
    if (/ある$/.test(dict)) return 'aru';
    if (/る$/.test(dict)) {
      if (endsWithAny(dict, GODAN_RU_EXCEPTIONS)) return 'godan';
      if (endsWithAny(dict, ICHIDAN_KANJI_EXCEPTIONS)) return 'ichidan';
      var before = dict.slice(-2, -1);
      if (I_ROW[before] || E_ROW[before]) return 'ichidan';
      return 'godan';
    }
    return 'godan';
  }

  /* 動詞を { masu, masen, ta(丁寧形の過去), taNai, te, plain(普通形の過去=た形) } に分解する */
  function conjugateVerb(dictForm) {
    var type = classify(dictForm);
    if (type === 'suru') {
      var pS = dictForm.slice(0, -2);
      return { masu: pS + 'します', masen: pS + 'しません', ta: pS + 'しました', taNai: pS + 'しませんでした', te: pS + 'して', plain: pS + 'した' };
    }
    if (type === 'kuru') {
      var pK = dictForm.slice(0, -2);
      return { masu: pK + 'きます', masen: pK + 'きません', ta: pK + 'きました', taNai: pK + 'きませんでした', te: pK + 'きて', plain: pK + 'きた' };
    }
    if (type === 'ichidan') {
      var pI = dictForm.slice(0, -1);
      return { masu: pI + 'ます', masen: pI + 'ません', ta: pI + 'ました', taNai: pI + 'ませんでした', te: pI + 'て', plain: pI + 'た' };
    }
    if (type === 'aru') {
      var pA = dictForm.slice(0, -2);
      return { masu: pA + 'あります', masen: pA + 'ありません', ta: pA + 'ありました', taNai: pA + 'ありませんでした', te: pA + 'あって', plain: pA + 'あった' };
    }
    /* godan: 行く(iku) は音便の例外 */
    if (dictForm.slice(-2) === '行く') {
      var pGo = dictForm.slice(0, -2);
      return { masu: pGo + '行きます', masen: pGo + '行きません', ta: pGo + '行きました', taNai: pGo + '行きませんでした', te: pGo + '行って', plain: pGo + '行った' };
    }
    var last = dictForm.slice(-1);
    var stem = dictForm.slice(0, -1);
    var iRow = U_TO_I[last] || last;
    var teSuf = TE_MAP[last] || 'って';
    var taSuf = TA_MAP[last] || 'った';
    return {
      masu: stem + iRow + 'ます',
      masen: stem + iRow + 'ません',
      ta: stem + iRow + 'ました',
      taNai: stem + iRow + 'ませんでした',
      te: stem + teSuf,
      plain: stem + taSuf
    };
  }

  /* 動詞の否定形(ない形, 辞書形相当)を返す: 食べない／飲まない／しない／来ない */
  function naiForm(dictFormRaw) {
    var dictForm = (dictFormRaw || '').split('、')[0];
    var type = classify(dictForm);
    if (type === 'suru') return dictForm.slice(0, -2) + 'しない';
    if (type === 'kuru') return dictForm.slice(0, -2) + 'こない';
    if (type === 'ichidan') return dictForm.slice(0, -1) + 'ない';
    if (type === 'aru') return dictForm.slice(0, -2) + 'ない';
    if (dictForm.slice(-2) === '行く') return dictForm.slice(0, -2) + '行かない';
    var last = dictForm.slice(-1);
    var stem = dictForm.slice(0, -1);
    return stem + (U_TO_A[last] || last) + 'ない';
  }

  /* 動詞の受け身の辞書形(られる／れる／される／こられる)を返す */
  function passiveDict(dictFormRaw) {
    var dictForm = (dictFormRaw || '').split('、')[0];
    var type = classify(dictForm);
    if (type === 'suru') return dictForm.slice(0, -2) + 'される';
    if (type === 'kuru') return dictForm.slice(0, -2) + 'こられる';
    if (type === 'ichidan') return dictForm.slice(0, -1) + 'られる';
    if (type === 'aru') return dictForm; /* ある は受け身にしない */
    if (dictForm.slice(-2) === '行く') return dictForm.slice(0, -2) + '行かれる';
    var last = dictForm.slice(-1);
    var stem = dictForm.slice(0, -1);
    return stem + (U_TO_A[last] || last) + 'れる';
  }
  /* 受け身の丁寧形 (られる/れる/される は一段動詞と同じ活用なので conjugateVerb を再利用する) */
  function passivePolite(dictFormRaw, tense, negative) {
    var pd = passiveDict(dictFormRaw);
    return verbForm(pd, tense, negative);
  }

  /* 動詞辞書形 → 指定した時制・肯定否定の丁寧形1語を返す */
  function verbForm(dictFormRaw, tense, negative) {
    var dictForm = (dictFormRaw || '').split('、')[0];
    var c = conjugateVerb(dictForm);
    if (tense === 'past') return negative ? c.taNai : c.ta;
    if (tense === 'te') return c.te;
    return negative ? c.masen : c.masu;
  }
  function teForm(dictFormRaw) {
    var dictForm = (dictFormRaw || '').split('、')[0];
    return conjugateVerb(dictForm).te;
  }
  /* 普通形(辞書形相当)の過去=た形: 食べた／書いた／した／来た */
  function taForm(dictFormRaw) {
    var dictForm = (dictFormRaw || '').split('、')[0];
    return conjugateVerb(dictForm).plain;
  }
  /* ～たい形 (願望): 食べたい／飲みたい／したい／来たい (ます形の「ます」を「たい」に置き換える) */
  function taiForm(dictFormRaw) {
    var dictForm = (dictFormRaw || '').split('、')[0];
    return conjugateVerb(dictForm).masu.replace(/ます$/, 'たい');
  }
  function dictOnly(dictFormRaw) {
    return (dictFormRaw || '').split('、')[0];
  }

  /* 形容詞(第一義)を述語の丁寧形にする。
     形容詞の語形は い/な の他に、の(名詞+の)・た/だ(状態を表す過去分詞的な語)・
     る/ている(動詞由来)・て/で(て形のまま) など様々な形で辞書に登録されているため、
     語尾ごとに自然な丁寧体を組み立てる。 */
  function adjPredicate(adjJaRaw, opts) {
    opts = opts || {};
    var adjJa = (adjJaRaw || '').split('、')[0];
    var neg = !!opts.negative, past = !!opts.past;

    /* 「～のある」(名詞+の+ある、連体形): 資格のある→資格があります (述語ではガ格になる) */
    if (/のある$/.test(adjJa)) {
      var stemNoAru = adjJa.slice(0, -3);
      if (past) return stemNoAru + (neg ? 'がありませんでした' : 'がありました');
      return stemNoAru + (neg ? 'がありません' : 'があります');
    }
    /* 「～の」(名詞+の): 病気の→病気です */
    if (/の$/.test(adjJa)) {
      var stemNo = adjJa.slice(0, -1);
      if (past) return stemNo + (neg ? 'ではありませんでした' : 'でした');
      return stemNo + (neg ? 'ではありません' : 'です');
    }
    /* 動詞由来の語尾(ている/できる/ある/見える/役に立つ/思う 等): 動詞活用エンジンを流用 */
    if (/[るうくぐすつぬぶむ]$/.test(adjJa)) {
      var c = conjugateVerb(adjJa);
      if (past) return neg ? c.taNai : c.ta;
      return neg ? c.masen : c.masu;
    }
    /* すでにて形(て/で終わり): 確信して→確信しています */
    if (/[てで]$/.test(adjJa)) {
      if (past) return adjJa + (neg ? 'いませんでした' : 'いました');
      return adjJa + (neg ? 'いません' : 'います');
    }
    /* 状態を表す過去分詞的な語(た/だ終わり): 疲れた→疲れています */
    if (/[ただ]$/.test(adjJa)) {
      var te = adjJa.replace(/た$/, 'て').replace(/だ$/, 'で');
      if (past) return te + (neg ? 'いませんでした' : 'いました');
      return te + (neg ? 'いません' : 'います');
    }
    /* な形容詞: 静かな→静かです */
    if (/な$/.test(adjJa)) {
      var stemNa = adjJa.slice(0, -1);
      if (past) return stemNa + (neg ? 'ではありませんでした' : 'でした');
      return stemNa + (neg ? 'ではありません' : 'です');
    }
    /* い形容詞: 難しい→難しいです／難しくありません／難しかったです */
    if (/い$/.test(adjJa)) {
      var kStem = adjJa.slice(0, -1);
      if (past) return kStem + (neg ? 'くありませんでした' : 'かったです');
      return neg ? kStem + 'くありません' : adjJa + 'です';
    }
    /* その他(国籍名詞など): アメリカ人→アメリカ人です */
    if (past) return adjJa + (neg ? 'ではありませんでした' : 'でした');
    return adjJa + (neg ? 'ではありません' : 'です');
  }
  /* 連体形(名詞を修飾する形): 難しい問題／静かな部屋 */
  function adjAttributive(adjJaRaw) {
    return (adjJaRaw || '').split('、')[0];
  }

  var API = {
    classify: classify,
    conjugateVerb: conjugateVerb,
    verbForm: verbForm,
    teForm: teForm,
    taForm: taForm,
    taiForm: taiForm,
    naiForm: naiForm,
    passiveDict: passiveDict,
    passivePolite: passivePolite,
    dictOnly: dictOnly,
    adjPredicate: adjPredicate,
    adjAttributive: adjAttributive
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.JaLib = API;
})(typeof window !== 'undefined' ? window : globalThis);
