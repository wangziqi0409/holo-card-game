import { CARD_POOL } from './cardPool.js';
export { CARD_POOL };

/**
 * Holo Card Shop — Core Game Data, Economy, Grading & Persistence Engine
 */

export const STORAGE_KEY = 'holo_card_shop_save_v1';

export const FOIL_TYPES = [
  { id: 'reverse-holo', name: '暗面金属', mult: 1.0, weight: 40, color: '#94a3b8' },
  { id: 'regular-holo', name: '经典镭射', mult: 1.45, weight: 32, color: '#38bdf8' },
  { id: 'cosmos-holo', name: '宇宙星云', mult: 2.5, weight: 14, color: '#c084fc' },
  { id: 'vstar-prism', name: '棱镜碎钻', mult: 3.1, weight: 7, color: '#60a5fa' },
  { id: 'gold-secret', name: '烫金典藏', mult: 4.5, weight: 4, color: '#fbbf24' },
  { id: 'rainbow-secret', name: '彩虹秘罕', mult: 6.2, weight: 3, color: '#f472b6' },
];

export const RARITY_CONFIG = {
  R: { label: 'R', name: '稀有', basePrice: 18, color: '#60a5fa', glow: 'rgba(96,165,250,0.55)', particles: 16, shake: false, tier: 1 },
  SR: { label: 'SR', name: '超稀有', basePrice: 48, color: '#34d399', glow: 'rgba(52,211,153,0.68)', particles: 32, shake: false, tier: 2 },
  SSR: { label: 'SSR', name: '极稀有', basePrice: 135, color: '#c084fc', glow: 'rgba(192,132,252,0.82)', particles: 64, shake: true, tier: 3 },
  UR: { label: 'UR', name: '典藏秘罕', basePrice: 360, color: '#fbbf24', glow: 'rgba(251,191,36,0.92)', particles: 110, shake: true, tier: 4 },
  PR: { label: 'PR', name: '彩虹异画', basePrice: 720, color: '#f472b6', glow: 'rgba(244,114,182,0.95)', particles: 145, shake: true, tier: 5 },
};

export const PACK_CATALOG = [
  {
    id: 'classic',
    name: '经典博物包',
    en: 'CLASSIC BOOSTER',
    price: 80,
    desc: '5 张卡 · 新手稳健回血，偶尔爆出 SSR 与异工艺',
    badge: '入门推荐',
    gradient: 'linear-gradient(150deg, #0f172a 0%, #1e3a5f 50%, #0c4a6e 100%)',
    rarityWeights: { R: 54, SR: 30, SSR: 12, UR: 3, PR: 1 },
    foilBoost: 0,
    serialChance: 0.04,
  },
  {
    id: 'gilded',
    name: '鎏金典藏包',
    en: 'GILDED RESERVE',
    price: 220,
    desc: '5 张卡 · 尾卡保底 SR+，大幅提升烫金/星云工艺爆率',
    badge: '高工艺爆率',
    gradient: 'linear-gradient(150deg, #1c1004 0%, #5c2d06 48%, #2e1065 100%)',
    rarityWeights: { R: 32, SR: 34, SSR: 22, UR: 8, PR: 4 },
    foilBoost: 1.5,
    serialChance: 0.12,
  },
  {
    id: 'oracle',
    name: '绝版神谕盒',
    en: 'MYTHIC ORACLE BOX',
    price: 580,
    desc: '5 张卡 · 尾卡保底 SSR+，极高概率出 UR/PR 与首编靓号',
    badge: '土豪必冲',
    gradient: 'linear-gradient(150deg, #1f0629 0%, #6b1157 48%, #0f172a 100%)',
    rarityWeights: { R: 12, SR: 26, SSR: 34, UR: 18, PR: 10 },
    foilBoost: 2.8,
    serialChance: 0.28,
  },
];

export const MARKET_TRENDS = [
  { id: 't-ukiyo', label: '🔥 今日风口：「浮世绘」题材溢价 +65%', match: (c) => c.theme === '浮世绘', mult: 1.65 },
  { id: 't-myth', label: '⚡ 今日风口：「神话」题材溢价 +55%', match: (c) => c.theme === '神话', mult: 1.55 },
  { id: 't-dream', label: '🌙 今日风口：「幻境」题材溢价 +60%', match: (c) => c.theme === '幻境', mult: 1.6 },
  { id: 't-beast', label: '🦁 今日风口：「野兽」题材溢价 +65%', match: (c) => c.theme === '野兽', mult: 1.65 },
  { id: 't-knight', label: '⚔️ 今日风口：「骑士」题材溢价 +65%', match: (c) => c.theme === '骑士', mult: 1.65 },
  { id: 't-relic', label: '🏺 今日风口：「珍宝」题材溢价 +70%', match: (c) => c.theme === '珍宝', mult: 1.7 },
  { id: 't-gold', label: '✨ 工艺热潮：「烫金/彩虹」工艺溢价 +70%', match: (c) => c.foil === 'gold-secret' || c.foil === 'rainbow-secret', mult: 1.7 },
  { id: 't-psa10', label: '🏆 收藏家扫货：PSA 10 满分卡溢价 +50%', match: (c) => c.grade === 10, mult: 1.5 },
  { id: 't-cosmos', label: '🌌 工艺热潮：「宇宙星云/棱镜」工艺溢价 +60%', match: (c) => c.foil === 'cosmos-holo' || c.foil === 'vstar-prism', mult: 1.6 },
];

export const UPGRADES = [
  {
    id: 'luck',
    name: '🍀 欧皇手感',
    desc: '每级提升高稀有度与稀有闪卡工艺出现概率',
    baseCost: 180,
    costScale: 1.85,
    maxLevel: 5,
  },
  {
    id: 'grader',
    name: '🔎 验卡放大镜',
    desc: '每级提升送检开出 PSA 9 / PSA 10 满分的概率',
    baseCost: 220,
    costScale: 1.9,
    maxLevel: 5,
  },
  {
    id: 'hype',
    name: '📢 拍卖行溢价',
    desc: '每级永久提高所有卖卡成交价 +15%',
    baseCost: 260,
    costScale: 1.95,
    maxLevel: 5,
  },
  {
    id: 'showcase',
    name: '💎 展柜门票加成',
    desc: '每级提升展柜被动收益 +40%（最高解锁 6 个展位）',
    baseCost: 200,
    costScale: 1.9,
    maxLevel: 4,
  },
];

export const GRADE_MULTIPLIERS = {
  6: 0.8,
  7: 0.92,
  8: 1.3,
  9: 2.1,
  10: 4.5,
};

export const SHOWCASE_SYNERGIES = [
  {
    id: 'syn-ukiyo',
    name: '🌊 江户浮世展',
    desc: '展柜含 ≥2 张「浮世绘」',
    bonus: 0.35,
    check: (cards) => cards.filter((c) => getCardTemplate(c.cardId).theme === '浮世绘').length >= 2,
  },
  {
    id: 'syn-myth',
    name: '⚡ 众神圣殿',
    desc: '展柜含 ≥2 张「神话」',
    bonus: 0.4,
    check: (cards) => cards.filter((c) => getCardTemplate(c.cardId).theme === '神话').length >= 2,
  },
  {
    id: 'syn-dream',
    name: '🌙 幻境回廊',
    desc: '展柜含 ≥2 张「幻境」',
    bonus: 0.35,
    check: (cards) => cards.filter((c) => getCardTemplate(c.cardId).theme === '幻境').length >= 2,
  },
  {
    id: 'syn-beast',
    name: '🦁 百兽之王',
    desc: '展柜含 ≥2 张「野兽」',
    bonus: 0.4,
    check: (cards) => cards.filter((c) => getCardTemplate(c.cardId).theme === '野兽').length >= 2,
  },
  {
    id: 'syn-knight',
    name: '⚔️ 荣耀骑士团',
    desc: '展柜含 ≥2 张「骑士」',
    bonus: 0.4,
    check: (cards) => cards.filter((c) => getCardTemplate(c.cardId).theme === '骑士').length >= 2,
  },
  {
    id: 'syn-relic',
    name: '🏺 皇家珍宝阁',
    desc: '展柜含 ≥2 张「珍宝」',
    bonus: 0.45,
    check: (cards) => cards.filter((c) => getCardTemplate(c.cardId).theme === '珍宝').length >= 2,
  },
  {
    id: 'syn-foil',
    name: '✨ 金彩画廊',
    desc: '展柜含 ≥2 张烫金/彩虹工艺',
    bonus: 0.5,
    check: (cards) =>
      cards.filter((c) => c.foil === 'gold-secret' || c.foil === 'rainbow-secret').length >= 2,
  },
  {
    id: 'syn-psa10',
    name: '🏆 满分殿堂',
    desc: '展柜含 ≥2 张 PSA 10 满分卡',
    bonus: 0.75,
    check: (cards) => cards.filter((c) => c.grade === 10).length >= 2,
  },
  {
    id: 'syn-serial',
    name: '💎 首编博物馆',
    desc: '展柜含 ≥2 张限量首编卡',
    bonus: 0.45,
    check: (cards) => cards.filter((c) => Boolean(c.serial)).length >= 2,
  },
];

export function createInitialState() {
  return {
    money: 320,
    day: 1,
    packsOpened: 0,
    totalEarned: 0,
    trendIndex: 0,
    inventory: [], // Array of owned card instances
    showcaseIds: [], // Array of card instance UIDs in showcase
    discoveredIds: [], // Array of template card IDs collected
    upgrades: { luck: 0, grader: 0, hype: 0, showcase: 0 },
    buyerOrder: generateBuyerOrder(1),
    walkIn: null,
    arenaWins: 0,
    arenaStreak: 0,
    freePacks: 0,
    auctionsWon: 0,
    godPacksFound: 0,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const merged = { ...createInitialState(), ...parsed };
    // Migrate removed 'radiant' foil in existing saves
    if (Array.isArray(merged.inventory)) {
      merged.inventory.forEach((c) => {
        if (c && c.foil === 'radiant') c.foil = 'cosmos-holo';
      });
    }
    return merged;
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function getUpgradeCost(upgradeId, level) {
  const cfg = UPGRADES.find((u) => u.id === upgradeId);
  if (!cfg) return 99999;
  return Math.round(cfg.baseCost * Math.pow(cfg.costScale, level));
}

export function getShowcaseCapacity(state) {
  return 2 + Math.min(4, state.upgrades.showcase || 0);
}

export function getCardTemplate(cardId) {
  return CARD_POOL.find((c) => c.id === cardId) || CARD_POOL[0];
}

export function getFoilInfo(foilId) {
  return FOIL_TYPES.find((f) => f.id === foilId) || FOIL_TYPES[0];
}

export function getCurrentTrend(state) {
  return MARKET_TRENDS[state.trendIndex % MARKET_TRENDS.length];
}

export function isDexComplete(state) {
  return state.discoveredIds.length >= CARD_POOL.length;
}

export function getDexBonus(state) {
  const n = state.discoveredIds.length;
  if (n >= CARD_POOL.length) return 0.5;
  if (n >= 45) return 0.3;
  if (n >= 25) return 0.2;
  if (n >= 10) return 0.1;
  return 0;
}

export function computeCardValue(cardInst, state) {
  const tpl = getCardTemplate(cardInst.cardId);
  const rarityCfg = RARITY_CONFIG[tpl.rarity] || RARITY_CONFIG.R;
  const foilCfg = getFoilInfo(cardInst.foil);

  let val = rarityCfg.basePrice * foilCfg.mult;

  // Serial number premium (#001 ~ #010)
  if (cardInst.serial) {
    val *= cardInst.serial === 1 ? 3.2 : 2.2;
  }

  // PSA Grade multiplier
  if (cardInst.grade) {
    val *= GRADE_MULTIPLIERS[cardInst.grade] || 1;
  }

  // Daily market trend bonus
  const trend = getCurrentTrend(state);
  const trendActive = trend.match({ ...tpl, foil: cardInst.foil, grade: cardInst.grade });
  if (trendActive) {
    val *= trend.mult;
  }

  // Hype upgrade bonus
  val *= 1 + (state.upgrades.hype || 0) * 0.15;

  // Dex milestone bonus (+10% at 8, +20% at 16, +35% at full 24)
  const dexBonus = getDexBonus(state);
  if (dexBonus > 0) {
    val *= 1 + dexBonus;
  }

  return {
    value: Math.max(5, Math.round(val)),
    trendActive,
  };
}

export function getActiveShowcaseSynergies(state) {
  const showcaseCards = state.showcaseIds
    .map((uid) => state.inventory.find((c) => c.uid === uid))
    .filter(Boolean);
  if (showcaseCards.length < 2) return [];
  return SHOWCASE_SYNERGIES.filter((syn) => syn.check(showcaseCards));
}

export function computeShowcaseIncomePerTick(state) {
  const showcaseCards = state.showcaseIds
    .map((uid) => state.inventory.find((c) => c.uid === uid))
    .filter(Boolean);

  if (showcaseCards.length === 0) return 0;

  let total = 0;
  for (const c of showcaseCards) {
    const { value } = computeCardValue(c, state);
    total += Math.max(2, Math.round(value * 0.035));
  }

  const upgradeBoost = 1 + (state.upgrades.showcase || 0) * 0.4;
  const activeSynergies = getActiveShowcaseSynergies(state);
  const synergyBoost = 1 + activeSynergies.reduce((sum, s) => sum + s.bonus, 0);
  return Math.max(2, Math.round(total * upgradeBoost * synergyBoost));
}

function weightedPick(weightMap) {
  const entries = Object.entries(weightMap);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [key, w] of entries) {
    r -= w;
    if (r <= 0) return key;
  }
  return entries[0][0];
}

export function rollPackInstances(packId, state) {
  const pack = PACK_CATALOG.find((p) => p.id === packId) || PACK_CATALOG[0];
  const luckLvl = state.upgrades.luck || 0;

  const adjustedRarity = {
    R: Math.max(4, pack.rarityWeights.R - luckLvl * 4),
    SR: pack.rarityWeights.SR,
    SSR: pack.rarityWeights.SSR + luckLvl * 2,
    UR: pack.rarityWeights.UR + luckLvl * 1.4,
    PR: pack.rarityWeights.PR + luckLvl * 0.8,
  };

  const pickFoil = (rarityTier) => {
    const map = {};
    FOIL_TYPES.forEach((f, idx) => {
      // Higher tier cards and luck bias toward rarer foils
      const boost = idx >= 2 ? (pack.foilBoost + luckLvl * 0.6 + rarityTier * 0.45) * 3 : 0;
      map[f.id] = f.weight + boost;
    });
    // Guarantee UR/PR never roll plain reverse-holo
    if (rarityTier >= 4) {
      map['reverse-holo'] = 0;
      map['regular-holo'] = 4;
    }
    return weightedPick(map);
  };

  // Hidden God Pack chance (all 5 cards SSR+ & rare foil!)
  const godPackBase = pack.id === 'oracle' ? 0.055 : pack.id === 'gilded' ? 0.03 : 0.018;
  const isGodPack = Math.random() < godPackBase + luckLvl * 0.008;

  const makeCard = (forcedRarity = null, forceRareFoil = false) => {
    const rarity = forcedRarity || weightedPick(adjustedRarity);
    const candidates = CARD_POOL.filter((c) => c.rarity === rarity);
    const tpl = candidates[Math.floor(Math.random() * candidates.length)];
    const tier = RARITY_CONFIG[tpl.rarity].tier;
    let foil = pickFoil(tier);
    if (forceRareFoil) {
      const rareFoils = ['cosmos-holo', 'vstar-prism', 'gold-secret', 'rainbow-secret'];
      foil = rareFoils[Math.floor(Math.random() * rareFoils.length)];
    }

    // Limited serial number (#001 ~ #010)
    const serialChance = forceRareFoil ? pack.serialChance + 0.25 : pack.serialChance + luckLvl * 0.015;
    const serialRoll = Math.random() < serialChance;
    const serial = serialRoll ? Math.floor(Math.random() * 10) + 1 : null;

    // Hidden raw condition potential (determines grading odds)
    const potentialRoll = Math.random();
    const rawPotential = forceRareFoil
      ? potentialRoll > 0.35 ? '高' : '中'
      : potentialRoll > 0.62 ? '高' : potentialRoll > 0.25 ? '中' : '低';

    return {
      uid: `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      cardId: tpl.id,
      foil,
      serial,
      rawPotential,
      grade: null, // null = Raw, 6..10 = PSA graded
      pulledDay: state.day,
    };
  };

  let cards;
  if (isGodPack) {
    cards = [
      makeCard('SSR', true),
      makeCard('SSR', true),
      makeCard(Math.random() < 0.6 ? 'UR' : 'SSR', true),
      makeCard('UR', true),
      makeCard(Math.random() < 0.72 ? 'PR' : 'UR', true),
    ];
  } else {
    cards = [makeCard(), makeCard(), makeCard(), makeCard(), makeCard()];

    // Pack slot-5 guarantees
    const maxTier = Math.max(...cards.map((c) => RARITY_CONFIG[getCardTemplate(c.cardId).rarity].tier));
    if (pack.id === 'gilded' && maxTier < 2) {
      cards[4] = makeCard('SR');
    } else if (pack.id === 'oracle' && maxTier < 3) {
      cards[4] = makeCard(Math.random() < 0.35 ? 'UR' : 'SSR');
    }
  }

  // Sort ascending by tier so the biggest hit is always the last card!
  cards.sort((a, b) => {
    const ta = RARITY_CONFIG[getCardTemplate(a.cardId).rarity].tier;
    const tb = RARITY_CONFIG[getCardTemplate(b.cardId).rarity].tier;
    return ta - tb;
  });

  cards.isGodPack = isGodPack;
  return cards;
}

export function gradeCardInstance(cardInst, tierMode, state) {
  // tierMode: 'standard' (¥60) or 'premium' (¥150, higher PSA 10 chance)
  const graderLvl = state.upgrades.grader || 0;
  let score = 0.35 + Math.random() * 0.55;

  if (cardInst.rawPotential === '高') score += 0.16;
  if (cardInst.rawPotential === '低') score -= 0.12;
  if (tierMode === 'premium') score += 0.14;
  score += graderLvl * 0.045;

  if (score >= 0.95) return 10;
  if (score >= 0.78) return 9;
  if (score >= 0.56) return 8;
  if (score >= 0.36) return 7;
  return 6;
}

const BUYER_ORDER_TEMPLATES = [
  {
    buyer: '🎩 神秘收藏家 · K老板',
    desc: '求购任意 1 张「浮世绘」题材卡，愿出 1.65 倍高价！',
    mult: 1.65,
    match: (c, tpl) => tpl.theme === '浮世绘',
  },
  {
    buyer: '📺 拆卡主播 · 老王',
    desc: '直播间急收任意 1 张「烫金」或「彩虹」工艺卡，1.75 倍秒结！',
    mult: 1.75,
    match: (c) => c.foil === 'gold-secret' || c.foil === 'rainbow-secret',
  },
  {
    buyer: '🏛️ 私人画廊馆长',
    desc: '收购任意 1 张「PSA 9 或 PSA 10」已评级卡，1.6 倍现金！',
    mult: 1.6,
    match: (c) => c.grade >= 9,
  },
  {
    buyer: '💎 卡圈大佬 · 龙哥',
    desc: '高价收任意 1 张「SSR 及以上」高罕卡，1.55 倍收购！',
    mult: 1.55,
    match: (c, tpl) => RARITY_CONFIG[tpl.rarity].tier >= 3,
  },
  {
    buyer: '✨ 工艺控买家',
    desc: '求购任意 1 张「宇宙星云」或「棱镜碎钻」工艺卡，1.7 倍！',
    mult: 1.7,
    match: (c) => c.foil === 'cosmos-holo' || c.foil === 'vstar-prism',
  },
  {
    buyer: '⚔️ 中世纪兵甲收藏家',
    desc: '高价求购任意 1 张「骑士」或「野兽」题材卡，1.65 倍现结！',
    mult: 1.65,
    match: (c, tpl) => tpl.theme === '骑士' || tpl.theme === '野兽',
  },
  {
    buyer: '🏺 古董文物鉴定师',
    desc: '急收任意 1 张「珍宝」题材古董卡，1.7 倍现金秒结！',
    mult: 1.7,
    match: (c, tpl) => tpl.theme === '珍宝',
  },
];

export function generateBuyerOrder(day = 1) {
  const idx = (day - 1 + Math.floor(Math.random() * BUYER_ORDER_TEMPLATES.length)) % BUYER_ORDER_TEMPLATES.length;
  return { id: `ord_${Date.now()}`, templateIdx: idx, completed: false };
}

export function getBuyerOrderSpec(order) {
  return BUYER_ORDER_TEMPLATES[order?.templateIdx || 0] || BUYER_ORDER_TEMPLATES[0];
}

// ============================================================================
// Walk-In Customer Haggle (神秘来客淘货捡漏)
// ============================================================================

const WALKIN_SELLERS = [
  { name: '旧货市场大叔', avatar: '🧥', quote: '家里老箱子翻出来的卡，老板你给掌掌眼？' },
  { name: '急用钱的学生', avatar: '🎒', quote: '下周交社团费，忍痛出一张压箱底的闪卡！' },
  { name: '海归旅人', avatar: '🧳', quote: '刚从东京秋叶原带回来的，识货的话一口价拿走！' },
  { name: '神秘斗篷客', avatar: '🕶️', quote: '这卡我自己看不准真假和品相，敢赌就开价吧。' },
  { name: '退坑老藏家', avatar: '🎩', quote: '退坑回血了，只要价钱别太离谱我就出手。' },
];

export function generateWalkInOffer(state) {
  const seller = WALKIN_SELLERS[Math.floor(Math.random() * WALKIN_SELLERS.length)];
  const luckLvl = state.upgrades.luck || 0;

  // Weighted toward exciting mid-to-high cards
  const rarity = weightedPick({
    R: 10,
    SR: 36,
    SSR: 34 + luckLvl * 2,
    UR: 14 + luckLvl * 1.5,
    PR: 6 + luckLvl,
  });
  const candidates = CARD_POOL.filter((c) => c.rarity === rarity);
  const tpl = candidates[Math.floor(Math.random() * candidates.length)];

  const foilMap = {
    'reverse-holo': 16,
    'regular-holo': 28,
    'cosmos-holo': 24,
    'vstar-prism': 16,
    'gold-secret': 10 + luckLvl * 1.5,
    'rainbow-secret': 6 + luckLvl * 1.2,
  };
  if (RARITY_CONFIG[rarity].tier >= 4) {
    foilMap['reverse-holo'] = 0;
  }
  const foil = weightedPick(foilMap);
  const serial = Math.random() < 0.16 + luckLvl * 0.015 ? Math.floor(Math.random() * 10) + 1 : null;
  const potRoll = Math.random();
  const rawPotential = potRoll > 0.5 ? '高' : potRoll > 0.2 ? '中' : '低';

  const card = {
    uid: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    cardId: tpl.id,
    foil,
    serial,
    rawPotential,
    grade: null,
    pulledDay: state.day,
  };

  const { value: realVal } = computeCardValue(card, state);
  // Asking price spans 0.72x (huge steal) to 1.28x (overpriced unless haggled!)
  const priceRatio = 0.72 + Math.random() * 0.56;
  const askPrice = Math.max(35, Math.round((realVal * priceRatio) / 5) * 5);
  const minPrice = Math.max(25, Math.round((askPrice * (0.62 + Math.random() * 0.16)) / 5) * 5);

  // Generate 3 honest but fuzzy clues
  const foilClue =
    foil === 'rainbow-secret' || foil === 'gold-secret'
      ? '卡面边缘透出极强的金彩反光'
      : foil === 'cosmos-holo' || foil === 'vstar-prism'
      ? '逆光隐约能看到星点或棱镜折光'
      : '表面有淡淡的经典金属光泽';
  const tier = RARITY_CONFIG[rarity].tier;
  const rarityClue =
    tier >= 4
      ? '沉甸甸的典藏卡厚感，气场惊人'
      : tier === 3
      ? '卡框纹饰华丽，疑似高罕'
      : '卡面工整，属于常见或进阶收藏档';
  const extraClue = serial
    ? '角落似乎印着烫金限量编号！'
    : rawPotential === '高'
    ? '四角极其尖锐，送检 PSA 潜力很高'
    : `题材似乎属于「${tpl.theme}」系列`;

  return {
    id: `wi_${Date.now()}`,
    sellerName: seller.name,
    avatar: seller.avatar,
    quote: seller.quote,
    askPrice,
    initialAsk: askPrice,
    minPrice,
    hagglesLeft: 2,
    status: 'active', // 'active' | 'bought' | 'walked'
    clues: [rarityClue, foilClue, extraClue],
    card,
  };
}

export function haggleWalkIn(offer) {
  if (!offer || offer.status !== 'active' || offer.hagglesLeft <= 0) {
    return { outcome: 'invalid' };
  }
  offer.hagglesLeft -= 1;

  // Higher risk on 2nd haggle, or if already near minPrice
  const cut = Math.max(10, Math.round((offer.askPrice * (0.16 + Math.random() * 0.08)) / 5) * 5);
  const proposed = offer.askPrice - cut;

  const walkChance = proposed < offer.minPrice ? 0.52 : offer.hagglesLeft === 0 ? 0.24 : 0.12;
  if (Math.random() < walkChance) {
    offer.status = 'walked';
    return { outcome: 'walked' };
  }

  offer.askPrice = Math.max(offer.minPrice, proposed);
  return { outcome: 'success', newPrice: offer.askPrice, saved: cut };
}

// ============================================================================
// Craft & Reforge (工坊：5合1升阶熔炉 + 全息工艺洗练台)
// ============================================================================

export const NEXT_RARITY = { R: 'SR', SR: 'SSR', SSR: 'UR', UR: 'PR' };
export const REFORGE_COST = 90;

export function craftUpgradeCards(cardUids, state) {
  if (!Array.isArray(cardUids) || cardUids.length !== 5) return null;
  const unique = [...new Set(cardUids)];
  if (unique.length !== 5) return null;

  const cards = unique
    .map((uid) => state.inventory.find((c) => c.uid === uid))
    .filter((c) => c && !state.showcaseIds.includes(c.uid));
  if (cards.length !== 5) return null;

  const baseRarity = getCardTemplate(cards[0].cardId).rarity;
  const targetRarity = NEXT_RARITY[baseRarity];
  if (!targetRarity) return null;
  if (!cards.every((c) => getCardTemplate(c.cardId).rarity === baseRarity)) return null;

  // Remove the 5 sacrificed cards
  const uidSet = new Set(unique);
  state.inventory = state.inventory.filter((c) => !uidSet.has(c.uid));

  // Roll upgraded card with boosted foil & serial odds
  const pool = CARD_POOL.filter((c) => c.rarity === targetRarity);
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const luckLvl = state.upgrades.luck || 0;
  const foil = weightedPick({
    'regular-holo': RARITY_CONFIG[targetRarity].tier >= 4 ? 8 : 26,
    'cosmos-holo': 28,
    'vstar-prism': 22,
    'gold-secret': 15 + luckLvl * 2,
    'rainbow-secret': 9 + luckLvl * 1.6,
  });
  const serial = Math.random() < 0.22 + luckLvl * 0.02 ? Math.floor(Math.random() * 10) + 1 : null;
  const rawPotential = Math.random() < 0.58 ? '高' : '中';

  const result = {
    uid: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    cardId: tpl.id,
    foil,
    serial,
    rawPotential,
    grade: null,
    pulledDay: state.day,
  };

  state.inventory.unshift(result);
  if (!state.discoveredIds.includes(result.cardId)) {
    state.discoveredIds.push(result.cardId);
  }
  return result;
}

export function reforgeCardFoil(targetUid, sacrificeUid, state) {
  if (!targetUid || !sacrificeUid || targetUid === sacrificeUid) return null;
  if (state.money < REFORGE_COST) return null;
  if (state.showcaseIds.includes(targetUid) || state.showcaseIds.includes(sacrificeUid)) return null;

  const target = state.inventory.find((c) => c.uid === targetUid);
  const sacrifice = state.inventory.find((c) => c.uid === sacrificeUid);
  if (!target || !sacrifice) return null;

  state.money -= REFORGE_COST;
  state.inventory = state.inventory.filter((c) => c.uid !== sacrificeUid);

  const luckLvl = state.upgrades.luck || 0;
  const weights = {
    'reverse-holo': 8,
    'regular-holo': 22,
    'cosmos-holo': 28,
    'vstar-prism': 22,
    'gold-secret': 13 + luckLvl * 2,
    'rainbow-secret': 7 + luckLvl * 1.8,
  };
  // Guarantee a different foil!
  delete weights[target.foil];
  const oldFoil = target.foil;
  target.foil = weightedPick(weights);
  return { card: target, oldFoil, newFoil: target.foil };
}

// ============================================================================
// Evening Auction House (晚间拍卖行心理博弈)
// ============================================================================

export const AUCTION_LISTING_FEE = 30;

export function createAuctionSession(cardInst, state) {
  const { value: baseVal } = computeCardValue(cardInst, state);
  const tpl = getCardTemplate(cardInst.cardId);
  const hypeLvl = state.upgrades.hype || 0;

  const bidderPool = [
    {
      name: 'K老板',
      avatar: '🎩',
      style: '豪爽藏家',
      loves: tpl.theme === '浮世绘' || cardInst.grade === 10,
      budgetMult: 1.55 + Math.random() * 0.45 + hypeLvl * 0.06,
      patience: 88,
    },
    {
      name: '主播老王',
      avatar: '📺',
      style: '热衷高工艺',
      loves: cardInst.foil === 'gold-secret' || cardInst.foil === 'rainbow-secret' || Boolean(cardInst.serial),
      budgetMult: 1.45 + Math.random() * 0.5 + hypeLvl * 0.06,
      patience: 80,
    },
    {
      name: '画廊馆长',
      avatar: '🏛️',
      style: '冷静稳健',
      loves: tpl.theme === '神话' || tpl.theme === '幻境' || cardInst.grade >= 9,
      budgetMult: 1.4 + Math.random() * 0.45 + hypeLvl * 0.06,
      patience: 96,
    },
  ];

  const bidders = bidderPool.map((b) => ({
    ...b,
    maxBudget: Math.round(baseVal * (b.budgetMult + (b.loves ? 0.35 : 0))),
    active: true,
  }));

  const startBid = Math.max(20, Math.round((baseVal * 0.92) / 5) * 5);
  const starter = bidders[Math.floor(Math.random() * bidders.length)];

  return {
    card: cardInst,
    baseVal,
    currentBid: startBid,
    leadingBidder: starter.name,
    round: 1,
    bidders,
    status: 'bidding', // 'bidding' | 'sold' | 'unsold'
    logs: [
      `🔨 拍品「${tpl.name}」登台！市场估值 ¥${baseVal}，${starter.avatar} ${starter.name} 率先举牌 ¥${startBid}！`,
    ],
  };
}

export function stepAuctionAction(session, action) {
  if (!session || session.status !== 'bidding') return session;

  if (action === 'gavel') {
    session.status = 'sold';
    session.logs.unshift(`✅ 落槌成交！${session.leadingBidder} 以 ¥${session.currentBid} 成功拍下！`);
    return session;
  }

  session.round += 1;
  const isRisky = action === 'hype';
  const hypeSuccess = !isRisky || Math.random() < 0.66;

  // Drain bidder patience
  session.bidders.forEach((b) => {
    if (!b.active) return;
    const drain = isRisky
      ? hypeSuccess ? 26 + Math.floor(Math.random() * 14) : 42 + Math.floor(Math.random() * 18)
      : 18 + Math.floor(Math.random() * 14);
    b.patience = Math.max(0, b.patience - drain);
    if (b.patience <= 0 || session.currentBid >= b.maxBudget) {
      b.active = false;
    }
  });

  const willing = session.bidders.filter((b) => b.active && b.maxBudget > session.currentBid);
  if (willing.length === 0) {
    session.status = 'unsold';
    session.logs.unshift('💨 喊价过高，全场买家全部离席——本场流拍！卡牌已退回卡册。');
    return session;
  }

  if (isRisky && !hypeSuccess) {
    session.logs.unshift('😅 渲染稀缺度翻车，台下嘘声一片，买家耐心大减！');
    return session;
  }

  // Pick a willing bidder (prefer someone other than current leader if possible)
  const challengers = willing.filter((b) => b.name !== session.leadingBidder);
  const bidder =
    challengers.length > 0
      ? challengers[Math.floor(Math.random() * challengers.length)]
      : willing[0];

  const stepPct = isRisky ? 0.22 + Math.random() * 0.16 : 0.11 + Math.random() * 0.09;
  const rawNext = Math.round((session.currentBid + Math.max(15, session.baseVal * stepPct)) / 5) * 5;
  const nextBid = Math.min(bidder.maxBudget, Math.max(session.currentBid + 10, rawNext));

  session.currentBid = nextBid;
  session.leadingBidder = bidder.name;

  const line = isRisky
    ? `🔥 稀缺度炒作奏效！${bidder.avatar} ${bidder.name} 激动暴涨举牌至 ¥${nextBid}！`
    : `✨ 3D 光学细节惊艳全场，${bidder.avatar} ${bidder.name} 加价至 ¥${nextBid}！`;
  session.logs.unshift(line);
  return session;
}

// ============================================================================
// 3v3 Holo Arena (闪卡擂台赛 — 盘活 HP / ATK / 技能 / 工艺 / PSA 加成)
// ============================================================================

export const FOIL_COMBAT_BONUS = {
  'reverse-holo': { atkMult: 1.0, hpMult: 1.0, crit: 0.08, perk: '稳固防线' },
  'regular-holo': { atkMult: 1.08, hpMult: 1.06, crit: 0.12, perk: '均衡镭射' },
  'cosmos-holo': { atkMult: 1.15, hpMult: 1.2, crit: 0.16, perk: '星云护盾' },
  'vstar-prism': { atkMult: 1.24, hpMult: 1.14, crit: 0.22, perk: '棱镜破甲' },
  'gold-secret': { atkMult: 1.36, hpMult: 1.24, crit: 0.26, perk: '纯金威压' },
  'rainbow-secret': { atkMult: 1.46, hpMult: 1.3, crit: 0.34, perk: '彩虹暴击' },
};

const GRADE_COMBAT_MULT = { 6: 0.96, 7: 1.0, 8: 1.12, 9: 1.28, 10: 1.55 };

export function computeBattleStats(cardInst) {
  const tpl = getCardTemplate(cardInst.cardId);
  const foilBonus = FOIL_COMBAT_BONUS[cardInst.foil] || FOIL_COMBAT_BONUS['reverse-holo'];
  const gradeMult = cardInst.grade ? GRADE_COMBAT_MULT[cardInst.grade] || 1 : 1;
  const serialMult = cardInst.serial ? (cardInst.serial === 1 ? 1.22 : 1.12) : 1;

  const maxHp = Math.round(tpl.hp * foilBonus.hpMult * gradeMult * serialMult);
  const atk = Math.round(tpl.atk * foilBonus.atkMult * gradeMult * serialMult);
  const crit = Math.min(0.65, foilBonus.crit + (cardInst.grade === 10 ? 0.1 : 0));
  const power = Math.round(maxHp * 0.55 + atk * 1.45 * (1 + crit));

  return { maxHp, atk, crit, power, perk: foilBonus.perk, tpl, foil: getFoilInfo(cardInst.foil) };
}

const ARENA_RIVALS = [
  { title: '青铜挑战者 · 小明', avatar: '🧢', reward: 150, rarities: ['R', 'R', 'SR'], foils: ['reverse-holo', 'regular-holo'], gradeChance: 0 },
  { title: '白银卡友 · 阿强', avatar: '🎧', reward: 260, rarities: ['R', 'SR', 'SSR'], foils: ['regular-holo', 'cosmos-holo'], gradeChance: 0.2 },
  { title: '黄金馆长 · 薇薇安', avatar: '👑', reward: 420, rarities: ['SR', 'SSR', 'UR'], foils: ['cosmos-holo', 'vstar-prism', 'gold-secret'], gradeChance: 0.45 },
  { title: '传说冠军 · 龙哥', avatar: '🐉', reward: 680, rarities: ['SSR', 'UR', 'PR'], foils: ['vstar-prism', 'gold-secret', 'rainbow-secret'], gradeChance: 0.75 },
];

export function generateArenaOpponent(arenaWins = 0) {
  const tierIdx = Math.min(ARENA_RIVALS.length - 1, Math.floor(arenaWins / 2));
  const cfg = ARENA_RIVALS[tierIdx];
  const extraScale = Math.max(0, arenaWins - 6);
  const reward = cfg.reward + extraScale * 95;

  const team = cfg.rarities.map((rar, idx) => {
    const pool = CARD_POOL.filter((c) => c.rarity === rar);
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const foil = cfg.foils[Math.floor(Math.random() * cfg.foils.length)];
    const grade = Math.random() < cfg.gradeChance ? (Math.random() < 0.35 ? 10 : 9) : null;
    const serial = tierIdx >= 3 && idx === 2 ? 1 : null;
    return {
      uid: `opp_${Date.now()}_${idx}`,
      cardId: tpl.id,
      foil,
      serial,
      rawPotential: '高',
      grade,
      pulledDay: 1,
    };
  });

  const totalPower = team.reduce((s, c) => s + computeBattleStats(c).power, 0);
  return {
    title: extraScale > 0 ? `${cfg.title} (★+${extraScale})` : cfg.title,
    avatar: cfg.avatar,
    reward,
    team,
    totalPower,
  };
}
