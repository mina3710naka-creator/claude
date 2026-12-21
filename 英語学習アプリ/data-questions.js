// 初期問題集データ（各種最大100問まで蓄積。使ったら消す仕様）
// カテゴリ: noun, verb, adjective, adverb, collocation, grammar_pronoun, grammar_preposition,
// grammar_conjunction, grammar_auxiliary, grammar_interjection, grammar_article, grammar_combo, reading

window.QUESTION_CATEGORIES = [
  { id: "noun", label: "名詞テスト", group: "単語" },
  { id: "verb", label: "動詞テスト（原形）", group: "単語" },
  { id: "adjective", label: "形容詞テスト", group: "単語" },
  { id: "adverb", label: "副詞テスト", group: "単語" },
  { id: "collocation", label: "連語テスト", group: "連語" },
  { id: "grammar_pronoun", label: "代名詞", group: "文法" },
  { id: "grammar_preposition", label: "前置詞", group: "文法" },
  { id: "grammar_conjunction", label: "接続詞", group: "文法" },
  { id: "grammar_auxiliary", label: "助動詞", group: "文法" },
  { id: "grammar_interjection", label: "間投詞", group: "文法" },
  { id: "grammar_article", label: "冠詞", group: "文法" },
  { id: "grammar_combo", label: "文法組み合わせ総合", group: "文法" },
  { id: "reading", label: "長文読解（細分化テーマ）", group: "長文" }
];

// 長文の細分化テーマリスト（環境問題ではなく「環境問題 > 海洋マイクロプラスチック」のように管理）
window.READING_SUBTHEMES = [
  "環境問題 > 海洋マイクロプラスチック",
  "環境問題 > 都市のヒートアイランド現象",
  "環境問題 > 再生可能エネルギーの蓄電課題",
  "環境問題 > 食品ロスとサプライチェーン",
  "テクノロジー > 生成AIと著作権",
  "テクノロジー > 自動運転の倫理的判断",
  "テクノロジー > 量子コンピュータの暗号解読",
  "社会・経済 > リモートワークと地方移住",
  "社会・経済 > キャッシュレス社会と高齢者",
  "健康・科学 > 睡眠の質とブルーライト",
  "健康・科学 > 腸内細菌とメンタルヘルス",
  "教育・文化 > 少子化とオンライン教育"
];

window.INITIAL_QUESTIONS_POOL = {
  noun: [
    { id: "q_n1", question: "次の日本語に合う英単語（名詞）を選びなさい：『持続可能性』", options: ["sustainability", "pollution", "agriculture", "compromise"], answer: "sustainability", explanation: "sustainability は『持続可能性』。sustainable（持続可能な）の名詞形です。" },
    { id: "q_n2", question: "次の日本語に合う英単語（名詞）を選びなさい：『生態系』", options: ["ecosystem", "infrastructure", "phenomenon", "strategy"], answer: "ecosystem", explanation: "ecosystem は『生態系』。eco（環境）＋system（体系）から成ります。" },
    { id: "q_n3", question: "次の文の空欄に入る最も適切な名詞はどれ？\nSingle-use (　　) causes severe ocean pollution.", options: ["plastic", "budget", "evidence", "perspective"], answer: "plastic", explanation: "使い捨てプラスチック（single-use plastic）が海洋汚染を引き起こす、という文脈です。" }
  ],
  verb: [
    { id: "q_v1", question: "次の日本語に合う動詞（原形）を選びなさい：『実施する、導入する』", options: ["implement", "consume", "preserve", "negotiate"], answer: "implement", explanation: "implement は『（計画や政策を）実施する、導入する』という意味の動詞です。" },
    { id: "q_v2", question: "次の日本語に合う動詞（原形）を選びなさい：『適応する』", options: ["adapt", "achieve", "maintain", "prevent"], answer: "adapt", explanation: "adapt to 〜 で『〜に適応する』となります。" },
    { id: "q_v3", question: "次の文の空欄に入る最も適切な動詞（原形）はどれ？\nWind turbines (　　) clean electricity.", options: ["generate", "analyze", "require", "evaluate"], answer: "generate", explanation: "generate electricity で『発電する』という定番の表現です。" }
  ],
  adjective: [
    { id: "q_a1", question: "次の日本語に合う形容詞を選びなさい：『避けられない』", options: ["inevitable", "temporary", "accurate", "diverse"], answer: "inevitable", explanation: "inevitable は『避けられない、必然的な』という意味です。" },
    { id: "q_a2", question: "次の日本語に合う形容詞を選びなさい：『極めて重要な』", options: ["crucial", "complex", "available", "efficient"], answer: "crucial", explanation: "crucial は『極めて重要な、決定的な』という意味です。" }
  ],
  adverb: [
    { id: "q_ad1", question: "次の日本語に合う副詞を選びなさい：『およそ、約』", options: ["approximately", "frequently", "ultimately", "primarily"], answer: "approximately", explanation: "approximately は『およそ、約』。about や roughly と類義語です。" },
    { id: "q_ad2", question: "次の日本語に合う副詞を選びなさい：『その結果』", options: ["consequently", "gradually", "effectively", "significantly"], answer: "consequently", explanation: "consequently は『その結果として』という意味の接続副詞です。" }
  ],
  collocation: [
    { id: "q_c1", question: "次の意味に合う連語を選びなさい：『〜を利用する（活用する）』", options: ["take advantage of", "pay attention to", "deal with", "result in"], answer: "take advantage of", explanation: "take advantage of 〜 で『〜をうまく利用する、活用する』という意味になります。" },
    { id: "q_c2", question: "次の文の空欄に入る最も適切な連語はどれ？\n(　　) cost, this plan is much better.", options: ["In terms of", "On the other hand", "Play a role in", "Be responsible for"], answer: "In terms of", explanation: "In terms of 〜 は『〜の観点から、〜に関して』という意味です。" }
  ],
  grammar_pronoun: [
    { id: "q_gp1", question: "空欄に入る適切な代名詞を選びなさい。\nThe climate of Tokyo is milder than (　　) of Sapporo.", options: ["that", "it", "this", "one"], answer: "that", explanation: "前の単数名詞（The climate）の繰り返しを避けるため、that of 〜 を使います。" }
  ],
  grammar_preposition: [
    { id: "q_gpr1", question: "空欄に入る適切な前置詞を選びなさい。\nThe meeting was postponed (　　) the heavy snow.", options: ["due to", "because", "although", "while"], answer: "due to", explanation: "後ろが名詞句（the heavy snow）なので、前置詞句の due to（〜のために）を使います。" }
  ],
  grammar_conjunction: [
    { id: "q_gc1", question: "空欄に入る適切な接続詞を選びなさい。\n(　　) it was raining, they decided to go hiking.", options: ["Although", "Despite", "During", "Because of"], answer: "Although", explanation: "後ろに節（S+V）が続くため、譲歩の接続詞 Although（〜だけれども）を選びます。" }
  ],
  grammar_auxiliary: [
    { id: "q_ga1", question: "空欄に入る適切な助動詞表現を選びなさい。\nYou (　　) have seen him yesterday; he was in London.", options: ["cannot", "must", "should", "may"], answer: "cannot", explanation: "cannot have + 過去分詞 で『〜したはずがない』（過去の強い否定推量）を表します。" }
  ],
  grammar_interjection: [
    { id: "q_gi1", question: "驚きや感嘆を表す間投詞として自然なものはどれ？\n(　　)! I didn't expect to see you here!", options: ["Oh my", "Therefore", "However", "Instead"], answer: "Oh my", explanation: "Oh my! は驚きを表す間投詞です。他は副詞・接続表現です。" }
  ],
  grammar_article: [
    { id: "q_gar1", question: "空欄に入る適切な冠詞を選びなさい。\nShe plays (　　) piano very well.", options: ["the", "a", "an", "無冠詞"], answer: "the", explanation: "楽器を演奏する（play the + 楽器名）には定冠詞 the をつけます。" }
  ],
  grammar_combo: [
    { id: "q_gco1", question: "文法総合：空欄に入る最も適切な組み合わせはどれ？\nNot only (　　) the exam, but she also got the highest score.", options: ["did she pass", "she passed", "passed she", "was she pass"], answer: "did she pass", explanation: "否定語句（Not only）が文頭に出ると、主語と助動詞が倒置（did she pass）します。" }
  ],
  reading: [
    {
      id: "q_r1",
      subtheme: "環境問題 > 海洋マイクロプラスチック",
      passage: "Microplastics, tiny plastic particles less than five millimeters in size, have become a major threat to marine ecosystems. They enter the ocean through broken-down larger plastics, synthetic clothing fibers, and cosmetic products. Because marine animals often mistake these particles for food, microplastics enter the food chain and eventually reach human plates.",
      question: "According to the passage, how do microplastics enter the human food chain?",
      options: [
        "Marine animals mistake them for food and eat them.",
        "People directly drink ocean water containing cosmetics.",
        "Fishermen use microplastics to catch larger fish.",
        "They dissolve completely into harmless minerals."
      ],
      answer: "Marine animals mistake them for food and eat them.",
      explanation: "本文第3文に 'Because marine animals often mistake these particles for food, microplastics enter the food chain...' と明記されています。"
    }
  ]
};
