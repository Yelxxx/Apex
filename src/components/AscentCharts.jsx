import React, { useState } from 'react';
import { RARITY_CONFIG } from '../data/prompts';
import { formatAltitude, getTierForAltitude } from '../utils/scoring';

// Convert altitude to a 0..700 "Apex Score" index for the bell curve visual
export function computeApexScore(totalAltitude, roundsCount) {
  const normalized = totalAltitude / (roundsCount === 10 ? 1.8 : 1);
  if (normalized <= 0) return 0;
  // Smooth log curve mapping 0 -> 0, ~1000m -> 220, ~5000m -> 380, ~25000m -> 540, ~80000m -> 680
  const score = Math.round(Math.log10(1 + normalized / 45) * 205);
  return Math.min(700, Math.max(0, score));
}

// Compute simulated percentile ("BETTER THAN X% OF CLIMBERS") from bell curve (mean=300, std=125)
function normalCdf(x, mean = 300, std = 125) {
  const z = (x - mean) / (std * Math.sqrt(2));
  const t = 1 / (1 + 0.3275911 * Math.abs(z));
  const erf =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-z * z);
  return 0.5 * (1 + (z >= 0 ? erf : -erf));
}

export function BellCurveChart({ totalAltitude, roundsCount }) {
  const score = computeApexScore(totalAltitude, roundsCount);
  const percentile = Math.max(1, Math.min(99, Math.round(normalCdf(score) * 100)));

  const width = 460;
  const height = 120;
  const mean = 300;
  const std = 120;

  const xOf = (val) => (val / 700) * width;
  const yOf = (val) => {
    const z = (val - mean) / std;
    const bell = Math.exp(-0.5 * z * z);
    return height - 18 - bell * 86;
  };

  const points = [];
  for (let v = 0; v <= 700; v += 10) {
    points.push(`${xOf(v).toFixed(1)},${yOf(v).toFixed(1)}`);
  }

  const playerX = xOf(score);
  const playerY = yOf(score);
  const ticks = [0, 100, 200, 300, 400, 500, 600, 700];

  return (
    <div className="bell-section">
      {/* Watermarked giant pixel APEX behind the curve (Krillion style) */}
      <div className="watermark-apex" aria-hidden="true">
        APEX
      </div>

      <svg
        className="bell-svg"
        viewBox={`0 0 ${width} ${height + 24}`}
        role="img"
        aria-label={`Score distribution curve: better than ${percentile}% of climbers`}
      >
        <defs>
          <filter id="cyanGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="pinkGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Baseline */}
        <line
          x1="0"
          y1={height - 16}
          x2={width}
          y2={height - 16}
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="1"
        />

        {/* Bell curve */}
        <polyline
          fill="none"
          stroke="#7dd3fc"
          strokeWidth="2"
          filter="url(#cyanGlow)"
          points={points.join(' ')}
        />

        {/* Player marker vertical drop + glowing dot */}
        <line
          x1={playerX}
          y1={playerY}
          x2={playerX}
          y2={height - 16}
          stroke="#ff3b5c"
          strokeWidth="1.5"
        />
        <circle
          cx={playerX}
          cy={playerY}
          r="4.5"
          fill="#ff3b5c"
          filter="url(#pinkGlow)"
        />

        {/* X-axis ticks */}
        {ticks.map((t) => {
          const nearPlayer = Math.abs(t - score) < 38;
          return (
            <text
              key={t}
              x={xOf(t)}
              y={height + 4}
              textAnchor="middle"
              className="bell-tick"
              opacity={nearPlayer ? 0 : 0.45}
            >
              {t}
            </text>
          );
        })}

        {/* YOU label */}
        <text
          x={Math.max(18, Math.min(width - 18, playerX))}
          y={height + 5}
          textAnchor="middle"
          className="bell-you-label"
        >
          YOU
        </text>
      </svg>

      <div className="bell-caption">
        BETTER THAN <strong>{percentile}%</strong> OF CLIMBERS
      </div>
    </div>
  );
}

// Logarithmic height ratio (0..1) for each round's altitude on the Ascent Log
function roundHeightRatio(meters) {
  if (!meters || meters <= 0) return 0;
  // 0m -> 0, 70m -> 0.16, 250m -> 0.34, 900m -> 0.56, 5000m -> 0.78, 25000m -> 0.96
  const ratio = Math.log10(1 + meters / 40) / Math.log10(1 + 26000 / 40);
  return Math.max(0.08, Math.min(0.96, ratio));
}

export function AscentLogChart({ results }) {
  const [selectedIdx, setSelectedIdx] = useState(null);
  const gridLevels = [
    { label: '25km', ratio: 0.96 },
    { label: '5km', ratio: 0.75 },
    { label: '1km', ratio: 0.54 },
    { label: '200m', ratio: 0.32 },
    { label: '0m', ratio: 0 },
  ];

  const activeItem = selectedIdx !== null ? results[selectedIdx] : null;

  return (
    <div className="log-section">
      <div className="section-kicker">
        <span>ASCENT LOG</span>
        <span className="kicker-dim">HIGHER = RARER</span>
      </div>

      <div className="ascent-log-chart">
        {/* Horizontal dashed altitude lines */}
        {gridLevels.map((lvl) => (
          <div
            key={lvl.label}
            className="log-gridline"
            style={{ bottom: `${lvl.ratio * 100}%` }}
          >
            <span className="log-y-label">{lvl.label}</span>
          </div>
        ))}

        {/* Columns per round */}
        <div className="log-columns">
          {results.map((r, idx) => {
            const ratio = roundHeightRatio(r.altitude);
            const cfg = RARITY_CONFIG[r.rarity] || RARITY_CONFIG.miss;
            const isMiss = !r.matched || r.altitude <= 0;
            const isSelected = selectedIdx === idx;

            return (
              <button
                key={idx}
                type="button"
                className={`log-col ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setSelectedIdx(isSelected ? null : idx)}
                onMouseEnter={() => setSelectedIdx(idx)}
                title={`R${idx + 1}: ${r.matchedLabel || 'MISS'} (+${formatAltitude(r.altitude)})`}
              >
                <div className="log-beam-area">
                  {!isMiss ? (
                    <>
                      <div
                        className="log-beam"
                        style={{
                          height: `${ratio * 100}%`,
                          background: `linear-gradient(to top, transparent, ${cfg.color})`,
                        }}
                      />
                      <div
                        className="log-node"
                        style={{
                          bottom: `${ratio * 100}%`,
                          background: cfg.color,
                          boxShadow: `0 0 10px ${cfg.color}, 0 0 18px ${cfg.color}`,
                        }}
                      />
                    </>
                  ) : (
                    <div className="log-node log-node--miss" />
                  )}
                </div>
                <span className="log-x-label">{idx + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected round inspector bar */}
      <div className="log-inspector">
        {activeItem ? (
          <>
            <span className="inspector-round">R{selectedIdx + 1}</span>
            <span className="inspector-ans">
              {activeItem.matchedLabel || 'TIME UP / MISS'}
            </span>
            <span
              className="inspector-rarity"
              style={{ color: (RARITY_CONFIG[activeItem.rarity] || RARITY_CONFIG.miss).color }}
            >
              {(RARITY_CONFIG[activeItem.rarity] || RARITY_CONFIG.miss).label} · +
              {formatAltitude(activeItem.altitude)}
            </span>
          </>
        ) : (
          <span className="inspector-hint">
            TAP OR HOVER ANY ROUND COLUMN TO INSPECT YOUR CLIMB
          </span>
        )}
      </div>
    </div>
  );
}

const BEARING_FLAVOR = {
  ground: 'Bahay Kubo rooftops. Plenty of sky left up there.',
  monuments: 'Clearing Rizal Park and Quezon Memorial. Rising steady.',
  skyline: 'High above the Makati & BGC skyline. Rare air!',
  atmosphere: 'Soaring past Mt. Apo and the Fiesta Balloon. Stratospheric!',
  cosmos: 'You broke orbit past the Moon and ringed planets!',
  deepspace: 'Cruising past comets and glowing nebulae in deep space!',
  galaxy: 'Event Horizon reached! Legendary cosmic trivia brain!',
};

export function BearingCard({ totalAltitude }) {
  const tier = getTierForAltitude(totalAltitude);
  const rangeLabel =
    tier.max === Infinity
      ? `${formatAltitude(tier.min)}+`
      : `${formatAltitude(tier.min)}–${formatAltitude(tier.max)}`;

  return (
    <div className="bearing-section">
      <div className="section-kicker">
        <span>THE BEARING</span>
        <span className="kicker-dim">{tier.name}</span>
      </div>
      <div className="bearing-row">
        <span className="bearing-range" style={{ color: tier.accent }}>
          {tier.emoji} {rangeLabel}
        </span>
        <span className="bearing-copy">{BEARING_FLAVOR[tier.id]}</span>
      </div>
    </div>
  );
}
