export type AmbientChannelId = 'rain' | 'brown' | 'alpha40' | 'cafe';
export type ExtendedAmbientChannelId = AmbientChannelId | 'library' | 'snow';

export interface AmbientChannelMeta {
  id: AmbientChannelId;
  label: string;
  emoji: string;
  subtitle: string;
}

export const AMBIENT_CHANNELS: AmbientChannelMeta[] = [
  {
    id: 'rain',
    label: 'Mưa rơi êm dịu',
    emoji: '🌧️',
    subtitle: 'Tiếng mưa bên cửa sổ lọc trầm ấm, không rè tai',
  },
  {
    id: 'brown',
    label: 'Sóng biển & Gió nhẹ',
    emoji: '🌊',
    subtitle: 'Nhịp sóng êm 10 giây tự nhiên, dễ tập trung',
  },
  {
    id: 'alpha40',
    label: 'Piano Lo-fi ấm áp',
    emoji: '🎹',
    subtitle: 'Hợp âm Piano nhẹ nhàng (Fmaj7–Cmaj7) chạy offline',
  },
  {
    id: 'cafe',
    label: 'Đàn Kalimba & Đêm êm',
    emoji: '🔔',
    subtitle: 'Âm nền dịu sâu kèm tiếng chuông gỗ thư giãn',
  },
];

interface RunningChannel {
  gain: GainNode;
  maxGain: number;
  stop: () => void;
}

// Dreamy Lo-fi Study Piano chord progression (Hz): Fmaj7 -> Em7 -> Dm9 -> Cmaj7
const LOFI_PIANO_CHORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63], // F3, A3, C4, E4 (Fmaj7)
  [164.81, 246.94, 293.66, 392.0], // E3, B3, D4, G4 (Em7)
  [146.83, 220.0, 261.63, 329.63], // D3, A3, C4, E4 (Dm9)
  [130.81, 196.0, 246.94, 329.63], // C3, G3, B3, E4 (Cmaj7)
];

// Gentle C-major pentatonic Kalimba chime notes (Hz)
const KALIMBA_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/**
 * Spa-grade Zero-Dependency Web Audio API Focus Soundscape Synthesizer.
 * Uses warm dual-cascaded low-pass filtering, natural tidal LFO modulation,
 * and generative Felt Piano / Kalimba harmonics — zero harsh white static or humming drones.
 */
export class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private channels = new Map<ExtendedAmbientChannelId, RunningChannel>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private createVelvetNoiseBuffer(ctx: AudioContext, kind: 'pink' | 'brown'): AudioBuffer {
    const length = ctx.sampleRate * 6; // 6-second seamless stereo loop
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (kind === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.018 * white) / 1.018;
          data[i] = lastOut * 2.4;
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
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.036;
          b6 = white * 0.115926;
        }
      }

      // Smooth 0.15s crossfade at loop seam so zero click is ever audible
      const fadeSamples = Math.floor(ctx.sampleRate * 0.15);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
      }
    }
    return buffer;
  }

  setChannelVolume(id: ExtendedAmbientChannelId, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (clamped <= 0.005) {
      this.stopChannel(id);
      return;
    }

    const existing = this.channels.get(id);
    if (existing && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      existing.gain.gain.setTargetAtTime(
        clamped * existing.maxGain,
        this.ctx.currentTime,
        0.12
      );
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const maxGain = id === 'alpha40' ? 0.38 : id === 'cafe' ? 0.28 : 0.3;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0005, ctx.currentTime);
    masterGain.gain.setTargetAtTime(clamped * maxGain, ctx.currentTime, 0.2);
    masterGain.connect(ctx.destination);

    if (id === 'rain') {
      // Velvet Rain: stereo pink noise -> gentle highpass (140Hz) -> warm lowpass (680Hz) + slow breeze LFO
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 140;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      lp.Q.value = 0.45;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07; // 14s gentle breeze modulation
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(masterGain);
      src.start();
      lfo.start();

      this.channels.set(id, {
        gain: masterGain,
        maxGain,
        stop: () => {
          try {
            src.stop();
            lfo.stop();
            src.disconnect();
            hp.disconnect();
            lp.disconnect();
            lfo.disconnect();
            lfoGain.disconnect();
            masterGain.disconnect();
          } catch {
            // ignore
          }
        },
      });
      return;
    }

    if (id === 'brown') {
      // Breathing Ocean Waves: deep velvet brown noise modulated by 10-second gentle tide LFO
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoiseBuffer(ctx, 'brown');
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 250;
      lp.Q.value = 0.5;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.62;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.1; // 10-second organic ocean breath
      const lfoAmp = ctx.createGain();
      lfoAmp.gain.value = 0.28;
      const lfoFreq = ctx.createGain();
      lfoFreq.gain.value = 110;

      lfo.connect(lfoAmp);
      lfoAmp.connect(waveGain.gain);
      lfo.connect(lfoFreq);
      lfoFreq.connect(lp.frequency);

      src.connect(lp);
      lp.connect(waveGain);
      waveGain.connect(masterGain);
      src.start();
      lfo.start();

      this.channels.set(id, {
        gain: masterGain,
        maxGain,
        stop: () => {
          try {
            src.stop();
            lfo.stop();
            src.disconnect();
            lp.disconnect();
            waveGain.disconnect();
            lfo.disconnect();
            lfoAmp.disconnect();
            lfoFreq.disconnect();
            masterGain.disconnect();
          } catch {
            // ignore
          }
        },
      });
      return;
    }

    if (id === 'alpha40') {
      // Warm Felt Lo-fi Study Piano Chord Progression with gentle feedback reverb (zero buzzing!)
      const warmFilter = ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 920;
      warmFilter.Q.value = 0.6;

      // Soft studio delay echo for lush felt-piano room ambiance
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.28;
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.24;

      warmFilter.connect(masterGain);
      warmFilter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wetGain);
      wetGain.connect(masterGain);

      let chordIdx = 0;
      const activeOscs = new Set<OscillatorNode>();

      const playChord = () => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const notes = LOFI_PIANO_CHORDS[chordIdx % LOFI_PIANO_CHORDS.length];
        chordIdx += 1;

        notes.forEach((freq, nIdx) => {
          const onset = now + nIdx * 0.085; // Soft human arpeggio strum
          const osc = ctx.createOscillator();
          const noteGain = ctx.createGain();
          osc.type = nIdx === 0 ? 'sine' : 'triangle';
          // Slight warm detune for authentic Rhodes / Lo-fi character
          osc.frequency.setValueAtTime(freq * (1 + (nIdx - 1.5) * 0.0012), onset);

          noteGain.gain.setValueAtTime(0.0001, onset);
          noteGain.gain.linearRampToValueAtTime(nIdx === 0 ? 0.2 : 0.12, onset + 0.14);
          noteGain.gain.exponentialRampToValueAtTime(0.0008, onset + 3.9);

          osc.connect(noteGain);
          noteGain.connect(warmFilter);
          osc.start(onset);
          osc.stop(onset + 4.0);
          activeOscs.add(osc);
          osc.onended = () => {
            activeOscs.delete(osc);
            try {
              osc.disconnect();
              noteGain.disconnect();
            } catch {
              // ignore
            }
          };
        });
      };

      playChord();
      const timer = setInterval(playChord, 4200);

      this.channels.set(id, {
        gain: masterGain,
        maxGain,
        stop: () => {
          clearInterval(timer);
          for (const osc of activeOscs) {
            try {
              osc.stop();
              osc.disconnect();
            } catch {
              // ignore
            }
          }
          activeOscs.clear();
          try {
            warmFilter.disconnect();
            delay.disconnect();
            feedback.disconnect();
            wetGain.disconnect();
            masterGain.disconnect();
          } catch {
            // ignore
          }
        },
      });
      return;
    }

    // 'library': Quiet night library room tone + occasional soft paper-turn/pen-rustle burst
    if (id === 'library') {
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoiseBuffer(ctx, 'brown');
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 190;

      const roomGain = ctx.createGain();
      roomGain.gain.value = 0.45;
      src.connect(lp);
      lp.connect(roomGain);
      roomGain.connect(masterGain);
      src.start();

      const activeRustles = new Set<AudioBufferSourceNode>();
      const playPageRustle = () => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const dur = 0.22;
        const len = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.sin((i / len) * Math.PI);
          ch[i] = (Math.random() * 2 - 1) * env * 0.18;
        }
        const rustle = ctx.createBufferSource();
        rustle.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1350;
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18, now);
        rustle.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        rustle.start(now);
        activeRustles.add(rustle);
        rustle.onended = () => {
          activeRustles.delete(rustle);
          try {
            rustle.disconnect();
            bp.disconnect();
            g.disconnect();
          } catch {
            // ignore
          }
        };
      };
      const timer = setInterval(playPageRustle, 9500);

      this.channels.set(id, {
        gain: masterGain,
        maxGain,
        stop: () => {
          clearInterval(timer);
          for (const r of activeRustles) {
            try {
              r.stop();
              r.disconnect();
            } catch {
              // ignore
            }
          }
          activeRustles.clear();
          try {
            src.stop();
            src.disconnect();
            lp.disconnect();
            roomGain.disconnect();
            masterGain.disconnect();
          } catch {
            // ignore
          }
        },
      });
      return;
    }

    // 'snow': Soft winter wind (bandpassed pink noise + slow gust LFO) + gentle warm hearth crackle
    if (id === 'snow') {
      const src = ctx.createBufferSource();
      src.buffer = this.createVelvetNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 360;
      bp.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.06;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 120;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      src.connect(bp);
      bp.connect(masterGain);
      src.start();
      lfo.start();

      const activeCrackles = new Set<AudioBufferSourceNode>();
      const playHearthPop = () => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const len = Math.floor(ctx.sampleRate * 0.045);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const decay = Math.exp((-i / len) * 6);
          ch[i] = (Math.random() * 2 - 1) * decay * 0.35;
        }
        const pop = ctx.createBufferSource();
        pop.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 950;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22, now);
        pop.connect(hp);
        hp.connect(g);
        g.connect(masterGain);
        pop.start(now);
        activeCrackles.add(pop);
        pop.onended = () => {
          activeCrackles.delete(pop);
          try {
            pop.disconnect();
            hp.disconnect();
            g.disconnect();
          } catch {
            // ignore
          }
        };
      };
      const timer = setInterval(playHearthPop, 2400);

      this.channels.set(id, {
        gain: masterGain,
        maxGain,
        stop: () => {
          clearInterval(timer);
          for (const c of activeCrackles) {
            try {
              c.stop();
              c.disconnect();
            } catch {
              // ignore
            }
          }
          activeCrackles.clear();
          try {
            src.stop();
            lfo.stop();
            src.disconnect();
            lfo.disconnect();
            lfoGain.disconnect();
            bp.disconnect();
            masterGain.disconnect();
          } catch {
            // ignore
          }
        },
      });
      return;
    }

    // 'cafe': Calm Evening Pad + Gentle Kalimba Pentatonic Chimes
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1100;
    padFilter.connect(masterGain);

    const padFreqs = [130.81, 196.0, 261.63]; // Warm C3-G3-C4 open fifth pad
    const padOscs: OscillatorNode[] = [];
    const padGain = ctx.createGain();
    padGain.gain.value = 0.09;
    padGain.connect(padFilter);

    padFreqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * (1 + idx * 0.001);
      o.connect(padGain);
      o.start();
      padOscs.push(o);
    });

    const chimeOscs = new Set<OscillatorNode>();
    let step = 0;
    const playKalimba = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = KALIMBA_NOTES[(step * 2 + (step % 3)) % KALIMBA_NOTES.length];
      step += 1;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 2.4);

      osc.connect(g);
      g.connect(padFilter);
      osc.start(now);
      osc.stop(now + 2.5);
      chimeOscs.add(osc);
      osc.onended = () => {
        chimeOscs.delete(osc);
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
    };

    playKalimba();
    const timer = setInterval(playKalimba, 3400);

    this.channels.set(id, {
      gain: masterGain,
      maxGain,
      stop: () => {
        clearInterval(timer);
        for (const o of padOscs) {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore
          }
        }
        for (const o of chimeOscs) {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore
          }
        }
        chimeOscs.clear();
        try {
          padGain.disconnect();
          padFilter.disconnect();
          masterGain.disconnect();
        } catch {
          // ignore
        }
      },
    });
  }

  stopChannel(id: ExtendedAmbientChannelId): void {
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

  dispose(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}
