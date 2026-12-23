import React from 'react';
import { RARITY_CONFIG } from '../data/prompts.js';
import { formatAltitude, getTierForAltitude } from '../utils/scoring.js';

export default function VersusSummary({
  myName,
  oppName,
  myAltitude,
  oppAltitude,
  myResults,
  oppResults,
  isHost,
  oppConnected,
  rematchRequested,
  copied,
  packLabel,
  roundsCount,
  onShare,
  onRematch,
  onRequestRematch,
  onLeave,
}) {
  const myTier = getTierForAltitude(myAltitude);
  const oppTier = getTierForAltitude(oppAltitude);

  const diff = Math.abs(myAltitude - oppAltitude);
  const status =
    myAltitude > oppAltitude
      ? 'win'
      : myAltitude < oppAltitude
        ? 'loss'
        : 'draw';

  const headline =
    status === 'win'
      ? '👑 VICTORY!'
      : status === 'loss'
        ? 'DEFEAT'
        : '🤝 DRAW!';

  const subline =
    status === 'win'
      ? `YOU OUT-CLIMBED ${oppName} BY +${formatAltitude(diff)}`
      : status === 'loss'
        ? `${oppName} BEAT YOU BY +${formatAltitude(diff)}`
        : 'EXACT TIE IN THE CLOUDS!';

  return (
    <section className="summary-stage versus-summary">
      <div className={`duel-verdict duel-verdict--${status}`}>
        <div className="verdict-title">{headline}</div>
        <div className="verdict-sub">{subline}</div>
      </div>

      {/* Side-by-side Player Podium Cards */}
      <div className="duel-podium">
        <div className={`podium-card ${status === 'win' ? 'is-winner' : ''}`}>
          <div className="podium-name">
            {status === 'win' ? '👑 ' : ''}
            {myName} <span className="you-pill">YOU</span>
          </div>
          <div className="podium-alt">{formatAltitude(myAltitude)}</div>
          <div className="podium-tier" style={{ color: myTier.accent }}>
            {myTier.emoji} {myTier.name}
          </div>
        </div>

        <div className={`podium-card ${status === 'loss' ? 'is-winner' : ''}`}>
          <div className="podium-name">
            {status === 'loss' ? '👑 ' : ''}
            {oppName}
          </div>
          <div className="podium-alt">{formatAltitude(oppAltitude)}</div>
          <div className="podium-tier" style={{ color: oppTier.accent }}>
            {oppTier.emoji} {oppTier.name}
          </div>
        </div>
      </div>

      {/* Round-by-Round Duel Comparison */}
      <div className="duel-log-wrap">
        <div className="section-kicker">
          <span>ROUND-BY-ROUND DUEL LOG</span>
          <span className="kicker-dim">
            {packLabel} · {roundsCount}R
          </span>
        </div>

        <div className="duel-rows">
          {myResults.map((myR, i) => {
            const oppR = oppResults[i] || {
              matched: false,
              rarity: 'miss',
              altitude: 0,
              matchedLabel: null,
            };
            const myCfg = RARITY_CONFIG[myR.rarity] || RARITY_CONFIG.miss;
            const oppCfg = RARITY_CONFIG[oppR.rarity] || RARITY_CONFIG.miss;
            const myWon = (myR.altitude || 0) > (oppR.altitude || 0);
            const oppWon = (oppR.altitude || 0) > (myR.altitude || 0);

            return (
              <div key={i} className="duel-row">
                <div className="duel-row-meta">
                  <span>R{i + 1}</span>
                  <span>{myR.category}</span>
                </div>
                <div className="duel-row-cells">
                  <div className={`duel-cell ${myWon ? 'is-round-win' : ''}`}>
                    <span className="duel-ans">{myR.matchedLabel || 'MISS'}</span>
                    <span className="duel-score" style={{ color: myCfg.color }}>
                      {myCfg.label} · +{formatAltitude(myR.altitude || 0)}
                    </span>
                  </div>
                  <div className="duel-vs-mini">vs</div>
                  <div className={`duel-cell duel-cell--right ${oppWon ? 'is-round-win' : ''}`}>
                    <span className="duel-ans">{oppR.matchedLabel || 'MISS'}</span>
                    <span className="duel-score" style={{ color: oppCfg.color }}>
                      {oppCfg.label} · +{formatAltitude(oppR.altitude || 0)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {rematchRequested && isHost && (
        <div className="rematch-alert">⚡ {oppName} WANTS A REMATCH!</div>
      )}

      {!oppConnected && (
        <div className="retry-line">⚠ {oppName} disconnected from the room.</div>
      )}

      <div className="summary-actions">
        <button type="button" className="launch-cta launch-cta--sm" onClick={onShare}>
          {copied ? '✓ DUEL COPIED!' : 'SHARE DUEL'}
        </button>

        {oppConnected && isHost && (
          <button type="button" className="launch-cta launch-cta--sm" onClick={onRematch}>
            ⚔ REMATCH ({roundsCount}R)
          </button>
        )}

        {oppConnected && !isHost && (
          <button
            type="button"
            className="ghost-btn"
            onClick={onRequestRematch}
            disabled={rematchRequested}
          >
            {rematchRequested ? '⏳ REMATCH REQUESTED' : 'REQUEST REMATCH'}
          </button>
        )}

        <button type="button" className="ghost-btn" onClick={onLeave}>
          LEAVE ROOM
        </button>
      </div>
    </section>
  );
}
