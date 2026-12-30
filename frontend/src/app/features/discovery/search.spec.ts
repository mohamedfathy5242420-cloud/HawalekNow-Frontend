import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, expect, it, vi } from 'vitest';
import { ApiFailure } from '../../core/http/api-failure';
import { ReferenceApi } from '../../core/http/reference-api';
import { Search } from './search';
import { SearchApi } from './search-api';

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const governorate = { id: id(1), name: 'القاهرة' };
const city = { id: id(2), name: 'المعادي' };
const areas = [
  { id: id(3), name: 'الأولى' },
  { id: id(4), name: 'الثانية' },
];
const place = `governorate=${id(1)}&city=${id(2)}&area=${id(3)}`;
const item = (name: string, price = 250) => ({
  productId: id(5),
  listingId: name + price,
  storeId: id(6),
  branchId: id(7),
  imageId: id(9),
  name,
  storeName: 'متجر',
  branchName: 'فرع',
  price,
  availability: 'Available' as const,
  lastUpdatedAt: '2026-12-30T10:00:00Z',
});
const page = (...items: ReturnType<typeof item>[]) => ({ items, page: 1, hasMore: false });
const products = vi.fn<SearchApi['products']>();

beforeEach(() => {
  localStorage.clear();
  products.mockReset().mockReturnValue(of(page(item('تيشرت'))));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'ar/search', component: Search }]),
      { provide: SearchApi, useValue: { products } },
      {
        provide: ReferenceApi,
        useValue: {
          activities: () => of([{ id: id(8), name: 'ملابس' }]),
          categories: () => of([{ id: id(9), name: 'رجالي' }]),
          governorates: () => of([governorate]),
          cities: () => of([city]),
          areas: () => of(areas),
        },
      },
    ],
  });
});
async function open(query: string) {
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/ar/search?' + query, Search);
  await harness.fixture.whenStable();
  return { harness, page, text: () => harness.routeNativeElement!.textContent! };
}

it('asks for an area before it searches', async () => {
  const { text } = await open('q=تيشرت');
  expect(products).not.toHaveBeenCalled();
  expect(text()).toContain('اختر المحافظة والحي والمنطقة');
});
it('shows each branch price and names the category from the server', async () => {
  products.mockReturnValue(of(page(item('تيشرت', 250), item('تيشرت', 199.5))));
  const { text } = await open(`q=تيشرت&${place}&category=${id(8)},${id(9)}`);
  expect(products.mock.calls[0]?.[0].category.at(-1)).toBe(id(9));
  expect(text()).toContain('250');
  expect(text()).toContain('199.50');
  expect(text()).toContain('ملابس / رجالي');
});
it('keeps the words and category and returns to page one when the area changes', async () => {
  const { harness, page: search } = await open(
    `q=تيشرت&${place}&category=${id(8)},${id(9)}&sort=PriceAscending&page=4`,
  );
  search.move({ governorate: id(1), city: id(2), area: id(4) });
  await harness.fixture.whenStable();
  const params = TestBed.inject(Router).parseUrl(TestBed.inject(Router).url).queryParams;
  expect(params).toEqual({
    q: 'تيشرت',
    governorate: id(1),
    city: id(2),
    area: id(4),
    category: `${id(8)},${id(9)}`,
    sort: 'PriceAscending',
  });
});
it('turns the pages and keeps the search', async () => {
  const scroll = vi.fn();
  HTMLElement.prototype.scrollIntoView = scroll;
  products.mockReturnValueOnce(of({ ...page(item('الأول')), hasMore: true }));
  const { harness, text } = await open(`q=تيشرت&${place}&sort=PriceAscending`);
  const buttons = () =>
    [...harness.routeNativeElement!.querySelectorAll('nav button')] as HTMLButtonElement[];
  expect(buttons().map((button) => button.disabled)).toEqual([true, false]);
  buttons()[1]!.click();
  await harness.fixture.whenStable();
  expect(products.mock.lastCall?.[0]).toMatchObject({
    text: 'تيشرت',
    sort: 'PriceAscending',
    page: 2,
  });
  expect(scroll).toHaveBeenCalledOnce();
  expect(text()).toContain('صفحة 2');
  expect(buttons().map((button) => button.disabled)).toEqual([false, true]);
});
it('shows the picture of each product and hides a missing one', async () => {
  const { harness } = await open('q=تيشرت&' + place);
  const picture = () => harness.routeNativeElement!.querySelector('img');
  expect(picture()!.getAttribute('src')).toBe(
    `/api/v1/products/${id(5)}/images/${id(9)}/thumbnail`,
  );
  picture()!.dispatchEvent(new Event('error'));
  await harness.fixture.whenStable();
  expect(picture()).toBeNull();
});
it('ignores a slow answer after a newer search', async () => {
  const slow = new Subject<ReturnType<typeof page>>();
  products.mockReturnValueOnce(slow);
  const { harness, page: search, text } = await open('q=قديم&' + place);
  search.searchFor('جديد');
  await harness.fixture.whenStable();
  slow.next(page(item('نتيجة قديمة')));
  await harness.fixture.whenStable();
  expect(slow.observed).toBe(false);
  expect(text()).toContain('تيشرت');
  expect(text()).not.toContain('نتيجة قديمة');
});
it('separates an empty result from a failure that can be retried', async () => {
  products.mockReturnValueOnce(of(page()));
  const { harness, page: search, text } = await open('q=زرافة&' + place);
  expect(text()).toContain('لا توجد منتجات مطابقة');
  products.mockReturnValueOnce(throwError(() => new ApiFailure(null)));
  search.load();
  await harness.fixture.whenStable();
  expect(text()).toContain('حاول تاني');
});
it('fills a missing area from this device without adding a history step', async () => {
  localStorage.setItem(
    'hn-place',
    JSON.stringify({ governorate: id(1), city: id(2), area: id(3) }),
  );
  await open('q=تيشرت');
  expect(TestBed.inject(Router).url).toContain('area=' + id(3));
  expect(products).toHaveBeenCalledTimes(1);
});
