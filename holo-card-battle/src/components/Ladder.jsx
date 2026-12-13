import { CARDS } from '../game/cards.js';
import { POWERS, PRESET_DECKS, OPPONENTS, getDeckById, validateDeck } from '../game/decks.js';
import { useUI } from '../ui.jsx';
import { sfx } from '../game/sfx.js';

function beatenStreak(progress) {
  let n = 0;
  for (const o of OPPONENTS) {
    if (progress.beaten.includes(o.id)) n++;
    else break;
  }
  return n;
}

export default function Ladder({ onBack, deckId, setDeckId, custom, progress, onFight }) {
  const { toast } = useUI();
  const decks = [...PRESET_DECKS];
  if (custom) decks.push({ ...custom, id: 'custom', cover: custom.cards[0] || 'knight-armor' });
  const selected = decks.some((d) => d.id === deckId) ? deckId : 'temple';
  const unlocked = beatenStreak(progress);

  const fight = (o) => {
    const deck = getDeckById(selected, custom ? { ...custom, id: 'custom' } : null);
    const errs = deck ? validateDeck(deck.cards) : ['请选择牌组'];
    if (errs.length) {
      sfx.error();
      toast(`出战牌组不可用：${errs[0]}`);
      return;
    }
    onFight(o);
  };

  return (
    <section className="screen is-active">
      <header className="topbar">
        <button className="btn btn--ghost" onClick={onBack}>← 返回</button>
        <h2 className="topbar__title">挑战之路</h2>
        <div className="topbar__spacer" />
      </header>
      <div className="ladder-wrap">
        <div className="deck-pick">
          <div className="section-label">出战牌组</div>
          <div className="deck-pick__list">
            {decks.map((d) => {
              const errs = validateDeck(d.cards);
              const p = POWERS[d.power];
              return (
                <button
                  key={d.id}
                  className={`deck-tile${d.id === selected ? ' is-selected' : ''}${errs.length ? ' is-invalid' : ''}`}
                  onClick={() => {
                    sfx.click();
                    setDeckId(d.id);
                  }}
                >
                  <img src={CARDS[d.cover].image} alt="" loading="lazy" />
                  <div className="deck-tile__body">
                    <div className="deck-tile__name">
                      {d.name}
                      {d.id === 'custom' && <> <span className="tag">自定义</span></>}
                    </div>
                    <div className="deck-tile__desc">{d.desc || (errs.length ? errs[0] : '你的自定义牌组')}</div>
                    <div className="deck-tile__power">{p.icon} {p.name}：{p.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="section-label">
            对手 <span className="muted">· 已击败 {progress.beaten.length} / {OPPONENTS.length}</span>
          </div>
          <div className="ladder">
            {OPPONENTS.map((o, i) => {
              const locked = i > unlocked;
              const beaten = progress.beaten.includes(o.id);
              const deck = getDeckById(o.deck);
              return (
                <button
                  key={o.id}
                  className={`foe${locked ? ' is-locked' : ''}${beaten ? ' is-beaten' : ''}`}
                  disabled={locked}
                  onClick={() => fight(o)}
                >
                  <div className="foe__idx">{String(i + 1).padStart(2, '0')}</div>
                  <img className="foe__img" src={CARDS[o.portrait].image} alt="" loading="lazy" />
                  <div className="foe__body">
                    <div className="foe__name">{o.name}</div>
                    <div className="foe__title">{o.title}</div>
                    <div className="foe__meta">
                      <span className="stars">{'★'.repeat(o.level + 1) + '☆'.repeat(2 - o.level)}</span>
                      <span>生命 {o.hp}</span>
                      <span>{deck.name}</span>
                    </div>
                  </div>
                  <div className="foe__state">{locked ? '🔒' : beaten ? '已击败' : '挑战'}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
