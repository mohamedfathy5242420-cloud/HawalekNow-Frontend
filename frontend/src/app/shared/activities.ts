import { DestroyRef, inject, Injectable } from '@angular/core';
import { ReferenceApi } from '../core/http/reference-api';
import { Locale } from '../core/locale';
import { InitialOptions } from './initial-options';
import { OptionList } from './option-list';

@Injectable()
export class Activities {
  private readonly api = inject(ReferenceApi);
  private readonly locale = inject(Locale);
  private readonly initial = inject(InitialOptions);
  readonly list = new OptionList();

  constructor() {
    this.reload();
    inject(DestroyRef).onDestroy(() => this.list.clear());
  }

  reload() {
    this.list.load(this.initial.read('activities', this.api.activities(this.locale.lang())));
  }
}
