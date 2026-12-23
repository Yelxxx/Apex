let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'square', delay = 0, gainVal = 0.08) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(gainVal, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export function playSfx(kind, muted) {
  if (muted) return;
  switch (kind) {
    case 'click':
      playTone(520, 0.05, 'square', 0, 0.05);
      break;
    case 'miss':
      playTone(220, 0.12, 'sawtooth', 0, 0.07);
      playTone(150, 0.18, 'sawtooth', 0.1, 0.07);
      break;
    case 'common':
    case 'uncommon':
      playTone(440, 0.08, 'square', 0, 0.06);
      playTone(554, 0.1, 'square', 0.07, 0.06);
      break;
    case 'rare':
      playTone(523, 0.08, 'square', 0, 0.07);
      playTone(659, 0.08, 'square', 0.07, 0.07);
      playTone(784, 0.14, 'square', 0.14, 0.07);
      break;
    case 'epic':
    case 'mythic':
      playTone(523, 0.07, 'square', 0, 0.07);
      playTone(659, 0.07, 'square', 0.06, 0.07);
      playTone(784, 0.07, 'square', 0.12, 0.07);
      playTone(1046, 0.22, 'square', 0.18, 0.08);
      break;
    case 'easter':
      // Retro secret discovery fanfare!
      playTone(587, 0.06, 'square', 0, 0.07);
      playTone(740, 0.06, 'square', 0.06, 0.07);
      playTone(880, 0.06, 'square', 0.12, 0.07);
      playTone(1175, 0.08, 'square', 0.18, 0.07);
      playTone(1480, 0.24, 'triangle', 0.26, 0.09);
      break;
    case 'finish':
      playTone(392, 0.09, 'square', 0, 0.07);
      playTone(523, 0.09, 'square', 0.09, 0.07);
      playTone(659, 0.09, 'square', 0.18, 0.07);
      playTone(784, 0.25, 'square', 0.27, 0.08);
      break;
    default:
      break;
  }
}
