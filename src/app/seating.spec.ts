import { History } from './history';
import { chairs, GRID, parsePlan, placeInRoom, ROOM } from './seating';

describe('History', () => {
  it('undoes and redoes', () => {
    const history = new History('a');
    history.set('b');
    history.set('c');
    history.undo();
    expect(history.value()).toBe('b');
    history.redo();
    expect(history.value()).toBe('c');
    expect(history.canRedo()).toBe(false);
  });

  it('drops the redo steps after a new change', () => {
    const history = new History('a');
    history.set('b');
    history.undo();
    history.set('c');
    history.redo();
    expect(history.value()).toBe('c');
  });

  it('keeps a limited number of steps', () => {
    const history = new History(0, 2);
    [1, 2, 3].forEach((value) => history.set(value));
    [1, 2, 3].forEach(() => history.undo());
    expect(history.value()).toBe(1);
  });
});

describe('placeInRoom', () => {
  it('snaps to the grid', () => {
    expect(placeInRoom({ x: 311, y: 289 }, 4)).toEqual({ x: 320, y: 280 });
  });

  it.each([1, 6, 12])('keeps all %i chairs inside the room', (seats) => {
    for (const corner of [
      { x: -500, y: -500 },
      { x: 5000, y: 5000 },
    ]) {
      const table = placeInRoom(corner, seats);
      expect(table.x % GRID).toBe(0);
      for (const chair of chairs(seats)) {
        expect(table.x + chair.x - 6).toBeGreaterThanOrEqual(0);
        expect(table.x + chair.x + 6).toBeLessThanOrEqual(ROOM.width);
        expect(table.y + chair.y - 6).toBeGreaterThanOrEqual(0);
        expect(table.y + chair.y + 6).toBeLessThanOrEqual(ROOM.height);
      }
    }
  });
});

describe('parsePlan', () => {
  const table = { id: 1, name: 'A', seats: 4, guests: 2, x: 100, y: 100 };

  it('reads a saved plan', () => {
    expect(parsePlan(JSON.stringify([table]))).toEqual([table]);
    expect(parsePlan('[]')).toEqual([]);
  });

  it.each([
    ['nothing saved', null],
    ['broken JSON', '[{'],
    ['another shape', '{"tables": []}'],
    ['more guests than seats', JSON.stringify([{ ...table, guests: 5 }])],
    ['a missing position', JSON.stringify([{ ...table, x: null }])],
    ['duplicate ids', JSON.stringify([table, table])],
  ])('rejects %s', (_, text) => {
    expect(parsePlan(text)).toBeNull();
  });
});
