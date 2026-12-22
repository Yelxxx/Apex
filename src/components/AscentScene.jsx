import React from 'react';
import { ALTITUDE_TIERS, RARITY_CONFIG } from '../data/prompts';
import { formatAltitude, getTierForAltitude } from '../utils/scoring';

// Maps altitude (meters) smoothly to 0..1 progress across the 5 tiers
export function altitudeToProgress(altitude) {
  if (altitude <= 0) return 0;
  if (altitude < 100) return (altitude / 100) * 0.18;
  if (altitude < 500) return 0.18 + ((altitude - 100) / 400) * 0.2;
  if (altitude < 2000) return 0.38 + ((altitude - 500) / 1500) * 0.22;
  if (altitude < 50000) return 0.6 + ((altitude - 2000) / 48000) * 0.25;
  return Math.min(1, 0.85 + ((altitude - 50000) / 50000) * 0.15);
}

export default function AscentScene({ altitude, activeRarity }) {
  const tier = getTierForAltitude(altitude);
  const progress = altitudeToProgress(altitude);

  const glowColor =
    activeRarity && RARITY_CONFIG[activeRarity]
      ? RARITY_CONFIG[activeRarity].color
      : '#38bdf8';

  // World total height is 420vh.
  // Floor sits at bottom: 0..22vh.
  // Camera pans smoothly from 0vh (ground visible) up to 320vh (cosmos visible).
  const cameraPanVh = progress * 320;

  // Kite climbs inside the 420vh world from 34vh (hovering over Bahay Kubo) up to 378vh (deep cosmos).
  const kiteBottomVh = 34 + progress * 344;
  // Kite string reaches from the ground anchor (22vh) straight up to the kite!
  const stringHeightVh = Math.max(8, kiteBottomVh - 22);

  return (
    <div className="world-backdrop" data-tier={tier.id} aria-hidden="true">
      {/* ONE continuous, seamless 420vh vertical sky-to-cosmos world */}
      <div
        className="world-canvas"
        style={{ transform: `translateY(${cameraPanVh}vh)` }}
      >
        {/* Continuous starfield that naturally fades in at higher altitudes */}
        <div className="world-stars" />

        {/* === COSMOS OBJECTS (300vh - 410vh) === */}
        <svg className="px-art art-planet" viewBox="0 0 28 18" shapeRendering="crispEdges">
          <rect x="10" y="3" width="8" height="12" fill="#2c2252" />
          <rect x="8" y="5" width="12" height="8" fill="#3a2d6b" />
          <rect x="10" y="5" width="4" height="2" fill="#6b56b0" />
          <rect x="2" y="8" width="24" height="2" fill="#38bdf8" opacity="0.6" />
        </svg>

        <svg className="px-art art-moon" viewBox="0 0 18 18" shapeRendering="crispEdges">
          <rect x="5" y="2" width="8" height="14" fill="#cbd5e1" opacity="0.22" />
          <rect x="3" y="4" width="12" height="10" fill="#cbd5e1" opacity="0.22" />
          <rect x="6" y="6" width="2" height="2" fill="#94a3b8" opacity="0.3" />
          <rect x="10" y="10" width="3" height="2" fill="#94a3b8" opacity="0.3" />
        </svg>

        <svg className="px-art art-rocket" viewBox="0 0 16 22" shapeRendering="crispEdges">
          <rect x="7" y="1" width="2" height="2" fill="#ff3b5c" />
          <rect x="6" y="3" width="4" height="3" fill="#ff3b5c" />
          <rect x="5" y="6" width="6" height="9" fill="#cbd5e1" opacity="0.72" />
          <rect x="7" y="8" width="2" height="2" fill="#38bdf8" />
          <rect x="3" y="11" width="2" height="4" fill="#ff3b5c" />
          <rect x="11" y="11" width="2" height="4" fill="#ff3b5c" />
          <rect x="6" y="15" width="4" height="2" fill="#facc15" opacity="0.85" />
        </svg>

        {/* === ATMOSPHERE OBJECTS (120vh - 285vh) === */}
        <svg className="px-art art-balloon" viewBox="0 0 14 20" shapeRendering="crispEdges">
          <rect x="4" y="1" width="6" height="7" fill="#64748b" opacity="0.55" />
          <rect x="3" y="3" width="8" height="4" fill="#94a3b8" opacity="0.45" />
          <rect x="6" y="8" width="2" height="5" fill="#475569" opacity="0.6" />
          <rect x="5" y="13" width="4" height="3" fill="#38bdf8" opacity="0.6" />
        </svg>

        <svg className="px-art art-eagle" viewBox="0 0 22 10" shapeRendering="crispEdges">
          <rect x="1" y="4" width="6" height="2" fill="#0d1724" />
          <rect x="15" y="4" width="6" height="2" fill="#0d1724" />
          <rect x="7" y="3" width="8" height="3" fill="#172638" />
          <rect x="10" y="1" width="2" height="2" fill="#cbd5e1" opacity="0.65" />
        </svg>

        {/* Drifting Pixel Clouds scattered naturally across lower/mid sky */}
        <svg className="px-art art-cloud art-cloud--1" viewBox="0 0 42 14" shapeRendering="crispEdges">
          <rect x="10" y="2" width="20" height="4" fill="#4b5e70" opacity="0.32" />
          <rect x="3" y="5" width="34" height="5" fill="#3a4b5c" opacity="0.38" />
          <rect x="0" y="9" width="42" height="3" fill="#2d3b4a" opacity="0.32" />
        </svg>
        <svg className="px-art art-cloud art-cloud--2" viewBox="0 0 34 12" shapeRendering="crispEdges">
          <rect x="8" y="2" width="16" height="4" fill="#4b5e70" opacity="0.28" />
          <rect x="2" y="5" width="30" height="5" fill="#3a4b5c" opacity="0.34" />
        </svg>
        <svg className="px-art art-cloud art-cloud--3" viewBox="0 0 46 14" shapeRendering="crispEdges">
          <rect x="12" y="2" width="22" height="4" fill="#3e5166" opacity="0.34" />
          <rect x="4" y="5" width="38" height="5" fill="#2e3f52" opacity="0.38" />
          <rect x="0" y="9" width="46" height="3" fill="#243344" opacity="0.32" />
        </svg>
        <svg className="px-art art-cloud art-cloud--4" viewBox="0 0 36 12" shapeRendering="crispEdges">
          <rect x="8" y="2" width="18" height="4" fill="#364a60" opacity="0.32" />
          <rect x="2" y="5" width="32" height="5" fill="#26374a" opacity="0.36" />
        </svg>
        <svg className="px-art art-cloud art-cloud--5" viewBox="0 0 40 12" shapeRendering="crispEdges">
          <rect x="9" y="2" width="20" height="4" fill="#2b3f57" opacity="0.3" />
          <rect x="2" y="6" width="36" height="4" fill="#1e2f44" opacity="0.34" />
        </svg>

        {/* === SINGLE GROUNDED HORIZON (ALL land structures anchored to bottom: 22vh!) === */}
        <div className="ground-horizon">
          {/* Layer 1 (Farthest): Distant Mt. Apo Silhouette rising high from the ground */}
          <svg className="land-art land-mt-apo" viewBox="0 0 260 110" preserveAspectRatio="none" shapeRendering="crispEdges">
            <polygon points="62,8 140,110 0,110" fill="#192534" opacity="0.72" />
            <polygon points="195,22 260,110 115,110" fill="#15202d" opacity="0.78" />
            <polygon points="130,38 200,110 60,110" fill="#121c28" opacity="0.82" />
          </svg>

          {/* Layer 2 (Mid-Far): Tall Makati / BGC Skyline Towers rooted firmly on the ground */}
          <svg className="land-art land-skyline-left" viewBox="0 0 90 120" shapeRendering="crispEdges">
            {/* Tall spire tower */}
            <rect x="18" y="6" width="2" height="14" fill="#ff3b5c" opacity="0.65" />
            <rect x="10" y="20" width="18" height="100" fill="#0f1926" />
            <rect x="14" y="28" width="3" height="2" fill="#38bdf8" opacity="0.45" />
            <rect x="21" y="38" width="3" height="2" fill="#38bdf8" opacity="0.45" />
            <rect x="14" y="54" width="3" height="2" fill="#facc15" opacity="0.35" />
            <rect x="21" y="72" width="3" height="2" fill="#38bdf8" opacity="0.35" />

            {/* Secondary mid-rise */}
            <rect x="32" y="42" width="20" height="78" fill="#111d2c" />
            <rect x="36" y="48" width="12" height="2" fill="#38bdf8" opacity="0.3" />
            <rect x="36" y="56" width="12" height="2" fill="#38bdf8" opacity="0.3" />
            <rect x="36" y="64" width="12" height="2" fill="#facc15" opacity="0.25" />

            {/* Lower office block */}
            <rect x="56" y="68" width="18" height="52" fill="#0d1622" />
            <rect x="60" y="76" width="4" height="2" fill="#38bdf8" opacity="0.3" />
          </svg>

          <svg className="land-art land-skyline-right" viewBox="0 0 90 130" shapeRendering="crispEdges">
            {/* Tall BGC tower */}
            <rect x="44" y="2" width="2" height="12" fill="#38bdf8" opacity="0.7" />
            <rect x="34" y="14" width="22" height="116" fill="#0e1825" />
            <rect x="38" y="22" width="14" height="2" fill="#38bdf8" opacity="0.4" />
            <rect x="38" y="34" width="14" height="2" fill="#38bdf8" opacity="0.35" />
            <rect x="38" y="48" width="4" height="2" fill="#facc15" opacity="0.4" />
            <rect x="48" y="66" width="4" height="2" fill="#38bdf8" opacity="0.35" />

            {/* Twin high-rise */}
            <rect x="12" y="46" width="18" height="84" fill="#101b29" />
            <rect x="16" y="54" width="3" height="2" fill="#facc15" opacity="0.35" />
            <rect x="23" y="68" width="3" height="2" fill="#38bdf8" opacity="0.35" />

            <rect x="60" y="56" width="20" height="74" fill="#0c1521" />
            <rect x="65" y="64" width="4" height="2" fill="#ff3b5c" opacity="0.35" />
          </svg>

          {/* Layer 3 (Midground Monuments): Rizal Monument & Quezon Memorial Shrine planted on the EXACT same floor */}
          <svg className="land-art land-rizal" viewBox="0 0 32 68" shapeRendering="crispEdges">
            {/* Obelisk */}
            <rect x="15" y="2" width="2" height="28" fill="#0a131f" />
            <rect x="14" y="8" width="4" height="24" fill="#0c1624" />
            {/* Pedestal & Statue silhouette */}
            <rect x="11" y="32" width="10" height="10" fill="#09121d" />
            <rect x="8" y="42" width="16" height="10" fill="#08101a" />
            <rect x="4" y="52" width="24" height="8" fill="#070e17" />
            <rect x="1" y="60" width="30" height="8" fill="#060c14" />
          </svg>

          <svg className="land-art land-qmc" viewBox="0 0 40 72" shapeRendering="crispEdges">
            {/* Three iconic pylons */}
            <rect x="19" y="2" width="2" height="44" fill="#0c1624" />
            <rect x="13" y="8" width="3" height="38" fill="#0a131f" />
            <rect x="24" y="8" width="3" height="38" fill="#0a131f" />
            {/* Base */}
            <rect x="8" y="46" width="24" height="12" fill="#08101a" />
            <rect x="4" y="58" width="32" height="14" fill="#060c14" />
          </svg>

          {/* Layer 4 (Foreground Neighborhood): Mango Tree, Bahay Kubo + Grounded Flag, Rooftops */}
          <svg className="land-art land-mango" viewBox="0 0 32 42" shapeRendering="crispEdges">
            {/* Grounded trunk */}
            <rect x="14" y="22" width="4" height="20" fill="#060d15" />
            <rect x="12" y="38" width="8" height="4" fill="#060d15" />
            {/* Lush pixel canopy */}
            <rect x="8" y="4" width="16" height="4" fill="#0b1522" />
            <rect x="4" y="8" width="24" height="10" fill="#09121d" />
            <rect x="6" y="18" width="20" height="6" fill="#070f18" />
          </svg>

          <svg className="land-art land-bahay" viewBox="0 0 64 46" shapeRendering="crispEdges">
            {/* Grounded bamboo flagpole with waving PH pennant */}
            <rect x="52" y="6" width="2" height="40" fill="#060d15" />
            <rect x="40" y="8" width="12" height="4" fill="#be123c" />
            <rect x="40" y="12" width="12" height="4" fill="#1d4ed8" />
            <rect x="49" y="10" width="3" height="4" fill="#facc15" />
            {/* Nipa roof */}
            <polygon points="22,12 42,26 2,26" fill="#070f18" />
            <rect x="4" y="24" width="36" height="3" fill="#050b12" />
            {/* House body */}
            <rect x="8" y="27" width="28" height="12" fill="#08111c" />
            {/* Warm lit windows */}
            <rect x="12" y="30" width="6" height="4" fill="#facc15" opacity="0.65" />
            <rect x="24" y="30" width="6" height="5" fill="#38bdf8" opacity="0.45" />
            {/* Grounded stilts extending flush to bottom */}
            <rect x="9" y="39" width="3" height="7" fill="#050b12" />
            <rect x="32" y="39" width="3" height="7" fill="#050b12" />
          </svg>

          <svg className="land-art land-rooftops" viewBox="0 0 110 34" shapeRendering="crispEdges">
            <polygon points="16,10 32,22 0,22" fill="#070f18" />
            <rect x="3" y="22" width="26" height="12" fill="#060c14" />
            <rect x="10" y="25" width="4" height="3" fill="#facc15" opacity="0.45" />

            <polygon points="56,6 76,20 36,20" fill="#08111c" />
            <rect x="40" y="20" width="32" height="14" fill="#060c14" />
            <rect x="50" y="24" width="5" height="4" fill="#38bdf8" opacity="0.4" />

            <rect x="78" y="16" width="26" height="18" fill="#070e17" />
            <rect x="84" y="21" width="4" height="3" fill="#facc15" opacity="0.35" />
          </svg>
        </div>

        {/* Solid Continuous Dark Ground Floor (bottom 0..22vh) */}
        <div className="world-floor" />

        {/* === HERO TRACKED OBJECT: GLOWING PIXEL SARANGGOLA (KITE) + STRING === */}
        <div
          className="kite-string"
          style={{
            height: `${stringHeightVh}vh`,
            background: `linear-gradient(to top, rgba(148,175,204,0.12), ${glowColor})`,
          }}
        />

        <div
          className="hero-kite"
          style={{
            bottom: `${kiteBottomVh}vh`,
            color: glowColor,
          }}
        >
          <div
            className="kite-sprite-wrap"
            style={{
              filter: `drop-shadow(0 0 10px ${glowColor}) drop-shadow(0 0 22px ${glowColor})`,
            }}
          >
            <svg viewBox="0 0 20 26" width="38" height="48" shapeRendering="crispEdges">
              {/* Classic Filipino Saranggola diamond kite */}
              <rect x="9" y="1" width="2" height="2" fill="currentColor" />
              <rect x="7" y="3" width="6" height="2" fill="currentColor" />
              <rect x="5" y="5" width="10" height="2" fill="currentColor" />
              <rect x="3" y="7" width="14" height="2" fill="currentColor" />
              <rect x="5" y="9" width="10" height="2" fill="currentColor" />
              <rect x="7" y="11" width="6" height="2" fill="currentColor" />
              <rect x="9" y="13" width="2" height="2" fill="currentColor" />
              {/* Cross-frame glow highlight */}
              <rect x="9" y="3" width="2" height="10" fill="#ffffff" opacity="0.82" />
              <rect x="5" y="7" width="10" height="2" fill="#ffffff" opacity="0.82" />
              {/* Trailing ribbon tail */}
              <rect x="10" y="15" width="2" height="2" fill="currentColor" opacity="0.9" />
              <rect x="8" y="17" width="2" height="2" fill="currentColor" opacity="0.75" />
              <rect x="10" y="19" width="2" height="2" fill="currentColor" opacity="0.6" />
              <rect x="8" y="21" width="2" height="2" fill="currentColor" opacity="0.45" />
              <rect x="10" y="23" width="2" height="2" fill="currentColor" opacity="0.3" />
            </svg>
          </div>
          <div className="kite-tracker-tag">
            <span className="kite-alt">{formatAltitude(altitude)}</span>
          </div>
        </div>
      </div>

      {/* Right-edge altitude scale ruler with live kite tracker dot */}
      <div className="edge-scale">
        <div
          className="edge-kite-pip"
          style={{
            bottom: `${progress * 100}%`,
            background: glowColor,
            boxShadow: `0 0 8px ${glowColor}`,
          }}
        />
        {[...ALTITUDE_TIERS].reverse().map((t) => {
          const active = t.id === tier.id;
          return (
            <div key={t.id} className={`edge-tick ${active ? 'is-active' : ''}`}>
              <span>{t.min >= 1000 ? `${t.min / 1000}km` : `${t.min}m`}</span>
            </div>
          );
        })}
      </div>

      {/* Subtle CRT scanlines */}
      <div className="crt-scanlines" />
    </div>
  );
}
