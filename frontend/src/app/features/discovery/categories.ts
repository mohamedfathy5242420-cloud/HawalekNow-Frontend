import { afterNextRender, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Locale } from '../../core/locale';
import { Activities } from '../../shared/activities';
import { ListStatus } from '../../shared/list-status';
import { CategoryBranch } from './category-branch';

@Component({
  selector: 'app-categories',
  providers: [Activities],
  imports: [ListStatus, CategoryBranch],
  styles: `
    h1 {
      font-size: clamp(1.7rem, 3vw, 2.4rem);
      font-weight: 850;
      margin: 1.8rem 0 0.4rem;
    }
    p {
      color: #395b50;
      margin: 0 0 1.4rem;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.9rem;
    }
    li {
      border: 1px solid var(--line);
      border-radius: 1.25rem;
      padding: 0.6rem 1.2rem;
    }
  `,
  template: `
    @let t = locale.text();
    <div class="container">
      <h1>{{ t.categories }}</h1>
      <p>{{ t.categoriesIntro }}</p>
      <app-list-status [list]="activities.list" (retry)="activities.reload()" />
      <ul>
        @for (item of activities.list.items(); track item.id) {
          <li>
            <app-category-branch
              [name]="item.name"
              [path]="[item.id]"
              [initiallyOpen]="chosen() === item.id"
            />
          </li>
        }
      </ul>
    </div>
  `,
})
export class Categories {
  readonly locale = inject(Locale);
  readonly activities = inject(Activities);
  readonly chosen = signal<string | null>(null);

  constructor() {
    // The server never sees the fragment, so apply it only after the first matching render.
    const route = inject(ActivatedRoute);
    afterNextRender(() => this.chosen.set(route.snapshot.fragment));
  }
}
