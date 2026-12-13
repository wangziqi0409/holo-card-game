/**
 * 英雄技能、预设牌组与挑战对手
 */
import { CARDS, RARITY } from './cards.js';

export const DECK_SIZE = 20;

export const POWERS = {
  holy: {
    id: 'holy', name: '圣辉祷言', cost: 2, icon: '✚',
    desc: '恢复 2 点生命。',
    effects: [{ do: 'heal', target: 'choose:any', amount: 2 }],
  },
  sketch: {
    id: 'sketch', name: '浮世速写', cost: 2, icon: '✎',
    desc: '召唤一个 1/1 的墨灵。',
    effects: [{ do: 'summon', token: 'ink-sprite', count: 1 }],
  },
  stroke: {
    id: 'stroke', name: '幻彩笔触', cost: 2, icon: '✦',
    desc: '造成 1 点伤害。',
    effects: [{ do: 'damage', target: 'choose:any', amount: 1 }],
  },
  appraise: {
    id: 'appraise', name: '鉴定', cost: 2, icon: '◈',
    desc: '获得 3 点护甲。',
    effects: [{ do: 'armor', amount: 3 }],
  },
  inspire: {
    id: 'inspire', name: '灵感共鸣', cost: 2, icon: '❖',
    desc: '使手牌中一个随机随从获得 +1/+1。',
    effects: [{ do: 'buff_hand', atk: 1, hp: 1, random: true }],
  },
  ambush: {
    id: 'ambush', name: '暗影伏击', cost: 2, icon: '⚔',
    desc: '召唤一个 2/1 且具有突袭的影刃。',
    effects: [{ do: 'summon', token: 'shadow-blade', count: 1 }],
  },
};

const expand = (spec) => spec.flatMap(([id, n = 1]) => Array(n).fill(id));

export const PRESET_DECKS = [
  {
    id: 'temple',
    name: '圣殿骑士团',
    desc: '神话 + 骑士。守护与护盾层层列阵，后期以圣光终结。',
    power: 'holy',
    cover: 'st-george',
    cards: expand([
      ['baselard-blade', 2], ['knight-armor', 2], ['tourney-steel', 2], ['foot-pavise'], ['moreau-inspiration', 2],
      ['diana-forest'], ['samurai-blade'], ['moorish-shield'], ['winged-figure', 2], ['jupiter-venus'],
      ['snow-lancer'], ['gold-tourney'], ['saint-martin'], ['st-george'], ['elgreco-ascension'],
    ]),
  },
  {
    id: 'edo',
    name: '江户百兽',
    desc: '浮世绘 + 野兽。低费铺场、冲锋抢血，速攻型牌组。',
    power: 'sketch',
    cover: 'great-wave',
    cards: expand([
      ['utamaro-lots', 2], ['song-of-lark', 2], ['tenryu-ferry', 2], ['omori-seaweed', 2], ['hamamatsu-pine'],
      ['snow-cranes', 2], ['tiger', 2], ['lion-rider', 2], ['utamaro-goldfish'], ['great-wave'],
      ['lion-hunt'], ['royal-elephant'], ['iron-dragon'],
    ]),
  },
  {
    id: 'dream',
    name: '印象幻境',
    desc: '幻境 + 珍宝。解场、变形与群体伤害，后期碾压的控制型牌组。',
    power: 'stroke',
    cover: 'water-lilies',
    cards: expand([
      ['moonrise-mist', 2], ['black-angel', 2], ['marseille-bay'], ['elector-dagger', 2], ['monet-cliffwalk'],
      ['kandinsky-poplars', 2], ['nocturne-gold'], ['caesar-coin'], ['stained-glass'], ['turner-boats'],
      ['flower-clouds'], ['bewitched-mill'], ['pharaoh-mask'], ['water-lilies'], ['kandinsky-cannons'], ['day-of-god'],
    ]),
  },
  {
    id: 'vault',
    name: '万象珍藏',
    desc: '多题材混搭。宝物法术护航，中期成长随从滚雪球。',
    power: 'appraise',
    cover: 'astrolabe-gold',
    cards: expand([
      ['scarab-ring', 2], ['samurai-blade'], ['caesar-coin', 2], ['knight-armor'], ['moreau-inspiration'], ['snow-lancer'],
      ['storm-barks', 2], ['vangogh-portrait'], ['poets-garden'], ['teutonic-shield'], ['botticelli-angels'],
      ['monet-wheatstacks'], ['golden-buddha'], ['astrolabe-gold'], ['archangel-michael'], ['apollo-chariot'], ['hydra'],
    ]),
  },
  {
    id: 'phoenix',
    name: '涅槃秘宝',
    desc: '复生 + 手牌强化 + 镜像复制。随从源源不断，后期凤凰涅槃清场。',
    power: 'inspire',
    cover: 'phoenix-screen',
    cards: expand([
      ['athena-owl', 2], ['siege-helmet', 2], ['dragon-dish', 2], ['osiris-statue'], ['roman-necklace', 2],
      ['sphinx-guardian', 2], ['saint-lazare', 2], ['mirror-bronze', 2], ['joust-armor'],
      ['water-spirit'], ['la-peri'], ['phoenix-screen'], ['hydra'],
    ]),
  },
  {
    id: 'blade',
    name: '疾风突袭',
    desc: '突袭 + 回手 + 策反。极致场面交换与节奏压制，令对手措手不及。',
    power: 'ambush',
    cover: 'knights-lances',
    cards: expand([
      ['baselard-blade', 2], ['utamaro-lots', 2], ['dragon-dish', 2], ['caesar-coin'], ['wounded-leopard', 2],
      ['hourglass-gold', 2], ['samurai-blade', 2], ['knights-lances', 2], ['dragon-ewer', 2],
      ['water-spirit'], ['medusa-gaze'], ['joust-armor'],
    ]),
  },
];

const CURATOR_DECK = {
  id: 'curator',
  name: '馆长秘藏',
  desc: '镇馆之宝齐聚一堂。',
  power: 'stroke',
  cover: 'gods-giants',
  cards: expand([
    ['elector-dagger', 2], ['caesar-coin', 2], ['knight-armor'], ['moreau-inspiration', 2], ['winged-figure', 2],
    ['turner-boats'], ['gold-tourney'], ['stained-glass'], ['st-george'], ['archangel-michael'], ['pharaoh-mask'],
    ['kandinsky-cannons'], ['water-lilies'], ['fuji-storm'], ['gods-giants'], ['hydra'],
  ]),
};

export const OPPONENTS = [
  { id: 'apprentice', name: '画廊学徒 · 小满', title: '刚入行的新人，出牌全凭直觉', deck: 'edo', level: 0, hp: 25, portrait: 'utamaro-lots' },
  { id: 'dealer', name: '古董商 · 老周', title: '满柜宝物，就是不太会算账', deck: 'vault', level: 0, hp: 30, portrait: 'caesar-coin' },
  { id: 'captain', name: '骑士团长 · 艾德', title: '盾墙之后，步步为营', deck: 'temple', level: 1, hp: 30, portrait: 'gold-tourney' },
  { id: 'ukiyo', name: '浮世绘师 · 千代', title: '笔走如风，三回合见分晓', deck: 'edo', level: 1, hp: 30, portrait: 'utamaro-goldfish' },
  { id: 'curator-vera', name: '策展人 · 薇拉', title: '每一步都在她的布展计划里', deck: 'dream', level: 2, hp: 30, portrait: 'munch-scream' },
  { id: 'blade-master', name: '疾风剑豪 · 宗介', title: '突袭与回手的极致节奏大师', deck: 'blade', level: 2, hp: 34, portrait: 'knights-lances' },
  { id: 'relic-keeper', name: '秘宝守护 · 塞拉', title: '复生与镜像构筑的不灭阵线', deck: 'phoenix', level: 2, hp: 36, portrait: 'phoenix-screen' },
  { id: 'director', name: '馆长 · 终章', title: '镇馆之宝的守护者', deck: 'curator', level: 2, hp: 42, portrait: 'gods-giants' },
];

export function getDeckById(id, custom) {
  if (id === 'custom') return custom;
  if (id === 'curator') return CURATOR_DECK;
  return PRESET_DECKS.find((d) => d.id === id) || null;
}

export function validateDeck(cards) {
  const errors = [];
  if (cards.length !== DECK_SIZE) errors.push(`牌组需要正好 ${DECK_SIZE} 张（当前 ${cards.length} 张）`);
  const counts = {};
  for (const id of cards) counts[id] = (counts[id] || 0) + 1;
  for (const [id, n] of Object.entries(counts)) {
    const def = CARDS[id];
    if (!def?.collectible) errors.push(`无效卡牌：${id}`);
    else if (n > RARITY[def.rarity].max) errors.push(`${def.name} 最多携带 ${RARITY[def.rarity].max} 张`);
  }
  return errors;
}

// 自检：预设牌组必须合法
for (const d of [...PRESET_DECKS, CURATOR_DECK]) {
  const errs = validateDeck(d.cards);
  if (errs.length) console.error(`预设牌组 ${d.name} 不合法:`, errs);
}
