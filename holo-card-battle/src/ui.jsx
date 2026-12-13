/**
 * 通用 UI：本地存储 hook、Toast、卡牌大图预览、卡面组件
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CARDS, KEYWORDS, THEMES, RARITY } from './game/cards.js';

/* ---------------- 本地存储 ---------------- */

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 隐私模式等情况下忽略 */ }
  },
};

export function useStored(key, initial) {
  const [value, setValue] = useState(() => store.get(key, initial));
  const set = useCallback(
    (next) =>
      setValue((prev) => {
        const v = typeof next === 'function' ? next(prev) : next;
        store.set(key, v);
        return v;
      }),
    [key],
  );
  return [value, set];
}

/* ---------------- 设备 ---------------- */

/** 是否为触屏为主的设备（没有悬停能力） */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export const useTouchMode = () => useMediaQuery('(hover: none)');

// 长按触发预览后，紧随其后的 click 需要吞掉，避免误触出牌 / 加牌
let suppressClickUntil = 0;
function suppressNextClick() {
  suppressClickUntil = Date.now() + 700;
}

/* ---------------- Toast + 预览 上下文 ---------------- */

const UICtx = createContext(null);
export const useUI = () => useContext(UICtx);

export function UIProvider({ children }) {
  const [toastMsg, setToastMsg] = useState(null);
  const [preview, setPreview] = useState(null);
  const timer = useRef(null);

  const toast = useCallback((text) => {
    setToastMsg({ text, id: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 1800);
  }, []);

  const showPreview = useCallback((anchor, node) => {
    setPreview({ rect: anchor.getBoundingClientRect(), inHand: !!anchor.closest('.hand'), node });
  }, []);
  const hidePreview = useCallback(() => setPreview(null), []);

  const value = useMemo(() => ({ toast, showPreview, hidePreview }), [toast, showPreview, hidePreview]);

  useEffect(() => {
    const onClickCapture = (e) => {
      if (Date.now() < suppressClickUntil) {
        suppressClickUntil = 0;
        e.stopPropagation();
        e.preventDefault();
      }
    };
    document.addEventListener('click', onClickCapture, true);
    return () => document.removeEventListener('click', onClickCapture, true);
  }, []);

  return (
    <UICtx.Provider value={value}>
      {children}
      <PreviewLayer data={preview} />
      <div className={`toast${toastMsg ? ' is-show' : ''}`}>{toastMsg?.text}</div>
    </UICtx.Provider>
  );
}

function PreviewLayer({ data }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!data || !el) return;
    const r = data.rect;
    const pw = el.offsetWidth;
    const ph = el.offsetHeight;
    const W = window.innerWidth;
    const H = window.innerHeight;
    let x;
    let y;
    if (data.inHand && r.top - ph - 12 > 8) {
      x = Math.max(8, Math.min(W - pw - 8, r.left + r.width / 2 - pw / 2));
      y = r.top - ph - 12;
    } else {
      x = r.right + 16;
      if (x + pw > W - 8) x = r.left - pw - 16;
      if (x < 8) x = Math.max(8, (W - pw) / 2);
      y = Math.max(8, Math.min(H - ph - 8, r.top + r.height / 2 - ph / 2));
    }
    el.style.transform = `translate(${x}px, ${y}px)`;
  }, [data]);
  return (
    <div ref={ref} className={`preview${data ? ' is-show' : ''}`} aria-hidden="true">
      {data?.node}
    </div>
  );
}

/** 悬停（鼠标）/ 长按（触屏，松手收起）显示大图 */
export function usePreview(getNode) {
  const { showPreview, hidePreview } = useUI();
  const press = useRef(null);
  return {
    onPointerEnter: (e) => {
      if (e.pointerType !== 'touch') showPreview(e.currentTarget, getNode());
    },
    onPointerLeave: (e) => {
      if (e.pointerType !== 'touch') hidePreview();
    },
    onPointerDown: (e) => {
      if (e.pointerType !== 'touch') return;
      const el = e.currentTarget;
      clearTimeout(press.current);
      press.current = setTimeout(() => {
        press.current = null;
        suppressNextClick();
        showPreview(el, getNode());
        if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12);
      }, 420);
    },
    onPointerUp: (e) => {
      if (e.pointerType !== 'touch') return;
      // 长按查看：松手即收起
      if (press.current) clearTimeout(press.current);
      else hidePreview();
      press.current = null;
    },
    onPointerCancel: () => {
      clearTimeout(press.current);
      press.current = null;
      hidePreview();
    },
  };
}

/* ---------------- 卡面 ---------------- */

const RICH_WORDS = [...Object.values(KEYWORDS).map((k) => k.name), '登场', '遗言', '回合结束', '冻结', '沉默'];
const RICH_RE = new RegExp(`(${RICH_WORDS.join('|')})`, 'g');

function RichText({ text }) {
  return text.split(RICH_RE).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

export function CardFace({ def, stats = null, className = '', children }) {
  const theme = THEMES[def.theme];
  const rar = RARITY[def.rarity];
  const atk = stats ? stats.atk : def.atk;
  const hp = stats ? stats.hp : def.hp;
  const atkCls = stats && atk > def.atk ? ' is-up' : '';
  const hpCls = stats && hp < stats.maxHp ? ' is-down' : stats && hp > def.hp ? ' is-up' : '';
  const style = {
    '--accent': def.palette[2],
    '--light': def.palette[3],
    '--bg0': def.palette[0],
    '--bg1': def.palette[1],
    '--rar': rar.color,
    '--theme': theme.color,
  };
  return (
    <div className={`card card--${def.type} rar-${def.rarity} ${className}`} style={style}>
      <div className="card__art">
        <img src={def.image} alt="" loading="lazy" decoding="async" draggable="false" style={{ objectPosition: def.imagePos }} />
      </div>
      <div className="card__cost">{def.cost}</div>
      <div className="card__rarity">{def.rarity === 'T' ? '衍生' : def.rarity}</div>
      <div className="card__plate">
        <div className="card__name">{def.name}</div>
        <div className="card__theme">{theme.glyph} {def.theme} · {def.type === 'spell' ? '法术' : '随从'}</div>
      </div>
      <div className="card__text">
        <span>{def.text ? <RichText text={def.text} /> : <i>{def.flavor}</i>}</span>
      </div>
      <div className="card__chips">
        {def.kw.map((k) => <span key={k}>{KEYWORDS[k].name}</span>)}
      </div>
      {def.type === 'minion' && (
        <>
          <div className={`card__atk${atkCls}`}>{atk}</div>
          <div className={`card__hp${hpCls}`}>{hp}</div>
        </>
      )}
      {children}
    </div>
  );
}

/** 预览大图：卡牌 + 关键词说明 */
export function CardPreview({ cardId, minion = null, activeSide = null }) {
  const base = CARDS[cardId];
  const def = minion
    ? { ...base, kw: Object.keys(minion.kw).filter((k) => minion.kw[k]), text: minion.silenced ? '（已被沉默）' : base.text }
    : base;
  const notes = def.kw.map((k) => (
    <li key={k}><b>{KEYWORDS[k].name}</b>{KEYWORDS[k].desc}</li>
  ));
  if (minion?.frozen) notes.push(<li key="frozen"><b>冻结</b>下个回合无法攻击。</li>);
  if (minion && minion.sleeping && !minion.kw.charge && minion.owner === activeSide) {
    notes.push(<li key="sleep"><b>休整</b>刚登场，本回合无法攻击。</li>);
  }
  if (!minion) {
    notes.push(
      <li key="flavor" className="preview__flavor">“{base.flavor}” —— {base.artist}</li>,
    );
  }
  return (
    <>
      <CardFace def={def} stats={minion} className="card--preview" />
      {notes.length > 0 && <ul className="preview__notes">{notes}</ul>}
    </>
  );
}

export function Modal({ open, className = '', children }) {
  if (!open) return null;
  return (
    <div className="modal is-open">
      <div className={`modal__box ${className}`}>{children}</div>
    </div>
  );
}
