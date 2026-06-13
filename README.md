# VOID DECK

敵の行動予告を読み、デッキを育てて虚無を封鎖するローグライクカードゲームです。

React でゲーム進行と HUD を管理し、Phaser で戦闘背景、キャラクター、攻撃演出を描画します。AI Compass から独立したゲーム専用プロジェクトです。

## 技術構成

- Vite
- React
- TypeScript
- Phaser
- Node.js 標準テストランナー

## 開発

```sh
npm install
npm run dev
```

## 確認

```sh
npm test
npm run build
npm run preview
```

## ディレクトリ

```text
src/
├── core/       戦闘とラン進行
├── data/       カード、敵、イベント、遺物
├── phaser/     戦闘描画と演出
├── random/     シード付き乱数
├── save/       localStorage セーブ
└── tests/      ロジックテスト
public/
├── images/     背景、キャラクター、カード、UI
├── icons/
└── audio/
```

アセット URL は `src/asset-registry.ts` で組み立てます。GitHub Pages のリポジトリ配下へ公開する場合も `import.meta.env.BASE_URL` を通すため、ルート固定パスは使用しません。

## GitHub Pages

`.github/workflows/deploy.yml` が `main` への push または手動実行でテストとビルドを行い、GitHub Pages へデプロイします。GitHub リポジトリ側の Pages Source は `GitHub Actions` を選択してください。

画像の制作・差し替え規約は [docs/character-image-manual.md](docs/character-image-manual.md) を参照してください。
