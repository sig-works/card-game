# VOID DECK アセット要件

運用全体は `docs/void-deck/README.md`、キャラクター画像の状態別差し替え規約は `docs/void-deck/character-image-manual.md` を参照する。

## 流用済み

- 背景: `images/backgrounds/celestial-ruins.webp`
- プレイヤー: `images/player/valkyrie.png`
- 通常敵: `images/enemies/imp.png`
- 術師系敵: `images/enemies/demon-sorceress.png`
- 戦士・強敵: `images/enemies/demon-warrior.png`
- ボス: `images/enemies/dragon-demon-boss.png`
- 敵シンボル: `icons/enemy-sigil.svg`

## 現在の代替表現

- カード画像: CSS背景とカード種別シンボル
- 攻撃、防御、状態異常、ターン開始: Phaser Graphics
- 効果音: Web Audio の短い生成音
- マップノード: テキストとCSS

## 今後追加する場合の優先順

1. カード種別アイコン 4種とレア枠
2. 斬撃、衝撃、エネルギー弾、シールドの透過 WebP
3. マップノード用アイコン 7種
4. UI決定、攻撃、防御、報酬用の短い効果音
5. 低容量のループBGM

画像は GitHub Pages の転送量を考慮し、背景は WebP、透過素材は WebP または PNG を使う。
