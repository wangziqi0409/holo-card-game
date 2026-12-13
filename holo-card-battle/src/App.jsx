import { useCallback, useEffect, useState } from 'react';
import { UIProvider, useStored } from './ui.jsx';
import { getDeckById } from './game/decks.js';
import { battleNet } from './game/net.js';
import Menu from './components/Menu.jsx';
import Ladder from './components/Ladder.jsx';
import Lobby from './components/Lobby.jsx';
import Draft, { createDraftRun } from './components/Draft.jsx';
import Builder from './components/Builder.jsx';
import Battle from './components/Battle.jsx';
import RulesModal from './components/RulesModal.jsx';
import { sfx } from './game/sfx.js';

function getInitialRoomFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = (params.get('room') || '').trim().toUpperCase().slice(0, 4);
    return code.length === 4 ? code : '';
  } catch {
    return '';
  }
}

export default function App() {
  const initialRoom = getInitialRoomFromUrl();
  const [screen, setScreen] = useState(initialRoom ? 'lobby' : 'menu');
  const [deckId, setDeckId] = useStored('hcb.deck', 'temple');
  const [custom, setCustom] = useStored('hcb.custom', null);
  const [progress, setProgress] = useStored('hcb.progress', { beaten: [] });
  const [draftRun, setDraftRun] = useStored('hcb.draft', createDraftRun());
  const [draftStats, setDraftStats] = useStored('hcb.draftStats', { crowns: 0, totalWins: 0 });
  const [playerName, setPlayerName] = useStored('hcb.name', `画师${Math.floor(100 + Math.random() * 900)}`);
  const [battle, setBattle] = useState(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  const go = useCallback((s) => {
    sfx.click();
    setScreen(s);
  }, []);

  const startBattle = useCallback(
    (opponent) => {
      const deck = getDeckById(deckId, custom ? { ...custom, id: 'custom' } : null);
      setBattle({ opponent, deck, online: null, isDraft: false, key: Date.now() });
      setScreen('battle');
    },
    [deckId, custom],
  );

  const startDraftBattle = useCallback((opponent, deck) => {
    setBattle({ opponent, deck, online: null, isDraft: true, key: Date.now() });
    setScreen('battle');
  }, []);

  const handleDraftFinish = useCallback(
    (won) => {
      setDraftRun((r) => {
        if (r.phase !== 'ready') return r;
        const wins = won ? r.wins + 1 : r.wins;
        const losses = won ? r.losses : r.losses + 1;
        const done = wins >= 3 || losses >= 2;
        return { ...r, wins, losses, phase: done ? 'done' : 'ready' };
      });
      if (won) {
        setDraftStats((s) => ({
          totalWins: (s.totalWins || 0) + 1,
          crowns: (s.crowns || 0) + (draftRun.wins + 1 >= 3 ? 1 : 0),
        }));
      }
    },
    [setDraftRun, setDraftStats, draftRun.wins],
  );

  const startOnlineBattle = useCallback((matchMsg, resumed = false) => {
    setBattle({
      opponent: null,
      deck: null,
      online: {
        net: battleNet,
        roomCode: matchMsg.roomCode,
        opponentName: matchMsg.opponentName,
        turnDeadline: matchMsg.turnDeadline,
        initialState: matchMsg.state,
        resumed,
      },
      isDraft: false,
      key: Date.now(),
    });
    setScreen('battle');
  }, []);

  // Auto-rejoin an in-progress online match after accidental page refresh
  useEffect(() => {
    const activeRoom = battleNet.getActiveRoom();
    if (!activeRoom) return;
    battleNet.connect();
    const unsub = battleNet.subscribe((msg) => {
      if (msg.type === 'match_resume') {
        startOnlineBattle(msg, true);
      }
    });
    return unsub;
  }, [startOnlineBattle]);

  const markBeaten = useCallback(
    (id) => setProgress((p) => (p.beaten.includes(id) ? p : { ...p, beaten: [...p.beaten, id] })),
    [setProgress],
  );

  return (
    <UIProvider>
      {screen === 'menu' && <Menu onGo={go} onRules={() => setRulesOpen(true)} />}
      {screen === 'ladder' && (
        <Ladder
          onBack={() => go('menu')}
          deckId={deckId}
          setDeckId={setDeckId}
          custom={custom}
          progress={progress}
          onFight={startBattle}
        />
      )}
      {screen === 'lobby' && (
        <Lobby
          onBack={() => go('menu')}
          deckId={deckId}
          setDeckId={setDeckId}
          custom={custom}
          playerName={playerName}
          setPlayerName={setPlayerName}
          initialRoomCode={initialRoom}
          onMatchStart={startOnlineBattle}
        />
      )}
      {screen === 'draft' && (
        <Draft
          onBack={() => go('menu')}
          run={draftRun}
          setRun={setDraftRun}
          stats={draftStats}
          onFight={startDraftBattle}
        />
      )}
      {screen === 'builder' && (
        <Builder
          onBack={() => go('menu')}
          custom={custom}
          onSave={(deck, valid) => {
            setCustom(deck);
            if (valid) setDeckId('custom');
          }}
        />
      )}
      {screen === 'battle' && battle && (
        <Battle
          key={battle.key}
          opponent={battle.opponent}
          deck={battle.deck}
          online={battle.online}
          isDraft={battle.isDraft}
          progress={progress}
          onWin={battle.isDraft ? () => handleDraftFinish(true) : markBeaten}
          onDraftLoss={battle.isDraft ? () => handleDraftFinish(false) : null}
          onRematch={() => setBattle((b) => ({ ...b, key: Date.now() }))}
          onExit={() => {
            const wasOnline = Boolean(battle.online);
            const wasDraft = Boolean(battle.isDraft);
            if (wasOnline) battleNet.send({ type: 'leave_room' });
            setBattle(null);
            setScreen(wasOnline ? 'lobby' : wasDraft ? 'draft' : 'ladder');
          }}
        />
      )}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </UIProvider>
  );
}
