const G = require('./generator.js'); const fs = require('fs');
const files = G.generate({ id: 'mypack', name: 'テスト', packFormat: 121, rules: [
  { triggers: [{ type: 'block_break', params: { blocks: 'stone, dirt' } }, { type: 'kill_mob', params: { mob: 'zombie' } }, { type: 'jump' }],
    effects: [{ type: 'drop_random_item', chance: 50, params: { items: 'diamond 1\napple 10', count: 2 } },
              { type: 'explosion' }, { type: 'message', params: { text: 'こんにちは"!' } }, { type: 'spawn_mob', params: { mob: 'creeper', count: 2 } }] } ] });
for (const [k, v] of Object.entries(files)) if (k.endsWith('.json') || k.endsWith('.mcmeta')) JSON.parse(v);
fs.writeFileSync(process.argv[2], G.zip(files));
for (const k of ['data/mypack/function/tick.mcfunction','data/mypack/function/rule_1.mcfunction','data/mypack/function/load.mcfunction']) console.log('--',k,'\n'+files[k]);
