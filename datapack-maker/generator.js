// データパック生成ロジック(ブラウザ/Node 両対応)
(function (root) {
  const DEFAULT_PACK_FORMAT = 121; // Minecraft Java 26.3 の data pack version(要確認)

  const TRIGGERS = {
    block_break:  { label: 'ブロックを掘る', fields: [{ key: 'blocks', label: 'ブロックID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    place_block:  { label: 'ブロックを置く', fields: [{ key: 'block', label: 'ブロックID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    kill_mob:     { label: 'モブを倒す',     fields: [{ key: 'mob', label: 'モブID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    attack_mob:   { label: 'モブを攻撃する', fields: [{ key: 'mob', label: 'モブID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    take_damage:  { label: 'ダメージを受ける', fields: [] },
    jump:         { label: 'ジャンプする',   fields: [] },
    death:        { label: '死ぬ',           fields: [] },
    eat_item:     { label: '食べる・飲む',   fields: [{ key: 'item', label: 'アイテムID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    sleep:        { label: 'ベッドで寝る',   fields: [] },
    fish:         { label: '釣りで何かが掛かる', fields: [] },
    breed:        { label: '動物を繁殖させる', fields: [] },
    tame:         { label: '動物を手なずける', fields: [] },
    trade:        { label: '村人と取引する', fields: [] },
    enchant:      { label: 'アイテムをエンチャントする', fields: [] },
    totem:        { label: 'トーテムを使う', fields: [] },
    dimension:    { label: 'ディメンションを移動する', fields: [] },
    shoot_crossbow: { label: 'クロスボウを撃つ', fields: [] },
    drop_item:    { label: 'アイテムを捨てる', fields: [] },
    open_chest:   { label: 'チェストを開ける', fields: [] },
    crafting:     { label: '作業台を使う',   fields: [] },
    noteblock:    { label: '音符ブロックを鳴らす', fields: [] },
    fall:         { label: '高い所から落ちる', fields: [] },
    right_click_block: { label: 'ブロックにアイテムを使う(右クリック)', fields: [] },
    right_click_mob: { label: 'モブを右クリックする', fields: [{ key: 'mob', label: 'モブID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    fill_bucket:  { label: 'バケツに水・溶岩・牛乳を入れる', fields: [] },
    brew_potion:  { label: 'ポーションを醸造する', fields: [] },
    cure_villager: { label: 'ゾンビ村人を治す', fields: [] },
    summon_golem: { label: 'ゴーレム・ウィザーを作る', fields: [{ key: 'mob', label: 'モブID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    target_hit:   { label: 'ターゲットブロックに当てる', fields: [] },
    talk_villager: { label: '村人と話す', fields: [] },
    furnace:      { label: 'かまどを使う', fields: [] },
    anvil:        { label: '金床を使う', fields: [] },
    ender_chest:  { label: 'エンダーチェストを開ける', fields: [] },
    bell:         { label: '鐘を鳴らす', fields: [] },
    fish_caught:  { label: '魚を釣り上げる', fields: [] },
    raid_win:     { label: '襲撃に勝つ', fields: [] },
  };

  // 進捗(advancement)で検知するもの
  const ADV = {
    place_block: 'minecraft:placed_block', kill_mob: 'minecraft:player_killed_entity',
    attack_mob: 'minecraft:player_hurt_entity', take_damage: 'minecraft:entity_hurt_player',
    eat_item: 'minecraft:consume_item', sleep: 'minecraft:slept_in_bed', fish: 'minecraft:fishing_rod_hooked',
    breed: 'minecraft:bred_animals', tame: 'minecraft:tame_animal', trade: 'minecraft:villager_trade',
    enchant: 'minecraft:enchanted_item', totem: 'minecraft:used_totem', dimension: 'minecraft:changed_dimension',
    shoot_crossbow: 'minecraft:shot_crossbow',
    fall: 'minecraft:fall_from_height', right_click_block: 'minecraft:item_used_on_block',
    right_click_mob: 'minecraft:player_interacted_with_entity', fill_bucket: 'minecraft:filled_bucket',
    brew_potion: 'minecraft:brewed_potion', cure_villager: 'minecraft:cured_zombie_villager',
    summon_golem: 'minecraft:summoned_entity', target_hit: 'minecraft:target_hit',
  };
  // 統計(scoreboard)で検知するもの
  const STAT = {
    jump: 'minecraft.custom:minecraft.jump', death: 'minecraft.custom:minecraft.deaths',
    drop_item: 'minecraft.custom:minecraft.drop', open_chest: 'minecraft.custom:minecraft.open_chest',
    crafting: 'minecraft.custom:minecraft.interact_with_crafting_table', noteblock: 'minecraft.custom:minecraft.play_noteblock',
    talk_villager: 'minecraft.custom:minecraft.talked_to_villager', furnace: 'minecraft.custom:minecraft.interact_with_furnace',
    anvil: 'minecraft.custom:minecraft.interact_with_anvil', ender_chest: 'minecraft.custom:minecraft.open_enderchest',
    bell: 'minecraft.custom:minecraft.bell_ring', fish_caught: 'minecraft.custom:minecraft.fish_caught',
    raid_win: 'minecraft.custom:minecraft.raid_win',
  };

  const EFFECTS = {
    drop_random_item: { label: 'ランダムにアイテムが出る', fields: [
      { key: 'items', label: 'アイテム一覧(1行に「ID 重み」・空欄=何でも)', type: 'textarea', def: '' },
      { key: 'count', label: '個数', type: 'number', def: 1 } ] },
    give_item:   { label: 'アイテムをもらう', fields: [
      { key: 'item', label: 'アイテムID', type: 'text', def: 'diamond' },
      { key: 'count', label: '個数', type: 'number', def: 1 } ] },
    explosion:   { label: '爆発する', fields: [] },
    potion:      { label: 'ポーション効果', fields: [
      { key: 'effect', label: '効果ID', type: 'text', def: 'speed' },
      { key: 'seconds', label: '秒数', type: 'number', def: 10 },
      { key: 'level', label: 'レベル(0=I)', type: 'number', def: 0 },
      { key: 'stack', label: '重ねがけ(発動するたびレベル+1。死ぬとリセット)', type: 'checkbox', def: false } ] },
    speed2x:     { label: '移動速度2倍', fields: [] },
    jump2x:      { label: 'ジャンプ2倍(高さ約2倍)', fields: [] },
    reset_attr:  { label: '速度・ジャンプを元に戻す', fields: [] },
    clear_effects: { label: '効果をすべて消す', fields: [] },
    spawn_mob:   { label: 'モブが出る', fields: [
      { key: 'mob', label: 'モブID', type: 'text', def: 'zombie' },
      { key: 'count', label: '数', type: 'number', def: 1 } ] },
    lightning:   { label: '雷が落ちる', fields: [] },
    damage:      { label: 'ダメージを受ける', fields: [{ key: 'amount', label: 'ダメージ量(2=ハート1個)', type: 'number', def: 4 }] },
    launch:      { label: '空高く打ち上げられる', fields: [] },
    random_teleport: { label: 'ランダムにテレポート', fields: [{ key: 'range', label: '範囲(ブロック)', type: 'number', def: 20 }] },
    set_spawn:   { label: 'リスポーン地点を設定', fields: [] },
    setblock_below: { label: '足元をブロックに変える', fields: [{ key: 'block', label: 'ブロックID', type: 'text', def: 'gold_block' }] },
    time:        { label: '時間を変える', fields: [{ key: 'to', label: '時間', type: 'select', options: ['day', 'noon', 'night', 'midnight'], def: 'day' }] },
    weather:     { label: '天気を変える', fields: [{ key: 'to', label: '天気', type: 'select', options: ['clear', 'rain', 'thunder'], def: 'rain' }] },
    message:     { label: 'メッセージを表示', fields: [{ key: 'text', label: '文章', type: 'text', def: 'やったね!' }] },
    title:       { label: '画面の真ん中に大きく表示', fields: [{ key: 'text', label: '文章', type: 'text', def: 'すごい!' }] },
    sound:       { label: '音を鳴らす', fields: [{ key: 'sound', label: '音ID', type: 'text', def: 'entity.player.levelup' }] },
    particle:    { label: 'パーティクルを出す', fields: [{ key: 'particle', label: 'パーティクルID', type: 'text', def: 'heart' }] },
    give_xp:     { label: '経験値をもらう', fields: [{ key: 'amount', label: '量', type: 'number', def: 10 }] },
    heal:        { label: '体力が回復', fields: [] },
    feed:        { label: '満腹になる', fields: [] },
    fire_here:   { label: '足元が燃える', fields: [] },
    water:       { label: '足元に水が湧く', fields: [] },
    lava:        { label: '足元に溶岩が湧く', fields: [] },
    setblock_here: { label: 'その場にブロックが出る', fields: [{ key: 'block', label: 'ブロックID', type: 'text', def: 'cobweb' }] },
    floor_fill:  { label: '足元一帯をブロックに変える', fields: [
      { key: 'block', label: 'ブロックID', type: 'text', def: 'gold_block' }, { key: 'radius', label: '半径(1〜8)', type: 'number', def: 2 }] },
    gamemode:    { label: 'ゲームモードを変える', fields: [{ key: 'mode', label: 'モード', type: 'select', options: ['survival', 'adventure', 'creative', 'spectator'], def: 'creative' }] },
    equip:       { label: '装備・アイテムをつける', fields: [
      { key: 'slot', label: '場所', type: 'select', options: ['head', 'chest', 'legs', 'feet', 'mainhand', 'offhand'], def: 'head' },
      { key: 'item', label: 'アイテムID', type: 'text', def: 'diamond_helmet' }] },
    give_level:  { label: 'レベルが上がる', fields: [{ key: 'amount', label: 'レベル数', type: 'number', def: 1 }] },
    tp_up:       { label: '真上にテレポート', fields: [{ key: 'height', label: '高さ(ブロック)', type: 'number', def: 20 }] },
    dash:        { label: '前にダッシュ(瞬間移動)', fields: [{ key: 'distance', label: '距離(ブロック)', type: 'number', def: 8 }] },
    broadcast:   { label: '全員にメッセージ', fields: [{ key: 'text', label: '文章', type: 'text', def: 'すごいことが起きた!' }] },
    actionbar:   { label: '画面の下に短く表示', fields: [{ key: 'text', label: '文章', type: 'text', def: 'やったね!' }] },
    kill_self:   { label: '即死する', fields: [] },
  };

  // 「何でも掘る」用の、掘れる主なブロック
  const ANY_BLOCKS = ('stone cobblestone granite diorite andesite deepslate cobbled_deepslate tuff calcite dripstone_block ' +
    'dirt grass_block podzol mycelium coarse_dirt rooted_dirt mud clay gravel sand red_sand sandstone red_sandstone ' +
    'coal_ore iron_ore copper_ore gold_ore redstone_ore lapis_ore diamond_ore emerald_ore ' +
    'deepslate_coal_ore deepslate_iron_ore deepslate_copper_ore deepslate_gold_ore deepslate_redstone_ore ' +
    'deepslate_lapis_ore deepslate_diamond_ore deepslate_emerald_ore nether_gold_ore nether_quartz_ore ancient_debris ' +
    'netherrack basalt blackstone soul_sand soul_soil magma_block glowstone end_stone obsidian crying_obsidian ' +
    'oak_log spruce_log birch_log jungle_log acacia_log dark_oak_log mangrove_log cherry_log ' +
    'oak_planks spruce_planks birch_planks jungle_planks acacia_planks dark_oak_planks mangrove_planks cherry_planks ' +
    'oak_leaves spruce_leaves birch_leaves jungle_leaves acacia_leaves dark_oak_leaves mangrove_leaves cherry_leaves azalea_leaves ' +
    'short_grass tall_grass fern vine sugar_cane cactus bamboo pumpkin melon wheat carrots potatoes beetroots ' +
    'snow snow_block ice packed_ice blue_ice glass white_wool bricks stone_bricks mossy_cobblestone ' +
    'bookshelf crafting_table furnace chest barrel hay_block cobweb sponge terracotta ' +
    'iron_block gold_block diamond_block emerald_block copper_block coal_block redstone_block lapis_block ' +
    'amethyst_block amethyst_cluster moss_block sculk').split(' ').map(s => 'minecraft:' + s);

  // 「何でも」用: ランダムに出るアイテムの候補(全アイテムではなく、入手できる主なもの)
  const ANY_ITEMS = ('acacia_log acacia_planks acacia_sapling amethyst_shard andesite anvil apple arrow baked_potato bamboo barrel beacon beef beetroot beetroot_seeds beetroot_soup bell birch_log birch_planks birch_sapling blast_furnace blaze_powder blaze_rod blue_ice bone bone_meal book bookshelf bow bread brewing_stand brick bricks brown_mushroom brush bucket cactus cake campfire carrot carrot_on_a_stick cartography_table cauldron chain chainmail_boots chainmail_chestplate chainmail_helmet chainmail_leggings charcoal chest chest_minecart chicken clay clay_ball clock coal coal_block coal_ore coarse_dirt cobbled_deepslate cobblestone cobblestone_slab cobblestone_stairs cobweb cod compass composter cooked_beef cooked_chicken cooked_cod cooked_mutton cooked_porkchop cooked_rabbit cooked_salmon cookie copper_block copper_ingot copper_ore crafting_table crossbow crying_obsidian dandelion dark_oak_log dark_oak_planks dark_oak_sapling daylight_detector deepslate diamond diamond_axe diamond_block diamond_boots diamond_chestplate diamond_helmet diamond_hoe diamond_horse_armor diamond_leggings diamond_ore diamond_pickaxe diamond_shovel diamond_sword diorite dirt dispenser dragon_breath dried_kelp dropper egg elytra emerald emerald_block emerald_ore enchanted_book enchanted_golden_apple enchanting_table end_crystal end_rod end_stone ender_chest ender_eye ender_pearl experience_bottle feather fern firework_rocket firework_star fishing_rod fletching_table flint flint_and_steel flower_pot furnace furnace_minecart ghast_tear glass glass_bottle glistering_melon_slice glow_berries glow_ink_sac glowstone gold_block gold_ingot gold_nugget gold_ore golden_apple golden_axe golden_boots golden_carrot golden_chestplate golden_helmet golden_hoe golden_horse_armor golden_leggings golden_pickaxe golden_shovel golden_sword granite grass_block gravel grindstone gunpowder hay_block heart_of_the_sea honey_block honey_bottle hopper hopper_minecart ice ink_sac iron_axe iron_bars iron_block iron_boots iron_chestplate iron_helmet iron_hoe iron_horse_armor iron_ingot iron_leggings iron_nugget iron_ore iron_pickaxe iron_shovel iron_sword item_frame jukebox jungle_log jungle_planks jungle_sapling kelp ladder lantern lapis_block lapis_lazuli lapis_ore lava_bucket lead leather leather_boots leather_chestplate leather_helmet leather_horse_armor leather_leggings lectern lever lily_pad lodestone loom mace magma_cream map melon melon_seeds melon_slice milk_bucket minecart mushroom_stew music_disc_13 music_disc_cat mutton mycelium name_tag nautilus_shell nether_brick nether_star nether_wart netherite_axe netherite_block netherite_boots netherite_chestplate netherite_helmet netherite_hoe netherite_ingot netherite_leggings netherite_pickaxe netherite_shovel netherite_sword netherrack note_block oak_boat oak_button oak_door oak_fence oak_log oak_planks oak_pressure_plate oak_sapling oak_sign oak_slab oak_stairs observer obsidian packed_ice painting paper phantom_membrane piston podzol poisonous_potato poppy porkchop potato powered_rail prismarine_crystals prismarine_shard pumpkin pumpkin_pie pumpkin_seeds quartz quartz_block rabbit rabbit_foot rabbit_stew rail raw_copper raw_gold raw_iron red_mushroom red_sand red_sandstone redstone redstone_block redstone_lamp redstone_ore redstone_torch respawn_anchor rotten_flesh saddle salmon sand sandstone scaffolding shears shield shulker_shell slime_ball slime_block smithing_table smoker snow_block soul_campfire soul_lantern soul_sand spectral_arrow spider_eye sponge spruce_log spruce_planks spruce_sapling spyglass stick sticky_piston stone stone_axe stone_bricks stone_button stone_hoe stone_pickaxe stone_pressure_plate stone_shovel stone_slab stone_stairs stone_sword stonecutter string sugar sugar_cane suspicious_stew sweet_berries target terracotta tnt torch totem_of_undying trident tripwire_hook turtle_helmet vine water_bucket wheat wheat_seeds white_bed white_wool wind_charge wooden_axe wooden_hoe wooden_pickaxe wooden_shovel wooden_sword writable_book').split(' ').map(s => 'minecraft:' + s);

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
  const pick = (v, options, def) => options.includes(v) ? v : def;
  const json = (o) => JSON.stringify(o, null, 2);

  function generate(cfg) {
    const ns = String(cfg.id || '').trim();
    if (!/^[a-z0-9_]+$/.test(ns)) throw new Error('パックIDは英小文字・数字・_ のみです');
    const files = {};
    const load = [], tick = [], stackObjs = [];
    const chances = new Set();
    const mineMap = {}; const anyMine = [];
    const rulePath = (i) => `${ns}:rule_${i}`;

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
            if (!entries.length) ANY_ITEMS.forEach(name => entries.push({ type: 'minecraft:item', name, weight: 1,
              functions: [{ function: 'minecraft:set_count', count: num(p.count, 1, 64, 1) }] }));
            files[`data/${ns}/loot_table/r${i}_e${k}.json`] = json({ pools: [{ rolls: 1, entries }] });
            cmd = `loot spawn ~ ~ ~ loot ${ns}:r${i}_e${k}`; break; }
          case 'give_item': cmd = `give @s ${rid(p.item, 'アイテムID')} ${num(p.count, 1, 6400, 1)}`; break;
          case 'explosion': cmd = 'summon minecraft:tnt ~ ~ ~ {fuse:0}'; break;
          case 'potion': {
            const eff = rid(p.effect, '効果ID'), secs = num(p.seconds, 1, 100000, 10);
            if (p.stack === true || p.stack === 'true') {
              const obj = `${ns}_s${i}_${k}`; load.push(`scoreboard objectives add ${obj} dummy`); stackObjs.push(obj);
              files[`data/${ns}/function/r${i}_e${k}_apply.mcfunction`] = `$effect give @s ${eff} ${secs} $(lvl) true\n`;
              files[`data/${ns}/function/r${i}_e${k}_stack.mcfunction`] =
                `scoreboard players add @s ${obj} 0\n` +
                `execute store result storage ${ns}:tmp lvl int 1 run scoreboard players get @s ${obj}\n` +
                `function ${ns}:r${i}_e${k}_apply with storage ${ns}:tmp\n` +
                `scoreboard players add @s ${obj} 1\n` +
                `execute if score @s ${obj} matches 256.. run scoreboard players set @s ${obj} 255\n`;
              cmd = `function ${ns}:r${i}_e${k}_stack`;
            } else cmd = `effect give @s ${eff} ${secs} ${num(p.level, 0, 255, 0)}`;
            break; }
          case 'speed2x': cmd = [`attribute @s minecraft:movement_speed modifier remove ${ns}:speed2x`,
            `attribute @s minecraft:movement_speed modifier add ${ns}:speed2x 1 add_multiplied_base`]; break;
          case 'jump2x': cmd = [`attribute @s minecraft:jump_strength modifier remove ${ns}:jump2x`,
            `attribute @s minecraft:jump_strength modifier add ${ns}:jump2x 0.414 add_multiplied_base`]; break;
          case 'reset_attr': cmd = [`attribute @s minecraft:movement_speed modifier remove ${ns}:speed2x`,
            `attribute @s minecraft:jump_strength modifier remove ${ns}:jump2x`]; break;
          case 'clear_effects': cmd = 'effect clear @s'; break;
          case 'spawn_mob': { const mob = rid(p.mob, 'モブID'); const n = num(p.count, 1, 20, 1);
            cmd = Array.from({ length: n }, () => `summon ${mob} ~ ~ ~`); break; }
          case 'lightning': cmd = 'summon minecraft:lightning_bolt ~ ~ ~'; break;
          case 'damage': cmd = `damage @s ${num(p.amount, 1, 1000, 4)} minecraft:magic`; break;
          case 'launch': cmd = 'effect give @s minecraft:levitation 2 20 true'; break;
          case 'random_teleport': cmd = `spreadplayers ~ ~ 0 ${num(p.range, 1, 1000, 20)} false @s`; break;
          case 'set_spawn': cmd = 'spawnpoint @s ~ ~ ~'; break;
          case 'setblock_below': cmd = `setblock ~ ~-1 ~ ${rid(p.block, 'ブロックID')}`; break;
          case 'time': cmd = `time set ${pick(p.to, ['day', 'noon', 'night', 'midnight'], 'day')}`; break;
          case 'weather': cmd = `weather ${pick(p.to, ['clear', 'rain', 'thunder'], 'rain')}`; break;
          case 'message': cmd = `tellraw @s ${JSON.stringify({ text: String(p.text || '').replace(/[\r\n]+/g, ' ') })}`; break;
          case 'title': cmd = `title @s title ${JSON.stringify({ text: String(p.text || '').replace(/[\r\n]+/g, ' ') })}`; break;
          case 'sound': cmd = `playsound ${rid(p.sound, '音ID')} master @s ~ ~ ~ 1 1`; break;
          case 'particle': cmd = `particle ${rid(p.particle, 'パーティクルID')} ~ ~1 ~ 0.5 0.5 0.5 0 20`; break;
          case 'give_xp': cmd = `xp add @s ${num(p.amount, 1, 100000, 10)} points`; break;
          case 'fire_here': cmd = 'setblock ~ ~ ~ minecraft:fire'; break;
          case 'water': cmd = 'setblock ~ ~ ~ minecraft:water'; break;
          case 'lava': cmd = 'setblock ~ ~ ~ minecraft:lava'; break;
          case 'setblock_here': cmd = `setblock ~ ~ ~ ${rid(p.block, 'ブロックID')}`; break;
          case 'floor_fill': { const r = num(p.radius, 1, 8, 2); cmd = `fill ~-${r} ~-1 ~-${r} ~${r} ~-1 ~${r} ${rid(p.block, 'ブロックID')}`; break; }
          case 'gamemode': cmd = `gamemode ${pick(p.mode, ['survival', 'adventure', 'creative', 'spectator'], 'creative')} @s`; break;
          case 'equip': { const slot = pick(p.slot, ['head', 'chest', 'legs', 'feet', 'mainhand', 'offhand'], 'head');
            const sl = { head: 'armor.head', chest: 'armor.chest', legs: 'armor.legs', feet: 'armor.feet', mainhand: 'weapon.mainhand', offhand: 'weapon.offhand' }[slot];
            cmd = `item replace entity @s ${sl} with ${rid(p.item, 'アイテムID')}`; break; }
          case 'give_level': cmd = `xp add @s ${num(p.amount, 1, 1000, 1)} levels`; break;
          case 'tp_up': cmd = `tp @s ~ ~${num(p.height, 1, 300, 20)} ~`; break;
          case 'dash': cmd = `tp @s ^ ^ ^${num(p.distance, 1, 100, 8)}`; break;
          case 'broadcast': cmd = `tellraw @a ${JSON.stringify({ text: String(p.text || '').replace(/[\r\n]+/g, ' ') })}`; break;
          case 'actionbar': cmd = `title @s actionbar ${JSON.stringify({ text: String(p.text || '').replace(/[\r\n]+/g, ' ') })}`; break;
          case 'kill_self': cmd = 'kill @s'; break;
          case 'heal': cmd = 'effect give @s minecraft:instant_health 1 4'; break;
          case 'feed': cmd = 'effect give @s minecraft:saturation 1 10'; break;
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
        const ids = (key, what) => String(p[key] || '').split(',').map(x => x.trim()).filter(Boolean).map(x => rid(x, what));
        // 条件のリスト(どれか1つに当てはまれば発動)。空なら条件なし
        const adv = (condList) => {
          const list = condList.length ? condList : [null]; const criteria = {};
          list.forEach((c, n) => { criteria['t' + (n + 1)] = c ? { trigger: ADV[t.type], conditions: c } : { trigger: ADV[t.type] }; });
          files[`data/${ns}/advancement/r${i}_t${j}.json`] = json({
            criteria, requirements: [Object.keys(criteria)], rewards: { function: `${ns}:adv_${i}_${j}` } });
          files[`data/${ns}/function/adv_${i}_${j}.mcfunction`] =
            `advancement revoke @s only ${ns}:r${i}_t${j}\nfunction ${rulePath(i)}\n`;
        };
        const mobConds = () => ids('mob', 'モブID').map(id =>
          ({ entity: [{ condition: 'minecraft:entity_properties', entity: 'this', predicate: { type: id } }] }));
        if (t.type === 'block_break') {
          const blocks = String(p.blocks || '').split(',').map(s => s.trim()).filter(Boolean);
          if (!blocks.length) anyMine.push(i);
          else blocks.forEach(b => { const id = rid(b, 'ブロックID'); (mineMap[id] = mineMap[id] || []).push(i); });
        } else if (STAT[t.type]) {
          const obj = `${ns}_r${i}t${j}`;
          load.push(`scoreboard objectives add ${obj} ${STAT[t.type]}`);
          tick.push(`execute as @a[scores={${obj}=1..}] at @s run function ${rulePath(i)}`);
          tick.push(`scoreboard players set @a[scores={${obj}=1..}] ${obj} 0`);
        } else if (t.type === 'place_block') {
          adv(ids('block', 'ブロックID').map(id => ({ location: [{ condition: 'minecraft:block_state_property', block: id }] })));
        } else if (['kill_mob', 'attack_mob', 'right_click_mob', 'summon_golem'].includes(t.type)) adv(mobConds());
        else if (t.type === 'eat_item') adv(ids('item', 'アイテムID').map(id => ({ item: { items: id } })));
        else if (ADV[t.type]) adv([]);
        else throw new Error(`未知のトリガー: ${t.type}`);
      });
    });

    // 「掘る」: ブロックごとに統計を1つだけ作り、聞き耳を立てているルールを呼ぶ
    const mineBlocks = anyMine.length ? [...new Set([...ANY_BLOCKS, ...Object.keys(mineMap)])] : Object.keys(mineMap);
    mineBlocks.forEach((b, bi) => {
      const obj = `${ns}_m${bi + 1}`;
      const listeners = [...new Set([...anyMine, ...(mineMap[b] || [])])];
      load.push(`scoreboard objectives add ${obj} minecraft.mined:${b.replace(':', '.')}`);
      listeners.forEach(i => tick.push(`execute as @a[scores={${obj}=1..}] at @s run function ${rulePath(i)}`));
      tick.push(`scoreboard players set @a[scores={${obj}=1..}] ${obj} 0`);
    });

    // 重ねがけは死んだらリセット
    if (stackObjs.length) {
      load.push(`scoreboard objectives add ${ns}_dead minecraft.custom:minecraft.deaths`);
      stackObjs.forEach(o => tick.push(`execute as @a[scores={${ns}_dead=1..}] run scoreboard players set @s ${o} 0`));
      tick.push(`scoreboard players set @a[scores={${ns}_dead=1..}] ${ns}_dead 0`);
    }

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
