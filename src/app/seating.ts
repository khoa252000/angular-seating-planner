export const ROOM = { width: 960, height: 600 };
export const GRID = 20;
export const MAX_SEATS = 12;
export const MAX_NAME = 24;

export interface SeatingTable {
  readonly id: number;
  readonly name: string;
  readonly seats: number;
  readonly guests: number;
  readonly x: number;
  readonly y: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export function tableRadius(seats: number): number {
  return 26 + seats * 2;
}

/** Snap to the grid and keep the whole table, chairs included, inside the room. */
export function placeInRoom(point: Point, seats: number): Point {
  const margin = Math.ceil((tableRadius(seats) + 16) / GRID) * GRID;
  const place = (value: number, size: number) =>
    Math.min(size - margin, Math.max(margin, Math.round(value / GRID) * GRID));
  return { x: place(point.x, ROOM.width), y: place(point.y, ROOM.height) };
}

/** Chair positions relative to the table centre, starting at the top. */
export function chairs(seats: number): Point[] {
  const distance = tableRadius(seats) + 9;
  return Array.from({ length: seats }, (_, index) => {
    const angle = (index / seats) * 2 * Math.PI - Math.PI / 2;
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
  });
}

function isTable(value: unknown): value is SeatingTable {
  if (typeof value !== 'object' || value === null) return false;
  const table = value as Record<string, unknown>;
  const { id, name, seats, guests, x, y } = table;
  return (
    Number.isInteger(id) &&
    typeof name === 'string' &&
    name.length > 0 &&
    name.length <= MAX_NAME &&
    Number.isInteger(seats) &&
    (seats as number) >= 1 &&
    (seats as number) <= MAX_SEATS &&
    Number.isInteger(guests) &&
    (guests as number) >= 0 &&
    (guests as number) <= (seats as number) &&
    Number.isFinite(x) &&
    Number.isFinite(y)
  );
}

/** Read a saved plan. Returns null when the text is missing, broken or from another shape. */
export function parsePlan(text: string | null): SeatingTable[] | null {
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value) || !value.every(isTable)) return null;
    return new Set(value.map((table) => table.id)).size === value.length ? value : null;
  } catch {
    return null;
  }
}
