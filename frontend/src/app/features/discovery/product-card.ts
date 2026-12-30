import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Locale } from '../../core/locale';
import { ProductSearchResult } from './models/ProductSearchResult';

@Component({
  selector: 'app-product-card',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      height: 100%;
      padding: 0.6rem 0.6rem 1rem;
      border: 1px solid var(--line);
      border-radius: 1.25rem;
      overflow-wrap: anywhere;
    }
    .picture {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 4 / 3;
      object-fit: contain;
      border-radius: 0.8rem;
      background: #f3f5f1;
      margin-bottom: 0.4rem;
    }
    h3,
    p,
    .foot {
      margin-inline: 0.6rem;
    }
    h3,
    p {
      margin-block: 0;
      line-height: 1.6;
    }
    h3 {
      font-size: 1.12rem;
      font-weight: 800;
    }
    .price {
      font-size: 1.3rem;
      font-weight: 850;
      color: var(--green);
    }
    .shop {
      color: #395b50;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
      justify-content: space-between;
      margin-top: auto;
      padding-top: 0.5rem;
      font-size: 0.875rem;
      color: #50685f;
    }
    .stock {
      padding: 0.15rem 0.75rem;
      border-radius: 1rem;
      font-weight: 700;
      color: #00583a;
      background: #e3f8eb;
    }
    .Limited {
      color: #6d4300;
      background: #fff1d6;
    }
    .Unavailable {
      color: #872d22;
      background: #fdeae7;
    }
  `,
  template: `
    @let t = locale.text();
    @let item = product();
    @if (picture(); as address) {
      <img
        class="picture"
        [src]="address"
        width="320"
        height="240"
        alt=""
        loading="lazy"
        (error)="picture.set('')"
      />
    } @else {
      <span class="picture"></span>
    }
    <h3>{{ item.name }}</h3>
    <p class="price">{{ price() }}</p>
    <p class="shop">{{ item.storeName }} · {{ item.branchName }}</p>
    <div class="foot">
      <span class="stock" [class]="item.availability">{{ t[item.availability] }}</span>
      <span>{{ t.updated }} {{ updated() }}</span>
    </div>
  `,
})
export class ProductCard {
  readonly locale = inject(Locale);
  readonly product = input.required<ProductSearchResult>();
  // The name is next to the picture, so the picture needs no description of its own.
  readonly picture = linkedSignal(() => {
    const { productId, imageId } = this.product();
    return `/api/v1/products/${productId}/images/${imageId}/thumbnail`;
  });
  private readonly region = computed(() =>
    this.locale.lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG',
  );
  readonly price = computed(() =>
    new Intl.NumberFormat(this.region(), {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: Number.isInteger(this.product().price) ? 0 : 2,
    }).format(this.product().price),
  );
  readonly updated = computed(() => {
    const date = new Date(this.product().lastUpdatedAt);
    return Number.isNaN(date.getTime())
      ? ''
      : new Intl.DateTimeFormat(this.region(), { dateStyle: 'medium' }).format(date);
  });
}
