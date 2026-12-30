import { Component, inject, output } from '@angular/core';
import { Locale } from '../core/locale';
import { Place } from '../core/preferences';
import { Choice } from './choice';
import { ListStatus } from './list-status';
import { PlaceState } from './place-state';

// The page that shows these fields provides its own PlaceState.
@Component({
  selector: 'app-place-fields',
  imports: [Choice, ListStatus],
  styles: `
    :host {
      display: block;
    }
    .fields {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.4rem;
    }
    .summary {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      color: var(--green);
      margin-top: 1rem;
      border-top: 1px solid var(--line);
      padding-top: 0.65rem;
      font-weight: 650;
      font-size: 0.95rem;
    }
    button {
      border: 0;
      background: none;
      padding: 0.6rem 0.25rem;
      color: var(--green);
      cursor: pointer;
      font: inherit;
      text-decoration: underline;
      text-underline-offset: 0.35em;
      flex-shrink: 0;
    }
    @media (max-width: 690px) {
      .fields {
        grid-template-columns: minmax(0, 1fr);
        gap: 1rem;
      }
    }
  `,
  template: `
    @let t = locale.text();
    @let place = state.place();
    <div class="fields">
      @for (level of state.levels; track level) {
        @let list = state[level];
        <div>
          <app-choice
            [field]="level"
            [label]="t[level]"
            [options]="list.items()"
            [value]="place[level]"
            [placeholder]="
              level === 'governorate'
                ? t.pickGovernorate
                : level === 'city'
                  ? t.pickCity
                  : t.pickArea
            "
            (choose)="choose(level, $event)"
          />
          @if (level === 'governorate' || (level === 'city' ? place.governorate : place.city)) {
            <app-list-status
              [list]="list"
              [empty]="level === 'area' ? t.noAreas : t.empty"
              (retry)="state.reload(level)"
            />
          }
        </div>
      }
    </div>
    @if (place.governorate) {
      <div class="summary">
        <span role="status">
          @if (place.area) {
            <span aria-hidden="true">✓</span> {{ state.saved() ? t.saved : t.chosen }}
          }
        </span>
        <button type="button" (click)="choose('governorate', null)">{{ t.reset }}</button>
      </div>
    }
  `,
})
export class PlaceFields {
  readonly locale = inject(Locale);
  readonly state = inject(PlaceState);
  readonly changed = output<Place>();

  choose(level: keyof Place, id: string | null) {
    if (this.state.choose(level, id)) this.changed.emit(this.state.place());
  }
}
