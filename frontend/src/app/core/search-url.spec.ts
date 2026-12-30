import { convertToParamMap } from '@angular/router';
import { expect, it } from 'vitest';
import { emptySearch, readSearch, searchParams, validSearchText } from './search-url';

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

it('restores the same search from its own address', () => {
  const state = {
    text: 'تيشرت قطن',
    place: { governorate: id(1), city: id(2), area: id(3) },
    category: [id(4), id(5)],
    sort: 'PriceAscending' as const,
    page: 3,
    size: 50,
  };
  expect(readSearch(convertToParamMap(searchParams(state)))).toEqual(state);
  expect(searchParams(emptySearch())).toEqual({});
});
it('replaces edited or incomplete values with safe defaults', () => {
  const read = (params: Record<string, string>) => readSearch(convertToParamMap(params));
  expect(
    read({
      governorate: '../admin',
      city: id(2),
      area: id(3),
      category: id(4) + ',<script>',
      sort: 'Nearest',
      page: '-1',
      size: '5000',
    }),
  ).toEqual(emptySearch());
  // An activity on its own cannot filter products.
  expect(read({ category: id(4) }).category).toEqual([]);
  expect(read({ page: '1e3' }).page).toBe(1);
});
it('applies the server limits to the search text', () => {
  expect(validSearchText('')).toBe(true);
  expect(validSearchText('تيشرت قُطن 100%')).toBe(true);
  expect(validSearchText('!!!')).toBe(false);
  expect(validSearchText('a'.repeat(41))).toBe(false);
  expect(validSearchText('a '.repeat(13))).toBe(false);
  expect(validSearchText('a\u0000b')).toBe(false);
});
