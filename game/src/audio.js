// Procedural WebAudio: sonar signatures, engine/channel tones, survey chime, flare klaxon, and mute.
export class Soundscape {
  constructor() {
    this.context = null;
    this.master = null;
    this.oscillators = [];
    this.engineGain = null;
    this.channelGain = null;
    this.muted = false;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === "suspended") this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.16;
    this.master.connect(this.context.destination);
    const drone = this.context.createOscillator();
    const droneGain = this.context.createGain();
    drone.type = "sine";
    drone.frequency.value = 42;
    droneGain.gain.value = 0.16;
    drone.connect(droneGain).connect(this.master);
    drone.start();
    this.oscillators.push(drone);
    const engine = this.context.createOscillator();
    this.engineGain = this.context.createGain();
    engine.type = "sawtooth";
    engine.frequency.value = 68;
    this.engineGain.gain.value = 0;
    engine.connect(this.engineGain).connect(this.master);
    engine.start();
    this.oscillators.push(engine);
    const channel = this.context.createOscillator();
    this.channelGain = this.context.createGain();
    channel.type = "triangle";
    channel.frequency.value = 176;
    this.channelGain.gain.value = 0;
    channel.connect(this.channelGain).connect(this.master);
    channel.start();
    this.oscillators.push(channel);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.16, this.context.currentTime, 0.04);
    }
  }

  tone(frequency, duration = 0.22, type = "sine", volume = 0.22) {
    if (!this.context || this.muted) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(45, frequency * 0.64), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  ping() {
    this.tone(470, 0.72, "sine", 0.23);
    this.tone(235, 0.9, "triangle", 0.08);
  }

  signature(frequency) {
    this.tone(frequency, 0.48, "triangle", 0.24);
  }

  engine(amount) {
    if (this.engineGain && this.context) {
      this.engineGain.gain.setTargetAtTime(amount * 0.085, this.context.currentTime, 0.08);
    }
  }

  channel(amount) {
    if (this.channelGain && this.context) {
      this.channelGain.gain.setTargetAtTime(amount * 0.07, this.context.currentTime, 0.12);
    }
  }

  flare() {
    this.tone(190, 0.8, "sawtooth", 0.25);
    setTimeout(() => this.tone(150, 0.8, "sawtooth", 0.2), 220);
  }

  survey() {
    this.tone(720, 0.8, "sine", 0.2);
    setTimeout(() => this.tone(930, 1, "sine", 0.18), 130);
  }
}
