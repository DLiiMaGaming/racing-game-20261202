// Synthesised sound: no audio files, everything is WebAudio oscillators and
// filtered noise, so the game stays offline and file-light.

export function makeAudio() {
  const audio = {
    ctx: null, engineOsc: null, engineGain: null, engineFilter: null,
    muted: false, started: false,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 420;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.started = true;
    },
    // Engine hum follows speed: pitch and loudness rise with the revs.
    engine(speed, topSpeed, racing) {
      if (!this.ctx || this.muted) return;
      const rev = Math.min(1, Math.max(0, speed / topSpeed));
      const t = this.ctx.currentTime;
      this.engineOsc.frequency.setTargetAtTime(55 + rev * 165, t, 0.05);
      this.engineFilter.frequency.setTargetAtTime(320 + rev * 1500, t, 0.08);
      this.engineGain.gain.setTargetAtTime(racing ? 0.045 + rev * 0.05 : 0.0, t, 0.1);
    },
    beep(freq, dur, when = 0) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },
    countdownBeep(step) {
      this.beep(step === 0 ? 880 : 440, 0.16);
    },
    goBeep() {
      this.beep(880, 0.45);
      this.beep(1320, 0.45, 0.02);
    },
    finishJingle() {
      [523, 659, 784, 1047].forEach((f, i) => this.beep(f, 0.22, i * 0.16));
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.engineGain) this.engineGain.gain.value = 0;
      return this.muted;
    },
  };
  return audio;
}
