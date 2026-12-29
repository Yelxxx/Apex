import { ALTITUDE_TIERS, RARITY_CONFIG } from '../data/config.js';

let activeEasterEggs = {};

export function setEasterEggsBank(eggsMap) {
  if (eggsMap && typeof eggsMap === 'object') {
    activeEasterEggs = eggsMap;
  }
}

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

export function evaluateAnswer(rawInput, promptObj, easterEggsMap = null) {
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
  const eggsSource = easterEggsMap || activeEasterEggs;
  const eggs = eggsSource[promptObj.id] || [];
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

const SHUFFLE_BAG_KEY = 'apex_shuffle_bag_v1';
const MEMORY_BAGS = {};

function randomFloat() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
  } catch {
    // fallback to Math.random
  }
  return Math.random();
}

function secureShuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(randomFloat() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getThemeGroup(prompt) {
  const id = prompt?.id || '';
  if (id.startsWith('gen-color-') || id === 'gen-things-yellow' || id === 'gen-colors') {
    return 'color';
  }
  if (id.startsWith('gen-shape-') || id === 'gen-things-round' || id === 'gen-geometry-shapes') {
    return 'shape';
  }
  if (
    id === 'gen-places-europe' ||
    id === 'gen-countries-americas-africa' ||
    id === 'gen-countries-asia' ||
    id === 'gen-world-countries' ||
    id === 'gen-un-members'
  ) {
    return 'country';
  }
  if (
    id === 'gen-things-cold' ||
    id === 'gen-things-hot' ||
    id === 'gen-things-loud' ||
    id === 'gen-things-sticky' ||
    id === 'gen-things-fast' ||
    id === 'gen-things-soft' ||
    id === 'gen-things-sharp'
  ) {
    return 'attribute';
  }
  return null;
}

function loadBags() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(SHUFFLE_BAG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...MEMORY_BAGS };
}

function saveBags(bags) {
  Object.assign(MEMORY_BAGS, bags);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SHUFFLE_BAG_KEY, JSON.stringify(bags));
    }
  } catch {
    // ignore storage errors
  }
}

export function pickPrompts(allPrompts, count, pack = 'ph') {
  const filtered =
    pack === 'all'
      ? allPrompts
      : allPrompts.filter((p) => (p.pack || 'ph') === pack);

  const targetCount = Math.min(count, filtered.length);
  if (targetCount <= 0) return [];

  const promptMap = new Map(filtered.map((p) => [p.id, p]));
  const allIds = filtered.map((p) => p.id);
  const validSet = new Set(allIds);

  const bags = loadBags();
  const packBag = bags[pack] || { remaining: [], seen: [] };

  // Prune any obsolete IDs and seamlessly fold in any newly deployed prompts
  let remaining = (Array.isArray(packBag.remaining) ? packBag.remaining : []).filter((id) =>
    validSet.has(id)
  );
  let seen = (Array.isArray(packBag.seen) ? packBag.seen : []).filter(
    (id) => validSet.has(id) && !remaining.includes(id)
  );

  const knownSet = new Set([...remaining, ...seen]);
  const brandNewIds = allIds.filter((id) => !knownSet.has(id));
  if (brandNewIds.length > 0) {
    remaining = secureShuffle([...remaining, ...brandNewIds]);
  }

  // First time ever (or empty bag): fill with a freshly shuffled full deck
  if (remaining.length === 0) {
    remaining = secureShuffle(allIds);
    seen = [];
  }

  const picked = [];
  const pickedIdSet = new Set();
  const usedGroups = new Set();

  const drawFromRemaining = (enforceThemeDiversity) => {
    const nextRemaining = [];
    for (const id of remaining) {
      if (picked.length >= targetCount) {
        nextRemaining.push(id);
        continue;
      }
      if (pickedIdSet.has(id)) continue;

      const promptObj = promptMap.get(id);
      const group = getThemeGroup(promptObj);
      if (enforceThemeDiversity && group && usedGroups.has(group)) {
        // Keep it in the bag for a future match so this game stays varied!
        nextRemaining.push(id);
        continue;
      }

      picked.push(promptObj);
      pickedIdSet.add(id);
      if (group) usedGroups.add(group);
    }
    remaining = nextRemaining;
  };

  // Pass 1: Draw from current bag while avoiding same-theme clusters in one match
  drawFromRemaining(true);

  // If the current bag didn't have enough left, refill & reshuffle a fresh cycle!
  if (picked.length < targetCount) {
    // Keep the last batch of seen prompts away from the very front of the new cycle
    const recentCooldown = new Set(seen.slice(-Math.min(15, Math.floor(allIds.length / 3))));
    const freshPool = allIds.filter((id) => !pickedIdSet.has(id) && !remaining.includes(id));
    const frontPool = secureShuffle(freshPool.filter((id) => !recentCooldown.has(id)));
    const backPool = secureShuffle(freshPool.filter((id) => recentCooldown.has(id)));

    remaining = [...remaining, ...frontPool, ...backPool];
    seen = [];

    // Pass 2: Draw remaining slots with theme diversity
    drawFromRemaining(true);

    // Pass 3 (safety fallback): Relax theme diversity if still short
    if (picked.length < targetCount) {
      drawFromRemaining(false);
    }
  }

  // Update seen list & persist bag per category pack
  const nextSeen = [...seen, ...picked.map((p) => p.id)];
  bags[pack] = { remaining, seen: nextSeen };
  saveBags(bags);

  // Shuffle final hand so even cross-cycle draws have unpredictable round order
  return secureShuffle(picked);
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
