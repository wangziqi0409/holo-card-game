import { CARDS } from '../game/cards.js';
import { CardFace } from '../ui.jsx';

const STRIP = ['great-wave', 'st-george', 'water-lilies', 'hydra', 'lion-hunt', 'pharaoh-mask', 'samurai-blade'];

export default function Menu({ onGo, onRules }) {
  return (
    <section className="screen is-active">
      <div className="menu">
        <div className="menu__crest">◈</div>
        <h1 className="menu__title">名画对决</h1>
        <p className="menu__sub">MASTERPIECE DUEL · 76 幅馆藏名画化身卡牌，回合制策略对战</p>
        <div className="menu__actions">
          <button className="btn btn--gold btn--lg" onClick={() => onGo('ladder')}>单人挑战</button>
          <button className="btn btn--gold btn--lg" onClick={() => onGo('lobby')}>联机对战</button>
          <button className="btn btn--lg" onClick={() => onGo('draft')}>🎲 轮抽竞技</button>
          <button className="btn btn--lg" onClick={() => onGo('builder')}>牌组构筑</button>
          <button className="btn btn--lg" onClick={onRules}>规则说明</button>
        </div>
        <div className="menu__strip">
          {STRIP.map((id, i) => (
            <div key={id} className="menu__card" style={{ '--i': i - 3 }}>
              <CardFace def={CARDS[id]} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
