import { Injectable } from '@angular/core';
import { guid } from './guid';

export type Place = { governorate: string | null; city: string | null; area: string | null };
export function emptyPlace(): Place {
  return { governorate: null, city: null, area: null };
}
export function samePlace(a: Place, b: Place) {
  return a.governorate === b.governorate && a.city === b.city && a.area === b.area;
}
@Injectable({ providedIn: 'root' })
export class Preferences {
  private readonly key = 'hn-place';
  read(): Place {
    try {
      const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null');
      return {
        governorate: guid(saved?.governorate),
        city: guid(saved?.city),
        area: guid(saved?.area),
      };
    } catch {
      return emptyPlace();
    }
  }
  write(place: Place): boolean {
    try {
      if (place.governorate) localStorage.setItem(this.key, JSON.stringify(place));
      else localStorage.removeItem(this.key);
      return true;
    } catch {
      return false;
    }
  }
}
