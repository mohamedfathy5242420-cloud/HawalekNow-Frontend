export const apiOrigin = 'https://127.0.0.1:5743';
export const siteOrigin = 'https://127.0.0.1:4443';
export const csrfPath = '/api/v1/identity/csrf';
const publicReads = new Set([
  '/api/v1/catalog/activities',
  '/api/v1/catalog/categories',
  '/api/v1/locations/governorates',
  '/api/v1/locations/cities',
  '/api/v1/locations/areas',
  '/api/v1/search/products',
]);
const id = '[\\da-f]{8}-(?:[\\da-f]{4}-){3}[\\da-f]{12}';
const productImage = new RegExp(`^/api/v1/products/${id}/images/${id}/(?:display|thumbnail)$`, 'i');

// Reads that never need a cookie.
export const publicRead = (path: string) => publicReads.has(path) || productImage.test(path);
