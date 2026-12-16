export type AmbientChannelId = 'rain' | 'brown' | 'alpha40' | 'cafe';

export interface AmbientChannelMeta {
  id: AmbientChannelId;
  label: string;
  emoji: string;
  subtitle: string;
}

export const AMBIENT_CHANNELS: AmbientChannelMeta[] = [
  {
    id: 'rain',
    label: 'Mưa rơi',
    emoji: '🌧️',
    subtitle: 'Âm mưa đều dịu nhẹ',
  },
  {
    id: 'brown',
    label: 'Brown Noise',
    emoji: '🌊',
    subtitle: 'Chặn tạp âm · ADHD Focus',
  },
  {
    id: 'alpha40',
    label: 'Sóng Focus 40Hz',
    emoji: '🎧',
    subtitle: 'Sóng nền tăng tỉnh táo',
  },
  {
    id: 'cafe',
    label: 'Quán Cafe êm',
    emoji: '☕',
    subtitle: 'Không gian học ấm áp',
  },
];

interface RunningChannel {
  gain: GainNode;
  stop: () => void;
}

/**
 * Zero-dependency Web Audio API Multi-Layer Ambient Sound Synthesizer.
 * Generates organic Rain, Brown Noise, 40Hz Focus Drone, and Warm Cafe ambience
 * directly in the browser with 0 KB network audio downloads and zero ads.
 */
export class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private channels = new Map<AmbientChannelId, RunningChannel>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, kind: 'pink' | 'brown'): AudioBuffer {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  setChannelVolume(id: AmbientChannelId, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (clamped <= 0.005) {
      this.stopChannel(id);
      return;
    }

    const existing = this.channels.get(id);
    if (existing && this.ctx) {
      existing.gain.gain.setTargetAtTime(clamped * 0.35, this.ctx.currentTime, 0.08);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.setTargetAtTime(clamped * 0.35, ctx.currentTime, 0.12);
    gain.connect(ctx.destination);

    if (id === 'rain' || id === 'brown' || id === 'cafe') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, id === 'brown' ? 'brown' : 'pink');
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      if (id === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 0.55;
      } else if (id === 'brown') {
        filter.type = 'lowpass';
        filter.frequency.value = 260;
      } else {
        filter.type = 'bandpass';
        filter.frequency.value = 520;
        filter.Q.value = 1.1;
      }

      src.connect(filter);
      filter.connect(gain);
      src.start();
      this.channels.set(id, {
        gain,
        stop: () => {
          try {
            src.stop();
            src.disconnect();
            filter.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        },
      });
    } else {
      // Gentle warm 180Hz + 220Hz harmonic drone (40Hz beat difference for focused flow)
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.value = 180;
      oscR.frequency.value = 220;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.16;

      oscL.connect(subGain);
      oscR.connect(subGain);
      subGain.connect(gain);
      oscL.start();
      oscR.start();

      this.channels.set(id, {
        gain,
        stop: () => {
          try {
            oscL.stop();
            oscR.stop();
            oscL.disconnect();
            oscR.disconnect();
            subGain.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        },
      });
    }
  }

  stopChannel(id: AmbientChannelId): void {
    const ch = this.channels.get(id);
    if (ch) {
      ch.stop();
      this.channels.delete(id);
    }
  }

  stopAll(): void {
    for (const id of Array.from(this.channels.keys())) {
      this.stopChannel(id);
    }
  }
}
