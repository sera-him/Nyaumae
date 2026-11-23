export interface GameLoopHooks {
  update: (dt: number) => void;
  render: (alpha: number) => void;
}

/** Fixed 60 Hz simulation; rendering remains display-rate independent. */
export class GameLoop {
  static readonly STEP = 1 / 60;
  private static readonly MAX_FRAME = 0.25;
  private accumulator = 0;
  private last = 0;
  private raf = 0;
  private running = false;
  private readonly hooks: GameLoopHooks;

  constructor(hooks: GameLoopHooks) {
    this.hooks = hooks;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const frame = (now: number) => {
      if (!this.running) return;
      const delta = Math.min((now - this.last) / 1000, GameLoop.MAX_FRAME);
      this.last = now;
      this.accumulator += delta;
      while (this.accumulator >= GameLoop.STEP) {
        this.hooks.update(GameLoop.STEP);
        this.accumulator -= GameLoop.STEP;
      }
      this.hooks.render(this.accumulator / GameLoop.STEP);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
}
