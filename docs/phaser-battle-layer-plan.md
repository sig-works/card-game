# CARD GAME Phaser 戦闘レイヤー設計

## 責務分離

React はゲーム進行と操作 UI を管理します。

- HP、ブロック、エネルギー、状態異常
- 敵意図、対象選択、手札、山札、捨札
- ターン終了、戦闘ログ、効果音、演出軽減
- 戦闘ロジックの呼び出しとセーブ

Phaser は戦闘空間の描画と短い演出を担当します。

- 背景、プレイヤー、敵
- 通常、攻撃、特殊、被弾、低体力の画像切替
- 攻撃、防御、状態異常、ターン開始、撃破演出
- Canvas 上の敵選択

戦闘結果の計算、乱数、セーブ更新は Phaser に移さず、`src/core/` と React state を正本として維持します。

## データフロー

1. `CardGameApp.tsx` が `core/battle.ts` の純粋関数で戦闘状態を更新する。
2. 更新前後の差分から `GameVisualEvent` を発火する。
3. `PhaserBattleView.tsx` が最新の `BattleVisualSnapshot` をイベントバスへ送る。
4. `BattleScene.ts` がスナップショットと演出イベントを描画する。
5. Canvas 上の敵選択は `enemy-selected` イベントで React へ返す。

`PhaserBattleView.tsx` は dynamic import で Phaser をブラウザ側だけに読み込み、`ResizeObserver` で親要素へ追従します。アンマウント時は購読を解除し、`game.destroy(true)` で Canvas を破棄します。

## アセット

- React 側の基準 URL: `src/asset-registry.ts`
- Phaser ローダー内の URL 結合: `src/phaser/assetUrls.ts`
- ロード定義: `src/phaser/scenes/BootScene.ts`
- 状態別テクスチャ対応: `src/phaser/scenes/BattleScene.ts`

GitHub Pages の base path に対応するため、`/images/...` のようなルート固定 URL や単純な `//` 結合を使わないでください。

## 演出

- 攻撃、防御、状態異常は `src/phaser/effects/` に分離する。
- Tween とカメラ揺れは短時間に限定する。
- 演出軽減時は反復、粒子数、カメラ揺れを抑える。
- 画像がない敵や状態は Graphics または通常画像へフォールバックする。
- Phaser の音声機能は使わず、効果音は React 側の Web Audio に置く。

## 変更時の確認

```bash
npm.cmd test
npm.cmd run build
```

描画変更では `docs/ui-test-checklist.md` に沿ってデスクトップ幅と390px前後を確認し、画面遷移後に Canvas が多重生成されないことも確認します。
