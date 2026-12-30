import { isPlatformServer } from '@angular/common';
import { inject, Injectable, makeStateKey, PLATFORM_ID, TransferState } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { Locale } from '../core/locale';
import { Option } from '../core/option';

@Injectable({ providedIn: 'root' })
export class InitialOptions {
  private readonly locale = inject(Locale);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));
  private readonly transfer = inject(TransferState);

  // Only projected public names and IDs cross hydration. No HTTP headers or user choices.
  read(key: 'activities' | 'governorate', request: Observable<Option[]>) {
    const stateKey = makeStateKey<Option[]>(key + '-' + this.locale.lang());
    if (this.transfer.hasKey(stateKey)) {
      const options = this.transfer.get(stateKey, []);
      this.transfer.remove(stateKey);
      return of(options);
    }
    return request.pipe(
      tap((items) => {
        if (this.server) this.transfer.set(stateKey, items);
      }),
    );
  }
}
