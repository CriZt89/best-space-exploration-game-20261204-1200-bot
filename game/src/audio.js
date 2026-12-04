// WebAudio bleeps made in code, no sound files. The context starts
// on the first launch input, as browsers require.

export class SoundBank {
  constructor() {
    this.context = null;
  }

  ensure() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    }
    if (this.context && this.context.state === "suspended") this.context.resume();
  }

  tone(frequency, duration, type = "sine", volume = 0.08, delay = 0) {
    if (!this.context) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  launch() { this.tone(330, 0.18, "triangle", 0.09); this.tone(495, 0.22, "triangle", 0.08, 0.1); }
  scan() { this.tone(880, 0.35, "sine", 0.07); this.tone(1320, 0.3, "sine", 0.05, 0.12); }
  discovery() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.09, i * 0.09)); }
  dock() { this.tone(440, 0.16, "square", 0.045); this.tone(660, 0.2, "square", 0.04, 0.1); }
  alarm() { this.tone(196, 0.2, "sawtooth", 0.06); this.tone(185, 0.22, "sawtooth", 0.06, 0.16); }
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.09, i * 0.12)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.32, "triangle", 0.08, i * 0.14)); }
}
