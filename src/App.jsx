import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import AscentScene, { altitudeToProgress } from './components/AscentScene';
import {
  AscentLogChart,
  BearingCard,
  BellCurveChart,
  computeApexScore,
} from './components/AscentCharts';
import { PROMPT_PACKS, RARITY_CONFIG } from './data/config';
import { loadPromptBank, prefetchPromptBank } from './data/promptLoader';

const VersusSummary = lazy(() => import('./components/VersusSummary'));
import {
  buildShareText,
  evaluateAnswer,
  findCloseSuggestion,
  formatAltitude,
  getTierForAltitude,
  pickPrompts,
} from './utils/scoring';
import {
  buildDuelShareText,
  clearRoomParamFromUrl,
  createGuestSession,
  createHostSession,
  generateRoomCode,
  getInviteUrl,
  getRoomCodeFromUrl,
  sanitizeRoomCode,
} from './utils/pvp';
import { playSfx } from './utils/sound';

const STATS_KEY = 'apex_pixel_stats_v1';
const THEME_KEY = 'apex_pixel_theme_v1';
const NAME_KEY = 'apex_player_name_v1';
const ROUND_TIME_SEC = 25;
const REST_TIME_SEC = 5;
const LEGEND_RARITIES = [
  { key: 'common', label: 'COMMON' },
  { key: 'uncommon', label: 'UNCOMMON' },
  { key: 'rare', label: 'RARE' },
  { key: 'epic', label: 'EPIC' },
  { key: 'mythic', label: 'MYTHIC' },
  { key: 'easter', label: 'SECRET' },
];

function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return { matchesPlayed: 0, bestAltitude: 0, totalAltitude: 0 };
}

function saveStats(stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function loadPlayerName() {
  try {
    const saved = localStorage.getItem(NAME_KEY);
    if (saved && saved.trim()) return saved.trim().slice(0, 14);
  } catch {
    // ignore
  }
  return '';
}

export default function App() {
  const initialInviteCode = getRoomCodeFromUrl();

  const [gameMode, setGameMode] = useState(initialInviteCode ? 'versus' : 'solo'); // 'solo' | 'versus'
  const [phase, setPhase] = useState('start'); // 'start' | 'lobby' | 'playing' | 'summary'
  const [roundsCount, setRoundsCount] = useState(5);
  const [promptPack, setPromptPack] = useState('ph'); // 'ph' | 'general' | 'all'
  const [theme, setTheme] = useState(loadTheme); // 'dark' (night) | 'light' (sunny)

  // Shared gameplay state
  const [deck, setDeck] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [altitude, setAltitude] = useState(0);
  const [lastGain, setLastGain] = useState(0);
  const [myBoostEvent, setMyBoostEvent] = useState(null);
  const [oppBoostEvent, setOppBoostEvent] = useState(null);
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [tryAgainMsg, setTryAgainMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME_SEC);
  const [restLeft, setRestLeft] = useState(REST_TIME_SEC);
  const [results, setResults] = useState([]);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [loadingDeck, setLoadingDeck] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [stats, setStats] = useState(loadStats);

  // Versus 1v1 custom room state
  const [playerName, setPlayerName] = useState(loadPlayerName);
  const [joinCodeInput, setJoinCodeInput] = useState(initialInviteCode);
  const [roomCode, setRoomCode] = useState('');
  const [pvpRole, setPvpRole] = useState(null); // 'host' | 'guest'
  const [pvpStatus, setPvpStatus] = useState('idle'); // 'idle' | 'creating' | 'waiting' | 'connecting' | 'connected' | 'error'
  const [pvpStatusNote, setPvpStatusNote] = useState('');
  const [pvpError, setPvpError] = useState('');
  const [oppConnected, setOppConnected] = useState(false);
  const [oppName, setOppName] = useState('FRIEND');
  const [oppAltitude, setOppAltitude] = useState(0);
  const [oppActiveRarity, setOppActiveRarity] = useState(null);
  const [oppRoundLocks, setOppRoundLocks] = useState({}); // { [roundIdx]: evalResult }
  const [oppResults, setOppResults] = useState([]);
  const [rematchRequested, setRematchRequested] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(''); // '' | 'link' | 'code'

  const sessionRef = useRef(null);
  const inputRef = useRef(null);

  // Keep latest values accessible inside PeerJS callbacks
  const latestRef = useRef({});
  latestRef.current = {
    playerName,
    promptPack,
    roundsCount,
    pvpRole,
    muted,
    phase,
  };

  const myDisplayName = (playerName.trim() || (pvpRole === 'host' ? 'HOST' : 'PLAYER')).toUpperCase();
  const currentPrompt = deck[roundIndex];
  const currentTier = getTierForAltitude(altitude);
  const activeRarity = currentFeedback ? currentFeedback.rarity : null;

  const isVersus = gameMode === 'versus';
  const oppCurrentLock = isVersus ? oppRoundLocks[roundIndex] || null : null;
  const roundResolved = isVersus
    ? Boolean(currentFeedback && oppCurrentLock)
    : Boolean(currentFeedback);

  const suggestion =
    phase === 'playing' && !currentFeedback && currentPrompt
      ? findCloseSuggestion(inputValue, currentPrompt)
      : null;

  const destroyPvpSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.destroy();
      sessionRef.current = null;
    }
    setRoomCode('');
    setPvpRole(null);
    setPvpStatus('idle');
    setPvpStatusNote('');
    setPvpError('');
    setOppConnected(false);
    setOppName('FRIEND');
    setOppAltitude(0);
    setOppActiveRarity(null);
    setOppRoundLocks({});
    setOppResults([]);
    setRematchRequested(false);
    clearRoomParamFromUrl();
  }, []);

  // Sync mobile browser / standalone PWA status bar color with Light/Dark theme
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#38bdf8' : '#07111d');
    }
  }, [theme]);

  // Listen for PWA install prompt & online/offline status
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => setInstallPrompt(null);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    playSfx('click', muted);
    installPrompt.prompt();
    try {
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    } catch {
      setInstallPrompt(null);
    }
  };

  // Cleanup peer connection on unmount & prefetch prompt bank during idle time
  useEffect(() => {
    prefetchPromptBank();
    return () => {
      if (sessionRef.current) {
        sessionRef.current.destroy();
        sessionRef.current = null;
      }
    };
  }, []);

  const persistName = (val) => {
    const cleaned = val.slice(0, 14);
    setPlayerName(cleaned);
    try {
      localStorage.setItem(NAME_KEY, cleaned.trim());
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    playSfx('click', muted);
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const acceptSuggestion = () => {
    if (!suggestion) return;
    playSfx('click', muted);
    setInputValue(suggestion);
    setTryAgainMsg('');
    if (inputRef.current) inputRef.current.focus();
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'Tab' && suggestion) {
      e.preventDefault();
      acceptSuggestion();
    }
  };

  // Start a synchronized Versus match from a list of prompt IDs
  const beginVersusMatchFromDeck = useCallback(async (promptIds, pack, count) => {
    setLoadingDeck(true);
    try {
      const { prompts } = await loadPromptBank();
      const promptMap = new Map(prompts.map((p) => [p.id, p]));
      const resolvedDeck = promptIds.map((id) => promptMap.get(id)).filter(Boolean);
      if (!resolvedDeck.length) return;

      setPromptPack(pack);
      setRoundsCount(count);
      setDeck(resolvedDeck);
      setRoundIndex(0);
      setInputValue('');
      setAltitude(0);
      setLastGain(0);
      setMyBoostEvent(null);
      setOppBoostEvent(null);
      setOppAltitude(0);
      setOppActiveRarity(null);
      setCurrentFeedback(null);
      setOppRoundLocks({});
      setOppResults([]);
      setTryAgainMsg('');
      setTimeLeft(ROUND_TIME_SEC);
      setRestLeft(REST_TIME_SEC);
      setResults([]);
      setCopied(false);
      setRematchRequested(false);
      setShowHelp(false);
      setPhase('playing');
    } finally {
      setLoadingDeck(false);
    }
  }, []);

  // Handle incoming P2P messages from opponent
  const handlePvpMessage = useCallback(
    (msg) => {
      if (!msg || !msg.type) return;
      const { muted: isMuted } = latestRef.current;

      switch (msg.type) {
        case 'HELLO': {
          const incomingName = String(msg.name || 'FRIEND').trim().slice(0, 14).toUpperCase();
          setOppName(incomingName);
          if (latestRef.current.pvpRole === 'host' && sessionRef.current) {
            const hostLabel = (latestRef.current.playerName.trim() || 'HOST').toUpperCase();
            sessionRef.current.send({
              type: 'LOBBY_STATE',
              hostName: hostLabel,
              pack: latestRef.current.promptPack,
              roundsCount: latestRef.current.roundsCount,
            });
          }
          break;
        }
        case 'LOBBY_STATE': {
          if (msg.hostName) setOppName(String(msg.hostName).toUpperCase());
          if (msg.pack) setPromptPack(msg.pack);
          if (msg.roundsCount) setRoundsCount(msg.roundsCount);
          break;
        }
        case 'START_MATCH': {
          playSfx('rare', isMuted);
          if (msg.hostName && latestRef.current.pvpRole === 'guest') {
            setOppName(String(msg.hostName).toUpperCase());
          }
          beginVersusMatchFromDeck(msg.promptIds || [], msg.pack || 'ph', msg.roundsCount || 5);
          break;
        }
        case 'ROUND_LOCK': {
          const idx = msg.roundIndex;
          const res = msg.result;
          if (typeof idx === 'number' && res) {
            setOppRoundLocks((prev) => ({ ...prev, [idx]: res }));
          }
          break;
        }
        case 'REMATCH_REQUEST': {
          playSfx('click', isMuted);
          setRematchRequested(true);
          break;
        }
        default:
          break;
      }
    },
    [beginVersusMatchFromDeck]
  );

  // Host: Create custom 1v1 room
  const handleCreateRoom = () => {
    if (isOffline) {
      setPvpError('1v1 Versus needs internet — Solo Mode works 100% offline!');
      return;
    }
    playSfx('click', muted);
    destroyPvpSession();
    const code = generateRoomCode(6);
    setGameMode('versus');
    setPvpRole('host');
    setRoomCode(code);
    setPvpStatus('creating');
    setPvpStatusNote('');
    setPvpError('');
    setPhase('lobby');

    sessionRef.current = createHostSession({
      code,
      onReady: () => {
        setPvpStatus('waiting');
        setPvpStatusNote('');
        setPvpError('');
      },
      onStatus: (note) => {
        setPvpStatusNote(note || '');
      },
      onGuestConnected: () => {
        playSfx('rare', latestRef.current.muted);
        setOppConnected(true);
        setPvpStatus('connected');
        setPvpStatusNote('');
        setPvpError('');
        const hostLabel = (latestRef.current.playerName.trim() || 'HOST').toUpperCase();
        sessionRef.current?.send({
          type: 'LOBBY_STATE',
          hostName: hostLabel,
          pack: latestRef.current.promptPack,
          roundsCount: latestRef.current.roundsCount,
        });
      },
      onMessage: handlePvpMessage,
      onDisconnect: () => {
        setOppConnected(false);
        setOppName('FRIEND');
        setRematchRequested(false);
        if (latestRef.current.phase === 'lobby') {
          setPvpStatus('waiting');
        }
      },
      onError: (errMsg) => {
        setPvpStatus('error');
        setPvpError(errMsg);
      },
    });
  };

  // Guest: Join friend's custom 1v1 room (accepts optional override code for 1-tap retry / invite link)
  const joinRoomWithCode = (rawCode) => {
    if (isOffline) {
      setPvpError('1v1 Versus needs internet — Solo Mode works 100% offline!');
      return;
    }
    const cleaned = sanitizeRoomCode(rawCode);
    if (cleaned.length < 4) {
      setPvpError('Enter the 6-character room code (or paste the invite link) from your friend.');
      return;
    }

    playSfx('click', muted);
    destroyPvpSession();
    setGameMode('versus');
    setPvpRole('guest');
    setRoomCode(cleaned);
    setJoinCodeInput(cleaned);
    setPvpStatus('connecting');
    setPvpStatusNote('');
    setPvpError('');
    setPhase('lobby');

    sessionRef.current = createGuestSession({
      code: cleaned,
      onStatus: (note) => {
        setPvpStatusNote(note || '');
      },
      onConnected: () => {
        playSfx('rare', latestRef.current.muted);
        setOppConnected(true);
        setPvpStatus('connected');
        setPvpStatusNote('');
        setPvpError('');
        const guestLabel = (latestRef.current.playerName.trim() || 'GUEST').toUpperCase();
        sessionRef.current?.send({ type: 'HELLO', name: guestLabel });
        // Send a second HELLO 1s later in case Host finished opening slightly after Guest
        setTimeout(() => {
          sessionRef.current?.send({ type: 'HELLO', name: guestLabel });
        }, 1000);
      },
      onMessage: handlePvpMessage,
      onDisconnect: () => {
        setOppConnected(false);
        setPvpStatus('error');
        setPvpError('Host closed the room or disconnected.');
      },
      onError: (errMsg) => {
        setOppConnected(false);
        setPvpStatus('error');
        setPvpError(errMsg);
      },
    });
  };

  const handleJoinRoom = (e) => {
    if (e) e.preventDefault();
    joinRoomWithCode(joinCodeInput);
  };

  // Host updates lobby settings live for Guest
  const syncLobbySettings = (nextPack, nextRounds) => {
    setPromptPack(nextPack);
    setRoundsCount(nextRounds);
    if (pvpRole === 'host' && oppConnected && sessionRef.current) {
      sessionRef.current.send({
        type: 'LOBBY_STATE',
        hostName: myDisplayName,
        pack: nextPack,
        roundsCount: nextRounds,
      });
    }
  };

  // Host starts or rematches the 1v1 duel
  const handleHostStartDuel = async () => {
    if (pvpRole !== 'host' || !oppConnected || !sessionRef.current || loadingDeck) return;
    playSfx('click', muted);
    setLoadingDeck(true);
    try {
      const { prompts } = await loadPromptBank();
      const selected = pickPrompts(prompts, roundsCount, promptPack);
      const promptIds = selected.map((p) => p.id);
      sessionRef.current?.send({
        type: 'START_MATCH',
        promptIds,
        pack: promptPack,
        roundsCount,
        hostName: myDisplayName,
      });
      await beginVersusMatchFromDeck(promptIds, promptPack, roundsCount);
    } finally {
      setLoadingDeck(false);
    }
  };

  const handleRequestRematch = () => {
    if (!oppConnected || !sessionRef.current) return;
    playSfx('click', muted);
    setRematchRequested(true);
    sessionRef.current.send({ type: 'REMATCH_REQUEST' });
  };

  const copyInvite = async (kind) => {
    const val = kind === 'link' ? getInviteUrl(roomCode) : roomCode;
    try {
      await navigator.clipboard.writeText(val);
      playSfx('click', muted);
      setInviteCopied(kind);
      setTimeout(() => setInviteCopied(''), 2000);
    } catch {
      // ignore
    }
  };

  // When BOTH players lock in during Versus mode, update opponent kite & reset 5s rest timer!
  const revealedRoundRef = useRef(-1);
  useEffect(() => {
    if (phase !== 'playing' || !isVersus) {
      revealedRoundRef.current = -1;
      return;
    }
    if (currentFeedback && oppCurrentLock && revealedRoundRef.current !== roundIndex) {
      revealedRoundRef.current = roundIndex;
      setOppAltitude((prev) => prev + (oppCurrentLock.altitude || 0));
      setOppActiveRarity(oppCurrentLock.rarity || 'miss');
      if (oppCurrentLock.matched && oppCurrentLock.altitude > 0) {
        setOppBoostEvent({
          key: Date.now() + Math.random(),
          rarity: oppCurrentLock.rarity || 'common',
          gain: oppCurrentLock.altitude,
        });
      }
      setOppResults((prev) => {
        const next = [...prev];
        next[roundIndex] = oppCurrentLock;
        return next;
      });
      setRestLeft(REST_TIME_SEC);
    }
  }, [phase, isVersus, currentFeedback, oppCurrentLock, roundIndex]);

  const advanceRound = useCallback(() => {
    if (roundIndex + 1 >= deck.length) {
      playSfx('finish', muted);
      setStats((prev) => {
        const updated = {
          matchesPlayed: prev.matchesPlayed + 1,
          bestAltitude: Math.max(prev.bestAltitude, altitude),
          totalAltitude: prev.totalAltitude + altitude,
        };
        saveStats(updated);
        return updated;
      });
      setPhase('summary');
    } else {
      setRoundIndex((i) => i + 1);
      setInputValue('');
      setCurrentFeedback(null);
      setTryAgainMsg('');
      setTimeLeft(ROUND_TIME_SEC);
      setRestLeft(REST_TIME_SEC);
      setLastGain(0);
    }
  }, [roundIndex, deck.length, muted, altitude]);

  useEffect(() => {
    if (phase === 'playing' && !currentFeedback && inputRef.current) {
      inputRef.current.focus();
    }
  }, [phase, roundIndex, currentFeedback]);

  // 25-second question countdown (keeps ticking until YOU lock in, OR in Versus until both lock in)
  useEffect(() => {
    if (phase !== 'playing' || roundResolved || !currentPrompt) return;

    if (timeLeft <= 0) {
      // If player hasn't locked in yet, force timeout miss
      if (!currentFeedback) {
        playSfx('miss', muted);
        const timeoutResult = {
          matched: false,
          timedOut: true,
          rarity: 'miss',
          altitude: 0,
          percent: null,
          matchedLabel: null,
          rawInput: 'TIME UP',
        };
        setLastGain(0);
        setTryAgainMsg('');
        setRestLeft(REST_TIME_SEC);
        setCurrentFeedback(timeoutResult);
        setResults((prev) => [
          ...prev,
          {
            prompt: currentPrompt.prompt,
            category: currentPrompt.category,
            ...timeoutResult,
          },
        ]);
        if (isVersus && sessionRef.current) {
          sessionRef.current.send({
            type: 'ROUND_LOCK',
            roundIndex,
            result: timeoutResult,
          });
        }
      }

      // Safety fallback in Versus: if opponent packet was delayed at 0s, fill timeout after 1.5s
      if (isVersus && !oppCurrentLock) {
        const fallbackId = setTimeout(() => {
          setOppRoundLocks((prev) => {
            if (prev[roundIndex]) return prev;
            return {
              ...prev,
              [roundIndex]: {
                matched: false,
                timedOut: true,
                rarity: 'miss',
                altitude: 0,
                percent: null,
                matchedLabel: null,
              },
            };
          });
        }, 1500);
        return () => clearTimeout(fallbackId);
      }
      return;
    }

    const id = setTimeout(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [
    phase,
    roundResolved,
    currentPrompt,
    timeLeft,
    currentFeedback,
    oppCurrentLock,
    isVersus,
    roundIndex,
    muted,
  ]);

  // 5-second automatic rest countdown once the round is resolved
  useEffect(() => {
    if (phase !== 'playing' || !roundResolved) return;

    if (restLeft <= 0) {
      advanceRound();
      return;
    }

    const id = setTimeout(() => {
      setRestLeft((r) => r - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [phase, roundResolved, restLeft, advanceRound]);

  const startSoloMatch = async (count = roundsCount, pack = promptPack) => {
    if (loadingDeck) return;
    playSfx('click', muted);
    destroyPvpSession();
    setGameMode('solo');
    setLoadingDeck(true);
    try {
      const { prompts } = await loadPromptBank();
      const selected = pickPrompts(prompts, count, pack);
      setRoundsCount(count);
      setPromptPack(pack);
      setDeck(selected);
      setRoundIndex(0);
      setInputValue('');
      setAltitude(0);
      setLastGain(0);
      setMyBoostEvent(null);
      setCurrentFeedback(null);
      setTryAgainMsg('');
      setTimeLeft(ROUND_TIME_SEC);
      setRestLeft(REST_TIME_SEC);
      setResults([]);
      setCopied(false);
      setShowHelp(false);
      setPhase('playing');
    } finally {
      setLoadingDeck(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentPrompt || currentFeedback) return;

    const evalResult = evaluateAnswer(inputValue, currentPrompt);

    if (!evalResult.matched) {
      playSfx('miss', muted);
      setTryAgainMsg(`"${inputValue.trim()}" not in bank — keep trying!`);
      setInputValue('');
      if (inputRef.current) inputRef.current.focus();
      return;
    }

    const nextAltitude = altitude + evalResult.altitude;
    playSfx(evalResult.rarity, muted);
    setAltitude(nextAltitude);
    setLastGain(evalResult.altitude);
    setMyBoostEvent({
      key: Date.now() + Math.random(),
      rarity: evalResult.rarity,
      gain: evalResult.altitude,
    });
    setTryAgainMsg('');
    setRestLeft(REST_TIME_SEC);
    setCurrentFeedback(evalResult);
    setResults((prev) => [
      ...prev,
      {
        prompt: currentPrompt.prompt,
        category: currentPrompt.category,
        ...evalResult,
      },
    ]);

    if (isVersus && sessionRef.current) {
      sessionRef.current.send({
        type: 'ROUND_LOCK',
        roundIndex,
        result: evalResult,
      });
    }
  };

  const handleCopyShare = async () => {
    const text = isVersus
      ? buildDuelShareText({
          myName: myDisplayName,
          oppName,
          myAltitude: altitude,
          oppAltitude,
          myResults: results,
          oppResults,
          roundsCount: deck.length,
          pack: promptPack,
        })
      : buildShareText({
          roundsCount: deck.length,
          totalAltitude: altitude,
          results,
          pack: promptPack,
        });

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      playSfx('rare', muted);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const returnToMenu = () => {
    playSfx('click', muted);
    destroyPvpSession();
    setPhase('start');
    setAltitude(0);
    setCurrentFeedback(null);
    setTryAgainMsg('');
  };

  const matchNumber =
    phase === 'summary' ? stats.matchesPlayed : stats.matchesPlayed + 1;
  const apexScore = computeApexScore(altitude, deck.length || roundsCount);
  const activePackMeta =
    PROMPT_PACKS.find((p) => p.id === promptPack) || PROMPT_PACKS[0];

  const opponentSceneProp =
    isVersus && (phase === 'playing' || phase === 'summary')
      ? {
          name: oppName,
          altitude: oppAltitude,
          activeRarity: oppActiveRarity,
          boostEvent: oppBoostEvent,
        }
      : null;

  return (
    <div className="viewport-root" data-theme={theme}>
      {/* Full-bleed atmospheric pixel sky & horizon (1 kite in Solo, 2 kites in Versus!) */}
      <AscentScene
        altitude={altitude}
        activeRarity={activeRarity}
        boostEvent={myBoostEvent}
        theme={theme}
        opponent={opponentSceneProp}
      />

      {/* Floating Top-Left Menu Icon */}
      <button
        type="button"
        className="corner-icon corner-icon--left"
        title="Return to Menu"
        aria-label="Return to Menu"
        onClick={returnToMenu}
      >
        ≡
      </button>

      {/* Floating Left-Side Rarity Legend */}
      <aside className="rarity-legend" aria-label="Rarity color legend">
        <div className="rarity-legend-title">RARITY</div>
        <ul className="rarity-legend-list">
          {LEGEND_RARITIES.map(({ key, label }) => {
            const cfg = RARITY_CONFIG[key];
            const isCurrent = activeRarity === key;
            return (
              <li
                key={key}
                className={`rarity-legend-item ${isCurrent ? 'is-active' : ''}`}
              >
                <span
                  className="rarity-swatch"
                  style={{
                    background: cfg.color,
                    boxShadow: isCurrent
                      ? `0 0 10px ${cfg.color}`
                      : `0 0 5px ${cfg.color}`,
                  }}
                />
                <span className="rarity-legend-label">{label}</span>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Floating Right-Side Vertical Icon Rail */}
      <div className="corner-rail">
        <button
          type="button"
          className="corner-icon"
          title={theme === 'dark' ? 'Switch to Sunny Day Mode' : 'Switch to Night Mode'}
          aria-label="Toggle Light/Dark Mode"
          onClick={toggleTheme}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>
        <button
          type="button"
          className="corner-icon"
          title={muted ? 'Unmute SFX' : 'Mute SFX'}
          aria-label="Toggle Sound"
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? '✕' : '♪'}
        </button>
        <button
          type="button"
          className="corner-icon"
          title="How to Play"
          aria-label="How to Play"
          onClick={() => {
            playSfx('click', muted);
            setShowHelp((h) => !h);
          }}
        >
          ?
        </button>
        {phase === 'start' && (
          <button
            type="button"
            className="corner-icon"
            title={`Switch rounds (${roundsCount}R)`}
            aria-label="Toggle 5 or 10 rounds"
            onClick={() => {
              playSfx('click', muted);
              setRoundsCount((r) => (r === 5 ? 10 : 5));
            }}
          >
            {roundsCount}
          </button>
        )}
      </div>

      {/* Main Centered Floating Content Column */}
      <main className="stage-column">
        {/* Minimal Chromatic Top Header */}
        <header className="stage-header">
          <span className="chroma-logo">APEX</span>
          <span className="stage-meta">
            {isOffline && <span className="offline-pill">OFFLINE · </span>}
            {phase === 'start' &&
              `${isVersus ? 'CUSTOM 1v1' : 'THE UNLI ASCENT'} · ${activePackMeta.label}`}
            {phase === 'lobby' && `CUSTOM ROOM · ${roomCode}`}
            {phase === 'playing' &&
              `${isVersus ? '1v1 DUEL' : activePackMeta.label} · ${roundIndex + 1}/${deck.length}`}
            {phase === 'summary' &&
              (isVersus
                ? `1v1 DUEL COMPLETE · ${roomCode}`
                : `${activePackMeta.label} · ASCENT #${matchNumber} COMPLETE`)}
          </span>
        </header>

        {/* Optional How-to-Play Overlay Strip */}
        {showHelp && (
          <div className="help-strip">
            <div className="help-title">HOW TO CLIMB</div>
            <p>
              Answer each prompt within <strong>25 seconds</strong>. Wrong guesses let you
              keep trying until time runs out. Rarer answers fly higher — and watch out for
              secret <strong>Easter Egg</strong> answers! In <strong>Versus 1v1</strong>,
              invite a friend with your room link and race two kites live — highest total
              altitude wins!
            </p>
            <p className="help-pwa-tip">
              <strong>Install App (Offline Solo):</strong> Tap <strong>INSTALL APP</strong>{' '}
              on Android/PC, or tap <strong>Share → Add to Home Screen</strong> on iPhone/iPad.
            </p>
            <div className="help-legend">
              {LEGEND_RARITIES.map(({ key, label }) => {
                const cfg = RARITY_CONFIG[key];
                return (
                  <span key={key} className="help-legend-chip">
                    <span
                      className="rarity-swatch"
                      style={{ background: cfg.color }}
                    />
                    <span>{label}</span>
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setShowHelp(false)}
            >
              CLOSE
            </button>
          </div>
        )}

        {/* PHASE 1: START SCREEN (SOLO OR CUSTOM 1v1 VERSUS) */}
        {phase === 'start' && (
          <section className="start-stage">
            <div className="hero-watermark">APEX</div>
            <p className="hero-tagline">
              {isVersus
                ? 'INVITE A FRIEND · RACE 2 KITES LIVE · HIGHEST ALTITUDE WINS'
                : `${roundsCount} PROMPTS · 25s EACH · RARER ANSWERS FLY HIGHER`}
            </p>

            {/* Mode Switcher: SOLO vs VERSUS 1v1 */}
            <div className="round-toggle" role="group" aria-label="Select game mode">
              <button
                type="button"
                className={`seg-btn ${gameMode === 'solo' ? 'is-active' : ''}`}
                onClick={() => {
                  playSfx('click', muted);
                  setGameMode('solo');
                  setPvpError('');
                }}
              >
                SOLO
              </button>
              <button
                type="button"
                className={`seg-btn ${gameMode === 'versus' ? 'is-active' : ''}`}
                onClick={() => {
                  playSfx('click', muted);
                  setGameMode('versus');
                  setPvpError('');
                }}
              >
                ⚔ VERSUS 1v1
              </button>
            </div>

            {gameMode === 'solo' ? (
              <>
                <div className="start-selectors">
                  <div className="selector-col">
                    <span className="selector-kicker">CATEGORY</span>
                    <div className="round-toggle" role="group" aria-label="Select prompt category">
                      {PROMPT_PACKS.map((pack) => (
                        <button
                          key={pack.id}
                          type="button"
                          className={`seg-btn ${promptPack === pack.id ? 'is-active' : ''}`}
                          onClick={() => {
                            playSfx('click', muted);
                            setPromptPack(pack.id);
                          }}
                        >
                          {pack.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="selector-col">
                    <span className="selector-kicker">ROUNDS</span>
                    <div className="round-toggle" role="group" aria-label="Select round count">
                      {[5, 10].map((num) => (
                        <button
                          key={num}
                          type="button"
                          className={`seg-btn ${roundsCount === num ? 'is-active' : ''}`}
                          onClick={() => {
                            playSfx('click', muted);
                            setRoundsCount(num);
                          }}
                        >
                          {num} ROUNDS
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="launch-cta"
                  disabled={loadingDeck}
                  onClick={() => startSoloMatch(roundsCount, promptPack)}
                >
                  {loadingDeck ? 'LOADING DECK...' : 'BEGIN ASCENT ▲'}
                </button>

                {installPrompt && (
                  <button
                    type="button"
                    className="ghost-btn install-pwa-btn"
                    onClick={handleInstallPwa}
                  >
                    ⬇ INSTALL APEX APP
                  </button>
                )}

                <div className="micro-stats">
                  <div>
                    <span className="micro-val">{stats.matchesPlayed}</span>
                    <span className="micro-lbl">ASCENTS</span>
                  </div>
                  <div>
                    <span className="micro-val">{formatAltitude(stats.bestAltitude)}</span>
                    <span className="micro-lbl">BEST PEAK</span>
                  </div>
                  <div>
                    <span className="micro-val">{formatAltitude(stats.totalAltitude)}</span>
                    <span className="micro-lbl">TOTAL CLIMB</span>
                  </div>
                </div>
              </>
            ) : (
              /* VERSUS 1v1 CUSTOM ROOM ENTRY */
              <div className="versus-setup">
                <div className="selector-col">
                  <span className="selector-kicker">YOUR NICKNAME</span>
                  <input
                    type="text"
                    className="terminal-input versus-name-input"
                    placeholder="Enter nickname..."
                    value={playerName}
                    onChange={(e) => persistName(e.target.value)}
                    maxLength={14}
                  />
                </div>

                {/* 1-Tap Invite Banner when arriving via ?room=XXXXXX link */}
                {initialInviteCode && joinCodeInput === initialInviteCode && (
                  <div className="invite-banner">
                    <span className="selector-kicker">INVITE LINK DETECTED</span>
                    <button
                      type="button"
                      className="launch-cta"
                      onClick={() => joinRoomWithCode(joinCodeInput)}
                    >
                      JOIN ROOM {joinCodeInput} ▲
                    </button>
                  </div>
                )}

                <div className="versus-split">
                  {/* Host Side */}
                  <div className="versus-box">
                    <span className="selector-kicker">HOST A CUSTOM MATCH</span>
                    <div className="round-toggle round-toggle--compact">
                      {PROMPT_PACKS.map((pack) => (
                        <button
                          key={pack.id}
                          type="button"
                          className={`seg-btn seg-btn--sm ${promptPack === pack.id ? 'is-active' : ''}`}
                          onClick={() => {
                            playSfx('click', muted);
                            setPromptPack(pack.id);
                          }}
                        >
                          {pack.label}
                        </button>
                      ))}
                    </div>
                    <div className="round-toggle round-toggle--compact">
                      {[5, 10].map((num) => (
                        <button
                          key={num}
                          type="button"
                          className={`seg-btn seg-btn--sm ${roundsCount === num ? 'is-active' : ''}`}
                          onClick={() => {
                            playSfx('click', muted);
                            setRoundsCount(num);
                          }}
                        >
                          {num}R
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="launch-cta launch-cta--sm"
                      onClick={handleCreateRoom}
                    >
                      CREATE ROOM ⚔
                    </button>
                  </div>

                  {/* Join Side */}
                  <form className="versus-box" onSubmit={handleJoinRoom}>
                    <span className="selector-kicker">JOIN FRIEND’S ROOM</span>
                    <input
                      type="text"
                      className="terminal-input room-code-input"
                      placeholder="CODE OR LINK"
                      value={joinCodeInput}
                      onChange={(e) => {
                        setJoinCodeInput(sanitizeRoomCode(e.target.value));
                        setPvpError('');
                      }}
                    />
                    <button
                      type="submit"
                      className="launch-cta launch-cta--sm"
                      disabled={joinCodeInput.length < 4}
                    >
                      JOIN DUEL ▲
                    </button>
                  </form>
                </div>

                {pvpError && <div className="retry-line">✕ {pvpError}</div>}
              </div>
            )}
          </section>
        )}

        {/* PHASE 1.5: CUSTOM 1v1 LOBBY */}
        {phase === 'lobby' && (
          <section className="lobby-stage">
            <div className="lobby-code-block">
              <span className="selector-kicker">CUSTOM ROOM CODE</span>
              <div className="lobby-code">{roomCode}</div>
              {pvpRole === 'host' && (
                <div className="lobby-copy-row">
                  <button
                    type="button"
                    className="launch-cta launch-cta--sm"
                    onClick={() => copyInvite('link')}
                  >
                    {inviteCopied === 'link' ? '✓ INVITE LINK COPIED!' : 'COPY INVITE LINK'}
                  </button>
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => copyInvite('code')}
                  >
                    {inviteCopied === 'code' ? '✓ CODE COPIED' : 'COPY CODE'}
                  </button>
                </div>
              )}
            </div>

            {/* Players Roster */}
            <div className="lobby-roster">
              <div className="roster-slot is-ready">
                <span className="roster-role">{pvpRole === 'host' ? 'HOST (YOU)' : 'GUEST (YOU)'}</span>
                <span className="roster-name">{myDisplayName}</span>
                <span className="roster-badge">● READY</span>
              </div>
              <div className={`roster-slot ${oppConnected ? 'is-ready' : ''}`}>
                <span className="roster-role">{pvpRole === 'host' ? 'CHALLENGER' : 'HOST'}</span>
                <span className="roster-name">{oppConnected ? oppName : 'WAITING...'}</span>
                <span className="roster-badge">
                  {oppConnected ? '● CONNECTED' : '○ OPEN'}
                </span>
              </div>
            </div>

            {/* Match Settings (Host can edit live, Guest views live) */}
            {pvpRole === 'host' ? (
              <div className="lobby-settings">
                <div className="selector-col">
                  <span className="selector-kicker">CATEGORY</span>
                  <div className="round-toggle round-toggle--compact">
                    {PROMPT_PACKS.map((pack) => (
                      <button
                        key={pack.id}
                        type="button"
                        className={`seg-btn seg-btn--sm ${promptPack === pack.id ? 'is-active' : ''}`}
                        onClick={() => {
                          playSfx('click', muted);
                          syncLobbySettings(pack.id, roundsCount);
                        }}
                      >
                        {pack.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="selector-col">
                  <span className="selector-kicker">ROUNDS</span>
                  <div className="round-toggle round-toggle--compact">
                    {[5, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`seg-btn seg-btn--sm ${roundsCount === num ? 'is-active' : ''}`}
                        onClick={() => {
                          playSfx('click', muted);
                          syncLobbySettings(promptPack, num);
                        }}
                      >
                        {num} ROUNDS
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="lobby-guest-info">
                MATCH SETTINGS: <strong>{activePackMeta.label}</strong> ·{' '}
                <strong>{roundsCount} ROUNDS</strong> · 25s EACH
              </div>
            )}

            {/* Status / Error */}
            {pvpStatus === 'creating' && (
              <div className="lobby-status">⏳ OPENING CUSTOM ROOM...</div>
            )}
            {pvpStatus === 'waiting' && (
              <div className="lobby-status">
                {pvpStatusNote
                  ? `⏳ ${pvpStatusNote}`
                  : '⏳ SHARE THE INVITE LINK OR CODE — KEEP THIS SCREEN OPEN WHILE WAITING!'}
              </div>
            )}
            {pvpStatus === 'connecting' && (
              <div className="lobby-status">
                ⏳ {pvpStatusNote || `CONNECTING TO ROOM ${roomCode}...`}
              </div>
            )}
            {pvpStatus === 'connected' && pvpRole === 'guest' && (
              <div className="lobby-status is-ok">
                ✓ CONNECTED! WAITING FOR {oppName} TO START THE DUEL...
              </div>
            )}
            {pvpError && <div className="retry-line">✕ {pvpError}</div>}

            <div className="summary-actions">
              {pvpRole === 'host' && pvpStatus !== 'error' && (
                <button
                  type="button"
                  className="launch-cta"
                  disabled={!oppConnected || loadingDeck}
                  onClick={handleHostStartDuel}
                >
                  {loadingDeck
                    ? 'LOADING DECK...'
                    : oppConnected
                      ? 'START 1v1 DUEL ⚔'
                      : 'WAITING FOR FRIEND...'}
                </button>
              )}
              {pvpRole === 'host' && pvpStatus === 'error' && (
                <button
                  type="button"
                  className="launch-cta launch-cta--sm"
                  onClick={handleCreateRoom}
                >
                  ↻ NEW ROOM
                </button>
              )}
              {pvpRole === 'guest' && pvpStatus === 'error' && (
                <button
                  type="button"
                  className="launch-cta launch-cta--sm"
                  onClick={() => joinRoomWithCode(roomCode)}
                >
                  ↻ RETRY ROOM {roomCode}
                </button>
              )}
              <button type="button" className="ghost-btn" onClick={returnToMenu}>
                LEAVE ROOM
              </button>
            </div>
          </section>
        )}

        {/* PHASE 2: PLAYING SCREEN (SOLO & VERSUS) */}
        {phase === 'playing' && currentPrompt && (
          <section className="play-stage">
            {/* Versus Live Head-to-Head Scoreboard Strip */}
            {isVersus ? (
              <div className="duel-hud">
                <div className="duel-hud-player">
                  <span className="duel-hud-name">{myDisplayName} (YOU)</span>
                  <span className="duel-hud-alt">{formatAltitude(altitude)}</span>
                  <span className={`duel-hud-state ${currentFeedback ? 'is-locked' : ''}`}>
                    {currentFeedback ? '✓ LOCKED' : 'TYPING...'}
                  </span>
                </div>
                <div className="duel-hud-vs">VS</div>
                <div className="duel-hud-player duel-hud-player--opp">
                  <span className="duel-hud-name">{oppName}</span>
                  <span className="duel-hud-alt">{formatAltitude(oppAltitude)}</span>
                  <span className={`duel-hud-state ${oppCurrentLock ? 'is-locked' : ''}`}>
                    {!oppConnected
                      ? '⚠ LEFT'
                      : oppCurrentLock
                        ? '⚡ LOCKED'
                        : 'TYPING...'}
                  </span>
                </div>
              </div>
            ) : (
              /* Solo Big Numeric Readout */
              <div className="altitude-hero">
                <div className="hero-num-row">
                  <span className="hero-big-num">{formatAltitude(altitude)}</span>
                  {lastGain > 0 && (
                    <span className="hero-delta">+{formatAltitude(lastGain)}</span>
                  )}
                </div>
                <div className="hero-tier-line">
                  <span style={{ color: currentTier.accent }}>{currentTier.name}</span>
                  <span className="dot-sep">·</span>
                  <span>{currentTier.subtitle}</span>
                </div>
              </div>
            )}

            {/* Compact Mobile-Only Altitude Progress Strip (replaces right edge ruler on phones) */}
            <div className="mobile-altitude-bar" aria-hidden="true">
              <div className="mobile-alt-meta">
                <span style={{ color: currentTier.accent }}>{currentTier.name}</span>
                <span>{formatAltitude(altitude)} / 80km+</span>
              </div>
              <div className="mobile-alt-track">
                <div
                  className="mobile-alt-fill"
                  style={{
                    width: `${altitudeToProgress(altitude) * 100}%`,
                    background:
                      activeRarity && RARITY_CONFIG[activeRarity]
                        ? RARITY_CONFIG[activeRarity].color
                        : '#38bdf8',
                  }}
                />
                {isVersus && (
                  <span
                    className="mobile-alt-opp-dot"
                    style={{ left: `${altitudeToProgress(oppAltitude) * 100}%` }}
                  />
                )}
              </div>
            </div>

            {/* Thin 25s Countdown Bar */}
            <div className="timer-block">
              <div className="timer-meta">
                <span className="prompt-category">{currentPrompt.category}</span>
                <span
                  className={`timer-digits ${
                    timeLeft <= 5 ? 'is-danger' : timeLeft <= 10 ? 'is-warn' : ''
                  }`}
                >
                  {timeLeft}s
                </span>
              </div>
              <div className="thin-timer-track">
                <div
                  className={`thin-timer-fill ${
                    timeLeft <= 5 ? 'is-danger' : timeLeft <= 10 ? 'is-warn' : ''
                  }`}
                  style={{ width: `${(timeLeft / ROUND_TIME_SEC) * 100}%` }}
                />
              </div>
            </div>

            {/* Prompt Copy */}
            <div className="prompt-stage">
              <h1 className="prompt-headline">{currentPrompt.prompt}</h1>
              <p className="prompt-sub">{currentPrompt.hint}</p>
            </div>

            {/* Minimal Terminal Input */}
            <form className="terminal-form" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="text"
                className="terminal-input"
                placeholder="Type your answer..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleInputKeyDown}
                disabled={Boolean(currentFeedback)}
                autoComplete="off"
              />
              <button
                type="submit"
                className="terminal-submit"
                disabled={Boolean(currentFeedback) || !inputValue.trim()}
              >
                CLIMB ▲
              </button>
            </form>

            {/* Close-Match Autocomplete Suggestion (Press TAB or Tap) */}
            {suggestion && !currentFeedback && (
              <button
                type="button"
                className="suggestion-bar"
                onClick={acceptSuggestion}
              >
                <span className="suggestion-text">
                  ↳ CLOSE MATCH: <strong>{suggestion}</strong>
                </span>
                <kbd className="tab-kbd">
                  <span className="kbd-desktop">TAB</span>
                  <span className="kbd-mobile">TAP</span>
                </kbd>
              </button>
            )}

            {/* Retry Banner while timer is still running */}
            {tryAgainMsg && !currentFeedback && (
              <div className="retry-line">✕ {tryAgainMsg}</div>
            )}

            {/* Feedback Strip (with Versus Opponent Reveal + Automatic 5s Rest Countdown) */}
            {currentFeedback && (
              <div
                className={`result-strip ${
                  currentFeedback.isEasterEgg ? 'result-strip--easter' : ''
                }`}
              >
                <div className="result-top">
                  <span
                    className="rarity-tag"
                    style={{
                      color: RARITY_CONFIG[currentFeedback.rarity].color,
                      borderColor: RARITY_CONFIG[currentFeedback.rarity].color,
                    }}
                  >
                    {currentFeedback.isEasterEgg ? '🥚 SECRET ' : ''}
                    {RARITY_CONFIG[currentFeedback.rarity].label}
                    {currentFeedback.percent !== null
                      ? ` · ${currentFeedback.percent}%`
                      : ''}
                  </span>
                  <span className="result-gain">
                    {currentFeedback.altitude > 0
                      ? `+${formatAltitude(currentFeedback.altitude)}`
                      : '+0 m'}
                  </span>
                </div>

                <p className="result-copy">
                  {currentFeedback.isEasterEgg ? (
                    <>
                      <strong>{currentFeedback.matchedLabel}</strong> — {currentFeedback.quip}
                    </>
                  ) : currentFeedback.matched ? (
                    <>
                      Matched <strong>{currentFeedback.matchedLabel}</strong> — climbing to{' '}
                      <strong>{formatAltitude(altitude)}</strong>.
                    </>
                  ) : (
                    <>
                      Time&apos;s up! Rare picks included:{' '}
                      <strong>
                        {currentPrompt.answers
                          .filter((a) => a.rarity === 'mythic' || a.rarity === 'epic')
                          .slice(0, 3)
                          .map((a) => a.label)
                          .join(', ')}
                      </strong>
                      .
                    </>
                  )}
                </p>

                {/* In Versus: either waiting for opponent OR reveal opponent's round pick! */}
                {isVersus && !oppCurrentLock && (
                  <div className="opp-wait-line">
                    ⏳ WAITING FOR <strong>{oppName}</strong> TO LOCK IN ({timeLeft}s)...
                  </div>
                )}

                {isVersus && oppCurrentLock && (
                  <div className="opp-reveal-row">
                    <span className="opp-reveal-who">{oppName}:</span>
                    <span className="opp-reveal-ans">
                      {oppCurrentLock.matchedLabel || 'TIME UP / MISS'}
                    </span>
                    <span
                      className="opp-reveal-gain"
                      style={{
                        color: (RARITY_CONFIG[oppCurrentLock.rarity] || RARITY_CONFIG.miss).color,
                      }}
                    >
                      {(RARITY_CONFIG[oppCurrentLock.rarity] || RARITY_CONFIG.miss).label} · +
                      {formatAltitude(oppCurrentLock.altitude || 0)}
                    </span>
                  </div>
                )}

                {roundResolved && (
                  <div className="rest-countdown">
                    <div className="rest-label">
                      <span>
                        {roundIndex + 1 >= deck.length
                          ? 'FINISHING ASCENT'
                          : 'NEXT PROMPT AUTO-LOADING'}
                      </span>
                      <span className="rest-sec">{restLeft}s</span>
                    </div>
                    <div className="rest-track">
                      <div
                        className="rest-fill"
                        style={{ width: `${(restLeft / REST_TIME_SEC) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mini Round Dots */}
            <div className="round-dots" aria-label="Round progress">
              {deck.map((_, idx) => {
                const res = results[idx];
                const color = res
                  ? (RARITY_CONFIG[res.rarity] || RARITY_CONFIG.miss).color
                  : undefined;
                return (
                  <span
                    key={idx}
                    className={`r-dot ${idx === roundIndex ? 'is-current' : ''} ${
                      res ? 'is-done' : ''
                    }`}
                    style={
                      color
                        ? {
                            background: res.matched ? color : 'transparent',
                            borderColor: color,
                            boxShadow: res.matched ? `0 0 8px ${color}` : 'none',
                          }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* PHASE 3: SUMMARY SCREEN (SOLO OR VERSUS) */}
        {phase === 'summary' &&
          (isVersus ? (
            <Suspense fallback={<div className="lobby-status">⏳ LOADING DUEL SUMMARY...</div>}>
              <VersusSummary
                myName={myDisplayName}
                oppName={oppName}
                myAltitude={altitude}
                oppAltitude={oppAltitude}
                myResults={results}
                oppResults={oppResults}
                isHost={pvpRole === 'host'}
                oppConnected={oppConnected}
                rematchRequested={rematchRequested}
                copied={copied}
                packLabel={activePackMeta.label}
                roundsCount={deck.length}
                onShare={handleCopyShare}
                onRematch={handleHostStartDuel}
                onRequestRematch={handleRequestRematch}
                onLeave={returnToMenu}
              />
            </Suspense>
          ) : (
            <section className="summary-stage">
              <div className="summary-score-row">
                <span className="hero-big-num">{apexScore}</span>
                <span className="hero-delta">+{formatAltitude(altitude)}</span>
              </div>

              <BellCurveChart totalAltitude={altitude} roundsCount={deck.length} />

              <AscentLogChart results={results} />

              <BearingCard totalAltitude={altitude} />

              <div className="summary-actions">
                <button
                  type="button"
                  className="launch-cta launch-cta--sm"
                  onClick={handleCopyShare}
                >
                  {copied ? '✓ COPIED TO CLIPBOARD' : 'SHARE ASCENT'}
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => startSoloMatch(roundsCount, promptPack)}
                >
                  PLAY AGAIN ({activePackMeta.label} · {roundsCount}R)
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() =>
                    startSoloMatch(roundsCount, promptPack === 'ph' ? 'general' : 'ph')
                  }
                >
                  SWITCH TO {promptPack === 'ph' ? 'GENERAL' : 'PH'}
                </button>
              </div>
            </section>
          ))}
      </main>
    </div>
  );
}
