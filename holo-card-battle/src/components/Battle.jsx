import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { CARDS, RARITY } from '../game/cards.js';
import { POWERS } from '../game/decks.js';
import { canPlayCard, canUsePower, canAttack, hasAnyAction, findChar } from '../game/engine.js';
import { sfx } from '../game/sfx.js';
import { CardFace, CardPreview, Modal, useUI, usePreview, useTouchMode } from '../ui.jsx';
import { BattleController } from './battleController.js';

export default function Battle({ opponent, deck, progress, onWin, onDraftLoss = null, isDraft = false, onRematch, onExit, online = null }) {
  const { toast, hidePreview } = useUI();
  const [, force] = useReducer((x) => x + 1, 0);
  const ctlRef = useRef(null);
  if (!ctlRef.current) {
    ctlRef.current = new BattleController({ opponent, deck, progress, onChange: force, toast, onWin, onDraftLoss, isDraft, online });
  }
  const ctl = ctlRef.current;
  ctl.touchMode = useTouchMode();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(sfx.enabled);
  const [secsLeft, setSecsLeft] = useState(null);

  useEffect(() => {
    if (!online) return;
    const tick = () => {
      if (!ctl.turnDeadline || ctl.game.over) {
        setSecsLeft(null);
      } else {
        setSecsLeft(Math.max(0, Math.ceil((ctl.turnDeadline - Date.now()) / 1000)));
      }
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [online, ctl]);

  useEffect(() => {
    ctl.start();
    if (import.meta.env.DEV) window.__hcb = ctl; // 调试入口
    const onMove = (e) => ctl.onPointerMove(e);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        ctl.cancelTargeting();
        setConfirmOpen(false);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', force);
    return () => {
      ctl.dispose();
      hidePreview();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', force);
    };
  }, [ctl, hidePreview]);

  const g = ctl.game;
  const myTurn = g.active === 'player' && !g.over;
  const interactive = myTurn && !ctl.busy && !ctl.targeting;
  const ov = ctl.overlay;
  const tgt = ctl.targeting;
  const marks = (uid) =>
    `${tgt?.targets.includes(uid) ? ' is-target' : ''}${tgt?.sourceKey === uid ? ' is-source' : ''}${ov.aimed === uid ? ' is-aimed' : ''}`;

  return (
    <section
      className="screen screen--battle is-active"
      onContextMenu={(e) => {
        e.preventDefault();
        ctl.cancelTargeting();
      }}
    >
      <div
        ref={(el) => { ctl.battleEl = el; }}
        className={`battle${myTurn ? ' is-my-turn' : ''}${tgt ? ' is-targeting' : ''}`}
        onClick={(e) => ctl.handleClick(e)}
      >
        <div className="side side--enemy">
          <div className="hero-zone">
            <Hero ctl={ctl} sideId="enemy" marks={marks} />
            <Power ctl={ctl} sideId="enemy" />
          </div>
          <EnemyHand count={g.sides.enemy.hand.length} />
          <SideMeta side={g.sides.enemy} />
        </div>

        <div className="field-area">
          <Board ctl={ctl} sideId="enemy" interactive={false} marks={marks} />
          <div className="field-divider">
            <span>
              {online && <span className="pvp-badge">PVP · {online.roomCode}</span>}
              {ctl.netNotice ? (
                <span className="turn-timer is-urgent">⚠ {ctl.netNotice}</span>
              ) : (
                <>
                  第 {g.round} 回合 · {myTurn ? '你的回合' : g.over ? '对局结束' : '对手回合'}
                  {secsLeft !== null && !g.over && (
                    <span className={`turn-timer${secsLeft <= 10 ? ' is-urgent' : ''}`}> · ⏱ {secsLeft}s</span>
                  )}
                </>
              )}
            </span>
          </div>
          <Board ctl={ctl} sideId="player" interactive={interactive} marks={marks} />
        </div>

        <div className="side side--player">
          <div className="hero-zone">
            <Hero ctl={ctl} sideId="player" marks={marks} />
            <Power ctl={ctl} sideId="player" interactive={interactive} marks={marks} />
          </div>
          <Hand ctl={ctl} interactive={interactive} />
          <SideMeta side={g.sides.player} />
        </div>

        <button
          className={`end-turn${interactive && !hasAnyAction(g, 'player') ? ' is-ready' : ''}`}
          disabled={!myTurn || ctl.busy}
          onClick={(e) => {
            e.stopPropagation();
            ctl.endPlayerTurn();
          }}
        >
          {myTurn ? '结束回合' : '对手回合'}
        </button>

        <div className="battle-tools" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" title="快捷表情" aria-label="快捷表情" onClick={() => setEmoteOpen((v) => !v)}>💬</button>
          <button className="icon-btn" title="战斗记录" aria-label="战斗记录" onClick={() => { ctl.logOpen = !ctl.logOpen; force(); }}>☰</button>
          <button
            className={`icon-btn${soundOn ? '' : ' is-off'}`}
            title={soundOn ? '音效：开' : '音效：关'}
            aria-label="音效"
            onClick={() => {
              sfx.setEnabled(!sfx.enabled);
              setSoundOn(sfx.enabled);
            }}
          >♪</button>
          <button className="icon-btn" title="认输" aria-label="认输" onClick={() => !g.over && setConfirmOpen(true)}>⚑</button>
        </div>

        {emoteOpen && (
          <div className="emote-tray" onClick={(e) => e.stopPropagation()}>
            {['👏 漂亮！', '🤔 容我三思...', '🔥 接招吧！', '😅 失误了', '🤝 承让', '🏆 精彩对决！'].map((txt) => (
              <button
                key={txt}
                className="btn btn--sm"
                onClick={() => {
                  ctl.sendEmote(txt);
                  setEmoteOpen(false);
                }}
              >
                {txt}
              </button>
            ))}
          </div>
        )}

        {ctl.logOpen && <BattleLog log={g.log} />}
      </div>

      <svg className="arrow-layer" aria-hidden="true">
        <defs>
          <marker id="arrow-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#fbbf24" />
          </marker>
        </defs>
        <path id="arrow-path" ref={(el) => { ctl.arrowEl = el; }} d="" />
      </svg>

      <div className="fx-layer">
        {ov.floats.map((f) => (
          <div key={f.id} className={`float ${f.cls}`} style={{ left: f.x, top: f.y }}>{f.text}</div>
        ))}
      </div>

      {ov.banner && (
        <div key={ov.banner.id} className="banner is-show">
          <div className="banner__text">{ov.banner.text}</div>
          {ov.banner.sub && <div className="banner__sub">{ov.banner.sub}</div>}
        </div>
      )}

      <div ref={(el) => { ctl.castEl = el; }} className={`cast-show${ov.cast ? ' is-show' : ''}`}>
        {ov.cast && <CardFace key={ov.cast.id} def={CARDS[ov.cast.cardId]} className="card--preview" />}
      </div>

      {ov.inspect && <InspectSheet ctl={ctl} target={ov.inspect} />}

      <Modal open={!!ov.result} className="result">
        <div className={`result__title ${ov.result?.win ? 'is-win' : 'is-lose'}`}>{ov.result?.title}</div>
        <div className="result__sub">{ov.result?.sub}</div>
        <div className="result__actions">
          {online ? (
            <button
              className="btn btn--gold"
              disabled={ctl.opponentLeft || ctl.rematchState === 'waiting'}
              onClick={() => ctl.requestOnlineRematch()}
            >
              {ctl.opponentLeft
                ? '对手已离场'
                : ctl.rematchState === 'waiting'
                ? '等待对手同意...'
                : ctl.rematchState === 'requested'
                ? '接受再来一局！'
                : '再来一局'}
            </button>
          ) : isDraft ? null : (
            <button className="btn btn--gold" onClick={onRematch}>再来一局</button>
          )}
          <button className="btn" onClick={onExit}>{online ? '返回联机大厅' : isDraft ? '返回轮抽竞技场' : '返回挑战列表'}</button>
        </div>
      </Modal>

      <Modal open={confirmOpen}>
        <div className="modal__title">认输</div>
        <div className="modal__text">确定要认输并结束这一局吗？</div>
        <div className="result__actions">
          <button className="btn" onClick={() => setConfirmOpen(false)}>取消</button>
          <button
            className="btn btn--danger"
            onClick={() => {
              setConfirmOpen(false);
              ctl.surrender();
            }}
          >确定</button>
        </div>
      </Modal>
    </section>
  );
}

/* ---------------- 英雄 / 技能 / 资源 ---------------- */

function Hero({ ctl, sideId, marks }) {
  const s = ctl.game.sides[sideId];
  const h = s.hero;
  const emote = ctl.overlay.emotes?.[sideId];
  return (
    <div className={`hero${marks(h.uid)}`} data-uid={h.uid} ref={ctl.ref(h.uid)}>
      {emote && <div key={emote.id} className="emote-bubble">{emote.text}</div>}
      <div className="hero__ring">
        <img className="hero__img" src={CARDS[s.portrait]?.image} alt="" draggable="false" />
      </div>
      <div className={`hero__armor${h.armor > 0 ? ' is-show' : ''}`}>{h.armor || ''}</div>
      <div className={`hero__hp${h.hp < h.maxHp ? ' is-down' : ''}`}>{h.hp}</div>
      <div className="hero__name">{s.name}</div>
    </div>
  );
}

function Power({ ctl, sideId, interactive = false, marks }) {
  const g = ctl.game;
  const s = g.sides[sideId];
  const p = POWERS[s.power];
  const usable = interactive && canUsePower(g, sideId).ok;
  const firing = sideId === 'enemy' && ctl.overlay.firingPower;
  const cls = `power${sideId === 'enemy' ? ' power--enemy' : ''}${s.powerUsed ? ' is-used' : ''}${usable ? ' is-usable' : ''}${firing ? ' is-firing' : ''}${marks ? marks('power') : ''}`;
  return (
    <button className={cls} data-power={sideId} ref={ctl.ref(`${sideId}-power`)} title={`${p.name}（${p.cost} 灵感）：${p.desc}`}>
      <span className="power__icon">{p.icon}</span>
      <span className="power__cost">{p.cost}</span>
    </button>
  );
}

function SideMeta({ side }) {
  return (
    <div className="side__meta">
      <div className="mana">
        <span className="mana__num">{side.mana}<small>/{side.maxMana}</small></span>
        <span className="mana__gems">
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} className={i < side.mana ? 'is-full' : i < side.maxMana ? 'is-spent' : ''} />
          ))}
        </span>
      </div>
      <div className="deck-pile" title={`牌库剩余 ${side.deck.length} 张`}>
        <span className="deck-pile__stack" />
        <span>{side.deck.length}</span>
      </div>
    </div>
  );
}

function EnemyHand({ count }) {
  return (
    <div className="enemy-hand" title={`对手手牌 ${count} 张`}>
      {Array.from({ length: count }, (_, i) => <i key={i} style={{ '--i': i - (count - 1) / 2 }} />)}
    </div>
  );
}

function BattleLog({ log }) {
  return (
    <aside className="log is-open" onClick={(e) => e.stopPropagation()}>
      <div className="log__title">战斗记录</div>
      {log.slice().reverse().map((l, i) => (
        <div key={log.length - i} className={`log__row log__row--${l.side || 'sys'}`}>
          <span>{l.turn || ''}</span>{l.text}
        </div>
      ))}
    </aside>
  );
}

/* ---------------- 战场（含阵亡残影） ---------------- */

/**
 * 引擎会把阵亡随从直接移出数组；为了播放消散动画并让伤害飘字有落点，
 * 这里把刚消失的随从以快照形式在原位置多保留 650ms（同一个 key → 同一个 DOM 节点）。
 */
function useGhosts(minions) {
  const prev = useRef([]);
  const ghosts = useRef(new Map());
  const [, bump] = useReducer((x) => x + 1, 0);

  const live = new Set(minions.map((m) => m.uid));
  prev.current.forEach((snap, idx) => {
    if (!live.has(snap.uid) && !ghosts.current.has(snap.uid)) {
      ghosts.current.set(snap.uid, { snap, idx });
      setTimeout(() => {
        ghosts.current.delete(snap.uid);
        bump();
      }, 650);
    }
  });
  prev.current = minions.map((m) => ({ ...m, kw: { ...m.kw } }));

  const list = minions.map((m) => ({ m, dying: false }));
  for (const { snap, idx } of ghosts.current.values()) {
    if (live.has(snap.uid)) continue;
    list.splice(Math.min(idx, list.length), 0, { m: snap, dying: true });
  }
  return list;
}

function Board({ ctl, sideId, interactive, marks }) {
  const g = ctl.game;
  const list = useGhosts(g.sides[sideId].board);
  return (
    <div className={`board board--${sideId}`} style={{ '--n': Math.max(5, list.length) }}>
      {list.map(({ m, dying }) => (
        <Minion key={m.uid} ctl={ctl} m={m} dying={dying} canAtk={interactive && !dying && canAttack(g, m)} marks={marks} />
      ))}
    </div>
  );
}

function Minion({ ctl, m, dying, canAtk, marks }) {
  const g = ctl.game;
  const def = CARDS[m.cardId];
  const pv = usePreview(() => <CardPreview cardId={m.cardId} minion={m} activeSide={g.active} />);
  const sleeping = m.sleeping && !m.kw.charge && m.owner === g.active && m.owner === 'player';
  const cls = [
    'minion',
    dying && 'dying',
    m.kw.taunt && 'kw-taunt',
    m.kw.shield && 'kw-shield',
    m.kw.stealth && 'kw-stealth',
    m.frozen && 'is-frozen',
    m.silenced && 'is-silenced',
    sleeping && 'is-sleeping',
    canAtk && 'can-attack',
  ].filter(Boolean).join(' ');
  return (
    <div
      className={cls + (dying ? '' : marks(m.uid))}
      data-uid={dying ? undefined : m.uid}
      ref={dying ? undefined : ctl.ref(m.uid)}
      style={{ '--rar': RARITY[def.rarity].color }}
      {...(dying ? {} : pv)}
    >
      <div className="minion__frame">
        <img src={def.image} alt="" draggable="false" style={{ objectPosition: def.imagePos }} />
      </div>
      <div className="minion__shield" />
      <div className="minion__ice">❄</div>
      <div className="minion__zzz">z<sup>z</sup></div>
      <div className="minion__icons">
        {m.kw.poison && <i title="致命">☣</i>}
        {m.kw.windfury && <i title="连击">»</i>}
        {m.kw.lifesteal && <i title="汲取">♥</i>}
        {m.death?.length > 0 && <i title="遗言">☠</i>}
        {m.endTurn?.length > 0 && <i title="回合结束">⟳</i>}
      </div>
      <div className={`minion__atk${m.atk > def.atk ? ' is-up' : ''}`}>{m.atk}</div>
      <div className={`minion__hp${m.hp < m.maxHp ? ' is-down' : m.hp > def.hp ? ' is-up' : ''}`}>{m.hp}</div>
    </div>
  );
}

/* ---------------- 手牌 ---------------- */

function Hand({ ctl, interactive }) {
  const g = ctl.game;
  const hand = g.sides.player.hand;
  const ref = useRef(null);
  const n = hand.length;

  // 根据可用宽度计算卡牌重叠量
  useLayoutEffect(() => {
    const el = ref.current;
    const first = el?.firstElementChild;
    if (!el || !first || n < 2) return;
    const w = first.offsetWidth;
    const overlap = Math.min(-6, (el.clientWidth - 16 - n * w) / (n - 1));
    el.style.setProperty('--overlap', `${overlap}px`);
  });

  return (
    <div className="hand" ref={ref}>
      {hand.map((c, i) => (
        <HandCard
          key={c.uid}
          ctl={ctl}
          card={c}
          index={i}
          n={n}
          playable={interactive && canPlayCard(g, 'player', c.uid).ok}
          isSource={ctl.targeting?.sourceKey === c.uid}
        />
      ))}
    </div>
  );
}

function HandCard({ ctl, card, index, n, playable, isSource }) {
  const def = CARDS[card.cardId];
  const pv = usePreview(() => <CardPreview cardId={card.cardId} />);
  const off = index - (n - 1) / 2;
  return (
    <div
      className={`hand-card${playable ? ' is-playable' : ''}${isSource ? ' is-source' : ''}`}
      data-hand={card.uid}
      data-uid={card.uid}
      ref={ctl.ref(card.uid)}
      style={{ '--rot': `${(off * 2.6).toFixed(2)}deg`, '--lift': `${(off * off * 1.1).toFixed(1)}px`, '--z': index + 1 }}
      {...pv}
    >
      <CardFace def={def} />
    </div>
  );
}

/* ---------------- 触屏详情面板 ---------------- */

function InspectSheet({ ctl, target }) {
  const g = ctl.game;
  let body = null;
  let actions = null;
  if (target.kind === 'hand') {
    const card = g.sides.player.hand.find((c) => c.uid === target.uid);
    if (!card) return null;
    const chk = ctl.canAct() ? canPlayCard(g, 'player', card.uid) : { ok: false, reason: g.over ? '对局已结束' : '等待对手回合结束' };
    body = <CardPreview cardId={card.cardId} />;
    actions = (
      <>
        <button className="btn" onClick={() => ctl.closeInspect()}>关闭</button>
        <button className="btn btn--gold" disabled={!chk.ok} onClick={() => ctl.playFromInspect(card.uid)}>
          {chk.ok ? (chk.targets ? '打出并选择目标' : '打出') : chk.reason}
        </button>
      </>
    );
  } else {
    const m = findChar(g, target.uid);
    if (!m || m.isHero) return null;
    body = <CardPreview cardId={m.cardId} minion={m} activeSide={g.active} />;
    actions = <button className="btn" onClick={() => ctl.closeInspect()}>关闭</button>;
  }
  return (
    <div className="inspect" onClick={(e) => e.target === e.currentTarget && ctl.closeInspect()}>
      <div className="inspect__body">{body}</div>
      <div className="inspect__actions">{actions}</div>
    </div>
  );
}
