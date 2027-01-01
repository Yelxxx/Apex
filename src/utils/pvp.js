import { RARITY_CONFIG } from '../data/config.js';
import { formatAltitude, getTierForAltitude } from './scoring.js';

let peerClassPromise = null;
function loadPeerClass() {
  if (!peerClassPromise) {
    peerClassPromise = import('peerjs')
      .then((mod) => {
        const PeerCtor =
          (typeof mod?.Peer === 'function' && mod.Peer) ||
          (typeof mod?.default === 'function' && mod.default) ||
          (typeof mod?.default?.Peer === 'function' && mod.default.Peer) ||
          (typeof mod?.default?.default === 'function' && mod.default.default);
        if (!PeerCtor) {
          throw new Error('PeerJS constructor unavailable');
        }
        return PeerCtor;
      })
      .catch((err) => {
        // Never permanently cache a failed chunk import
        peerClassPromise = null;
        throw err;
      });
  }
  return peerClassPromise;
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'apex-pvp-';

const PEER_OPTIONS = {
  debug: 0,
  secure: true,
  pingInterval: 5000,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  },
};

export function generateRoomCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function sanitizeRoomCode(raw) {
  const str = String(raw || '').trim();
  // Support pasting full invite URLs like https://apex.vercel.app/?room=ABC234
  const urlMatch = str.match(/[?&]room=([a-z0-9]+)/i);
  const extracted = urlMatch ? urlMatch[1] : str;
  return extracted
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function getInviteUrl(roomCode) {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

export function getRoomCodeFromUrl() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return sanitizeRoomCode(params.get('room') || '');
}

export function clearRoomParamFromUrl() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('room')) {
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }
}

export function createHostSession({
  code,
  onReady,
  onGuestConnected,
  onMessage,
  onDisconnect,
  onError,
  onStatus,
}) {
  const peerId = `${PEER_PREFIX}${code}`;
  let PeerCtor = null;
  let peer = null;
  let activeConn = null;
  let destroyed = false;
  let reconnectTimer = null;

  const wireConnection = (conn) => {
    let openedOnce = false;
    const handleOpen = () => {
      if (destroyed || openedOnce) return;
      openedOnce = true;
      onGuestConnected?.();
    };

    if (conn.open) {
      handleOpen();
    } else {
      conn.on('open', handleOpen);
    }

    conn.on('data', (data) => {
      if (!destroyed) onMessage?.(data);
    });

    conn.on('close', () => {
      if (activeConn === conn) activeConn = null;
      if (!destroyed) onDisconnect?.();
    });

    conn.on('error', (err) => {
      if (!destroyed) onError?.(err?.message || 'Connection error');
    });
  };

  const bootPeer = () => {
    if (destroyed || !PeerCtor) return;
    try {
      peer?.destroy();
    } catch {
      // ignore
    }

    peer = new PeerCtor(peerId, PEER_OPTIONS);

    peer.on('open', () => {
      if (destroyed) return;
      onStatus?.('');
      onReady?.(code);
    });

    peer.on('connection', (conn) => {
      if (destroyed) {
        conn.close();
        return;
      }
      // Only allow 1 opponent at a time for 1v1 custom match
      if (activeConn && activeConn.open) {
        const rejectFull = () => {
          try {
            conn.send({ type: 'ROOM_FULL' });
          } catch {
            // ignore
          }
          setTimeout(() => conn.close(), 150);
        };
        if (conn.open) rejectFull();
        else conn.on('open', rejectFull);
        return;
      }

      activeConn = conn;
      wireConnection(conn);
    });

    // Keep room alive if mobile OS suspends WebSocket while Host switches to Messenger to share code!
    peer.on('disconnected', () => {
      if (destroyed || !peer || peer.destroyed) return;
      onStatus?.('RECONNECTING ROOM SIGNAL...');
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(() => {
        if (destroyed || !peer || peer.destroyed) return;
        try {
          peer.reconnect();
        } catch {
          bootPeer();
        }
      }, 1000);
    });

    peer.on('error', (err) => {
      if (destroyed) return;
      if (err?.type === 'unavailable-id') {
        onError?.('Room code collision — please tap Create Room again.');
      } else if (err?.type === 'network' || err?.type === 'socket-error' || err?.type === 'server-error') {
        onStatus?.('SIGNAL INTERRUPTED — RECONNECTING...');
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          if (destroyed) return;
          if (peer && !peer.destroyed && peer.disconnected) {
            try {
              peer.reconnect();
            } catch {
              bootPeer();
            }
          } else {
            bootPeer();
          }
        }, 2000);
      } else {
        onError?.(err?.message || 'Could not reach P2P signaling server.');
      }
    });
  };

  const handleWakeUp = () => {
    if (destroyed || !PeerCtor) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (peer && !peer.destroyed && peer.disconnected) {
      try {
        peer.reconnect();
      } catch {
        bootPeer();
      }
    } else if (!peer || peer.destroyed) {
      bootPeer();
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleWakeUp);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleWakeUp);
  }

  loadPeerClass()
    .then((Ctor) => {
      if (destroyed) return;
      PeerCtor = Ctor;
      bootPeer();
    })
    .catch(() => {
      if (!destroyed) {
        onError?.('Failed to load multiplayer module. Refresh and check your connection.');
      }
    });

  return {
    send(payload) {
      if (activeConn && activeConn.open) {
        activeConn.send(payload);
      }
    },
    destroy() {
      destroyed = true;
      clearTimeout(reconnectTimer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleWakeUp);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleWakeUp);
      }
      try {
        activeConn?.close();
      } catch {
        // ignore
      }
      try {
        peer?.destroy();
      } catch {
        // ignore
      }
    },
  };
}

export function createGuestSession({
  code,
  onConnected,
  onMessage,
  onDisconnect,
  onError,
  onStatus,
}) {
  const MAX_ATTEMPTS = 4;
  let peer = null;
  let conn = null;
  let opened = false;
  let destroyed = false;
  let attempt = 0;
  let timeoutId = null;
  let retryTimerId = null;
  let iceFailed = false;

  const cleanupConn = () => {
    clearTimeout(timeoutId);
    if (conn) {
      try {
        conn.close();
      } catch {
        // ignore
      }
      conn = null;
    }
  };

  const scheduleRetry = (reason) => {
    if (destroyed || opened) return;
    cleanupConn();
    if (attempt < MAX_ATTEMPTS) {
      onStatus?.(`WAITING FOR HOST ROOM (RETRY ${attempt + 1}/${MAX_ATTEMPTS})...`);
      clearTimeout(retryTimerId);
      retryTimerId = setTimeout(() => {
        if (!destroyed && !opened) {
          attemptConnect();
        }
      }, 2200);
    } else {
      onError?.(reason);
    }
  };

  const attemptConnect = () => {
    if (destroyed || opened || !peer || peer.destroyed) return;
    attempt += 1;
    iceFailed = false;

    if (attempt === 1) {
      onStatus?.(`CONNECTING TO ROOM ${code}...`);
    } else {
      onStatus?.(`CONNECTING TO ROOM ${code} (TRY ${attempt}/${MAX_ATTEMPTS})...`);
    }

    conn = peer.connect(`${PEER_PREFIX}${code}`, {
      reliable: true,
      serialization: 'json',
    });

    if (!conn) {
      scheduleRetry('Could not initiate connection to room.');
      return;
    }

    // Monitor WebRTC ICE state so strict mobile/carrier NAT blocks report clearly
    const attachIceListener = () => {
      const pc = conn?.peerConnection;
      if (!pc) return;
      pc.oniceconnectionstatechange = () => {
        if (destroyed || opened) return;
        const st = pc.iceConnectionState;
        if (st === 'failed') {
          iceFailed = true;
          clearTimeout(timeoutId);
          onError?.(
            'Direct P2P blocked by mobile data/firewall (NAT). Try Wi-Fi on one device and tap Retry.'
          );
        }
      };
    };

    const handleOpen = () => {
      if (destroyed || opened) return;
      opened = true;
      clearTimeout(timeoutId);
      clearTimeout(retryTimerId);
      onStatus?.('');
      onConnected?.();
    };

    if (conn.open) {
      handleOpen();
    } else {
      conn.on('open', handleOpen);
    }

    conn.on('data', (data) => {
      if (destroyed) return;
      if (data?.type === 'ROOM_FULL') {
        clearTimeout(timeoutId);
        clearTimeout(retryTimerId);
        onError?.('This 1v1 room is already full.');
        return;
      }
      onMessage?.(data);
    });

    conn.on('close', () => {
      clearTimeout(timeoutId);
      if (!destroyed && opened) {
        onDisconnect?.();
      }
    });

    conn.on('error', (err) => {
      clearTimeout(timeoutId);
      if (destroyed || opened) return;
      scheduleRetry(err?.message || 'Connection failed. Tap Retry to try again.');
    });

    setTimeout(attachIceListener, 250);

    timeoutId = setTimeout(() => {
      if (!opened && !destroyed && !iceFailed) {
        const msg =
          attempt >= MAX_ATTEMPTS
            ? 'Could not reach room. Make sure Host stays on the Lobby screen, or try Wi-Fi if mobile data blocks P2P.'
            : 'Room handshake timed out — retrying...';
        scheduleRetry(msg);
      }
    }, 8500);
  };

  loadPeerClass()
    .then((PeerCtor) => {
      if (destroyed) return;
      peer = new PeerCtor(undefined, PEER_OPTIONS);

      peer.on('open', () => {
        if (destroyed) return;
        attemptConnect();
      });

      peer.on('error', (err) => {
        clearTimeout(timeoutId);
        if (destroyed || opened) return;
        if (err?.type === 'peer-unavailable') {
          scheduleRetry(
            `Room "${code}" not found! Double-check the 6-letter code and make sure Host has the Lobby open.`
          );
        } else {
          onError?.(err?.message || 'Unable to connect to room signaling server.');
        }
      });
    })
    .catch(() => {
      if (!destroyed) {
        onError?.('Failed to load multiplayer module. Refresh and check your connection.');
      }
    });

  return {
    send(payload) {
      if (conn && conn.open) {
        conn.send(payload);
      }
    },
    destroy() {
      destroyed = true;
      clearTimeout(timeoutId);
      clearTimeout(retryTimerId);
      try {
        conn?.close();
      } catch {
        // ignore
      }
      try {
        peer?.destroy();
      } catch {
        // ignore
      }
    },
  };
}

export function buildDuelShareText({
  myName,
  oppName,
  myAltitude,
  oppAltitude,
  myResults,
  oppResults,
  roundsCount,
  pack,
}) {
  const packLabel = pack === 'general' ? 'GENERAL' : pack === 'all' ? 'MIXED' : 'PH';
  const myTier = getTierForAltitude(myAltitude);
  const verdict =
    myAltitude > oppAltitude
      ? `👑 ${myName} WON!`
      : myAltitude < oppAltitude
        ? `👑 ${oppName} WON!`
        : '🤝 DRAW!';

  const lines = myResults.map((r, i) => {
    const opp = oppResults[i];
    const myCfg = RARITY_CONFIG[r?.rarity] || RARITY_CONFIG.miss;
    const oppCfg = RARITY_CONFIG[opp?.rarity] || RARITY_CONFIG.miss;
    return `R${i + 1}: ${myCfg.emoji} +${formatAltitude(r?.altitude || 0)} vs ${oppCfg.emoji} +${formatAltitude(opp?.altitude || 0)}`;
  });

  return [
    `⚔️ APEX 1v1 DUEL · ${packLabel} (${roundsCount}R)`,
    `${verdict}`,
    `${myName}: ${formatAltitude(myAltitude)} (${myTier.emoji} ${myTier.name})`,
    `${oppName}: ${formatAltitude(oppAltitude)}`,
    '',
    ...lines,
    '',
    'Fly higher in APEX! 🪁',
  ].join('\n');
}
