import { signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ApiFailure } from '../core/http/api-failure';
import { Option } from '../core/option';

export class OptionList<T = Option> {
  readonly items = signal<T[]>([]);
  readonly loading = signal(false);
  readonly error = signal<ApiFailure | null>(null);
  private current?: Subscription;

  clear() {
    this.current?.unsubscribe();
    this.items.set([]);
    this.error.set(null);
    this.loading.set(false);
  }

  // A newer request cancels the older one, so a slow answer never replaces a recent one.
  load(source: Observable<T[]>, ready?: (data: T[]) => void) {
    if ((this.error()?.retryAt ?? 0) > Date.now()) return;
    this.clear();
    this.loading.set(true);
    this.current = source.subscribe({
      next: (options) => {
        this.items.set(options);
        this.loading.set(false);
        ready?.(options);
      },
      error: (problem) => {
        this.loading.set(false);
        this.error.set(problem instanceof ApiFailure ? problem : new ApiFailure(null));
      },
    });
  }
}
