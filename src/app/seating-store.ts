import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { debounceTime, skip } from 'rxjs';
import { History } from './history';
import { parsePlan, placeInRoom, Point, ROOM, SeatingTable } from './seating';

export const STORAGE_KEY = 'seating-plan';
export const SAVE_DELAY = 400;
export const PLAN_STORAGE = new InjectionToken<Pick<Storage, 'getItem' | 'setItem'>>(
  'PLAN_STORAGE',
  {
    providedIn: 'root',
    factory: () => localStorage,
  },
);

const SAMPLE: SeatingTable[] = [
  { id: 1, name: 'Family', seats: 8, guests: 8, x: 240, y: 200 },
  { id: 2, name: 'Friends', seats: 6, guests: 4, x: 500, y: 200 },
  { id: 3, name: 'Colleagues', seats: 10, guests: 7, x: 380, y: 420 },
];

@Injectable({ providedIn: 'root' })
export class SeatingStore {
  private readonly storage = inject(PLAN_STORAGE);
  private readonly history = new History<SeatingTable[]>(this.load());
  private readonly selectedId = signal<number | null>(null);

  readonly tables = this.history.value;
  readonly canUndo = this.history.canUndo;
  readonly canRedo = this.history.canRedo;
  readonly selected = computed(
    () => this.tables().find((table) => table.id === this.selectedId()) ?? null,
  );
  readonly seats = computed(() => this.tables().reduce((sum, table) => sum + table.seats, 0));
  readonly guests = computed(() => this.tables().reduce((sum, table) => sum + table.guests, 0));
  readonly saveFailed = signal(false);

  constructor() {
    toObservable(this.tables)
      .pipe(skip(1), debounceTime(SAVE_DELAY), takeUntilDestroyed())
      .subscribe((tables) => this.save(tables));
  }

  select(id: number | null): void {
    this.selectedId.set(id);
  }

  add(): void {
    const id = Math.max(0, ...this.tables().map((table) => table.id)) + 1;
    const seats = 6;
    const position = placeInRoom({ x: ROOM.width / 2, y: ROOM.height / 2 }, seats);
    this.history.set([
      ...this.tables(),
      { id, name: `Table ${id}`, seats, guests: 0, ...position },
    ]);
    this.select(id);
  }

  move(id: number, to: Point): void {
    this.change(id, (table) => ({ ...table, ...placeInRoom(to, table.seats) }));
  }

  edit(id: number, details: Pick<SeatingTable, 'name' | 'seats' | 'guests'>): void {
    this.change(id, (table) => ({ ...table, ...details, ...placeInRoom(table, details.seats) }));
  }

  remove(id: number): void {
    this.history.set(this.tables().filter((table) => table.id !== id));
  }

  undo(): void {
    this.history.undo();
  }

  redo(): void {
    this.history.redo();
  }

  /** Update one table. An update that changes nothing adds no undo step. */
  private change(id: number, update: (table: SeatingTable) => SeatingTable): void {
    const current = this.tables().find((table) => table.id === id);
    if (!current) return;
    const next = update(current);
    const keys = Object.keys(next) as (keyof SeatingTable)[];
    if (keys.every((key) => next[key] === current[key])) return;
    this.history.set(this.tables().map((table) => (table.id === id ? next : table)));
  }

  private load(): SeatingTable[] {
    try {
      return parsePlan(this.storage.getItem(STORAGE_KEY)) ?? SAMPLE;
    } catch {
      return SAMPLE;
    }
  }

  private save(tables: SeatingTable[]): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(tables));
      this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }
}
