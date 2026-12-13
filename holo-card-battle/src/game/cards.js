/**
 * 卡牌对战数值表
 * 卡面/画作/题材取自 holo-card-shop 的 60 张馆藏卡池，这里只定义对战属性。
 *
 * 效果描述格式：
 *   { do: 动作, target: 目标, amount, atk, hp, kw, token, count, times, filter, per, if }
 *   target 以 "choose:" 开头表示需要玩家手动指定目标。
 */
import { CARD_POOL } from '../../../holo-card-shop/js/cardPool.js';

// Vite 下走 BASE_URL；在 Node 里跑平衡模拟时没有 import.meta.env
const IMG_BASE = `${import.meta.env?.BASE_URL ?? '/'}cards/`;

export const KEYWORDS = {
  taunt: { name: '守护', desc: '敌方必须优先攻击具有守护的随从。' },
  charge: { name: '冲锋', desc: '登场当回合即可攻击任意敌方目标。' },
  rush: { name: '突袭', desc: '登场当回合即可攻击敌方随从（不能攻击英雄）。' },
  shield: { name: '护盾', desc: '抵挡下一次受到的伤害。' },
  reborn: { name: '复生', desc: '首次阵亡后以 1 点生命复活（并移除复生）。' },
  elusive: { name: '魔免', desc: '无法被敌方法术或英雄技能选为目标。' },
  windfury: { name: '连击', desc: '每回合可以攻击两次。' },
  lifesteal: { name: '汲取', desc: '造成伤害时，为你的英雄恢复等量生命。' },
  stealth: { name: '隐匿', desc: '主动攻击前无法被敌方选为目标。' },
  poison: { name: '致命', desc: '对随从造成伤害即可将其消灭。' },
};

export const THEMES = {
  神话: { color: '#f5c451', glyph: '☀' },
  浮世绘: { color: '#38bdf8', glyph: '≋' },
  幻境: { color: '#c084fc', glyph: '✧' },
  野兽: { color: '#fb923c', glyph: '♞' },
  骑士: { color: '#cbd5e1', glyph: '⛨' },
  珍宝: { color: '#34d399', glyph: '◈' },
};

export const RARITY = {
  R: { name: '稀有', color: '#60a5fa', max: 2 },
  SR: { name: '超稀有', color: '#34d399', max: 2 },
  SSR: { name: '极稀有', color: '#c084fc', max: 2 },
  UR: { name: '典藏秘罕', color: '#fbbf24', max: 1 },
  PR: { name: '彩虹异画', color: '#f472b6', max: 1 },
  T: { name: '衍生', color: '#94a3b8', max: 0 },
};

/* 珍宝题材的卡全部是法术（宝物），其余是随从 */
const DESIGN = {
  // ---------------- 神话：护盾 · 治疗 · 重型终结 ----------------
  hydra: { cost: 7, atk: 5, hp: 5, death: [{ do: 'summon', token: 'hydra-head', count: 2 }] },
  'apollo-chariot': { cost: 7, atk: 6, hp: 5, play: [{ do: 'damage', target: 'all_enemies', amount: 2 }] },
  'gods-giants': { cost: 9, atk: 8, hp: 8, play: [{ do: 'destroy', target: 'all_other_minions' }] },
  'elgreco-ascension': {
    cost: 8, atk: 5, hp: 8, kw: ['taunt', 'shield'],
    play: [{ do: 'heal', target: 'friendly_hero', amount: 8 }, { do: 'buff', target: 'other_friendly_minions', kw: ['shield'] }],
  },
  'st-george': { cost: 6, atk: 5, hp: 5, kw: ['shield'], play: [{ do: 'destroy', target: 'choose:enemy_minion', filter: { minAtk: 5 } }] },
  'archangel-michael': { cost: 6, atk: 5, hp: 4, kw: ['charge', 'shield'] },
  'botticelli-angels': { cost: 5, atk: 3, hp: 6, play: [{ do: 'heal', target: 'all_friendly', amount: 4 }] },
  'winged-figure': { cost: 4, atk: 3, hp: 4, kw: ['taunt', 'shield'] },
  'moreau-inspiration': { cost: 3, atk: 2, hp: 3, play: [{ do: 'draw', amount: 1 }] },
  'diana-forest': { cost: 3, atk: 3, hp: 2, play: [{ do: 'damage', target: 'choose:any', amount: 2 }] },
  'jupiter-venus': { cost: 4, atk: 3, hp: 4, play: [{ do: 'buff', target: 'choose:friendly_minion', atk: 2, hp: 2 }] },

  // ---------------- 浮世绘：节奏 · 冻结 · 隐匿 · 衍生物 ----------------
  'fuji-storm': { cost: 8, atk: 6, hp: 6, play: [{ do: 'damage', target: 'random_enemy', amount: 1, times: 8 }] },
  'great-wave': { cost: 5, atk: 4, hp: 5, play: [{ do: 'freeze', target: 'all_enemy_minions' }] },
  'utamaro-goldfish': { cost: 4, atk: 3, hp: 3, kw: ['stealth'], death: [{ do: 'draw', amount: 2 }] },
  'snow-cranes': { cost: 3, atk: 2, hp: 3, play: [{ do: 'summon', token: 'crane', count: 1 }] },
  'tenryu-ferry': { cost: 2, atk: 3, hp: 2, kw: ['stealth'] },
  'hamamatsu-pine': { cost: 2, atk: 1, hp: 4, endTurn: [{ do: 'heal', target: 'friendly_hero', amount: 2 }] },
  'omori-seaweed': { cost: 2, atk: 2, hp: 3, kw: ['windfury'] },
  'utamaro-lots': { cost: 1, atk: 1, hp: 1, play: [{ do: 'draw', amount: 1 }] },

  // ---------------- 幻境：范围控制 · 成长 · 变形 ----------------
  'day-of-god': {
    cost: 8, atk: 6, hp: 6,
    play: [{ do: 'buff', target: 'other_friendly_minions', atk: 2, hp: 2 }, { do: 'heal', target: 'friendly_hero', amount: 5 }],
  },
  'water-lilies': { cost: 6, atk: 4, hp: 7, endTurn: [{ do: 'heal', target: 'all_friendly', amount: 2 }] },
  'bewitched-mill': { cost: 5, atk: 4, hp: 4, play: [{ do: 'transform', target: 'choose:enemy_minion', token: 'mill-shard' }] },
  'kandinsky-cannons': { cost: 7, atk: 5, hp: 5, play: [{ do: 'damage', target: 'all_other_minions', amount: 3 }] },
  'munch-scream': { cost: 6, atk: 5, hp: 6, play: [{ do: 'silence', target: 'all_enemy_minions' }] },
  'monet-wheatstacks': { cost: 6, atk: 4, hp: 6, endTurn: [{ do: 'buff', target: 'other_friendly_minions', atk: 1, hp: 1 }] },
  'flower-clouds': { cost: 5, atk: 4, hp: 5, play: [{ do: 'buff', target: 'choose:friendly_minion', atk: 2, hp: 2, kw: ['stealth'] }] },
  'poets-garden': { cost: 4, atk: 3, hp: 4, endTurn: [{ do: 'buff', target: 'random_other_friendly_minion', atk: 2 }] },
  'turner-boats': { cost: 5, atk: 4, hp: 4, play: [{ do: 'damage', target: 'choose:enemy_minion', amount: 4 }] },
  'vangogh-portrait': { cost: 4, atk: 3, hp: 4, kw: ['windfury'] },
  'nocturne-gold': { cost: 3, atk: 2, hp: 4, kw: ['stealth', 'lifesteal'] },
  'monet-cliffwalk': { cost: 2, atk: 2, hp: 3, play: [{ do: 'heal', target: 'friendly_hero', amount: 3 }] },
  'kandinsky-poplars': { cost: 3, atk: 3, hp: 3, play: [{ do: 'damage', target: 'random_enemy', amount: 2 }] },
  'storm-barks': { cost: 3, atk: 4, hp: 3 },
  'black-angel': { cost: 2, atk: 1, hp: 2, kw: ['poison'] },
  'moonrise-mist': { cost: 1, atk: 1, hp: 2, endTurn: [{ do: 'buff', target: 'self', atk: 1 }] },
  'marseille-bay': { cost: 2, atk: 2, hp: 3, kw: ['lifesteal'] },

  // ---------------- 野兽：冲锋 · 抱团 ----------------
  'iron-dragon': { cost: 8, atk: 7, hp: 7, kw: ['charge'] },
  'lion-hunt': { cost: 5, atk: 4, hp: 4, kw: ['charge'], play: [{ do: 'buff', target: 'self', atk: 1, hp: 1, per: { theme: '野兽' } }] },
  tiger: { cost: 3, atk: 3, hp: 2, kw: ['charge'] },
  'lion-rider': { cost: 4, atk: 4, hp: 4, play: [{ if: { theme: '野兽' }, do: 'buff', target: 'self', kw: ['charge'] }] },
  'royal-elephant': { cost: 5, atk: 4, hp: 7, kw: ['taunt'] },
  'song-of-lark': { cost: 1, atk: 1, hp: 2, play: [{ do: 'buff', target: 'choose:friendly_minion', atk: 1, hp: 1 }] },

  // ---------------- 骑士：守护 · 护盾 · 列阵 ----------------
  'gold-tourney': { cost: 5, atk: 4, hp: 5, kw: ['taunt', 'shield'] },
  'saint-martin': { cost: 5, atk: 4, hp: 4, play: [{ do: 'buff', target: 'other_friendly_minions', atk: 1, hp: 1 }] },
  'teutonic-shield': { cost: 4, atk: 2, hp: 6, kw: ['taunt'], play: [{ do: 'armor', amount: 4 }] },
  'samurai-blade': { cost: 3, atk: 3, hp: 2, kw: ['shield'] },
  'snow-lancer': { cost: 4, atk: 4, hp: 3, kw: ['charge'] },
  'moorish-shield': { cost: 3, atk: 2, hp: 4, kw: ['taunt'], play: [{ if: { theme: '骑士' }, do: 'buff', target: 'self', kw: ['shield'] }] },
  'knight-armor': { cost: 2, atk: 1, hp: 4, kw: ['taunt'] },
  'tourney-steel': { cost: 2, atk: 3, hp: 2, play: [{ do: 'damage', target: 'choose:enemy_minion', amount: 1 }] },
  'foot-pavise': { cost: 3, atk: 2, hp: 5, kw: ['taunt'] },
  'baselard-blade': { cost: 1, atk: 2, hp: 1 },

  // ---------------- 珍宝：法术 ----------------
  'astrolabe-gold': { cost: 5, play: [{ do: 'draw', amount: 3 }, { do: 'armor', amount: 3 }] },
  'pharaoh-mask': { cost: 5, play: [{ do: 'destroy', target: 'choose:enemy_minion', healHero: true }] },
  'golden-buddha': { cost: 5, play: [{ do: 'silence', target: 'all_enemy_minions' }, { do: 'armor', amount: 6 }] },
  'stained-glass': { cost: 4, play: [{ do: 'damage', target: 'all_enemy_minions', amount: 2 }] },
  'elector-dagger': { cost: 2, play: [{ do: 'damage', target: 'choose:any', amount: 3 }] },
  'scarab-ring': { cost: 1, play: [{ do: 'damage', target: 'choose:enemy', amount: 2 }, { do: 'heal', target: 'friendly_hero', amount: 2 }] },
  'caesar-coin': { cost: 2, play: [{ do: 'damage', target: 'choose:enemy_minion', amount: 2 }, { do: 'draw', amount: 1 }] },
  'athena-owl': { cost: 1, play: [{ do: 'buff', target: 'choose:friendly_minion', atk: 1, hp: 2, kw: ['taunt'] }] },

  // ---------------- 扩展包 II (+16 新卡：突袭 · 复生 · 魔免 · 回手 · 策反 · 镜像 · 手牌强化) ----------------
  'phoenix-screen': { cost: 7, atk: 5, hp: 5, kw: ['reborn'], death: [{ do: 'damage', target: 'all_enemies', amount: 2 }] },
  'la-peri': { cost: 7, atk: 5, hp: 6, kw: ['elusive', 'shield'], play: [{ do: 'buff_hand', atk: 1, hp: 1 }] },
  'medusa-gaze': { cost: 6, atk: 4, hp: 5, kw: ['poison'], play: [{ do: 'freeze', target: 'all_enemy_minions' }] },
  'water-spirit': { cost: 5, atk: 4, hp: 5, kw: ['elusive'], play: [{ do: 'bounce', target: 'choose:enemy_minion' }] },
  'joust-armor': { cost: 6, atk: 5, hp: 5, kw: ['rush', 'reborn'] },
  'osiris-statue': { cost: 3, play: [{ do: 'draw', amount: 2 }, { do: 'buff_hand', atk: 1, hp: 1 }] },
  'mirror-bronze': { cost: 4, play: [{ do: 'copy_summon', target: 'choose:friendly_minion' }] },
  'hourglass-gold': { cost: 3, play: [{ do: 'bounce', target: 'choose:enemy_minion' }, { do: 'draw', amount: 1 }] },
  'dragon-ewer': { cost: 4, play: [{ do: 'steal', target: 'choose:enemy_minion', filter: { maxAtk: 3 } }] },
  'knights-lances': { cost: 4, atk: 4, hp: 4, kw: ['rush'], play: [{ do: 'buff', target: 'self', atk: 1, hp: 0, per: { theme: '骑士' } }] },
  'wounded-leopard': { cost: 3, atk: 3, hp: 2, kw: ['rush', 'poison'] },
  'sphinx-guardian': { cost: 4, atk: 3, hp: 4, kw: ['taunt', 'reborn'] },
  'saint-lazare': { cost: 4, atk: 3, hp: 5, kw: ['elusive'], endTurn: [{ do: 'add_card', token: 'spark', count: 1 }] },
  'roman-necklace': { cost: 3, play: [{ do: 'buff', target: 'choose:friendly_minion', atk: 2, hp: 2, kw: ['taunt', 'shield'] }] },
  'dragon-dish': { cost: 2, play: [{ do: 'damage', target: 'choose:enemy_minion', amount: 3, onKill: [{ do: 'armor', amount: 3 }, { do: 'draw', amount: 1 }] }] },
  'siege-helmet': { cost: 2, atk: 2, hp: 3, kw: ['taunt', 'elusive'] },
};

/* 衍生卡（不能放进牌组） */
const TOKEN_DEFS = [
  { id: 'hydra-head', name: '九头蛇首', theme: '神话', type: 'minion', cost: 3, atk: 3, hp: 3, art: 'hydra.jpg', pos: '70% 30%' },
  { id: 'crane', name: '雪羽白鹤', theme: '浮世绘', type: 'minion', cost: 2, atk: 2, hp: 2, art: 'snow-cranes.jpg', pos: '30% 40%' },
  { id: 'mill-shard', name: '磨坊碎片', theme: '幻境', type: 'minion', cost: 1, atk: 1, hp: 1, art: 'bewitched-mill.jpg', pos: '80% 70%' },
  { id: 'ink-sprite', name: '墨灵', theme: '浮世绘', type: 'minion', cost: 1, atk: 1, hp: 1, art: 'great-wave.jpg', pos: '20% 50%' },
  { id: 'shadow-blade', name: '影刃', theme: '骑士', type: 'minion', cost: 1, atk: 2, hp: 1, kw: ['rush'], art: 'samurai-blade.jpg', pos: '50% 35%' },
  { id: 'spark', name: '灵感火花', theme: '珍宝', type: 'spell', cost: 0, art: 'astrolabe-gold.jpg', pos: '50% 50%', play: [{ do: 'mana', amount: 1 }] },
];

/* ---------------- 文本自动生成（保证描述与实际效果一致） ---------------- */

const TARGET_NOUN = {
  'choose:any': '一个角色',
  'choose:enemy': '一个敌人',
  'choose:enemy_minion': '一个敌方随从',
  'choose:friendly_minion': '一个友方随从',
  'choose:minion': '一个随从',
  'choose:friendly': '一个友方角色',
  self: '该随从',
  friendly_hero: '你的英雄',
  enemy_hero: '敌方英雄',
  all_enemies: '所有敌人',
  all_enemy_minions: '所有敌方随从',
  all_friendly_minions: '所有友方随从',
  other_friendly_minions: '其他友方随从',
  all_minions: '所有随从',
  all_other_minions: '所有其他随从',
  all_friendly: '所有友方角色',
  random_enemy: '一个随机敌人',
  random_enemy_minion: '一个随机敌方随从',
  random_friendly_minion: '一个随机友方随从',
  random_other_friendly_minion: '另一个随机友方随从',
};

const tokenLookup = () => TOKENS;

function kwList(kw) {
  return kw.map((k) => KEYWORDS[k].name).join('和');
}

export function describeEffect(e) {
  const n = TARGET_NOUN[e.target] || '';
  let s = '';
  switch (e.do) {
    case 'damage':
      if (e.times) s = `造成 ${e.amount * e.times} 点伤害，随机分配到所有敌人身上`;
      else s = e.target === 'choose:any' ? `造成 ${e.amount} 点伤害` : `对${n}造成 ${e.amount} 点伤害`;
      if (e.onKill?.length) s += `，若消灭目标则${e.onKill.map(describeEffect).join('并')}`;
      break;
    case 'heal':
      s = `为${n}恢复 ${e.amount} 点生命`;
      break;
    case 'buff': {
      const parts = [];
      if (e.atk || e.hp) parts.push(e.hp ? `+${e.atk || 0}/+${e.hp}` : `+${e.atk} 攻击力`);
      if (e.kw) parts.push(kwList(e.kw));
      const gain = `获得${parts.join('和')}`;
      s = e.target === 'self' ? gain : `使${n}${gain}`;
      if (e.per) s = `每有一个其他友方${e.per.theme}，${s}`;
      break;
    }
    case 'draw':
      s = `抽 ${e.amount} 张牌`;
      break;
    case 'summon': {
      const t = tokenLookup()[e.token];
      s = `召唤 ${e.count > 1 ? e.count + ' 个' : '一个'} ${t.atk}/${t.hp} 的${t.name}`;
      break;
    }
    case 'armor':
      s = `获得 ${e.amount} 点护甲`;
      break;
    case 'destroy':
      s = `消灭${n}`;
      if (e.filter?.minAtk) s = `消灭一个攻击力不低于 ${e.filter.minAtk} 的敌方随从`;
      if (e.healHero) s += '，为你的英雄恢复等同于其生命值的生命';
      break;
    case 'transform': {
      const t = tokenLookup()[e.token];
      s = `将${n}变成 ${t.atk}/${t.hp} 的${t.name}`;
      break;
    }
    case 'freeze':
      s = `冻结${n}`;
      break;
    case 'silence':
      s = `沉默${n}`;
      break;
    case 'mana':
      s = `本回合获得 ${e.amount} 点灵感`;
      break;
    case 'bounce':
      s = `将${n}移回其拥有者的手牌`;
      break;
    case 'steal':
      s = e.filter?.maxAtk ? `策反一个攻击力不高于 ${e.filter.maxAtk} 的敌方随从` : `策反${n}`;
      break;
    case 'copy_summon':
      s = `召唤一个${n}的复制`;
      break;
    case 'buff_hand':
      s = e.random
        ? `使手牌中一个随机随从获得 +${e.atk || 0}/+${e.hp || 0}`
        : `使你手牌中所有随从获得 +${e.atk || 0}/+${e.hp || 0}`;
      break;
    case 'add_card': {
      const t = tokenLookup()[e.token];
      s = `将 ${e.count > 1 ? e.count + ' 张' : '一张'}「${t.name}」置入手牌`;
      break;
    }
    default:
      s = e.do;
  }
  if (e.if?.theme) s = `若你控制其他${e.if.theme}随从，${s}`;
  return s;
}

function describeCard(def) {
  const lines = [];
  if (def.kw?.length) lines.push(kwList(def.kw));
  const join = (arr) => arr.map(describeEffect).join('；');
  if (def.play?.length) lines.push(def.type === 'spell' ? join(def.play) : `登场：${join(def.play)}`);
  if (def.death?.length) lines.push(`遗言：${join(def.death)}`);
  if (def.endTurn?.length) lines.push(`回合结束：${join(def.endTurn)}`);
  return lines.join('。') + (lines.length ? '。' : '');
}

export function targetSpecOf(effects) {
  const e = (effects || []).find((x) => typeof x.target === 'string' && x.target.startsWith('choose:'));
  return e ? { kind: e.target.slice(7), filter: e.filter || null } : null;
}

/* ---------------- 组装 ---------------- */

export const CARDS = {};
export const TOKENS = {};

for (const base of CARD_POOL) {
  const d = DESIGN[base.id];
  if (!d) throw new Error(`缺少对战数值: ${base.id}`);
  const type = base.theme === '珍宝' ? 'spell' : 'minion';
  const def = {
    id: base.id,
    name: base.name,
    enName: base.enName,
    artist: base.artist,
    theme: base.theme,
    rarity: base.rarity,
    palette: base.palette,
    flavor: base.skillDesc,
    image: IMG_BASE + base.image.split('/').pop(),
    imagePos: 'center 28%',
    type,
    cost: d.cost,
    atk: type === 'minion' ? d.atk : 0,
    hp: type === 'minion' ? d.hp : 0,
    kw: d.kw || [],
    play: d.play || [],
    death: d.death || [],
    endTurn: d.endTurn || [],
    collectible: true,
  };
  CARDS[def.id] = def;
}

for (const t of TOKEN_DEFS) {
  const def = {
    ...t,
    rarity: 'T',
    palette: CARDS[t.art.replace('.jpg', '')]?.palette || ['#111', '#222', '#94a3b8', '#e2e8f0'],
    image: IMG_BASE + t.art,
    imagePos: t.pos,
    atk: t.atk || 0,
    hp: t.hp || 0,
    kw: t.kw || [],
    play: t.play || [],
    death: [],
    endTurn: [],
    collectible: false,
  };
  TOKENS[def.id] = def;
  CARDS[def.id] = def;
}

for (const def of Object.values(CARDS)) {
  def.text = describeCard(def);
  def.target = targetSpecOf(def.play);
}

export const COLLECTIBLE = Object.values(CARDS).filter((c) => c.collectible);
