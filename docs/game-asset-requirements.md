# CARD GAME アセット要件

運用全体は `docs/README.md`、キャラクター画像の状態別差し替え規約は `docs/character-image-manual.md` を参照する。

## 流用済み

- 背景: `public/images/backgrounds/celestial-ruins.webp`
- タイトル背景: `public/images/backgrounds/title-citadel.webp`
- プレイヤー: `public/images/player/valkyrie.png`
- プレイヤー状態・カード別画像: `public/images/player/valkyrie-*.png`
- 通常敵: `public/images/enemies/imp*.png`
- 術師系敵: `public/images/enemies/demon-sorceress*.png`
- 戦士・強敵: `public/images/enemies/demon-warrior*.png`
- ボス: `public/images/enemies/dragon-demon-boss*.png`
- 敵シンボル: `public/icons/enemy-sigil.svg`

## 現在の代替表現

- 攻撃、防御、状態異常、ターン開始: Phaser Graphics
- 効果音: Web Audio の短い生成音
- マップノードとカード枠: テキスト、アイコン、CSS

プレイヤーのカード使用時は `valkyrie-card-{card-id}.png` を使用します。専用画像がないカードや敵は、通常画像と Phaser の Tween・Graphics を組み合わせて表示します。

## 今後追加する場合の優先順

1. 未作成カードの専用アクション画像
2. 斬撃、衝撃、エネルギー弾、シールドの透過素材
3. マップノード用アイコン
4. UI決定、攻撃、防御、報酬用の短い効果音
5. 低容量のループBGM

画像は GitHub Pages の転送量を考慮し、背景は WebP、透過キャラクターは PNG、その他の透過素材は WebP または PNG を使う。追加後は `BootScene.ts` のロード定義、`BattleScene.ts` の対応表、関連ドキュメントを同時に更新する。
