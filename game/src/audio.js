// Tiny WebAudio sound bank: every noise is an oscillator, no audio files.
// The context only starts after the player's first key press or click.

export function createSoundBank() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (ctx || muted) return ctx;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) ctx = new AudioCtor();
    return ctx;
  }

  function tone(freq, seconds, type, gainValue, slideTo) {
    if (muted) return;
    const audio = ensureContext();
    if (!audio) return;
    if (audio.state === "suspended") audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(gainValue || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() { ensureContext(); },
    step() { tone(210 + Math.random() * 40, 0.05, "triangle", 0.025); },
    bumpWall() { tone(95, 0.09, "square", 0.045, 70); },
    deadEnd() { tone(220, 0.16, "sine", 0.07, 146); },
    collectFirefly() { tone(880, 0.14, "sine", 0.07, 1318); },
    collectKey() { tone(659, 0.12, "triangle", 0.08); setTimeout(() => tone(988, 0.18, "triangle", 0.08), 90); },
    openDoor() { tone(174, 0.3, "sawtooth", 0.04, 349); },
    springTrap() { tone(1200, 0.18, "square", 0.05, 300); },
    usePortal() { tone(392, 0.28, "sine", 0.08, 1174); },
    breakWall() { tone(140, 0.22, "square", 0.09, 60); },
    hintThread() { tone(523, 0.2, "sine", 0.06, 784); },
    finishLevel() {
      [523, 659, 784, 1046].forEach((freq, i) =>
        setTimeout(() => tone(freq, 0.32, "triangle", 0.09), i * 130));
    },
  };
}
