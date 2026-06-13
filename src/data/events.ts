import type { EventDefinition } from '../types.ts';

export const EVENT_DEFINITIONS: EventDefinition[] = [
  {
    id: 'data-leak',
    title: '漏れ出すデータ塊',
    body: '割れた記憶領域から、使えそうな資源と危険なノイズが同時に流れ込んでいる。',
    choices: [
      { id: 'take-gold', label: '資源を回収する', description: 'HPを6失い、55ゴールドを得る。' },
      { id: 'seal', label: '安全に封鎖する', description: 'HPを8回復する。' }
    ]
  },
  {
    id: 'quiet-cache',
    title: '静かな隠しキャッシュ',
    body: '誰かが残した小さな補給箱がある。開けるなら、今後の戦闘に少し余裕が生まれる。',
    choices: [
      { id: 'take-card', label: '設計図を取る', description: 'カード「バッファ複写」を得る。' },
      { id: 'take-heal', label: '応急処置を取る', description: 'HPを12回復する。' }
    ]
  },
  {
    id: 'mirror-offer',
    title: '鏡面の提案',
    body: '鏡のような端末が、あなたのデッキから不要な記録を消せると告げている。',
    choices: [
      { id: 'remove-card', label: '不要カードを消す', description: 'デッキの先頭にある初期カードを1枚削除する。' },
      { id: 'gain-relic', label: '危険な契約を結ぶ', description: 'HPを10失い、遺物を1つ得る。' }
    ]
  },
  {
    id: 'old-terminal',
    title: '旧式端末',
    body: '古い端末に、まだ使えるショップ用クレジットが残っている。',
    choices: [
      { id: 'take-credit', label: 'クレジットを抜き取る', description: '30ゴールドを得る。' },
      { id: 'install-tool', label: '補助ツールを入れる', description: 'カード「ゼロ刺し」を得る。' }
    ]
  },
  {
    id: 'unstable-gate',
    title: '不安定なゲート',
    body: 'ゲートの向こうに強い反応がある。通れば代償はあるが、装備も手に入る。',
    choices: [
      { id: 'force-through', label: '強行突破する', description: 'HPを8失い、遺物を1つ得る。' },
      { id: 'bypass', label: '迂回する', description: '18ゴールドを得る。' }
    ]
  }
];

export function getEventByIndex(index: number) {
  return EVENT_DEFINITIONS[index % EVENT_DEFINITIONS.length];
}
