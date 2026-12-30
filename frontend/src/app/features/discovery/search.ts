import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, Subject, switchMap, tap } from 'rxjs';
import { Locale } from '../../core/locale';
import { Place, Preferences, samePlace } from '../../core/preferences';
import {
  emptySearch,
  readSearch,
  searchParams,
  SearchState,
  validSearchText,
} from '../../core/search-url';
import { ListStatus } from '../../shared/list-status';
import { OptionList } from '../../shared/option-list';
import { PlaceFields } from '../../shared/place-fields';
import { PlaceState } from '../../shared/place-state';
import { SearchBox } from '../../shared/search-box';
import { CategoryNames } from './category-names';
import { ProductSearchResult } from './models/ProductSearchResult';
import { ProductCard } from './product-card';
import { SearchApi } from './search-api';

// The address is the only source of the search. Every change navigates, then the address
// loads the results, so back, forward and shared links all follow the same path.
@Component({
  selector: 'app-search',
  templateUrl: './search.html',
  styleUrl: './search.scss',
  providers: [PlaceState],
  imports: [RouterLink, ListStatus, PlaceFields, SearchBox, ProductCard],
})
export class Search {
  readonly locale = inject(Locale);
  readonly state = signal(emptySearch());
  readonly valid = signal(true);
  readonly categoryName = signal('');
  readonly products = new OptionList<ProductSearchResult>();
  readonly hasMore = signal(false);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly api = inject(SearchApi);
  private readonly router = inject(Router);
  private readonly places = inject(PlaceState);
  private readonly preferences = inject(Preferences);
  private readonly names = inject(CategoryNames);
  private readonly category = new Subject<string[]>();

  constructor() {
    this.category
      .pipe(
        distinctUntilChanged((a, b) => a.join() === b.join()),
        switchMap((path) => {
          this.categoryName.set('');
          return this.names.read(this.locale.lang(), path);
        }),
        takeUntilDestroyed(),
      )
      .subscribe((name) => this.categoryName.set(name));
    inject(ActivatedRoute)
      .queryParamMap.pipe(map(readSearch), takeUntilDestroyed())
      .subscribe((state) => this.open(state));
    inject(DestroyRef).onDestroy(() => this.products.clear());
  }

  private open(state: SearchState) {
    const saved = this.preferences.read();
    if (!state.place.governorate && saved.governorate) {
      this.go({ ...state, place: saved }, true);
      return;
    }
    this.state.set(state);
    this.places.open(state.place, samePlace(state.place, saved));
    this.category.next(state.category);
    this.load();
  }

  load() {
    const state = this.state();
    this.valid.set(validSearchText(state.text));
    this.hasMore.set(false);
    if (!state.place.area || !this.valid()) {
      this.products.clear();
      return;
    }
    this.products.load(
      this.api.products(state, state.place.area).pipe(
        tap((page) => this.hasMore.set(page.hasMore)),
        map((page) => page.items),
      ),
    );
  }

  searchFor(text: string) {
    this.go({ ...this.state(), text, page: 1 });
  }

  // The search and the filters stay. An unfinished place does not add a step to browser history.
  move(place: Place) {
    this.go({ ...this.state(), place, page: 1 }, !this.state().place.area);
  }

  removeCategory() {
    this.go({ ...this.state(), category: [], page: 1 });
  }

  // The new page starts at its first result, for the eyes and for screen readers.
  turn(page: number) {
    this.go({ ...this.state(), page });
    const heading = this.heading().nativeElement;
    heading.scrollIntoView();
    heading.focus({ preventScroll: true });
  }

  private go(state: SearchState, replaceUrl = false) {
    void this.router.navigate(['/', this.locale.lang(), 'search'], {
      queryParams: searchParams(state),
      replaceUrl,
    });
  }
}
