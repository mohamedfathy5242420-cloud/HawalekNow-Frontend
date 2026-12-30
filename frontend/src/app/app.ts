import { Locale } from './core/locale';
import { Component, afterNextRender, computed, inject, DOCUMENT } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

@Component({ selector: 'app-root', imports: [RouterOutlet, RouterLink], templateUrl: './app.html' })
export class App {
  readonly locale = inject(Locale);
  private router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  readonly alternatePath = computed(() => {
    const path = this.url().split(/[?#]/)[0] ?? '';
    return /^\/(ar|en)(\/|$)/.test(path)
      ? '/' + this.locale.alternate() + path.slice(3)
      : '/' + this.locale.alternate();
  });
  // Changing the language keeps a search. Other pages drop their address parameters.
  readonly alternateQuery = computed(() =>
    /^\/(ar|en)\/search\?/.test(this.url()) ? this.router.parseUrl(this.url()).queryParams : {},
  );
  constructor() {
    const doc = inject(DOCUMENT);
    afterNextRender(() => (doc.documentElement.dataset['interactive'] = 'true'));
  }
}
