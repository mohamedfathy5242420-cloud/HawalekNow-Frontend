import { afterNextRender, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { ReferenceApi } from '../core/http/reference-api';
import { Locale } from '../core/locale';
import { emptyPlace, Place, Preferences, samePlace } from '../core/preferences';
import { InitialOptions } from './initial-options';
import { OptionList } from './option-list';

@Injectable()
export class PlaceState {
  private readonly api = inject(ReferenceApi);
  private readonly locale = inject(Locale);
  private readonly preferences = inject(Preferences);
  private readonly initial = inject(InitialOptions);
  private opened = false;
  private own = true;
  private desired = emptyPlace();
  readonly place = signal(emptyPlace());
  readonly saved = signal(false);
  readonly governorate = new OptionList();
  readonly city = new OptionList();
  readonly area = new OptionList();
  readonly levels = ['governorate', 'city', 'area'] as const;

  constructor() {
    this.reload('governorate');
    afterNextRender(() => {
      if (!this.opened) this.open(this.preferences.read());
    });
    inject(DestroyRef).onDestroy(() => {
      for (const list of [this.governorate, this.city, this.area]) list.clear();
    });
  }

  // A place from a shared link is shown without replacing the one saved on this device.
  open(place: Place, own = true) {
    this.opened = true;
    if (samePlace(place, this.desired)) return;
    this.own = own;
    this.desired = place;
    this.city.clear();
    this.area.clear();
    this.place.set(emptyPlace());
    this.saved.set(false);
    if (!this.governorate.loading() && !this.governorate.error()) this.restore('governorate');
  }

  reload(level: keyof Place) {
    const lang = this.locale.lang();
    const { governorate, city } = this.place();
    if (level === 'governorate') {
      this.governorate.load(this.initial.read(level, this.api.governorates(lang)), () =>
        this.restore(level),
      );
    } else if (level === 'city' && governorate) {
      this.city.load(this.api.cities(lang, governorate), () => this.restore(level));
    } else if (level === 'area' && governorate && city) {
      this.area.load(this.api.areas(lang, governorate, city), () => this.restore(level));
    }
  }

  private restore(level: keyof Place) {
    if (!this.opened) return;
    const id = this.desired[level];
    if (!id) return;
    if (!this[level].items().some((option) => option.id === id)) {
      if (this.own) this.save();
      return;
    }
    this.place.update((current) => ({ ...current, [level]: id }));
    if (level === 'governorate') this.reload('city');
    else if (level === 'city') this.reload('area');
    else this.saved.set(this.own);
  }

  // Returns whether the choice changed the place.
  choose(level: keyof Place, id: string | null) {
    if (id !== null && !this[level].items().some((option) => option.id === id)) return false;
    if (id === this.place()[level]) return false;
    this.own = true;
    if (level === 'governorate') {
      this.city.clear();
      this.area.clear();
      this.place.set({ ...emptyPlace(), governorate: id });
    } else if (level === 'city') {
      this.area.clear();
      this.place.update((p) => ({ ...p, city: id, area: null }));
    } else {
      this.place.update((p) => ({ ...p, area: id }));
    }
    this.save();
    if (id && level === 'governorate') this.reload('city');
    if (id && level === 'city') this.reload('area');
    return true;
  }

  private save() {
    this.desired = this.place();
    this.saved.set(this.preferences.write(this.desired));
  }
}
