import { ALTITUDE_TIERS, RARITY_CONFIG } from '../data/prompts.js';
import { PROMPT_EASTER_EGGS } from '../data/easterEggs.js';

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the|a|an|ang|ng|sa)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

export function evaluateAnswer(rawInput, promptObj) {
  const input = normalizeText(rawInput);
  if (!input) {
    return {
      matched: false,
      rarity: 'miss',
      altitude: 0,
      percent: null,
      matchedLabel: null,
      rawInput,
    };
  }

  // 1. Check secret Easter Eggs for this prompt first!
  const eggs = PROMPT_EASTER_EGGS[promptObj.id] || [];
  for (const egg of eggs) {
    const eggCandidates = [egg.label, ...(egg.aliases || [])].map(normalizeText);
    for (const cand of eggCandidates) {
      if (!cand) continue;
      if (cand === input) {
        return {
          matched: true,
          isEasterEgg: true,
          rarity: 'easter',
          altitude: egg.altitude || 30000,
          percent: 0.1,
          matchedLabel: egg.label,
          quip: egg.quip || 'Secret out-of-the-box answer unlocked!',
          rawInput,
        };
      }
      // Allow 1-char typo only on longer easter egg phrases (>= 6 chars) so short words like "me" stay exact
      if (cand.length >= 6 && levenshtein(input, cand) <= 1) {
        return {
          matched: true,
          isEasterEgg: true,
          rarity: 'easter',
          altitude: egg.altitude || 30000,
          percent: 0.1,
          matchedLabel: egg.label,
          quip: egg.quip || 'Secret out-of-the-box answer unlocked!',
          rawInput,
        };
      }
    }
  }

  let bestMatch = null;
  let bestScore = Infinity;

  for (const ans of promptObj.answers) {
    const candidates = [ans.label, ...(ans.aliases || [])].map(normalizeText);
    for (const cand of candidates) {
      if (!cand) continue;
      if (cand === input) {
        bestMatch = ans;
        bestScore = 0;
        break;
      }
      const dist = levenshtein(input, cand);
      const maxAllowed = cand.length <= 4 ? 1 : cand.length <= 8 ? 2 : 3;
      if (dist <= maxAllowed && dist < bestScore) {
        bestMatch = ans;
        bestScore = dist;
      }
    }
    if (bestScore === 0) break;
  }

  if (!bestMatch) {
    return {
      matched: false,
      rarity: 'miss',
      altitude: 0,
      percent: null,
      matchedLabel: null,
      rawInput,
    };
  }

  return {
    matched: true,
    rarity: bestMatch.rarity,
    altitude: bestMatch.altitude,
    percent: bestMatch.percent,
    matchedLabel: bestMatch.label,
    rawInput,
  };
}

export function findCloseSuggestion(rawInput, promptObj) {
  if (!promptObj || !rawInput) return null;
  const input = normalizeText(rawInput);
  // Security rule: TAB suggestion ONLY appears when at least the first 3 letters match as an exact prefix!
  if (input.length < 3) return null;

  let bestLabel = null;
  let bestRank = Infinity;

  for (const ans of promptObj.answers) {
    const labelNorm = normalizeText(ans.label);
    // If user already typed the exact canonical label, no suggestion needed
    if (labelNorm === input) return null;

    const candidates = [ans.label, ...(ans.aliases || [])].map(normalizeText);
    for (const cand of candidates) {
      if (!cand || cand.length < 3) continue;

      // Exact prefix match of the first 3+ letters only (no fuzzy fishing or substring leaks!)
      if (cand.startsWith(input)) {
        // Prefer canonical label prefix over alias prefix, and shorter exact completions first
        const isCanonical = cand === labelNorm;
        const rank = (isCanonical ? 0 : 1) + (cand.length - input.length) * 0.01;
        if (rank < bestRank) {
          bestRank = rank;
          bestLabel = ans.label;
        }
      }
    }
  }

  return bestLabel;
}

export function getTierForAltitude(altitude) {
  for (const tier of ALTITUDE_TIERS) {
    if (altitude >= tier.min && altitude < tier.max) {
      return tier;
    }
  }
  return ALTITUDE_TIERS[ALTITUDE_TIERS.length - 1];
}

export function formatAltitude(meters) {
  if (meters >= 1000) {
    const km = meters / 1000;
    return `${km >= 100 ? Math.round(km).toLocaleString() : km.toFixed(1)} km`;
  }
  return `${Math.round(meters).toLocaleString()} m`;
}

export function pickPrompts(allPrompts, count, pack = 'ph') {
  const filtered =
    pack === 'all'
      ? allPrompts
      : allPrompts.filter((p) => (p.pack || 'ph') === pack);
  const copy = [...filtered];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function buildShareText({ roundsCount, totalAltitude, results, pack = 'ph' }) {
  const tier = getTierForAltitude(totalAltitude);
  const packLabel = pack === 'general' ? 'GENERAL' : pack === 'all' ? 'MIXED' : 'PH';
  const stack = results
    .map((r, i) => {
      const cfg = RARITY_CONFIG[r.rarity] || RARITY_CONFIG.miss;
      const gain = r.altitude > 0 ? `+${formatAltitude(r.altitude)}` : '0 m';
      return `${cfg.emoji} R${i + 1}: ${cfg.label} (${gain})`;
    })
    .join('\n');

  return [
    `▲ APEX TRIVIA · ${packLabel} (${roundsCount} ROUNDS)`,
    `${tier.emoji} ${tier.name} — ${formatAltitude(totalAltitude)}`,
    '',
    stack,
    '',
    'Can you fly higher? 🪁',
  ].join('\n');
}
