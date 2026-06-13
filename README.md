# CARD GAME

敵の行動予告を読み、デッキを育てて虚無を封鎖するローグライクカードゲームです。

React でゲーム進行と HUD を管理し、Phaser で戦闘背景、キャラクター、攻撃演出を描画します。AI Compass から独立したゲーム専用プロジェクトです。

## 技術構成

- Vite 7
- React 19
- TypeScript 5
- Phaser 4
- Node.js 22.12.0 以上
- Node.js 標準テストランナー

## 開発

```sh
npm install
npm run dev
```

Windows PowerShell では、必要に応じて `npm` を `npm.cmd` に読み替えてください。

## 確認

```sh
npm test
npm run build
npm run preview
```

## ディレクトリ

```text
src/
├── components/ 準備フェーズなどの React UI
├── core/       戦闘とラン進行の純粋ロジック
├── data/       カード、敵、旧進行データ
├── phaser/     戦闘描画、演出、イベント連携
├── random/     シード付き乱数
├── save/       localStorage セーブ
└── tests/      ロジックと境界処理のテスト
public/
├── images/     背景、キャラクター、カード、UI
└── icons/
```

アセット URL は `src/asset-registry.ts` と `src/phaser/assetUrls.ts` で組み立てます。GitHub Pages のリポジトリ配下へ公開する場合も `import.meta.env.BASE_URL` を通すため、ルート固定パスは使用しません。

ゲームは拠点マップ型の準備フェーズ、再戦可能な通常敵3体、封印解除後のボス戦、1ラン1回の全回復、準備フェーズごとに更新されるカードショップ、カード報酬、ランの自動保存を実装しています。セーブはブラウザの `localStorage` に保存され、互換性のない旧形式や破損データは読み込みません。

## GitHub Pages

`.github/workflows/deploy.yml` が `main` への push または手動実行でテストとビルドを行い、GitHub Pages へデプロイします。初回実行前に GitHub の `Settings > Pages > Build and deployment > Source` で `GitHub Actions` を選択してください。未設定の場合、`actions/configure-pages` が `Get Pages site failed: Not Found` で失敗します。

開発資料は [docs/README.md](docs/README.md)、画像の制作・差し替え規約は [docs/character-image-manual.md](docs/character-image-manual.md) を参照してください。
