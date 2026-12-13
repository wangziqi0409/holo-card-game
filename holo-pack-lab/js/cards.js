/**
 * Card Definitions, Foil Types, Rarity Config & Full-Art Card Renderer
 * Artworks: 100% CC0 Public Domain from the Art Institute of Chicago Open Access
 */

export const FOIL_TYPES = [
  { id: 'regular-holo', name: '经典竖纹镭射', en: 'Regular Holo', desc: '经典宝可梦彩虹竖纹 + 扫描线' },
  { id: 'cosmos-holo', name: '宇宙星云闪', en: 'Cosmos Holo', desc: '双层视差星云圆斑 + 碎星闪烁' },
  { id: 'rainbow-secret', name: '彩虹全息秘罕', en: 'Rainbow Secret', desc: '高饱和斜向彩虹 + 蚀刻纹 + 排斥混合' },
  { id: 'gold-secret', name: '烫金典藏秘罕', en: 'Gold Secret', desc: '金属锥形金光 + 浮雕暗纹 + 金粉颗粒' },
  { id: 'vstar-prism', name: '棱镜碎钻全息', en: 'VSTAR Prism', desc: '三角棱镜网格 + 彩虹光柱 + 强碎钻' },
  { id: 'reverse-holo', name: '暗面金属反光', en: 'Reverse Holo', desc: '内敛冷金属斜扫反光（适合普罕卡）' },
];

export const RARITY_CONFIG = {
  R: {
    label: 'R',
    name: '稀有 Rare',
    weight: 46,
    defaultFoil: 'reverse-holo',
    color: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.55)',
    particleCount: 18,
    shake: false,
    tier: 1,
  },
  SR: {
    label: 'SR',
    name: '超稀有 Super Rare',
    weight: 28,
    defaultFoil: 'regular-holo',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.65)',
    particleCount: 34,
    shake: false,
    tier: 2,
  },
  SSR: {
    label: 'SSR',
    name: '极稀有 Ultra Rare',
    weight: 16,
    defaultFoil: 'cosmos-holo',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.8)',
    particleCount: 65,
    shake: true,
    tier: 3,
  },
  UR: {
    label: 'UR',
    name: '烫金秘罕 Gold Secret',
    weight: 6,
    defaultFoil: 'gold-secret',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.92)',
    particleCount: 110,
    shake: true,
    tier: 4,
  },
  PR: {
    label: 'PR',
    name: '彩虹异画 Rainbow Secret',
    weight: 4,
    defaultFoil: 'rainbow-secret',
    color: '#f472b6',
    glow: 'rgba(244, 114, 182, 0.95)',
    particleCount: 140,
    shake: true,
    tier: 5,
  },
};

export const CARD_POOL = [
  {
    id: 'hydra',
    number: '001/100',
    name: '九头蛇与神明 · 海德拉',
    enName: 'HERCULES & LERNAEAN HYDRA',
    artist: 'Gustave Moreau · CC0',
    element: '神话',
    hp: 340,
    atk: 280,
    rarity: 'PR',
    foil: 'rainbow-secret',
    image: './assets/cards/hydra.jpg',
    palette: ['#180b29', '#3b1557', '#f472b6', '#fde68a'],
    skill: '九首灾厄吐息',
    skillDesc: '展开彩虹神域，每倒下一首便令全息威力倍增。',
  },
  {
    id: 'st-george',
    number: '002/100',
    name: '圣乔治屠龙 · 金箔',
    enName: 'SAINT GEORGE & THE DRAGON',
    artist: 'Bernat Martorell · CC0',
    element: '圣光',
    hp: 320,
    atk: 265,
    rarity: 'UR',
    foil: 'gold-secret',
    image: './assets/cards/st-george.jpg',
    palette: ['#241706', '#4a2e08', '#fbbf24', '#fef08a'],
    skill: '圣枪破龙击',
    skillDesc: '以中世纪纯金圣焰贯穿恶龙护甲，造成双倍神圣伤害。',
  },
  {
    id: 'great-wave',
    number: '007/100',
    name: '神奈川巨浪 · 沧溟',
    enName: 'THE GREAT WAVE OFF KANAGAWA',
    artist: 'Katsushika Hokusai · CC0',
    element: '沧海',
    hp: 310,
    atk: 245,
    rarity: 'SSR',
    foil: 'cosmos-holo',
    image: './assets/cards/great-wave.jpg',
    palette: ['#071629', '#123456', '#38bdf8', '#e0f2fe'],
    skill: '百丈浮世涛',
    skillDesc: '卷起星尘巨浪席卷全场，重置所有敌方增益状态。',
  },
  {
    id: 'flower-clouds',
    number: '012/100',
    name: '幻梦星云花 · 雷东',
    enName: 'FLOWER CLOUDS',
    artist: 'Odilon Redon · CC0',
    element: '幻境',
    hp: 290,
    atk: 230,
    rarity: 'SSR',
    foil: 'vstar-prism',
    image: './assets/cards/flower-clouds.jpg',
    palette: ['#13102b', '#2e225c', '#c084fc', '#f5d0fe'],
    skill: '棱镜梦境折射',
    skillDesc: '令友方进入不可选中的幻彩星云，并回复大量生命。',
  },
  {
    id: 'snow-cranes',
    number: '024/100',
    name: '雪松双鹤 · 瑞羽',
    enName: 'CRANES ON SNOW-COVERED PINE',
    artist: 'Katsushika Hokusai · CC0',
    element: '疾风',
    hp: 260,
    atk: 210,
    rarity: 'SR',
    foil: 'cosmos-holo',
    image: './assets/cards/snow-cranes.jpg',
    palette: ['#071d18', '#0d3b32', '#34d399', '#d1fae5'],
    skill: '寒松星芒阵',
    skillDesc: '振翅洒下十字冰晶，大幅提升全队闪避与连击率。',
  },
  {
    id: 'tiger',
    number: '031/100',
    name: '荒原猛虎 · 霸王',
    enName: 'TIGER RESTING',
    artist: 'Pierre Andrieu · CC0',
    element: '烈焰',
    hp: 270,
    atk: 225,
    rarity: 'SR',
    foil: 'regular-holo',
    image: './assets/cards/tiger.jpg',
    palette: ['#210c07', '#4f1d0f', '#fb923c', '#fed7aa'],
    skill: '百兽怒啸',
    skillDesc: '震慑敌方前排，下一次攻击无视防御并附带灼烧。',
  },
  {
    id: 'knight-armor',
    number: '045/100',
    name: '白银板甲骑士',
    enName: 'FIELD ARMOR FOR MAN',
    artist: 'Renaissance Armor · CC0',
    element: '钢铁',
    hp: 230,
    atk: 175,
    rarity: 'R',
    foil: 'reverse-holo',
    image: './assets/cards/knight-armor.jpg',
    palette: ['#0c1220', '#1e293b', '#94a3b8', '#e2e8f0'],
    skill: '钢铁壁垒',
    skillDesc: '举起全身精钢甲胄，吸收本回合 60% 物理伤害。',
  },
  {
    id: 'black-angel',
    number: '058/100',
    name: '暗夜黑翼使者',
    enName: 'THE LOST ANGEL OF NIGHT',
    artist: 'Odilon Redon · CC0',
    element: '暗影',
    hp: 215,
    atk: 195,
    rarity: 'R',
    foil: 'reverse-holo',
    image: './assets/cards/black-angel.jpg',
    palette: ['#090910', '#1c1b29', '#818cf8', '#c7d2fe'],
    skill: '永夜羽刃',
    skillDesc: '从暗影中展开黑翼突袭，对低血量目标造成处决伤害。',
  },
];

export function renderCardFrontSVG(card) {
  const [, , accent, light] = card.palette;
  const rarityInfo = RARITY_CONFIG[card.rarity] || RARITY_CONFIG.SR;

  return `
  <div class="fullart-card" style="--c-accent:${accent};--c-light:${light};--c-rarity:${rarityInfo.color}">
    <img class="fullart-card__img" src="${card.image}" alt="${card.name}" draggable="false" />
    <div class="fullart-card__vignette"></div>
    <div class="fullart-card__frame"></div>

    <div class="fullart-card__header">
      <span class="fullart-card__rarity">${card.rarity}</span>
      <span class="fullart-card__name">${card.name}</span>
      <span class="fullart-card__hp">HP ${card.hp}</span>
    </div>

    <div class="fullart-card__footer-panel">
      <div class="fullart-card__sub">
        <span>${card.enName}</span>
        <span>${card.element}系</span>
      </div>
      <div class="fullart-card__skill-row">
        <span class="fullart-card__skill-name">◆ ${card.skill}</span>
        <span class="fullart-card__atk">${card.atk}</span>
      </div>
      <div class="fullart-card__desc">${card.skillDesc}</div>
      <div class="fullart-card__meta">
        <span>${card.artist || 'CUSTOM ART'}</span>
        <span>${card.number} ★</span>
      </div>
    </div>
  </div>`;
}

export function renderCardBackSVG() {
  return `
  <svg viewBox="0 0 300 418" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="backGlow" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32"/>
        <stop offset="60%" stop-color="#1e1b4b" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="#050816" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="300" height="418" fill="#090e1f"/>
    <rect width="300" height="418" fill="url(#backGlow)"/>
    <rect x="12" y="12" width="276" height="394" rx="14" fill="none" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2"/>
    <rect x="20" y="20" width="260" height="378" rx="10" fill="none" stroke="#a855f7" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="5 5"/>
    <circle cx="150" cy="209" r="72" fill="none" stroke="#38bdf8" stroke-opacity="0.55" stroke-width="2"/>
    <circle cx="150" cy="209" r="52" fill="none" stroke="#c084fc" stroke-opacity="0.5" stroke-width="1.5"/>
    <polygon points="150,144 196,209 150,274 104,209" fill="#1e293b" stroke="#7dd3fc" stroke-width="2"/>
    <circle cx="150" cy="209" r="14" fill="#38bdf8"/>
    <text x="150" y="336" text-anchor="middle" fill="#7dd3fc" font-family="monospace" font-size="11" letter-spacing="4" opacity="0.8">HOLO LAB</text>
  </svg>`;
}

export function rollPack(mode = 'standard') {
  const pickByRarity = (rarity) => {
    const candidates = CARD_POOL.filter((c) => c.rarity === rarity);
    return { ...candidates[Math.floor(Math.random() * candidates.length)] };
  };

  const rollWeightedRarity = () => {
    const entries = Object.entries(RARITY_CONFIG);
    const total = entries.reduce((sum, [, cfg]) => sum + cfg.weight, 0);
    let r = Math.random() * total;
    for (const [key, cfg] of entries) {
      r -= cfg.weight;
      if (r <= 0) return key;
    }
    return 'R';
  };

  if (mode === 'godpack') {
    return [
      pickByRarity('SSR'),
      pickByRarity('SSR'),
      pickByRarity('UR'),
      pickByRarity('UR'),
      pickByRarity('PR'),
    ];
  }

  if (mode === 'rainbow-test') {
    return [
      pickByRarity('R'),
      pickByRarity('SR'),
      pickByRarity('SSR'),
      pickByRarity('UR'),
      pickByRarity('PR'),
    ];
  }

  const cards = [
    pickByRarity(rollWeightedRarity()),
    pickByRarity(rollWeightedRarity()),
    pickByRarity(rollWeightedRarity()),
    pickByRarity(Math.random() < 0.35 ? 'SSR' : 'SR'),
    pickByRarity(rollWeightedRarity()),
  ];

  const maxTier = Math.max(...cards.map((c) => RARITY_CONFIG[c.rarity].tier));
  if (maxTier < 2) {
    cards[4] = pickByRarity(Math.random() < 0.25 ? 'UR' : 'SSR');
  }

  cards.sort((a, b) => RARITY_CONFIG[a.rarity].tier - RARITY_CONFIG[b.rarity].tier);
  return cards;
}
