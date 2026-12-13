import { useMemo } from 'react';
import { CARDS, COLLECTIBLE, RARITY } from '../game/cards.js';
import { DECK_SIZE, POWERS, PRESET_DECKS } from '../game/decks.js';
import { CardFace, usePreview } from '../ui.jsx';
import { sfx } from '../game/sfx.js';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createDraftRun() {
  const powerIds = shuffle(Object.keys(POWERS)).slice(0, 3);
  return {
    phase: 'power', // 'power' | 'pick' | 'ready' | 'done'
    powerChoices: powerIds,
    power: null,
    cards: [],
    choices: [],
    wins: 0,
    losses: 0,
  };
}

function generateChoices(pickedCards, roundIdx) {
  const counts = {};
  for (const id of pickedCards) counts[id] = (counts[id] || 0) + 1;

  const isLegendRound = roundIdx === 0 || roundIdx === 9 || roundIdx === 19;
  const isHighRound = roundIdx === 4 || roundIdx === 14;

  let pool = COLLECTIBLE.filter((c) => (counts[c.id] || 0) < RARITY[c.rarity].max);
  if (isLegendRound) {
    const leg = pool.filter((c) => c.rarity === 'UR' || c.rarity === 'PR');
    if (leg.length >= 3) pool = leg;
  } else if (isHighRound) {
    const hi = pool.filter((c) => c.rarity === 'SSR' || c.type === 'spell');
    if (hi.length >= 3) pool = hi;
  } else {
    const std = pool.filter((c) => c.rarity === 'R' || c.rarity === 'SR' || c.rarity === 'SSR');
    if (std.length >= 3) pool = std;
  }

  return shuffle(pool).slice(0, 3).map((c) => c.id);
}

const DRAFT_OPPONENTS = [
  { id: 'draft-1', name: '轮抽对手 · 第 1 轮', title: '随机流派试炼', hp: 28, level: 1 },
  { id: 'draft-2', name: '轮抽劲敌 · 第 2 轮', title: '高阶策略对决', hp: 32, level: 2 },
  { id: 'draft-3', name: '轮抽守关者 · 决胜轮', title: '大满贯终极考验', hp: 36, level: 2 },
];

export function buildDraftOpponent(wins) {
  const base = DRAFT_OPPONENTS[Math.min(wins, DRAFT_OPPONENTS.length - 1)];
  const randomPreset = PRESET_DECKS[Math.floor(Math.random() * PRESET_DECKS.length)];
  return {
    ...base,
    deck: randomPreset.id,
    portrait: randomPreset.cover,
  };
}

export default function Draft({ onBack, run, setRun, stats, onFight }) {
  const preview = usePreview();

  const pickPower = (powerId) => {
    sfx.click();
    const choices = generateChoices([], 0);
    setRun({ ...run, phase: 'pick', power: powerId, cards: [], choices });
  };

  const pickCard = (cardId) => {
    sfx.play();
    const nextCards = [...run.cards, cardId];
    if (nextCards.length >= DECK_SIZE) {
      setRun({ ...run, phase: 'ready', cards: nextCards, choices: [] });
    } else {
      const choices = generateChoices(nextCards, nextCards.length);
      setRun({ ...run, cards: nextCards, choices });
    }
  };

  const autoFinishDraft = () => {
    sfx.click();
    let cur = [...run.cards];
    while (cur.length < DECK_SIZE) {
      const ch = generateChoices(cur, cur.length);
      cur.push(ch[0]);
    }
    setRun({ ...run, phase: 'ready', cards: cur, choices: [] });
  };

  const restartRun = () => {
    sfx.click();
    setRun(createDraftRun());
  };

  const curve = useMemo(() => {
    const bins = [0, 0, 0, 0, 0, 0, 0, 0];
    for (const id of run.cards) {
      const c = CARDS[id];
      if (c) bins[Math.min(7, c.cost)]++;
    }
    return bins;
  }, [run.cards]);

  const roundNum = run.cards.length + 1;
  const isLegendRound = run.cards.length === 0 || run.cards.length === 9 || run.cards.length === 19;

  return (
    <section className="screen is-active">
      <header className="topbar">
        <button className="btn btn--ghost" onClick={onBack}>← 返回</button>
        <h2 className="topbar__title">🎲 轮抽竞技场</h2>
        <div className="lobby-status">
          <span>🏆 大满贯 {stats.crowns || 0} 次 · 累计 {stats.totalWins || 0} 胜</span>
        </div>
      </header>

      <div className="draft-wrap">
        {run.phase === 'power' && (
          <div className="draft-stage">
            <div className="draft-badge">第一步 · 英雄技能 3 选 1</div>
            <h3 className="draft-heading">选择本次轮抽的专属英雄技能</h3>
            <div className="draft-power-grid">
              {run.powerChoices.map((pid) => {
                const p = POWERS[pid];
                return (
                  <button key={pid} className="draft-power-card" onClick={() => pickPower(pid)}>
                    <div className="draft-power-icon">{p.icon}</div>
                    <div className="draft-power-name">{p.name}</div>
                    <div className="draft-power-cost">{p.cost} 灵感</div>
                    <div className="draft-power-desc">{p.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {run.phase === 'pick' && (
          <div className="draft-stage">
            <div className="draft-top-row">
              <div>
                <span className={`draft-badge${isLegendRound ? ' is-legend' : ''}`}>
                  {isLegendRound ? '🌟 传说三选一' : `第 ${roundNum} / ${DECK_SIZE} 轮选牌`}
                </span>
                <span className="muted" style={{ marginLeft: 10 }}>
                  技能：{POWERS[run.power]?.icon} {POWERS[run.power]?.name}
                </span>
              </div>
              <button className="btn btn--sm" onClick={autoFinishDraft}>⚡ 随机补齐剩余</button>
            </div>

            <div className="draft-card-grid">
              {run.choices.map((id) => {
                const def = CARDS[id];
                return (
                  <div
                    key={id}
                    className="draft-pick-item"
                    onClick={() => pickCard(id)}
                    onPointerEnter={(e) => preview.show(def, e)}
                    onPointerLeave={preview.hide}
                  >
                    <CardFace def={def} className="card--preview" />
                    <button className="btn btn--gold" style={{ width: '100%' }}>选择「{def.name}」</button>
                  </div>
                );
              })}
            </div>

            <div className="draft-curve">
              {curve.map((n, cost) => (
                <div key={cost} className="draft-curve__col">
                  <div className="draft-curve__bar" style={{ height: `${Math.min(48, n * 10)}px` }} />
                  <span>{cost === 7 ? '7+' : cost}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {(run.phase === 'ready' || run.phase === 'done') && (
          <div className="draft-stage">
            <div className="draft-record-card">
              <div className="draft-badge">
                {run.wins >= 3 ? '🏆 轮抽大满贯通关！' : run.losses >= 2 ? '本次轮抽结束' : '20 张轮抽牌组已就绪'}
              </div>
              <div className="draft-record-score">
                <span>胜场 <b>{run.wins}</b> / 3</span>
                <span>败场 <b>{run.losses}</b> / 2</span>
                <span>技能 <b>{POWERS[run.power]?.icon} {POWERS[run.power]?.name}</b></span>
              </div>
              <div className="lobby-btn-row" style={{ justifyContent: 'center' }}>
                {run.phase === 'ready' ? (
                  <>
                    <button
                      className="btn btn--gold btn--lg"
                      onClick={() => {
                        sfx.click();
                        const deck = {
                          id: 'draft',
                          name: '轮抽牌组',
                          power: run.power,
                          cover: run.cards[0] || 'hydra',
                          cards: run.cards,
                        };
                        onFight(buildDraftOpponent(run.wins), deck);
                      }}
                    >
                      ⚔️ 开始第 {run.wins + 1} 场轮抽对决
                    </button>
                    <button className="btn" onClick={restartRun}>放弃并重新轮抽</button>
                  </>
                ) : (
                  <button className="btn btn--gold btn--lg" onClick={restartRun}>🎲 开启新一轮轮抽</button>
                )}
              </div>
            </div>

            <div className="draft-deck-list">
              {[...run.cards]
                .sort((a, b) => CARDS[a].cost - CARDS[b].cost)
                .map((id, idx) => {
                  const c = CARDS[id];
                  return (
                    <span
                      key={`${id}-${idx}`}
                      className="draft-deck-chip"
                      onPointerEnter={(e) => preview.show(c, e)}
                      onPointerLeave={preview.hide}
                    >
                      <b>{c.cost}</b> {c.name}
                    </span>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
