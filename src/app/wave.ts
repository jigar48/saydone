/** Draws the loudness of the recording as bars. Heard parts are solid, played parts are pink. */
export class Wave {
  private bars: number[] = [];
  private left = 0;
  private top = 0;
  private box: HTMLCanvasElement;
  length = 0;
  read = 0;
  constructor(box: HTMLCanvasElement, seek: (t: number) => void) {
    this.box = box;
    box.onclick = (e) => {
      if (this.length) seek((e.offsetX / box.clientWidth) * this.length);
    };
  }
  clear() {
    this.bars = [];
    this.left = this.top = this.length = this.read = 0;
  }
  /** One bar for each tenth of a second. */
  add(sound: Float32Array) {
    for (const v of sound) {
      this.top = Math.max(this.top, Math.abs(v));
      if (++this.left === 1600) {
        this.bars.push(this.top);
        this.left = this.top = 0;
      }
    }
  }
  draw(at: number | null) {
    const c = this.box,
      dpr = devicePixelRatio || 1,
      wide = c.clientWidth,
      high = c.clientHeight;
    if (c.width !== Math.round(wide * dpr) || c.height !== Math.round(high * dpr)) {
      c.width = Math.round(wide * dpr);
      c.height = Math.round(high * dpr);
    }
    const g = c.getContext("2d")!,
      fit = Math.max(1, Math.floor(wide / 5)),
      n = this.bars.length,
      most = Math.max(0.05, ...this.bars);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, wide, high);
    // While recording the newest sound runs in from the right; afterwards the whole note fits the width.
    const live = !this.length,
      count = live ? fit : Math.min(fit, Math.max(1, n));
    for (let i = 0; i < count; i++) {
      let v: number, t: number;
      if (live) {
        const k = n - fit + i;
        v = this.bars[k] ?? 0;
        t = 0;
      } else {
        const a = Math.floor((i * n) / count),
          b = Math.max(a + 1, Math.floor(((i + 1) * n) / count));
        v = Math.max(...this.bars.slice(a, b));
        t = ((i + 0.5) / count) * this.length;
      }
      const tall = Math.max(3, (v / most) * high * 0.95);
      g.fillStyle = !live && at !== null && t <= at ? "#ff9fb2" : live || t <= this.read ? "#ffffff" : "rgba(255,255,255,.35)";
      g.beginPath();
      g.roundRect((i * wide) / count + 1, (high - tall) / 2, Math.max(1.5, wide / count - 2), tall, 1.5);
      g.fill();
    }
  }
}
