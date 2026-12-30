import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { Mailbox } from '../e2e/mailbox.ts';
import { Client, ensureCategories, pick } from './local-api.mjs';
import { samplePicture } from './png.mjs';
import { sampleAreas, sampleShops } from './sample-catalog.mjs';

// Every step looks for its result first, so a second run continues after an interruption.
const state = join(process.env.P10_ROOT, 'private');
const file = join(state, 'p12-catalog.json');
const record = existsSync(file)
  ? JSON.parse(readFileSync(file, 'utf8'))
  : { done: false, shops: {} };
const save = () => writeFileSync(file, JSON.stringify(record, null, 2), { mode: 0o600 });

async function readPlaces(client) {
  const governorateId = pick(
    await client.list('locations/governorates?language=en'),
    sampleAreas.governorate,
  );
  const parent = `language=en&governorateId=${governorateId}`;
  const cityId = pick(await client.list('locations/cities?' + parent), sampleAreas.city);
  const areas = await client.list(`locations/areas?${parent}&cityId=${cityId}`);
  return { governorateId, cityId, area: (name) => pick(areas, name) };
}

async function ensureAccount(key) {
  let account = record.shops[key];
  // Codes expire, so an account that was never confirmed is replaced.
  if (!account?.confirmed) {
    const username = 'p11' + randomUUID().replaceAll('-', '');
    account = {
      username,
      email: username + '@example.test',
      password: randomBytes(18).toString('base64url'),
      confirmed: false,
    };
    record.shops[key] = account;
    save();
    const visitor = new Client();
    const { email, password } = account;
    await visitor.call('POST', 'identity/merchants/register', {
      username,
      email,
      password,
      acceptTerms: true,
    });
    const code = await new Mailbox(email).next();
    await visitor.call('POST', 'identity/email/verify', { accountType: 'Merchant', email, code });
    account.confirmed = true;
    save();
  }
  const merchant = new Client();
  await merchant.login('Merchant', account);
  return { merchant, email: account.email };
}

async function ensureProduct(merchant, storeId, existing, spec, categoryId, branchIds) {
  const known = existing.find((item) => item.name === spec.name);
  if (known?.status === 'Published') return;
  let product = known
    ? await merchant.call('GET', 'merchants/products/' + known.id)
    : await merchant.call('POST', `merchants/stores/${storeId}/products`, {
        name: spec.name,
        details: spec.details,
        categoryId,
      });
  const path = 'merchants/products/' + product.id;
  if (!product.images.length) {
    const form = new FormData();
    form.set('RowVersion', product.rowVersion);
    form.set('File', new Blob([samplePicture(spec.color)], { type: 'image/png' }), 'sample.png');
    product = await merchant.call('POST', path + '/images', form);
  }
  for (const [index, price] of spec.prices.entries()) {
    const branchId = branchIds[index];
    if (price === null || product.listings.some((item) => item.branchId === branchId)) continue;
    product = await merchant.call('PUT', `${path}/listings/${branchId}`, {
      productRowVersion: product.rowVersion,
      price,
      availability: spec.stock[index] ?? 'Available',
    });
  }
  await merchant.call('POST', path + '/publish', { rowVersion: product.rowVersion });
}

async function ensureShop(admin, shop, activities, places) {
  const activityId = pick(activities, shop.activity);
  const categories = await ensureCategories(admin, shop.categories, activityId);
  const { merchant, email } = await ensureAccount(shop.key);
  const pending = await admin.list('admin/merchants?status=Pending');
  const review = pending.find((item) => item.email === email);
  if (review)
    await admin.call('POST', `admin/merchants/${review.id}/approve`, {
      rowVersion: review.rowVersion,
    });
  const store =
    (await merchant.call('GET', 'merchants/store', undefined, 404)) ??
    (await merchant.call('POST', 'merchants/store', {
      activityId,
      details: { name: shop.name, phone: shop.phone, whatsApp: shop.phone },
    }));
  const branchPath = `merchants/stores/${store.id}/branches`;
  const branches = await merchant.list(branchPath);
  const branchIds = [];
  for (const { name, address, area, latitude, longitude, closed } of shop.branches) {
    const periods = closed ? [] : [{ opens: '10:00', closes: '22:00' }];
    const branch =
      branches.find((item) => item.name === name) ??
      (await merchant.call('POST', branchPath, {
        kind: 'Branch',
        name,
        address,
        governorateId: places.governorateId,
        cityId: places.cityId,
        areaId: places.area(area),
        latitude,
        longitude,
        publicFixedAddressConfirmed: true,
        hours: Array.from({ length: 7 }, (_, day) => ({ day, closed, periods })),
      }));
    branchIds.push(branch.id);
  }
  const products = await merchant.list(`merchants/stores/${store.id}/products`);
  for (const spec of shop.products)
    await ensureProduct(merchant, store.id, products, spec, categories[spec.category], branchIds);
  console.log(`Sample shop ${shop.key} ready.`);
}

async function searchable(places) {
  const visitor = new Client();
  const areaId = places.area(sampleAreas.east);
  for (const { products } of sampleShops) {
    // The last product of a shop reaches the search index after the ones before it.
    const text = encodeURIComponent(products.at(-1).name);
    const deadline = Date.now() + 180000;
    while (
      !(await visitor.call('GET', `search/products?areaId=${areaId}&text=${text}`)).items.length
    ) {
      if (Date.now() > deadline) throw new Error('Search is not updated yet');
      await pause(3000);
    }
  }
}

async function run() {
  if (record.done) {
    console.log('Sample shops already exist.');
    return;
  }
  console.log('Preparing sample shops. The first time takes a few minutes.');
  const admin = new Client();
  await admin.login('Admin', JSON.parse(readFileSync(join(state, 'p11-admin.json'), 'utf8')));
  const activities = await admin.list('catalog/activities?language=en');
  const places = await readPlaces(admin);
  await Promise.all(sampleShops.map((shop) => ensureShop(admin, shop, activities, places)));
  await searchable(places);
  record.done = true;
  save();
  console.log('Sample shops are ready in Cairo, Maadi, al-Sarayat al-Sharqiya.');
}
run().catch((error) => {
  console.error('Sample shops are not complete. Start again to continue.', error.message);
  process.exitCode = 1;
});
