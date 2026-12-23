/**
 * Plays a gentle harmonic bell chime using Web Audio API (zero external audio files).
 */
const GARDEN_SFX_MUTE_KEY = 'pathflow_garden_sfx_muted_v1';

export function isGardenSfxMuted(): boolean {
  try {
    return localStorage.getItem(GARDEN_SFX_MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setGardenSfxMuted(muted: boolean): void {
  try {
    localStorage.setItem(GARDEN_SFX_MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

/**
 * Gentle wind-chime + leaf rustle micro-sound when tapping a tree on Living Garden (0KB Web Audio).
 */
export function playLeafRustleSound(): void {
  if (isGardenSfxMuted()) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1046.5];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
    setTimeout(() => void ctx.close().catch(() => {}), 500);
  } catch {
    // ignore audio block
  }
}

/**
 * Soft ascending harmonic ping when a Focus tree levels up (20%, 45%, 75%, 100%).
 */
export function playStageUpChime(): void {
  if (isGardenSfxMuted()) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.055, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.3);
    });
    setTimeout(() => void ctx.close().catch(() => {}), 650);
  } catch {
    // ignore
  }
}

export function playFocusCompleteChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Gentle major triad chime (C5 -> E5 -> G5)
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.14 + 0.9);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.95);
    });
  } catch {
    // Ignore autoplay restriction errors silently
  }
}

export function notifyFocusCompleteBrowser(lessonTitle: string, minutes: number): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification('Hoàn thành phiên tập trung · PathFlow AI', {
      body: `Bạn đã tập trung ${minutes} phút cho "${lessonTitle}". Hãy đứng dậy nghỉ giải lao 5–20 phút nhé!`,
      icon: '/icon.svg',
    });
  }
}
