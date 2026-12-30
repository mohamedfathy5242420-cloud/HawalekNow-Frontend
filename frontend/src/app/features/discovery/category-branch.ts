import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReferenceApi } from '../../core/http/reference-api';
import { Locale } from '../../core/locale';
import { ListStatus } from '../../shared/list-status';
import { OptionList } from '../../shared/option-list';

// One activity or category. Its children load only when the visitor opens it.
@Component({
  selector: 'app-category-branch',
  imports: [RouterLink, ListStatus],
  styles: `
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .row a {
      padding-block: 0.6rem;
    }
    button {
      flex-shrink: 0;
      width: 2.75rem;
      height: 2.75rem;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--green);
      cursor: pointer;
    }
    button:hover {
      background: #effbf4;
    }
    svg {
      display: block;
      margin: auto;
      transition: rotate 0.15s;
    }
    [aria-expanded='true'] svg {
      rotate: 180deg;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
      padding-inline-start: 1.2rem;
      border-inline-start: 2px solid var(--line);
    }
  `,
  template: `
    @let t = locale.text();
    <div class="row">
      @if (path().length > 1) {
        <a
          [routerLink]="['/', locale.lang(), 'search']"
          [queryParams]="{ category: path().join(',') }"
          >{{ name() }}</a
        >
      } @else {
        <span>{{ name() }}</span>
      }
      <button
        type="button"
        [attr.aria-expanded]="expanded()"
        [attr.aria-label]="t.openCategories.replace('{0}', name())"
        (click)="toggle()"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
    @if (expanded()) {
      <app-list-status [list]="children" [empty]="t.noCategories" (retry)="load()" />
      <ul>
        @for (item of children.items(); track item.id) {
          <li><app-category-branch [name]="item.name" [path]="path().concat(item.id)" /></li>
        }
      </ul>
    }
  `,
})
export class CategoryBranch {
  readonly locale = inject(Locale);
  readonly name = input.required<string>();
  readonly path = input.required<string[]>();
  readonly initiallyOpen = input(false);
  readonly children = new OptionList();
  readonly expanded = signal(false);
  private readonly api = inject(ReferenceApi);

  constructor() {
    effect(() => {
      if (this.initiallyOpen() && !untracked(this.expanded)) untracked(() => this.toggle());
    });
    inject(DestroyRef).onDestroy(() => this.children.clear());
  }

  toggle() {
    this.expanded.update((value) => !value);
    if (this.expanded() && !this.children.items().length) this.load();
  }

  load() {
    const [activity, ...parents] = this.path();
    if (activity)
      this.children.load(this.api.categories(this.locale.lang(), activity, parents.at(-1)));
  }
}
