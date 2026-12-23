import Peer from 'peerjs';
import { RARITY_CONFIG } from '../data/prompts.js';
import { formatAltitude, getTierForAltitude } from './scoring.js';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'apex-pvp-';

export function generateRoomCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function sanitizeRoomCode(raw) {
  return String(raw || '')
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
}) {
  const peerId = `${PEER_PREFIX}${code}`;
  const peer = new Peer(peerId, { debug: 0 });
  let activeConn = null;

  peer.on('open', () => {
    onReady?.(code);
  });

  peer.on('connection', (conn) => {
    // Only allow 1 opponent at a time for 1v1 custom match
    if (activeConn && activeConn.open) {
      conn.on('open', () => {
        conn.send({ type: 'ROOM_FULL' });
        setTimeout(() => conn.close(), 150);
      });
      return;
    }

    activeConn = conn;

    conn.on('open', () => {
      onGuestConnected?.();
    });

    conn.on('data', (data) => {
      onMessage?.(data);
    });

    conn.on('close', () => {
      if (activeConn === conn) activeConn = null;
      onDisconnect?.();
    });

    conn.on('error', (err) => {
      onError?.(err?.message || 'Connection error');
    });
  });

  peer.on('error', (err) => {
    if (err?.type === 'unavailable-id') {
      onError?.('Room code collision — please try creating a new room.');
    } else {
      onError?.(err?.message || 'Could not reach P2P signaling server.');
    }
  });

  return {
    send(payload) {
      if (activeConn && activeConn.open) {
        activeConn.send(payload);
      }
    },
    destroy() {
      try {
        activeConn?.close();
      } catch {
        // ignore
      }
      try {
        peer.destroy();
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
}) {
  const peer = new Peer(undefined, { debug: 0 });
  let conn = null;
  let opened = false;
  let timeoutId = null;

  peer.on('open', () => {
    conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true });

    timeoutId = setTimeout(() => {
      if (!opened) {
        onError?.('Room not found or host offline. Double-check the 6-letter code.');
      }
    }, 10000);

    conn.on('open', () => {
      opened = true;
      clearTimeout(timeoutId);
      onConnected?.();
    });

    conn.on('data', (data) => {
      if (data?.type === 'ROOM_FULL') {
        onError?.('This 1v1 room is already full.');
        return;
      }
      onMessage?.(data);
    });

    conn.on('close', () => {
      clearTimeout(timeoutId);
      onDisconnect?.();
    });

    conn.on('error', (err) => {
      clearTimeout(timeoutId);
      onError?.(err?.message || 'Connection failed.');
    });
  });

  peer.on('error', (err) => {
    clearTimeout(timeoutId);
    if (err?.type === 'peer-unavailable') {
      onError?.('Room not found! Check the code or ask host to create a room.');
    } else {
      onError?.(err?.message || 'Unable to connect to room.');
    }
  });

  return {
    send(payload) {
      if (conn && conn.open) {
        conn.send(payload);
      }
    },
    destroy() {
      clearTimeout(timeoutId);
      try {
        conn?.close();
      } catch {
        // ignore
      }
      try {
        peer.destroy();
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
