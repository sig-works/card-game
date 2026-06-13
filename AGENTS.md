# AGENTS.md

## 基本方針

- 応答は日本語で簡潔にする。
- 作業完了時は変更内容と確認結果を要約し、英語の Conventional Commits 形式のコミットメッセージ案を出す。
- 既存設計に沿って局所的に変更し、不要な依存追加、大規模リファクタリング、生成物の編集を避ける。
- 未コミット変更を前提に差分を確認し、自分が作成していない変更を戻さない。
- 実装、テスト、README、`docs/` の記述を同じ変更内で一致させる。

## プロジェクト概要

CARD GAME は Vite、React、TypeScript、Phaser で構成するシングルページのローグライクカードゲーム。

- 必須 Node.js: `22.12.0` 以上
- パッケージ管理: npm
- Windows PowerShell では `npm.cmd` を優先する
- デプロイ先: GitHub Pages
- テスト: Node.js 標準テストランナー

主要コマンド:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

依存が揃っている通常作業では `npm.cmd install` を繰り返さない。`package.json` または lockfile を変更した場合だけ依存関係を再確認する。

## 正本と責務

- `src/CardGameApp.tsx`: 画面遷移、入力、React state、セーブ連携、React UI
- `src/core/battle.ts`: 戦闘ルール、カード効果、敵行動、勝敗判定
- `src/core/run.ts`: ラン開始、マップ進行、報酬、ショップ、休憩、遺物抽選
- `src/data/`: カード、敵、マップ、イベント、遺物の定義
- `src/save/storage.ts`: セーブ型、保存キー、バージョン、読み込み検証
- `src/random/seeded.ts`: 再現可能な乱数処理
- `src/phaser/`: 戦闘描画、演出、React との型付きイベント連携
- `src/card-game.css`: ゲーム固有 UI
- `src/global.css`: ページ全体の最小限のグローバルスタイル
- `public/`: 配信する画像とアイコン
- `src/tests/`: 純粋ロジックと境界処理の回帰テスト

React state と `CardGameSave` をゲーム状態の正本とする。Phaser は読み取り専用スナップショットを描画し、敵選択だけをイベントで React に返す。戦闘計算、乱数、セーブ更新を Phaser Scene に入れない。

## 実装ルール

- 戦闘仕様の変更は `src/core/battle.ts`、ラン進行の変更は `src/core/run.ts` に置き、UI コンポーネントへ計算を重複させない。
- カード、敵、イベント、遺物、マップの追加・調整は `src/data/` を正本にする。
- 乱数を使うゲーム処理は `Math.random()` ではなく、既存のシード付き乱数を使う。
- 状態を直接破壊する既存ロジックへ手を入れる場合は、呼び出し側が参照共有に依存していないか確認する。
- React と Phaser の連携は `src/phaser/gameEvents.ts` と `src/phaser/types/phaserEvents.ts` の型を通す。
- Phaser のアセット追加時は `BootScene.ts` のロード定義と `BattleScene.ts` の対応表を揃える。
- アセット URL は `src/asset-registry.ts` と `src/phaser/assetUrls.ts` を使い、ルート固定 URL を書かない。
- セーブ構造を変更する場合は `CARD_GAME_SAVE_VERSION`、`parseCardGameSave`、初期状態、テストを同時に更新する。意図しない既存セーブ破棄を避ける。
- UI 操作はキーボード、タッチ、マウスを考慮し、ボタンの無効状態、ラベル、フォーカス可能性を維持する。
- 演出追加時は `prefers-reduced-motion` とゲーム内の演出軽減設定を尊重する。
- 効果音は初期OFFを維持し、ユーザー操作後だけ再生する。

## アセットとスタイル

- キャラクター画像規約は `docs/character-image-manual.md` を正本とする。
- 背景は WebP、透過キャラクターは PNG を基本とする。
- 既存の命名規則 `{character-id}-{state}.png` と `valkyrie-card-{card-id}.png` に従う。
- UI変更は既存の暗色、シアン、紫を基調とした視認性を保ち、戦闘空間を HUD で過度に隠さない。
- デスクトップだけで完結させず、390px前後のモバイル幅、横スクロール手札、44px程度の操作領域を確認する。

## 変更別の確認

最低限:

```powershell
npm.cmd test
npm.cmd run build
```

- `src/core/`、`src/data/`、`src/save/` を変更: 対応するテストを追加・更新して上記2コマンドを実行する。
- `src/phaser/`、アセット URL、`public/` を変更: 上記に加えてルート `/` とリポジトリ base path の URL を確認する。
- UI、CSS、Phaser 描画を変更: 上記に加えて `docs/ui-test-checklist.md` に沿ってデスクトップとモバイルを手動確認する。
- `package.json`、Vite、GitHub Actions を変更: `npm.cmd run build` と `.github/workflows/deploy.yml` の Node バージョン、実行コマンド、`dist` 配信を照合する。
- ドキュメントのみを変更: 実装、`package.json`、workflow を参照し、存在しないコマンドやパスを書かない。

確認できなかった項目は、完了報告で理由と未確認範囲を明記する。

## ドキュメント更新

- 利用者向けのセットアップ、実行、配信方法はルート `README.md` に置く。
- 開発者向けの入口と責務は `docs/README.md` に置く。
- ゲーム仕様と現在の実装状況は `docs/card-game-implementation-plan.md` に置く。
- Phaser の責務とデータフローは `docs/phaser-battle-layer-plan.md` に置く。
- 画像追加・差し替え時は `docs/game-asset-requirements.md` と `docs/character-image-manual.md` を確認する。
- UI仕様を変えた場合は `docs/ui-test-checklist.md` も更新する。
- 将来計画と実装済み仕様を混同せず、未実装項目は「候補」または「今後」と明記する。

## 編集禁止・注意対象

- `node_modules/`
- `dist/`
- `*.tsbuildinfo`
- ユーザーが作業中の無関係な未コミット変更

生成物の問題は元の TypeScript、CSS、設定、アセットを修正して解決する。
