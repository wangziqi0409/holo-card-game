/**
 * 单机 AI：对每个候选动作克隆状态做一步推演，按局面评分贪心选择。
 * level 0 = 新手（评分噪声大、常直接打脸），1 = 普通，2 = 困难（无噪声）。
 */
import { CARDS } from './cards.js';
import {
  canPlayCard, canUsePower, canAttack, attackTargets, playCard, usePower, attack, other,
} from './engine.js';

const NOISE = [9, 3, 0];
const FACE_WEIGHT = [1.6, 1.25, 1.1];

function minionValue(m) {
  if (m.hp <= 0 || m.destroyed) return 0;
  let v = m.atk * 1.2 + m.hp + 1;
  const k = m.kw;
  if (k.taunt) v += 1.5;
  if (k.shield) v += m.atk * 0.6 + 1;
  if (k.reborn) v += m.atk * 0.7 + 1.5;
  if (k.elusive) v += 1.2;
  if (k.windfury) v += m.atk * 0.8;
  if (k.lifesteal) v += m.atk * 0.4;
  if (k.stealth) v += 1;
  if (k.poison) v += 3;
  if (m.endTurn?.length) v += 2.5;
  if (m.death?.length) v += 2;
  if (m.frozen) v *= 0.75;
  return v;
}

export function evaluate(state, me, level = 2) {
  if (state.over) {
    if (state.winner === me) return 1e6;
    if (state.winner === 'draw') return -5e5;
    return -1e6;
  }
  const a = state.sides[me];
  const b = state.sides[other(me)];
  const heroScore = (h) => {
    const eff = h.hp + h.armor;
    // 血量越低越危险，额外惩罚
    return eff + (eff < 10 ? (eff - 10) * 0.8 : 0);
  };
  let score = heroScore(a.hero) - heroScore(b.hero) * FACE_WEIGHT[level];
  score += a.board.reduce((s, m) => s + minionValue(m), 0);
  score -= b.board.reduce((s, m) => s + minionValue(m), 0) * 1.05;
  score += Math.min(a.hand.length, 7) * 1.6;
  return score;
}

function simulate(state, fn) {
  const clone = structuredClone(state);
  clone.events = [];
  clone.log = [];
  return fn(clone) ? clone : null;
}

/** 生成所有候选动作 */
function candidates(state, me) {
  const s = state.sides[me];
  const list = [];
  for (const c of s.hand) {
    if (c.cardId === 'spark') continue;
    const chk = canPlayCard(state, me, c.uid);
    if (!chk.ok) continue;
    if (chk.targets) {
      for (const t of chk.targets) list.push({ type: 'play', handUid: c.uid, target: t, cost: chk.def.cost });
    } else {
      list.push({ type: 'play', handUid: c.uid, target: null, cost: chk.def.cost });
    }
  }
  const pw = canUsePower(state, me);
  if (pw.ok) {
    if (pw.targets) for (const t of pw.targets) list.push({ type: 'power', target: t, cost: 2 });
    else list.push({ type: 'power', target: null, cost: 2 });
  }
  for (const m of s.board) {
    if (!canAttack(state, m)) continue;
    for (const t of attackTargets(state, m)) list.push({ type: 'attack', from: m.uid, target: t, cost: 0 });
  }
  return list;
}

function apply(state, me, act) {
  if (act.type === 'play') return playCard(state, me, act.handUid, act.target);
  if (act.type === 'power') return usePower(state, me, act.target);
  if (act.type === 'attack') return attack(state, act.from, act.target);
  return false;
}

/**
 * 返回下一步动作；null 表示结束回合。
 */
export function planNextAction(state, me, level = 1) {
  const s = state.sides[me];
  const base = evaluate(state, me, level);
  const noise = NOISE[level];

  let best = null;
  let bestScore = -Infinity;
  for (const act of candidates(state, me)) {
    const res = simulate(state, (st) => apply(st, me, act));
    if (!res) continue;
    let score = evaluate(res, me, level) - base;
    // 鼓励把灵感用掉（避免囤牌不出）
    score += act.cost * 0.35;
    // 技能优先级低于出牌：放在最后用掉剩余灵感
    if (act.type === 'power') score -= 1.2;
    score += (Math.random() - 0.5) * noise;
    if (score > bestScore) {
      bestScore = score;
      best = act;
    }
  }

  // 灵感火花：若多 1 点灵感就能打出更贵的牌，就先用掉它
  const spark = s.hand.find((c) => c.cardId === 'spark');
  if (spark) {
    const enables = s.hand.some((c) => c.cardId !== 'spark' && CARDS[c.cardId].cost === s.mana + 1);
    if (enables && (!best || best.type !== 'attack')) return { type: 'play', handUid: spark.uid, target: null };
  }

  if (best && bestScore > 0.25) return best;
  return null;
}

export function applyAction(state, me, act) {
  return apply(state, me, act);
}
