import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { chairs, GRID, placeInRoom, Point, ROOM, SeatingTable, tableRadius } from './seating';
import { SeatingStore } from './seating-store';

interface Drag {
  readonly id: number;
  readonly pointerId: number;
  readonly grab: Point;
  readonly position: Point;
}

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -GRID, y: 0 },
  ArrowRight: { x: GRID, y: 0 },
  ArrowUp: { x: 0, y: -GRID },
  ArrowDown: { x: 0, y: GRID },
};

@Component({
  selector: 'app-seating-map',
  templateUrl: './seating-map.html',
  styleUrl: './seating-map.css',
})
export class SeatingMap {
  protected readonly store = inject(SeatingStore);
  protected readonly room = ROOM;
  protected readonly radius = tableRadius;
  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly drag = signal<Drag | null>(null);

  /** While dragging, the table follows the pointer here. The store gets one change on release. */
  protected readonly tables = computed(() => {
    const drag = this.drag();
    return this.store.tables().map((table) => ({
      ...table,
      ...(drag?.id === table.id ? drag.position : {}),
      chairs: chairs(table.seats),
    }));
  });

  protected startDrag(event: PointerEvent, table: SeatingTable): void {
    if (event.button !== 0 || this.drag()) return;
    const pointer = this.toRoom(event);
    this.store.select(table.id);
    this.drag.set({
      id: table.id,
      pointerId: event.pointerId,
      grab: { x: pointer.x - table.x, y: pointer.y - table.y },
      position: { x: table.x, y: table.y },
    });
    this.svg().nativeElement.setPointerCapture(event.pointerId);
  }

  protected moveDrag(event: PointerEvent): void {
    const drag = this.drag();
    const table = this.store.selected();
    if (!drag || !table || drag.pointerId !== event.pointerId) return;
    const pointer = this.toRoom(event);
    const position = placeInRoom(
      { x: pointer.x - drag.grab.x, y: pointer.y - drag.grab.y },
      table.seats,
    );
    this.drag.set({ ...drag, position });
  }

  protected endDrag(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || drag.pointerId !== event.pointerId) return;
    this.drag.set(null);
    if (event.type === 'pointerup') this.store.move(drag.id, drag.position);
  }

  protected onKey(event: KeyboardEvent, table: SeatingTable): void {
    const step = ARROWS[event.key];
    if (step) {
      this.store.select(table.id);
      this.store.move(table.id, { x: table.x + step.x, y: table.y + step.y });
    } else if (event.key === 'Enter' || event.key === ' ') {
      this.store.select(table.id);
    } else if (event.key === 'Delete') {
      this.store.remove(table.id);
    } else {
      return;
    }
    event.preventDefault();
  }

  /** Convert screen pixels to room units, because the SVG scales with the page. */
  private toRoom(event: PointerEvent): Point {
    const box = this.svg().nativeElement.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * ROOM.width,
      y: ((event.clientY - box.top) / box.height) * ROOM.height,
    };
  }
}
