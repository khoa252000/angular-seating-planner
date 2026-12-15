import { Component, inject } from '@angular/core';
import { SeatingMap } from './seating-map';
import { SeatingStore } from './seating-store';
import { TableForm } from './table-form';

@Component({
  selector: 'app-root',
  imports: [SeatingMap, TableForm],
  templateUrl: './app.html',
  host: { '(document:keydown)': 'onShortcut($event)' },
})
export class App {
  protected readonly store = inject(SeatingStore);

  protected onShortcut(event: KeyboardEvent): void {
    // Inputs keep the browser's own undo.
    if (event.target instanceof HTMLInputElement || !(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === 'y' || (key === 'z' && event.shiftKey)) this.store.redo();
    else if (key === 'z') this.store.undo();
    else return;
    event.preventDefault();
  }
}
