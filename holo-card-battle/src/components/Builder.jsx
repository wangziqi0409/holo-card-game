import { useMemo, useState } from 'react';
import { CARDS, COLLECTIBLE, THEMES, RARITY } from '../game/cards.js';
import { POWERS, PRESET_DECKS, DECK_SIZE, validateDeck } from '../game/decks.js';
import { CardFace, CardPreview, useUI, usePreview } from '../ui.jsx';
import { sfx } from '../game/sfx.js';

const COSTS = ['全部', '1', '2', '3', '4', '5', '6', '7+'];

function countCards(cards) {
  const counts = {};
  for (const id of cards) counts[id] = (counts[id] || 0) + 1;
  return counts;
}

function PoolCard({ def, count, onAdd, onRemove }) {
  const max = RARITY[def.rarity].max;
  const pv = usePreview(() => <CardPreview cardId={def.id} />);
  return (
    <div
      className={`pool-card${count >= max ? ' is-maxed' : ''}`}
      onClick={() => onAdd(def.id)}
      onContextMenu={(e) => {
        e.preventDefault();
        onRemove(def.id);
      }}
      {...pv}
    >
      <CardFace def={def}>{count > 0 && <div className="card__count">{count}/{max}</div>}</CardFace>
    </div>
  );
}

function DeckRow({ id, n, onRemove }) {
  const c = CARDS[id];
  const { hidePreview } = useUI();
  const pv = usePreview(() => <CardPreview cardId={id} />);
  const remove = (e) => {
    e.preventDefault();
    hidePreview();
    onRemove(id);
  };
  return (
    <button className={`deck-row rar-${c.rarity}`} style={{ '--rar': RARITY[c.rarity].color }} onClick={remove} onContextMenu={remove} {...pv}>
      <span className="deck-row__cost">{c.cost}</span>
      <span className="deck-row__art" style={{ backgroundImage: `url('${c.image}')` }} />
      <span className="deck-row__name">{c.name}</span>
      <span className="deck-row__n">×{n}</span>
    </button>
  );
}

export default function Builder({ onBack, custom, onSave }) {
  const { toast } = useUI();
  const [name, setName] = useState(custom?.name || '我的牌组');
  const [power, setPower] = useState(custom?.power || 'holy');
  const [cards, setCards] = useState(custom?.cards || []);
  const [theme, setTheme] = useState('全部');
  const [cost, setCost] = useState('全部');
  const [tab, setTab] = useState('pool'); // 窄屏下在「卡池 / 牌组」之间切换

  const counts = useMemo(() => countCards(cards), [cards]);
  const errors = validateDeck(cards);

  const pool = useMemo(
    () =>
      COLLECTIBLE.filter((c) => {
        if (theme !== '全部' && c.theme !== theme) return false;
        if (cost === '7+') return c.cost >= 7;
        if (cost !== '全部') return c.cost === Number(cost);
        return true;
      }).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'zh')),
    [theme, cost],
  );

  const deckIds = Object.keys(counts).sort(
    (a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name, 'zh'),
  );

  const curve = Array(8).fill(0);
  for (const id of cards) curve[Math.min(7, CARDS[id].cost)]++;
  const peak = Math.max(4, ...curve);

  const add = (id) => {
    const c = CARDS[id];
    if (cards.length >= DECK_SIZE) {
      sfx.error();
      return toast(`牌组已满 ${DECK_SIZE} 张`);
    }
    if ((counts[id] || 0) >= RARITY[c.rarity].max) {
      sfx.error();
      return toast(`${c.name} 最多 ${RARITY[c.rarity].max} 张`);
    }
    sfx.click();
    setCards((prev) => {
      const n = prev.filter((x) => x === id).length;
      return prev.length >= DECK_SIZE || n >= RARITY[c.rarity].max ? prev : [...prev, id];
    });
  };

  const remove = (id) => {
    if (!cards.includes(id)) return;
    sfx.click();
    setCards((prev) => {
      const i = prev.lastIndexOf(id);
      return i < 0 ? prev : prev.filter((_, k) => k !== i);
    });
  };

  const copyPreset = (presetId) => {
    const d = PRESET_DECKS.find((x) => x.id === presetId);
    if (!d) return;
    setCards([...d.cards]);
    setPower(d.power);
    setName(`${d.name}·改`);
  };

  const save = () => {
    const valid = errors.length === 0;
    onSave({ name: name.trim() || '我的牌组', power, cards: [...cards], desc: '' }, valid);
    sfx.click();
    toast(valid ? '已保存，并设为出战牌组' : `已保存（${errors[0]}，暂不能出战）`);
  };

  return (
    <section className="screen is-active">
      <header className="topbar">
        <button className="btn btn--ghost" onClick={onBack}>← 返回</button>
        <h2 className="topbar__title">牌组构筑</h2>
        <div className="topbar__spacer" />
      </header>
      <div className="builder-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'pool'} className={tab === 'pool' ? 'is-on' : ''} onClick={() => setTab('pool')}>卡池</button>
        <button role="tab" aria-selected={tab === 'deck'} className={tab === 'deck' ? 'is-on' : ''} onClick={() => setTab('deck')}>
          我的牌组 <span className={cards.length === DECK_SIZE ? 'is-full' : ''}>{cards.length}/{DECK_SIZE}</span>
        </button>
      </div>
      <div className={`builder builder--${tab}`}>
        <div className="builder__pool">
          <div className="filters">
            <div className="chip-row">
              {['全部', ...Object.keys(THEMES)].map((t) => (
                <button key={t} className={`chip${theme === t ? ' is-on' : ''}`} onClick={() => setTheme(t)}>
                  {t === '全部' ? t : `${THEMES[t].glyph} ${t}`}
                </button>
              ))}
            </div>
            <div className="chip-row">
              {COSTS.map((c) => (
                <button key={c} className={`chip chip--cost${cost === c ? ' is-on' : ''}`} onClick={() => setCost(c)}>
                  {c === '全部' ? '费用' : c}
                </button>
              ))}
            </div>
          </div>
          <div className="pool-grid">
            {pool.map((c) => (
              <PoolCard key={c.id} def={c} count={counts[c.id] || 0} onAdd={add} onRemove={remove} />
            ))}
          </div>
        </div>

        <aside className="builder__deck">
          <input className="deck-name" maxLength={12} value={name} onChange={(e) => setName(e.target.value)} aria-label="牌组名称" />
          <div className="field">
            <label htmlFor="deck-power">英雄技能</label>
            <select id="deck-power" value={power} onChange={(e) => setPower(e.target.value)}>
              {Object.values(POWERS).map((p) => (
                <option key={p.id} value={p.id}>{p.icon} {p.name}（{p.desc}）</option>
              ))}
            </select>
          </div>
          <div className="curve">
            {curve.map((n, i) => (
              <div className="curve__col" key={i}>
                <div className="curve__bar" style={{ height: `${(n / peak) * 100}%` }}><span>{n || ''}</span></div>
                <div className="curve__lbl">{i === 7 ? '7+' : i}</div>
              </div>
            ))}
          </div>
          <div className={`deck-count${cards.length === DECK_SIZE ? ' is-full' : ''}`}>
            <span>{cards.length}</span> / {DECK_SIZE}
          </div>
          <div className="deck-list">
            {deckIds.length ? (
              deckIds.map((id) => <DeckRow key={id} id={id} n={counts[id]} onRemove={remove} />)
            ) : (
              <div className="muted deck-empty">点击左侧卡牌加入牌组<br />右键或点击此处卡牌移除</div>
            )}
          </div>
          <div className={`deck-errors${errors.length ? '' : ' is-ok'}`}>{errors.length ? errors[0] : '牌组合法，可以出战'}</div>
          <div className="builder__actions">
            <select value="" onChange={(e) => copyPreset(e.target.value)} aria-label="从预设牌组复制">
              <option value="">复制预设牌组…</option>
              {PRESET_DECKS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <button className="btn btn--ghost" onClick={() => setCards([])}>清空</button>
            <button className="btn btn--gold" onClick={save}>保存</button>
          </div>
        </aside>
      </div>
    </section>
  );
}
