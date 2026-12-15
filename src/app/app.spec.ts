import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { PLAN_STORAGE, SAVE_DELAY, SeatingStore, STORAGE_KEY } from './seating-store';

describe('App', () => {
  let saved: Map<string, string>;
  let failSave: boolean;
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;
  let store: SeatingStore;

  beforeEach(async () => {
    saved = new Map();
    failSave = false;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: PLAN_STORAGE,
          useValue: {
            getItem: (key: string) => saved.get(key) ?? null,
            setItem: (key: string, value: string) => {
              if (failSave) throw new Error('quota');
              saved.set(key, value);
            },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    store = TestBed.inject(SeatingStore);
    await fixture.whenStable();
    // jsdom has no layout or pointer capture.
    const svg = page.querySelector('svg')!;
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 480, height: 300 }) as DOMRect;
    svg.setPointerCapture = () => undefined;
  });

  afterEach(() => vi.useRealTimers());

  const tables = () => Array.from(page.querySelectorAll<SVGGElement>('.table'));
  const button = (text: string) =>
    Array.from(page.querySelectorAll('button')).find((item) => item.textContent?.trim() === text)!;

  function pointer(target: Element, type: string, x: number, y: number): void {
    const event = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
  }

  async function fill(name: string, value: string): Promise<void> {
    const input = page.querySelector<HTMLInputElement>(`[formControlName=${name}]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('drags a table in room units and records one undo step', async () => {
    const [first] = tables();
    // The map is drawn at half size: 120,100 on screen is 240,200 in the room.
    pointer(first, 'pointerdown', 120, 100);
    pointer(first, 'pointermove', 130, 110);
    pointer(first, 'pointermove', 170, 130);
    await fixture.whenStable();
    expect(first.getAttribute('transform')).toBe('translate(340 260)');
    expect(store.canUndo()).toBe(false);

    pointer(first, 'pointerup', 170, 130);
    expect(store.selected()).toMatchObject({ x: 340, y: 260 });
    store.undo();
    expect(store.selected()).toMatchObject({ x: 240, y: 200 });
    expect(store.canUndo()).toBe(false);
  });

  it('drops a cancelled drag', async () => {
    const [first] = tables();
    pointer(first, 'pointerdown', 120, 100);
    pointer(first, 'pointermove', 170, 130);
    pointer(first, 'pointercancel', 170, 130);
    await fixture.whenStable();
    expect(first.getAttribute('transform')).toBe('translate(240 200)');
  });

  it('moves and removes a table with the keyboard', async () => {
    const [first] = tables();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(first.getAttribute('transform')).toBe('translate(260 200)');
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    await fixture.whenStable();
    expect(tables()).toHaveLength(2);
  });

  it('edits a table and updates the totals', async () => {
    store.select(2);
    await fixture.whenStable();
    await fill('guests', '6');
    button('Apply').click();
    await fixture.whenStable();
    expect(store.selected()?.guests).toBe(6);
    expect(page.querySelector('header p')?.textContent).toContain('21 guests, 24 seats');
  });

  it('does not accept more guests than seats', async () => {
    store.select(2);
    await fixture.whenStable();
    await fill('guests', '7');
    expect(page.querySelector('.error')?.textContent).toContain('more guests than seats');
    button('Apply').click();
    expect(store.selected()?.guests).toBe(4);
  });

  it('undoes and redoes with the keyboard, but not from an input', async () => {
    button('Add table').click();
    await fixture.whenStable();
    const undo = () => new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true });
    document.body.append(page);
    page.querySelector('input')!.dispatchEvent(undo());
    expect(store.tables()).toHaveLength(4);
    document.dispatchEvent(undo());
    expect(store.tables()).toHaveLength(3);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true }));
    expect(store.tables()).toHaveLength(4);
  });

  it('saves once after a pause, and says so when saving fails', async () => {
    vi.useFakeTimers();
    store.move(1, { x: 300, y: 300 });
    TestBed.tick();
    store.move(1, { x: 320, y: 300 });
    TestBed.tick();
    vi.advanceTimersByTime(SAVE_DELAY - 1);
    expect(saved.size).toBe(0);
    vi.advanceTimersByTime(1);
    expect(JSON.parse(saved.get(STORAGE_KEY)!)[0]).toMatchObject({ x: 320, y: 300 });

    failSave = true;
    store.remove(1);
    TestBed.tick();
    vi.advanceTimersByTime(SAVE_DELAY);
    TestBed.tick();
    expect(page.querySelector('[role=alert]:not(.error)')?.textContent).toContain('did not save');
  });
});
