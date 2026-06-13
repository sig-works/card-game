# CARD GAME 実装状況と設計

## 現在の構成

CARD GAME は Vite、React、TypeScript、Phaser で構成する独立したシングルページゲームです。

- `src/CardGameApp.tsx`: 画面遷移、入力、React state、セーブ連携
- `src/components/preparation/`: 準備フェーズ、拠点マップ、詳細、モーダル
- `src/core/battle.ts`: ドロー、カード効果、敵行動、レベル補正、勝敗判定
- `src/core/run.ts`: 準備サイクル、報酬、ショップ、休憩、ボス解放
- `src/data/`: カード、敵、旧進行データ
- `src/phaser/`: 戦闘描画、状態別画像、演出、React とのイベント連携
- `src/random/seeded.ts`: 決定的な乱数処理
- `src/save/storage.ts`: `localStorage` セーブの検証
- `src/tests/`: 純粋ロジック、イベントバス、アセット URL のテスト

React state と `CardGameSave` がゲーム状態の正本です。Phaser は読み取り専用スナップショットを描画し、敵選択だけを型付きイベントで React へ返します。

## 画面と進行

トップレベル画面はタイトル、準備フェーズ、戦闘フェーズの3種類です。報酬、ショップ、休憩確認、勝利、敗北はオーバーレイとして表示します。

- 準備フェーズには小悪魔、魔術師、魔戦士、竜魔王、休憩、ショップを常時表示する。
- 通常敵は何度でも再戦でき、勝利した敵だけレベルが1上がる。
- 通常敵3体を各1回撃破するとボスが解放される。
- ボスはレベル1固定で、撃破するとランを完了する。
- 敗北時は敵レベルを上げない。
- 通常戦の勝利報酬は22ゴールドとカード3枚から1枚。
- 休憩は1ラン1回だけ利用でき、最大HPまで全回復する。
- ショップは準備フェーズごとに1回だけ入店でき、カード3枚だけを販売する。
- 戦闘勝利後に次の準備フェーズへ移ると、ショップ商品を再抽選する。
- イベント、遺物、カード削除、休憩でのカード強化は現行進行から到達できない。

## 敵レベル

通常敵レベルは個別に保存します。

```ts
const levelOffset = enemyLevel - 1;
const scaledMaxHp = Math.round(baseMaxHp * (1 + levelOffset * 0.15));
const attackBonus = Math.floor(levelOffset / 2);
```

補正は `src/core/battle.ts` の `getScaledEnemyStats` を戦闘生成と準備フェーズ詳細から共通利用します。状態異常値と行動パターンはレベルで変更しません。

## セーブ

セーブ形式はバージョン3です。敵個別レベル、通常敵撃破状況、休憩利用状況、準備サイクル、ショップ訪問サイクルと商品状態を保存します。

バージョン2以前の旧マップ形式と破損データは読み込まず、新規ランとして扱います。一時的な準備ノード選択はUIローカルstateとし、保存しません。

## 表示責務

- 準備フェーズは React DOM と CSS で描画する。
- 戦闘空間と短い演出だけを Phaser で描画する。
- アセット URL は `src/asset-registry.ts` と `src/phaser/assetUrls.ts` を使う。
- 効果音は初期OFFで、ユーザー操作後だけ Web Audio で再生する。
- ノードは `button` で実装し、状態ラベル、フォーカスリング、44px以上の操作領域を維持する。
- `prefers-reduced-motion` とゲーム内の演出軽減設定を尊重する。

## 今後の改善候補

- ラン全体の勝率に基づく敵HP、報酬、ショップ価格の調整
- 準備フェーズ専用の背景、休憩、ショップ、封印アイコン
- 未対応カードの専用アクション画像と演出差分
- 実機スマートフォンでのタップ感と縦方向の情報密度確認

## 確認

```bash
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

UIまたは Phaser を変更した場合は `docs/ui-test-checklist.md` に沿ってデスクトップと390px前後のモバイル幅を確認します。
