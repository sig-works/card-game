# VOID DECK Phaser 戦闘演出レイヤー導入計画

> この文書は AI Compass 内で Phaser を導入した時点の設計記録です。現在のパスと確認コマンドはルートの `README.md` を参照してください。

## 調査結果

1. ゲーム画面構成
   - `/games/void-deck/` は `src/pages/games/void-deck.astro` から `CardGameApp` を `client:load` で読み込む React Island。
   - タイトル、マップ、戦闘、報酬、イベント、休憩、ショップ、勝敗画面を `CardGameApp.tsx` 内で切り替える。
   - Phaser の対象は `BattleScreen` 内の背景、キャラクター、戦闘演出とし、操作 UI は React DOM を維持する。

2. `BattleScreen` の責務
   - プレイヤー HP、ブロック、エネルギー、状態異常を表示する。
   - 敵 HP、次回行動、状態異常、対象選択を表示する。
   - 手札、山札、捨て札、廃棄札、ターン終了、戦闘ログを表示する。
   - Phaser Canvas は背景、プレイヤー、敵、対象選択、攻撃・防御・状態異常・ターン開始の短い演出を扱う。
   - React 側は HP、ブロック、エネルギー、敵意図、手札、山札・捨札、ターン終了、ログ、設定と状態更新処理を扱う。

3. 状態管理
   - 現在の実装には Zustand 依存や Store はなく、`CardGameApp` の React `useState` と `VoidDeckSave` が状態の正本。
   - 今回は状態管理の大規模移行を行わず、既存 React state を正本として維持する。
   - Phaser は型付きイベントと読み取り専用スナップショットだけを受け取り、React state やセーブデータを直接更新しない。

4. カード使用処理
   - `CardGameApp.tsx` の `playHandCard` が `core/battle.ts` の `playCard` を呼び、成功後に `transitionBattle` へ結果を渡す。
   - 演出イベントは `playCard` の前後状態を比較し、ロジック処理成功後に発火する。

5. ダメージ、防御、状態異常
   - `core/battle.ts` の `applyDamage` が脆弱、ブロック、HP 減少を計算する。
   - `applyCardEffect` がカードのダメージ、防御、状態異常を処理する。
   - `enemyAct` と `endPlayerTurn` が敵行動、プレイヤー被ダメージ、敵・プレイヤー状態異常を処理する。
   - 計算ロジックは変更せず、処理前後の差分から表示イベントを作る。

6. 既存アニメーション
   - Motion ライブラリは未導入。
   - `card-game.css` の hover、短い shell フィードバック、`prefers-reduced-motion` 対応がある。
   - Phaser 側も短い Tween に限定し、OS の reduced motion 設定ではカメラ揺れと反復動作を軽減する。

7. Astro の `site` と `base`
   - `site` は `SITE_URL` または GitHub Pages の owner URL。
   - `base` は `BASE_PATH` またはリポジトリ名から決まる。
   - Phaser のアセット URL は既存 `voidDeckAssetUrl` を使い、`import.meta.env.BASE_URL` を経由する。

8. GitHub Actions
   - Node 22.12.0 で `npm ci`、`npm run build`、`npm run check:site` を実行する。
   - ビルド時に `BASE_PATH=/${repository}` が設定される。

9. テスト
   - `npm run test:card-game` は Node.js 標準テストで純粋戦闘ロジック、セーブ解析、マップ、経済を確認する。
   - Phaser はブラウザ描画層のため、既存ロジックテストを維持し、Astro build と実画面で初期化・破棄・リサイズを確認する。

10. 既存アセット
    - `public/games/void-deck/images/void-core.svg`
    - `public/games/void-deck/icons/enemy-sigil.svg`
    - `public/games/void-deck/images/backgrounds/celestial-ruins.webp`
    - `public/games/void-deck/images/player/valkyrie.png`
    - `public/games/void-deck/images/enemies/*.png`
    - エフェクトは Phaser Graphics、カード図柄は CSS と文字シンボルで軽量に表現する。

## 導入計画

1. Phaser 4 を依存へ追加する。
2. `phaser/` 配下に型付きイベントバス、React ラッパー、Boot/Battle Scene、効果モジュールを追加する。
3. Phaser は `useEffect` 内の dynamic import でブラウザ側だけ初期化する。
4. `ResizeObserver` で親要素へ追従し、アンマウント時に購読解除と `game.destroy(true)` を行う。
5. 既存 SVG を読み込み、未配置の背景・プレイヤー・敵・エフェクトは Phaser Graphics で生成する。
6. `BattleScreen` に Canvas と React HUD を重ね、キャラクター表示と情報表示を分離する。
7. Phaser からの敵選択要求だけを型付きイベント経由で React の既存処理へ戻す。
8. カード使用と敵ターンの処理後に、戦闘状態の差分から演出イベントを発火する。
9. `prefers-reduced-motion` を Phaser 初期化時に渡し、カメラ揺れと反復 Tween を軽減する。
10. 既存テスト、Astro build、`check:site`、デスクトップ・スマートフォン幅の画面を確認する。

## 非対象

- 戦闘ルール、乱数、カード効果、敵 AI の Phaser Scene への移動
- セーブ形式や保存バージョンの変更
- マップ、報酬、ショップ、休憩、イベント、タイトル画面の Phaser 化
- 画像生成、音声アセット追加、外部 Phaser プラグイン追加
