// 文章 → ルール(辞書+パターンによる簡易解釈。AIではないので、決まった言い回しだけ理解できる)
(function (root) {
  const G = typeof module !== 'undefined' ? require('./generator.js') : root.DPGen;
  const D = typeof module !== 'undefined' ? require('./dictionary.js') : root.DPDict;

  const KN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const k2n = (s) => { const t = s.indexOf('十'); if (t < 0) return [...s].reduce((a, c) => a * 10 + (KN[c] || 0), 0);
    return (t === 0 ? 1 : KN[s[0]] || 1) * 10 + (s.length > t + 1 ? KN[s[t + 1]] || 0 : 0); };

  function normalize(text) {
    return String(text).normalize('NFKC')
      .replace(/([一二三四五六七八九十]+)(?=個|本|枚|つ|体|匹|頭|羽|秒|分|倍|%|パーセント|ブロック|回|ダメージ|レベル|ポイント|ハート)/g, (m) => k2n(m));
  }

  // ---- 辞書検索 ----
  // text 中の辞書の語を長い順に探し、使った範囲は mask に記録。見つかった順(出現位置順)で返す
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

  // マスク付き正規表現検索(使った範囲は再利用しない)
  function take(re, text, mask) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); let m;
    while ((m = g.exec(text))) {
      if (m[0] === '') { g.lastIndex++; continue; }
      if (mask.slice(m.index, m.index + m[0].length).some(Boolean)) continue;
      mask.fill(true, m.index, m.index + m[0].length); return m;
    }
    return null;
  }

  // ---- トリガー ----
  // 先に書いたものが優先(「攻撃を受ける」を「攻撃する」と取り違えないため)
  const TRIGGER_PATTERNS = [
    ['take_damage', /ダメージを(?:受|くら|食ら)|攻撃を(?:受|くら|食ら)|やられ|ケガ|けが|痛い目/],
    ['death', /死ん|死ぬ|死亡|倒され|ゲームオーバー/],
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
    ['eat_item', /食べ|飲(?:む|ん)|食事|ポーションを使/],
    ['drop_item', /捨て|ドロップ(?:した|する)/],
    ['jump', /ジャンプ|跳(?:ぶ|ん|ね)/],
    ['kill_mob', /倒(?:す|し)|殺(?:す|し)|討伐|やっつけ|撃破/],
    ['attack_mob', /攻撃|殴|叩|斬/],
    ['place_block', /置(?:く|い)|設置/],
    ['block_break', /掘|採掘|壊(?:す|し)|破壊|割(?:る|っ)|叩き割/],
    ['right_click', /右クリック|触(?:る|れ)|さわ|使(?:う|っ|用)/],
  ];

  const MARKER = /→|⇒|->|=>|たびに|ごとに|(?:た)?とき|たら|だら|なら|ると|れば|(?<=[くぐすつぬぶむう])と(?=\S)|時(?!間)/;

  function parseTriggers(cond) {
    const mask = new Array(cond.length).fill(false);
    const found = [];
    for (const [type, re] of TRIGGER_PATTERNS) {
      const m = take(re, cond, mask); if (m) found.push({ type, at: m.index });
    }
    found.sort((a, b) => a.at - b.at);
    // エンティティ名はトリガー語を除いた残りから探す(「石炭」など誤爆を減らす)
    const lookMask = new Array(cond.length).fill(false);
    const blocks = idsOf(findDict(D.BLOCKS, cond, lookMask));
    const mobs = idsOf(findDict(D.MOBS, cond, lookMask));
    const items = idsOf(findDict(D.ITEMS, cond, lookMask));
    const defaults = (type) => Object.fromEntries(G.TRIGGERS[type].fields.map(f => [f.key, f.def]));
    return found.map(({ type: t0 }) => {
      const type = t0 === 'right_click' ? (mobs.length ? 'right_click_mob' : 'right_click_block') : t0;
      const params = defaults(type);
      if (type === 'block_break') params.blocks = blocks.join(',');
      if (type === 'place_block') params.block = blocks.join(',');
      if (['kill_mob', 'attack_mob', 'right_click_mob', 'summon_golem'].includes(type)) params.mob = mobs.join(',');
      if (type === 'eat_item') params.item = items.join(',');
      return { type, params };
    });
  }

  // ---- 効果 ----
  const DEFAULT_RANDOM_ITEMS = 'diamond 1\nemerald 2\ngold_ingot 5\niron_ingot 5\napple 10\nbread 10\ncoal 15';
  const DEFAULT_LIST = ''; // 空 = 何でも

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

  function parseEffects(seg, quotes, notes) {
    const out = []; // {at, effect}
    const mask = new Array(seg.length).fill(false);
    const chance = Math.max(1, Math.min(100, parseChance(seg)));
    const defaults = (type) => Object.fromEntries(G.EFFECTS[type].fields.map(f => [f.key, f.def]));
    const push = (type, at, params = {}) => out.push({ at, effect: { type, chance, params: { ...defaults(type), ...params } } });
    const quote = (s) => s.replace(/(\d+)/g, (_, n) => quotes[+n]);
    const firstNum = (re) => { const m = seg.match(re); return m ? +(m[1] || m[2]) : null; };

    let m;
    // 1) 引用符つきの文章(メッセージ/タイトル)
    const qm = seg.match(/(\d+)/);
    if (qm) {
      const text = quotes[+qm[1]];
      const big = /タイトル|画面|大きく|ど真ん中/.test(seg);
      const kind = /みんな|全員|全体/.test(seg) ? 'broadcast' : /アクションバー|ホットバー|画面の下|下に/.test(seg) ? 'actionbar' : big ? 'title' : 'message';
      push(kind, qm.index, { text });
      mask.fill(true, qm.index, qm.index + qm[0].length);
    }
    // 1.5) ゲームモード・装備・レベル
    if ((m = take(/(サバイバル|クリエイティブ|アドベンチャー|スペクテイター|観戦)(?:モード)?(?:に|へ)?(?:なる|する|変更|変わ)/, seg, mask))) {
      push('gamemode', m.index, { mode: { サバイバル: 'survival', クリエイティブ: 'creative', アドベンチャー: 'adventure', スペクテイター: 'spectator', 観戦: 'spectator' }[m[1]] });
    }
    if ((m = take(/(?:(ダイヤモンド|ダイヤ|ネザライト|鉄|金|革|チェーン)の?)?(ヘルメット|兜|帽子|チェストプレート|胸当て|レギンス|ズボン|ブーツ|靴|剣|盾)(?:を)?(?:装備|もらえ|もらう|つけ|着|かぶ|履|持)/, seg, mask))) {
      const mat = { ダイヤモンド: 'diamond', ダイヤ: 'diamond', ネザライト: 'netherite', 鉄: 'iron', 金: 'golden', 革: 'leather', チェーン: 'chainmail' }[m[1]] || 'iron';
      const part = { ヘルメット: ['head', 'helmet'], 兜: ['head', 'helmet'], 帽子: ['head', 'helmet'], チェストプレート: ['chest', 'chestplate'], 胸当て: ['chest', 'chestplate'],
        レギンス: ['legs', 'leggings'], ズボン: ['legs', 'leggings'], ブーツ: ['feet', 'boots'], 靴: ['feet', 'boots'], 剣: ['mainhand', 'sword'], 盾: ['offhand', 'shield'] }[m[2]];
      push('equip', m.index, { slot: part[0], item: part[1] === 'shield' ? 'shield' : `${mat === 'iron' && part[1] === 'sword' ? 'iron' : mat}_${part[1]}` });
    }
    if ((m = take(/(\d+)\s*レベル(?:分)?(?:アップ|上が|もらえ|もらう|増え|獲得|追加)|レベルが(\d+)(?:上が|増え)/, seg, mask))) {
      push('give_level', m.index, { amount: +(m[1] || m[2]) });
    }
    // 2) 倍率・元に戻す(ポーションより先に)
    if ((m = take(/(?:速度|スピード|足|移動|走る?速さ|速さ)[^、。]{0,6}\d+倍|\d+倍[^、。]{0,4}(?:速度|スピード|速|早)/, seg, mask))) {
      push('speed2x', m.index); const n = m[0].match(/(\d+)倍/); if (n && +n[1] !== 2) notes.push(`倍率は2倍固定です(「${m[0]}」→2倍)`);
    }
    if ((m = take(/ジャンプ[^、。]{0,6}\d+倍|\d+倍[^、。]{0,6}(?:ジャンプ|跳)/, seg, mask))) {
      push('jump2x', m.index); const n = m[0].match(/(\d+)倍/); if (n && +n[1] !== 2) notes.push(`倍率は2倍固定です(「${m[0]}」→2倍)`);
    }
    if ((m = take(/(?:速度|スピード|ジャンプ|効果|元)[^、。]{0,6}(?:元に戻|リセット|解除)|元に戻/, seg, mask))) {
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
      let sec = firstNum(/(\d+)\s*秒/); const min = firstNum(/(\d+)\s*分(?!の)/);
      if (sec == null) sec = min != null ? min * 60 : 30;
      let lvl = firstNum(/(?:レベル|Lv\.?|lv\.?)\s*(\d+)/) ?? firstNum(/(\d+)\s*レベル/);
      const level = lvl != null ? Math.max(0, lvl - 1) : /強力|強め|強く/.test(seg) ? 1 : 0;
      const stack = /重ね|重複|どんどん|だんだん|足し続|累積|積み重|増え続/.test(seg);
      potions.forEach(h => push('potion', h.at, { effect: h.ids[0], seconds: sec, level, stack }));
    }
    // 9) モブ召喚 / アイテム
    const spawnVerb = /出|召喚|スポーン|湧|現れ|呼|襲|登場|出現|生成/.test(seg);
    const mobs = findDict(D.MOBS, seg, mask);
    if (mobs.length && spawnVerb) {
      const cnt = firstNum(/(\d+)\s*(?:体|匹|頭|羽|人|個|回)/) || 1;
      mobs.forEach(h => push('spawn_mob', h.at, { mob: h.ids[0], count: cnt }));
    } else if (mobs.length) mobs.forEach(h => mask.fill(false, h.at, h.at + h.name.length));
    const items = findDict(D.ITEMS, seg, mask);
    const give = /もらえ|もらう|貰|手に入|ゲット|入手|与え|あげ|くれ|獲得|プレゼント|付与/.test(seg);
    const drop = /出|落ち|ドロップ|湧|現れ|降|散ら|生成/.test(seg);
    const random = /ランダム|どれか|いずれか|何か|何でも|なんでも|適当|どんな/.test(seg);
    const cnt = firstNum(/(\d+)\s*(?:個|本|枚|つ)/) || 1;
    if (items.length && (give || drop)) {
      const ids = uniq(items.map(h => h.ids[0]));
      if (ids.length === 1 && !random && give && !drop) push('give_item', items[0].at, { item: ids[0], count: cnt });
      else push('drop_random_item', items[0].at, { items: ids.map(id => id + ' 1').join('\n'), count: cnt });
    } else if (!items.length && random && /アイテム|もの|物/.test(seg)) {
      push('drop_random_item', seg.search(/ランダム|アイテム/), { items: DEFAULT_LIST, count: cnt });
    }
    return out.sort((a, b) => a.at - b.at).map(o => o.effect);
  }

  // ---- 全体 ----
  function parse(text) {
    const notes = []; const rules = [];
    const quotes = [];
    let src = normalize(text).replace(/[「『“"](.*?)[」』”"]/g, (_, q) => { quotes.push(q); return `${quotes.length - 1}`; });
    const sentences = src.split(/[。\n;；]+/).map(s => s.replace(/^\s*(?:また|さらに|そして|それから|あと|次に)[、,]?/, '').trim()).filter(Boolean);
    const restore = (s) => s.replace(/(\d+)/g, (_, n) => `「${quotes[+n]}」`);
    for (const s of sentences) {
      const mk = MARKER.exec(s);
      if (!mk) { notes.push(`「${restore(s)}」: 「〜したら」のようなきっかけが見つかりませんでした`); continue; }
      const cond = s.slice(0, mk.index + (/^(?:た)?とき|時|たら|だら|なら|ると|れば|たびに|ごとに/.test(mk[0]) ? 0 : 0));
      const result = s.slice(mk.index + mk[0].length).replace(/^[、,\s]+/, '');
      const sentenceNotes = [];
      const triggers = parseTriggers(cond);
      if (!triggers.length) { notes.push(`「${restore(s)}」: きっかけ「${restore(cond)}」を解釈できませんでした`); continue; }
      // 結果を「〜して」「、」「さらに」などで区切って、区切りごとに解釈(確率などは区切りごとに効く)
      const segs = result.split(/[、,]|(?<=[し出ち起え受り込け])て(?=\S)|そして|さらに|それと|同時に|かつ|＆|&/).map(x => x.trim()).filter(Boolean);
      const effects = [];
      segs.forEach(seg => {
        const e = parseEffects(seg, quotes, sentenceNotes);
        if (!e.length) sentenceNotes.push(`「${restore(seg)}」は解釈できませんでした`);
        effects.push(...e);
      });
      notes.push(...sentenceNotes.map(n => `「${restore(s)}」: ${n}`));
      if (!effects.length) { notes.push(`「${restore(s)}」: 起こること「${restore(result)}」を解釈できませんでした`); continue; }
      rules.push({ triggers, effects });
    }
    return { rules, notes };
  }

  const api = { parse, normalize };
  if (typeof module !== 'undefined') module.exports = api; else root.DPNL = api;
})(typeof window !== 'undefined' ? window : globalThis);
