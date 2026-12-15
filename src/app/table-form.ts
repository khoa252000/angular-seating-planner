import { Component, effect, inject, input } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MAX_NAME, MAX_SEATS, SeatingTable } from './seating';
import { SeatingStore } from './seating-store';

function guestsFit(form: AbstractControl): ValidationErrors | null {
  const { seats, guests } = form.value;
  return guests > seats ? { guestsFit: true } : null;
}

const wholeNumber = Validators.pattern(/^\d+$/);

@Component({
  selector: 'app-table-form',
  imports: [ReactiveFormsModule],
  templateUrl: './table-form.html',
  styleUrl: './table-form.css',
})
export class TableForm {
  readonly table = input.required<SeatingTable>();
  protected readonly store = inject(SeatingStore);
  protected readonly maxName = MAX_NAME;
  protected readonly maxSeats = MAX_SEATS;
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(MAX_NAME)]],
      seats: [1, [Validators.required, wholeNumber, Validators.min(1), Validators.max(MAX_SEATS)]],
      guests: [0, [Validators.required, wholeNumber, Validators.min(0)]],
    },
    { validators: guestsFit },
  );

  constructor() {
    effect(() => {
      const { name, seats, guests } = this.table();
      this.form.reset({ name, seats, guests });
    });
  }

  protected apply(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, seats, guests } = this.form.getRawValue();
    this.store.edit(this.table().id, { name: name.trim(), seats, guests });
  }
}
