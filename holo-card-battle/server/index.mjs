/**
 * Holo Card Battle — Authoritative Online Multiplayer Server + Static Asset Server
 * Serves dist/ over HTTP and handles real-time PvP WebSocket rooms on /ws.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

import { CARDS } from '../src/game/cards.js';
import { POWERS, PRESET_DECKS, validateDeck } from '../src/game/decks.js';
import {
  createGame,
  takeEvents,
  canPlayCard,
  canUsePower,
  canAttack,
  attackTargets,
  playCard,
  usePower,
  attack,
  endTurn,
  findChar,
} from '../src/game/engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT || 3001);
const TURN_SECONDS = 60;
const RECONNECT_GRACE_SECONDS = 60;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

/* ---------------- Perspective Normalization ---------------- */

const flipSide = (s) => (s === 'player' ? 'enemy' : s === 'enemy' ? 'player' : s);
const flipUid = (uid) => (uid === 'player-hero' ? 'enemy-hero' : uid === 'enemy-hero' ? 'player-hero' : uid);

function projectSide(side, targetSideId, hidePrivate) {
  const isFlipped = side.id !== targetSideId;
  return {
    id: targetSideId,
    name: side.name,
    portrait: side.portrait,
    hero: {
      ...side.hero,
      uid: `${targetSideId}-hero`,
      owner: targetSideId,
    },
    mana: side.mana,
    maxMana: side.maxMana,
    deck: new Array(side.deck.length).fill(null),
    hand: hidePrivate ? side.hand.map((c) => ({ uid: c.uid })) : side.hand.map((c) => ({ ...c })),
    board: side.board.map((m) => ({
      ...m,
      kw: { ...m.kw },
      owner: isFlipped ? targetSideId : m.owner,
    })),
    power: side.power,
    powerUsed: side.powerUsed,
    fatigue: side.fatigue,
  };
}

function projectStateFor(rawState, viewerSideId) {
  const flip = viewerSideId === 'enemy';
  const myRaw = rawState.sides[viewerSideId];
  const foeRaw = rawState.sides[flipSide(viewerSideId)];
  return {
    seq: rawState.seq,
    turn: rawState.turn,
    round: rawState.round,
    active: flip ? flipSide(rawState.active) : rawState.active,
    first: flip ? flipSide(rawState.first) : rawState.first,
    over: rawState.over,
    winner: flip ? flipSide(rawState.winner) : rawState.winner,
    events: [],
    log: rawState.log.map((l) => ({ ...l, side: flip ? flipSide(l.side) : l.side })),
    sides: {
      player: projectSide(myRaw, 'player', false),
      enemy: projectSide(foeRaw, 'enemy', true),
    },
  };
}

function projectEventsFor(events, viewerSideId) {
  if (viewerSideId === 'player') return events;
  return events.map((ev) => ({
    ...ev,
    uid: ev.uid ? flipUid(ev.uid) : ev.uid,
    side: ev.side ? flipSide(ev.side) : ev.side,
  }));
}

function projectActionFor(actionMeta, viewerSideId) {
  if (!actionMeta) return null;
  if (viewerSideId === 'player') return actionMeta;
  return {
    ...actionMeta,
    actor: flipSide(actionMeta.actor),
    from: actionMeta.from ? flipUid(actionMeta.from) : actionMeta.from,
    target: actionMeta.target ? flipUid(actionMeta.target) : actionMeta.target,
  };
}

/* ---------------- HTTP Static Server ---------------- */

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
    return;
  }

  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Holo Card Battle WebSocket Server running (dist/ not built yet).');
    return;
  }

  const safeRel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safeRel === '/' ? 'index.html' : safeRel);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const isImmutable = urlPath.startsWith('/assets/') || urlPath.startsWith('/cards/');
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': isImmutable ? 'public, max-age=2592000' : 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
});

/* ---------------- WebSocket Multiplayer Engine ---------------- */

const wss = new WebSocketServer({ server, path: '/ws' });
const rooms = new Map(); // code -> Room
let matchQueue = []; // Client[]

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function genRoomCode() {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastOnlineCount() {
  const count = wss.clients.size;
  const payload = JSON.stringify({ type: 'online_count', count });
  for (const ws of wss.clients) {
    if (ws.readyState === 1) ws.send(payload);
  }
}

function sanitizePlayer(payload) {
  const rawName = String(payload?.name || '匿名画师').trim().slice(0, 12) || '匿名画师';
  const deck = payload?.deck;
  if (!deck || !Array.isArray(deck.cards) || validateDeck(deck.cards).length > 0) {
    const fallback = PRESET_DECKS[0];
    return {
      name: rawName,
      deck: fallback.cards,
      power: fallback.power,
      portrait: fallback.cover,
    };
  }
  const power = POWERS[deck.power] ? deck.power : 'holy';
  const portrait = CARDS[deck.cover] ? deck.cover : deck.cards[0];
  return {
    name: rawName,
    deck: [...deck.cards],
    power,
    portrait,
  };
}

function clearTurnTimer(room) {
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
}

function armTurnTimer(room) {
  clearTurnTimer(room);
  if (!room.game || room.game.over) {
    room.turnDeadline = null;
    return;
  }
  room.turnDeadline = Date.now() + TURN_SECONDS * 1000;
  room.turnTimer = setTimeout(() => {
    if (!room.game || room.game.over) return;
    const timedOutSide = room.game.active;
    endTurn(room.game);
    const events = takeEvents(room.game);
    armTurnTimer(room);
    broadcastGameUpdate(room, { type: 'endTurn', actor: timedOutSide, timeout: true }, events);
  }, TURN_SECONDS * 1000);
}

function startMatchInRoom(room) {
  const p1 = room.players.player;
  const p2 = room.players.enemy;
  if (!p1 || !p2) return;

  room.rematchVotes.clear();
  room.game = createGame({
    player: { name: p1.profile.name, deck: p1.profile.deck, power: p1.profile.power, hp: 30, portrait: p1.profile.portrait },
    enemy: { name: p2.profile.name, deck: p2.profile.deck, power: p2.profile.power, hp: 30, portrait: p2.profile.portrait },
  });
  takeEvents(room.game);
  armTurnTimer(room);

  for (const sideId of ['player', 'enemy']) {
    const client = room.players[sideId];
    const opp = room.players[flipSide(sideId)];
    send(client.ws, {
      type: 'match_start',
      roomCode: room.code,
      opponentName: opp.profile.name,
      opponentPortrait: opp.profile.portrait,
      turnDeadline: room.turnDeadline,
      state: projectStateFor(room.game, sideId),
    });
  }
}

function broadcastGameUpdate(room, actionMeta, events) {
  for (const sideId of ['player', 'enemy']) {
    const client = room.players[sideId];
    if (!client) continue;
    send(client.ws, {
      type: 'game_update',
      action: projectActionFor(actionMeta, sideId),
      events: projectEventsFor(events, sideId),
      turnDeadline: room.turnDeadline,
      state: projectStateFor(room.game, sideId),
    });
  }
}

function removeFromQueue(client) {
  matchQueue = matchQueue.filter((c) => c !== client);
}

function clearDisconnectTimer(slot) {
  if (slot?.disconnectTimer) {
    clearTimeout(slot.disconnectTimer);
    slot.disconnectTimer = null;
  }
}

function detachClientFromRoom(client, notifyDisconnect = true) {
  const room = client.room;
  if (!room) return;
  const sideId = client.sideId;
  clearDisconnectTimer(client);
  client.room = null;
  client.sideId = null;

  if (room.players[sideId] === client) {
    room.players[sideId] = null;
  }

  const otherSide = flipSide(sideId);
  const opponent = room.players[otherSide];

  if (opponent && notifyDisconnect) {
    if (room.game && !room.game.over) {
      clearTurnTimer(room);
      room.game.over = true;
      room.game.winner = otherSide;
      send(opponent.ws, {
        type: 'opponent_left',
        state: projectStateFor(room.game, otherSide),
      });
    } else {
      send(opponent.ws, { type: 'opponent_left', state: null });
    }
  }

  if (!room.players.player && !room.players.enemy) {
    clearTurnTimer(room);
    rooms.delete(room.code);
  }
}

function handleSocketDrop(client) {
  const room = client.room;
  if (!room) return;
  const sideId = client.sideId;

  // If match is actively in progress, grant a 60s reconnect grace window instead of instant forfeit
  if (room.game && !room.game.over && client.token) {
    client.ws = null;
    const otherSide = flipSide(sideId);
    const opponent = room.players[otherSide];
    if (opponent?.ws) {
      send(opponent.ws, {
        type: 'opponent_status',
        status: 'reconnecting',
        seconds: RECONNECT_GRACE_SECONDS,
      });
    }
    clearDisconnectTimer(client);
    client.disconnectTimer = setTimeout(() => {
      if (room.players[sideId] === client && !client.ws) {
        detachClientFromRoom(client, true);
      }
    }, RECONNECT_GRACE_SECONDS * 1000);
    return;
  }

  detachClientFromRoom(client, true);
}

function tryRejoinRoom(newClient, codeInput, token) {
  if (!token) {
    send(newClient.ws, { type: 'rejoin_failed' });
    return;
  }
  const code = String(codeInput || '').trim().toUpperCase();
  let targetRoom = code ? rooms.get(code) : null;
  let targetSide = null;

  if (targetRoom) {
    for (const s of ['player', 'enemy']) {
      if (targetRoom.players[s]?.token === token) {
        targetSide = s;
        break;
      }
    }
  } else {
    for (const r of rooms.values()) {
      for (const s of ['player', 'enemy']) {
        if (r.players[s]?.token === token) {
          targetRoom = r;
          targetSide = s;
          break;
        }
      }
      if (targetSide) break;
    }
  }

  if (!targetRoom || !targetSide || !targetRoom.game || targetRoom.game.over) {
    send(newClient.ws, { type: 'rejoin_failed' });
    return;
  }

  const oldSlot = targetRoom.players[targetSide];
  clearDisconnectTimer(oldSlot);
  if (oldSlot.ws && oldSlot.ws !== newClient.ws) {
    try { oldSlot.ws.close(); } catch {}
  }

  // Re-bind newClient to the existing player slot
  newClient.profile = oldSlot.profile;
  newClient.token = token;
  newClient.room = targetRoom;
  newClient.sideId = targetSide;
  oldSlot.room = null;
  oldSlot.sideId = null;
  oldSlot.ws = null;
  targetRoom.players[targetSide] = newClient;

  const opp = targetRoom.players[flipSide(targetSide)];
  send(newClient.ws, {
    type: 'match_resume',
    roomCode: targetRoom.code,
    opponentName: opp?.profile?.name || '对手',
    opponentPortrait: opp?.profile?.portrait || 'hydra',
    turnDeadline: targetRoom.turnDeadline,
    state: projectStateFor(targetRoom.game, targetSide),
  });
  if (opp?.ws) {
    send(opp.ws, { type: 'opponent_status', status: 'reconnected' });
  }
}

function handleAction(client, msg) {
  const room = client.room;
  if (!room || !room.game || room.game.over) return;
  const sideId = client.sideId;
  const g = room.game;

  if (msg.action === 'surrender') {
    clearTurnTimer(room);
    g.over = true;
    g.winner = flipSide(sideId);
    broadcastGameUpdate(room, { type: 'surrender', actor: sideId }, []);
    return;
  }

  if (g.active !== sideId) {
    send(client.ws, { type: 'error', message: '现在不是你的回合' });
    return;
  }

  const serverTarget = msg.target ? (sideId === 'enemy' ? flipUid(msg.target) : msg.target) : null;
  const serverFrom = msg.from ? (sideId === 'enemy' ? flipUid(msg.from) : msg.from) : null;

  if (msg.action === 'play') {
    const chk = canPlayCard(g, sideId, msg.handUid);
    if (!chk.ok) return send(client.ws, { type: 'error', message: chk.reason || '无法打出' });
    if (chk.targets && serverTarget && !chk.targets.includes(serverTarget)) {
      return send(client.ws, { type: 'error', message: '目标不合法' });
    }
    const card = g.sides[sideId].hand.find((c) => c.uid === msg.handUid);
    const cardId = card?.cardId;
    playCard(g, sideId, msg.handUid, serverTarget);
    const events = takeEvents(g);
    if (g.over) clearTurnTimer(room);
    broadcastGameUpdate(room, { type: 'play', actor: sideId, cardId, target: serverTarget }, events);
    return;
  }

  if (msg.action === 'power') {
    const chk = canUsePower(g, sideId);
    if (!chk.ok) return send(client.ws, { type: 'error', message: chk.reason || '无法使用技能' });
    if (chk.targets && (!serverTarget || !chk.targets.includes(serverTarget))) {
      return send(client.ws, { type: 'error', message: '目标不合法' });
    }
    usePower(g, sideId, serverTarget);
    const events = takeEvents(g);
    if (g.over) clearTurnTimer(room);
    broadcastGameUpdate(room, { type: 'power', actor: sideId, target: serverTarget }, events);
    return;
  }

  if (msg.action === 'attack') {
    const attacker = findChar(g, serverFrom);
    if (!attacker || attacker.owner !== sideId || !canAttack(g, attacker)) {
      return send(client.ws, { type: 'error', message: '该随从无法攻击' });
    }
    const validTargets = attackTargets(g, attacker);
    if (!serverTarget || !validTargets.includes(serverTarget)) {
      return send(client.ws, { type: 'error', message: '攻击目标不合法' });
    }
    attack(g, serverFrom, serverTarget);
    const events = takeEvents(g);
    if (g.over) clearTurnTimer(room);
    broadcastGameUpdate(room, { type: 'attack', actor: sideId, from: serverFrom, target: serverTarget }, events);
    return;
  }

  if (msg.action === 'endTurn') {
    endTurn(g);
    const events = takeEvents(g);
    armTurnTimer(room);
    broadcastGameUpdate(room, { type: 'endTurn', actor: sideId }, events);
  }
}

wss.on('connection', (ws) => {
  const client = { ws, token: null, profile: null, room: null, sideId: null, disconnectTimer: null };
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  broadcastOnlineCount();

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (msg.token && typeof msg.token === 'string') {
      client.token = msg.token.slice(0, 64);
    }

    switch (msg.type) {
      case 'ping': {
        ws.isAlive = true;
        send(ws, { type: 'pong' });
        break;
      }

      case 'rejoin_room': {
        tryRejoinRoom(client, msg.code, client.token || msg.token);
        break;
      }

      case 'sync_state': {
        const room = client.room;
        if (!room || !room.game) return;
        send(ws, {
          type: 'state_sync',
          turnDeadline: room.turnDeadline,
          state: projectStateFor(room.game, client.sideId),
        });
        break;
      }

      case 'quick_match': {
        detachClientFromRoom(client, true);
        removeFromQueue(client);
        client.profile = sanitizePlayer(msg);

        // Clean dead sockets in queue
        matchQueue = matchQueue.filter((c) => c.ws.readyState === 1);
        if (matchQueue.length > 0) {
          const peer = matchQueue.shift();
          const code = genRoomCode();
          const room = { code, players: { player: peer, enemy: client }, game: null, turnTimer: null, turnDeadline: null, rematchVotes: new Set() };
          rooms.set(code, room);
          peer.room = room;
          peer.sideId = 'player';
          client.room = room;
          client.sideId = 'enemy';
          startMatchInRoom(room);
        } else {
          matchQueue.push(client);
          send(ws, { type: 'queued' });
        }
        break;
      }

      case 'cancel_match': {
        removeFromQueue(client);
        send(ws, { type: 'queue_cancelled' });
        break;
      }

      case 'create_room': {
        detachClientFromRoom(client, true);
        removeFromQueue(client);
        client.profile = sanitizePlayer(msg);
        const code = genRoomCode();
        const room = { code, players: { player: client, enemy: null }, game: null, turnTimer: null, turnDeadline: null, rematchVotes: new Set() };
        rooms.set(code, room);
        client.room = room;
        client.sideId = 'player';
        send(ws, { type: 'room_created', code });
        break;
      }

      case 'join_room': {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'error', message: `房间 ${code || '????'} 不存在或已关闭` });
          return;
        }
        if (room.players.enemy || room.game) {
          send(ws, { type: 'error', message: '该房间已满员' });
          return;
        }
        if (room.players.player === client) return;
        detachClientFromRoom(client, true);
        removeFromQueue(client);
        client.profile = sanitizePlayer(msg);
        room.players.enemy = client;
        client.room = room;
        client.sideId = 'enemy';
        startMatchInRoom(room);
        break;
      }

      case 'leave_room': {
        removeFromQueue(client);
        detachClientFromRoom(client, true);
        break;
      }

      case 'action': {
        handleAction(client, msg);
        break;
      }

      case 'emote': {
        const room = client.room;
        if (!room || !room.game) return;
        const text = String(msg.text || '').trim().slice(0, 16);
        if (!text) return;
        const otherClient = room.players[flipSide(client.sideId)];
        send(otherClient?.ws, { type: 'emote', side: 'enemy', text });
        send(ws, { type: 'emote', side: 'player', text });
        break;
      }

      case 'rematch': {
        const room = client.room;
        if (!room || !room.game?.over) return;
        if (!room.players.player || !room.players.enemy) {
          send(ws, { type: 'error', message: '对手已离开房间' });
          return;
        }
        room.rematchVotes.add(client.sideId);
        if (room.rematchVotes.size >= 2) {
          startMatchInRoom(room);
        } else {
          const otherClient = room.players[flipSide(client.sideId)];
          send(ws, { type: 'rematch_waiting' });
          send(otherClient.ws, { type: 'rematch_requested' });
        }
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    removeFromQueue(client);
    handleSocketDrop(client);
    broadcastOnlineCount();
  });
});

// Keepalive ping every 30s so proxies/load-balancers don't drop idle WebSockets
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Holo Card Battle server listening on http://0.0.0.0:${PORT} (WS: /ws)`);
});
