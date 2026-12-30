import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { Client, ensureCategories, pick } from './local-api.mjs';
import { activities, buildMarket, districts, imagePrefix } from './market-data.mjs';
import { productPicture } from './pictures.mjs';

// Thousands of products would take hours through the API limits, so this writes them to
// the owned local test database directly. It never connects to any other server.
const state = join(process.env.P10_ROOT, 'private');
const done = join(state, 'p12-market.json');
const { owner, password } = JSON.parse(readFileSync(join(state, 'config.json'), 'utf8'));
if (!/^[0-9a-f]{32}$/.test(owner)) throw new Error('Invalid P10 marker');
const container = 'hn-p10-sql-' + owner;
const docker = (...args) =>
  execFileSync('docker', args, {
    encoding: 'utf8',
    env: { ...process.env, SQLCMDPASSWORD: password },
    maxBuffer: 1 << 24,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

function sql(query) {
  const tool = ['/opt/mssql-tools18/bin/sqlcmd', '-S', 'localhost', '-U', 'sa', '-C', '-b', '-I'];
  const options = ['-h', '-1', '-W', '-d', 'HN_P11_' + owner, '-Q'];
  const text = 'SET NOCOUNT ON; SET XACT_ABORT ON; ' + query;
  return docker('exec', '--env', 'SQLCMDPASSWORD', container, ...tool, ...options, text).trim();
}

async function readAreas(client) {
  const areas = [];
  const governorates = await client.list('locations/governorates?language=en');
  for (const governorate of new Set(districts.map((item) => item.governorate))) {
    const governorateId = pick(governorates, governorate);
    const parent = `language=en&governorateId=${governorateId}`;
    const cities = await client.list('locations/cities?' + parent);
    for (const district of districts.filter((item) => item.governorate === governorate)) {
      const cityId = pick(cities, district.city);
      const found = await client.list(`locations/areas?${parent}&cityId=${cityId}`);
      // A fixed order and a spiral give each area its own place near the district centre.
      found.sort((a, b) => (a.name < b.name ? -1 : 1));
      found.forEach(({ id }, index) => {
        const distance = 0.0035 * Math.sqrt(index);
        areas.push({
          id,
          cityId,
          governorateId,
          weight: district.weight,
          latitude: district.latitude + distance * Math.sin(index * 2.4),
          longitude: district.longitude + distance * Math.cos(index * 2.4),
        });
      });
    }
  }
  return areas;
}

// The API reads an image only when its record matches and the file is private.
function writePictures(products) {
  const files = join(state, 'files');
  const marker = readFileSync(join(files, '.hawaleknow-owner'), 'utf8').split(':')[1];
  const installation = marker.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  const drawings = new Map();
  const draw = (product, size) => {
    const name = [product.picture, product.color, size].join();
    if (!drawings.has(name)) {
      const bytes = productPicture(product.picture, product.color, size);
      const hash = createHash('sha256').update(bytes).digest('hex').toUpperCase();
      drawings.set(name, { bytes, hash });
    }
    return drawings.get(name);
  };
  const save = (key, extension, content) => {
    const path = join(files, `${key}.${extension}`);
    writeFileSync(path, content, { mode: 0o600 });
    if (process.platform !== 'win32') chmodSync(path, 0o600);
  };
  for (const product of products) {
    for (const [variant, size] of [
      ['display', 640],
      ['thumbnail', 320],
    ]) {
      const { bytes, hash } = draw(product, size);
      const Key = product[variant];
      product[variant + 'Length'] = bytes.length;
      save(Key, 'png', bytes);
      const record = { Installation: installation, Key, Sha256: hash, Width: size, Height: size };
      const CreatedAt = new Date().toISOString();
      save(Key, 'json', JSON.stringify({ ...record, Length: bytes.length, CreatedAt }));
    }
  }
  if (process.platform !== 'win32') return;
  const user = execFileSync('whoami', ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' });
  const sid = /S-1-[\d-]+/.exec(user)[0];
  const access = ['/inheritance:r', '/grant:r', `*${sid}:F`, '/q'];
  execFileSync('icacls', [join(files, imagePrefix + '*'), ...access], { maxBuffer: 1 << 26 });
}

const columns = {
  shops: `[user] uniqueidentifier,account uniqueidentifier,id uniqueidentifier,login varchar(64),
    activityId uniqueidentifier,name nvarchar(200),phone varchar(16)`,
  branches: `id uniqueidentifier,shop uniqueidentifier,name nvarchar(200),address nvarchar(600),
    governorate uniqueidentifier,city uniqueidentifier,area uniqueidentifier,latitude float,
    longitude float,phone varchar(16)`,
  products: `id uniqueidentifier,image uniqueidentifier,display varchar(32),thumbnail varchar(32),
    displayLength bigint,thumbnailLength bigint,shop uniqueidentifier,
    categoryId uniqueidentifier,name nvarchar(200),details nvarchar(4000),minutes int`,
  listings: `id uniqueidentifier,product uniqueidentifier,shop uniqueidentifier,
    branch uniqueidentifier,price decimal(18,2),availability int,minutes int`,
};
const table = (name) =>
  `SELECT * INTO #${name} FROM OPENJSON(@json,'$.${name}') WITH(${columns[name]});`;

// The accounts have no password, so nobody can sign in with them.
const insert = `
DECLARE @json nvarchar(max)=(SELECT BulkColumn FROM OPENROWSET(BULK '/tmp/market.json',SINGLE_CLOB) f);
DECLARE @now datetimeoffset=SYSUTCDATETIME();
DECLARE @hours nvarchar(max)=(SELECT TOP 1 Hours FROM merchants.Branches WHERE Hours LIKE '%10:00%' ORDER BY Id);
IF @hours IS NULL THROW 51000,'Prepare the sample shops first.',1;
${Object.keys(columns).map(table).join('\n')}
BEGIN TRAN;
INSERT [identity].Users(Id,AccountType,AccessStatus,TermsAcceptedAt,UserName,NormalizedUserName,Email,
  NormalizedEmail,EmailConfirmed,SecurityStamp,ConcurrencyStamp,PhoneNumberConfirmed,TwoFactorEnabled,
  LockoutEnabled,AccessFailedCount)
SELECT [user],2,1,@now,login,UPPER(login),login+'@example.test',UPPER(login+'@example.test'),1,
  CONVERT(varchar(36),NEWID()),CONVERT(varchar(36),NEWID()),0,0,1,0 FROM #shops;
INSERT merchants.Accounts(Id,UserId,Status) SELECT account,[user],3 FROM #shops;
INSERT merchants.Stores(Id,MerchantAccountId,ActivityId,Name,Phone,WhatsApp,IsHidden,IsSuspended)
SELECT id,account,activityId,name,phone,phone,0,0 FROM #shops;
INSERT merchants.Branches(Id,StoreId,Kind,Name,Address,GovernorateId,CityId,AreaId,Position,Phone,
  WhatsApp,PublicFixedAddressConfirmed,Hours)
SELECT id,shop,1,name,address,governorate,city,area,geography::Point(latitude,longitude,4326),phone,
  phone,1,@hours FROM #branches;
INSERT catalog.Products(Id,StoreId,CategoryId,Name,Details,Status,IsHidden,CreatedAt,LastUpdatedAt)
SELECT id,shop,categoryId,name,details,2,0,DATEADD(minute,-minutes,@now),DATEADD(minute,-minutes,@now)
FROM #products;
INSERT catalog.ProductImages(Id,ProductId,DisplayKey,DisplayWidth,DisplayHeight,DisplayLength,
  ThumbnailKey,ThumbnailWidth,ThumbnailHeight,ThumbnailLength,Position,IsPrimary,CreatedAt)
SELECT image,id,display,640,640,displayLength,thumbnail,320,320,thumbnailLength,1,1,@now FROM #products;
INSERT catalog.ProductListings(Id,ProductId,StoreId,BranchId,Price,Availability,LastUpdatedAt)
SELECT id,product,shop,branch,price,availability,DATEADD(minute,-minutes,@now) FROM #listings;
COMMIT;`;

async function categoryIds(admin) {
  const known = await admin.list('catalog/activities?language=en');
  const ids = {};
  for (const { name, categories } of activities) {
    const activityId = pick(known, name);
    ids[name] = { activityId, ...(await ensureCategories(admin, categories, activityId)) };
  }
  return ids;
}

function writeMarket(market, ids) {
  for (const shop of market.shops) shop.activityId = ids[shop.activity].activityId;
  for (const product of market.products)
    product.categoryId = ids[product.activity][product.category];
  const file = join(state, 'market.json');
  // SQL Server reads the file byte by byte, so every letter outside ASCII is escaped.
  const escape = (letter) => '\\u' + letter.charCodeAt(0).toString(16).padStart(4, '0');
  writeFileSync(file, JSON.stringify(market).replace(/[^\x20-\x7e]/g, escape));
  try {
    chmodSync(file, 0o644);
    docker('cp', file, container + ':/tmp/market.json');
    sql(insert);
  } finally {
    rmSync(file);
    docker('exec', '--user', 'root', container, 'rm', '-f', '/tmp/market.json');
  }
}

async function searchable(admin, market, ids) {
  // Any category change asks the API to refresh the search index now.
  await ensureCategories(
    admin,
    [{ ar: 'منتجات متنوعة', en: 'Other items' }],
    ids['Car spare parts'].activityId,
  );
  const product = market.products.at(-1);
  const branch = market.branches.findLast((item) => item.shop === product.shop);
  const query = `search/products?areaId=${branch.area}&pageSize=50&text=`;
  const visitor = new Client();
  const deadline = Date.now() + 600000;
  for (;;) {
    const page = await visitor.call('GET', query + encodeURIComponent(product.name));
    if (page.items.length) return;
    if (Date.now() > deadline) throw new Error('Search is not updated yet');
    await pause(3000);
  }
}

async function run() {
  if (existsSync(done)) {
    console.log('The large sample market already exists.');
    return;
  }
  console.log('Preparing the large sample market. This happens once.');
  const label = docker('inspect', '--format', '{{index .Config.Labels "hn.p10"}}', container);
  if (label.trim() !== owner) throw new Error('Foreign SQL container');
  const admin = new Client();
  await admin.login('Admin', JSON.parse(readFileSync(join(state, 'p11-admin.json'), 'utf8')));
  const ids = await categoryIds(admin);
  const market = buildMarket(await readAreas(admin));
  const { shops, branches, products, listings } = market;
  // One transaction adds everything, so either no market shop exists or all of them do.
  const existing = Number(
    sql("SELECT COUNT(*) FROM [identity].Users WHERE NormalizedUserName LIKE 'MARKET-%'"),
  );
  if (!existing) {
    writePictures(products);
    console.log('Pictures ready.');
    writeMarket(market, ids);
    console.log('Shops saved. Waiting for search.');
  } else if (existing !== shops.length) throw new Error('Unexpected market accounts');
  await searchable(admin, market, ids);
  writeFileSync(done, JSON.stringify({ version: 1, shops: shops.length }), { mode: 0o600 });
  console.log(
    `Market ready: ${shops.length} shops, ${branches.length} branches, ` +
      `${products.length} products, ${listings.length} prices.`,
  );
}
run().catch((error) => {
  // Docker errors repeat the command, which holds no password.
  console.error('The large sample market is not complete.', error.stderr || error.message);
  process.exitCode = 1;
});
