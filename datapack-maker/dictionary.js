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
    ['幸運', 'luck'], ['不運', 'unluck'], ['低速落下|ゆっくり落ち', 'slow_falling'],
  ];

  const PARTICLES = [
    ['ハート', 'heart'], ['炎|火花', 'flame'], ['煙', 'smoke'], ['キラキラ|星', 'happy_villager'],
    ['魔法|エンチャント', 'enchant'], ['泡', 'bubble'], ['雪', 'snowflake'], ['音符', 'note'], ['怒り', 'angry_villager'],
  ];

  const SOUNDS = [
    ['レベルアップ', 'entity.player.levelup'], ['爆発', 'entity.generic.explode'], ['ベル|鐘', 'block.bell.use'],
    ['雷', 'entity.lightning_bolt.thunder'], ['経験値', 'entity.experience_orb.pickup'], ['ドラゴン', 'entity.ender_dragon.growl'],
    ['ゾンビ|うめき', 'entity.zombie.ambient'], ['ニワトリ', 'entity.chicken.ambient'], ['ネコ|猫', 'entity.cat.ambient'],
  ];

  // 呼び名の長い順に並べた検索用テーブルへ変換
  const compile = (list) => list.flatMap(([names, ids]) => names.split('|').map(n => ({ name: n, ids: ids.split(' ') })))
    .sort((a, b) => b.name.length - a.name.length);

  const api = { BLOCKS: compile(BLOCKS), MOBS: compile(MOBS), ITEMS: compile(ITEMS), POTIONS: compile(POTIONS),
    PARTICLES: compile(PARTICLES), SOUNDS: compile(SOUNDS) };
  if (typeof module !== 'undefined') module.exports = api; else root.DPDict = api;
})(typeof window !== 'undefined' ? window : globalThis);
