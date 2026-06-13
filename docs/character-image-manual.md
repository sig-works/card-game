# CARD GAME キャラクター画像マニュアル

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

## 通常立ち絵を原本にする

状態別画像は、必ず同じキャラクターの通常立ち絵を入力画像として編集し、通常立ち絵をデザインの唯一の原本とします。文章だけでキャラクターを再生成したり、別画像を参考に描き直したりしないでください。

攻撃、特殊攻撃、被弾、低体力、カード専用アクションで変更してよいのは、原則としてポーズ、表情、布や髪の動き、エフェクトだけです。次の要素は通常立ち絵と一致させます。

- 顔、髪型、体格、肌、角、翼、尻尾などの身体的特徴
- 衣装、鎧、装飾、紋章、配色、素材、左右の配置
- 武器の種類、本数、全長、太さ、穂先、刃、柄、装飾、配色
- 武器を持つ手、利き手、盾や副武器の有無
- 装備の欠損、追加、複製がないこと

原本と矛盾する変更は禁止します。

- 1本の槍を2本に増やさない。
- 槍や剣を短くしたり、別種の武器へ変えたりしない。
- 長い武器を画面へ収めるために縮めず、横長キャンバスと余白で対応する。
- 見えていない手に武器や盾を新しく持たせない。
- 攻撃エフェクトを実体のある追加武器として描かない。
- 左右反転によって利き手、装備位置、紋章の向きを変えない。
- 被弾や低体力でも、指示のない装備破損、部品欠落、衣装変更を行わない。

プレイヤーの `valkyrie.png` を原本にする場合、全状態で原本と同じ1本の槍を維持します。槍の全長、穂先、柄、装飾、持ち手を変えず、攻撃画像ではキャラクターと槍の向き・ポーズだけを変更します。

## 武器種に合う攻撃表現

攻撃ポーズとエフェクトは、原本の武器が実際にどのように攻撃するかに合わせます。見栄えだけを理由に、別の武器種の動作、軌跡、命中表現を流用しないでください。

生成前に、武器ごとの基本動作とエフェクトの方向を決めます。

| 武器種 | 基本動作 | 適した軌跡・エフェクト | 避ける表現 |
| --- | --- | --- | --- |
| 槍・ランス | 突き、踏み込み、直線的な刺突 | 穂先から攻撃方向へ伸びる細い直線、集中した衝撃、貫通表現 | 剣のような幅広い三日月形の斬撃、武器全体を大きく振り回す円弧 |
| 剣 | 斬り下ろし、横薙ぎ、突き | 刃の進行方向に沿う短い円弧、斬撃線 | 槍のように長距離へ伸びる細い貫通線 |
| 斧・大槌 | 振り下ろし、叩きつけ | 重い円弧、着弾点の衝撃波、破片 | 軽く細い連続突き、刃先から伸びるレーザー状の線 |
| 弓・銃 | 射撃 | 発射点から標的へ向かう直線、弾道、着弾光 | 手元を中心とした近接斬撃の円弧 |
| 杖・魔導具 | 詠唱、放射、投射 | 杖先や魔導具から始まる光線、弾、魔法陣 | 武器と無関係な位置から発生する斬撃 |

プレイヤーの主武器は槍です。通常攻撃は右方向への踏み込みと直線的な突きを基本とし、エフェクトは穂先から標的方向へ細く伸ばします。槍を横へ振るカードを明示的に表現する場合でも、柄の回転と穂先の軌道が分かる限定的な払いや薙ぎにし、剣の斬撃に見える独立した三日月形エフェクトは使用しません。

カード固有の動作を作る場合は、カード名や効果だけでポーズを決めず、次の順序で整合性を確認します。

1. 原本の武器種と持ち方を確認する。
2. カード効果を、その武器で実行可能な動作へ置き換える。
3. 武器の穂先、刃、弾道など、力が発生する位置からエフェクトを始める。
4. ポーズ、武器の向き、軌跡、命中方向を同じ運動線上に揃える。
5. 別武器の攻撃に見える場合は採用せず、ポーズまたはエフェクトを作り直す。

生成前に原本から次の固定項目を短く書き出し、プロンプトへ含めてください。

```text
Identity lock:
- Weapon: [種類]、[本数]、[全長と人物との比率]、[穂先・刃・柄・装飾]
- Weapon hand: [右手 / 左手 / 両手]
- Motion profile: [武器に適した基本動作]、[力が進む方向]、[許可する軌跡]
- Equipment: [鎧、盾、副武器、装飾の有無と左右位置]
- Colors and markings: [主要色、紋章、固有模様]
- Never add, remove, duplicate, shorten, lengthen, redesign, or swap equipment.
- Never use a pose or effect associated with a different weapon type.
```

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
- 横長キャンバスでは、余った横幅は原本どおりの長さの武器、布、エフェクト、余白に使う。人物本体や武器を横幅へ合わせて拡大・縮小しない。
- 参照画像を使う場合は、頭、胴体、足の大きさを元画像と同程度に保つ。

## 余白とアンカー

- 足元はキャンバス下端から `8%〜14%` 程度空ける。
- 頭、翼、武器先端は切らない。
- 通常立ち絵は体の中心をキャンバス中央付近に置く。
- 攻撃画像は胴体位置を通常立ち絵に近づけ、武器は原本の全長と形状を維持したまま攻撃方向へ向ける。
- プレイヤーは右向き、敵は左向きを基本にする。
- 左右反転で装備位置や利き手が変わる場合は反転しない。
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

未作成の状態画像がある場合は、通常立ち絵と Tween モーションで代替します。

## 追加時の作業手順

1. 画像を規約どおりのファイル名で `public/images/...` に置く。
2. 通常立ち絵と重ねて、顔、体格、装備、武器の本数・全長・形状・持ち手が一致するか確認する。
3. `src/phaser/scenes/BootScene.ts` に `this.load.image(...)` を追加する。
4. `src/phaser/scenes/BattleScene.ts` の状態別テクスチャ対応表に追加する。
5. PCとスマホで表示サイズ、足元、HUDとの重なりを確認する。
6. `npm.cmd test` と `npm.cmd run build` を実行する。

## 実装で使う状態切替

現在の実装は、キャラクターごとに次の表示状態を使います。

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
Identity lock: 通常立ち絵を唯一の原本とする。武器の種類、本数、全長、太さ、穂先、柄、装飾、持ち手、利き手、盾と副武器の有無を完全に維持する。
Weapon motion: 原本の武器種に適した攻撃方法だけを使う。[武器種]の基本動作を[突き / 斬り / 振り下ろし / 射撃 / 魔法投射]から具体的に指定し、別武器の動作へ置き換えない。
Action: [プレイヤーなら右方向 / 敵なら左方向]へ向かって、指定した武器動作を行う瞬間。
Effect direction: エフェクトは穂先、刃、弾道、魔導具など実際に力が発生する位置から始め、武器の運動方向と一致させる。
Style/medium: original image style preserved, high-detail dark fantasy game sprite
Composition/framing: full body, weapon and effect fully visible, landscape canvas if weapon extends horizontally, generous padding
Character scale: 元画像と同じ人物サイズを維持する。胴体、頭、足の大きさを拡大しない。横長キャンバスの余白は原本どおりの武器、布、軌跡、余白に使う。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background, no shadows, no gradients, no floor
Constraints: ポーズだけ変更。武器や装備を追加、削除、複製、短縮、延長、再設計、別種へ変更しない。1本の武器を2本にしない。エフェクトを追加武器として描かない。別武器に固有の攻撃姿勢や軌跡を使わない。槍の突きには剣のような幅広い三日月形の斬撃エフェクトを使わない。左右反転で利き手や装備位置を変えない。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

### 特殊攻撃

```text
Use case: precise-object-edit
Asset type: chroma-key 2D browser-game special attack sprite
Canvas size: 1536x1024
Input image: 通常立ち絵を編集対象として使う。
Primary request: 同じキャラクターの特殊攻撃ポーズを作成する。
Identity lock: 通常立ち絵を唯一の原本とする。武器の種類、本数、全長、太さ、穂先、柄、装飾、持ち手、利き手、盾と副武器の有無を完全に維持する。
Weapon motion: 原本の武器種に適した動作を維持する。特殊攻撃でも別武器の攻撃方法へ変更しない。
Action: [例: 槍の穂先へ雷を集中させて右方向へ一直線に突く / 剣へ魔力を集めて斬り下ろす / 杖先の魔法陣から弾を放つ]
Visual effect: 武器の作用点から攻撃方向へ発生する発光、魔力、軌跡。ポーズと同じ運動線に揃え、背景や床は描かない。
Composition/framing: full body, effect included, edges not cropped
Character scale: 元画像と同じ人物サイズを維持する。キャラクター本体を大きくしない。エフェクトは余白内に収める。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background
Constraints: 通常立ち絵の顔、装備、配色を維持する。武器や装備を追加、削除、複製、短縮、延長、再設計、別種へ変更しない。魔力や残像は実体のある武器として描かない。別武器に固有の攻撃姿勢や軌跡を使わない。槍の直線攻撃へ剣のような幅広い三日月形の斬撃を追加しない。左右反転で利き手や装備位置を変えない。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

### 被弾

```text
Use case: precise-object-edit
Asset type: chroma-key 2D browser-game hit reaction sprite
Canvas size: 1024x1024
Input image: 通常立ち絵を編集対象として使う。
Primary request: 同じキャラクターの被弾リアクションを作成する。
Identity lock: 通常立ち絵を唯一の原本とする。武器と装備の種類、本数、全長、形状、装飾、持ち手、左右位置を完全に維持する。
Action: 攻撃を受けて体が少し後ろへ引かれ、防御姿勢または苦痛の表情になる。
Style/medium: original image style preserved
Composition/framing: full body, centered, readable silhouette
Character scale: 元画像と同じ人物サイズを維持する。頭頂から足先までをキャンバス高の70%〜82%に収める。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background
Constraints: 過度な流血なし。キャラクターデザインを変えない。武器や装備を落とす、消す、増やす、短くする、壊す表現は指示がない限り行わない。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

### 低体力

```text
Use case: precise-object-edit
Asset type: chroma-key 2D browser-game low HP sprite
Canvas size: 1024x1024
Input image: 通常立ち絵を編集対象として使う。
Primary request: 同じキャラクターの低体力状態を作成する。
Identity lock: 通常立ち絵を唯一の原本とする。武器と装備の種類、本数、全長、形状、装飾、持ち手、左右位置を完全に維持する。
Action: 姿勢が少し崩れ、武器を支えにして耐えている。まだ戦闘可能。
Style/medium: original image style preserved
Composition/framing: full body, centered, all equipment visible
Character scale: 元画像と同じ人物サイズを維持する。頭頂から足先までをキャンバス高の70%〜82%に収める。
Scene/backdrop: perfectly flat solid #00ff00 chroma-key background
Constraints: 指示のない装備破壊、欠損、追加、複製、武器の短縮や変更を行わない。過度な傷や流血なし。文字、ロゴ、ウォーターマークなし。#00ff00をキャラクター内に使わない。
```

## 納品チェックリスト

- 透明PNGになっている。
- アルファチャンネル付きで、背景色が実ファイルに残っていない。
- 規定キャンバスサイズに近く、人物本体が極端に大きくなっていない。
- 余白があり、武器や翼が切れていない。
- 黒背景と白背景の両方で、背景色やフリンジが残っていない。
- 通常、攻撃、被弾、低体力で同じキャラクターに見える。
- 通常立ち絵と比較し、武器の種類、本数、全長、太さ、穂先、柄、装飾が一致している。
- 通常立ち絵と比較し、武器の持ち手、利き手、盾、副武器、装備の左右位置が一致している。
- 武器や装備が追加、削除、複製、短縮、延長、別デザイン化されていない。
- エフェクトや残像が追加の武器に見えない。
- ポーズが武器種の基本動作に合っている。
- 武器の向き、力が発生する位置、エフェクトの開始位置、軌跡、命中方向が一致している。
- 槍の突きに剣のような幅広い三日月形の斬撃エフェクトが使われていない。
- 別武器の攻撃に見えるポーズやエフェクトになっていない。
- プレイヤーは右向き、敵は左向き。
- 画像内に文字、ロゴ、ウォーターマークがない。
- PCとスマホでHUDやカードに干渉しない。
