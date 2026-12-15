/**
 * Plays a gentle harmonic bell chime using Web Audio API (zero external audio files).
 */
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
