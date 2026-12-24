import React from 'react';
import { ALTITUDE_TIERS, RARITY_CONFIG } from '../data/prompts';
import { formatAltitude, getTierForAltitude } from '../utils/scoring';

// Maps altitude (meters) smoothly to 0..1 progress across ALL 7 tiers (0m -> 250km+ with no early cap!)
export function altitudeToProgress(altitude) {
  if (altitude <= 0) return 0;
  if (altitude < 100) return (altitude / 100) * 0.11;
  if (altitude < 450) return 0.11 + ((altitude - 100) / 350) * 0.11;
  if (altitude < 1500) return 0.22 + ((altitude - 450) / 1050) * 0.12;
  if (altitude < 8000) return 0.34 + ((altitude - 1500) / 6500) * 0.16;
  if (altitude < 30000) return 0.5 + ((altitude - 8000) / 22000) * 0.18;
  if (altitude < 80000) return 0.68 + ((altitude - 30000) / 50000) * 0.17;
  // Asymptotic curve beyond 80km so 80km, 120km, 200km+ keep visibly climbing past the Galaxy & Black Hole!
  return Math.min(0.995, 0.85 + 0.145 * (1 - Math.exp(-(altitude - 80000) / 95000)));
}

// Organic hand-distributed pixel stars (no uniform polka-dot grid!)
const ORGANIC_STARS = [
  { x: 6, y: 4, s: 2, c: '#ffffff', tw: true },
  { x: 14, y: 11, s: 3, c: '#7dd3fc', tw: false },
  { x: 23, y: 6, s: 2, c: '#fef08a', tw: true },
  { x: 31, y: 16, s: 2, c: '#ffffff', tw: false },
  { x: 42, y: 8, s: 3, c: '#ffffff', tw: true },
  { x: 54, y: 5, s: 2, c: '#7dd3fc', tw: false },
  { x: 63, y: 14, s: 2, c: '#ffffff', tw: true },
  { x: 74, y: 7, s: 3, c: '#fef08a', tw: false },
  { x: 85, y: 12, s: 2, c: '#ffffff', tw: true },
  { x: 93, y: 5, s: 2, c: '#ff7b93', tw: false },
  { x: 9, y: 24, s: 2, c: '#7dd3fc', tw: false },
  { x: 19, y: 31, s: 3, c: '#ffffff', tw: true },
  { x: 28, y: 27, s: 2, c: '#ffffff', tw: false },
  { x: 39, y: 22, s: 2, c: '#fef08a', tw: false },
  { x: 49, y: 34, s: 2, c: '#ffffff', tw: true },
  { x: 58, y: 25, s: 3, c: '#7dd3fc', tw: false },
  { x: 69, y: 30, s: 2, c: '#ffffff', tw: false },
  { x: 79, y: 21, s: 2, c: '#ffffff', tw: true },
  { x: 89, y: 28, s: 3, c: '#fef08a', tw: false },
  { x: 12, y: 44, s: 2, c: '#ffffff', tw: false },
  { x: 26, y: 49, s: 2, c: '#7dd3fc', tw: true },
  { x: 44, y: 43, s: 2, c: '#ffffff', tw: false },
  { x: 61, y: 48, s: 2, c: '#ffffff', tw: false },
  { x: 76, y: 42, s: 3, c: '#7dd3fc', tw: true },
  { x: 91, y: 46, s: 2, c: '#ffffff', tw: false },
  { x: 17, y: 61, s: 2, c: '#ffffff', tw: false },
  { x: 35, y: 57, s: 2, c: '#fef08a', tw: false },
  { x: 52, y: 63, s: 2, c: '#ffffff', tw: true },
  { x: 71, y: 59, s: 2, c: '#7dd3fc', tw: false },
  { x: 86, y: 64, s: 2, c: '#ffffff', tw: false },
  { x: 8, y: 76, s: 2, c: '#ffffff', tw: false },
  { x: 29, y: 74, s: 2, c: '#7dd3fc', tw: false },
  { x: 66, y: 78, s: 2, c: '#ffffff', tw: false },
  { x: 82, y: 73, s: 2, c: '#fef08a', tw: false },
];

// Spark burst directions (angle in deg, distance multiplier) scaled by rarity!
const SPARK_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

const RARITY_FX = {
  common: { sparks: 4, rings: 1, streak: false, radius: 34, labelPrefix: '' },
  uncommon: { sparks: 6, rings: 1, streak: true, radius: 48, labelPrefix: '▲ ' },
  rare: { sparks: 8, rings: 1, streak: true, radius: 64, labelPrefix: '⚡ ' },
  epic: { sparks: 10, rings: 2, streak: true, radius: 84, labelPrefix: '★ ' },
  mythic: { sparks: 12, rings: 3, streak: true, radius: 108, labelPrefix: '✦ ' },
  easter: { sparks: 12, rings: 3, streak: true, radius: 112, labelPrefix: '🥚 ' },
};

function KiteBoostFx({ boostEvent, color }) {
  if (!boostEvent || !boostEvent.rarity || boostEvent.rarity === 'miss') return null;
  const fx = RARITY_FX[boostEvent.rarity] || RARITY_FX.common;
  const step = Math.floor(SPARK_ANGLES.length / fx.sparks);
  const angles = SPARK_ANGLES.filter((_, i) => i % step === 0).slice(0, fx.sparks);
  const isSpecial = boostEvent.rarity === 'mythic' || boostEvent.rarity === 'easter';

  return (
    <div
      key={boostEvent.key}
      className={`kite-fx-burst kite-fx--${boostEvent.rarity}`}
      style={{ '--fx-color': color }}
    >
      {/* Expanding pixel shockwave ring(s) */}
      {Array.from({ length: fx.rings }).map((_, i) => (
        <span
          key={i}
          className="kite-fx-ring"
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}

      {/* Upward dash wind streaks / afterburner pillar */}
      {fx.streak && (
        <div className="kite-fx-streaks">
          <span className="fx-streak fx-streak--left" />
          <span className="fx-streak fx-streak--center" />
          <span className="fx-streak fx-streak--right" />
        </div>
      )}

      {/* Pixel spark burst particles */}
      {angles.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const dist = fx.radius * (i % 2 === 0 ? 1 : 0.72);
        const tx = Math.round(Math.cos(rad) * dist);
        const ty = Math.round(Math.sin(rad) * dist);
        const sparkColor =
          boostEvent.rarity === 'easter'
            ? i % 3 === 0
              ? '#ff66c4'
              : i % 3 === 1
                ? '#facc15'
                : '#38bdf8'
            : isSpecial && i % 2 === 1
              ? '#ffffff'
              : color;
        return (
          <span
            key={deg}
            className="kite-fx-spark"
            style={{
              '--tx': `${tx}px`,
              '--ty': `${ty}px`,
              background: sparkColor,
            }}
          />
        );
      })}

      {/* Floating altitude pop callout */}
      <div className="kite-fx-callout">
        {fx.labelPrefix}+{formatAltitude(boostEvent.gain)}
      </div>
    </div>
  );
}

export default function AscentScene({
  altitude,
  activeRarity,
  boostEvent = null,
  theme = 'dark',
  opponent = null, // { name, altitude, activeRarity, boostEvent } when in Versus mode
}) {
  const tier = getTierForAltitude(altitude);
  const progress = altitudeToProgress(altitude);
  const isDay = theme === 'light';

  const glowColor =
    activeRarity && RARITY_CONFIG[activeRarity]
      ? RARITY_CONFIG[activeRarity].color
      : isDay
        ? '#f97316'
        : '#38bdf8';

  const oppProgress = opponent ? altitudeToProgress(opponent.altitude) : 0;
  const oppGlowColor =
    opponent?.activeRarity && RARITY_CONFIG[opponent.activeRarity]
      ? RARITY_CONFIG[opponent.activeRarity].color
      : '#ff3b5c';

  // World total height is 680vh (Ground -> Monuments -> Skyline -> Atmosphere -> Cosmos -> Deep Space -> Galaxy!)
  const cameraPanVh = progress * 580;
  const kiteBottomVh = 34 + progress * 604;
  const stringHeightVh = Math.max(8, kiteBottomVh - 22);

  const oppKiteBottomVh = 34 + oppProgress * 604;
  const oppStringHeightVh = Math.max(8, oppKiteBottomVh - 22);

  return (
    <div
      className={`world-backdrop ${isDay ? 'is-day' : 'is-night'}`}
      data-tier={tier.id}
      aria-hidden="true"
    >
      <div
        className="world-canvas"
        style={{ transform: `translateY(${cameraPanVh}vh)` }}
      >
        {/* Organic scattered pixel starfield */}
        <div className="world-stars">
          {ORGANIC_STARS.map((st, i) => (
            <span
              key={i}
              className={`pixel-star ${st.tw ? 'is-twinkle' : ''}`}
              style={{
                left: `${st.x}%`,
                top: `${st.y}%`,
                width: `${st.s}px`,
                height: `${st.s}px`,
                background: st.c,
                animationDelay: `${(i % 7) * 0.45}s`,
              }}
            />
          ))}
        </div>

        {/* === SUNNY DAY PIXEL SUN (visible in Light Mode!) === */}
        {isDay && (
          <svg className="px-art art-sun" viewBox="0 0 32 32" shapeRendering="crispEdges">
            {/* Outer warm rays */}
            <rect x="15" y="1" width="2" height="4" fill="#fde047" />
            <rect x="15" y="27" width="2" height="4" fill="#fde047" />
            <rect x="1" y="15" width="4" height="2" fill="#fde047" />
            <rect x="27" y="15" width="4" height="2" fill="#fde047" />
            <rect x="5" y="5" width="3" height="3" fill="#fef08a" />
            <rect x="24" y="5" width="3" height="3" fill="#fef08a" />
            <rect x="5" y="24" width="3" height="3" fill="#fef08a" />
            <rect x="24" y="24" width="3" height="3" fill="#fef08a" />
            {/* Radiant sun body */}
            <rect x="10" y="7" width="12" height="18" fill="#facc15" />
            <rect x="7" y="10" width="18" height="12" fill="#facc15" />
            <rect x="9" y="9" width="14" height="14" fill="#fde047" />
            <rect x="11" y="11" width="6" height="4" fill="#fef9c3" />
          </svg>
        )}

        {/* === GALAXY & EVENT HORIZON OBJECTS (560vh - 670vh) === */}
        {/* Glowing Pixel Black Hole with Accretion Disk */}
        <svg className="px-art art-blackhole" viewBox="0 0 48 30" shapeRendering="crispEdges">
          <rect x="4" y="13" width="40" height="2" fill="#f97316" opacity="0.8" />
          <rect x="1" y="15" width="46" height="2" fill="#facc15" />
          <rect x="6" y="17" width="36" height="2" fill="#fb7185" opacity="0.8" />
          <rect x="16" y="6" width="16" height="18" fill="#a855f7" opacity="0.55" />
          <rect x="14" y="8" width="20" height="14" fill="#ec4899" opacity="0.45" />
          {/* Pitch-black Event Horizon */}
          <rect x="18" y="8" width="12" height="14" fill="#020208" />
          <rect x="16" y="10" width="16" height="10" fill="#020208" />
          {/* Bright foreground photon ring */}
          <rect x="8" y="14" width="32" height="2" fill="#fef08a" />
          <rect x="14" y="16" width="20" height="1" fill="#f97316" />
        </svg>

        {/* Swirling Pixel Spiral Galaxy */}
        <svg className="px-art art-galaxy" viewBox="0 0 42 26" shapeRendering="crispEdges">
          <rect x="10" y="5" width="14" height="3" fill="#818cf8" opacity="0.55" />
          <rect x="6" y="8" width="12" height="3" fill="#c084fc" opacity="0.65" />
          <rect x="18" y="18" width="14" height="3" fill="#818cf8" opacity="0.55" />
          <rect x="24" y="15" width="12" height="3" fill="#c084fc" opacity="0.65" />
          <rect x="12" y="10" width="18" height="6" fill="#e879f9" opacity="0.7" />
          <rect x="16" y="11" width="10" height="4" fill="#fdf4ff" />
          <rect x="19" y="12" width="4" height="2" fill="#ffffff" />
          <rect x="4" y="12" width="4" height="2" fill="#38bdf8" opacity="0.7" />
          <rect x="34" y="12" width="4" height="2" fill="#38bdf8" opacity="0.7" />
        </svg>

        {/* === DEEP SPACE OBJECTS (420vh - 555vh) === */}
        {/* Retro Pixel UFO */}
        <svg className="px-art art-ufo" viewBox="0 0 32 20" shapeRendering="crispEdges">
          {/* Glass dome */}
          <rect x="12" y="3" width="8" height="4" fill="#7dd3fc" opacity="0.85" />
          <rect x="10" y="5" width="12" height="3" fill="#38bdf8" opacity="0.75" />
          <rect x="14" y="4" width="3" height="2" fill="#ffffff" opacity="0.85" />
          {/* Saucer hull */}
          <rect x="5" y="8" width="22" height="4" fill="#94a3b8" />
          <rect x="2" y="10" width="28" height="3" fill="#64748b" />
          <rect x="8" y="13" width="16" height="2" fill="#475569" />
          {/* Glowing alien lights */}
          <rect x="6" y="10" width="2" height="2" fill="#4ade80" />
          <rect x="12" y="10" width="2" height="2" fill="#facc15" />
          <rect x="18" y="10" width="2" height="2" fill="#facc15" />
          <rect x="24" y="10" width="2" height="2" fill="#4ade80" />
          {/* Faint tractor beam */}
          <rect x="12" y="15" width="8" height="4" fill="#4ade80" opacity="0.22" />
        </svg>

        {/* Red Exoplanet / Mars */}
        <svg className="px-art art-mars" viewBox="0 0 28 28" shapeRendering="crispEdges">
          <rect x="8" y="2" width="12" height="24" fill="#dc2626" />
          <rect x="5" y="5" width="18" height="18" fill="#ef4444" />
          <rect x="3" y="8" width="22" height="12" fill="#ef4444" />
          <rect x="10" y="3" width="8" height="3" fill="#fecaca" opacity="0.75" />
          <rect x="7" y="11" width="6" height="3" fill="#b91c1c" />
          <rect x="16" y="15" width="5" height="4" fill="#991b1b" />
          <rect x="9" y="19" width="4" height="2" fill="#b91c1c" />
        </svg>

        {/* Shooting Pixel Comet */}
        <svg className="px-art art-comet" viewBox="0 0 44 16" shapeRendering="crispEdges">
          <rect x="18" y="6" width="24" height="2" fill="#38bdf8" opacity="0.35" />
          <rect x="14" y="4" width="22" height="2" fill="#7dd3fc" opacity="0.55" />
          <rect x="12" y="8" width="20" height="2" fill="#38bdf8" opacity="0.45" />
          <rect x="8" y="5" width="10" height="6" fill="#bae6fd" />
          <rect x="5" y="6" width="6" height="4" fill="#ffffff" />
          <rect x="3" y="7" width="3" height="2" fill="#fef08a" />
        </svg>

        {/* Glowing Pixel Nebula Cloud */}
        <svg className="px-art art-nebula" viewBox="0 0 56 28" shapeRendering="crispEdges">
          <rect x="12" y="4" width="26" height="12" fill="#6366f1" opacity="0.24" />
          <rect x="6" y="8" width="40" height="12" fill="#a855f7" opacity="0.22" />
          <rect x="16" y="10" width="24" height="10" fill="#ec4899" opacity="0.26" />
          <rect x="22" y="12" width="12" height="5" fill="#38bdf8" opacity="0.3" />
          <rect x="27" y="13" width="2" height="2" fill="#ffffff" />
          <rect x="14" y="11" width="2" height="2" fill="#fef08a" />
          <rect x="39" y="15" width="2" height="2" fill="#7dd3fc" />
        </svg>

        {/* === COSMOS OBJECTS (300vh - 410vh) === */}
        {/* Big Ringed Pixel Planet */}
        <svg className="px-art art-planet" viewBox="0 0 44 28" shapeRendering="crispEdges">
          {/* Back ring */}
          <rect x="2" y="11" width="40" height="2" fill="#38bdf8" opacity="0.5" />
          <rect x="5" y="10" width="34" height="1" fill="#7dd3fc" opacity="0.45" />
          {/* Planet body */}
          <rect x="15" y="4" width="14" height="20" fill="#4c1d95" />
          <rect x="12" y="6" width="20" height="16" fill="#5b21b6" />
          <rect x="10" y="9" width="24" height="10" fill="#6d28d9" />
          {/* Atmospheric bands */}
          <rect x="12" y="9" width="20" height="2" fill="#8b5cf6" />
          <rect x="11" y="14" width="22" height="3" fill="#7c3aed" />
          <rect x="14" y="6" width="8" height="2" fill="#a78bfa" />
          {/* Front bright ring */}
          <rect x="1" y="14" width="42" height="2" fill="#7dd3fc" />
          <rect x="4" y="16" width="36" height="2" fill="#38bdf8" opacity="0.85" />
        </svg>

        {/* Big Detailed Cratered Pixel Moon */}
        <svg className="px-art art-moon" viewBox="0 0 28 28" shapeRendering="crispEdges">
          <rect x="8" y="2" width="12" height="24" fill="#cbd5e1" />
          <rect x="5" y="5" width="18" height="18" fill="#cbd5e1" />
          <rect x="3" y="8" width="22" height="12" fill="#cbd5e1" />
          {/* Bright sunlit side */}
          <rect x="8" y="3" width="8" height="20" fill="#e2e8f0" />
          <rect x="5" y="7" width="8" height="12" fill="#f1f5f9" />
          {/* Craters */}
          <rect x="9" y="8" width="4" height="4" fill="#94a3b8" />
          <rect x="10" y="9" width="2" height="2" fill="#64748b" />
          <rect x="16" y="14" width="5" height="4" fill="#94a3b8" />
          <rect x="17" y="15" width="3" height="2" fill="#64748b" />
          <rect x="11" y="18" width="3" height="3" fill="#94a3b8" />
          <rect x="17" y="7" width="3" height="2" fill="#94a3b8" />
        </svg>

        {/* Big Retro Pixel Rocket with glowing thruster */}
        <svg className="px-art art-rocket" viewBox="0 0 24 36" shapeRendering="crispEdges">
          {/* Nosecone */}
          <rect x="11" y="2" width="2" height="2" fill="#ef4444" />
          <rect x="9" y="4" width="6" height="3" fill="#ef4444" />
          <rect x="8" y="7" width="8" height="2" fill="#dc2626" />
          {/* Hull */}
          <rect x="7" y="9" width="10" height="14" fill="#f1f5f9" />
          <rect x="14" y="9" width="3" height="14" fill="#cbd5e1" />
          {/* Porthole window */}
          <rect x="10" y="12" width="4" height="4" fill="#0ea5e9" />
          <rect x="11" y="13" width="2" height="2" fill="#bae6fd" />
          {/* Accent stripe */}
          <rect x="7" y="19" width="10" height="2" fill="#ef4444" />
          {/* Side fins */}
          <rect x="4" y="17" width="3" height="7" fill="#ef4444" />
          <rect x="2" y="20" width="2" height="5" fill="#dc2626" />
          <rect x="17" y="17" width="3" height="7" fill="#ef4444" />
          <rect x="20" y="20" width="2" height="5" fill="#dc2626" />
          {/* Nozzle */}
          <rect x="9" y="23" width="6" height="2" fill="#475569" />
          {/* Exhaust flame */}
          <rect x="9" y="25" width="6" height="3" fill="#f97316" />
          <rect x="10" y="28" width="4" height="4" fill="#facc15" />
          <rect x="11" y="32" width="2" height="3" fill="#fef08a" />
        </svg>

        {/* === ATMOSPHERE OBJECTS (110vh - 285vh) === */}
        {/* BIG Vibrant Filipino Fiesta Hot Air Balloon! */}
        <svg className="px-art art-balloon" viewBox="0 0 32 42" shapeRendering="crispEdges">
          {/* Dome crown */}
          <rect x="11" y="2" width="10" height="2" fill="#ef4444" />
          <rect x="7" y="4" width="18" height="3" fill="#f97316" />
          {/* Striped colorful balloon body */}
          <rect x="4" y="7" width="24" height="12" fill="#ef4444" />
          <rect x="8" y="6" width="5" height="15" fill="#facc15" />
          <rect x="13" y="4" width="6" height="18" fill="#38bdf8" />
          <rect x="19" y="6" width="5" height="15" fill="#facc15" />
          {/* Horizontal festive pixel band */}
          <rect x="4" y="12" width="24" height="3" fill="#fef9c3" opacity="0.9" />
          <rect x="6" y="13" width="4" height="1" fill="#ef4444" />
          <rect x="14" y="13" width="4" height="1" fill="#0284c7" />
          <rect x="22" y="13" width="4" height="1" fill="#ef4444" />
          {/* Tapering lower envelope */}
          <rect x="6" y="19" width="20" height="4" fill="#ea580c" />
          <rect x="9" y="23" width="14" height="3" fill="#dc2626" />
          <rect x="12" y="26" width="8" height="2" fill="#991b1b" />
          {/* Burner glow */}
          <rect x="14" y="28" width="4" height="2" fill="#fde047" />
          {/* Ropes */}
          <rect x="12" y="28" width="1" height="5" fill="#cbd5e1" />
          <rect x="19" y="28" width="1" height="5" fill="#cbd5e1" />
          {/* Woven wicker basket */}
          <rect x="11" y="33" width="10" height="7" fill="#b45309" />
          <rect x="11" y="33" width="10" height="2" fill="#d97706" />
          <rect x="13" y="36" width="2" height="2" fill="#78350f" />
          <rect x="17" y="36" width="2" height="2" fill="#78350f" />
        </svg>

        {/* Big Detailed Soaring Philippine Eagle */}
        <svg className="px-art art-eagle" viewBox="0 0 38 18" shapeRendering="crispEdges">
          {/* Left wing */}
          <rect x="1" y="6" width="13" height="3" fill={isDay ? '#5c3a21' : '#1e293b'} />
          <rect x="4" y="4" width="11" height="3" fill={isDay ? '#784a2a' : '#334155'} />
          <rect x="0" y="7" width="3" height="2" fill={isDay ? '#3b2414' : '#0f172a'} />
          {/* Right wing */}
          <rect x="24" y="6" width="13" height="3" fill={isDay ? '#5c3a21' : '#1e293b'} />
          <rect x="23" y="4" width="11" height="3" fill={isDay ? '#784a2a' : '#334155'} />
          <rect x="35" y="7" width="3" height="2" fill={isDay ? '#3b2414' : '#0f172a'} />
          {/* Body & bright white chest */}
          <rect x="14" y="6" width="10" height="6" fill={isDay ? '#f8fafc' : '#94a3b8'} />
          <rect x="15" y="12" width="8" height="3" fill={isDay ? '#5c3a21' : '#1e293b'} />
          {/* Crest & Beak */}
          <rect x="16" y="2" width="6" height="4" fill={isDay ? '#fef3c7' : '#cbd5e1'} />
          <rect x="15" y="1" width="2" height="2" fill={isDay ? '#d97706' : '#94a3b8'} />
          <rect x="21" y="1" width="2" height="2" fill={isDay ? '#d97706' : '#94a3b8'} />
          <rect x="18" y="4" width="2" height="2" fill="#facc15" />
        </svg>

        {/* Sculpted Multi-Shaded Pixel Cumulus Clouds */}
        {[1, 2, 3, 4, 5].map((num) => (
          <svg
            key={num}
            className={`px-art art-cloud art-cloud--${num}`}
            viewBox="0 0 48 18"
            shapeRendering="crispEdges"
          >
            {/* Fluffy bright top */}
            <rect x="14" y="2" width="14" height="4" fill={isDay ? '#ffffff' : '#475e75'} opacity={isDay ? 0.96 : 0.45} />
            <rect x="8" y="5" width="28" height="5" fill={isDay ? '#ffffff' : '#3b5066'} opacity={isDay ? 0.94 : 0.45} />
            <rect x="3" y="8" width="42" height="5" fill={isDay ? '#f0f9ff' : '#2e4054'} opacity={isDay ? 0.92 : 0.45} />
            {/* Shaded belly */}
            <rect x="1" y="12" width="46" height="4" fill={isDay ? '#bae6fd' : '#223142'} opacity={isDay ? 0.85 : 0.45} />
          </svg>
        ))}

        {/* === SINGLE GROUNDED HORIZON (ALL land structures anchored flush to bottom: 22vh!) === */}
        <div className="ground-horizon">
          {/* Layer 1 (Farthest): Layered Mt. Apo Mountain Range */}
          <svg
            className="land-art land-mt-apo"
            viewBox="0 0 260 110"
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
          >
            <polygon points="62,8 140,110 0,110" fill={isDay ? '#4d7ea8' : '#182535'} opacity={isDay ? 0.72 : 0.75} />
            <polygon points="62,8 78,30 46,30" fill={isDay ? '#93c5fd' : '#283d54'} opacity="0.55" />
            <polygon points="195,22 260,110 115,110" fill={isDay ? '#3f6f99' : '#14202e'} opacity={isDay ? 0.78 : 0.8} />
            <polygon points="130,38 200,110 60,110" fill={isDay ? '#35618a' : '#111b28'} opacity={isDay ? 0.85 : 0.85} />
          </svg>

          {/* Layer 2 (Mid-Far): Tall Makati / BGC Skyline Towers */}
          <svg className="land-art land-skyline-left" viewBox="0 0 96 130" shapeRendering="crispEdges">
            {/* Tall spire tower */}
            <rect x="20" y="4" width="2" height="16" fill="#ff3b5c" />
            <rect x="16" y="16" width="10" height="4" fill={isDay ? '#334155' : '#0f1926'} />
            <rect x="10" y="20" width="22" height="110" fill={isDay ? '#475569' : '#0e1825'} />
            <rect x="26" y="20" width="6" height="110" fill={isDay ? '#334155' : '#09111c'} />
            <rect x="13" y="26" width="4" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.7" />
            <rect x="20" y="26" width="4" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.5" />
            <rect x="13" y="38" width="4" height="3" fill={isDay ? '#bae6fd' : '#facc15'} opacity="0.6" />
            <rect x="20" y="50" width="4" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.65" />
            <rect x="13" y="64" width="4" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.55" />
            <rect x="20" y="80" width="4" height="3" fill={isDay ? '#bae6fd' : '#facc15'} opacity="0.5" />

            {/* Secondary mid-rise */}
            <rect x="36" y="44" width="24" height="86" fill={isDay ? '#52657c' : '#121f30'} />
            <rect x="54" y="44" width="6" height="86" fill={isDay ? '#3b4b5e' : '#0b1421'} />
            <rect x="40" y="50" width="12" height="3" fill={isDay ? '#e0f2fe' : '#38bdf8'} opacity="0.5" />
            <rect x="40" y="60" width="12" height="3" fill={isDay ? '#e0f2fe' : '#38bdf8'} opacity="0.45" />
            <rect x="40" y="70" width="12" height="3" fill={isDay ? '#e0f2fe' : '#facc15'} opacity="0.4" />
            <rect x="40" y="80" width="12" height="3" fill={isDay ? '#e0f2fe' : '#38bdf8'} opacity="0.4" />

            {/* Office block */}
            <rect x="64" y="72" width="22" height="58" fill={isDay ? '#475569' : '#0d1623'} />
            <rect x="68" y="80" width="5" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.5" />
            <rect x="76" y="88" width="5" height="3" fill={isDay ? '#bae6fd' : '#facc15'} opacity="0.45" />
          </svg>

          <svg className="land-art land-skyline-right" viewBox="0 0 96 138" shapeRendering="crispEdges">
            {/* Tall BGC Tower */}
            <rect x="46" y="2" width="2" height="14" fill="#38bdf8" />
            <rect x="34" y="16" width="26" height="122" fill={isDay ? '#475569' : '#0e1825'} />
            <rect x="54" y="16" width="6" height="122" fill={isDay ? '#334155' : '#08101a'} />
            <rect x="38" y="24" width="14" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.6" />
            <rect x="38" y="36" width="14" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.5" />
            <rect x="38" y="50" width="5" height="3" fill={isDay ? '#e0f2fe' : '#facc15'} opacity="0.65" />
            <rect x="47" y="66" width="5" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.55" />
            <rect x="38" y="84" width="14" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.4" />

            {/* Twin high-rise */}
            <rect x="10" y="48" width="20" height="90" fill={isDay ? '#52657c' : '#111d2d'} />
            <rect x="14" y="56" width="4" height="3" fill={isDay ? '#e0f2fe' : '#facc15'} opacity="0.55" />
            <rect x="21" y="70" width="4" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.55" />

            <rect x="64" y="58" width="24" height="80" fill={isDay ? '#3f5066' : '#0c1522'} />
            <rect x="69" y="68" width="5" height="3" fill={isDay ? '#bae6fd' : '#ff3b5c'} opacity="0.55" />
            <rect x="77" y="80" width="5" height="3" fill={isDay ? '#bae6fd' : '#38bdf8'} opacity="0.45" />
          </svg>

          {/* Layer 3 (Monuments): Crisp Rizal Monument & Quezon Memorial Shrine */}
          <svg className="land-art land-rizal" viewBox="0 0 36 74" shapeRendering="crispEdges">
            {/* Obelisk spire */}
            <rect x="17" y="2" width="2" height="32" fill={isDay ? '#cbd5e1' : '#162436'} />
            <rect x="15" y="8" width="6" height="28" fill={isDay ? '#94a3b8' : '#101c2b'} />
            <rect x="15" y="8" width="2" height="28" fill={isDay ? '#e2e8f0' : '#1d2f45'} />
            {/* Three golden stars on obelisk */}
            <rect x="17" y="13" width="2" height="2" fill="#facc15" opacity={isDay ? 0.9 : 0.75} />
            <rect x="17" y="18" width="2" height="2" fill="#facc15" opacity={isDay ? 0.9 : 0.75} />
            {/* Bronze statue & granite pedestal */}
            <rect x="12" y="36" width="12" height="12" fill={isDay ? '#64748b' : '#0d1724'} />
            <rect x="16" y="37" width="4" height="9" fill={isDay ? '#334155' : '#1e293b'} />
            <rect x="8" y="48" width="20" height="10" fill={isDay ? '#94a3b8' : '#0a131f'} />
            <rect x="4" y="58" width="28" height="8" fill={isDay ? '#64748b' : '#08101a'} />
            <rect x="1" y="66" width="34" height="8" fill={isDay ? '#475569' : '#060c14'} />
          </svg>

          <svg className="land-art land-qmc" viewBox="0 0 44 78" shapeRendering="crispEdges">
            {/* Crown top */}
            <rect x="16" y="2" width="12" height="3" fill={isDay ? '#e2e8f0' : '#1e3047'} />
            {/* Three iconic pylons */}
            <rect x="20" y="5" width="4" height="45" fill={isDay ? '#cbd5e1' : '#142133'} />
            <rect x="13" y="10" width="4" height="40" fill={isDay ? '#94a3b8' : '#0e1928'} />
            <rect x="27" y="10" width="4" height="40" fill={isDay ? '#94a3b8' : '#0e1928'} />
            {/* Art-deco base */}
            <rect x="8" y="50" width="28" height="12" fill={isDay ? '#64748b' : '#0a131f'} />
            <rect x="3" y="62" width="38" height="16" fill={isDay ? '#475569' : '#060d16'} />
          </svg>

          {/* Layer 4 (Foreground): Mango Tree, Bahay Kubo + PH Flag, Rooftops */}
          <svg className="land-art land-mango" viewBox="0 0 36 46" shapeRendering="crispEdges">
            {/* Sturdy grounded trunk */}
            <rect x="16" y="24" width="5" height="22" fill={isDay ? '#78350f' : '#08101a'} />
            <rect x="13" y="42" width="11" height="4" fill={isDay ? '#5c280b' : '#060c14'} />
            {/* Lush layered canopy */}
            <rect x="9" y="3" width="18" height="5" fill={isDay ? '#22c55e' : '#112133'} />
            <rect x="5" y="7" width="26" height="10" fill={isDay ? '#16a34a' : '#0d1927'} />
            <rect x="3" y="14" width="30" height="8" fill={isDay ? '#15803d' : '#0a1420'} />
            <rect x="7" y="21" width="22" height="5" fill={isDay ? '#166534' : '#08101a'} />
            {/* Ripe golden mangoes! */}
            <rect x="9" y="12" width="3" height="3" fill="#facc15" opacity={isDay ? 1 : 0.45} />
            <rect x="23" y="10" width="3" height="3" fill="#facc15" opacity={isDay ? 1 : 0.45} />
            <rect x="18" y="18" width="3" height="3" fill="#fbbf24" opacity={isDay ? 1 : 0.4} />
          </svg>

          <svg className="land-art land-bahay" viewBox="0 0 70 50" shapeRendering="crispEdges">
            {/* Grounded bamboo flagpole + detailed PH flag */}
            <rect x="56" y="4" width="2" height="46" fill={isDay ? '#78350f' : '#09111c'} />
            <rect x="42" y="6" width="14" height="4" fill="#1d4ed8" />
            <rect x="42" y="10" width="14" height="4" fill="#dc2626" />
            <polygon points="56,6 56,14 50,10" fill="#f8fafc" />
            <rect x="53" y="9" width="2" height="2" fill="#facc15" />

            {/* Layered Nipa roof */}
            <polygon points="23,10 45,27 1,27" fill={isDay ? '#92400e' : '#0a131f'} />
            <polygon points="23,10 38,22 8,22" fill={isDay ? '#b45309' : '#0e1928'} />
            <rect x="3" y="25" width="40" height="3" fill={isDay ? '#78350f' : '#060c14'} />

            {/* Sawali house walls */}
            <rect x="8" y="28" width="30" height="14" fill={isDay ? '#d97706' : '#0c1624'} />
            <rect x="8" y="28" width="30" height="2" fill={isDay ? '#b45309' : '#08101a'} />

            {/* Windows */}
            <rect x="12" y="32" width="7" height="5" fill={isDay ? '#fef08a' : '#facc15'} opacity={isDay ? 0.95 : 0.8} />
            <rect x="15" y="32" width="1" height="5" fill={isDay ? '#78350f' : '#0c1624'} />
            <rect x="25" y="32" width="7" height="6" fill={isDay ? '#78350f' : '#38bdf8'} opacity={isDay ? 0.85 : 0.55} />

            {/* Grounded bamboo stilts */}
            <rect x="9" y="42" width="3" height="8" fill={isDay ? '#78350f' : '#050b12'} />
            <rect x="22" y="42" width="2" height="8" fill={isDay ? '#78350f' : '#050b12'} />
            <rect x="34" y="42" width="3" height="8" fill={isDay ? '#78350f' : '#050b12'} />
          </svg>

          <svg className="land-art land-rooftops" viewBox="0 0 116 38" shapeRendering="crispEdges">
            {/* House 1 */}
            <polygon points="17,10 34,23 0,23" fill={isDay ? '#991b1b' : '#0a131f'} />
            <rect x="3" y="23" width="28" height="15" fill={isDay ? '#fef3c7' : '#070f18'} />
            <rect x="10" y="27" width="5" height="4" fill={isDay ? '#38bdf8' : '#facc15'} opacity="0.7" />
            <rect x="20" y="27" width="5" height="4" fill={isDay ? '#38bdf8' : '#facc15'} opacity="0.5" />

            {/* House 2 */}
            <polygon points="58,6 79,21 37,21" fill={isDay ? '#1e40af' : '#0c1624'} />
            <rect x="41" y="21" width="34" height="17" fill={isDay ? '#e2e8f0' : '#08101a'} />
            <rect x="51" y="26" width="6" height="5" fill={isDay ? '#0ea5e9' : '#38bdf8'} opacity="0.65" />

            {/* Sari-sari store with striped awning */}
            <rect x="80" y="18" width="30" height="20" fill={isDay ? '#fde68a' : '#09121e'} />
            <rect x="78" y="18" width="34" height="4" fill={isDay ? '#ef4444' : '#be123c'} />
            <rect x="86" y="25" width="12" height="6" fill={isDay ? '#78350f' : '#facc15'} opacity={isDay ? 0.75 : 0.55} />
          </svg>
        </div>

        {/* Solid Continuous Ground Floor (bottom 0..22vh) */}
        <div className="world-floor" />

        {/* === HERO TRACKED OBJECT: GLOWING PIXEL SARANGGOLA (KITE) + STRING === */}
        <div
          className="kite-string"
          style={{
            height: `${stringHeightVh}vh`,
            background: isDay
              ? `linear-gradient(to top, rgba(15,23,42,0.18), ${glowColor})`
              : `linear-gradient(to top, rgba(148,175,204,0.12), ${glowColor})`,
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
            key={boostEvent ? `dash-${boostEvent.key}` : 'dash-idle'}
            className={`kite-dash-shell ${
              boostEvent?.rarity ? `kite-dash--${boostEvent.rarity}` : ''
            }`}
          >
            <KiteBoostFx boostEvent={boostEvent} color={glowColor} />
            <div
              className="kite-sprite-wrap"
              style={{
                filter: `drop-shadow(0 0 10px ${glowColor}) drop-shadow(0 0 22px ${glowColor})`,
              }}
            >
              <svg viewBox="0 0 22 30" width="44" height="58" shapeRendering="crispEdges">
                {/* Classic Filipino Saranggola diamond kite */}
                <rect x="10" y="1" width="2" height="2" fill="currentColor" />
                <rect x="8" y="3" width="6" height="2" fill="currentColor" />
                <rect x="6" y="5" width="10" height="2" fill="currentColor" />
                <rect x="4" y="7" width="14" height="2" fill="currentColor" />
                <rect x="2" y="9" width="18" height="2" fill="currentColor" />
                <rect x="4" y="11" width="14" height="2" fill="currentColor" />
                <rect x="6" y="13" width="10" height="2" fill="currentColor" />
                <rect x="8" y="15" width="6" height="2" fill="currentColor" />
                <rect x="10" y="17" width="2" height="2" fill="currentColor" />
                {/* Cross-frame glow highlight */}
                <rect x="10" y="3" width="2" height="14" fill="#ffffff" opacity="0.88" />
                <rect x="4" y="9" width="14" height="2" fill="#ffffff" opacity="0.88" />
                {/* Trailing colorful ribbon tail */}
                <rect x="11" y="19" width="2" height="2" fill="#facc15" />
                <rect x="9" y="21" width="2" height="2" fill="currentColor" opacity="0.85" />
                <rect x="11" y="23" width="2" height="2" fill="#ffffff" opacity="0.8" />
                <rect x="9" y="25" width="2" height="2" fill="currentColor" opacity="0.6" />
                <rect x="11" y="27" width="2" height="2" fill="#facc15" opacity="0.45" />
              </svg>
            </div>
          </div>
          <div className="kite-tracker-tag">
            {opponent && <span className="kite-owner">YOU · </span>}
            <span className="kite-alt">{formatAltitude(altitude)}</span>
          </div>
        </div>

        {/* === VERSUS MODE: OPPONENT'S CLIMBING KITE (LEFT SIDE) === */}
        {opponent && (
          <>
            <div
              className="kite-string kite-string--opp"
              style={{
                height: `${oppStringHeightVh}vh`,
                background: isDay
                  ? `linear-gradient(to top, rgba(15,23,42,0.16), ${oppGlowColor})`
                  : `linear-gradient(to top, rgba(148,175,204,0.1), ${oppGlowColor})`,
              }}
            />

            <div
              className="hero-kite hero-kite--opp"
              style={{
                bottom: `${oppKiteBottomVh}vh`,
                color: oppGlowColor,
              }}
            >
              <div className="kite-tracker-tag kite-tracker-tag--opp">
                <span className="kite-owner">{opponent.name} · </span>
                <span className="kite-alt">{formatAltitude(opponent.altitude)}</span>
              </div>
              <div
                key={opponent.boostEvent ? `opp-dash-${opponent.boostEvent.key}` : 'opp-dash-idle'}
                className={`kite-dash-shell ${
                  opponent.boostEvent?.rarity ? `kite-dash--${opponent.boostEvent.rarity}` : ''
                }`}
              >
                <KiteBoostFx boostEvent={opponent.boostEvent} color={oppGlowColor} />
                <div
                  className="kite-sprite-wrap kite-sprite-wrap--opp"
                  style={{
                    filter: `drop-shadow(0 0 10px ${oppGlowColor}) drop-shadow(0 0 22px ${oppGlowColor})`,
                  }}
                >
                  <svg viewBox="0 0 22 30" width="40" height="52" shapeRendering="crispEdges">
                    <rect x="10" y="1" width="2" height="2" fill="currentColor" />
                    <rect x="8" y="3" width="6" height="2" fill="currentColor" />
                    <rect x="6" y="5" width="10" height="2" fill="currentColor" />
                    <rect x="4" y="7" width="14" height="2" fill="currentColor" />
                    <rect x="2" y="9" width="18" height="2" fill="currentColor" />
                    <rect x="4" y="11" width="14" height="2" fill="currentColor" />
                    <rect x="6" y="13" width="10" height="2" fill="currentColor" />
                    <rect x="8" y="15" width="6" height="2" fill="currentColor" />
                    <rect x="10" y="17" width="2" height="2" fill="currentColor" />
                    <rect x="10" y="3" width="2" height="14" fill="#ffffff" opacity="0.85" />
                    <rect x="4" y="9" width="14" height="2" fill="#ffffff" opacity="0.85" />
                    <rect x="11" y="19" width="2" height="2" fill="#facc15" />
                    <rect x="9" y="21" width="2" height="2" fill="currentColor" opacity="0.85" />
                    <rect x="11" y="23" width="2" height="2" fill="#ffffff" opacity="0.75" />
                    <rect x="9" y="25" width="2" height="2" fill="currentColor" opacity="0.55" />
                    <rect x="11" y="27" width="2" height="2" fill="#facc15" opacity="0.4" />
                  </svg>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Right-edge altitude scale ruler with responsive fill bar & live kite pip(s) */}
      <div className="edge-scale">
        <div className="edge-track-rail">
          <div
            className="edge-progress-fill"
            style={{
              height: `${progress * 100}%`,
              background: `linear-gradient(to top, rgba(125, 211, 252, 0.35), ${glowColor})`,
              boxShadow: `0 0 10px ${glowColor}`,
            }}
          />
        </div>
        {opponent && (
          <div
            className="edge-kite-pip edge-kite-pip--opp"
            title={`${opponent.name}: ${formatAltitude(opponent.altitude)}`}
            style={{
              bottom: `${oppProgress * 100}%`,
              background: oppGlowColor,
              boxShadow: `0 0 8px ${oppGlowColor}`,
            }}
          />
        )}
        <div
          className="edge-kite-pip"
          title={`You: ${formatAltitude(altitude)}`}
          style={{
            bottom: `${progress * 100}%`,
            background: glowColor,
            boxShadow: `0 0 10px ${glowColor}`,
          }}
        />
        <div
          className={`edge-tick edge-tick--apex ${progress >= 0.95 ? 'is-passed' : ''}`}
          style={{ bottom: '100%' }}
        >
          <span>∞</span>
        </div>
        {ALTITUDE_TIERS.map((t) => {
          const active = t.id === tier.id;
          const passed = altitude >= t.min;
          const tickPct = altitudeToProgress(t.min) * 100;
          return (
            <div
              key={t.id}
              className={`edge-tick ${passed ? 'is-passed' : ''} ${active ? 'is-active' : ''}`}
              style={{ bottom: `${tickPct}%` }}
            >
              <span>{t.min >= 1000 ? `${t.min / 1000}km` : `${t.min}m`}</span>
            </div>
          );
        })}
      </div>

      {/* Subtle CRT scanlines (gentler in Sunny Day Mode) */}
      <div className="crt-scanlines" />
    </div>
  );
}
