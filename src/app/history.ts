import { computed, signal } from '@angular/core';

interface Timeline<T> {
  past: T[];
  present: T;
  future: T[];
}

/** Undo and redo over an immutable value, exposed as signals. */
export class History<T> {
  private readonly timeline;
  readonly value;
  readonly canUndo;
  readonly canRedo;

  constructor(
    initial: T,
    private readonly limit = 100,
  ) {
    this.timeline = signal<Timeline<T>>({ past: [], present: initial, future: [] });
    this.value = computed(() => this.timeline().present);
    this.canUndo = computed(() => this.timeline().past.length > 0);
    this.canRedo = computed(() => this.timeline().future.length > 0);
  }

  set(next: T): void {
    const { past, present } = this.timeline();
    if (next === present) return;
    this.timeline.set({ past: [...past, present].slice(-this.limit), present: next, future: [] });
  }

  undo(): void {
    const { past, present, future } = this.timeline();
    if (past.length === 0) return;
    this.timeline.set({
      past: past.slice(0, -1),
      present: past[past.length - 1],
      future: [present, ...future],
    });
  }

  redo(): void {
    const { past, present, future } = this.timeline();
    if (future.length === 0) return;
    this.timeline.set({
      past: [...past, present],
      present: future[0],
      future: future.slice(1),
    });
  }
}
