import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Locale } from '../../core/locale';
import { emptySearch, searchParams } from '../../core/search-url';
import { Activities } from '../../shared/activities';
import { ListStatus } from '../../shared/list-status';
import { PlaceFields } from '../../shared/place-fields';
import { PlaceState } from '../../shared/place-state';
import { SearchBox } from '../../shared/search-box';
import { ActivityIcon } from './activity-icon';

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.scss',
  providers: [Activities, PlaceState],
  imports: [RouterLink, PlaceFields, SearchBox, ActivityIcon, ListStatus],
})
export class Home {
  readonly locale = inject(Locale);
  readonly activities = inject(Activities);
  private readonly place = inject(PlaceState).place;
  private readonly router = inject(Router);

  search(text: string) {
    void this.router.navigate(['/', this.locale.lang(), 'search'], {
      queryParams: searchParams({ ...emptySearch(), text, place: this.place() }),
    });
  }
}
