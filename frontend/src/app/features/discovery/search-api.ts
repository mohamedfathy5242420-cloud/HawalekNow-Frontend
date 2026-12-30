import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { SearchState } from '../../core/search-url';
import { availabilities, ProductSearchResult } from './models/ProductSearchResult';

interface Page {
  items: ProductSearchResult[];
  page: number;
  hasMore: boolean;
}

@Injectable({ providedIn: 'root' })
export class SearchApi {
  private readonly http = inject(HttpClient);

  products(state: SearchState, areaId: string) {
    const params: Record<string, string | number> = {
      areaId,
      sort: state.sort,
      page: state.page,
      pageSize: state.size,
    };
    const categoryId = state.category.at(-1);
    if (state.text) params['text'] = state.text;
    if (categoryId) params['categoryId'] = categoryId;
    return this.http.get<Page>('/api/v1/search/products', { params }).pipe(
      map((data) => {
        if (
          data.page !== state.page ||
          typeof data.hasMore !== 'boolean' ||
          !Array.isArray(data.items) ||
          !data.items.every(
            (item) =>
              typeof item.listingId === 'string' &&
              typeof item.imageId === 'string' &&
              typeof item.name === 'string' &&
              Number.isFinite(item.price) &&
              availabilities.includes(item.availability),
          )
        )
          throw new Error('Invalid search page');
        return data;
      }),
    );
  }
}
