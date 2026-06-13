# VOID DECK README

VOID DECK は独立したカードバトルゲームです。React でゲーム進行と HUD を管理し、Phaser で戦闘背景、キャラクター、攻撃演出を描画します。

## 入口

- ページ: `/`
- React UI: `src/CardGameApp.tsx`
- 戦闘ロジック: `src/core/`
- データ: `src/data/`
- Phaser 戦闘表示: `src/phaser/`
- アセット: `public/`

## 現在の画面構成

- タイトル: ラン開始、続きから、効果音切替。
- マップ: 次に進むノードを選ぶ。
- 戦闘: Canvas 上にキャラクター、ステータス、手札、ターン終了を表示。
- 報酬: カード報酬とゴールド、遺物報酬。
- イベント、休憩、ショップ: ラン中の分岐画面。
- 勝利、敗北: ラン終了画面。

## アセット方針

アセット URL は `src/asset-registry.ts` 経由で組み立てます。GitHub Pages の base path を壊さないため、React や Phaser からルート固定パスを書かないでください。

主要アセット:

- 背景: `public/images/backgrounds/celestial-ruins.webp`
- プレイヤー通常: `public/images/player/valkyrie.png`
- プレイヤー攻撃: `public/images/player/valkyrie-attack.png`
- プレイヤー特殊: `public/images/player/valkyrie-special.png`
- プレイヤー被弾: `public/images/player/valkyrie-hit.png`
- プレイヤー低体力: `public/images/player/valkyrie-low-hp.png`
- プレイヤーカードアクション: `public/images/player/valkyrie-card-*.png`
- 敵通常: `public/images/enemies/*.png`
- 敵攻撃: `public/images/enemies/*-attack.png`
- 敵特殊: `public/images/enemies/*-special.png`
- 敵被弾: `public/images/enemies/*-hit.png`
- 敵低体力: `public/images/enemies/*-low-hp.png`
- UI: `public/images/ui/`

キャラクター画像の制作・差し替え規約は [character-image-manual.md](./character-image-manual.md) を参照してください。

## 実装メモ

- UI はゲーム専用 CSS `src/card-game.css` に閉じる。
- デッキ、敵、イベント、遺物の定義は `data/` に置く。
- 戦闘の結果判定は `core/battle.ts` に置き、表示演出は Phaser 側に寄せる。
- Phaser のロード対象は `phaser/scenes/BootScene.ts` に追加する。
- 画像の状態別切替は `phaser/scenes/BattleScene.ts` で扱う。

## 確認コマンド

```bash
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

## 関連ドキュメント

- `docs/card-game-implementation-plan.md`
- `docs/phaser-battle-layer-plan.md`
- `docs/game-asset-requirements.md`
- `docs/ui-test-checklist.md`
