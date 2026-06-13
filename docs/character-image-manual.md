# VOID DECK キャラクター画像マニュアル

外部制作したキャラクター画像を、攻撃、特殊攻撃、被弾、低体力などの状態別に差し替えるための規約です。現行コードのフラットなファイル配置に合わせ、既存アセットを壊さず増やせる命名にします。

## 保存場所

```text
public/images/player/
public/images/enemies/
```

プレイヤーは `player/`、敵は `enemies/` に置きます。Phaser で使う画像は `BootScene.ts` にロード定義を追加し、`BattleScene.ts` で状態に応じて表示を切り替えます。

## 対応形式

推奨:

- `.png`: 透過キャラクター画像。立ち絵、攻撃、被弾などに使う。
- `.webp`: 背景や大きいUI画像。透過キャラクターには原則使わない。
- `.svg`: アイコン、簡単なシンボル、装飾。

キャラクター画像は透明背景のPNGを標準にします。背景、影、床、文字、ウォーターマークは入れないでください。

## 透過処理の必須条件

外部制作や画像生成を依頼するときは、生成だけで終わらせず、背景除去まで含めて依頼します。

必須の納品条件:

- 最終納品はアルファチャンネル付きの透明PNG。
- 緑背景、白背景、黒背景、チェッカー背景のまま納品しない。
- `#00ff00` などのクロマキー背景で生成した場合は、背景色を完全に透過してから納品する。
- 髪、布、武器先端、発光部分の縁に背景色のフリンジを残さない。
- 透過確認用の背景を敷いたプレビュー画像ではなく、実ファイル自体を透明にする。

外部制作依頼に必ず入れる文:

```text
最終成果物は背景透過処理まで実施したアルファ付きPNGで納品してください。
生成途中でクロマキー背景を使う場合でも、納品ファイルには背景色を残さないでください。
透明背景の実ファイルであることを、黒背景と白背景の両方で確認してください。
```

クロマキーで作る場合の作業手順:

1. 完全な単色背景 `#00ff00` で生成する。
2. 背景、床、影、反射、グラデーションを入れない。
3. 生成後に背景色をアルファへ変換する。
4. 透明PNGとして保存する。
5. 黒背景と白背景の両方に重ね、縁の緑残りを確認する。
6. 問題なければゲーム用ファイル名で納品する。

## 推奨サイズ

| 用途 | 推奨キャンバス | 備考 |
| --- | ---: | --- |
| 通常立ち絵 | `1024x1024` | 全身、中央寄せ、上下左右に余白 |
| 攻撃・特殊攻撃 | `1536x1024` | 武器やエフェクトが横に伸びる想定 |
| ボス | `1536x1536` | 翼、尻尾、大型武器を含める |
| UI・背景 | `1920x1080` 以上 | `.webp` 推奨 |

実装側では高さ基準で拡縮します。画像ごとの人物サイズが大きく違うと、ゲーム内で表示サイズが揃わなくなります。

生成時の人物サイズ目安:

- 通常立ち絵は、頭頂から足先までがキャンバス高の `70%〜82%` に収まるようにする。
- 攻撃、特殊攻撃、被弾、低体力は、元画像の胴体サイズを維持する。キャラクター本体を拡大しない。
- 横長キャンバスでは、余った横幅は武器、布、エフェクト、余白に使う。人物本体を横幅いっぱいに拡大しない。
- 参照画像を使う場合は、頭、胴体、足の大きさを元画像と同程度に保つ。

## 余白とアンカー

- 足元はキャンバス下端から `8%〜14%` 程度空ける。
- 頭、翼、武器先端は切らない。
- 通常立ち絵は体の中心をキャンバス中央付近に置く。
- 攻撃画像は胴体位置を通常立ち絵に近づけ、武器だけ攻撃方向へ伸ばす。
- プレイヤーは右向き、敵は左向きを基本にする。
- 影や接地エフェクトはゲーム側で付けるため、画像には含めない。

## ファイル名

基本形:

```text
{character-id}.png
{character-id}-{state}.png
```

例:

```text
public/images/player/valkyrie.png
public/images/player/valkyrie-attack.png
public/images/player/valkyrie-special.png
public/images/player/valkyrie-hit.png
public/images/player/valkyrie-low-hp.png
public/images/player/valkyrie-card-{card-id}.png
public/images/player/valkyrie-card-forked-needle-1.png
public/images/player/valkyrie-card-forked-needle-2.png

public/images/enemies/demon-warrior.png
public/images/enemies/demon-warrior-attack.png
public/images/enemies/demon-warrior-special.png
public/images/enemies/demon-warrior-hit.png
public/images/enemies/demon-warrior-low-hp.png
```

状態名:

| state | 用途 |
| --- | --- |
| なし | 通常立ち絵 |
| `attack` | 通常攻撃 |
| `special` | 強攻撃、魔法、特殊行動 |
| `hit` | 被弾 |
| `low-hp` | 低体力 |
| `defend` | 防御、ブロック |
| `defeated` | 撃破、敗北 |

## 現在の実装済み画像

| キャラクター | 通常 | 攻撃 | 特殊 | 被弾 | 低体力 |
| --- | --- | --- | --- | --- | --- |
| プレイヤー | `valkyrie.png` | `valkyrie-attack.png` | `valkyrie-special.png` | `valkyrie-hit.png` | `valkyrie-low-hp.png` |
| 魔戦士系 | `demon-warrior.png` | `demon-warrior-attack.png` | `demon-warrior-special.png` | `demon-warrior-hit.png` | `demon-warrior-low-hp.png` |
| 術師系 | `demon-sorceress.png` | `demon-sorceress-attack.png` | `demon-sorceress-special.png` | `demon-sorceress-hit.png` | `demon-sorceress-low-hp.png` |
| 小悪魔系 | `imp.png` | `imp-attack.png` | `imp-special.png` | `imp-hit.png` | `imp-low-hp.png` |
| ボス | `dragon-demon-boss.png` | `dragon-demon-boss-attack.png` | `dragon-demon-boss-special.png` | `dragon-demon-boss-hit.png` | `dragon-demon-boss-low-hp.png` |

プレイヤーのカード専用アクションは `valkyrie-card-{card-id}.png` で管理します。連続攻撃など段ごとの絵が必要な場合は `valkyrie-card-{card-id}-1.png`、`valkyrie-card-{card-id}-2.png` のように番号を付けます。

未作成の状態画像がある場合は、通常立ち絵とTweenモーションで代替します。

## 追加時の作業手順

1. 画像を規約どおりのファイル名で `public/images/...` に置く。
2. `src/phaser/scenes/BootScene.ts` に `this.load.image(...)` を追加する。
3. `src/phaser/scenes/BattleScene.ts` の状態別テクスチャ対応表に追加する。
4. PCとスマホで表示サイズ、足元、HUDとの重なりを確認する。
5. `npm.cmd test` と `npm.cmd run build` を実行する。

## 実装で使う状態切替の考え方

今後の理想形は、キャラクターごとに次の状態を持たせることです。

```ts
type CharacterVisualState =
  | 'idle'
  | 'attack'
  | 'special'
  | 'hit'
  | 'low-hp'
  | 'defend'
  | 'defeated';
```

切替優先度:

1. `defeated`
2. `hit`
3. `attack` / `special` / `defend`
4. `low-hp`
5. `idle`

低体力判定は `hp / maxHp <= 0.3` を目安にします。攻撃や被弾の一時表示が終わったら、低体力なら `low-hp`、それ以外なら `idle` に戻します。

## 画像生成プロンプトテンプレート

以下のテンプレートは、生成AIで「透過前のクロマキー素材」を作るための指示です。生成AIには背景除去まで求めず、出力後に別工程で `#00ff00` を透過してください。

### 通常立ち絵

```text
Use case: stylized-concept
Asset type: chroma-key 2D browser-game character sprite
Canvas size: 1024x1024
Primary request: [character-id] の通常立ち絵を作成する。
Subject: [外見、種族、装備、武器、表情]
Style/medium: high-detail dark fantasy game character illustration, crisp polished painted sprite
Composition/framing: full body, centered, standing idle pose, all weapons and costume details visible, generous padding
Character scale: 頭頂から足先までをキャンバス高の70%〜82%に収める。人物をキャンバスいっぱいに拡大しない。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background for background removal, one uniform color with no shadows, gradients, texture, reflections, floor plane, or lighting variation
Lighting/mood: dramatic rim light, dark fantasy, readable silhouette
Constraints: 背景、床、接地影、文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

### 攻撃

```text
Use case: precise-object-edit
Asset type: chroma-key 2D browser-game attack sprite
Canvas size: 1536x1024
Input image: 通常立ち絵を編集対象として使う。
Primary request: 同じキャラクターの攻撃ポーズを作成する。
Subject: 通常立ち絵の顔、体格、装備、配色、武器、シルエットを保持する。
Action: [プレイヤーなら右方向 / 敵なら左方向]へ向かって武器を振る、突く、または魔法を放つ瞬間。
Style/medium: original image style preserved, high-detail dark fantasy game sprite
Composition/framing: full body, weapon and effect fully visible, landscape canvas if weapon extends horizontally, generous padding
Character scale: 元画像と同じ人物サイズを維持する。胴体、頭、足の大きさを拡大しない。横長キャンバスの余白は武器の伸び、布、軌跡、余白に使う。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background, no shadows, no gradients, no floor
Constraints: ポーズだけ変更。キャラクターデザインを変えない。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

### 特殊攻撃

```text
Use case: precise-object-edit
Asset type: chroma-key 2D browser-game special attack sprite
Canvas size: 1536x1024
Input image: 通常立ち絵を編集対象として使う。
Primary request: 同じキャラクターの特殊攻撃ポーズを作成する。
Action: [例: 赤黒い魔力を剣に集めて大きく振り抜く / 雷の槍を構える / 魔法陣から弾を放つ]
Visual effect: キャラクターの周囲だけに収まる発光、魔力、軌跡。背景や床は描かない。
Composition/framing: full body, effect included, edges not cropped
Character scale: 元画像と同じ人物サイズを維持する。キャラクター本体を大きくしない。エフェクトは余白内に収める。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background
Constraints: 通常立ち絵の顔、装備、配色を維持。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

### 被弾

```text
Use case: precise-object-edit
Asset type: chroma-key 2D browser-game hit reaction sprite
Canvas size: 1024x1024
Input image: 通常立ち絵を編集対象として使う。
Primary request: 同じキャラクターの被弾リアクションを作成する。
Action: 攻撃を受けて体が少し後ろへ引かれ、防御姿勢または苦痛の表情になる。
Style/medium: original image style preserved
Composition/framing: full body, centered, readable silhouette
Character scale: 元画像と同じ人物サイズを維持する。頭頂から足先までをキャンバス高の70%〜82%に収める。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background
Constraints: 過度な流血なし。キャラクターデザインを変えない。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

### 低体力

```text
Use case: precise-object-edit
Asset type: chroma-key 2D browser-game low HP sprite
Canvas size: 1024x1024
Input image: 通常立ち絵を編集対象として使う。
Primary request: 同じキャラクターの低体力状態を作成する。
Action: 姿勢が少し崩れ、武器を支えにして耐えている。まだ戦闘可能。
Style/medium: original image style preserved
Composition/framing: full body, centered, all equipment visible
Character scale: 元画像と同じ人物サイズを維持する。頭頂から足先までをキャンバス高の70%〜82%に収める。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background
Constraints: 装備破壊は控えめ。過度な傷や流血なし。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

## 納品チェックリスト

- 透明PNGになっている。
- アルファチャンネル付きで、背景色が実ファイルに残っていない。
- 規定キャンバスサイズに近く、人物本体が極端に大きくなっていない。
- 余白があり、武器や翼が切れていない。
- 黒背景と白背景の両方で、背景色やフリンジが残っていない。
- 通常、攻撃、被弾、低体力で同じキャラクターに見える。
- プレイヤーは右向き、敵は左向き。
- 画像内に文字、ロゴ、ウォーターマークがない。
- PCとスマホでHUDやカードに干渉しない。
