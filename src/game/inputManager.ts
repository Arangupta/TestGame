export interface InputManagerCallbacks {
  canPlay: () => boolean;
  isModalOpen: () => boolean;
  isFirstPerson: () => boolean;
  onPointerLockChange: (locked: boolean) => void;
  onFireDown: () => void;
}

/**
 * Unified keyboard, mouse-look, Pointer Lock, wheel, and touch virtual-control input hub.
 * Supports true pointer-lock mouse look on PC, plus touch-look and virtual joystick/action channels on mobile/tablet.
 */
export class InputManager {
  private canvas: HTMLCanvasElement;
  private cb: InputManagerCallbacks;

  public readonly keys = new Set<string>();
  public readonly justPressed = new Set<string>();

  public isMouseFiring = false;
  public isRightAiming = false;
  public isDraggingCamera = false;
  public mouseNdcX = 0;
  public mouseNdcY = 0;

  // Virtual touch controls (mobile / tablet only)
  public touchAimMode = false;
  public virtualMoveX = 0;
  public virtualMoveY = 0;
  public virtualSprint = false;
  public virtualFire = false;
  public virtualAim = false;
  public virtualAscend = false;
  public virtualDescend = false;
  public virtualBoost = false;
  public virtualHandbrake = false;

  private pointerLocked = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pendingLookDx = 0;
  private pendingLookDy = 0;
  private activeTouchLookId: number | null = null;
  private lastTouchLookX = 0;
  private lastTouchLookY = 0;

  constructor(canvas: HTMLCanvasElement, cb: InputManagerCallbacks) {
    this.canvas = canvas;
    this.cb = cb;

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public clearHeldInputs(): void {
    this.keys.clear();
    this.justPressed.clear();
    this.isMouseFiring = false;
    this.isRightAiming = false;
    this.isDraggingCamera = false;
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualSprint = false;
    this.virtualFire = false;
    this.virtualAim = false;
    this.virtualAscend = false;
    this.virtualDescend = false;
    this.virtualBoost = false;
    this.virtualHandbrake = false;
    this.activeTouchLookId = null;
    this.pendingLookDx = 0;
    this.pendingLookDy = 0;
  }

  public setTouchAimMode(active: boolean): void {
    this.touchAimMode = active;
    this.canvas.style.touchAction = 'none';
    if (active) {
      this.mouseNdcX = 0;
      this.mouseNdcY = 0;
    }
  }

  public setVirtualMove(x: number, y: number, sprint: boolean): void {
    this.virtualMoveX = Math.max(-1, Math.min(1, x));
    this.virtualMoveY = Math.max(-1, Math.min(1, y));
    this.virtualSprint = sprint;
  }

  public setVirtualFire(active: boolean): void {
    if (active && !this.virtualFire && this.cb.canPlay() && !this.cb.isModalOpen()) {
      this.cb.onFireDown();
    }
    this.virtualFire = active;
  }

  public setVirtualAim(active: boolean): void {
    this.virtualAim = active;
  }

  public setVirtualVehicleControls(opts: {
    ascend?: boolean;
    descend?: boolean;
    boost?: boolean;
    handbrake?: boolean;
  }): void {
    if (opts.ascend !== undefined) this.virtualAscend = opts.ascend;
    if (opts.descend !== undefined) this.virtualDescend = opts.descend;
    if (opts.boost !== undefined) this.virtualBoost = opts.boost;
    if (opts.handbrake !== undefined) this.virtualHandbrake = opts.handbrake;
  }

  public requestPointerLock(): void {
    if (this.pointerLocked || this.touchAimMode || this.cb.isModalOpen() || !this.cb.canPlay()) return;
    const req = (this.canvas as HTMLCanvasElement & { requestPointerLock?: () => Promise<void> | void })
      .requestPointerLock;
    if (typeof req !== 'function') return;
    try {
      const result = req.call(this.canvas);
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {
          // Ignore browser/iframe/headless pointer lock rejections cleanly
        });
      }
    } catch {
      // Ignore pointer lock rejection cleanly
    }
  }

  public releasePointerLock(): void {
    try {
      if (document.pointerLockElement === this.canvas && typeof document.exitPointerLock === 'function') {
        document.exitPointerLock();
      }
    } catch {
      // Ignore exit error
    }
    if (this.pointerLocked) {
      this.pointerLocked = false;
      this.cb.onPointerLockChange(false);
    }
  }

  public addLookDelta(dx: number, dy: number): void {
    this.pendingLookDx += dx;
    this.pendingLookDy += dy;
  }

  public consumeLookDelta(): { dx: number; dy: number } {
    const dx = this.pendingLookDx;
    const dy = this.pendingLookDy;
    this.pendingLookDx = 0;
    this.pendingLookDy = 0;
    return { dx, dy };
  }

  public getAimNdc(): { x: number; y: number } {
    if (this.pointerLocked || this.cb.isFirstPerson() || this.touchAimMode) {
      return { x: 0, y: 0 };
    }
    return { x: this.mouseNdcX, y: this.mouseNdcY };
  }

  public recordKeyDown(code: string): void {
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);
  }

  public recordKeyUp(code: string): void {
    this.keys.delete(code);
  }

  private updateMouseNdc(clientX: number, clientY: number): void {
    if (this.pointerLocked || this.cb.isFirstPerson() || this.touchAimMode) {
      this.mouseNdcX = 0;
      this.mouseNdcY = 0;
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      this.mouseNdcX = Math.max(-1, Math.min(1, nx));
      this.mouseNdcY = Math.max(-1, Math.min(1, ny));
    }
  }

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handlePointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    this.pointerLocked = locked;
    if (locked) {
      this.mouseNdcX = 0;
      this.mouseNdcY = 0;
      this.isDraggingCamera = false;
    }
    this.cb.onPointerLockChange(locked);
  };

  private handlePointerLockError = (): void => {
    this.pointerLocked = false;
    this.cb.onPointerLockChange(false);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.cb.canPlay() || this.cb.isModalOpen()) return;

    // On touch/tablet devices, canvas touches control camera look smoothly without accidental firing or pointer lock
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      this.touchAimMode = true;
      this.mouseNdcX = 0;
      this.mouseNdcY = 0;
      if (this.activeTouchLookId === null) {
        this.activeTouchLookId = e.pointerId;
        this.lastTouchLookX = e.clientX;
        this.lastTouchLookY = e.clientY;
      }
      return;
    }

    this.updateMouseNdc(e.clientX, e.clientY);

    if (e.button === 0) {
      this.requestPointerLock();
      this.isMouseFiring = true;
      this.cb.onFireDown();
    } else {
      this.requestPointerLock();
      this.isDraggingCamera = true;
      if (e.button === 2) {
        this.isRightAiming = true;
      }
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.cb.canPlay() || this.cb.isModalOpen()) return;

    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (e.pointerId === this.activeTouchLookId) {
        const dx = e.clientX - this.lastTouchLookX;
        const dy = e.clientY - this.lastTouchLookY;
        this.pendingLookDx += dx * 1.45;
        this.pendingLookDy += dy * 1.25;
        this.lastTouchLookX = e.clientX;
        this.lastTouchLookY = e.clientY;
      }
      return;
    }

    if (document.pointerLockElement === this.canvas) {
      this.mouseNdcX = 0;
      this.mouseNdcY = 0;
      const dx = e.movementX || 0;
      const dy = e.movementY || 0;
      if (Math.abs(dx) < 350 && Math.abs(dy) < 350) {
        this.pendingLookDx += dx;
        this.pendingLookDy += dy;
      }
      return;
    }

    this.updateMouseNdc(e.clientX, e.clientY);
    if (!this.isDraggingCamera) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.pendingLookDx += dx;
    this.pendingLookDy += dy;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (e.pointerId === this.activeTouchLookId) {
        this.activeTouchLookId = null;
      }
      return;
    }
    if (e.button === 0) {
      this.isMouseFiring = false;
    }
    if (e.button === 2) {
      this.isRightAiming = false;
    }
    this.isDraggingCamera = false;
  };

  private handleBlur = (): void => {
    this.clearHeldInputs();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
    }
  };

  public dispose(): void {
    this.releasePointerLock();
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }
}
