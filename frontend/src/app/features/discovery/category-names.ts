import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { ReferenceApi } from '../../core/http/reference-api';
import { Language } from '../../core/language';

// The address holds IDs only, so a link can never show a name that the server did not send.
@Injectable({ providedIn: 'root' })
export class CategoryNames {
  private readonly api = inject(ReferenceApi);

  read(language: Language, path: string[]): Observable<string> {
    const [activity, ...categories] = path;
    if (!activity || !categories.length) return of('');
    const levels = [
      this.api.activities(language),
      ...categories.map((_, index) =>
        this.api.categories(language, activity, index ? categories[index - 1] : undefined),
      ),
    ];
    return forkJoin(levels).pipe(
      map((lists) => {
        const names = lists.map(
          (list, index) => list.find((option) => option.id === path[index])?.name,
        );
        return names.every(Boolean) ? names.join(' / ') : '';
      }),
      catchError(() => of('')),
    );
  }
}
