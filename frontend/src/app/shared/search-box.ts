import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Locale } from '../core/locale';
import { validSearchText } from '../core/search-url';

@Component({
  selector: 'app-search-box',
  imports: [ReactiveFormsModule, ButtonModule, InputText],
  styles: `
    :host {
      display: block;
    }
    label {
      display: block;
      font-weight: 750;
      margin-bottom: 0.55rem;
    }
    .row {
      display: flex;
      gap: 0.75rem;
    }
    input {
      flex: 1;
      min-width: 0;
      min-height: 3.35rem;
      border-radius: 0.85rem;
      padding-inline: 1rem;
    }
    button {
      border-radius: 0.85rem;
      padding-inline: 1.6rem;
      font-weight: 750;
      font-family: inherit;
      background: var(--green);
      border-color: var(--green);
    }
    .field-error {
      margin: 0.5rem 0 0;
    }
  `,
  template: `
    @let t = locale.text();
    <form role="search" (submit)="submit($event)">
      <label for="product-text">{{ t.productName }}</label>
      <div class="row">
        <input
          pInputText
          id="product-text"
          type="search"
          maxlength="160"
          autocomplete="off"
          enterkeyhint="search"
          [formControl]="control"
          [placeholder]="t.productExample"
          [attr.aria-invalid]="invalid()"
          [attr.aria-describedby]="invalid() ? 'product-text-error' : null"
        />
        <button pButton type="submit">{{ t.searchAction }}</button>
      </div>
      @if (invalid()) {
        <p id="product-text-error" class="field-error" role="alert">{{ t.badSearch }}</p>
      }
    </form>
  `,
})
export class SearchBox {
  readonly locale = inject(Locale);
  readonly value = input('');
  readonly submitted = output<string>();
  readonly control = new FormControl('', { nonNullable: true });
  readonly invalid = signal(false);

  constructor() {
    effect(() => {
      this.control.setValue(this.value(), { emitEvent: false });
      this.invalid.set(!validSearchText(this.value()));
    });
  }

  submit(event: Event) {
    event.preventDefault();
    const text = this.control.value.trim();
    this.invalid.set(!validSearchText(text));
    if (!this.invalid()) this.submitted.emit(text);
  }
}
