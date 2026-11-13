const G = require('./generator.js'); const fs = require('fs');
const dflt = d => Object.fromEntries(d.fields.map(f => [f.key, f.def]));
// 全トリガー×全効果×全条件を1ルールに(対象も全種類)
const T = Object.keys(G.TARGETS);
const files = G.generate({ id: 'mypack', packFormat: 121, randomizer: { blocks: 'random', mobs: 'fixed', seed: 'abc' }, rules: [
  { conditions: Object.keys(G.CONDITIONS).map(type => ({ type })), every: 3, cooldown: 2, counter: '回数',
    triggers: Object.keys(G.TRIGGERS).map(type => ({ type })),
    effects: Object.keys(G.EFFECTS).map((type, n) => ({ type, chance: 50, target: T[n % T.length], params: { ...dflt(G.EFFECTS[type]), stack: true } })) },
  { mode: 'one', triggers: [{ type: 'block_break', params: { blocks: 'stone,dirt' } }], effects: [{ type: 'explosion' }, { type: 'lightning', target: 'random' }, { type: 'grow' }] } ] });
for (const [k, v] of Object.entries(files)) if (k.endsWith('.json') || k.endsWith('.mcmeta')) JSON.parse(v);
console.log('triggers', Object.keys(G.TRIGGERS).length, 'effects', Object.keys(G.EFFECTS).length, 'files', Object.keys(files).length);
const show = (k) => console.log('--', k, '\n' + files['data/mypack/function/' + k + '.mcfunction']);
show('rule_2'); show('rule_2_go'); show('rule_2_p3'); show('r1_e11_grow');
console.log(files['data/mypack/function/tick.mcfunction'].split('\n').slice(0, 8).join('\n'));
console.log(files['data/minecraft/loot_table/blocks/stone.json']);
if (process.argv[2]) fs.writeFileSync(process.argv[2], G.zip(files));
