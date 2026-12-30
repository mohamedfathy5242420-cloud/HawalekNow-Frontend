export const availabilities = ['Available', 'Limited', 'Unavailable'] as const;
export type Availability = (typeof availabilities)[number];

// One result is one product in one branch, so the same product can appear with two prices.
export interface ProductSearchResult {
  productId: string;
  listingId: string;
  storeId: string;
  branchId: string;
  imageId: string;
  name: string;
  storeName: string;
  branchName: string;
  price: number;
  availability: Availability;
  lastUpdatedAt: string;
}
