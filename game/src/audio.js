// Sprout & Seasons — all sound is synthesised with WebAudio, no audio files.
// A tiny synth: short blips for actions, a soft pentatonic loop for music.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (!this.context) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.context = new AC();
    }
    if (this.context.state === 'suspended') void this.context.resume();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopMusic();
    else this.startMusic();
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (this.muted || !this.ensure()) return;
    const ctx = this.context;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  plant() { this.tone(180, 0.12, 'sine', 0.25, 0, 90); this.tone(320, 0.08, 'triangle', 0.12, 0.02); }
  water() { this.tone(900, 0.18, 'sine', 0.08, 0, 420); this.tone(700, 0.16, 'sine', 0.06, 0.09, 380); }
  harvest() { this.tone(523, 0.1, 'triangle', 0.2); this.tone(659, 0.1, 'triangle', 0.2, 0.07); this.tone(784, 0.16, 'triangle', 0.22, 0.14); }
  coin() { this.tone(988, 0.09, 'sine', 0.16); this.tone(1319, 0.14, 'sine', 0.14, 0.06); }
  buy() { this.tone(440, 0.09, 'triangle', 0.18); this.tone(587, 0.12, 'triangle', 0.18, 0.06); }
  error() { this.tone(140, 0.16, 'sawtooth', 0.1, 0, 110); }
  pest() { this.tone(220, 0.1, 'square', 0.07, 0, 330); this.tone(220, 0.1, 'square', 0.07, 0.12, 180); }
  shoo() { this.tone(660, 0.08, 'triangle', 0.15, 0, 990); }
  dayEnd() { this.tone(392, 0.12, 'triangle', 0.16); this.tone(523, 0.18, 'triangle', 0.16, 0.1); }
  ready() { this.tone(784, 0.1, 'sine', 0.14); this.tone(1047, 0.18, 'sine', 0.14, 0.08); }
  season() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, i * 0.09)); }
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.18, i * 0.11)); }

  startMusic() {
    if (this.muted || this.musicTimer || !this.ensure()) return;
    // Gentle C-major pentatonic loop, one soft note every 420 ms.
    const scale = [262, 294, 330, 392, 440, 523, 587, 659];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 3, 2];
    this.musicTimer = window.setInterval(() => {
      const note = scale[pattern[this.musicStep % pattern.length]];
      this.tone(note, 0.5, 'sine', 0.045);
      if (this.musicStep % 8 === 4) this.tone(note / 2, 0.6, 'sine', 0.03);
      this.musicStep += 1;
    }, 420);
  }

  stopMusic() {
    if (this.musicTimer) { window.clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
