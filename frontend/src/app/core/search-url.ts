import type { ParamMap, Params } from '@angular/router';
import { guid } from './guid';
import { emptyPlace, Place } from './preferences';

export const searchSorts = ['Relevance', 'PriceAscending', 'PriceDescending'] as const;
export type SearchSort = (typeof searchSorts)[number];
export const searchSizes = [20, 50] as const;

export interface SearchState {
  text: string;
  place: Place;
  // The activity, then each category below it. The last category filters the results.
  category: string[];
  sort: SearchSort;
  page: number;
  size: number;
}

export function emptySearch(): SearchState {
  return { text: '', place: emptyPlace(), category: [], sort: 'Relevance', page: 1, size: 20 };
}

// Every value in the address can be edited by hand, so anything unexpected becomes the default.
export function readSearch(params: ParamMap): SearchState {
  const governorate = guid(params.get('governorate'));
  const city = governorate && guid(params.get('city'));
  const area = city && guid(params.get('area'));
  const category = (params.get('category') ?? '').split(',');
  const sort = params.get('sort');
  const page = params.get('page') ?? '';
  const size = params.get('size');
  return {
    text: (params.get('q') ?? '').trim(),
    place: { governorate, city, area },
    category:
      category.length > 1 && category.length <= 12 && category.every((id) => guid(id))
        ? category
        : [],
    sort: searchSorts.find((value) => value === sort) ?? 'Relevance',
    page: /^[1-9]\d{0,4}$/.test(page) ? Number(page) : 1,
    size: searchSizes.find((value) => String(value) === size) ?? 20,
  };
}

export function searchParams(state: SearchState): Params {
  const { text, place, category, sort, page, size } = state;
  const params: Params = {};
  if (text) params['q'] = text;
  for (const level of ['governorate', 'city', 'area'] as const)
    if (place[level]) params[level] = place[level];
  if (category.length) params['category'] = category.join(',');
  if (sort !== 'Relevance') params['sort'] = sort;
  if (page > 1) params['page'] = String(page);
  if (size !== 20) params['size'] = String(size);
  return params;
}

// Same limits as the server: 160 characters, 12 words and 40 characters in a word.
export function validSearchText(text: string) {
  if (!text.trim()) return true;
  const words = text.match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];
  return (
    text.length <= 160 &&
    !/\p{Cc}/u.test(text) &&
    words.length > 0 &&
    words.length <= 12 &&
    words.every((word) => word.length <= 40)
  );
}
