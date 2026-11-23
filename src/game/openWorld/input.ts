import { INPUT_CONFIG } from './config';

const KEYMAP: Record<string, ['moveX' | 'moveZ', 1 | -1]> = {
  KeyW: ['moveZ', 1], ArrowUp: ['moveZ', 1],
  KeyS: ['moveZ', -1], ArrowDown: ['moveZ', -1],
  KeyA: ['moveX', -1], ArrowLeft: ['moveX', -1],
  KeyD: ['moveX', 1], ArrowRight: ['moveX', 1],
};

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
  private yawDelta = 0;
  private pitchDelta = 0;
  private virtualX = 0;
  private virtualZ = 0;
  private readonly held = new Set<string>();
  private readonly actions = new Set<string>();
  private readonly unsubscribe: Array<() => void> = [];
  private readonly look = { yaw: 0, pitch: 0 };
  private aiming = false;

  constructor(target: HTMLElement) {
    this.on<KeyboardEvent>(window, 'keydown', (event) => {
      if (isEditable(event.target)) return;
      const mapping = KEYMAP[event.code];
      if (mapping || ['Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyM', 'KeyP', 'Escape'].includes(event.code)) event.preventDefault();
      if (mapping) this.held.add(event.code);
      if (!event.repeat) this.actions.add(event.code);
      this.recomputeAxes();
    });
    this.on<KeyboardEvent>(window, 'keyup', (event) => {
      this.held.delete(event.code);
      this.recomputeAxes();
    });
    this.on(window, 'blur', () => this.resetAll());
    this.on(document, 'visibilitychange', () => { if (document.hidden) this.resetAll(); });
    this.on<MouseEvent>(window, 'mousemove', (event) => {
      if (!this.aiming) return;
      const sx = INPUT_CONFIG.MOUSE_SENS_X * (INPUT_CONFIG.INVERT_X ? -1 : 1);
      const sy = INPUT_CONFIG.MOUSE_SENS_Y * (INPUT_CONFIG.INVERT_Y ? -1 : 1);
      this.yawDelta -= event.movementX * sx;
      this.pitchDelta -= event.movementY * sy;
    });
    this.on<MouseEvent>(target, 'mousedown', (event) => {
      if (event.button === 2) this.aiming = true;
      if (event.button === 0) this.actions.add('Space');
    });
    this.on<MouseEvent>(window, 'mouseup', (event) => { if (event.button === 2) this.aiming = false; });
    this.on<MouseEvent>(target, 'contextmenu', (event) => event.preventDefault());
    this.on<WheelEvent>(target, 'wheel', (event) => {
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

  trigger(code: string): void { this.actions.add(code); }

  setVirtualMove(x: number, z: number): void {
    this.virtualX = clamp(x, -1, 1);
    this.virtualZ = clamp(z, -1, 1);
    this.recomputeAxes();
  }

  resetAll(): void {
    this.held.clear();
    this.aiming = false;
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
