// データパック生成ロジック(ブラウザ/Node 両対応)
(function (root) {
  const DEFAULT_PACK_FORMAT = 121; // Minecraft Java 26.3 の data pack version(要確認)
  const BIGNAME = 'minecraft';

  // select の選択肢は 'value|表示名' 形式
  const TARGETS = { self: '自分', all: '全員', near: '近くの他プレイヤー', random: 'ランダムな1人', mobs: '周囲のモブ(12ブロック)' };
  const MOB_FIELD = { key: 'mob', label: 'モブID(カンマ区切り・空欄=何でも)', type: 'text', def: '' };

  const TRIGGERS = {
    block_break:  { label: 'ブロックを掘る', fields: [{ key: 'blocks', label: 'ブロックID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    place_block:  { label: 'ブロックを置く', fields: [{ key: 'block', label: 'ブロックID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    kill_mob:     { label: 'モブを倒す',     fields: [MOB_FIELD] },
    attack_mob:   { label: 'モブを攻撃する', fields: [MOB_FIELD] },
    hit_player:   { label: '他のプレイヤーを攻撃する', fields: [] },
    take_damage:  { label: 'ダメージを受ける', fields: [] },
    damage_type:  { label: '特定のダメージを受ける', fields: [{ key: 'kind', label: 'ダメージの種類', type: 'select',
      options: ['fall|落下', 'fire|炎', 'explosion|爆発', 'drowning|溺れ', 'projectile|矢など飛び道具', 'lightning|雷', 'freezing|凍結'], def: 'fall' }] },
    jump:         { label: 'ジャンプする',   fields: [] },
    death:        { label: '死ぬ',           fields: [] },
    eat_item:     { label: '食べる・飲む',   fields: [{ key: 'item', label: 'アイテムID(カンマ区切り・空欄=何でも)', type: 'text', def: '' }] },
    pick_up_item: { label: 'アイテムを手に入れる(持ち物が変わる)', fields: [{ key: 'item', label: 'アイテムID(カンマ区切り)', type: 'text', def: 'diamond' }] },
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
    right_click_mob: { label: 'モブを右クリックする', fields: [MOB_FIELD] },
    fill_bucket:  { label: 'バケツに水・溶岩・牛乳を入れる', fields: [] },
    brew_potion:  { label: 'ポーションを醸造する', fields: [] },
    cure_villager: { label: 'ゾンビ村人を治す', fields: [] },
    summon_golem: { label: 'ゴーレム・ウィザーを作る', fields: [MOB_FIELD] },
    target_hit:   { label: 'ターゲットブロックに当てる', fields: [] },
    talk_villager: { label: '村人と話す', fields: [] },
    furnace:      { label: 'かまどを使う', fields: [] },
    anvil:        { label: '金床を使う', fields: [] },
    ender_chest:  { label: 'エンダーチェストを開ける', fields: [] },
    bell:         { label: '鐘を鳴らす', fields: [] },
    fish_caught:  { label: '魚を釣り上げる', fields: [] },
    raid_win:     { label: '襲撃に勝つ', fields: [] },
    // --- ここから常時チェック系 ---
    timer:        { label: '一定時間ごと', fields: [
      { key: 'seconds', label: '何秒ごと', type: 'number', def: 30 },
      { key: 'who', label: '誰に起こす', type: 'select', options: ['random|ランダムな1人', 'all|全員それぞれ'], def: 'random' }] },
    move:         { label: '一定距離を動くたびに', fields: [
      { key: 'kind', label: '動き方', type: 'select', options: ['walk|歩く', 'sprint|走る', 'swim|泳ぐ', 'aviate|エリトラで飛ぶ', 'crouch|スニークで歩く', 'climb|はしごを登る', 'boat|ボートで進む', 'horse|馬で進む', 'fall|落ちる'], def: 'walk' },
      { key: 'meters', label: '距離(m)', type: 'number', def: 10 }] },
    low_health:   { label: '体力が少なくなる(ピンチ)', fields: [{ key: 'hp', label: '体力(2=ハート1個)以下', type: 'number', def: 6 }] },
    stand_on:     { label: '特定のブロックの上に乗る', fields: [{ key: 'block', label: 'ブロックID(カンマ区切り)', type: 'text', def: 'gold_block' }] },
    y_below:      { label: '地下に潜る(Y座標が低くなる)', fields: [{ key: 'y', label: 'Y座標がこれ以下', type: 'number', def: 0 }] },
    y_above:      { label: '高い所に登る(Y座標が高くなる)', fields: [{ key: 'y', label: 'Y座標がこれ以上', type: 'number', def: 120 }] },
    in_water:     { label: '水に入る', fields: [] },
    sprint_start: { label: '走り始める', fields: [] },
    sneak_start:  { label: 'スニークし始める', fields: [] },
    on_fire:      { label: '燃え始める', fields: [] },
    glide_start:  { label: 'エリトラで飛び始める', fields: [] },
    night_start:  { label: '夜になる', fields: [] },
    day_start:    { label: '朝になる', fields: [] },
    level_up:     { label: '経験値レベルが上がる', fields: [] },
  };

  // 進捗(advancement)で検知するもの
  const ADV = {
    place_block: 'minecraft:placed_block', kill_mob: 'minecraft:player_killed_entity',
    attack_mob: 'minecraft:player_hurt_entity', hit_player: 'minecraft:player_hurt_entity', take_damage: 'minecraft:entity_hurt_player',
    damage_type: 'minecraft:entity_hurt_player', pick_up_item: 'minecraft:inventory_changed',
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
  const DAMAGE_TAGS = { fall: 'minecraft:is_fall', fire: 'minecraft:is_fire', explosion: 'minecraft:is_explosion', drowning: 'minecraft:is_drowning',
    projectile: 'minecraft:is_projectile', lightning: 'minecraft:is_lightning', freezing: 'minecraft:is_freezing' };
  const MOVE_KINDS = ['walk', 'sprint', 'swim', 'aviate', 'crouch', 'climb', 'boat', 'horse', 'fall'];

  // 追加条件(すべて満たしたときだけ発動)
  const CONDITIONS = {
    sneaking:   { label: 'スニーク中', fields: [] },
    sprinting:  { label: '走っている', fields: [] },
    swimming:   { label: '泳いでいる', fields: [] },
    on_fire:    { label: '燃えている', fields: [] },
    gliding:    { label: 'エリトラで飛んでいる', fields: [] },
    in_air:     { label: '空中にいる', fields: [] },
    in_water:   { label: '水の中', fields: [] },
    night:      { label: '夜', fields: [] },
    day:        { label: '昼', fields: [] },
    raining:    { label: '雨が降っている', fields: [] },
    dimension:  { label: 'ディメンション', fields: [{ key: 'dim', label: '場所', type: 'select', options: ['overworld|地上', 'the_nether|ネザー', 'the_end|エンド'], def: 'the_nether' }] },
    health_below: { label: '体力が少ない', fields: [{ key: 'hp', label: '体力(2=ハート1個)以下', type: 'number', def: 10 }] },
    y_below:    { label: 'Y座標が低い(地下)', fields: [{ key: 'y', label: 'Y座標がこれ以下', type: 'number', def: 0 }] },
    y_above:    { label: 'Y座標が高い(高所)', fields: [{ key: 'y', label: 'Y座標がこれ以上', type: 'number', def: 120 }] },
    holding:    { label: 'アイテムを持っている', fields: [{ key: 'item', label: 'アイテムID', type: 'text', def: 'diamond_sword' }] },
    standing_on: { label: '特定のブロックの上にいる', fields: [{ key: 'block', label: 'ブロックID', type: 'text', def: 'gold_block' }] },
  };

  const SLOTS = ['head|頭', 'chest|胸', 'legs|脚', 'feet|足', 'mainhand|右手', 'offhand|左手'];
  const ATTRS = ['max_health|最大体力(20が普通)', 'attack_damage|攻撃力(1が素手)', 'movement_speed|移動速度(0.1が普通)', 'jump_strength|ジャンプ力(0.42が普通)',
    'gravity|重力(0.08が普通)', 'scale|大きさ(1が普通)', 'block_interaction_range|ブロックに届く距離(4.5が普通)', 'entity_interaction_range|攻撃が届く距離(3が普通)',
    'step_height|段差を登る高さ(0.6が普通)', 'safe_fall_distance|落下ダメージなしの高さ(3が普通)'];
  const ATTR_DEFAULTS = { max_health: 20, attack_damage: 1, movement_speed: 0.1, jump_strength: 0.42, gravity: 0.08, scale: 1,
    block_interaction_range: 4.5, entity_interaction_range: 3, step_height: 0.6, safe_fall_distance: 3 };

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
    reset_attr:  { label: '能力値をすべて元に戻す(速度・ジャンプ・大きさ・重力など)', fields: [] },
    clear_effects: { label: '効果をすべて消す', fields: [] },
    set_attribute: { label: '能力値を変える', fields: [
      { key: 'attr', label: '能力', type: 'select', options: ATTRS, def: 'max_health' },
      { key: 'value', label: '値', type: 'number', def: 40 }] },
    size:        { label: '体の大きさを変える', fields: [{ key: 'scale', label: '大きさ(1=普通、3=巨大、0.3=ミニ)', type: 'number', def: 3 }] },
    grow:        { label: '発動するたびに少しずつ大きく/小さくなる', fields: [
      { key: 'dir', label: '向き', type: 'select', options: ['up|大きく', 'down|小さく'], def: 'up' },
      { key: 'step', label: '1回で変わる量(%)', type: 'number', def: 10 },
      { key: 'max', label: '上限の倍率(大きく)', type: 'number', def: 8 }] },
    gravity:     { label: '重力を変える', fields: [{ key: 'kind', label: '重力', type: 'select', options: ['moon|月面(ふわふわ)', 'heavy|重い', 'normal|普通に戻す'], def: 'moon' }] },
    spawn_mob:   { label: 'モブが出る', fields: [
      { key: 'mob', label: 'モブID', type: 'text', def: 'zombie' },
      { key: 'count', label: '数', type: 'number', def: 1 } ] },
    spawn_custom: { label: '名前付き・巨大モブが出る', fields: [
      { key: 'mob', label: 'モブID', type: 'text', def: 'zombie' },
      { key: 'name', label: '名前(空欄=なし)', type: 'text', def: 'ボス' },
      { key: 'size', label: '大きさ(1=普通)', type: 'number', def: 3 },
      { key: 'count', label: '数', type: 'number', def: 1 } ] },
    pet:         { label: 'なつくペットが出る', fields: [{ key: 'mob', label: '種類', type: 'select', options: ['wolf|オオカミ', 'cat|ネコ', 'parrot|オウム'], def: 'wolf' }] },
    instant_creeper: { label: 'クリーパーが突然爆発', fields: [] },
    rain:        { label: '上から降ってくる(TNT・モブ・アイテム)', fields: [
      { key: 'kind', label: '降るもの', type: 'select', options: ['tnt|TNT', 'mob|モブ', 'item|ランダムなアイテム'], def: 'tnt' },
      { key: 'mob', label: 'モブID(モブのとき)', type: 'text', def: 'chicken' },
      { key: 'count', label: '数', type: 'number', def: 8 },
      { key: 'height', label: '高さ', type: 'number', def: 15 }] },
    front_spawn: { label: '前方に出す(TNTなど)', fields: [
      { key: 'entity', label: 'エンティティID', type: 'text', def: 'tnt' },
      { key: 'distance', label: '距離(ブロック)', type: 'number', def: 5 }] },
    lightning:   { label: '雷が落ちる', fields: [] },
    damage:      { label: 'ダメージを受ける', fields: [{ key: 'amount', label: 'ダメージ量(2=ハート1個)', type: 'number', def: 4 }] },
    launch:      { label: '空高く打ち上げられる', fields: [] },
    random_teleport: { label: 'ランダムにテレポート', fields: [{ key: 'range', label: '範囲(ブロック)', type: 'number', def: 20 }] },
    tp_to_player: { label: '他のプレイヤーの所にテレポート', fields: [] },
    gather_all:  { label: '全員を自分の場所に集める', fields: [], noTarget: true },
    set_spawn:   { label: 'リスポーン地点を設定', fields: [] },
    setblock_below: { label: '足元をブロックに変える', fields: [{ key: 'block', label: 'ブロックID', type: 'text', def: 'gold_block' }] },
    floor_vanish: { label: '足元の床が消える(落とし穴)', fields: [
      { key: 'radius', label: '半径', type: 'number', def: 1 }, { key: 'depth', label: '深さ(1〜10)', type: 'number', def: 3 }] },
    random_items: { label: '持ち物がランダムなアイテムに変わる', fields: [
      { key: 'scope', label: '範囲', type: 'select', options: ['hand|手に持っているもの', 'hotbar|ホットバー全部', 'all|持ち物ぜんぶ'], def: 'hand' },
      { key: 'items', label: 'アイテム一覧(1行に「ID 重み」・空欄=何でも)', type: 'textarea', def: '' },
      { key: 'count', label: '個数', type: 'number', def: 1 }] },
    time:        { label: '時間を変える', fields: [{ key: 'to', label: '時間', type: 'select', options: ['day|朝', 'noon|正午', 'night|夜', 'midnight|真夜中'], def: 'day' }], noTarget: true },
    weather:     { label: '天気を変える', fields: [{ key: 'to', label: '天気', type: 'select', options: ['clear|晴れ', 'rain|雨', 'thunder|雷雨'], def: 'rain' }], noTarget: true },
    tick_freeze: { label: '時間停止(世界が止まる。※実験的)', fields: [{ key: 'seconds', label: '秒数', type: 'number', def: 5 }], noTarget: true },
    tick_rate:   { label: 'ゲーム速度を変える(※実験的)', fields: [
      { key: 'kind', label: '速度', type: 'select', options: ['slow|スローモーション', 'fast|倍速'], def: 'slow' },
      { key: 'seconds', label: '秒数', type: 'number', def: 10 }], noTarget: true },
    message:     { label: 'メッセージを表示', fields: [{ key: 'text', label: '文章', type: 'text', def: 'やったね!' }] },
    title:       { label: '画面の真ん中に大きく表示', fields: [{ key: 'text', label: '文章', type: 'text', def: 'すごい!' }] },
    actionbar:   { label: '画面の下に短く表示', fields: [{ key: 'text', label: '文章', type: 'text', def: 'やったね!' }] },
    broadcast:   { label: '全員にメッセージ', fields: [{ key: 'text', label: '文章', type: 'text', def: 'すごいことが起きた!' }], noTarget: true },
    sound:       { label: '音を鳴らす', fields: [{ key: 'sound', label: '音ID', type: 'text', def: 'entity.player.levelup' }] },
    particle:    { label: 'パーティクルを出す', fields: [{ key: 'particle', label: 'パーティクルID', type: 'text', def: 'heart' }] },
    give_xp:     { label: '経験値をもらう', fields: [{ key: 'amount', label: '量', type: 'number', def: 10 }] },
    give_level:  { label: 'レベルが上がる', fields: [{ key: 'amount', label: 'レベル数', type: 'number', def: 1 }] },
    heal:        { label: '体力が回復', fields: [] },
    feed:        { label: '満腹になる', fields: [] },
    fire_here:   { label: '足元が燃える', fields: [] },
    water:       { label: '足元に水が湧く', fields: [] },
    lava:        { label: '足元に溶岩が湧く', fields: [] },
    setblock_here: { label: 'その場にブロックが出る', fields: [{ key: 'block', label: 'ブロックID', type: 'text', def: 'cobweb' }] },
    floor_fill:  { label: '足元一帯をブロックに変える', fields: [
      { key: 'block', label: 'ブロックID', type: 'text', def: 'gold_block' }, { key: 'radius', label: '半径(1〜8)', type: 'number', def: 2 }] },
    gamemode:    { label: 'ゲームモードを変える', fields: [{ key: 'mode', label: 'モード', type: 'select', options: ['survival|サバイバル', 'adventure|アドベンチャー', 'creative|クリエイティブ', 'spectator|スペクテイター'], def: 'creative' }] },
    equip:       { label: '装備・アイテムをつける', fields: [
      { key: 'slot', label: '場所', type: 'select', options: SLOTS, def: 'head' },
      { key: 'item', label: 'アイテムID', type: 'text', def: 'diamond_helmet' }] },
    tp_up:       { label: '真上にテレポート', fields: [{ key: 'height', label: '高さ(ブロック)', type: 'number', def: 20 }] },
    dash:        { label: '前にダッシュ(瞬間移動)', fields: [{ key: 'distance', label: '距離(ブロック)', type: 'number', def: 8 }] },
    kill_self:   { label: '即死する', fields: [] },
  };
  const NO_TARGET = new Set(Object.keys(EFFECTS).filter(k => EFFECTS[k].noTarget));

  // 「何でも」用: ランダムに出るアイテムの候補(全アイテムではなく、入手できる主なもの)
  const ANY_ITEMS = ('acacia_log acacia_planks acacia_sapling amethyst_shard andesite anvil apple arrow baked_potato bamboo barrel beacon beef beetroot beetroot_seeds beetroot_soup bell birch_log birch_planks birch_sapling blast_furnace blaze_powder blaze_rod blue_ice bone bone_meal book bookshelf bow bread brewing_stand brick bricks brown_mushroom brush bucket cactus cake campfire carrot carrot_on_a_stick cartography_table cauldron chain chainmail_boots chainmail_chestplate chainmail_helmet chainmail_leggings charcoal chest chest_minecart chicken clay clay_ball clock coal coal_block coal_ore coarse_dirt cobbled_deepslate cobblestone cobblestone_slab cobblestone_stairs cobweb cod compass composter cooked_beef cooked_chicken cooked_cod cooked_mutton cooked_porkchop cooked_rabbit cooked_salmon cookie copper_block copper_ingot copper_ore crafting_table crossbow crying_obsidian dandelion dark_oak_log dark_oak_planks dark_oak_sapling daylight_detector deepslate diamond diamond_axe diamond_block diamond_boots diamond_chestplate diamond_helmet diamond_hoe diamond_horse_armor diamond_leggings diamond_ore diamond_pickaxe diamond_shovel diamond_sword diorite dirt dispenser dragon_breath dried_kelp dropper egg elytra emerald emerald_block emerald_ore enchanted_book enchanted_golden_apple enchanting_table end_crystal end_rod end_stone ender_chest ender_eye ender_pearl experience_bottle feather fern firework_rocket firework_star fishing_rod fletching_table flint flint_and_steel flower_pot furnace furnace_minecart ghast_tear glass glass_bottle glistering_melon_slice glow_berries glow_ink_sac glowstone gold_block gold_ingot gold_nugget gold_ore golden_apple golden_axe golden_boots golden_carrot golden_chestplate golden_helmet golden_hoe golden_horse_armor golden_leggings golden_pickaxe golden_shovel golden_sword granite grass_block gravel grindstone gunpowder hay_block heart_of_the_sea honey_block honey_bottle hopper hopper_minecart ice ink_sac iron_axe iron_bars iron_block iron_boots iron_chestplate iron_helmet iron_hoe iron_horse_armor iron_ingot iron_leggings iron_nugget iron_ore iron_pickaxe iron_shovel iron_sword item_frame jukebox jungle_log jungle_planks jungle_sapling kelp ladder lantern lapis_block lapis_lazuli lapis_ore lava_bucket lead leather leather_boots leather_chestplate leather_helmet leather_horse_armor leather_leggings lectern lever lily_pad lodestone loom mace magma_cream map melon melon_seeds melon_slice milk_bucket minecart mushroom_stew music_disc_13 music_disc_cat mutton mycelium name_tag nautilus_shell nether_brick nether_star nether_wart netherite_axe netherite_block netherite_boots netherite_chestplate netherite_helmet netherite_hoe netherite_ingot netherite_leggings netherite_pickaxe netherite_shovel netherite_sword netherrack note_block oak_boat oak_button oak_door oak_fence oak_log oak_planks oak_pressure_plate oak_sapling oak_sign oak_slab oak_stairs observer obsidian packed_ice painting paper phantom_membrane piston podzol poisonous_potato poppy porkchop potato powered_rail prismarine_crystals prismarine_shard pumpkin pumpkin_pie pumpkin_seeds quartz quartz_block rabbit rabbit_foot rabbit_stew rail raw_copper raw_gold raw_iron red_mushroom red_sand red_sandstone redstone redstone_block redstone_lamp redstone_ore redstone_torch respawn_anchor rotten_flesh saddle salmon sand sandstone scaffolding shears shield shulker_shell slime_ball slime_block smithing_table smoker snow_block soul_campfire soul_lantern soul_sand spectral_arrow spider_eye sponge spruce_log spruce_planks spruce_sapling spyglass stick sticky_piston stone stone_axe stone_bricks stone_button stone_hoe stone_pickaxe stone_pressure_plate stone_shovel stone_slab stone_stairs stone_sword stonecutter string sugar sugar_cane suspicious_stew sweet_berries target terracotta tnt torch totem_of_undying trident tripwire_hook turtle_helmet vine water_bucket wheat wheat_seeds white_bed white_wool wind_charge wooden_axe wooden_hoe wooden_pickaxe wooden_shovel wooden_sword writable_book').split(' ').map(s => 'minecraft:' + s);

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
  const fnum = (v, min, max, def) => { v = Number(v); if (!Number.isFinite(v)) v = def; return +Math.min(max, Math.max(min, v)).toFixed(4); };
  const pick = (v, options, def) => options.includes(v) ? v : def;
  const json = (o) => JSON.stringify(o, null, 2);
  const optVals = (f) => f.options.map(o => o.split('|')[0]);
  const text1 = (s) => String(s || '').replace(/[\r\n]+/g, ' ');
  const safeName = (s) => text1(s).replace(/["'\\{}\[\]]/g, '').slice(0, 40);
  const dict = () => { try { return typeof module !== 'undefined' ? require('./dictionary.js') : root.DPDict; } catch (e) { return null; } };

  // ルール・効果の足りない設定を既定値で埋める
  function normalizeRule(r) {
    const defs = (d) => Object.fromEntries(d.fields.map(f => [f.key, f.def]));
    return {
      mode: r.mode === 'one' ? 'one' : 'all', every: r.every || 1, cooldown: r.cooldown || 0, counter: r.counter || '',
      conditions: (r.conditions || []).map(c => ({ type: c.type, params: { ...defs(CONDITIONS[c.type]), ...(c.params || {}) } })),
      triggers: (r.triggers || []).map(t => ({ type: t.type, params: { ...defs(TRIGGERS[t.type]), ...(t.params || {}) } })),
      effects: (r.effects || []).map(e => ({ type: e.type, chance: e.chance || 100, target: e.target || 'self', params: { ...defs(EFFECTS[e.type]), ...(e.params || {}) } })),
    };
  }

  // 重みつきアイテム一覧(空欄 = 何でも)
  function parseItems(text, count) {
    const c = num(count, 1, 64, 1);
    const entries = String(text || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => {
      const [id, w] = s.split(/\s+/);
      return { type: 'minecraft:item', name: rid(id, 'アイテムID'), weight: num(w, 1, 10000, 1), functions: [{ function: 'minecraft:set_count', count: c }] };
    });
    if (!entries.length) ANY_ITEMS.forEach(name => entries.push({ type: 'minecraft:item', name, weight: 1, functions: [{ function: 'minecraft:set_count', count: c }] }));
    return entries;
  }
  const lootJson = (entries, type) => json(Object.assign(type ? { type } : {}, { pools: [{ rolls: 1, entries }] }));

  // シード付き乱数(固定ランダム用)
  function seeded(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0);
  }

  function generate(cfg) {
    const ns = String(cfg.id || '').trim();
    if (!/^[a-z0-9_]+$/.test(ns)) throw new Error('パックIDは英小文字・数字・_ のみです');
    const files = {};
    const load = [], tick = [], stackReset = [];
    const chances = new Set();
    const mineMap = {}; const anyMine = []; const levelRules = [];
    let needHp = false, sidebarDone = false, needTmp = false, needUnfreeze = false, needRate = false;
    const rulePath = (i) => `${ns}:rule_${i}`;
    const objAdd = (obj, crit, display) => load.push(`scoreboard objectives add ${obj} ${crit}${display ? ' ' + JSON.stringify({ text: display }) : ''}`);

    files['pack.mcmeta'] = json({ pack: {
      description: cfg.description || cfg.name || ns,
      min_format: num(cfg.packFormat, 1, 9999, DEFAULT_PACK_FORMAT),
      max_format: num(cfg.packFormat, 1, 9999, DEFAULT_PACK_FORMAT) } });

    // 述語(predicate)ファイル
    const PRED = {
      sneak: { condition: 'minecraft:entity_properties', entity: 'this', predicate: { flags: { is_sneaking: true } } },
      sprint: { condition: 'minecraft:entity_properties', entity: 'this', predicate: { flags: { is_sprinting: true } } },
      swim: { condition: 'minecraft:entity_properties', entity: 'this', predicate: { flags: { is_swimming: true } } },
      fire: { condition: 'minecraft:entity_properties', entity: 'this', predicate: { flags: { is_on_fire: true } } },
      glide: { condition: 'minecraft:entity_properties', entity: 'this', predicate: { flags: { is_fall_flying: true } } },
      ground: { condition: 'minecraft:entity_properties', entity: 'this', predicate: { flags: { is_on_ground: true } } },
      night: { condition: 'minecraft:time_check', value: { min: 13000, max: 23000 }, period: 24000 },
      day: { condition: 'minecraft:time_check', value: { min: 0, max: 12999 }, period: 24000 },
      rain: { condition: 'minecraft:weather_check', raining: true },
    };
    const pf = (key) => { files[`data/${ns}/predicate/p_${key}.json`] = json(PRED[key]); return `${ns}:p_${key}`; };
    const pfy = (kind, y) => {
      const name = `y_${kind}_${String(y).replace('-', 'm')}`;
      files[`data/${ns}/predicate/${name}.json`] = json({ condition: 'minecraft:entity_properties', entity: 'this',
        predicate: { location: { position: { y: kind === 'below' ? { max: y } : { min: y } } } } });
      return `${ns}:${name}`;
    };

    // ---- 追加条件 → execute の if/unless ----
    const condStr = (c) => {
      const p = c.params || {};
      switch (c.type) {
        case 'sneaking': return `if predicate ${pf('sneak')}`;
        case 'sprinting': return `if predicate ${pf('sprint')}`;
        case 'swimming': return `if predicate ${pf('swim')}`;
        case 'on_fire': return `if predicate ${pf('fire')}`;
        case 'gliding': return `if predicate ${pf('glide')}`;
        case 'in_air': return `unless predicate ${pf('ground')}`;
        case 'in_water': return 'if block ~ ~ ~ minecraft:water';
        case 'night': return `if predicate ${pf('night')}`;
        case 'day': return `if predicate ${pf('day')}`;
        case 'raining': return `if predicate ${pf('rain')}`;
        case 'dimension': return `if dimension minecraft:${pick(p.dim, ['overworld', 'the_nether', 'the_end'], 'the_nether')}`;
        case 'health_below': needHp = true; return `if score @s ${ns}_hp matches ..${num(p.hp, 1, 40, 10)}`;
        case 'y_below': return `if predicate ${pfy('below', num(p.y, -64, 320, 0))}`;
        case 'y_above': return `if predicate ${pfy('above', num(p.y, -64, 320, 120))}`;
        case 'holding': return `if items entity @s weapon.mainhand ${rid(p.item, 'アイテムID')}`;
        case 'standing_on': return `if block ~ ~-1 ~ ${rid(p.block, 'ブロックID')}`;
        default: throw new Error(`未知の条件: ${c.type}`);
      }
    };

    // 効果1つ → コマンドの配列(@s と ~ を基準に書く)
    function buildEffect(e, i, k) {
      const p = e.params || {};
      const lootFile = (items, count) => { files[`data/${ns}/loot_table/r${i}_e${k}.json`] = lootJson(parseItems(items, count)); return `${ns}:r${i}_e${k}`; };
      switch (e.type) {
        case 'drop_random_item': return [`loot spawn ~ ~ ~ loot ${lootFile(p.items, p.count)}`];
        case 'give_item': return [`give @s ${rid(p.item, 'アイテムID')} ${num(p.count, 1, 6400, 1)}`];
        case 'explosion': return ['summon minecraft:tnt ~ ~ ~ {fuse:0}'];
        case 'potion': {
          const eff = rid(p.effect, '効果ID'), secs = num(p.seconds, 1, 100000, 10);
          if (p.stack === true || p.stack === 'true') {
            const obj = `${ns}_s${i}_${k}`; objAdd(obj, 'dummy'); stackReset.push({ obj, val: 0 }); needTmp = true;
            files[`data/${ns}/function/r${i}_e${k}_apply.mcfunction`] = `$effect give @s ${eff} ${secs} $(lvl) true\n`;
            files[`data/${ns}/function/r${i}_e${k}_stack.mcfunction`] =
              `scoreboard players add @s ${obj} 0\n` +
              `execute store result storage ${ns}:tmp lvl int 1 run scoreboard players get @s ${obj}\n` +
              `function ${ns}:r${i}_e${k}_apply with storage ${ns}:tmp\n` +
              `scoreboard players add @s ${obj} 1\n` +
              `execute if score @s ${obj} matches 256.. run scoreboard players set @s ${obj} 255\n`;
            return [`function ${ns}:r${i}_e${k}_stack`];
          }
          return [`effect give @s ${eff} ${secs} ${num(p.level, 0, 255, 0)}`]; }
        case 'speed2x': return [`attribute @s minecraft:movement_speed modifier remove ${ns}:speed2x`,
          `attribute @s minecraft:movement_speed modifier add ${ns}:speed2x 1 add_multiplied_base`];
        case 'jump2x': return [`attribute @s minecraft:jump_strength modifier remove ${ns}:jump2x`,
          `attribute @s minecraft:jump_strength modifier add ${ns}:jump2x 0.414 add_multiplied_base`];
        case 'reset_attr': return [`attribute @s minecraft:movement_speed modifier remove ${ns}:speed2x`,
          `attribute @s minecraft:jump_strength modifier remove ${ns}:jump2x`,
          ...Object.entries(ATTR_DEFAULTS).map(([a, v]) => `attribute @s minecraft:${a} base set ${v}`)];
        case 'clear_effects': return ['effect clear @s'];
        case 'set_attribute': { const a = pick(p.attr, optVals(EFFECTS.set_attribute.fields[0]), 'max_health');
          return [`attribute @s minecraft:${a} base set ${fnum(p.value, -1000, 1000, ATTR_DEFAULTS[a])}`]; }
        case 'size': return [`attribute @s minecraft:scale base set ${fnum(p.scale, 0.0625, 16, 3)}`];
        case 'grow': {
          const obj = `${ns}_g${i}_${k}`; objAdd(obj, 'dummy'); stackReset.push({ obj, val: 100 }); needTmp = true;
          const step = num(p.step, 1, 500, 10) * (p.dir === 'down' ? -1 : 1), max = num(p.max, 2, 16, 8) * 100;
          files[`data/${ns}/function/r${i}_e${k}_apply.mcfunction`] = '$attribute @s minecraft:scale base set $(v)\n';
          files[`data/${ns}/function/r${i}_e${k}_grow.mcfunction`] =
            `execute unless score @s ${obj} matches 1.. run scoreboard players set @s ${obj} 100\n` +
            `scoreboard players add @s ${obj} ${step}\n` +
            `execute if score @s ${obj} matches ${max + 1}.. run scoreboard players set @s ${obj} ${max}\n` +
            `execute if score @s ${obj} matches ..9 run scoreboard players set @s ${obj} 10\n` +
            `execute store result storage ${ns}:tmp v double 0.01 run scoreboard players get @s ${obj}\n` +
            `function ${ns}:r${i}_e${k}_apply with storage ${ns}:tmp\n`;
          return [`function ${ns}:r${i}_e${k}_grow`]; }
        case 'gravity': { const kd = pick(p.kind, ['moon', 'heavy', 'normal'], 'moon');
          const [g, f] = { moon: [0.02, 100], heavy: [0.24, 3], normal: [0.08, 3] }[kd];
          return [`attribute @s minecraft:gravity base set ${g}`, `attribute @s minecraft:safe_fall_distance base set ${f}`]; }
        case 'spawn_mob': { const mob = rid(p.mob, 'モブID'); const n = num(p.count, 1, 20, 1);
          return Array.from({ length: n }, () => `summon ${mob} ~ ~ ~`); }
        case 'spawn_custom': {
          const mob = rid(p.mob, 'モブID'), n = num(p.count, 1, 20, 1), size = fnum(p.size, 0.0625, 16, 1), name = safeName(p.name);
          const nbt = [];
          if (name) nbt.push(`CustomName:{text:"${name}"}`, 'CustomNameVisible:1b');
          if (/slime$|magma_cube$/.test(mob)) nbt.push(`Size:${num(size, 1, 20, 1)}`);
          else if (size !== 1) nbt.push(`attributes:[{id:"minecraft:scale",base:${size}d}]`);
          return Array.from({ length: n }, () => `summon ${mob} ~ ~ ~${nbt.length ? ' {' + nbt.join(',') + '}' : ''}`); }
        case 'pet': { const mob = pick(p.mob, ['wolf', 'cat', 'parrot'], 'wolf'); const tag = `${ns}_new`;
          return [`summon minecraft:${mob} ~ ~ ~ {Tags:["${tag}"]}`, `data modify entity @e[tag=${tag},limit=1] Owner set from entity @s UUID`, `tag @e[tag=${tag}] remove ${tag}`]; }
        case 'instant_creeper': return ['summon minecraft:creeper ~ ~ ~ {Fuse:0s,ignited:1b}'];
        case 'rain': {
          const kd = pick(p.kind, ['tnt', 'mob', 'item'], 'tnt'), n = num(p.count, 1, 40, 8), h = num(p.height, 3, 100, 15);
          const mob = kd === 'mob' ? rid(p.mob, 'モブID') : '';
          const table = kd === 'item' ? lootFile('', 1) : '';
          return Array.from({ length: n }, (_, q) => {
            const r = 1.6 * Math.sqrt(q + 1), a = q * 2.4, dx = Math.round(r * Math.cos(a)), dz = Math.round(r * Math.sin(a));
            const pos = `~${dx} ~${h} ~${dz}`;
            return kd === 'tnt' ? `summon minecraft:tnt ${pos} {fuse:70}` : kd === 'mob' ? `summon ${mob} ${pos}` : `loot spawn ${pos} loot ${table}`;
          }); }
        case 'front_spawn': { const en = rid(p.entity, 'エンティティID');
          return [`execute positioned ^ ^ ^${num(p.distance, 1, 60, 5)} run summon ${en} ~ ~ ~${/tnt$/.test(en) ? ' {fuse:40}' : ''}`]; }
        case 'lightning': return ['summon minecraft:lightning_bolt ~ ~ ~'];
        case 'damage': return [`damage @s ${num(p.amount, 1, 1000, 4)} minecraft:magic`];
        case 'launch': return ['effect give @s minecraft:levitation 2 20 true'];
        case 'random_teleport': return [`spreadplayers ~ ~ 0 ${num(p.range, 1, 1000, 20)} false @s`];
        case 'tp_to_player': return ['tp @s @a[distance=0.001..,sort=random,limit=1]'];
        case 'gather_all': return ['tp @a @s'];
        case 'set_spawn': return ['spawnpoint @s ~ ~ ~'];
        case 'setblock_below': return [`setblock ~ ~-1 ~ ${rid(p.block, 'ブロックID')}`];
        case 'floor_vanish': return [`fill ~-${num(p.radius, 0, 6, 1)} ~-${num(p.depth, 1, 10, 3)} ~-${num(p.radius, 0, 6, 1)} ~${num(p.radius, 0, 6, 1)} ~-1 ~${num(p.radius, 0, 6, 1)} minecraft:air`];
        case 'random_items': {
          const table = lootFile(p.items, p.count); const sc = pick(p.scope, ['hand', 'hotbar', 'all'], 'hand');
          const slots = sc === 'hand' ? ['weapon.mainhand'] : [...Array.from({ length: 9 }, (_, q) => `hotbar.${q}`),
            ...(sc === 'all' ? Array.from({ length: 27 }, (_, q) => `container.${q}`) : [])];
          return slots.map(s => `loot replace entity @s ${s} loot ${table}`); }
        case 'time': return [`time set ${pick(p.to, ['day', 'noon', 'night', 'midnight'], 'day')}`];
        case 'weather': return [`weather ${pick(p.to, ['clear', 'rain', 'thunder'], 'rain')}`];
        case 'tick_freeze': needUnfreeze = true;
          return ['tick freeze', `schedule function ${ns}:unfreeze ${num(p.seconds, 1, 600, 5) * 20}t replace`];
        case 'tick_rate': { needRate = true; const sl = p.kind !== 'fast'; const rate = sl ? 10 : 40;
          return [`tick rate ${rate}`, `schedule function ${ns}:reset_rate ${num(p.seconds, 1, 600, 10) * rate}t replace`]; }
        case 'message': return [`tellraw @s ${JSON.stringify({ text: text1(p.text) })}`];
        case 'title': return [`title @s title ${JSON.stringify({ text: text1(p.text) })}`];
        case 'actionbar': return [`title @s actionbar ${JSON.stringify({ text: text1(p.text) })}`];
        case 'broadcast': return [`tellraw @a ${JSON.stringify({ text: text1(p.text) })}`];
        case 'sound': return [`playsound ${rid(p.sound, '音ID')} master @s ~ ~ ~ 1 1`];
        case 'particle': return [`particle ${rid(p.particle, 'パーティクルID')} ~ ~1 ~ 0.5 0.5 0.5 0 20`];
        case 'give_xp': return [`xp add @s ${num(p.amount, 1, 100000, 10)} points`];
        case 'give_level': return [`xp add @s ${num(p.amount, 1, 1000, 1)} levels`];
        case 'heal': return ['effect give @s minecraft:instant_health 1 4'];
        case 'feed': return ['effect give @s minecraft:saturation 1 10'];
        case 'fire_here': return ['setblock ~ ~ ~ minecraft:fire'];
        case 'water': return ['setblock ~ ~ ~ minecraft:water'];
        case 'lava': return ['setblock ~ ~ ~ minecraft:lava'];
        case 'setblock_here': return [`setblock ~ ~ ~ ${rid(p.block, 'ブロックID')}`];
        case 'floor_fill': { const r = num(p.radius, 1, 8, 2); return [`fill ~-${r} ~-1 ~-${r} ~${r} ~-1 ~${r} ${rid(p.block, 'ブロックID')}`]; }
        case 'gamemode': return [`gamemode ${pick(p.mode, ['survival', 'adventure', 'creative', 'spectator'], 'creative')} @s`];
        case 'equip': { const slot = pick(p.slot, ['head', 'chest', 'legs', 'feet', 'mainhand', 'offhand'], 'head');
          const sl = { head: 'armor.head', chest: 'armor.chest', legs: 'armor.legs', feet: 'armor.feet', mainhand: 'weapon.mainhand', offhand: 'weapon.offhand' }[slot];
          return [`item replace entity @s ${sl} with ${rid(p.item, 'アイテムID')}`]; }
        case 'tp_up': return [`tp @s ~ ~${num(p.height, 1, 300, 20)} ~`];
        case 'dash': return [`tp @s ^ ^ ^${num(p.distance, 1, 100, 8)}`];
        case 'kill_self': return ['kill @s'];
        default: throw new Error(`未知の効果: ${e.type}`);
      }
    }

    const MOBSEL = 'type=!player,type=!item,type=!experience_orb,type=!marker,type=!area_effect_cloud,type=!armor_stand,type=!item_display,type=!block_display,type=!text_display,type=!interaction';
    const wrapTarget = (t, c) => ({ self: c,
      all: `execute as @a at @s run ${c}`,
      near: `execute as @a[distance=0.001..50,sort=nearest,limit=1] at @s run ${c}`,
      random: `execute as @a[sort=random,limit=1] at @s run ${c}`,
      mobs: `execute as @e[${MOBSEL},distance=..12] at @s run ${c}` }[t]);

    (cfg.rules || []).forEach((rule0, ri) => {
      const i = ri + 1; const rule = normalizeRule(rule0);
      if (!rule.triggers.length) throw new Error(`ルール${i}: トリガーを1つ以上選んでください`);
      if (!rule.effects.length) throw new Error(`ルール${i}: 効果を1つ以上選んでください`);

      // 効果 → コマンド(対象・確率つき)
      const effLines = rule.effects.map((e, ei) => {
        const k = ei + 1; let cmds = buildEffect(e, i, k);
        const target = NO_TARGET.has(e.type) ? 'self' : pick(e.target, Object.keys(TARGETS), 'self');
        if (target !== 'self' && cmds.length > 1) {
          files[`data/${ns}/function/r${i}_e${k}_do.mcfunction`] = cmds.join('\n') + '\n';
          cmds = [`function ${ns}:r${i}_e${k}_do`];
        }
        cmds = cmds.map(c => wrapTarget(target, c));
        const ch = num(e.chance, 1, 100, 100);
        if (ch < 100) { chances.add(ch); cmds = cmds.map(c => `execute if predicate ${ns}:chance_${ch} run ${c}`); }
        return cmds;
      });

      // 入口: 条件 → 回数 → クールダウン → 本体
      const every = num(rule.every, 1, 100000, 1), cdSec = num(rule.cooldown, 0, 3600, 0);
      const gates = rule.conditions.map(condStr);
      if (cdSec > 0) { objAdd(`${ns}_cd${i}`, 'dummy'); gates.push(`unless score @s ${ns}_cd${i} matches 1..`); tick.push(`scoreboard players remove @a[scores={${ns}_cd${i}=1..}] ${ns}_cd${i} 1`); }
      const next = every > 1 ? `${ns}:rule_${i}_n` : `${ns}:rule_${i}_go`;
      files[`data/${ns}/function/rule_${i}.mcfunction`] = (gates.length ? `execute ${gates.join(' ')} run ` : '') + `function ${next}\n`;
      if (every > 1) {
        objAdd(`${ns}_c${i}`, 'dummy');
        files[`data/${ns}/function/rule_${i}_n.mcfunction`] =
          `scoreboard players add @s ${ns}_c${i} 1\nexecute if score @s ${ns}_c${i} matches ${every}.. run function ${ns}:rule_${i}_go\n`;
      }
      const go = [];
      if (every > 1) go.push(`scoreboard players set @s ${ns}_c${i} 0`);
      if (cdSec > 0) go.push(`scoreboard players set @s ${ns}_cd${i} ${cdSec * 20}`);
      if (rule.counter) {
        objAdd(`${ns}_n${i}`, 'dummy', text1(rule.counter));
        if (!sidebarDone) { load.push(`scoreboard objectives setdisplay sidebar ${ns}_n${i}`); sidebarDone = true; }
        go.push(`scoreboard players add @s ${ns}_n${i} 1`);
      }
      if (rule.mode === 'one' && effLines.length > 1) {
        needTmp = true;
        effLines.forEach((lines, q) => { files[`data/${ns}/function/rule_${i}_p${q + 1}.mcfunction`] = lines.join('\n') + '\n'; });
        go.push(`execute store result score #r ${ns}_tmp run random value 1..${effLines.length}`);
        effLines.forEach((_, q) => go.push(`execute if score #r ${ns}_tmp matches ${q + 1} run function ${ns}:rule_${i}_p${q + 1}`));
      } else effLines.forEach(l => go.push(...l));
      files[`data/${ns}/function/rule_${i}_go.mcfunction`] = go.join('\n') + '\n';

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
        // 状態の「変わった瞬間」だけ発動する(tagで管理)
        const state = (conds) => conds.forEach((cond, q) => {
          const tag = `${ns}_s${i}_${j}_${q}`;
          files[`data/${ns}/function/st_${i}_${j}_${q}.mcfunction`] = `tag @s add ${tag}\nfunction ${rulePath(i)}\n`;
          tick.push(`execute as @a[tag=!${tag}] at @s ${cond} run function ${ns}:st_${i}_${j}_${q}`);
          tick.push(`execute as @a[tag=${tag}] at @s ${cond.replace(/^if /, 'unless ')} run tag @s remove ${tag}`);
        });
        const T = t.type;
        if (T === 'block_break') {
          const blocks = String(p.blocks || '').split(',').map(s => s.trim()).filter(Boolean);
          if (!blocks.length) anyMine.push(i);
          else blocks.forEach(b => { const id = rid(b, 'ブロックID'); (mineMap[id] = mineMap[id] || []).push(i); });
        } else if (STAT[T]) {
          const obj = `${ns}_r${i}t${j}`;
          objAdd(obj, STAT[T]);
          tick.push(`execute as @a[scores={${obj}=1..}] at @s run function ${rulePath(i)}`);
          tick.push(`scoreboard players set @a[scores={${obj}=1..}] ${obj} 0`);
        } else if (T === 'move') {
          const obj = `${ns}_r${i}t${j}`; const kd = pick(p.kind, MOVE_KINDS, 'walk');
          objAdd(obj, `minecraft.custom:minecraft.${kd}_one_cm`);
          tick.push(`execute as @a[scores={${obj}=${num(p.meters, 1, 100000, 10) * 100}..}] at @s run function ${rulePath(i)}`);
          tick.push(`scoreboard players set @a[scores={${obj}=${num(p.meters, 1, 100000, 10) * 100}..}] ${obj} 0`);
        } else if (T === 'timer') {
          const obj = `${ns}_t${i}_${j}`; objAdd(obj, 'dummy');
          files[`data/${ns}/function/timer_${i}_${j}.mcfunction`] = `scoreboard players set #t ${obj} 0\n` +
            (p.who === 'all' ? `execute as @a at @s run function ${rulePath(i)}\n` : `execute as @a[sort=random,limit=1] at @s run function ${rulePath(i)}\n`);
          tick.push(`scoreboard players add #t ${obj} 1`);
          tick.push(`execute if score #t ${obj} matches ${num(p.seconds, 1, 86400, 30) * 20}.. run function ${ns}:timer_${i}_${j}`);
        } else if (T === 'level_up') levelRules.push(i);
        else if (T === 'low_health') { needHp = true; state([`if score @s ${ns}_hp matches ..${num(p.hp, 1, 40, 6)}`]); }
        else if (T === 'stand_on') state(ids('block', 'ブロックID').map(id => `if block ~ ~-1 ~ ${id}`));
        else if (T === 'y_below') state([`if predicate ${pfy('below', num(p.y, -64, 320, 0))}`]);
        else if (T === 'y_above') state([`if predicate ${pfy('above', num(p.y, -64, 320, 120))}`]);
        else if (T === 'in_water') state(['if block ~ ~ ~ minecraft:water']);
        else if (T === 'sprint_start') state([`if predicate ${pf('sprint')}`]);
        else if (T === 'sneak_start') state([`if predicate ${pf('sneak')}`]);
        else if (T === 'on_fire') state([`if predicate ${pf('fire')}`]);
        else if (T === 'glide_start') state([`if predicate ${pf('glide')}`]);
        else if (T === 'night_start') state([`if predicate ${pf('night')}`]);
        else if (T === 'day_start') state([`if predicate ${pf('day')}`]);
        else if (T === 'place_block') {
          adv(ids('block', 'ブロックID').map(id => ({ location: [{ condition: 'minecraft:block_state_property', block: id }] })));
        } else if (['kill_mob', 'attack_mob', 'right_click_mob', 'summon_golem'].includes(T)) adv(mobConds());
        else if (T === 'hit_player') adv([{ entity: [{ condition: 'minecraft:entity_properties', entity: 'this', predicate: { type: 'minecraft:player' } }] }]);
        else if (T === 'damage_type') adv([{ damage: { type: { tags: [{ id: DAMAGE_TAGS[pick(p.kind, Object.keys(DAMAGE_TAGS), 'fall')], expected: true }] } } }]);
        else if (T === 'pick_up_item') adv(ids('item', 'アイテムID').map(id => ({ items: [{ items: id }] })));
        else if (T === 'eat_item') adv(ids('item', 'アイテムID').map(id => ({ item: { items: id } })));
        else if (ADV[T]) adv([]);
        else throw new Error(`未知のトリガー: ${T}`);
      });
    });

    // 「掘る」: ブロックごとに統計を1つだけ作り、聞き耳を立てているルールを呼ぶ
    const mineBlocks = anyMine.length ? [...new Set([...ANY_BLOCKS, ...Object.keys(mineMap)])] : Object.keys(mineMap);
    mineBlocks.forEach((b, bi) => {
      const obj = `${ns}_m${bi + 1}`;
      const listeners = [...new Set([...anyMine, ...(mineMap[b] || [])])];
      objAdd(obj, `minecraft.mined:${b.replace(':', '.')}`);
      listeners.forEach(i => tick.push(`execute as @a[scores={${obj}=1..}] at @s run function ${rulePath(i)}`));
      tick.push(`scoreboard players set @a[scores={${obj}=1..}] ${obj} 0`);
    });

    // レベルアップ
    if (levelRules.length) {
      objAdd(`${ns}_lv`, 'level'); objAdd(`${ns}_lvp`, 'dummy');
      levelRules.forEach(i => tick.push(`execute as @a if score @s ${ns}_lv > @s ${ns}_lvp at @s run function ${rulePath(i)}`));
      tick.push(`execute as @a run scoreboard players operation @s ${ns}_lvp = @s ${ns}_lv`);
    }
    if (needHp) objAdd(`${ns}_hp`, 'health');
    if (needTmp) objAdd(`${ns}_tmp`, 'dummy');
    if (needUnfreeze) files[`data/${ns}/function/unfreeze.mcfunction`] = 'tick unfreeze\n';
    if (needRate) files[`data/${ns}/function/reset_rate.mcfunction`] = 'tick rate 20\n';

    // 重ねがけ・成長は死んだらリセット
    if (stackReset.length) {
      objAdd(`${ns}_dead`, 'minecraft.custom:minecraft.deaths');
      stackReset.forEach(({ obj, val }) => tick.push(`execute as @a[scores={${ns}_dead=1..}] run scoreboard players set @s ${obj} ${val}`));
      tick.push(`execute as @a[scores={${ns}_dead=1..}] run attribute @s minecraft:scale base set 1`);
      tick.push(`scoreboard players set @a[scores={${ns}_dead=1..}] ${ns}_dead 0`);
    }

    chances.forEach(ch => {
      files[`data/${ns}/predicate/chance_${ch}.json`] = json({ condition: 'minecraft:random_chance', chance: ch / 100 });
    });

    // ---- ランダマイザー(ブロック・モブのドロップ差し替え) ----
    const rz = cfg.randomizer || {};
    const rzMode = (v) => pick(v, ['off', 'random', 'fixed'], 'off');
    const bm = rzMode(rz.blocks), mm = rzMode(rz.mobs);
    if (bm !== 'off' || mm !== 'off') {
      const D = dict(); const seed = String(rz.seed || 'seed');
      const entries = parseItems(rz.items, rz.count);
      const total = entries.reduce((s, e) => s + e.weight, 0);
      files[`data/${ns}/loot_table/random_drop.json`] = lootJson(entries);
      const fixed = (key) => { let r = seeded(seed + ':' + key) % total; for (const e of entries) { if (r < e.weight) return e; r -= e.weight; } return entries[0]; };
      const table = (kind, key, mode) => lootJson(mode === 'random' ? [{ type: 'minecraft:loot_table', value: `${ns}:random_drop` }] : [fixed(key)],
        kind === 'block' ? 'minecraft:block' : 'minecraft:entity');
      if (bm !== 'off') {
        const blocks = [...new Set([...ANY_BLOCKS.map(b => b.replace('minecraft:', '')), ...(D ? D.BLOCKS.flatMap(e => e.ids) : [])])];
        blocks.forEach(b => { files[`data/minecraft/loot_table/blocks/${b}.json`] = table('block', b, bm); });
      }
      if (mm !== 'off') {
        const mobs = [...new Set(D ? D.MOBS.flatMap(e => e.ids) : [])].filter(m => m !== 'ender_dragon' || true);
        mobs.forEach(m => { files[`data/minecraft/loot_table/entities/${m}.json`] = table('entity', m, mm); });
      }
    }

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

  const api = { TRIGGERS, EFFECTS, CONDITIONS, TARGETS, NO_TARGET, DEFAULT_PACK_FORMAT, ATTRS, generate, normalizeRule, zip };
  if (typeof module !== 'undefined') module.exports = api; else root.DPGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
