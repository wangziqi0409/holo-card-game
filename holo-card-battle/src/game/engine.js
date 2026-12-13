/**
 * 对战规则引擎（纯数据，无 DOM）
 * 所有状态都是可被 structuredClone 的普通对象，AI 通过克隆状态做推演。
 */
import { CARDS, KEYWORDS } from './cards.js';
import { POWERS } from './decks.js';

export const MAX_BOARD = 7;
export const MAX_HAND = 10;
export const MAX_MANA = 10;

export const other = (id) => (id === 'player' ? 'enemy' : 'player');

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function emit(state, type, data = {}) {
  state.events.push({ type, ...data });
}

function log(state, text, side = null) {
  state.log.push({ text, side, turn: state.round });
  if (state.log.length > 80) state.log.shift();
}

function makeSide(state, id, cfg) {
  return {
    id,
    name: cfg.name,
    portrait: cfg.portrait,
    hero: { uid: `${id}-hero`, owner: id, isHero: true, hp: cfg.hp, maxHp: cfg.hp, armor: 0 },
    mana: 0,
    maxMana: 0,
    deck: shuffle([...cfg.deck]),
    hand: [],
    board: [],
    power: cfg.power,
    powerUsed: false,
    fatigue: 0,
  };
}

export function createGame({ player, enemy, first = Math.random() < 0.5 ? 'player' : 'enemy' }) {
  const state = {
    seq: 1,
    turn: 0,
    round: 0,
    active: null,
    first,
    over: false,
    winner: null,
    events: [],
    log: [],
    sides: {},
  };
  state.sides.player = makeSide(state, 'player', player);
  state.sides.enemy = makeSide(state, 'enemy', enemy);
  const second = other(first);
  drawCards(state, first, 3, true);
  drawCards(state, second, 4, true);
  addToHand(state, second, 'spark');
  log(state, `${state.sides[first].name} 获得先手`);
  startTurn(state, first);
  return state;
}

export function takeEvents(state) {
  const ev = state.events;
  state.events = [];
  return ev;
}

/* ---------------- 查询 ---------------- */

export function findChar(state, uid) {
  for (const s of Object.values(state.sides)) {
    if (s.hero.uid === uid) return s.hero;
    const m = s.board.find((x) => x.uid === uid);
    if (m) return m;
  }
  return null;
}

const alive = (m) => m.hp > 0 && !m.destroyed;

function charName(state, c) {
  return c.isHero ? state.sides[c.owner].name : CARDS[c.cardId].name;
}

/** 某方在 choose 类型目标下可以选择的角色 */
export function chooseTargets(state, sideId, kind, filter = null, excludeUid = null, isSpellOrPower = false) {
  const me = state.sides[sideId];
  const foe = state.sides[other(sideId)];
  const foeMinions = foe.board.filter((m) => alive(m) && !m.kw.stealth && !(isSpellOrPower && m.kw.elusive));
  const myMinions = me.board.filter((m) => alive(m) && m.uid !== excludeUid);
  let list;
  switch (kind) {
    case 'any': list = [me.hero, foe.hero, ...myMinions, ...foeMinions]; break;
    case 'enemy': list = [foe.hero, ...foeMinions]; break;
    case 'enemy_minion': list = foeMinions; break;
    case 'friendly_minion': list = myMinions; break;
    case 'minion': list = [...myMinions, ...foeMinions]; break;
    case 'friendly': list = [me.hero, ...myMinions]; break;
    default: list = [];
  }
  if (filter?.minAtk) list = list.filter((c) => !c.isHero && c.atk >= filter.minAtk);
  if (filter?.maxAtk != null) list = list.filter((c) => !c.isHero && c.atk <= filter.maxAtk);
  return list;
}

export function canPlayCard(state, sideId, handUid) {
  if (state.over || state.active !== sideId) return { ok: false, reason: '不是你的回合' };
  const s = state.sides[sideId];
  const card = s.hand.find((c) => c.uid === handUid);
  if (!card) return { ok: false, reason: '找不到这张牌' };
  const def = CARDS[card.cardId];
  if (def.cost > s.mana) return { ok: false, reason: '灵感不足' };
  if (def.type === 'minion' && s.board.length >= MAX_BOARD) return { ok: false, reason: '场上已满' };
  if (def.type === 'spell' && def.play.some((e) => e.do === 'steal' || e.do === 'copy_summon') && s.board.length >= MAX_BOARD) {
    return { ok: false, reason: '场上已满' };
  }
  if (def.target) {
    const targets = chooseTargets(state, sideId, def.target.kind, def.target.filter, null, def.type === 'spell');
    if (def.type === 'spell' && targets.length === 0) return { ok: false, reason: '没有合法目标' };
    return { ok: true, def, targets: targets.length ? targets.map((t) => t.uid) : null };
  }
  return { ok: true, def, targets: null };
}

export function canUsePower(state, sideId) {
  if (state.over || state.active !== sideId) return { ok: false };
  const s = state.sides[sideId];
  const p = POWERS[s.power];
  if (s.powerUsed) return { ok: false, reason: '本回合已使用' };
  if (p.cost > s.mana) return { ok: false, reason: '灵感不足' };
  const spec = p.effects.find((e) => e.target?.startsWith?.('choose:'));
  if (spec) {
    const targets = chooseTargets(state, sideId, spec.target.slice(7), null, null, true);
    if (!targets.length) return { ok: false, reason: '没有合法目标' };
    return { ok: true, targets: targets.map((t) => t.uid) };
  }
  if (p.effects.some((e) => e.do === 'summon') && s.board.length >= MAX_BOARD) return { ok: false, reason: '场上已满' };
  return { ok: true, targets: null };
}

export function canAttack(state, m) {
  if (state.over || m.owner !== state.active || !alive(m) || m.attacksLeft <= 0 || m.frozen || m.atk <= 0) {
    return false;
  }
  if (!m.sleeping || m.kw.charge) return true;
  if (m.kw.rush) return attackTargets(state, m).length > 0;
  return false;
}

export function attackTargets(state, m) {
  const foe = state.sides[other(m.owner)];
  const visible = foe.board.filter((x) => alive(x) && !x.kw.stealth);
  const taunts = visible.filter((x) => x.kw.taunt);
  if (taunts.length) return taunts.map((x) => x.uid);
  // 突袭随从在召唤当回合只能攻击敌方随从
  if (m.sleeping && !m.kw.charge && m.kw.rush) {
    return visible.map((x) => x.uid);
  }
  return [foe.hero.uid, ...visible.map((x) => x.uid)];
}

/* ---------------- 基础动作 ---------------- */

function addToHand(state, sideId, cardId) {
  const s = state.sides[sideId];
  if (s.hand.length >= MAX_HAND) {
    emit(state, 'burn', { side: sideId, cardId });
    log(state, `${s.name} 手牌已满，${CARDS[cardId].name} 被烧毁`, sideId);
    return null;
  }
  const card = { uid: `c${state.seq++}`, cardId };
  s.hand.push(card);
  return card;
}

function drawCards(state, sideId, n, silent = false) {
  const s = state.sides[sideId];
  for (let i = 0; i < n; i++) {
    if (!s.deck.length) {
      s.fatigue++;
      emit(state, 'fatigue', { side: sideId, amount: s.fatigue });
      log(state, `${s.name} 牌库已空，疲劳 ${s.fatigue} 点伤害`, sideId);
      dealDamage(state, s.hero, s.fatigue, null);
      continue;
    }
    const cardId = s.deck.pop();
    const card = addToHand(state, sideId, cardId);
    if (card && !silent) emit(state, 'draw', { side: sideId, uid: card.uid });
  }
}

function makeMinion(state, owner, cardId) {
  const def = CARDS[cardId];
  const kw = {};
  for (const k of def.kw) kw[k] = true;
  return {
    uid: `m${state.seq++}`,
    cardId,
    owner,
    atk: def.atk,
    hp: def.hp,
    maxHp: def.hp,
    kw,
    sleeping: true,
    attacksLeft: kw.windfury ? 2 : 1,
    frozen: false,
    frozenTurn: 0,
    silenced: false,
    destroyed: false,
    endTurn: def.endTurn,
    death: def.death,
  };
}

function summon(state, owner, cardId, index = null) {
  const s = state.sides[owner];
  if (s.board.length >= MAX_BOARD) return null;
  const m = makeMinion(state, owner, cardId);
  if (index == null || index > s.board.length) s.board.push(m);
  else s.board.splice(index, 0, m);
  emit(state, 'summon', { side: owner, uid: m.uid });
  return m;
}

function dealDamage(state, target, amount, source) {
  if (amount <= 0 || !target) return 0;
  if (!target.isHero && !alive(target)) return 0;
  if (!target.isHero && target.kw.shield) {
    target.kw.shield = false;
    emit(state, 'shield', { uid: target.uid });
    return 0;
  }
  if (target.isHero) {
    const absorbed = Math.min(target.armor, amount);
    target.armor -= absorbed;
    target.hp -= amount - absorbed;
  } else {
    target.hp -= amount;
  }
  emit(state, 'damage', { uid: target.uid, amount });
  if (source && !source.isHero && source.kw?.poison && !target.isHero) target.destroyed = true;
  if (source && !source.isHero && source.kw?.lifesteal) heal(state, state.sides[source.owner].hero, amount);
  return amount;
}

function heal(state, target, amount) {
  if (!target || (!target.isHero && !alive(target))) return 0;
  const real = Math.min(amount, target.maxHp - target.hp);
  if (real <= 0) return 0;
  target.hp += real;
  emit(state, 'heal', { uid: target.uid, amount: real });
  return real;
}

function silence(state, m) {
  m.kw = {};
  m.endTurn = [];
  m.death = [];
  m.silenced = true;
  m.frozen = false;
  m.hp = Math.min(m.hp, m.maxHp);
  emit(state, 'silence', { uid: m.uid });
}

/* ---------------- 效果执行 ---------------- */

function pickRandom(list) {
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}

function resolveTargets(state, ownerId, t, ctx) {
  const me = state.sides[ownerId];
  const foe = state.sides[other(ownerId)];
  const myM = me.board.filter(alive);
  const foeM = foe.board.filter(alive);
  const selfUid = ctx.source && !ctx.source.isHero ? ctx.source.uid : null;
  if (!t) return [];
  if (t.startsWith('choose:')) return ctx.target ? [ctx.target] : [];
  switch (t) {
    case 'self': return ctx.source && !ctx.source.isHero && alive(ctx.source) ? [ctx.source] : [];
    case 'friendly_hero': return [me.hero];
    case 'enemy_hero': return [foe.hero];
    case 'all_enemies': return [foe.hero, ...foeM];
    case 'all_enemy_minions': return foeM;
    case 'all_friendly_minions': return myM;
    case 'other_friendly_minions': return myM.filter((m) => m.uid !== selfUid);
    case 'all_minions': return [...myM, ...foeM];
    case 'all_other_minions': return [...myM, ...foeM].filter((m) => m.uid !== selfUid);
    case 'all_friendly': return [me.hero, ...myM];
    case 'random_enemy': return [pickRandom([foe.hero, ...foeM])];
    case 'random_enemy_minion': return [pickRandom(foeM)].filter(Boolean);
    case 'random_friendly_minion': return [pickRandom(myM)].filter(Boolean);
    case 'random_other_friendly_minion': return [pickRandom(myM.filter((m) => m.uid !== selfUid))].filter(Boolean);
    default: return [];
  }
}

function countOtherTheme(state, ownerId, theme, selfUid) {
  return state.sides[ownerId].board.filter((m) => alive(m) && m.uid !== selfUid && CARDS[m.cardId].theme === theme).length;
}

function runEffects(state, ownerId, effects, ctx = {}) {
  const me = state.sides[ownerId];
  const selfUid = ctx.source && !ctx.source.isHero ? ctx.source.uid : null;
  for (const e of effects || []) {
    if (state.over) return;
    if (e.if?.theme && countOtherTheme(state, ownerId, e.if.theme, selfUid) === 0) continue;
    const times = e.times || 1;
    for (let i = 0; i < times; i++) {
      const targets = e.target ? resolveTargets(state, ownerId, e.target, ctx) : [];
      switch (e.do) {
        case 'damage':
          for (const t of targets) {
            const wasAlive = !t.isHero && alive(t);
            dealDamage(state, t, e.amount, null);
            if (e.onKill?.length && wasAlive && !alive(t)) {
              runEffects(state, ownerId, e.onKill, ctx);
            }
          }
          break;
        case 'heal':
          for (const t of targets) heal(state, t, e.amount);
          break;
        case 'buff': {
          const mult = e.per ? countOtherTheme(state, ownerId, e.per.theme, selfUid) : 1;
          for (const t of targets) {
            if (t.isHero) continue;
            t.atk += (e.atk || 0) * mult;
            t.hp += (e.hp || 0) * mult;
            t.maxHp += (e.hp || 0) * mult;
            for (const k of e.kw || []) {
              t.kw[k] = true;
              if (k === 'windfury' && t.attacksLeft === 1 && !t.sleeping) t.attacksLeft = 2;
            }
            if (mult > 0) emit(state, 'buff', { uid: t.uid });
          }
          break;
        }
        case 'draw':
          drawCards(state, ownerId, e.amount);
          break;
        case 'summon': {
          let idx = null;
          if (ctx.deathIndex != null) idx = ctx.deathIndex;
          for (let k = 0; k < e.count; k++) {
            const m = summon(state, ownerId, e.token, idx);
            if (m && idx != null) idx++;
          }
          break;
        }
        case 'armor':
          me.hero.armor += e.amount;
          emit(state, 'armor', { uid: me.hero.uid, amount: e.amount });
          break;
        case 'destroy':
          for (const t of targets) {
            if (t.isHero) continue;
            if (e.filter?.minAtk && t.atk < e.filter.minAtk) continue;
            const hpBefore = t.hp;
            t.destroyed = true;
            emit(state, 'destroy', { uid: t.uid });
            if (e.healHero) heal(state, me.hero, Math.max(0, hpBefore));
          }
          break;
        case 'transform':
          for (const t of targets) {
            if (t.isHero) continue;
            const side = state.sides[t.owner];
            const idx = side.board.indexOf(t);
            if (idx < 0) continue;
            const m = makeMinion(state, t.owner, e.token);
            side.board.splice(idx, 1, m);
            emit(state, 'transform', { from: t.uid, uid: m.uid });
            log(state, `${CARDS[t.cardId].name} 被变成了${CARDS[e.token].name}`, ownerId);
          }
          break;
        case 'freeze':
          for (const t of targets) {
            if (t.isHero) continue;
            t.frozen = true;
            t.frozenTurn = state.turn;
            emit(state, 'freeze', { uid: t.uid });
          }
          break;
        case 'silence':
          for (const t of targets) if (!t.isHero) silence(state, t);
          break;
        case 'mana':
          me.mana = Math.min(MAX_MANA, me.mana + e.amount);
          break;
        case 'bounce':
          for (const t of targets) {
            if (t.isHero) continue;
            const side = state.sides[t.owner];
            const idx = side.board.indexOf(t);
            if (idx < 0) continue;
            side.board.splice(idx, 1);
            addToHand(state, t.owner, t.cardId);
            emit(state, 'bounce', { uid: t.uid, side: t.owner });
            log(state, `${CARDS[t.cardId].name} 被移回手牌`, ownerId);
          }
          break;
        case 'steal':
          for (const t of targets) {
            if (t.isHero || me.board.length >= MAX_BOARD) continue;
            if (e.filter?.maxAtk != null && t.atk > e.filter.maxAtk) continue;
            const foeSide = state.sides[t.owner];
            const idx = foeSide.board.indexOf(t);
            if (idx < 0) continue;
            foeSide.board.splice(idx, 1);
            t.owner = ownerId;
            t.sleeping = !t.kw.charge;
            t.attacksLeft = t.kw.windfury ? 2 : 1;
            me.board.push(t);
            emit(state, 'steal', { uid: t.uid, side: ownerId });
            log(state, `${me.name} 策反了 ${CARDS[t.cardId].name}！`, ownerId);
          }
          break;
        case 'copy_summon':
          for (const t of targets) {
            if (t.isHero || me.board.length >= MAX_BOARD) continue;
            const copy = {
              ...t,
              uid: `m${state.seq++}`,
              owner: ownerId,
              kw: { ...t.kw },
              sleeping: true,
              attacksLeft: t.kw.windfury ? 2 : 1,
              frozen: false,
            };
            me.board.push(copy);
            emit(state, 'summon', { side: ownerId, uid: copy.uid });
            log(state, `${me.name} 镜像复制了 ${CARDS[t.cardId].name}`, ownerId);
          }
          break;
        case 'buff_hand': {
          const handMinions = me.hand.filter((c) => CARDS[c.cardId]?.type === 'minion');
          const picked = e.random ? [pickRandom(handMinions)].filter(Boolean) : handMinions;
          for (const c of picked) {
            c.bonusAtk = (c.bonusAtk || 0) + (e.atk || 0);
            c.bonusHp = (c.bonusHp || 0) + (e.hp || 0);
          }
          if (picked.length) emit(state, 'buff', { uid: me.hero.uid });
          break;
        }
        case 'add_card':
          for (let k = 0; k < (e.count || 1); k++) {
            addToHand(state, ownerId, e.token);
          }
          break;
        default:
          break;
      }
    }
    resolveDeaths(state);
  }
}

function resolveDeaths(state) {
  for (let guard = 0; guard < 20; guard++) {
    const dead = [];
    for (const id of [state.active, other(state.active)]) {
      const s = state.sides[id];
      s.board.forEach((m, idx) => {
        if (!alive(m)) dead.push({ m, idx, side: id });
      });
    }
    if (!dead.length) break;
    for (const { m, side } of dead) {
      const s = state.sides[side];
      s.board = s.board.filter((x) => x !== m);
      emit(state, 'death', { uid: m.uid, side });
      log(state, `${CARDS[m.cardId].name} 阵亡`, side);
    }
    for (const { m, idx, side } of dead) {
      if (m.death?.length) runEffects(state, side, m.death, { source: m, deathIndex: Math.min(idx, state.sides[side].board.length) });
      if (m.kw.reborn && !m.silenced && state.sides[side].board.length < MAX_BOARD) {
        const rebornM = summon(state, side, m.cardId, Math.min(idx, state.sides[side].board.length));
        if (rebornM) {
          rebornM.hp = 1;
          rebornM.kw.reborn = false;
          emit(state, 'reborn', { uid: rebornM.uid, side });
          log(state, `${CARDS[m.cardId].name} 复生重返战场！`, side);
        }
      }
    }
  }
  checkGameOver(state);
}

function checkGameOver(state) {
  if (state.over) return;
  const p = state.sides.player.hero.hp <= 0;
  const e = state.sides.enemy.hero.hp <= 0;
  if (p || e) {
    state.over = true;
    state.winner = p && e ? 'draw' : p ? 'enemy' : 'player';
    emit(state, 'gameover', { winner: state.winner });
  }
}

/* ---------------- 玩家行动 ---------------- */

function startTurn(state, sideId) {
  state.turn++;
  state.active = sideId;
  if (sideId === state.first) state.round++;
  const s = state.sides[sideId];
  s.maxMana = Math.min(MAX_MANA, s.maxMana + 1);
  s.mana = s.maxMana;
  s.powerUsed = false;
  for (const m of s.board) {
    m.sleeping = false;
    m.attacksLeft = m.kw.windfury ? 2 : 1;
  }
  emit(state, 'turn', { side: sideId });
  drawCards(state, sideId, 1);
  resolveDeaths(state);
}

export function playCard(state, sideId, handUid, targetUid = null) {
  const chk = canPlayCard(state, sideId, handUid);
  if (!chk.ok) return false;
  const s = state.sides[sideId];
  const def = chk.def;
  let target = null;
  if (chk.targets) {
    if (!targetUid || !chk.targets.includes(targetUid)) return false;
    target = findChar(state, targetUid);
  }
  const handCard = s.hand.find((c) => c.uid === handUid);
  s.hand = s.hand.filter((c) => c.uid !== handUid);
  s.mana -= def.cost;
  emit(state, 'play', { side: sideId, cardId: def.id, target: targetUid });
  const tName = target ? ` → ${charName(state, target)}` : '';
  log(state, `${s.name} ${def.type === 'spell' ? '施放' : '召唤'}了 ${def.name}${tName}`, sideId);

  if (def.type === 'spell') {
    runEffects(state, sideId, def.play, { source: s.hero, target });
  } else {
    const m = summon(state, sideId, def.id);
    if (m && (handCard?.bonusAtk || handCard?.bonusHp)) {
      m.atk += handCard.bonusAtk || 0;
      m.hp += handCard.bonusHp || 0;
      m.maxHp += handCard.bonusHp || 0;
    }
    if (m && def.play.length) runEffects(state, sideId, def.play, { source: m, target });
  }
  resolveDeaths(state);
  return true;
}

export function usePower(state, sideId, targetUid = null) {
  const chk = canUsePower(state, sideId);
  if (!chk.ok) return false;
  const s = state.sides[sideId];
  const p = POWERS[s.power];
  let target = null;
  if (chk.targets) {
    if (!targetUid || !chk.targets.includes(targetUid)) return false;
    target = findChar(state, targetUid);
  }
  s.mana -= p.cost;
  s.powerUsed = true;
  emit(state, 'power', { side: sideId, target: targetUid });
  log(state, `${s.name} 使用技能「${p.name}」${target ? ' → ' + charName(state, target) : ''}`, sideId);
  runEffects(state, sideId, p.effects, { source: s.hero, target });
  return true;
}

export function attack(state, attackerUid, targetUid) {
  const m = findChar(state, attackerUid);
  if (!m || m.isHero || !canAttack(state, m)) return false;
  if (!attackTargets(state, m).includes(targetUid)) return false;
  const t = findChar(state, targetUid);
  m.attacksLeft--;
  m.kw.stealth = false;
  emit(state, 'attack', { from: m.uid, to: t.uid });
  log(state, `${CARDS[m.cardId].name} 攻击了 ${charName(state, t)}`, m.owner);
  const atkA = m.atk;
  const atkB = t.isHero ? 0 : t.atk;
  dealDamage(state, t, atkA, m);
  if (!t.isHero) dealDamage(state, m, atkB, t);
  resolveDeaths(state);
  return true;
}

export function endTurn(state) {
  if (state.over) return;
  const sideId = state.active;
  const s = state.sides[sideId];
  for (const m of [...s.board]) {
    if (alive(m) && m.endTurn?.length) runEffects(state, sideId, m.endTurn, { source: m });
    if (state.over) return;
  }
  for (const m of s.board) {
    if (m.frozen && m.frozenTurn < state.turn) m.frozen = false;
  }
  startTurn(state, other(sideId));
}

/** 当前方是否还有任何可执行的动作（用于提示“结束回合”） */
export function hasAnyAction(state, sideId) {
  const s = state.sides[sideId];
  if (s.hand.some((c) => canPlayCard(state, sideId, c.uid).ok)) return true;
  if (canUsePower(state, sideId).ok) return true;
  return s.board.some((m) => canAttack(state, m));
}

export { KEYWORDS };
