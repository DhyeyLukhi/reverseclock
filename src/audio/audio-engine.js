export class AudioEngine {
  constructor() {
    this.audio = new Audio(`${import.meta.env.BASE_URL}sounds/default-tick.wav?build=${__BUILD_ID__}`);
    this.audio.loop = false;
    this.audio.volume = 0.60;
  }

  async play() {
    this.audio.pause();
    this.audio.currentTime = 0;
    await this.audio.play();
  }

  stop() {
    this.audio.pause();
    this.audio.currentTime = 0;
  }
}
