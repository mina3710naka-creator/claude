// データパック生成ロジック(ブラウザ/Node 両対応)
(function (root) {
  const DEFAULT_PACK_FORMAT = 121; // Minecraft Java 26.3 の data pack version(要確認)

  const TRIGGERS = {
    block_break:  { label: 'ブロックを掘る', fields: [{ key: 'blocks', label: 'ブロックID(カンマ区切り)', type: 'text', def: 'stone' }] },
    place_block:  { label: 'ブロックを置く', fields: [{ key: 'block', label: 'ブロックID(空欄=何でも)', type: 'text', def: '' }] },
    kill_mob:     { label: 'モブを倒す',     fields: [{ key: 'mob', label: 'モブID(空欄=何でも)', type: 'text', def: '' }] },
    take_damage:  { label: 'ダメージを受ける', fields: [] },
    jump:         { label: 'ジャンプする',   fields: [] },
    death:        { label: '死ぬ',           fields: [] },
  };

  const EFFECTS = {
    drop_random_item: { label: 'ランダムにアイテムが出る', fields: [
      { key: 'items', label: 'アイテム一覧(1行に「ID 重み」)', type: 'textarea', def: 'diamond 1\napple 10\niron_ingot 5' },
      { key: 'count', label: '個数', type: 'number', def: 1 } ] },
    explosion:   { label: '爆発する', fields: [] },
    potion:      { label: 'ポーション効果', fields: [
      { key: 'effect', label: '効果ID', type: 'text', def: 'speed' },
      { key: 'seconds', label: '秒数', type: 'number', def: 10 },
      { key: 'level', label: 'レベル(0=I)', type: 'number', def: 0 } ] },
    spawn_mob:   { label: 'モブが出る', fields: [
      { key: 'mob', label: 'モブID', type: 'text', def: 'zombie' },
      { key: 'count', label: '数', type: 'number', def: 1 } ] },
    lightning:   { label: '雷が落ちる', fields: [] },
    random_teleport: { label: 'ランダムにテレポート', fields: [{ key: 'range', label: '範囲(ブロック)', type: 'number', def: 20 }] },
    message:     { label: 'メッセージを表示', fields: [{ key: 'text', label: '文章', type: 'text', def: 'やったね!' }] },
    give_xp:     { label: '経験値をもらう', fields: [{ key: 'amount', label: '量', type: 'number', def: 10 }] },
    heal:        { label: '体力が回復', fields: [] },
  };

  const ID_RE = /^[a-z0-9_.\-]+(:[a-z0-9_.\-\/]+)?$/;
  function rid(v, what) {
    v = String(v == null ? '' : v).trim().toLowerCase();
    if (!ID_RE.test(v)) throw new Error(`${what} が不正です: "${v}"`);
    return v.includes(':') ? v : 'minecraft:' + v;
  }
  const num = (v, min, max, def) => {
    v = Math.floor(Number(v)); if (!Number.isFinite(v)) v = def;
    return Math.min(max, Math.max(min, v));
  };
  const json = (o) => JSON.stringify(o, null, 2);

  function generate(cfg) {
    const ns = String(cfg.id || '').trim();
    if (!/^[a-z0-9_]+$/.test(ns)) throw new Error('パックIDは英小文字・数字・_ のみです');
    const files = {};
    const load = [], tick = [];
    const chances = new Set();

    files['pack.mcmeta'] = json({ pack: {
      description: cfg.description || cfg.name || ns,
      min_format: num(cfg.packFormat, 1, 9999, DEFAULT_PACK_FORMAT),
      max_format: num(cfg.packFormat, 1, 9999, DEFAULT_PACK_FORMAT) } });

    (cfg.rules || []).forEach((rule, ri) => {
      const i = ri + 1;
      if (!rule.triggers.length) throw new Error(`ルール${i}: トリガーを1つ以上選んでください`);
      if (!rule.effects.length) throw new Error(`ルール${i}: 効果を1つ以上選んでください`);

      // 効果 → ルール関数
      const lines = [];
      rule.effects.forEach((e, ei) => {
        const p = e.params || {}; const k = ei + 1;
        let cmd;
        switch (e.type) {
          case 'drop_random_item': {
            const entries = String(p.items || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => {
              const [id, w] = s.split(/\s+/);
              return { type: 'minecraft:item', name: rid(id, 'アイテムID'), weight: num(w, 1, 10000, 1),
                functions: [{ function: 'minecraft:set_count', count: num(p.count, 1, 64, 1) }] };
            });
            if (!entries.length) throw new Error(`ルール${i}: アイテム一覧が空です`);
            files[`data/${ns}/loot_table/r${i}_e${k}.json`] = json({ pools: [{ rolls: 1, entries }] });
            cmd = `loot spawn ~ ~ ~ loot ${ns}:r${i}_e${k}`; break; }
          case 'explosion': cmd = 'summon minecraft:tnt ~ ~ ~ {fuse:0}'; break;
          case 'potion': cmd = `effect give @s ${rid(p.effect, '効果ID')} ${num(p.seconds, 1, 100000, 10)} ${num(p.level, 0, 255, 0)}`; break;
          case 'spawn_mob': { const mob = rid(p.mob, 'モブID'); const n = num(p.count, 1, 20, 1);
            cmd = Array.from({ length: n }, () => `summon ${mob} ~ ~ ~`); break; }
          case 'lightning': cmd = 'summon minecraft:lightning_bolt ~ ~ ~'; break;
          case 'random_teleport': cmd = `spreadplayers ~ ~ 0 ${num(p.range, 1, 1000, 20)} false @s`; break;
          case 'message': cmd = `tellraw @s ${JSON.stringify({ text: String(p.text || '').replace(/[\r\n]+/g, ' ') })}`; break;
          case 'give_xp': cmd = `xp add @s ${num(p.amount, 1, 100000, 10)} points`; break;
          case 'heal': cmd = 'effect give @s minecraft:instant_health 1 4'; break;
          default: throw new Error(`未知の効果: ${e.type}`);
        }
        const ch = num(e.chance, 1, 100, 100);
        let prefix = '';
        if (ch < 100) { chances.add(ch); prefix = `execute if predicate ${ns}:chance_${ch} run `; }
        (Array.isArray(cmd) ? cmd : [cmd]).forEach(c => lines.push(prefix + c));
      });
      files[`data/${ns}/function/rule_${i}.mcfunction`] = lines.join('\n') + '\n';

      // トリガー
      rule.triggers.forEach((t, ti) => {
        const j = ti + 1; const p = t.params || {};
        const adv = (trigger, conditions) => {
          const criterion = { trigger }; if (conditions) criterion.conditions = conditions;
          files[`data/${ns}/advancement/r${i}_t${j}.json`] = json({
            criteria: { t: criterion }, rewards: { function: `${ns}:adv_${i}_${j}` } });
          files[`data/${ns}/function/adv_${i}_${j}.mcfunction`] =
            `advancement revoke @s only ${ns}:r${i}_t${j}\nfunction ${ns}:rule_${i}\n`;
        };
        const stat = (criteria, b) => {
          const obj = `${ns}_r${i}t${j}${b ? 'b' + b : ''}`;
          load.push(`scoreboard objectives add ${obj} ${criteria}`);
          tick.push(`execute as @a[scores={${obj}=1..}] at @s run function ${ns}:rule_${i}`);
          tick.push(`scoreboard players set @a[scores={${obj}=1..}] ${obj} 0`);
        };
        switch (t.type) {
          case 'block_break': {
            const blocks = String(p.blocks || '').split(',').map(s => s.trim()).filter(Boolean);
            if (!blocks.length) throw new Error(`ルール${i}: 掘るブロックを指定してください`);
            blocks.forEach((b, bi) => stat(`minecraft.mined:${rid(b, 'ブロックID').replace(':', '.')}`, bi + 1));
            break; }
          case 'place_block':
            adv('minecraft:placed_block', String(p.block || '').trim()
              ? { location: [{ condition: 'minecraft:block_state_property', block: rid(p.block, 'ブロックID') }] } : null);
            break;
          case 'kill_mob':
            adv('minecraft:player_killed_entity', String(p.mob || '').trim()
              ? { entity: [{ condition: 'minecraft:entity_properties', entity: 'this', predicate: { type: rid(p.mob, 'モブID') } }] } : null);
            break;
          case 'take_damage': adv('minecraft:entity_hurt_player', null); break;
          case 'jump': stat('minecraft.custom:minecraft.jump'); break;
          case 'death': stat('minecraft.custom:minecraft.deaths'); break;
          default: throw new Error(`未知のトリガー: ${t.type}`);
        }
      });
    });

    chances.forEach(ch => {
      files[`data/${ns}/predicate/chance_${ch}.json`] = json({ condition: 'minecraft:random_chance', chance: ch / 100 });
    });
    files[`data/${ns}/function/load.mcfunction`] = load.join('\n') + '\n';
    files[`data/${ns}/function/tick.mcfunction`] = tick.join('\n') + '\n';
    files['data/minecraft/tags/function/load.json'] = json({ values: [`${ns}:load`] });
    files['data/minecraft/tags/function/tick.json'] = json({ values: [`${ns}:tick`] });
    return files;
  }

  // ---- 無圧縮(STORE)zip ライタ ----
  const CRC = (() => { const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

  function zip(files) {
    const enc = new TextEncoder(); const parts = []; const central = []; let offset = 0;
    const u16 = (n) => [n & 255, (n >> 8) & 255];
    const u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    for (const [name, text] of Object.entries(files)) {
      const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
      const common = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nb.length), ...u16(0)];
      parts.push(new Uint8Array([0x50, 0x4b, 3, 4, ...common]), nb, data);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), nb);
      offset += 30 + nb.length + data.length;
    }
    const cdSize = central.reduce((s, a) => s + a.length, 0);
    const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(Object.keys(files).length), ...u16(Object.keys(files).length), ...u32(cdSize), ...u32(offset), 0, 0]);
    const all = [...parts, ...central, end]; const out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
    let o = 0; for (const a of all) { out.set(a, o); o += a.length; } return out;
  }

  const api = { TRIGGERS, EFFECTS, DEFAULT_PACK_FORMAT, generate, zip };
  if (typeof module !== 'undefined') module.exports = api; else root.DPGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
