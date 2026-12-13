/**
 * 对战流程控制器：持有可变的引擎状态，负责动画编排与 AI 回合。
 * React 组件只读取它的字段渲染，状态变化后调用 onChange() 触发重绘。
 */
import { CARDS } from '../game/cards.js';
import { POWERS, OPPONENTS, getDeckById } from '../game/decks.js';
import {
  createGame, takeEvents, canPlayCard, canUsePower, canAttack, attackTargets,
  playCard, usePower, attack, endTurn, findChar,
} from '../game/engine.js';
import { planNextAction } from '../game/ai.js';
import { sfx } from '../game/sfx.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

const FLASH = {
  hit: {
    frames: [
      { transform: 'translateX(0)', filter: 'none' },
      { transform: 'translateX(-5px) rotate(-2deg)', filter: 'brightness(1.8) sepia(1) hue-rotate(-30deg) saturate(4)', offset: 0.2 },
      { transform: 'translateX(4px) rotate(1deg)', offset: 0.5 },
      { transform: 'translateX(-2px)', offset: 0.8 },
      { transform: 'translateX(0)', filter: 'none' },
    ],
    duration: 420,
  },
  heal: {
    frames: [{ filter: 'none' }, { filter: 'brightness(1.5) sepia(0.6) hue-rotate(60deg) saturate(3)', offset: 0.4 }, { filter: 'none' }],
    duration: 600,
  },
  buff: {
    frames: [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', filter: 'brightness(1.5) sepia(0.8) saturate(2)', offset: 0.4 }, { transform: 'scale(1)' }],
    duration: 700,
  },
};

export class BattleController {
  constructor({ opponent, deck, progress, onChange, toast, onWin, onDraftLoss = null, isDraft = false, online = null }) {
    this.opponent = opponent;
    this.progress = progress;
    this.onChange = onChange;
    this.toast = toast;
    this.onWin = onWin;
    this.onDraftLoss = onDraftLoss;
    this.isDraft = isDraft;
    this.online = online;
    this.turnDeadline = online?.turnDeadline || null;
    this.rematchState = 'idle'; // 'idle' | 'waiting' | 'requested'
    this.opponentLeft = false;
    this.netNotice = null; // e.g. '对手暂时断线，等待重连...' or '网络重连中...'
    this._netQueue = Promise.resolve();
    this._actionWatchdog = null;
    this._unsub = null;
    this._onVisChange = null;

    if (online) {
      this.game = online.initialState;
      this._unsub = online.net.subscribe((msg) => this.handleNetMessage(msg));
      this._onVisChange = () => {
        if (!document.hidden && !this.disposed) {
          if (online.net.status === 'connected') {
            online.net.send({ type: 'sync_state' });
          } else {
            online.net.connect();
          }
        }
      };
      document.addEventListener('visibilitychange', this._onVisChange);
    } else {
      const foeDeck = getDeckById(opponent.deck);
      this.game = createGame({
        player: { name: '你', deck: deck.cards, power: deck.power, hp: 30, portrait: deck.cover },
        enemy: { name: opponent.name.split(' · ').pop(), deck: foeDeck.cards, power: foeDeck.power, hp: opponent.hp, portrait: opponent.portrait },
      });
      takeEvents(this.game);
    }
    this.busy = true;
    this.targeting = null;
    this.logOpen = false;
    this.overlay = { banner: null, cast: null, aimed: null, floats: [], result: null, firingPower: false, inspect: null, emotes: { player: null, enemy: null } };
    this.touchMode = false;
    this.els = new Map();
    this.arrowEl = null;
    this.battleEl = null;
    this.castEl = null;
    this.seq = 0;
    this.started = false;
    this.disposed = false;
  }

  /* ---------- 生命周期 ---------- */

  start() {
    this.disposed = false;
    if (this.started) return;
    this.started = true;
    this.intro();
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this._actionWatchdog);
    if (this._unsub) {
      this._unsub();
      this._unsub = null;
    }
    if (this._onVisChange) {
      document.removeEventListener('visibilitychange', this._onVisChange);
      this._onVisChange = null;
    }
  }

  update() {
    if (!this.disposed) this.onChange();
  }

  /** 每个角色元素注册到这里，供动画定位 */
  ref(uid) {
    return (el) => {
      if (el) this.els.set(uid, el);
    };
  }

  el(uid) {
    const el = this.els.get(uid);
    return el && el.isConnected ? el : null;
  }

  /* ---------- 覆盖层特效 ---------- */

  async banner(text, sub = '') {
    this.overlay.banner = { text, sub, id: ++this.seq };
    this.update();
    await sleep(1100);
    this.overlay.banner = null;
    this.update();
  }

  floatText(uid, text, cls) {
    const el = this.el(uid);
    if (!el) return;
    const { x, y } = centerOf(el);
    const id = ++this.seq;
    this.overlay.floats = [...this.overlay.floats, { id, x, y, text, cls }];
    setTimeout(() => {
      this.overlay.floats = this.overlay.floats.filter((f) => f.id !== id);
      this.update();
    }, 1100);
  }

  flash(uid, kind) {
    const el = this.el(uid);
    const f = FLASH[kind];
    if (el && f) el.animate(f.frames, { duration: f.duration });
  }

  drawArrow(from, to) {
    if (!this.arrowEl) return;
    const mx = (from.x + to.x) / 2;
    const my = Math.min(from.y, to.y) - Math.abs(to.x - from.x) * 0.15 - 40;
    this.arrowEl.setAttribute('d', `M${from.x},${from.y} Q${mx},${my} ${to.x},${to.y}`);
    this.arrowEl.parentElement.classList.add('is-on');
  }

  clearArrow() {
    if (!this.arrowEl) return;
    this.arrowEl.setAttribute('d', '');
    this.arrowEl.parentElement.classList.remove('is-on');
  }

  shake(px) {
    this.battleEl?.animate(
      [{ transform: 'translate(0,0)' }, { transform: `translate(${px}px,-${px / 2}px)` }, { transform: `translate(-${px}px,${px / 2}px)` }, { transform: 'translate(0,0)' }],
      { duration: 220 },
    );
  }

  async showCast(cardId, targetUid) {
    this.overlay.cast = { cardId, id: ++this.seq };
    this.update();
    sfx.play();
    if (targetUid) {
      await sleep(350);
      const t = this.el(targetUid);
      if (t && this.castEl) {
        this.overlay.aimed = targetUid;
        this.update();
        this.drawArrow(centerOf(this.castEl), centerOf(t));
      }
    }
    await sleep(targetUid ? 750 : 900);
    this.overlay.cast = null;
    this.overlay.aimed = null;
    this.clearArrow();
    this.update();
  }

  async playEvents(events) {
    let hit = false;
    let heal = false;
    let died = false;
    let delay = 0;
    for (const ev of events) {
      switch (ev.type) {
        case 'damage':
          this.floatText(ev.uid, `-${ev.amount}`, 'float--dmg');
          this.flash(ev.uid, 'hit');
          hit = true;
          delay = Math.max(delay, 500);
          break;
        case 'heal':
          this.floatText(ev.uid, `+${ev.amount}`, 'float--heal');
          this.flash(ev.uid, 'heal');
          heal = true;
          delay = Math.max(delay, 450);
          break;
        case 'armor':
          this.floatText(ev.uid, `+${ev.amount} 护甲`, 'float--armor');
          delay = Math.max(delay, 400);
          break;
        case 'shield':
          this.floatText(ev.uid, '护盾破碎', 'float--shield');
          sfx.shield();
          delay = Math.max(delay, 400);
          break;
        case 'buff':
        case 'freeze':
          this.flash(ev.uid, 'buff');
          break;
        case 'silence':
          this.floatText(ev.uid, '沉默', 'float--shield');
          break;
        case 'reborn':
          this.floatText(ev.uid, '复生！', 'float--heal');
          sfx.summon();
          delay = Math.max(delay, 380);
          break;
        case 'bounce':
          this.floatText(ev.uid, '移回手牌', 'float--shield');
          sfx.spell();
          delay = Math.max(delay, 380);
          break;
        case 'steal':
          this.floatText(ev.uid, '策反！', 'float--armor');
          sfx.spell();
          delay = Math.max(delay, 420);
          break;
        case 'destroy':
          this.flash(ev.uid, 'hit');
          break;
        case 'death':
          died = true;
          delay = Math.max(delay, 550);
          break;
        case 'summon':
          sfx.summon();
          delay = Math.max(delay, 300);
          break;
        case 'burn':
          this.toast(`${ev.side === 'player' ? '你的' : '对手的'}手牌已满，「${CARDS[ev.cardId].name}」被烧毁`);
          break;
        case 'fatigue':
          this.toast(`${ev.side === 'player' ? '你' : '对手'}的牌库已空，受到 ${ev.amount} 点疲劳伤害`);
          break;
        case 'play':
          if (CARDS[ev.cardId].type === 'spell') sfx.spell();
          break;
        default:
          break;
      }
    }
    this.update();
    if (hit) sfx.hit();
    if (heal) sfx.heal();
    if (died) setTimeout(() => sfx.death(), 120);
    if (delay) await sleep(delay);
  }

  /** 取出引擎事件 → 重绘 → 等 React 提交后播放特效 */
  async flush() {
    const events = takeEvents(this.game);
    this.update();
    await nextFrame();
    await this.playEvents(events);
    this.update();
  }

  async animateAttack(fromUid, toUid, apply, presetEvents = null) {
    const a = this.el(fromUid);
    const b = this.el(toUid);
    let forward = null;
    let dx = 0;
    let dy = 0;
    if (a && b) {
      const pa = centerOf(a);
      const pb = centerOf(b);
      dx = (pb.x - pa.x) * 0.82;
      dy = (pb.y - pa.y) * 0.82;
      a.style.zIndex = '20';
      forward = a.animate(
        [
          { transform: 'translate(0,0) scale(1)' },
          { transform: `translate(${dx * 0.08}px, ${dy * 0.08 - 14}px) scale(1.12)`, offset: 0.35 },
          { transform: `translate(${dx}px, ${dy}px) scale(1.06)` },
        ],
        { duration: 330, easing: 'cubic-bezier(.55,0,.85,.35)', fill: 'forwards' },
      );
      await forward.finished.catch(() => {});
    }
    apply();
    const events = presetEvents ?? takeEvents(this.game);
    this.update();
    await nextFrame();
    const back = a && a.isConnected
      ? a.animate([{ transform: `translate(${dx}px, ${dy}px) scale(1.06)` }, { transform: 'translate(0,0) scale(1)' }], { duration: 280, easing: 'cubic-bezier(.2,.7,.3,1)' })
      : null;
    forward?.cancel();
    if (b) this.shake(4);
    await this.playEvents(events);
    if (back) await back.finished.catch(() => {});
    if (a) a.style.zIndex = '';
    this.update();
  }

  /* ---------- 目标选择 ---------- */

  startTargeting({ sourceEl, sourceKey, targets, onPick, label }) {
    this.cancelTargeting(false);
    this.targeting = { sourceEl, sourceKey, targets, onPick };
    this.toast(this.touchMode ? `${label}（点空白处取消）` : label);
    this.update();
  }

  cancelTargeting(rerender = true) {
    if (!this.targeting) return;
    this.targeting = null;
    this.clearArrow();
    if (rerender) this.update();
  }

  onPointerMove(e) {
    if (!this.targeting?.sourceEl?.isConnected) return;
    this.drawArrow(centerOf(this.targeting.sourceEl), { x: e.clientX, y: e.clientY });
  }

  /* ---------- 玩家操作 ---------- */

  async perform(fn) {
    if (this.busy) return;
    this.busy = true;
    this.cancelTargeting(false);
    try {
      await fn();
    } finally {
      this.busy = false;
      this.update();
      if (this.game.over) await this.showResult();
    }
  }

  handleClick(e) {
    const g = this.game;
    if (g.over || this.disposed) return;

    if (this.targeting) {
      const t = e.target.closest('[data-uid]');
      if (t && this.targeting.targets.includes(t.dataset.uid)) {
        const pick = this.targeting.onPick;
        this.cancelTargeting();
        pick(t.dataset.uid);
      } else {
        this.cancelTargeting();
      }
      return;
    }
    const hc = e.target.closest('[data-hand]');
    const mn = e.target.closest('.minion:not(.dying)');

    // 触屏：点手牌 / 不能攻击的随从 → 打开大图详情（出牌在详情里确认，避免误触）
    if (this.touchMode) {
      if (hc) return this.inspect({ kind: 'hand', uid: hc.dataset.hand });
      if (mn && !(this.canAct() && mn.closest('.board--player') && canAttack(g, findChar(g, mn.dataset.uid)))) {
        return this.inspect({ kind: 'minion', uid: mn.dataset.uid });
      }
    }

    if (!this.canAct()) return;
    if (hc) return this.tryPlayCard(hc.dataset.hand, hc);
    if (e.target.closest('[data-power="player"]')) return this.tryPower(e.target.closest('[data-power="player"]'));
    if (mn && mn.closest('.board--player')) return this.tryAttack(mn.dataset.uid, mn);
  }

  canAct() {
    return !this.busy && !this.game.over && this.game.active === 'player';
  }

  inspect(target) {
    sfx.click();
    this.overlay.inspect = target;
    this.update();
  }

  closeInspect() {
    this.overlay.inspect = null;
    this.update();
  }

  /** 详情面板里点「打出」 */
  playFromInspect(handUid) {
    this.overlay.inspect = null;
    this.update();
    const el = this.el(handUid);
    if (this.canAct()) this.tryPlayCard(handUid, el);
  }

  clearActionWatchdog() {
    clearTimeout(this._actionWatchdog);
    this._actionWatchdog = null;
  }

  sendOnlineAction(payload) {
    if (!this.online) return;
    this.busy = true;
    this.cancelTargeting(false);
    this.update();
    const ok = this.online.net.send({ type: 'action', ...payload });
    if (!ok) {
      this.busy = false;
      sfx.error();
      this.toast('连接已断开，正在自动重连...');
      this.online.net.connect();
      this.update();
      return;
    }
    // Anti-freeze watchdog: if server ack doesn't arrive within 4s, resync & unlock!
    this.clearActionWatchdog();
    this._actionWatchdog = setTimeout(() => {
      if (this.disposed || !this.busy) return;
      this.busy = false;
      this.toast('网络波动，正在重新同步对局状态...');
      if (!this.online.net.send({ type: 'sync_state' })) {
        this.online.net.forceReconnect();
      }
      this.update();
    }, 4000);
  }

  tryPlayCard(handUid, cardEl) {
    const g = this.game;
    const chk = canPlayCard(g, 'player', handUid);
    if (!chk.ok) {
      sfx.error();
      this.toast(chk.reason);
      return;
    }
    const doPlay = (target) => {
      if (this.online) return this.sendOnlineAction({ action: 'play', handUid, target });
      return this.perform(async () => {
        sfx.play();
        playCard(g, 'player', handUid, target);
        await this.flush();
      });
    };
    if (chk.targets) {
      this.startTargeting({ sourceEl: cardEl, sourceKey: handUid, targets: chk.targets, label: `选择「${chk.def.name}」的目标`, onPick: doPlay });
    } else {
      doPlay(null);
    }
  }

  tryPower(el) {
    const g = this.game;
    const chk = canUsePower(g, 'player');
    if (!chk.ok) {
      sfx.error();
      if (chk.reason) this.toast(chk.reason);
      return;
    }
    const p = POWERS[g.sides.player.power];
    const doUse = (target) => {
      if (this.online) return this.sendOnlineAction({ action: 'power', target });
      return this.perform(async () => {
        sfx.spell();
        usePower(g, 'player', target);
        await this.flush();
      });
    };
    if (chk.targets) {
      this.startTargeting({ sourceEl: el, sourceKey: 'power', targets: chk.targets, label: `选择「${p.name}」的目标`, onPick: doUse });
    } else {
      doUse(null);
    }
  }

  tryAttack(uid, el) {
    const g = this.game;
    const m = findChar(g, uid);
    if (!m || m.owner !== 'player') return;
    if (!canAttack(g, m)) {
      sfx.error();
      if (m.frozen) this.toast('该随从被冻结了');
      else if (m.attacksLeft <= 0) this.toast('本回合已经攻击过了');
      else if (m.sleeping) this.toast('刚登场的随从需要休整一回合');
      else if (m.atk <= 0) this.toast('攻击力为 0，无法攻击');
      return;
    }
    this.startTargeting({
      sourceEl: el,
      sourceKey: uid,
      targets: attackTargets(g, m),
      label: '选择攻击目标',
      onPick: (target) => {
        if (this.online) return this.sendOnlineAction({ action: 'attack', from: uid, target });
        return this.perform(() => this.animateAttack(uid, target, () => attack(g, uid, target)));
      },
    });
  }

  endPlayerTurn() {
    const g = this.game;
    if (this.busy || g.active !== 'player' || g.over) return;
    if (this.online) {
      this.sendOnlineAction({ action: 'endTurn' });
      return;
    }
    this.perform(async () => {
      endTurn(g);
      await this.flush();
    }).then(() => {
      if (!g.over && g.active === 'enemy') this.runEnemyTurn();
    });
  }

  surrender() {
    const g = this.game;
    if (g.over) return;
    if (this.online) {
      this.online.net.send({ type: 'action', action: 'surrender' });
      return;
    }
    g.over = true;
    g.winner = 'enemy';
    this.cancelTargeting(false);
    this.update();
    this.showResult();
  }

  sendEmote(text) {
    if (this.online) {
      this.online.net.send({ type: 'emote', text });
    } else {
      this.showEmote('player', text);
    }
  }

  showEmote(side, text) {
    const id = ++this.seq;
    this.overlay.emotes = { ...this.overlay.emotes, [side]: { id, text } };
    this.update();
    setTimeout(() => {
      if (this.overlay.emotes[side]?.id === id) {
        this.overlay.emotes = { ...this.overlay.emotes, [side]: null };
        this.update();
      }
    }, 2400);
  }

  requestOnlineRematch() {
    if (!this.online || this.opponentLeft) return;
    this.online.net.send({ type: 'rematch' });
  }

  /* ---------- 联机同步处理 ---------- */

  handleNetMessage(msg) {
    if (this.disposed) return;
    if (msg.type === '_status') {
      if (msg.status === 'disconnected') {
        this.netNotice = '网络断开，正在自动重连...';
        this.busy = false;
        this.clearActionWatchdog();
        this.update();
      } else if (msg.status === 'connected') {
        this.netNotice = null;
        this.update();
      }
      return;
    }
    if (msg.type === 'opponent_status') {
      if (msg.status === 'reconnecting') {
        this.netNotice = `对手暂时断线，等待重连（${msg.seconds || 60}秒）...`;
        this.toast('对手暂时断线，等待其重连中...');
      } else if (msg.status === 'reconnected') {
        this.netNotice = null;
        this.toast('对手已重新连线，对局继续！');
      }
      this.update();
      return;
    }
    if (msg.type === 'state_sync' || msg.type === 'match_resume') {
      this.clearActionWatchdog();
      this.game = msg.state;
      this.turnDeadline = msg.turnDeadline || null;
      this.netNotice = null;
      this.busy = false;
      this.update();
      if (this.game.over) this.showResult();
      return;
    }
    if (msg.type === 'emote') {
      this.showEmote(msg.side, msg.text);
      return;
    }
    if (msg.type === 'error') {
      this.clearActionWatchdog();
      this.busy = false;
      sfx.error();
      this.toast(msg.message);
      this.update();
      return;
    }
    if (msg.type === 'rematch_waiting') {
      this.rematchState = 'waiting';
      this.update();
      return;
    }
    if (msg.type === 'rematch_requested') {
      this.rematchState = 'requested';
      this.toast('对手请求再来一局！');
      this.update();
      return;
    }
    if (msg.type === 'opponent_left') {
      this.clearActionWatchdog();
      this.opponentLeft = true;
      this.netNotice = null;
      this.turnDeadline = null;
      this.busy = false;
      if (msg.state) {
        this.game = msg.state;
        this.update();
        this.showResult('对手已离开对局，你获得胜利！');
      } else {
        this.toast('对手已离开房间');
        this.update();
      }
      return;
    }
    if (msg.type === 'match_start') {
      this.clearActionWatchdog();
      this.game = msg.state;
      this.turnDeadline = msg.turnDeadline || null;
      this.overlay.result = null;
      this.resultPending = false;
      this.rematchState = 'idle';
      this.opponentLeft = false;
      this.netNotice = null;
      this.busy = true;
      this.update();
      this.intro();
      return;
    }
    if (msg.type === 'game_update') {
      this.clearActionWatchdog();
      // Always catch errors so a rejected animation can NEVER poison _netQueue!
      this._netQueue = this._netQueue
        .then(() => this.applyNetUpdate(msg))
        .catch((err) => {
          console.error('[applyNetUpdate recovered]', err);
          if (!this.disposed) {
            if (msg.state) this.game = msg.state;
            this.turnDeadline = msg.turnDeadline || null;
            this.busy = false;
            this.update();
          }
        });
    }
  }

  async applyNetUpdate(msg) {
    if (this.disposed) return;
    const act = msg.action;
    const events = msg.events || [];
    this.busy = true;
    this.turnDeadline = msg.turnDeadline || null;
    this.update();

    if (act?.type === 'play') {
      if (act.actor === 'enemy' && act.cardId) {
        await this.showCast(act.cardId, act.target);
      } else {
        sfx.play();
      }
      this.game = msg.state;
      this.update();
      await nextFrame();
      await this.playEvents(events);
    } else if (act?.type === 'power') {
      if (act.actor === 'enemy') {
        this.overlay.firingPower = true;
        this.update();
        sfx.spell();
        const pEl = this.el('enemy-power');
        const t = act.target && this.el(act.target);
        if (pEl && t) this.drawArrow(centerOf(pEl), centerOf(t));
        await sleep(550);
        this.clearArrow();
        this.overlay.firingPower = false;
      } else {
        sfx.spell();
      }
      this.game = msg.state;
      this.update();
      await nextFrame();
      await this.playEvents(events);
    } else if (act?.type === 'attack') {
      await this.animateAttack(act.from, act.target, () => {
        this.game = msg.state;
      }, events);
    } else if (act?.type === 'endTurn') {
      if (act.timeout) {
        this.toast(act.actor === 'player' ? '你的回合超时，已自动结束' : '对手回合超时，轮到你行动');
      }
      this.game = msg.state;
      this.update();
      await nextFrame();
      await this.playEvents(events);
      if (!this.game.over && this.game.active === 'player') {
        sfx.turn();
        await this.banner('你的回合');
      }
    } else {
      this.game = msg.state;
      this.update();
      await nextFrame();
      await this.playEvents(events);
    }

    if (this.disposed) return;
    this.busy = false;
    this.update();
    if (this.game.over) {
      const reason = act?.type === 'surrender'
        ? (act.actor === 'player' ? '你选择了认输' : '对手认输，你获得胜利！')
        : null;
      await this.showResult(reason);
    }
  }

  /* ---------- 开局 / AI 回合 ---------- */

  async intro() {
    if (this.online?.resumed) {
      this.busy = false;
      this.update();
      await this.banner('已重连回到对局');
      return;
    }
    const first = this.game.first === 'player';
    await this.banner(first ? '你获得先手' : '对手先手', first ? '' : '你获得一张「灵感火花」');
    if (this.disposed) return;
    this.busy = false;
    if (this.online) {
      if (this.game.active === 'player') {
        sfx.turn();
        await this.banner('你的回合');
      }
      this.update();
      return;
    }
    if (this.game.active === 'enemy') await this.runEnemyTurn();
    else {
      await this.banner('你的回合');
      this.update();
    }
  }

  async runEnemyTurn() {
    const g = this.game;
    this.busy = true;
    this.update();
    await sleep(600);
    for (let i = 0; i < 60 && !g.over && g.active === 'enemy' && !this.disposed; i++) {
      const act = planNextAction(g, 'enemy', this.opponent.level);
      if (!act) break;
      if (act.type === 'play') {
        const card = g.sides.enemy.hand.find((c) => c.uid === act.handUid);
        await this.showCast(card.cardId, act.target);
        playCard(g, 'enemy', act.handUid, act.target);
        await this.flush();
      } else if (act.type === 'power') {
        this.overlay.firingPower = true;
        this.update();
        sfx.spell();
        const pEl = this.el('enemy-power');
        const t = act.target && this.el(act.target);
        if (pEl && t) this.drawArrow(centerOf(pEl), centerOf(t));
        await sleep(600);
        this.clearArrow();
        this.overlay.firingPower = false;
        usePower(g, 'enemy', act.target);
        await this.flush();
      } else if (act.type === 'attack') {
        await this.animateAttack(act.from, act.target, () => attack(g, act.from, act.target));
      }
      await sleep(380);
    }
    if (this.disposed) return;
    if (!g.over) {
      endTurn(g);
      await this.flush();
    }
    this.busy = false;
    this.update();
    if (g.over) return this.showResult();
    sfx.turn();
    await this.banner('你的回合');
  }

  /* ---------- 结算 ---------- */

  async showResult(customSub = null) {
    const g = this.game;
    if (this.overlay.result || this.resultPending) return;
    this.resultPending = true;
    await sleep(700);
    if (this.disposed) return;
    const win = g.winner === 'player';
    let sub;
    if (customSub) {
      if (win) sfx.win();
      else sfx.lose();
      sub = customSub;
    } else if (this.online) {
      if (win) {
        sfx.win();
        sub = `在线击败了 ${g.sides.enemy.name}`;
      } else {
        sfx.lose();
        sub = g.winner === 'draw' ? '同归于尽，平局' : `惜败于 ${g.sides.enemy.name}`;
      }
    } else if (this.isDraft) {
      if (win) {
        sfx.win();
        this.onWin?.(this.opponent.id);
        sub = `轮抽胜利！击败了 ${this.opponent.name}`;
      } else {
        sfx.lose();
        this.onDraftLoss?.();
        sub = g.winner === 'draw' ? '同归于尽，平局' : `轮抽惜败于 ${this.opponent.name}`;
      }
    } else if (win) {
      sfx.win();
      const o = this.opponent;
      if (!this.progress.beaten.includes(o.id)) {
        this.onWin(o.id);
        const next = OPPONENTS[OPPONENTS.findIndex((x) => x.id === o.id) + 1];
        sub = next ? `解锁新对手：${next.name}` : '你击败了所有对手，成为名画对决的冠军！';
      } else {
        sub = `再次击败了 ${o.name}`;
      }
    } else {
      sfx.lose();
      sub = g.winner === 'draw' ? '同归于尽，平局' : '调整牌组再来挑战吧';
    }
    this.overlay.result = {
      win,
      title: win ? '胜 利' : g.winner === 'draw' ? '平 局' : '败 北',
      sub: `${sub} · 共 ${g.round} 回合`,
    };
    this.update();
  }
}
