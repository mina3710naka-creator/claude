/* ==========================================================================
   build-questions.js
   units.js のランダム生成エンジンを「ビルド時」に大量実行し、
   重複や不自然な文を除いたうえで questions.js に固定データとして書き出す。
   ゲーム本体 (game.js) はこの静的データを読み込むだけで、
   プレイ中にランダム組み合わせを行わない。
   実行: node build-questions.js
   ========================================================================== */
'use strict';
var fs = require('fs');
var path = require('path');
var UNITS = require('./units.js');

var TARGET_PER_UNIT = 40;
var MAX_ATTEMPTS_PER_UNIT = 6000;

var BAD_PATTERNS = [
  /undefined/i, /NaN/, /null/,
  /ほしいまで/, /ほしいつもり/, /ほしくていました/, /ていていま/,
  /ほしいべき/, /ほしいます/, /ほしって/, /ほしいことができ/,
  /\s{2,}/, /^\s*$/
];

function isBad(q) {
  if (!q || typeof q.full !== 'string' || typeof q.ja !== 'string' || typeof q.answer !== 'string') return true;
  if (!q.full.trim() || !q.ja.trim() || !q.answer.trim()) return true;
  if (BAD_PATTERNS.some(function (re) { return re.test(q.full) || re.test(q.ja) || re.test(q.answer); })) return true;
  if (q.tokensEn.some(function (t) { return t == null || t === ''; })) return true;
  return false;
}

var all = [];
var report = [];
UNITS.allUnits().forEach(function (unit) {
  var seen = Object.create(null);
  var list = [];
  var attempts = 0;
  while (list.length < TARGET_PER_UNIT && attempts < MAX_ATTEMPTS_PER_UNIT) {
    attempts++;
    var q;
    try { q = unit.generate(); } catch (e) { continue; }
    if (!q) continue;
    q.unitId = unit.id;
    q.unitName = unit.name;
    if (isBad(q)) continue;
    var key = q.full + '||' + q.ja;
    if (seen[key]) continue;
    seen[key] = true;
    list.push(q);
  }
  report.push({ id: unit.id, name: unit.name, level: unit.level, count: list.length, attempts: attempts });
  all = all.concat(list);
});

// id を振っておく（見直しリストや将来の重複排除などで使えるように）
all.forEach(function (q, i) { q.qid = i; });

console.log('--- ユニット別生成数 ---');
report.forEach(function (r) {
  var flag = r.count < TARGET_PER_UNIT ? '  (プールの上限に到達)' : '';
  console.log(r.id + '\t' + r.count + '/' + TARGET_PER_UNIT + '\tLv' + r.level + '\t' + r.name + flag);
});
console.log('--- 合計 ' + all.length + ' 問 ---');

var header = '/* ==========================================================================\n' +
  '   questions.js（自動生成・ビルド済み固定データ）\n' +
  '   build-questions.js により units.js のエンジンから事前生成・検証済み。\n' +
  '   ゲーム本体はこの配列からランダムに選ぶだけで、実行時に単語を組み合わせて\n' +
  '   文を作ることはしない。\n' +
  '   再生成する場合: node build-questions.js\n' +
  '   ========================================================================== */\n';
var body = 'var EIGO_QUESTIONS = ' + JSON.stringify(all) + ';\n' +
  "if (typeof module !== 'undefined' && module.exports) module.exports = EIGO_QUESTIONS;\n" +
  "else (typeof window !== 'undefined' ? window : globalThis).EigoQuestions = EIGO_QUESTIONS;\n";

fs.writeFileSync(path.join(__dirname, 'questions.js'), header + body);
console.log('questions.js を書き出しました。');
