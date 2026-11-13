const NL = require('./nl.js'); const G = require('./generator.js');
const cases = [
 'ブロックを掘ったらランダムにアイテムが出る',
 'ダイヤ鉱石を掘ったら50%の確率でダイヤが3個出て、爆発する',
 'ジャンプしたら速度が2倍になる。死んだら元に戻る',
 'ゾンビを倒すと経験値を100もらえて、「やったね!」と表示する',
 'ブロックを置くたびにジャンプ力上昇が重ねがけされる',
 'りんごを食べたら速度上昇を60秒、暗視をレベル3で付けて雷が落ちる',
 '石か土を掘ったら10分の1の確率でクリーパーが2体出る',
 '攻撃を受けたら回復して、画面に「いたっ」と大きく表示',
 '寝たら昼になって晴れる',
 'ブロックを掘ると足元が金ブロックに変わる',
 '釣りをしたらテレポートする',
 'なんか楽しいことが起きる',
 '掘ったらよくわからないことが起きる',
];
for (const c of cases) { const r = NL.parse(c); console.log('\n>', c);
  r.rules.forEach(x => console.log('  T:', x.triggers.map(t => t.type + JSON.stringify(t.params)).join(' | '), '\n  E:', x.effects.map(e => `${e.type}@${e.chance}${JSON.stringify(e.params).replace(/"items":"[^"]*",?/, '')}`).join(' | ')));
  r.notes.forEach(n => console.log('  !', n));
  if (r.rules.length) G.generate({ id: 'x', rules: r.rules }); }
