import React, { useCallback, useEffect, useRef, useState } from 'react';
import AscentScene from './components/AscentScene';
import {
  AscentLogChart,
  BearingCard,
  BellCurveChart,
  computeApexScore,
} from './components/AscentCharts';
import { PROMPTS, PROMPT_PACKS, RARITY_CONFIG } from './data/prompts';
import {
  buildShareText,
  evaluateAnswer,
  findCloseSuggestion,
  formatAltitude,
  getTierForAltitude,
  pickPrompts,
} from './utils/scoring';
import { playSfx } from './utils/sound';

const STATS_KEY = 'apex_pixel_stats_v1';
const THEME_KEY = 'apex_pixel_theme_v1';
const ROUND_TIME_SEC = 25;
const REST_TIME_SEC = 5;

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

export default function App() {
  const [phase, setPhase] = useState('start'); // 'start' | 'playing' | 'summary'
  const [roundsCount, setRoundsCount] = useState(5);
  const [promptPack, setPromptPack] = useState('ph'); // 'ph' | 'general' | 'all'
  const [theme, setTheme] = useState(loadTheme); // 'dark' (night) | 'light' (sunny)
  const [deck, setDeck] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [altitude, setAltitude] = useState(0);
  const [lastGain, setLastGain] = useState(0);
  const [currentFeedback, setCurrentFeedback] = useState(null);
  const [tryAgainMsg, setTryAgainMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME_SEC);
  const [restLeft, setRestLeft] = useState(REST_TIME_SEC);
  const [results, setResults] = useState([]);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [stats, setStats] = useState(loadStats);

  const inputRef = useRef(null);
  const currentPrompt = deck[roundIndex];
  const currentTier = getTierForAltitude(altitude);
  const activeRarity = currentFeedback ? currentFeedback.rarity : null;
  const suggestion =
    phase === 'playing' && !currentFeedback && currentPrompt
      ? findCloseSuggestion(inputValue, currentPrompt)
      : null;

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

  // 25-second question countdown
  useEffect(() => {
    if (phase !== 'playing' || currentFeedback || !currentPrompt) return;

    if (timeLeft <= 0) {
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
      return;
    }

    const id = setTimeout(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [phase, currentFeedback, currentPrompt, timeLeft, muted]);

  // 5-second automatic rest countdown after answering or timing out
  useEffect(() => {
    if (phase !== 'playing' || !currentFeedback) return;

    if (restLeft <= 0) {
      advanceRound();
      return;
    }

    const id = setTimeout(() => {
      setRestLeft((r) => r - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [phase, currentFeedback, restLeft, advanceRound]);

  const startMatch = (count = roundsCount, pack = promptPack) => {
    playSfx('click', muted);
    const selected = pickPrompts(PROMPTS, count, pack);
    setRoundsCount(count);
    setPromptPack(pack);
    setDeck(selected);
    setRoundIndex(0);
    setInputValue('');
    setAltitude(0);
    setLastGain(0);
    setCurrentFeedback(null);
    setTryAgainMsg('');
    setTimeLeft(ROUND_TIME_SEC);
    setRestLeft(REST_TIME_SEC);
    setResults([]);
    setCopied(false);
    setShowHelp(false);
    setPhase('playing');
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
  };

  const handleCopyShare = async () => {
    const text = buildShareText({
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

  const matchNumber =
    phase === 'summary' ? stats.matchesPlayed : stats.matchesPlayed + 1;
  const apexScore = computeApexScore(altitude, deck.length || roundsCount);
  const activePackMeta =
    PROMPT_PACKS.find((p) => p.id === promptPack) || PROMPT_PACKS[0];

  return (
    <div className="viewport-root" data-theme={theme}>
      {/* Full-bleed atmospheric pixel sky & horizon */}
      <AscentScene altitude={altitude} activeRarity={activeRarity} theme={theme} />

      {/* Floating Top-Left Menu Icon */}
      <button
        type="button"
        className="corner-icon corner-icon--left"
        title="Return to Menu"
        aria-label="Return to Menu"
        onClick={() => {
          playSfx('click', muted);
          setPhase('start');
          setAltitude(0);
          setCurrentFeedback(null);
          setTryAgainMsg('');
        }}
      >
        ≡
      </button>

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
        <button
          type="button"
          className="corner-icon"
          title={`Switch rounds (${roundsCount}R)`}
          aria-label="Toggle 5 or 10 rounds"
          onClick={() => {
            playSfx('click', muted);
            const nextCount = roundsCount === 5 ? 10 : 5;
            setRoundsCount(nextCount);
          }}
        >
          {roundsCount}
        </button>
      </div>

      {/* Main Centered Floating Content Column */}
      <main className="stage-column">
        {/* Minimal Chromatic Top Header */}
        <header className="stage-header">
          <span className="chroma-logo">APEX</span>
          <span className="stage-meta">
            {phase === 'start' && `THE UNLI ASCENT · ${activePackMeta.label}`}
            {phase === 'playing' &&
              `${activePackMeta.label} · ASCENT #${matchNumber} · ${roundIndex + 1}/${deck.length}`}
            {phase === 'summary' &&
              `${activePackMeta.label} · ASCENT #${matchNumber} COMPLETE`}
          </span>
        </header>

        {/* Optional How-to-Play Overlay Strip */}
        {showHelp && (
          <div className="help-strip">
            <div className="help-title">HOW TO CLIMB</div>
            <p>
              Answer each prompt within <strong>25 seconds</strong>. Wrong guesses let you
              keep trying until time runs out. After each round, take a{' '}
              <strong>5-second breather</strong> while your kite rises automatically!
            </p>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setShowHelp(false)}
            >
              CLOSE
            </button>
          </div>
        )}

        {/* PHASE 1: START SCREEN */}
        {phase === 'start' && (
          <section className="start-stage">
            <div className="hero-watermark">APEX</div>
            <p className="hero-tagline">
              {roundsCount} PROMPTS · 25s EACH · RARER ANSWERS FLY HIGHER
            </p>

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
              onClick={() => startMatch(roundsCount, promptPack)}
            >
              BEGIN ASCENT ▲
            </button>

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
          </section>
        )}

        {/* PHASE 2: PLAYING SCREEN */}
        {phase === 'playing' && currentPrompt && (
          <section className="play-stage">
            {/* Big Numeric Readout */}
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
                <kbd className="tab-kbd">TAB</kbd>
              </button>
            )}

            {/* Retry Banner while timer is still running */}
            {tryAgainMsg && !currentFeedback && (
              <div className="retry-line">✕ {tryAgainMsg}</div>
            )}

            {/* Minimal Rarity + Boost Feedback with Automatic 5s Rest Countdown */}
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

        {/* PHASE 3: SUMMARY SCREEN */}
        {phase === 'summary' && (
          <section className="summary-stage">
            <div className="summary-score-row">
              <span className="hero-big-num">{apexScore}</span>
              <span className="hero-delta">+{formatAltitude(altitude)}</span>
            </div>

            <BellCurveChart totalAltitude={altitude} roundsCount={deck.length} />

            <AscentLogChart results={results} />

            <BearingCard totalAltitude={altitude} />

            <div className="summary-actions">
              <button type="button" className="launch-cta launch-cta--sm" onClick={handleCopyShare}>
                {copied ? '✓ COPIED TO CLIPBOARD' : 'SHARE ASCENT'}
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => startMatch(roundsCount, promptPack)}
              >
                PLAY AGAIN ({activePackMeta.label} · {roundsCount}R)
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() =>
                  startMatch(roundsCount, promptPack === 'ph' ? 'general' : 'ph')
                }
              >
                SWITCH TO {promptPack === 'ph' ? 'GENERAL' : 'PH'}
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
