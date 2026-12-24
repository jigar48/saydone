// Runs beside the page while recording and hands over the raw sound, a tenth of a second at a time.
registerProcessor(
  "recorder",
  class extends AudioWorkletProcessor {
    size = Math.round(sampleRate / 10);
    held = new Float32Array(this.size);
    n = 0;
    process([input]) {
      const sound = input[0];
      if (sound)
        for (const v of sound) {
          this.held[this.n++] = v;
          if (this.n === this.size) {
            this.port.postMessage(this.held, [this.held.buffer]);
            this.held = new Float32Array(this.size);
            this.n = 0;
          }
        }
      return true;
    }
  },
);
