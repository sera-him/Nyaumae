import { INPUT_CONFIG } from './config';

const KEYMAP: Record<string, ['moveX' | 'moveZ', 1 | -1]> = {
  KeyW: ['moveZ', 1], ArrowUp: ['moveZ', 1],
  KeyS: ['moveZ', -1], ArrowDown: ['moveZ', -1],
  KeyA: ['moveX', -1], ArrowLeft: ['moveX', -1],
  KeyD: ['moveX', 1], ArrowRight: ['moveX', 1],
};

const CLICK_SLOP = 6;
const CLICK_MS = 380;

/** Keys the world consumes; their browser defaults would scroll or click. */
const GAME_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF', 'KeyM', 'KeyP', 'KeyQ', 'Escape', 'Space'];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function isEditable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

export class Input {
  moveX = 0;
  moveZ = 0;
  zoomDelta = 0;
  /** Set to false while a world panel is open so the world ignores the keyboard. */
  enabled = true;
  onClick: ((clientX: number, clientY: number) => void) | null = null;

  private yawDelta = 0;
  private pitchDelta = 0;
  private virtualX = 0;
  private virtualZ = 0;
  private readonly held = new Set<string>();
  private readonly down = new Set<string>();
  private readonly actions = new Set<string>();
  private readonly unsubscribe: Array<() => void> = [];
  private readonly look = { yaw: 0, pitch: 0 };
  private aiming = false;
  private press: { x: number; y: number; time: number } | null = null;

  constructor(target: HTMLElement) {
    this.on<KeyboardEvent>(window, 'keydown', (event) => {
      if (!this.enabled || isEditable(event.target)) return;
      const mapping = KEYMAP[event.code];
      if (mapping || GAME_KEYS.includes(event.code)) event.preventDefault();
      if (mapping) this.held.add(event.code);
      this.down.add(event.code);
      if (!event.repeat) this.actions.add(event.code);
      this.recomputeAxes();
    });
    this.on<KeyboardEvent>(window, 'keyup', (event) => {
      this.held.delete(event.code);
      this.down.delete(event.code);
      this.recomputeAxes();
    });
    this.on(window, 'blur', () => this.resetAll());
    this.on(document, 'visibilitychange', () => { if (document.hidden) this.resetAll(); });
    this.on<MouseEvent>(window, 'mousemove', (event) => {
      if (!this.enabled || !this.aiming) return;
      const sx = INPUT_CONFIG.MOUSE_SENS_X * (INPUT_CONFIG.INVERT_X ? -1 : 1);
      const sy = INPUT_CONFIG.MOUSE_SENS_Y * (INPUT_CONFIG.INVERT_Y ? -1 : 1);
      this.yawDelta -= event.movementX * sx;
      this.pitchDelta -= event.movementY * sy;
    });
    this.on<MouseEvent>(target, 'mousedown', (event) => {
      if (!this.enabled) return;
      if (event.button === 2) this.aiming = true;
      if (event.button === 0) this.press = { x: event.clientX, y: event.clientY, time: performance.now() };
    });
    this.on<MouseEvent>(window, 'mouseup', (event) => {
      if (event.button === 2) this.aiming = false;
      if (event.button !== 0 || !this.press) return;
      const press = this.press;
      this.press = null;
      if (!this.enabled) return;
      const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      if (moved <= CLICK_SLOP && performance.now() - press.time <= CLICK_MS) this.onClick?.(event.clientX, event.clientY);
    });
    this.on<MouseEvent>(target, 'contextmenu', (event) => event.preventDefault());
    this.on<WheelEvent>(target, 'wheel', (event) => {
      if (!this.enabled) return;
      event.preventDefault();
      this.zoomDelta += Math.sign(event.deltaY);
    }, { passive: false });
  }

  private on<T extends Event>(element: Window | Document | HTMLElement, type: string, handler: (event: T) => void, options?: AddEventListenerOptions): void {
    const listener = handler as EventListener;
    element.addEventListener(type, listener, options);
    this.unsubscribe.push(() => element.removeEventListener(type, listener, options));
  }

  private recomputeAxes(): void {
    let x = this.virtualX;
    let z = this.virtualZ;
    for (const code of this.held) {
      const mapping = KEYMAP[code];
      if (!mapping) continue;
      if (mapping[0] === 'moveX') x += mapping[1]; else z += mapping[1];
    }
    this.moveX = clamp(x, -1, 1);
    this.moveZ = clamp(z, -1, 1);
  }

  consumeLook(): { yaw: number; pitch: number } {
    this.look.yaw = this.yawDelta;
    this.look.pitch = this.pitchDelta;
    this.yawDelta = 0;
    this.pitchDelta = 0;
    return this.look;
  }

  consumeZoom(): number {
    const value = this.zoomDelta;
    this.zoomDelta = 0;
    return value;
  }

  consumeAction(code: string): boolean {
    const present = this.actions.has(code);
    if (present) this.actions.delete(code);
    return present;
  }

  /** True while the key is physically held — used for gliding. */
  isDown(code: string): boolean {
    return this.down.has(code);
  }

  trigger(code: string): void { this.actions.add(code); }

  setVirtualMove(x: number, z: number): void {
    this.virtualX = clamp(x, -1, 1);
    this.virtualZ = clamp(z, -1, 1);
    this.recomputeAxes();
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) {
      this.actions.clear();
      this.resetAll();
    }
  }

  resetAll(): void {
    this.held.clear();
    this.down.clear();
    this.aiming = false;
    this.press = null;
    this.virtualX = 0;
    this.virtualZ = 0;
    this.yawDelta = 0;
    this.pitchDelta = 0;
    this.recomputeAxes();
  }

  dispose(): void {
    for (const off of this.unsubscribe) off();
    this.unsubscribe.length = 0;
    this.actions.clear();
    this.resetAll();
  }
}
