import { setEasterEggsBank } from '../utils/scoring.js';

let cachedPromise = null;

export function loadPromptBank() {
  if (!cachedPromise) {
    cachedPromise = Promise.all([
      import('./prompts.js'),
      import('./easterEggs.js'),
    ]).then(([promptsMod, eggsMod]) => {
      setEasterEggsBank(eggsMod.PROMPT_EASTER_EGGS);
      return {
        prompts: promptsMod.PROMPTS,
        easterEggs: eggsMod.PROMPT_EASTER_EGGS,
      };
    });
  }
  return cachedPromise;
}

export function prefetchPromptBank() {
  if (cachedPromise) return;
  const run = () => {
    loadPromptBank().catch(() => {
      cachedPromise = null;
    });
  };
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2200 });
  } else {
    setTimeout(run, 900);
  }
}
