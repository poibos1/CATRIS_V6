import * as Tone from 'tone';

class AudioService {
  private masterVol: Tone.Volume;
  private reverb: Tone.Reverb;
  private sfxBus: Tone.Volume;
  private melSynth: Tone.Synth;
  private bassSynth: Tone.Synth;
  private arpSynth: Tone.Synth;
  private bgmPlayers: Tone.Player[] = [];
  private currentBgmIndex = 0;
  private endingBgmPlayer: Tone.Player | null = null;
  private bgmRunning = false;
  private audioReady = false;

  constructor() {
    this.masterVol = new Tone.Volume(-6).toDestination();
    this.reverb = new Tone.Reverb({ decay: 1.2, wet: 0.18 }).connect(this.masterVol);
    this.sfxBus = new Tone.Volume(-2).toDestination();

    this.melSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.1, sustain: 0.6, release: 0.3 },
      volume: -8
    }).connect(this.reverb);

    this.bassSynth = new Tone.Synth({
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.2 },
      volume: -14
    }).connect(this.masterVol);

    this.arpSynth = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.005, decay: 0.08, sustain: 0.2, release: 0.1 },
      volume: -18
    }).connect(this.reverb);

    // Initialize BGM Players
    const bgmUrls = [
      '/audio/bgm_v02.mp3',
      '/audio/bgm_v03.mp3',
      '/audio/bgm_v04.mp3',
      '/audio/bgm.mp3'
    ];

    bgmUrls.forEach((url, index) => {
      const player = new Tone.Player({
        url,
        loop: false,
        autostart: false,
        volume: -12,
        fadeIn: 1,
        fadeOut: 1,
        onstop: () => {
          // If BGM is still supposed to be running and this track finished naturally
          if (this.bgmRunning && this.currentBgmIndex === index) {
            this.playNextBGM();
          }
        }
      }).connect(this.masterVol);
      this.bgmPlayers.push(player);
    });

    // Initialize Ending BGM Player
    this.endingBgmPlayer = new Tone.Player({
      url: '/audio/bgm_ending.mp3',
      loop: true,
      autostart: false,
      volume: -8,
      fadeIn: 2,
      fadeOut: 2
    }).connect(this.masterVol);
  }

  private playNextBGM() {
    if (!this.audioReady || !this.bgmRunning) return;
    this.currentBgmIndex = (this.currentBgmIndex + 1) % this.bgmPlayers.length;
    this.bgmPlayers[this.currentBgmIndex].start();
  }

  async init() {
    if (this.audioReady) return;
    await Tone.start();
    await Tone.loaded(); // Wait for all buffers to load
    this.audioReady = true;
  }

  startBGM() {
    if (this.bgmRunning || !this.audioReady || this.bgmPlayers.length === 0) return;
    try {
      this.bgmRunning = true;
      this.bgmPlayers[this.currentBgmIndex].start();
    } catch (e) {
      console.error("Failed to start BGM:", e);
    }
  }

  stopBGM() {
    this.bgmRunning = false;
    this.bgmPlayers.forEach(p => p.stop());
  }

  pauseBGM() {
    this.bgmPlayers[this.currentBgmIndex].stop(); // Tone.Player doesn't have a simple pause that works with start() easily without state management
    this.bgmRunning = false;
  }

  resumeBGM() {
    this.startBGM();
  }

  toggleBGM(on: boolean) {
    this.masterVol.mute = !on;
  }

  toggleSFX(on: boolean) {
    this.sfxBus.mute = !on;
  }

  setBGMVolume(val: number) {
    // No longer used for variable volume, just ensures it's at default
    this.masterVol.volume.value = -6;
  }

  setSFXVolume(val: number) {
    // No longer used for variable volume, just ensures it's at default
    this.sfxBus.volume.value = -2;
  }

  private sfx(opts: any, note: string, dur: string, vol = -10) {
    if (!this.audioReady) return;
    try {
      const s = new Tone.Synth({ ...opts, volume: vol }).connect(this.sfxBus);
      s.triggerAttackRelease(note, dur);
      setTimeout(() => s.dispose(), 1400);
    } catch (e) {}
  }

  playLand() {
    if (!this.audioReady) return;
    // Paw sound - soft thud
    try {
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.05,
        octaves: 2,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.1 },
        volume: -20
      }).connect(this.sfxBus);
      s.triggerAttackRelease('G1', '32n');
      setTimeout(() => s.dispose(), 400);
    } catch (e) {}
  }

  playMeow(type: 'short' | 'happy' | 'sad' | 'long' | 'surprised' = 'short') {
    if (!this.audioReady) return;
    try {
      const synth = new Tone.FMSynth({
        harmonicity: 3,
        modulationIndex: 10,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.5 },
        modulation: { type: 'triangle' },
        modulationEnvelope: { attack: 0.01, decay: 0.2, sustain: 0, release: 0.5 },
        volume: -12
      }).connect(this.sfxBus);

      const now = Tone.now();
      if (type === 'short') {
        synth.frequency.setValueAtTime('G4', now);
        synth.frequency.exponentialRampToValueAtTime('C5', now + 0.1);
        synth.triggerAttackRelease('G4', '16n', now);
      } else if (type === 'happy') {
        synth.frequency.setValueAtTime('C5', now);
        synth.frequency.exponentialRampToValueAtTime('G5', now + 0.15);
        synth.frequency.exponentialRampToValueAtTime('E5', now + 0.3);
        synth.triggerAttackRelease('C5', '8n', now);
      } else if (type === 'sad') {
        synth.frequency.setValueAtTime('E4', now);
        synth.frequency.exponentialRampToValueAtTime('C4', now + 0.4);
        synth.triggerAttackRelease('E4', '4n', now);
      } else if (type === 'long') {
        synth.frequency.setValueAtTime('G4', now);
        synth.frequency.exponentialRampToValueAtTime('D5', now + 0.2);
        synth.frequency.exponentialRampToValueAtTime('C5', now + 0.5);
        synth.triggerAttackRelease('G4', '2n', now);
      } else if (type === 'surprised') {
        synth.frequency.setValueAtTime('C5', now);
        synth.frequency.exponentialRampToValueAtTime('C6', now + 0.05);
        synth.frequency.exponentialRampToValueAtTime('G5', now + 0.2);
        synth.triggerAttackRelease('C5', '16n', now);
      }
      setTimeout(() => synth.dispose(), 1000);
    } catch (e) {}
  }

  playMove() {
    this.sfx({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.03 } }, 'G4', '32n', -22);
  }

  playRotate() {
    this.sfx({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.03 } }, 'C5', '32n', -20);
  }

  playHardDrop() {
    this.sfx({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.08 } }, 'A3', '16n', -14);
  }

  playClear(n: number) {
    ['C5', 'E5', 'G5', 'C6'].slice(0, n).forEach((note, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.25, sustain: 0.1, release: 0.3 } }, note, '8n', -10), i * 80);
    });
  }

  playTetris() {
    ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.01, decay: 0.15, sustain: 0.5, release: 0.4 } }, n, '8n', -8), i * 60);
    });
  }

  playTSpin() {
    ['G4', 'B4', 'D5', 'F5', 'A5'].forEach((n, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'triangle' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.4 } }, n, '8n', -8), i * 70);
    });
  }

  playPerfect() {
    ['C5', 'E5', 'G5', 'B5', 'E6', 'G6', 'B6', 'C7'].forEach((n, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.3, sustain: 0.2, release: 0.6 } }, n, '8n', -6), i * 55);
    });
  }

  playCombo(c: number) {
    const notes = ['C5', 'E5', 'G5', 'A5', 'C6'];
    this.sfx({ oscillator: { type: 'triangle' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.3 } }, notes[Math.min(c - 2, 4)], '8n', -10);
  }

  playLevelUp() {
    ['C4', 'E4', 'G4', 'C5'].forEach((n, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'triangle' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.4 } }, n, '8n', -8), i * 90);
    });
  }

  playNewRecord() {
    ['E4', 'G4', 'B4', 'E5', 'G5', 'B5', 'E6'].forEach((n, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 0.3, sustain: 0.2, release: 0.5 } }, n, '8n', -6), i * 70);
    });
  }

  playGameOver() {
    ['C4', 'B3', 'Bb3', 'A3', 'Ab3', 'G3', 'F#3', 'F3'].forEach((n, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.02, decay: 0.3, sustain: 0.2, release: 0.5 } }, n, '8n', -10), i * 100);
    });
  }

  playFanfare() {
    if (!this.audioReady) return;
    const notes = ['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6'];
    notes.forEach((note, i) => {
      setTimeout(() => this.sfx({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.5 } }, note, '4n', -6), i * 150);
    });
  }

  playTypewriter() {
    if (!this.audioReady) return;
    this.sfx({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.01, sustain: 0, release: 0.01 } }, 'C6', '64n', -20);
  }

  playEndingBGM() {
    if (!this.audioReady || !this.endingBgmPlayer) return;
    if (this.endingBgmPlayer.state !== 'started') {
      this.endingBgmPlayer.start();
    }
  }

  stopEndingBGM() {
    if (this.endingBgmPlayer && this.endingBgmPlayer.state === 'started') {
      this.endingBgmPlayer.stop();
    }
  }
}

export const audioService = new AudioService();
