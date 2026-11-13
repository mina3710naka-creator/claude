// 文章 → ルール(辞書+パターンによる簡易解釈。AIではないので、決まった言い回しだけ理解できる)
(function (root) {
  const G = typeof module !== 'undefined' ? require('./generator.js') : root.DPGen;
  const D = typeof module !== 'undefined' ? require('./dictionary.js') : root.DPDict;
  const QO = '', QC = ''; // 「」の中身を一時的に退避するための目印
  const QRE = new RegExp(`${QO}(\\d+)${QC}`, 'g');

  const KN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const k2n = (s) => { const t = s.indexOf('十'); if (t < 0) return [...s].reduce((a, c) => a * 10 + (KN[c] || 0), 0);
    return (t === 0 ? 1 : KN[s[0]] || 1) * 10 + (s.length > t + 1 ? KN[s[t + 1]] || 0 : 0); };

  function normalize(text) {
    return String(text).normalize('NFKC')
      .replace(/([一二三四五六七八九十]+)(?=個|本|枚|つ|体|匹|頭|羽|秒|分|倍|%|パーセント|ブロック|回|ダメージ|レベル|ポイント|ハート|m|メートル)/g, (m) => k2n(m));
  }

  // ---- 辞書検索 ----
  function findDict(table, text, mask) {
    const hits = [];
    for (const e of table) {
      let from = 0;
      for (;;) {
        const at = text.indexOf(e.name, from); if (at < 0) break;
        from = at + e.name.length;
        if (mask && mask.slice(at, from).some(Boolean)) continue;
        if (mask) mask.fill(true, at, from);
        hits.push({ at, name: e.name, ids: e.ids });
      }
    }
    return hits.sort((a, b) => a.at - b.at);
  }
  const uniq = (a) => [...new Set(a)];
  const idsOf = (hits) => uniq(hits.flatMap(h => h.ids));

  function take(re, text, mask) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); let m;
    while ((m = g.exec(text))) {
      if (m[0] === '') { g.lastIndex++; continue; }
      if (mask.slice(m.index, m.index + m[0].length).some(Boolean)) continue;
      mask.fill(true, m.index, m.index + m[0].length); return m;
    }
    return null;
  }

  // ---- 追加条件(「スニークしながら」など。トリガーより先に取り出す) ----
  const hpOf = (g) => (g === undefined ? 10 : /半分/.test(g) ? 10 : +g);
  const CONDITION_PATTERNS = [
    ['health_below', /体力が(\d+|半分)以下(?:で|の(?:状態|とき|時)(?:で|に)?)/, (m) => ({ hp: hpOf(m[1]) })],
    ['sneaking', /スニーク(?:中|しながら|している(?:間|とき)?|状態で)|しゃがみながら|しゃがんで(?:いる間)?/],
    ['sprinting', /走りながら|走っている(?:間|とき|状態で)?|ダッシュしながら/],
    ['swimming', /泳ぎながら|泳いでいる(?:間|とき)?/],
    ['on_fire', /燃えながら|燃えている(?:間|とき|状態で)?/],
    ['gliding', /エリトラで飛びながら|滑空しながら|飛んでいる(?:間|とき)/],
    ['in_air', /空中で|空中にいる(?:間|とき)?|ジャンプ中に?/],
    ['in_water', /水(?:中|の中)で|水に入って(?:いる間)?/],
    ['night', /夜(?:に|の間|の(?:とき|時))(?!なっ|なる)|夜間(?:に)?/],
    ['day', /昼(?:に|の間|間)(?!なっ|なる)|昼間(?:に)?/],
    ['raining', /雨(?:の中|の日|の間|が降っている(?:間|とき)?)(?:で|に)?/],
    ['dimension', /ネザー(?:で|にいる(?:間|とき)?)/, () => ({ dim: 'the_nether' })],
    ['dimension', /エンド(?:で|にいる(?:間|とき)?)/, () => ({ dim: 'the_end' })],
    ['dimension', /(?:オーバーワールド|地上)(?:で|にいる(?:間|とき)?)/, () => ({ dim: 'overworld' })],
    ['y_below', /地下(?:で|にいる(?:間|とき)?)|Y(?:座標)?が?(-?\d+)以下(?:で|の(?:とき|時))/, (m) => ({ y: m[1] !== undefined ? +m[1] : 0 })],
    ['y_above', /高所で|Y(?:座標)?が?(\d+)以上(?:で|の(?:とき|時))/, (m) => ({ y: m[1] !== undefined ? +m[1] : 120 })],
    ['holding', /([^、。\s]*?)を(?:手に)?持(?:って|っている(?:間|とき)?|ちながら)/, (m) => { const h = findDict(D.ITEMS, m[1], null)[0]; return h ? { item: h.ids[0] } : null; }],
    ['standing_on', /([^、。\s]*?)の上(?:で|にいる(?:間|とき)?)/, (m) => { const h = findDict(D.BLOCKS, m[1], null)[0]; return h ? { block: h.ids[0] } : null; }],
  ];
  function extractConditions(cond) {
    const out = []; let text = cond;
    for (const [type, re, fn] of CONDITION_PATTERNS) {
      const m = re.exec(text); if (!m) continue;
      const params = fn ? fn(m) : {}; if (params === null) continue;
      if (!out.find(c => c.type === type)) out.push({ type, params });
      text = text.slice(0, m.index) + ' '.repeat(m[0].length) + text.slice(m.index + m[0].length);
    }
    return { conds: out, text };
  }

  // ---- トリガー ----
  // 先に書いたものが優先(「攻撃を受ける」を「攻撃する」と取り違えないため)
  const TRIGGER_PATTERNS = [
    ['damage_type', /落下ダメージ|爆発(?:の)?ダメージ|爆発(?:に)?(?:巻き込|やられ|当たっ)|炎(?:の)?ダメージ|火(?:の)?ダメージ|溺れ|溺死|矢(?:が|に)?(?:当た|刺さ)|雷(?:に)?(?:打た|当た|やられ)|凍(?:る|え|結)/],
    ['take_damage', /ダメージを(?:受|くら|食ら)|攻撃を(?:受|くら|食ら)|やられ|ケガ|けが|痛い目/],
    ['death', /死ん|死ぬ|死亡|倒され|ゲームオーバー/],
    ['low_health', /体力が(\d+|半分|少な[くい])(?:以下)?(?:に)?(?:なっ|なる)|ピンチ/],
    ['ender_chest', /エンダーチェスト(?:を)?開/],
    ['open_chest', /チェスト(?:を)?開/],
    ['noteblock', /(?:音符ブロック|ノートブロック)(?:を)?(?:鳴|叩|演奏|使|なら)/],
    ['bell', /(?:鐘|ベル)(?:を)?(?:鳴|叩)/],
    ['dimension', /ディメンション|ネザー(?:に|へ)?(?:行|入|移動)|エンド(?:に|へ)?(?:行|入|移動)|ポータル|次元/],
    ['shoot_crossbow', /クロスボウ(?:を)?(?:撃|発射|使)?/],
    ['totem', /トーテム(?:を)?(?:使|発動)?/],
    ['enchant', /エンチャント(?!テーブル|台)/],
    ['trade', /取引|トレード|交易/],
    ['tame', /手なずけ|テイム|飼いならし/],
    ['breed', /繁殖|ブリーディング|子供を作/],
    ['cure_villager', /ゾンビ村人を(?:治|なお|元に)|村人を治/],
    ['summon_golem', /(?:ゴーレム|ウィザー)(?:を)?(?:作|召喚|生成)/],
    ['raid_win', /襲撃(?:に)?(?:勝|撃退|防)|レイド(?:に)?(?:勝|クリア)/],
    ['brew_potion', /醸造|ポーションを(?:作|醸)/],
    ['fill_bucket', /バケツ(?:に|を)?(?:水|溶岩|牛乳|入れ|汲|満た)|バケツ/],
    ['fish_caught', /魚を(?:釣|つか)|釣り上げ/],
    ['fish', /釣/],
    ['sleep', /寝|就寝|眠/],
    ['talk_villager', /村人と(?:話|会話)|村人に話|話しかけ/],
    ['furnace', /かまど(?:を)?(?:使|開)|精錬/],
    ['anvil', /金床(?:を)?(?:使|開)/],
    ['crafting', /作業台(?:を)?(?:使|開)|クラフト/],
    ['target_hit', /的(?:に|を)?(?:当て|撃)|ターゲットブロック/],
    ['fall', /落下(?!ダメージ)|高い(?:所|ところ)から|着地/],
    ['move', /(\d+)\s*(?:m|メートル|ブロック)(?:ずつ)?(歩|走|泳|進|飛|移動|登)/],
    ['level_up', /レベルが上が|レベルアップ/],
    ['sprint_start', /走り(?:始|出)|ダッシュを始|ダッシュし(?:始|た)/],
    ['sneak_start', /スニーク(?:し|を)|しゃがん|しゃがむ/],
    ['glide_start', /エリトラで飛(?:び始|んだ|ぶ)|滑空(?:し|を)/],
    ['night_start', /夜に(?:なっ|なる)|日が暮れ|日没/],
    ['day_start', /朝に(?:なっ|なる)|夜が明け|日の出/],
    ['in_water', /水に(?:入|浸|落ち|つか|飛び込)/],
    ['on_fire', /燃え(?:始|た|る|て)/],
    ['y_below', /地下に(?:潜|入|行|降|いる)|Y(?:座標)?が?(-?\d+)以下(?:に)?(?:なっ|なる)/],
    ['y_above', /(?:高い所|高所|雲の上|山の上)に(?:登|上が|行|いる)|Y(?:座標)?が?(\d+)以上(?:に)?(?:なっ|なる)/],
    ['stand_on', /の上に(?:乗|立|いる)/],
    ['eat_item', /食べ|飲(?:む|ん)|食事|ポーションを使/],
    ['pick_up_item', /を(?:拾|手に入れ|手に入っ|ゲット|入手|取得|持ち物に)/],
    ['drop_item', /捨て|ドロップ(?:した|する)/],
    ['jump', /ジャンプ|跳(?:ぶ|ん|ね)/],
    ['kill_mob', /倒(?:す|し)|殺(?:す|し)|討伐|やっつけ|撃破/],
    ['hit_player', /プレイヤーを(?:攻撃|殴|叩|斬)|友達を(?:攻撃|殴|叩)|他のプレイヤーを/],
    ['attack_mob', /攻撃|殴|叩|斬/],
    ['place_block', /置(?:く|い)|設置/],
    ['block_break', /掘|採掘|壊(?:す|し)|破壊|割(?:る|っ)|叩き割/],
    ['right_click', /右クリック|触(?:る|れ)|さわ|使(?:う|っ|用)/],
  ];
  const MOVE_MAP = { 歩: 'walk', 走: 'sprint', 泳: 'swim', 進: 'walk', 飛: 'aviate', 移動: 'walk', 登: 'climb' };
  const DMG_MAP = [[/落下/, 'fall'], [/爆発/, 'explosion'], [/炎|火/, 'fire'], [/溺/, 'drowning'], [/矢/, 'projectile'], [/雷/, 'lightning'], [/凍/, 'freezing']];

  const MARKER = /→|⇒|->|=>|たびに|ごとに|(?:た)?とき|たら|だら|なら|ると|れば|(?<=[くぐすつぬぶむう])と(?=\S)|時(?!間)/;

  function parseTriggers(cond) {
    const mask = new Array(cond.length).fill(false);
    const found = [];
    for (const [type, re] of TRIGGER_PATTERNS) {
      const m = take(re, cond, mask); if (m) found.push({ type, at: m.index, m });
    }
    found.sort((a, b) => a.at - b.at);
    const lookMask = new Array(cond.length).fill(false);
    const blocks = idsOf(findDict(D.BLOCKS, cond, lookMask));
    const mobs = idsOf(findDict(D.MOBS, cond, lookMask));
    const items = idsOf(findDict(D.ITEMS, cond, lookMask));
    const defaults = (type) => Object.fromEntries(G.TRIGGERS[type].fields.map(f => [f.key, f.def]));
    return found.map(({ type: t0, m }) => {
      const type = t0 === 'right_click' ? (mobs.length ? 'right_click_mob' : 'right_click_block') : t0;
      const params = defaults(type);
      if (type === 'block_break') params.blocks = blocks.join(',');
      if (type === 'place_block') params.block = blocks.join(',');
      if (type === 'stand_on' && blocks.length) params.block = blocks.join(',');
      if (['kill_mob', 'attack_mob', 'right_click_mob', 'summon_golem'].includes(type)) params.mob = mobs.join(',');
      if (type === 'eat_item') params.item = items.join(',');
      if (type === 'pick_up_item' && items.length) params.item = items.join(',');
      if (type === 'move') { params.meters = +m[1]; params.kind = MOVE_MAP[m[2]] || 'walk'; }
      if (type === 'low_health') params.hp = m[1] && /^\d+$/.test(m[1]) ? +m[1] : 6;
      if (type === 'y_below' && m[1] !== undefined) params.y = +m[1];
      if (type === 'y_above' && m[1] !== undefined) params.y = +m[1];
      if (type === 'damage_type') params.kind = (DMG_MAP.find(([re]) => re.test(m[0])) || [0, 'fall'])[1];
      return { type, params };
    });
  }

  // ---- 効果 ----
  function parseChance(seg) {
    let m;
    if ((m = seg.match(/(\d+(?:\.\d+)?)\s*(?:%|パーセント)/))) return Math.round(+m[1]);
    if ((m = seg.match(/(\d+)\s*分の\s*(\d+)/)) && +m[1] > 0) return Math.round(+m[2] / +m[1] * 100);
    if ((m = seg.match(/(\d+)\s*\/\s*(\d+)/)) && +m[2] > 0) return Math.round(+m[1] / +m[2] * 100);
    if (/半々|ハーフ/.test(seg)) return 50;
    if (/低確率|まれに|たまに|レア|運が良ければ/.test(seg)) return 10;
    if (/高確率/.test(seg)) return 80;
    return 100;
  }
  const targetOf = (seg) =>
    /(?:周り|周囲|近く|まわり)の(?:敵|モブ|生き物|動物|ゾンビ|モンスター)/.test(seg) ? 'mobs'
      : /全員/.test(seg) ? 'all'
        : /(?:近く|隣|そば)の(?:他の)?(?:プレイヤー|人|友達)/.test(seg) ? 'near'
          : /ランダムな(?:1人|一人|プレイヤー|人|誰か)|誰か(?:1人|一人)?(?:が|に|の)|ランダムで(?:誰か|1人)|ランダムなプレイヤー/.test(seg) ? 'random' : null;

  function parseEffects(seg, quotes, notes) {
    const out = [];
    const mask = new Array(seg.length).fill(false);
    const chance = Math.max(1, Math.min(100, parseChance(seg)));
    const defaults = (type) => Object.fromEntries(G.EFFECTS[type].fields.map(f => [f.key, f.def]));
    const push = (type, at, params = {}) => out.push({ at, effect: { type, chance, target: 'self', params: { ...defaults(type), ...params } } });
    const firstNum = (re) => { const m = seg.match(re); return m ? +(m[1] || m[2]) : null; };
    const secs = () => firstNum(/(\d+)\s*秒/);
    const growWord = /だんだん|少しずつ|どんどん|徐々に|ちょっとずつ|成長|ゆっくり/.test(seg);

    let m;
    // 1) 引用符つきの文章(メッセージ/タイトル/モブの名前)
    const qm = new RegExp(`${QO}(\\d+)${QC}`).exec(seg);
    let qName = '';
    if (qm) {
      const text = quotes[+qm[1]];
      if (/名前|という|ネーム|呼ばれ|と呼/.test(seg) && findDict(D.MOBS, seg, null).length) qName = text;
      else {
        const big = /タイトル|画面|大きく|ど真ん中/.test(seg);
        const kind = /みんな|全員|全体/.test(seg) ? 'broadcast' : /アクションバー|ホットバー|画面の下|下に/.test(seg) ? 'actionbar' : big ? 'title' : 'message';
        push(kind, qm.index, { text });
      }
      mask.fill(true, qm.index, qm.index + qm[0].length);
    }
    // 1.1) ガチャ(演出つきランダムアイテム)
    if ((m = take(/ガチャ/, seg, mask))) {
      push('title', m.index, { text: 'ガチャ!' }); push('sound', m.index, { sound: 'ui.toast.challenge_complete' });
      push('particle', m.index, { particle: 'totem_of_undying' }); push('drop_random_item', m.index, { items: '', count: 1 });
    }
    // 1.2) 時間停止・スロー・集合
    if ((m = take(/時(?:間)?(?:が)?(?:\d+\s*秒)?止ま|時間停止|時を(?:\d+\s*秒)?止め|ザ・ワールド/, seg, mask))) push('tick_freeze', m.index, { seconds: secs() || 5 });
    if ((m = take(/スローモーション|スロー再生|時間が(?:ゆっくり|遅く)/, seg, mask))) push('tick_rate', m.index, { kind: 'slow', seconds: secs() || 10 });
    if ((m = take(/倍速|早送り|時間が(?:速く|早く)/, seg, mask))) push('tick_rate', m.index, { kind: 'fast', seconds: secs() || 10 });
    if ((m = take(/(?:全員|みんな)(?:を|が)?(?:自分|その場|ここ)[^、。]{0,3}(?:集|呼|テレポート|ワープ)/, seg, mask))) push('gather_all', m.index);
    // 1.3) 体の大きさ・重力・能力値
    const mobInSeg = findDict(D.MOBS, seg, null).length > 0 && /出|召喚|スポーン|湧|現れ|呼|襲|登場|出現|生成/.test(seg);
    if (!mobInSeg && (m = take(/(?:体|身体|からだ|サイズ)(?:が|を)?[^、。]{0,6}?(\d+(?:\.\d+)?)\s*倍|(\d+(?:\.\d+)?)\s*倍(?:の)?(?:大きさ|サイズ)|巨大化|大きくなっ?て?る?|ミニ化|小さくなっ?て?る?|縮(?:む|んで)|ちっちゃくなっ?て?る?/, seg, mask))) {
      const small = /ミニ|小さ|縮|ちっちゃ/.test(m[0]); const n = m[1] || m[2];
      if (growWord && !n) push('grow', m.index, { dir: small ? 'down' : 'up' });
      else push('size', m.index, { scale: n ? +n : small ? 0.3 : 3 });
    }
    if ((m = take(/重力[^、。]{0,4}(?:戻|普通|元)/, seg, mask))) push('gravity', m.index, { kind: 'normal' });
    if ((m = take(/月面|ふわふわ|重力[^、。]{0,4}(?:弱|軽|低|なく)|低重力|無重力/, seg, mask))) push('gravity', m.index, { kind: 'moon' });
    if ((m = take(/重力[^、。]{0,4}(?:強|重|高)|高重力/, seg, mask))) push('gravity', m.index, { kind: 'heavy' });
    if ((m = take(/攻撃力(?:が)?[^、。]{0,3}?(\d+(?:\.\d+)?)/, seg, mask))) push('set_attribute', m.index, { attr: 'attack_damage', value: +m[1] });
    if ((m = take(/(?:最大体力|体力の最大値)(?:が)?[^、。]{0,3}?(?:ハート)?(\d+(?:\.\d+)?)/, seg, mask))) push('set_attribute', m.index, { attr: 'max_health', value: +m[1] * (/ハート/.test(m[0]) ? 2 : 1) });
    if ((m = take(/(?:リーチ|ブロックに届く距離)(?:が)?[^、。]{0,3}?(\d+(?:\.\d+)?)/, seg, mask))) push('set_attribute', m.index, { attr: 'block_interaction_range', value: +m[1] });
    // 1.4) ゲームモード・装備・レベル
    if ((m = take(/(サバイバル|クリエイティブ|アドベンチャー|スペクテイター|観戦)(?:モード)?(?:に|へ)?(?:なる|する|変更|変わ)/, seg, mask))) {
      push('gamemode', m.index, { mode: { サバイバル: 'survival', クリエイティブ: 'creative', アドベンチャー: 'adventure', スペクテイター: 'spectator', 観戦: 'spectator' }[m[1]] });
    }
    if ((m = take(/(?:(ダイヤモンド|ダイヤ|ネザライト|鉄|金|革|チェーン)の?)?(ヘルメット|兜|帽子|チェストプレート|胸当て|レギンス|ズボン|ブーツ|靴|剣|盾)(?:を)?(?:装備|もらえ|もらう|つけ|着|かぶ|履|持)/, seg, mask))) {
      const mat = { ダイヤモンド: 'diamond', ダイヤ: 'diamond', ネザライト: 'netherite', 鉄: 'iron', 金: 'golden', 革: 'leather', チェーン: 'chainmail' }[m[1]] || 'iron';
      const part = { ヘルメット: ['head', 'helmet'], 兜: ['head', 'helmet'], 帽子: ['head', 'helmet'], チェストプレート: ['chest', 'chestplate'], 胸当て: ['chest', 'chestplate'],
        レギンス: ['legs', 'leggings'], ズボン: ['legs', 'leggings'], ブーツ: ['feet', 'boots'], 靴: ['feet', 'boots'], 剣: ['mainhand', 'sword'], 盾: ['offhand', 'shield'] }[m[2]];
      push('equip', m.index, { slot: part[0], item: part[1] === 'shield' ? 'shield' : `${mat}_${part[1]}` });
    }
    if ((m = take(/(\d+)\s*レベル(?:分)?(?:アップ|上が|もらえ|もらう|増え|獲得|追加)|レベルが(\d+)(?:上が|増え)/, seg, mask))) push('give_level', m.index, { amount: +(m[1] || m[2]) });
    // 1.5) 持ち物シャッフル・ペット・落とし穴・クリーパー(モブ召喚より先に)
    if ((m = take(/(?:手に持っ|持っている|持ち物|ホットバー|インベントリ|所持品)[^、。]{0,12}?ランダム[^、。]{0,8}?(?:変わ|入れ替|変え|チェンジ|シャッフル|なる)|ランダムに(?:入れ替|シャッフル)/, seg, mask))) {
      push('random_items', m.index, { scope: /ホットバー/.test(m[0]) ? 'hotbar' : /持ち物|インベントリ|所持品|全部/.test(m[0]) ? 'all' : 'hand' });
    }
    if ((m = take(/(?:オオカミ|犬|ネコ|猫|オウム)(?:が)?(?:ペット|仲間|味方|なつ|懐)|ペット[^、。]{0,6}(?:召喚|出|もらえ|連れ|登場)/, seg, mask))) {
      push('pet', m.index, { mob: /ネコ|猫/.test(m[0]) ? 'cat' : /オウム/.test(m[0]) ? 'parrot' : 'wolf' });
    }
    if ((m = take(/足元[^、。]{0,3}(?:消え|なくなる|崩れ|抜け|が消)|落とし穴|床(?:が|を)?(?:消|抜|崩)/, seg, mask))) {
      const r = firstNum(/(\d+)\s*(?:マス|ブロック)(?:四方|分|範囲)?/); push('floor_vanish', m.index, r ? { radius: r } : {});
    }
    if ((m = take(/クリーパー[^、。]{0,6}(?:爆発|自爆)|自爆クリーパー|突然クリーパー/, seg, mask))) push('instant_creeper', m.index);
    if ((m = take(/(?:他の|別の|友達|ランダムな|誰かの)?プレイヤー(?:の(?:所|場所|もと|ところ|そば))?(?:に|へ)[^、。]{0,3}(?:テレポート|ワープ|瞬間移動|飛ぶ|飛ばされ)|友達(?:の(?:所|もと|ところ))?(?:に|へ)[^、。]{0,3}(?:テレポート|ワープ|飛)/, seg, mask))) push('tp_to_player', m.index);
    // 1.6) 降ってくる・前方に出す
    if ((m = take(/(?:TNT|アイテム|ニワトリ|モブ|隕石|火薬|[ァ-ヶー]{2,8})[^、。]{0,4}?(?:が|の)?(?:降って|降る|降り|雨|落ちてくる|降らせ)|空から[^、。]{0,6}(?:降|落ちてくる)/, seg, mask))) {
      const mobHit = findDict(D.MOBS, seg, mask)[0]; const n = firstNum(/(\d+)\s*(?:個|体|匹|発|本)/);
      const kind = /TNT|火薬|隕石/.test(m[0]) ? 'tnt' : /アイテム/.test(m[0]) ? 'item' : mobHit ? 'mob' : 'tnt';
      push('rain', m.index, Object.assign({ kind }, mobHit ? { mob: mobHit.ids[0] } : {}, n ? { count: n } : {}));
    }
    if ((m = take(/前方(?:に|へ)?[^、。]{0,6}?(?:出|召喚|置|設置|落と)/, seg, mask))) {
      const hit = findDict(D.MOBS, seg, mask)[0]; const d = firstNum(/(\d+)\s*(?:ブロック|m)/);
      push('front_spawn', m.index, Object.assign({ entity: /TNT/.test(seg) || !hit ? 'tnt' : hit.ids[0] }, d ? { distance: d } : {}));
    }
    // 2) 倍率・元に戻す(ポーションより先に)
    if ((m = take(/(?:速度|スピード|足|移動|走る?速さ|速さ)[^、。]{0,6}\d+倍|\d+倍[^、。]{0,4}(?:速度|スピード|速|早)/, seg, mask))) {
      push('speed2x', m.index); const n = m[0].match(/(\d+)倍/); if (n && +n[1] !== 2) notes.push(`倍率は2倍固定です(「${m[0]}」→2倍)`);
    }
    if ((m = take(/ジャンプ[^、。]{0,6}\d+倍|\d+倍[^、。]{0,6}(?:ジャンプ|跳)/, seg, mask))) {
      push('jump2x', m.index); const n = m[0].match(/(\d+)倍/); if (n && +n[1] !== 2) notes.push(`倍率は2倍固定です(「${m[0]}」→2倍)`);
    }
    if ((m = take(/(?:速度|スピード|ジャンプ|効果|元|能力|大きさ|サイズ)[^、。]{0,6}(?:元に戻|リセット|解除)|元に戻/, seg, mask))) {
      push(/効果/.test(m[0]) && !/速度|スピード|ジャンプ/.test(m[0]) ? 'clear_effects' : 'reset_attr', m.index);
    }
    if ((m = take(/効果(?:を|が)?(?:全部|すべて|全て)?(?:消|クリア)/, seg, mask))) push('clear_effects', m.index);
    // 3) 天気・時間(雷雨を「雷」より先に)
    if ((m = take(/雷雨|嵐/, seg, mask))) push('weather', m.index, { to: 'thunder' });
    if ((m = take(/雨/, seg, mask))) push('weather', m.index, { to: 'rain' });
    if ((m = take(/晴れ|晴天/, seg, mask))) push('weather', m.index, { to: 'clear' });
    if ((m = take(/真夜中/, seg, mask))) push('time', m.index, { to: 'midnight' });
    if ((m = take(/正午/, seg, mask))) push('time', m.index, { to: 'noon' });
    if ((m = take(/(?:昼|朝|日中|日の出)[^、。]{0,3}(?:に|へ)?(?:する|なる|なっ|なり|変わ|変え)/, seg, mask))) push('time', m.index, { to: 'day' });
    if ((m = take(/(?:夜|夕方|日没)[^、。]{0,3}(?:に|へ)?(?:する|なる|なっ|なり|変わ|変え)/, seg, mask))) push('time', m.index, { to: 'night' });
    // 4) 音・パーティクル
    if ((m = take(/(?:音|サウンド)(?:を|が)?(?:鳴|出|再生|流)/, seg, mask))) {
      const hit = findDict(D.SOUNDS, seg.slice(0, m.index + 1), null)[0];
      push('sound', m.index, hit ? { sound: hit.ids[0] } : {});
    }
    if ((m = take(/パーティクル|キラキラ|演出|(?:ハート|炎|煙|泡|音符)(?:が|を)出|エフェクト(?:が|を)出/, seg, mask))) {
      const hit = findDict(D.PARTICLES, seg, null)[0];
      push('particle', m.index, { particle: hit ? hit.ids[0] : /キラキラ/.test(m[0]) ? 'happy_villager' : 'heart' });
    }
    // 5) 満腹・回復・テレポート・打ち上げ・ダメージ・経験値
    if ((m = take(/満腹|お腹(?:が)?いっぱい|空腹(?:が|を)?(?:回復|満た|解消)|ご飯/, seg, mask))) push('feed', m.index);
    if ((m = take(/(?:リスポーン|スポーン|復活)地点[^、。]{0,4}(?:設定|登録|変更|セット|更新)/, seg, mask))) push('set_spawn', m.index);
    if ((m = take(/前(?:に|へ)?(?:ダッシュ|突進|飛び出|瞬間移動|ワープ|テレポート)|ダッシュ|突進/, seg, mask))) {
      const r = firstNum(/(\d+)\s*(?:ブロック|m|メートル)/); push('dash', m.index, r ? { distance: r } : {});
    }
    if ((m = take(/(?:上空|真上|空)(?:に)?[^、。]{0,3}?(\d+)\s*(?:ブロック|m|メートル)(?:(?:に|へ)?(?:移動|テレポート|ワープ|飛ぶ|上がる))?|(\d+)\s*(?:ブロック|m|メートル)上(?:空)?(?:に)?(?:移動|テレポート|ワープ)/, seg, mask))) {
      push('tp_up', m.index, { height: +(m[1] || m[2]) });
    }
    if ((m = take(/テレポート|ワープ|瞬間移動|どこかに飛ばされ|ランダムな場所/, seg, mask))) {
      const r = firstNum(/(\d+)\s*(?:ブロック|m|メートル)/); push('random_teleport', m.index, r ? { range: r } : {});
    }
    if ((m = take(/打ち上|空高く|吹っ飛|吹き飛|飛ばされ|ロケット|空に飛|ふっとば/, seg, mask))) push('launch', m.index);
    if ((m = take(/回復|ヒール|治(?:る|す|癒)|体力が(?:戻|増)/, seg, mask))) push('heal', m.index);
    if ((m = take(/(\d+)\s*ダメージ|ダメージ(?:を)?(?:受|くらう|食らう|与え)|ハート(\d+)個?(?:分)?(?:減|ダメージ)|痛い目|傷つ/, seg, mask))) {
      const amt = m[1] ? +m[1] : m[2] ? +m[2] * 2 : 4; push('damage', m.index, { amount: amt });
    }
    if ((m = take(/経験値|XP|xp|EXP|exp|レベルアップ/, seg, mask))) {
      const n = firstNum(/(\d+)/); push('give_xp', m.index, n ? { amount: n } : {});
    }
    // 5.5) 燃える・水・溶岩
    if ((m = take(/燃(?:える|や)|炎上|火(?:が|を)つ|火に(?:なる|する)/, seg, mask))) push('fire_here', m.index);
    if ((m = take(/水(?:が|を)?(?:湧|出|撒|流)|水浸し/, seg, mask))) push('water', m.index);
    if ((m = take(/溶岩(?:が|を)?(?:湧|出|撒|流)/, seg, mask))) push('lava', m.index);
    // 6) 足元ブロック
    if ((m = take(/(?:足元一帯|足元[^、。]{0,3}(?:一面|広範囲|広く|周り)|床)[^、。]*?(?:に変|になる|にする|ブロック)/, seg, mask))) {
      const hit = findDict(D.BLOCKS, seg, null)[0]; const r = firstNum(/(\d+)\s*(?:マス|ブロック四方)/);
      push('floor_fill', m.index, Object.assign(hit ? { block: hit.ids[0] } : {}, r ? { radius: r } : {}));
    }
    if ((m = take(/(?:その場|ここ|今いる場所|自分の位置)[^、。]*?(?:に|へ)[^、。]*?(?:置|設置|出現|現れ|出)/, seg, mask))) {
      const hit = findDict(D.BLOCKS, seg, null)[0]; push('setblock_here', m.index, hit ? { block: hit.ids[0] } : {});
    }
    if ((m = take(/足元[^、。]*?(?:に変|になる|に置き換|にする|ブロック)/, seg, mask))) {
      const hit = findDict(D.BLOCKS, seg, null)[0]; push('setblock_below', m.index, hit ? { block: hit.ids[0] } : {});
    }
    // 7) 即死・雷・爆発
    if ((m = take(/即死|死んでしまう|死ぬ|ゲームオーバー|自滅/, seg, mask))) push('kill_self', m.index);
    if ((m = take(/雷|落雷|ビリビリ/, seg, mask))) push('lightning', m.index);
    if ((m = take(/爆発|爆破|ドカン|ボンバー|自爆/, seg, mask))) push('explosion', m.index);
    // 8) ポーション(重ねがけ・秒数・レベル)
    const potions = findDict(D.POTIONS, seg, mask);
    if (potions.length) {
      let sec = secs(); const min = firstNum(/(\d+)\s*分(?!の)/);
      if (sec == null) sec = min != null ? min * 60 : 30;
      let lvl = firstNum(/(?:レベル|Lv\.?|lv\.?)\s*(\d+)/) ?? firstNum(/(\d+)\s*レベル/);
      const level = lvl != null ? Math.max(0, lvl - 1) : /強力|強め|強く/.test(seg) ? 1 : 0;
      const stack = /重ね|重複|どんどん|だんだん|足し続|累積|積み重|増え続/.test(seg);
      potions.forEach(h => push('potion', h.at, { effect: h.ids[0], seconds: sec, level, stack }));
    }
    // 9) モブ召喚(名前・大きさつき) / アイテム
    const rest = [...seg].map((c, i) => (mask[i] ? ' ' : c)).join('');
    const spawnVerb = /出|召喚|スポーン|湧|現れ|呼|襲|登場|出現|生成/.test(seg);
    const mobs = findDict(D.MOBS, seg, mask);
    if (mobs.length && spawnVerb) {
      const cnt = firstNum(/(\d+)\s*(?:体|匹|頭|羽|人|個|回)/) || 1;
      const sizeN = seg.match(/(\d+(?:\.\d+)?)\s*倍(?:の)?(?:大きさ|サイズ)?/);
      const size = sizeN ? +sizeN[1] : /巨大|ジャイアント|でっかい|大きな/.test(seg) ? 3 : /ミニ|小さな|ちびっこ|ちっちゃい/.test(seg) ? 0.5 : 1;
      mobs.forEach(h => {
        if (qName || size !== 1) push('spawn_custom', h.at, { mob: h.ids[0], name: qName, size, count: cnt });
        else push('spawn_mob', h.at, { mob: h.ids[0], count: cnt });
      });
    } else if (mobs.length) mobs.forEach(h => mask.fill(false, h.at, h.at + h.name.length));
    const items = findDict(D.ITEMS, seg, mask);
    const give = /もらえ|もらう|貰|手に入|ゲット|入手|与え|あげ|くれ|獲得|プレゼント|付与/.test(seg);
    const drop = /出|落ち|ドロップ|湧|現れ|降|散ら|生成/.test(seg);
    const random = /ランダム|どれか|いずれか|何か|何でも|なんでも|適当|どんな/.test(rest);
    const cnt = firstNum(/(\d+)\s*(?:個|本|枚|つ)/) || 1;
    if (items.length && (give || drop)) {
      const ids = uniq(items.map(h => h.ids[0]));
      if (ids.length === 1 && !random && give && !drop) push('give_item', items[0].at, { item: ids[0], count: cnt });
      else push('drop_random_item', items[0].at, { items: ids.map(id => id + ' 1').join('\n'), count: cnt });
    } else if (!items.length && random && /アイテム|もの|物/.test(rest)) {
      push('drop_random_item', Math.max(0, rest.search(/ランダム|アイテム/)), { items: '', count: cnt });
    }
    return out.sort((a, b) => a.at - b.at).map(o => o.effect);
  }

  // ---- 全体 ----
  const RANDOMIZER_RE = /ランダマイザー|固定ランダム|ドロップ[^。]{0,6}ランダム|ランダム[^。]{0,8}ドロップ|(?:どんな|どの|何を|全ての|すべての)[^。]{0,6}(?:壊|倒|掘)[^。]{0,6}(?:ランダム|アイテム)/;
  const MODE_ONE_RE = /(?:ランダムに|どれか|いずれか)\s*(?:1つ|ひとつ|一つ)(?:だけ)?(?:が|を)?(?:起き(?:る)?|発動(?:する)?|選ばれる)?|ルーレット|どれかが(?:起き|発動)|(?:の)?(?:うち|中)(?:から)?(?:どれか|ランダム)(?:が|を)?(?:起き(?:る)?|発動(?:する)?)?/;
  const SIDEBAR_RE = /(?:サイドバー|画面の右|右側|スコアボード)[^、。]{0,12}(?:表示|出|カウント)|右に[^、。]{0,6}(?:表示|カウント)|カウント(?:を)?(?:画面の右|サイドバー)/;

  function parse(text) {
    const notes = []; const rules = []; let settings = null;
    const quotes = [];
    const src = normalize(text).replace(/[「『“"](.*?)[」』”"]/g, (_, q) => { quotes.push(q); return `${QO}${quotes.length - 1}${QC}`; });
    const sentences = src.split(/[。\n;；]+/).map(s => s.replace(/^\s*(?:また|さらに|そして|それから|あと|次に)[、,]?/, '').trim()).filter(Boolean);
    const restore = (s) => s.replace(QRE, (_, n) => `「${quotes[+n]}」`);
    for (let s of sentences) {
      // ランダマイザー(ドロップ差し替え)
      if (RANDOMIZER_RE.test(s)) {
        const both = !/ブロック|壊|掘|モブ|倒|敵|ゾンビ/.test(s);
        const mode = /固定|毎回同じ|同じ(?:ブロック|モブ)は同じ|シード|当てる/.test(s) ? 'fixed' : 'random';
        settings = settings || {};
        if (both || /ブロック|壊|掘/.test(s)) settings.blocks = mode;
        if (both || /モブ|倒|敵|ゾンビ/.test(s)) settings.mobs = mode;
        continue;
      }
      const last = rules[rules.length - 1];
      if (last && !MARKER.exec(s)) {
        if (SIDEBAR_RE.test(s)) { const q = QRE.exec(s); QRE.lastIndex = 0; last.counter = q ? quotes[+q[1]] : 'カウント'; continue; }
        const cd = s.match(/(?:クールダウン|間隔)\s*(\d+)\s*秒|(\d+)\s*秒(?:の)?クールダウン/);
        if (cd) { last.cooldown = +(cd[1] || cd[2]); continue; }
      }
      const mk = MARKER.exec(s);
      if (!mk) { notes.push(`「${restore(s)}」: 「〜したら」のようなきっかけが見つかりませんでした`); continue; }
      const sentenceNotes = [];
      const rule = { conditions: [], every: 1, mode: 'all', counter: '', cooldown: 0 };
      // クールダウン
      s = s.replace(/(?:クールダウン|間隔)\s*(\d+)\s*秒|(\d+)\s*秒(?:の)?クールダウン/, (_, a, b) => { rule.cooldown = +(a || b); return ''; });
      const mk2 = MARKER.exec(s) || mk;
      let cond = s.slice(0, mk2.index);
      let result = s.slice(mk2.index + mk2[0].length).replace(/^[、,\s]+/, '');
      const ex = extractConditions(cond); cond = ex.text; rule.conditions = ex.conds;
      // N回ごと
      const ev = cond.match(/(\d+)\s*回(?:目)?/);
      if (ev && +ev[1] > 1) { rule.every = +ev[1]; cond = cond.replace(ev[0], ' '); }
      // 一定時間ごと
      let triggers;
      const tm = cond.match(/(\d+(?:\.\d+)?)\s*(秒|分)(?:間隔|おき|ごと|毎)?\s*$/);
      if (tm) triggers = [{ type: 'timer', params: { seconds: Math.round(+tm[1] * (tm[2] === '分' ? 60 : 1)), who: 'random' } }];
      else triggers = parseTriggers(cond);
      if (!triggers.length) { notes.push(`「${restore(s)}」: きっかけ「${restore(cond.trim())}」を解釈できませんでした`); continue; }
      // ランダムに1つ
      let modeOne = false;
      if (MODE_ONE_RE.test(result)) { modeOne = true; rule.mode = 'one'; result = result.replace(MODE_ONE_RE, ''); }
      // 効果を「〜して」「、」「さらに」などで区切る
      const splitter = modeOne ? /[、,]|か(?=\S)|または|もしくは|(?<=[し出ち起え受り込け])て(?=\S)|そして|さらに|それと|同時に|＆|&/
        : /[、,]|(?<=[し出ち起え受り込け])て(?=\S)|そして|さらに|それと|同時に|かつ|＆|&/;
      let segs = result.split(splitter).map(x => x.trim()).filter(Boolean);
      // サイドバー表示
      const si = segs.findIndex(x => SIDEBAR_RE.test(x));
      if (si >= 0) { const q = QRE.exec(segs[si]); QRE.lastIndex = 0; rule.counter = q ? quotes[+q[1]] : 'カウント'; segs.splice(si, 1); }
      const effects = []; let lastTarget = 'self';
      segs.forEach(seg => {
        const e = parseEffects(seg, quotes, sentenceNotes);
        if (!e.length) sentenceNotes.push(`「${restore(seg)}」は解釈できませんでした`);
        const t = targetOf(seg); lastTarget = t || (/自分|自身/.test(seg) ? 'self' : lastTarget);
        e.forEach(x => { x.target = lastTarget; });
        effects.push(...e);
      });
      notes.push(...sentenceNotes.map(n => `「${restore(s)}」: ${n}`));
      if (!effects.length) { notes.push(`「${restore(s)}」: 起こること「${restore(result)}」を解釈できませんでした`); continue; }
      rules.push({ ...rule, triggers, effects });
    }
    return { rules, notes, settings };
  }

  const api = { parse, normalize };
  if (typeof module !== 'undefined') module.exports = api; else root.DPNL = api;
})(typeof window !== 'undefined' ? window : globalThis);
