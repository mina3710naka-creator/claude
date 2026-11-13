const G = require('./generator.js'); const fs = require('fs');
const all = (o, fn) => Object.fromEntries(Object.entries(o).map(([k, d]) => [k, fn(d)]));
const dflt = d => Object.fromEntries(d.fields.map(f => [f.key, f.def]));
// 全トリガー×全効果を1ルールに
const files = G.generate({ id: 'mypack', packFormat: 121, rules: [
  { triggers: Object.keys(G.TRIGGERS).map(type => ({ type, params: dflt(G.TRIGGERS[type]) })),
    effects: Object.keys(G.EFFECTS).map(type => ({ type, chance: 50, params: { ...dflt(G.EFFECTS[type]), stack: true } })) },
  { triggers: [{ type: 'block_break', params: { blocks: 'stone,dirt' } }], effects: [{ type: 'explosion' }] } ] });
for (const [k, v] of Object.entries(files)) if (k.endsWith('.json') || k.endsWith('.mcmeta')) JSON.parse(v);
console.log('triggers', Object.keys(G.TRIGGERS).length, 'effects', Object.keys(G.EFFECTS).length, 'files', Object.keys(files).length);
const t = files['data/mypack/function/tick.mcfunction'];
console.log('tick lines', t.split('\n').length, '| stone listeners:', t.match(/_m1=1\.\.\} at @s run function mypack:rule_\d/g));
console.log(files['data/mypack/function/r1_e4_stack.mcfunction'], files['data/mypack/function/r1_e4_apply.mcfunction']);
console.log(files['data/mypack/function/rule_1.mcfunction'].split('\n').filter(l=>/attribute|weather|time|title/.test(l)).join('\n'));
// 空欄の掘る=何でも / 指定のみ
const only = G.generate({ id: 'a', rules: [{ triggers: [{ type: 'block_break', params: { blocks: 'stone' } }], effects: [{ type: 'heal' }] }] });
console.log('specific-only objectives:', only['data/a/function/load.mcfunction'].trim().split('\n').length);
fs.writeFileSync(process.argv[2], G.zip(files));
