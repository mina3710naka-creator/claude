# データパックメーカー(試作)

トリガー × 効果を選ぶだけで Minecraft Java 版のデータパック(zip)を作るサイト。
`index.html` をブラウザで開くだけで動作(サーバー・ビルド不要)。

- `generator.js` … 生成ロジック(Node でも動く)。トリガー/効果は `TRIGGERS` / `EFFECTS` に追加するだけで増やせる
- 対象: Java 版 26.3(data pack version 121 — リリース前の値なので UI で変更可。未検証)
- 掘る/ジャンプ/死ぬ → 統計(scoreboard)、置く/倒す/ダメージ → 進捗(advancement)で検知
