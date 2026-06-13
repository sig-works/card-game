# CARD GAME 開発ドキュメント

CARD GAME は独立したカードバトルゲームです。React でゲーム進行と HUD を管理し、Phaser で戦闘背景、キャラクター、攻撃演出を描画します。

## 入口

- ページ: `/`
- React UI: `src/CardGameApp.tsx`
- 戦闘ロジック: `src/core/`
- データ: `src/data/`
- Phaser 戦闘表示: `src/phaser/`
- アセット: `public/`
- セーブ: `src/save/storage.ts`
- デプロイ: `.github/workflows/deploy.yml`

## 現在の画面構成

- タイトル: ラン開始、続きから、効果音切替。
- 準備フェーズ: 拠点マップから休憩、カードショップ、通常敵3体、ボスを選ぶ。
- 戦闘: Phaser Canvas に戦闘空間、React DOM にステータス、手札、操作UIを表示。
- 報酬、休憩、ショップ、勝利、敗北: 準備フェーズまたは戦闘フェーズ上のオーバーレイ。

通常敵は個別レベルを持ち、勝利した敵だけが1レベル上がります。通常敵3体を各1回撃破するとボスが解放されます。イベント、遺物、カード削除、休憩でのカード強化は現行進行から利用しません。

## アセット方針

React 側のアセット URL は `src/asset-registry.ts`、Phaser ローダー内の結合は `src/phaser/assetUrls.ts` を使います。GitHub Pages の base path を壊さないため、React や Phaser から `/images/...` のようなルート固定パスを書かないでください。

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
- React state と `CardGameSave` をゲーム状態の正本とし、Phaser は読み取り専用スナップショットを描画する。
- React と Phaser の連携は `phaser/gameEvents.ts` の型付きイベントを使う。
- セーブ形式を変える場合は `CARD_GAME_SAVE_VERSION` とパーサー、テストを同時に更新する。
- `dist/`、`node_modules/`、`*.tsbuildinfo` は生成物なので直接編集しない。

## 確認コマンド

```bash
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

`npm.cmd run preview` はブラウザでの手動確認が必要な場合に使います。通常の変更では `npm.cmd test` と `npm.cmd run build` を最低限実行します。

## 関連ドキュメント

- [実装状況と設計](./card-game-implementation-plan.md)
- [Phaser 戦闘レイヤー設計](./phaser-battle-layer-plan.md)
- [アセット要件](./game-asset-requirements.md)
- [キャラクター画像マニュアル](./character-image-manual.md)
- [UI 確認項目](./ui-test-checklist.md)
