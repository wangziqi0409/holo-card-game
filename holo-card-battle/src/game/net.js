/**
 * Auto-reconnecting WebSocket client with session token, heartbeat, and mid-match rejoin.
 */

const TOKEN_KEY = 'hcb.token';
const ACTIVE_ROOM_KEY = 'hcb.activeRoom';

function getOrCreateToken() {
  try {
    let t = localStorage.getItem(TOKEN_KEY);
    if (!t) {
      t = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(TOKEN_KEY, t);
    }
    return t;
  } catch {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getWsUrl() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export class BattleNet {
  constructor() {
    this.token = getOrCreateToken();
    this.ws = null;
    this.status = 'disconnected'; // 'disconnected' | 'connecting' | 'connected'
    this.onlineCount = 1;
    this.listeners = new Set();
    this.reconnectTimer = null;
    this.pingTimer = null;
    this.pongTimer = null;
    this.manualClose = false;
  }

  getActiveRoom() {
    try {
      return sessionStorage.getItem(ACTIVE_ROOM_KEY) || '';
    } catch {
      return '';
    }
  }

  setActiveRoom(code) {
    try {
      if (code) sessionStorage.setItem(ACTIVE_ROOM_KEY, String(code).toUpperCase());
      else sessionStorage.removeItem(ACTIVE_ROOM_KEY);
    } catch {}
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(event) {
    for (const fn of this.listeners) {
      try {
        fn(event);
      } catch (e) {
        console.error('[BattleNet listener error]', e);
      }
    }
  }

  clearHeartbeat() {
    clearInterval(this.pingTimer);
    clearTimeout(this.pongTimer);
    this.pingTimer = null;
    this.pongTimer = null;
  }

  startHeartbeat() {
    this.clearHeartbeat();
    this.pingTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      this.ws.send(JSON.stringify({ type: 'ping', token: this.token }));
      clearTimeout(this.pongTimer);
      this.pongTimer = setTimeout(() => {
        // Dead / zombie socket detected — force close to trigger immediate reconnect
        if (this.ws) {
          try { this.ws.close(); } catch {}
        }
      }, 5000);
    }, 15000);
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.manualClose = false;
    this.status = 'connecting';
    this.emit({ type: '_status', status: this.status });

    const ws = new WebSocket(getWsUrl());
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.status = 'connected';
      this.startHeartbeat();
      this.emit({ type: '_status', status: 'connected' });

      // Automatically attempt to rejoin any active match after drop or page refresh
      const activeRoom = this.getActiveRoom();
      if (activeRoom) {
        this.send({ type: 'rejoin_room', code: activeRoom });
      }
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === 'pong') {
        clearTimeout(this.pongTimer);
        return;
      }
      if (msg.type === 'online_count') {
        this.onlineCount = msg.count;
      }
      if (msg.type === 'match_start' || msg.type === 'match_resume') {
        this.setActiveRoom(msg.roomCode);
      }
      if (msg.type === 'rejoin_failed') {
        this.setActiveRoom('');
      }
      this.emit(msg);
    });

    ws.addEventListener('close', () => {
      this.clearHeartbeat();
      this.ws = null;
      this.status = 'disconnected';
      this.emit({ type: '_status', status: 'disconnected' });
      if (!this.manualClose) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => this.connect(), 1500);
      }
    });

    ws.addEventListener('error', () => {
      // close event handles reconnect
    });
  }

  forceReconnect() {
    this.clearHeartbeat();
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
    this.connect();
  }

  send(payload) {
    if (payload.type === 'leave_room') {
      this.setActiveRoom('');
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify({ ...payload, token: this.token }));
      return true;
    } catch {
      this.forceReconnect();
      return false;
    }
  }

  close() {
    this.manualClose = true;
    this.clearHeartbeat();
    clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.status = 'disconnected';
  }
}

export const battleNet = new BattleNet();
