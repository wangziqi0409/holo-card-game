import { useEffect, useState } from 'react';
import { CARDS } from '../game/cards.js';
import { POWERS, PRESET_DECKS, getDeckById, validateDeck } from '../game/decks.js';
import { battleNet } from '../game/net.js';
import { useUI } from '../ui.jsx';
import { sfx } from '../game/sfx.js';

export default function Lobby({
  onBack,
  deckId,
  setDeckId,
  custom,
  playerName,
  setPlayerName,
  initialRoomCode = '',
  onMatchStart,
}) {
  const { toast } = useUI();
  const [connStatus, setConnStatus] = useState(battleNet.status);
  const [onlineCount, setOnlineCount] = useState(battleNet.onlineCount);
  const [mode, setMode] = useState('idle'); // 'idle' | 'queue' | 'hosting'
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState(initialRoomCode);

  const decks = [...PRESET_DECKS];
  if (custom) decks.push({ ...custom, id: 'custom', cover: custom.cards[0] || 'knight-armor' });
  const selected = decks.some((d) => d.id === deckId) ? deckId : 'temple';

  useEffect(() => {
    battleNet.connect();
    const unsub = battleNet.subscribe((msg) => {
      if (msg.type === '_status') {
        setConnStatus(msg.status);
        if (msg.status === 'disconnected') {
          setMode('idle');
          setRoomCode('');
        }
      } else if (msg.type === 'online_count') {
        setOnlineCount(msg.count);
      } else if (msg.type === 'queued') {
        setMode('queue');
      } else if (msg.type === 'queue_cancelled') {
        setMode('idle');
      } else if (msg.type === 'room_created') {
        setMode('hosting');
        setRoomCode(msg.code);
      } else if (msg.type === 'match_start') {
        setMode('idle');
        setRoomCode('');
        sfx.turn();
        onMatchStart(msg);
      } else if (msg.type === 'error') {
        sfx.error();
        toast(msg.message);
      }
    });
    return () => {
      unsub();
    };
  }, [onMatchStart, toast]);

  const getValidDeck = () => {
    const deck = getDeckById(selected, custom ? { ...custom, id: 'custom' } : null);
    const errs = deck ? validateDeck(deck.cards) : ['请选择牌组'];
    if (errs.length) {
      sfx.error();
      toast(`出战牌组不可用：${errs[0]}`);
      return null;
    }
    return deck;
  };

  const ensureConnected = () => {
    if (connStatus !== 'connected') {
      sfx.error();
      toast('正在连接联机服务器，请稍候...');
      battleNet.connect();
      return false;
    }
    return true;
  };

  const startQuickMatch = () => {
    if (!ensureConnected()) return;
    const deck = getValidDeck();
    if (!deck) return;
    sfx.click();
    battleNet.send({
      type: 'quick_match',
      name: playerName.trim() || '匿名画师',
      deck: { cards: deck.cards, power: deck.power, cover: deck.cover || deck.cards[0] },
    });
  };

  const cancelWaiting = () => {
    sfx.click();
    if (mode === 'queue') battleNet.send({ type: 'cancel_match' });
    if (mode === 'hosting') battleNet.send({ type: 'leave_room' });
    setMode('idle');
    setRoomCode('');
  };

  const createRoom = () => {
    if (!ensureConnected()) return;
    const deck = getValidDeck();
    if (!deck) return;
    sfx.click();
    battleNet.send({
      type: 'create_room',
      name: playerName.trim() || '匿名画师',
      deck: { cards: deck.cards, power: deck.power, cover: deck.cover || deck.cards[0] },
    });
  };

  const joinRoom = () => {
    if (!ensureConnected()) return;
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      sfx.error();
      toast('请输入 4 位房间码');
      return;
    }
    const deck = getValidDeck();
    if (!deck) return;
    sfx.click();
    battleNet.send({
      type: 'join_room',
      code,
      name: playerName.trim() || '匿名画师',
      deck: { cards: deck.cards, power: deck.power, cover: deck.cover || deck.cards[0] },
    });
  };

  const copyInviteLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      toast(`已复制邀请链接（房间 ${roomCode}），发给好友打开即开战！`);
    } catch {
      toast(`房间码：${roomCode}`);
    }
  };

  const handleBack = () => {
    if (mode !== 'idle') cancelWaiting();
    onBack();
  };

  return (
    <section className="screen is-active">
      <header className="topbar">
        <button className="btn btn--ghost" onClick={handleBack}>← 返回</button>
        <h2 className="topbar__title">联机对战大厅</h2>
        <div className="lobby-status">
          <span className={`lobby-dot is-${connStatus}`} />
          <span>
            {connStatus === 'connected' ? `在线 ${onlineCount} 人` : connStatus === 'connecting' ? '连接中...' : '未连接'}
          </span>
        </div>
      </header>

      <div className="ladder-wrap">
        <div className="deck-pick">
          <div className="section-label">画师昵称</div>
          <input
            className="lobby-input"
            type="text"
            maxLength={12}
            placeholder="输入你的昵称"
            value={playerName}
            disabled={mode !== 'idle'}
            onChange={(e) => setPlayerName(e.target.value)}
          />

          <div className="section-label" style={{ marginTop: 18 }}>出战牌组</div>
          <div className="deck-pick__list">
            {decks.map((d) => {
              const errs = validateDeck(d.cards);
              const p = POWERS[d.power];
              return (
                <button
                  key={d.id}
                  disabled={mode !== 'idle'}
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

        <div className="lobby-right">
          {mode === 'queue' && (
            <div className="lobby-card lobby-card--waiting">
              <div className="lobby-card__badge">⚡ 快速匹配中</div>
              <div className="lobby-waiting-title">正在寻找旗鼓相当的画师...</div>
              <p className="lobby-card__desc">匹配成功后将自动进入对战，双方生命 30 点、每回合 60 秒限时。</p>
              <button className="btn btn--danger" onClick={cancelWaiting}>取消匹配</button>
            </div>
          )}

          {mode === 'hosting' && (
            <div className="lobby-card lobby-card--waiting">
              <div className="lobby-card__badge">🔑 好友房间已创建</div>
              <div className="lobby-room-code">{roomCode}</div>
              <p className="lobby-card__desc">把 4 位房间码或邀请链接发给好友，对方加入后立刻开战！</p>
              <div className="lobby-btn-row">
                <button className="btn btn--gold" onClick={copyInviteLink}>复制邀请链接</button>
                <button className="btn" onClick={cancelWaiting}>解散房间</button>
              </div>
            </div>
          )}

          {mode === 'idle' && (
            <>
              <div className="lobby-card">
                <div className="lobby-card__badge">⚡ 随机对手</div>
                <h3 className="lobby-card__title">快速匹配</h3>
                <p className="lobby-card__desc">
                  进入公共匹配池，与当前在线的真人玩家即刻展开 30 血标准对决（每回合 60 秒计时）。
                </p>
                <button
                  className="btn btn--gold btn--lg"
                  disabled={connStatus !== 'connected'}
                  onClick={startQuickMatch}
                >
                  开始匹配
                </button>
              </div>

              <div className="lobby-card">
                <div className="lobby-card__badge">🔑 私人约战</div>
                <h3 className="lobby-card__title">好友开房对战</h3>
                <p className="lobby-card__desc">
                  创建 4 位房间码邀请好友，或输入好友的房间码直接进入房间开战。
                </p>
                <div className="lobby-btn-row">
                  <button
                    className="btn btn--gold"
                    disabled={connStatus !== 'connected'}
                    onClick={createRoom}
                  >
                    创建房间
                  </button>
                </div>
                <div className="lobby-join-row">
                  <input
                    className="lobby-input lobby-input--code"
                    type="text"
                    maxLength={4}
                    placeholder="输入 4 位房间码"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && joinRoom()}
                  />
                  <button
                    className="btn"
                    disabled={connStatus !== 'connected' || joinCode.trim().length < 4}
                    onClick={joinRoom}
                  >
                    加入房间
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
