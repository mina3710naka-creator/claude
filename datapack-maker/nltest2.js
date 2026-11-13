const NL = require('./nl.js'); const G = require('./generator.js');
const cases = [
 '30秒ごとにランダムなプレイヤーの頭上にTNTが降ってくる',
 'スニークしながら10回掘るたびにガチャが回る',
 'ゾンビを倒すたびに体がだんだん大きくなる',
 '体力が半分以下になったら巨大化して攻撃力が10になる',
 'ネザーで村人を右クリックしたら全員にランダムなアイテムが出る',
 '夜になったら重力が月面になる',
 'ダイヤを手に入れたら足元の床が消える',
 'どんなブロックを壊してもランダムなアイテムが落ちる',
 'モブを倒したら固定ランダムでアイテムが落ちる',
 '1分ごとにどれか1つ、爆発か雷か落とし穴が起きる。右にカウントを表示',
 '10m歩くたびに足元が金ブロックになる',
 '誰かが死んだら全員が空高く打ち上げられる',
 '金ブロックを掘ったら「ボス」という名前の3倍の大きさのゾンビが出る',
 '落下ダメージを受けたらオオカミがペットになる',
 'ダイヤの剣を持って掘ったら、手に持っているものがランダムに変わる',
 '走り始めたら前方にTNTを置く。クールダウン3秒',
 'レベルが上がったらクリーパーが突然爆発して、時間が3秒止まる',
 '金ブロックの上に乗ったらスローモーションになる',
];
for (const c of cases) { const r = NL.parse(c); console.log('\n>', c);
  if (r.settings) console.log('  設定:', JSON.stringify(r.settings));
  r.rules.forEach(x => console.log('  R:', `mode=${x.mode} every=${x.every} cd=${x.cooldown} cnt="${x.counter}" cond=${x.conditions.map(c=>c.type+JSON.stringify(c.params)).join(',')}`,
    '\n  T:', x.triggers.map(t => t.type + JSON.stringify(t.params)).join(' | '), '\n  E:', x.effects.map(e => `${e.type}${e.target!=='self'?'['+e.target+']':''}${e.chance<100?'@'+e.chance:''}${JSON.stringify(e.params).replace(/"items":"[^"]*",?/, '')}`).join(' | ')));
  r.notes.forEach(n => console.log('  !', n));
  if (r.rules.length) G.generate({ id: 'x', rules: r.rules }); }
