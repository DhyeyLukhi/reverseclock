export class AudioEngine {
  constructor() {
    this.audio = new Audio(`${import.meta.env.BASE_URL}sounds/default-tick.wav`);
    this.audio.loop = true;
    this.audio.volume = 0.12;
  }

  async play() {
    await this.audio.play();
  }

  stop() {
    this.audio.pause();
    this.audio.currentTime = 0;
  }
}
