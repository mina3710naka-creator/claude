// 文章解釈用の辞書(日本語の呼び名 → Minecraft ID)。ここに足すだけで対応語が増える
(function (root) {
  // [ '呼び名|呼び名', 'id id id' ]
  const BLOCKS = [
    ['石', 'stone'], ['丸石|コブルストーン', 'cobblestone'], ['深層岩', 'deepslate cobbled_deepslate'],
    ['花崗岩', 'granite'], ['閃緑岩', 'diorite'], ['安山岩', 'andesite'],
    ['土', 'dirt grass_block coarse_dirt podzol'], ['草ブロック', 'grass_block'], ['砂', 'sand red_sand'], ['砂利', 'gravel'], ['粘土', 'clay'],
    ['原木|丸太|木の幹|木', 'oak_log spruce_log birch_log jungle_log acacia_log dark_oak_log mangrove_log cherry_log'],
    ['板材|木材', 'oak_planks spruce_planks birch_planks jungle_planks acacia_planks dark_oak_planks mangrove_planks cherry_planks'],
    ['葉っぱ|葉', 'oak_leaves spruce_leaves birch_leaves jungle_leaves acacia_leaves dark_oak_leaves mangrove_leaves cherry_leaves'],
    ['黒曜石', 'obsidian'], ['ネザーラック', 'netherrack'], ['エンドストーン', 'end_stone'], ['グロウストーン', 'glowstone'],
    ['石炭鉱石', 'coal_ore deepslate_coal_ore'], ['鉄鉱石', 'iron_ore deepslate_iron_ore'],
    ['金鉱石', 'gold_ore deepslate_gold_ore nether_gold_ore'], ['銅鉱石', 'copper_ore deepslate_copper_ore'],
    ['レッドストーン鉱石', 'redstone_ore deepslate_redstone_ore'], ['ラピスラズリ鉱石|ラピス鉱石', 'lapis_ore deepslate_lapis_ore'],
    ['ダイヤモンド鉱石|ダイヤ鉱石', 'diamond_ore deepslate_diamond_ore'], ['エメラルド鉱石', 'emerald_ore deepslate_emerald_ore'],
    ['古代の残骸', 'ancient_debris'],
    ['鉱石', 'coal_ore deepslate_coal_ore iron_ore deepslate_iron_ore copper_ore deepslate_copper_ore gold_ore deepslate_gold_ore nether_gold_ore redstone_ore deepslate_redstone_ore lapis_ore deepslate_lapis_ore diamond_ore deepslate_diamond_ore emerald_ore deepslate_emerald_ore nether_quartz_ore'],
    ['ガラス', 'glass'], ['羊毛', 'white_wool'], ['雪', 'snow snow_block'], ['氷', 'ice packed_ice blue_ice'],
    ['サトウキビ', 'sugar_cane'], ['サボテン', 'cactus'], ['竹', 'bamboo'], ['カボチャ', 'pumpkin'], ['スイカ', 'melon'], ['小麦', 'wheat'],
    ['チェスト', 'chest'], ['作業台', 'crafting_table'], ['かまど', 'furnace'], ['本棚', 'bookshelf'], ['TNT', 'tnt'], ['松明|たいまつ', 'torch'],
    ['ダイヤモンドブロック|ダイヤブロック', 'diamond_block'], ['金ブロック', 'gold_block'], ['鉄ブロック', 'iron_block'], ['エメラルドブロック', 'emerald_block'],
    // --- 追加分 ---
    ['苔ブロック', 'moss_block'], ['苔むした丸石|苔石', 'mossy_cobblestone'], ['石レンガ', 'stone_bricks'], ['レンガ', 'bricks'],
    ['砂岩', 'sandstone red_sandstone'], ['方解石', 'calcite'], ['凝灰岩', 'tuff'], ['鍾乳石', 'pointed_dripstone dripstone_block'],
    ['泥', 'mud'], ['菌糸', 'mycelium'], ['ポドゾル', 'podzol'], ['ソウルサンド', 'soul_sand'], ['ソウルソイル', 'soul_soil'],
    ['マグマブロック', 'magma_block'], ['玄武岩', 'basalt smooth_basalt'], ['ブラックストーン', 'blackstone'],
    ['クォーツブロック|石英ブロック', 'quartz_block'], ['ネザークォーツ鉱石', 'nether_quartz_ore'], ['ネザーレンガ', 'nether_bricks'],
    ['ネザーウォートブロック', 'nether_wart_block'], ['真紅の幹', 'crimson_stem'], ['歪んだ幹', 'warped_stem'], ['シュルームライト', 'shroomlight'],
    ['プリズマリン|海晶ブロック', 'prismarine'], ['シーランタン', 'sea_lantern'], ['スポンジ|海綿', 'sponge wet_sponge'],
    ['サンゴブロック|サンゴ', 'tube_coral_block brain_coral_block bubble_coral_block fire_coral_block horn_coral_block'],
    ['ガラス板', 'glass_pane'], ['テラコッタ', 'terracotta'], ['蜘蛛の巣|クモの巣', 'cobweb'], ['ツタ', 'vine'],
    ['草', 'short_grass tall_grass'], ['シダ', 'fern'], ['花|タンポポ', 'dandelion'], ['バラ', 'poppy'], ['ヒマワリ', 'sunflower'],
    ['苗木', 'oak_sapling spruce_sapling birch_sapling jungle_sapling acacia_sapling dark_oak_sapling cherry_sapling'],
    ['キノコ', 'brown_mushroom red_mushroom'], ['干し草の俵|干し草', 'hay_block'], ['蜂の巣', 'beehive bee_nest'], ['樽', 'barrel'],
    ['看板', 'oak_sign'], ['ドア|扉', 'oak_door iron_door'], ['柵', 'oak_fence'], ['階段', 'oak_stairs stone_stairs cobblestone_stairs'],
    ['ハーフブロック|ハーフ', 'oak_slab stone_slab cobblestone_slab'], ['スポナー', 'spawner'], ['エンダーチェスト', 'ender_chest'],
    ['エンチャントテーブル|エンチャント台', 'enchanting_table'], ['醸造台', 'brewing_stand'], ['金床', 'anvil'], ['砥石', 'grindstone'],
    ['高炉', 'blast_furnace'], ['燻製器', 'smoker'], ['織機', 'loom'], ['鍛冶台', 'smithing_table'], ['石切台', 'stonecutter'],
    ['ディスペンサー', 'dispenser'], ['ドロッパー', 'dropper'], ['ホッパー', 'hopper'], ['ピストン', 'piston sticky_piston'],
    ['レバー', 'lever'], ['ボタン', 'stone_button oak_button'], ['レール', 'rail powered_rail detector_rail activator_rail'],
    ['ビーコン', 'beacon'], ['音符ブロック|ノートブロック', 'note_block'], ['泣く黒曜石', 'crying_obsidian'], ['粉雪', 'powder_snow'],
    ['銅ブロック', 'copper_block'], ['石炭ブロック', 'coal_block'], ['レッドストーンブロック', 'redstone_block'], ['ラピスブロック|ラピスラズリブロック', 'lapis_block'],
    ['ネザライトブロック', 'netherite_block'], ['アメジスト|紫水晶', 'amethyst_block amethyst_cluster'],
    ['ランタン', 'lantern'], ['鉄格子', 'iron_bars'], ['鎖', 'chain'], ['はしご', 'ladder'], ['ケルプ|昆布', 'kelp'], ['海草', 'seagrass'],
    ['スイートベリー', 'sweet_berry_bush'], ['ココア', 'cocoa'], ['ビートルート', 'beetroots'], ['ジャガイモ畑', 'potatoes'], ['ニンジン畑', 'carrots'],
    ['ハスの葉', 'lily_pad'], ['スカルク', 'sculk sculk_catalyst sculk_sensor'], ['クラフター', 'crafter'], ['エンドロッド', 'end_rod'],
    ['エンドポータルフレーム', 'end_portal_frame'], ['ドラゴンの卵', 'dragon_egg'], ['骨ブロック', 'bone_block'],
    ['スライムブロック', 'slime_block'], ['ハニーブロック', 'honey_block'],
    ['オークの原木|樫の原木', 'oak_log'], ['シラカバの原木|白樺の原木', 'birch_log'], ['トウヒの原木', 'spruce_log'],
    ['ジャングルの原木', 'jungle_log'], ['アカシアの原木', 'acacia_log'], ['ダークオークの原木', 'dark_oak_log'],
    ['マングローブの原木', 'mangrove_log'], ['サクラの原木|桜の原木|桜の木', 'cherry_log'],
  ];

  const MOBS = [
    ['ゾンビピグリン|ゾンビ化ピグリン', 'zombified_piglin'], ['ゾンビ村人', 'zombie_villager'], ['ゾンビ', 'zombie'], ['スケルトン', 'skeleton'],
    ['クリーパー', 'creeper'], ['洞窟グモ', 'cave_spider'], ['クモ|蜘蛛', 'spider'], ['エンダーマン', 'enderman'], ['エンダーマイト', 'endermite'],
    ['ウィッチ', 'witch'], ['ブレイズ', 'blaze'], ['ガスト', 'ghast'], ['スライム', 'slime'], ['ピグリン', 'piglin'], ['ホグリン', 'hoglin'],
    ['ウォーデン', 'warden'], ['エンダードラゴン', 'ender_dragon'], ['ウィザー', 'wither'], ['ドラウンド', 'drowned'], ['ファントム', 'phantom'],
    ['ピリジャー', 'pillager'], ['ヴィンディケーター|ヴィンディケータ', 'vindicator'], ['ラヴェジャー', 'ravager'], ['シュルカー', 'shulker'],
    ['ハスク', 'husk'], ['ストレイ', 'stray'], ['シルバーフィッシュ', 'silverfish'], ['ベックス', 'vex'],
    ['豚|ブタ', 'pig'], ['牛|ウシ', 'cow'], ['羊|ヒツジ', 'sheep'], ['ニワトリ|鶏', 'chicken'], ['馬|ウマ', 'horse'], ['オオカミ|狼', 'wolf'],
    ['ネコ|猫', 'cat'], ['ウサギ', 'rabbit'], ['村人', 'villager'], ['アイアンゴーレム', 'iron_golem'], ['雪だるま|スノーゴーレム', 'snow_golem'],
    ['コウモリ', 'bat'], ['イカ', 'squid'], ['キツネ', 'fox'], ['パンダ', 'panda'], ['ミツバチ|ハチ', 'bee'], ['カエル', 'frog'],
    ['ラマ', 'llama'], ['オウム', 'parrot'], ['タートル|カメ', 'turtle'], ['ストライダー', 'strider'],
    // --- 追加分 ---
    ['アルマジロ', 'armadillo'], ['アホロートル|ウーパールーパー', 'axolotl'], ['ラクダ', 'camel'], ['ロバ', 'donkey'], ['ラバ', 'mule'],
    ['スケルトンホース', 'skeleton_horse'], ['ゾンビホース', 'zombie_horse'], ['ヤギ', 'goat'], ['オセロット', 'ocelot'],
    ['イルカ', 'dolphin'], ['タラ', 'cod'], ['サケ', 'salmon'], ['フグ', 'pufferfish'], ['熱帯魚', 'tropical_fish'], ['発光イカ', 'glow_squid'],
    ['ムーシュルーム|キノコ牛', 'mooshroom'], ['ホッキョクグマ|シロクマ', 'polar_bear'], ['スニッファー', 'sniffer'], ['オタマジャクシ', 'tadpole'],
    ['アレイ', 'allay'], ['行商人|商人', 'wandering_trader'], ['トレーダーラマ', 'trader_llama'], ['ピグリンブルート', 'piglin_brute'],
    ['エルダーガーディアン', 'elder_guardian'], ['ガーディアン', 'guardian'], ['ボグド|ボガード', 'bogged'], ['ブリーズ', 'breeze'],
    ['クリーキング', 'creaking'], ['エヴォーカー|エボーカー', 'evoker'], ['ウィザースケルトン', 'wither_skeleton'], ['マグマキューブ', 'magma_cube'],
    ['ゾグリン', 'zoglin'], ['ゴーレム', 'iron_golem snow_golem'],
  ];

  const ITEMS = [
    ['エンチャントされた金のりんご|エンチャント金のりんご', 'enchanted_golden_apple'], ['金のりんご|金のリンゴ', 'golden_apple'], ['金のニンジン', 'golden_carrot'],
    ['ダイヤモンドの剣|ダイヤの剣', 'diamond_sword'], ['ダイヤモンドのつるはし|ダイヤのつるはし', 'diamond_pickaxe'],
    ['鉄の剣', 'iron_sword'], ['鉄のつるはし', 'iron_pickaxe'], ['鉄の斧', 'iron_axe'],
    ['ダイヤモンド|ダイヤ', 'diamond'], ['ネザライトインゴット|ネザライト', 'netherite_ingot'], ['鉄インゴット|鉄', 'iron_ingot'],
    ['金インゴット|金', 'gold_ingot'], ['銅インゴット|銅', 'copper_ingot'], ['エメラルド', 'emerald'], ['石炭', 'coal'],
    ['レッドストーン', 'redstone'], ['ラピスラズリ', 'lapis_lazuli'],
    ['りんご|リンゴ|アップル', 'apple'], ['パン', 'bread'], ['ステーキ', 'cooked_beef'], ['焼き豚', 'cooked_porkchop'],
    ['ニンジン', 'carrot'], ['ジャガイモ', 'potato'], ['クッキー', 'cookie'], ['ケーキ', 'cake'], ['スイカスライス', 'melon_slice'],
    ['木の棒|棒', 'stick'], ['松明|たいまつ', 'torch'], ['TNT', 'tnt'], ['弓', 'bow'], ['矢', 'arrow'], ['盾', 'shield'],
    ['エンダーパール', 'ender_pearl'], ['経験値ボトル', 'experience_bottle'], ['骨', 'bone'], ['火薬', 'gunpowder'], ['糸', 'string'],
    ['羽', 'feather'], ['革', 'leather'], ['スライムボール', 'slime_ball'], ['ブレイズロッド', 'blaze_rod'], ['ネザースター', 'nether_star'],
    ['エリトラ', 'elytra'], ['トーテム', 'totem_of_undying'], ['金床', 'anvil'], ['花火', 'firework_rocket'],
    ['水バケツ', 'water_bucket'], ['溶岩バケツ', 'lava_bucket'], ['黒曜石', 'obsidian'], ['丸石', 'cobblestone'], ['原木', 'oak_log'], ['板材', 'oak_planks'],
    // --- 追加分 ---
    ['ダイヤモンドのヘルメット|ダイヤのヘルメット', 'diamond_helmet'], ['ダイヤモンドのチェストプレート|ダイヤのチェストプレート', 'diamond_chestplate'],
    ['ダイヤモンドのレギンス|ダイヤのレギンス', 'diamond_leggings'], ['ダイヤモンドのブーツ|ダイヤのブーツ', 'diamond_boots'],
    ['鉄のヘルメット', 'iron_helmet'], ['鉄のチェストプレート', 'iron_chestplate'], ['鉄のレギンス', 'iron_leggings'], ['鉄のブーツ', 'iron_boots'],
    ['ネザライトの剣', 'netherite_sword'], ['ネザライトのつるはし', 'netherite_pickaxe'], ['ネザライトの斧', 'netherite_axe'],
    ['ネザライトのヘルメット', 'netherite_helmet'], ['ネザライトのチェストプレート', 'netherite_chestplate'],
    ['ネザライトのレギンス', 'netherite_leggings'], ['ネザライトのブーツ', 'netherite_boots'],
    ['金の剣', 'golden_sword'], ['石の剣', 'stone_sword'], ['木の剣', 'wooden_sword'], ['石のつるはし', 'stone_pickaxe'],
    ['木のつるはし', 'wooden_pickaxe'], ['金のつるはし', 'golden_pickaxe'], ['ダイヤの斧|ダイヤモンドの斧', 'diamond_axe'],
    ['ダイヤのシャベル|ダイヤモンドのシャベル', 'diamond_shovel'], ['ダイヤのクワ|ダイヤモンドのクワ', 'diamond_hoe'],
    ['釣り竿', 'fishing_rod'], ['クロスボウ', 'crossbow'], ['トライデント|三叉の槍', 'trident'], ['メイス', 'mace'],
    ['火打石と打ち金', 'flint_and_steel'], ['火打石', 'flint'], ['はさみ', 'shears'], ['地図', 'map'], ['コンパス', 'compass'],
    ['時計', 'clock'], ['望遠鏡', 'spyglass'], ['鞍', 'saddle'], ['名札', 'name_tag'], ['リード', 'lead'],
    ['エンチャントの本', 'enchanted_book'], ['本', 'book'], ['紙', 'paper'], ['砂糖', 'sugar'], ['卵', 'egg'],
    ['牛乳バケツ', 'milk_bucket'], ['バケツ', 'bucket'], ['ボウル', 'bowl'], ['種', 'wheat_seeds'], ['骨粉', 'bone_meal'],
    ['焼き鳥', 'cooked_chicken'], ['焼き魚', 'cooked_cod'], ['焼き鮭', 'cooked_salmon'], ['生肉', 'beef'], ['腐った肉', 'rotten_flesh'],
    ['クモの目', 'spider_eye'], ['ガストの涙', 'ghast_tear'], ['ブレイズパウダー', 'blaze_powder'], ['マグマクリーム', 'magma_cream'],
    ['ネザーウォート', 'nether_wart'], ['エンダーアイ', 'ender_eye'], ['シュルカーの殻', 'shulker_shell'], ['ファントムの皮膜', 'phantom_membrane'],
    ['ウサギの足', 'rabbit_foot'], ['プリズマリンの欠片', 'prismarine_shard'], ['ネザークォーツ|クォーツ', 'quartz'],
    ['金塊', 'gold_nugget'], ['鉄塊', 'iron_nugget'], ['ガラス瓶', 'glass_bottle'], ['スプラッシュポーション', 'splash_potion'], ['ポーション', 'potion'],
    ['ドラゴンブレス', 'dragon_breath'], ['ハチミツ|蜂蜜', 'honey_bottle'], ['ビートルート', 'beetroot'], ['ベイクドポテト', 'baked_potato'],
    ['パンプキンパイ', 'pumpkin_pie'], ['金のスイカ', 'glistering_melon_slice'], ['干しケルプ', 'dried_kelp'], ['スイートベリー', 'sweet_berries'],
    ['グロウベリー', 'glow_berries'], ['音楽ディスク|レコード', 'music_disc_13'], ['馬鎧', 'diamond_horse_armor'], ['ボート', 'oak_boat'],
    ['トロッコ', 'minecart'], ['ベッド', 'white_bed'], ['額縁', 'item_frame'], ['絵画', 'painting'], ['植木鉢', 'flower_pot'],
    ['チェスト', 'chest'], ['作業台', 'crafting_table'], ['かまど', 'furnace'], ['ホッパー', 'hopper'], ['ピストン', 'piston'],
  ];

  // ポーション効果
  const POTIONS = [
    ['採掘速度上昇|ヘイスト|掘るのが速く', 'haste'], ['採掘疲労', 'mining_fatigue'],
    ['ジャンプ力上昇|ジャンプ力アップ|ジャンプ力|ジャンプブースト', 'jump_boost'],
    ['速度上昇|スピードアップ|スピード|加速|俊足|足が速く|素早く|速くなる|速く', 'speed'],
    ['鈍足|スロー|遅く', 'slowness'], ['攻撃力上昇|攻撃力アップ|パワーアップ|筋力アップ|筋力', 'strength'],
    ['吐き気', 'nausea'], ['再生|リジェネ', 'regeneration'], ['耐性|防御力上昇|防御アップ', 'resistance'],
    ['耐火|火炎耐性', 'fire_resistance'], ['水中呼吸', 'water_breathing'], ['透明化|透明', 'invisibility'],
    ['盲目', 'blindness'], ['暗闇', 'darkness'], ['暗視', 'night_vision'], ['空腹', 'hunger'], ['弱体化', 'weakness'],
    ['毒', 'poison'], ['衰弱', 'wither'], ['衝撃吸収|吸収', 'absorption'], ['発光', 'glowing'], ['浮遊', 'levitation'],
    ['体力増強|ハート増加', 'health_boost'], ['コンジットパワー', 'conduit_power'], ['イルカの好意', 'dolphins_grace'], ['幸運', 'luck'], ['不運', 'unluck'], ['低速落下|ゆっくり落ち', 'slow_falling'],
  ];

  const PARTICLES = [
    ['ハート', 'heart'], ['炎|火花', 'flame'], ['煙', 'smoke'], ['キラキラ|星', 'happy_villager'],
    ['魔法|エンチャント', 'enchant'], ['ドラゴン', 'dragon_breath'], ['雷|電気', 'electric_spark'], ['桜', 'cherry_leaves'], ['雲', 'cloud'], ['ポータル', 'portal'], ['トーテム', 'totem_of_undying'], ['水滴|しずく', 'dripping_water'], ['爆発', 'explosion'], ['泡', 'bubble'], ['雪', 'snowflake'], ['音符', 'note'], ['怒り', 'angry_villager'],
  ];

  const SOUNDS = [
    ['レベルアップ', 'entity.player.levelup'], ['爆発', 'entity.generic.explode'], ['ベル|鐘', 'block.bell.use'],
    ['雷', 'entity.lightning_bolt.thunder'], ['経験値', 'entity.experience_orb.pickup'], ['ドラゴン', 'entity.ender_dragon.growl'],
    ['ピコーン|ヒット', 'entity.arrow.hit_player'], ['ウィザー', 'entity.wither.spawn'], ['ガラス', 'block.glass.break'], ['チャリーン|お金', 'entity.experience_orb.pickup'], ['ファンファーレ|クリア', 'ui.toast.challenge_complete'], ['ドラム|太鼓', 'block.note_block.basedrum'], ['ピアノ|ポーン', 'block.note_block.harp'], ['ブタ|豚', 'entity.pig.ambient'], ['ウシ|牛', 'entity.cow.ambient'], ['オオカミ', 'entity.wolf.howl'], ['クリーパー', 'entity.creeper.primed'], ['ゾンビ|うめき', 'entity.zombie.ambient'], ['ニワトリ', 'entity.chicken.ambient'], ['ネコ|猫', 'entity.cat.ambient'],
  ];

  // 呼び名の長い順に並べた検索用テーブルへ変換
  const compile = (list) => list.flatMap(([names, ids]) => names.split('|').map(n => ({ name: n, ids: ids.split(' ') })))
    .sort((a, b) => b.name.length - a.name.length);

  const api = { BLOCKS: compile(BLOCKS), MOBS: compile(MOBS), ITEMS: compile(ITEMS), POTIONS: compile(POTIONS),
    PARTICLES: compile(PARTICLES), SOUNDS: compile(SOUNDS) };
  if (typeof module !== 'undefined') module.exports = api; else root.DPDict = api;
})(typeof window !== 'undefined' ? window : globalThis);
