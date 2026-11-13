// ワンクリックで読み込めるネタ集(動画用)
(function (root) {
  const P = [
    { name: '🌀 カオスMod', desc: '30秒ごとに、ランダムな誰かにランダムな大事件が起きる',
      rules: [
        { mode: 'one', triggers: [{ type: 'timer', params: { seconds: 30, who: 'random' } }], effects: [
          { type: 'rain', params: { kind: 'tnt', count: 10, height: 15 } },
          { type: 'spawn_custom', params: { mob: 'zombie', name: 'ボス', size: 3, count: 2 } },
          { type: 'launch', target: 'all' },
          { type: 'instant_creeper' },
          { type: 'potion', target: 'all', params: { effect: 'speed', seconds: 20, level: 4 } },
          { type: 'potion', params: { effect: 'slowness', seconds: 10, level: 3 } },
          { type: 'weather', params: { to: 'thunder' } },
          { type: 'size', params: { scale: 0.3 } },
          { type: 'size', params: { scale: 3 } },
          { type: 'floor_vanish', params: { radius: 2, depth: 4 } },
          { type: 'drop_random_item', target: 'all', params: { count: 5 } },
          { type: 'lightning' },
          { type: 'rain', params: { kind: 'mob', mob: 'chicken', count: 15, height: 12 } },
          { type: 'reset_attr', target: 'all' },
        ] },
        { triggers: [{ type: 'timer', params: { seconds: 30, who: 'random' } }], effects: [
          { type: 'title', target: 'all', params: { text: 'カオスイベント発生!' } },
          { type: 'sound', target: 'all', params: { sound: 'entity.ender_dragon.growl' } } ] },
      ] },
    { name: '🍀 ラッキーブロック', desc: '金ブロックを掘ると、何かが起きる(当たり外れ)',
      rules: [{ mode: 'one', triggers: [{ type: 'block_break', params: { blocks: 'gold_block' } }], effects: [
        { type: 'drop_random_item', params: { count: 3 } }, { type: 'explosion' }, { type: 'spawn_mob', params: { mob: 'creeper', count: 2 } },
        { type: 'lightning' }, { type: 'give_item', params: { item: 'diamond', count: 5 } }, { type: 'potion', params: { effect: 'levitation', seconds: 5, level: 1 } },
        { type: 'rain', params: { kind: 'item', count: 20, height: 12 } } ] }] },
    { name: '🧟 成長チャレンジ', desc: 'ゾンビを倒すたびに体が大きくなる(右にカウント表示)',
      rules: [{ counter: '倒したゾンビ', triggers: [{ type: 'kill_mob', params: { mob: 'zombie' } }], effects: [
        { type: 'grow', params: { dir: 'up', step: 20, max: 8 } }, { type: 'sound', params: { sound: 'entity.player.levelup' } }] }] },
    { name: '🦘 ジャンプ祭り', desc: 'ジャンプするたびに速くなってジャンプ力が上がる(死ぬとリセット)',
      rules: [{ triggers: [{ type: 'jump' }], effects: [
        { type: 'potion', params: { effect: 'speed', seconds: 30, level: 0, stack: true } },
        { type: 'potion', params: { effect: 'jump_boost', seconds: 30, level: 0, stack: true } },
        { type: 'particle', params: { particle: 'cloud' } }] }] },
    { name: '😱 ドッキリ', desc: '誰かが死ぬと、全員が空に打ち上げられる',
      rules: [{ triggers: [{ type: 'death' }], effects: [
        { type: 'broadcast', params: { text: '誰かがやられた…!' } }, { type: 'launch', target: 'all' }, { type: 'sound', target: 'all', params: { sound: 'entity.lightning_bolt.thunder' } }] }] },
    { name: '🪤 罠アイテム', desc: 'ダイヤを手に入れると、足元の床が抜ける',
      rules: [{ triggers: [{ type: 'pick_up_item', params: { item: 'diamond' } }], cooldown: 5, effects: [
        { type: 'message', params: { text: 'それは罠だ!' } }, { type: 'floor_vanish', params: { radius: 2, depth: 6 } }] }] },
    { name: '💪 ピンチ覚醒', desc: '体力が少なくなると、巨大化して攻撃力アップ',
      rules: [{ triggers: [{ type: 'low_health', params: { hp: 6 } }], effects: [
        { type: 'title', params: { text: '覚醒!' } }, { type: 'size', params: { scale: 3 } },
        { type: 'set_attribute', params: { attr: 'attack_damage', value: 10 } }, { type: 'heal' }, { type: 'sound', params: { sound: 'entity.ender_dragon.growl' } }] }] },
    { name: '🥇 歩くと金', desc: '10m歩くたびに足元が金ブロックになる',
      rules: [{ triggers: [{ type: 'move', params: { kind: 'walk', meters: 10 } }], effects: [
        { type: 'setblock_below', params: { block: 'gold_block' } }, { type: 'particle', params: { particle: 'happy_villager' } }] }] },
    { name: '🎰 ガチャ', desc: '10回掘るたびに、演出つきでガチャが回る',
      rules: [{ every: 10, triggers: [{ type: 'block_break', params: { blocks: '' } }], effects: [
        { type: 'title', params: { text: 'ガチャ!' } }, { type: 'sound', params: { sound: 'ui.toast.challenge_complete' } },
        { type: 'particle', params: { particle: 'totem_of_undying' } }, { type: 'drop_random_item', params: { count: 1 } }] }] },
    { name: '🌙 夜は月面', desc: '夜になると月面重力、朝に戻る',
      rules: [{ triggers: [{ type: 'night_start' }], effects: [{ type: 'gravity', target: 'all', params: { kind: 'moon' } }, { type: 'broadcast', params: { text: '月面モード!' } }] },
        { triggers: [{ type: 'day_start' }], effects: [{ type: 'gravity', target: 'all', params: { kind: 'normal' } }] }] },
    { name: '🎲 ランダマイザー', desc: 'ブロックを壊しても、モブを倒しても、ランダムなアイテムが落ちる',
      rules: [], randomizer: { blocks: 'random', mobs: 'random', seed: '', items: '', count: 1 } },
    { name: '🧪 ブロック固定ランダム', desc: '同じブロックは必ず同じアイテム(何が出るか当てる動画向け)',
      rules: [], randomizer: { blocks: 'fixed', mobs: 'fixed', seed: 'みんなの種', items: '', count: 1 } },
  ];
  const api = { PRESETS: P };
  if (typeof module !== 'undefined') module.exports = api; else root.DPPresets = api;
})(typeof window !== 'undefined' ? window : globalThis);
