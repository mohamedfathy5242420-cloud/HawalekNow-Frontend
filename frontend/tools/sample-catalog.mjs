// Fictional shops for local testing. The 019 prefix is not a mobile network in Egypt.
const east = 'Maadi al-Sarayat al-Sharqiya';
const west = 'Maadi al-Sarayat al-Gharbiya';
export const sampleAreas = { governorate: 'Cairo', city: 'Maadi', east, west };

const branch = (name, area, latitude, longitude, closed = false) => ({
  name,
  area,
  address: name + '، المعادي، عنوان تجريبي',
  latitude,
  longitude,
  closed,
});
// Prices follow the order of the branches. null means the branch does not sell the product.
const product = (name, details, category, color, prices, stock = []) => ({
  name,
  details,
  category,
  color,
  prices,
  stock,
});

export const sampleShops = [
  {
    key: 'clothes',
    name: 'أزياء النيل التجريبي',
    phone: '01900000001',
    activity: 'Clothing and accessories',
    categories: [
      { ar: 'ملابس رجالي', en: 'Men' },
      { ar: 'تيشرتات', en: 'T-shirts', parent: 'Men' },
      { ar: 'بنطلونات', en: 'Trousers', parent: 'Men' },
      { ar: 'ملابس حريمي', en: 'Women' },
    ],
    branches: [
      branch('فرع شارع 9', east, 29.9601, 31.2571),
      branch('فرع دجلة', east, 29.9612, 31.2745),
      branch('فرع الكورنيش', west, 29.9575, 31.2492, true),
    ],
    products: [
      product(
        'تيشرت قطن أبيض',
        'تيشرت سادة، cotton T-shirt',
        'T-shirts',
        [90, 150, 200],
        [250, 230, 240],
      ),
      product(
        'تيشرت بولو أخضر',
        'قطن بياقة، polo shirt',
        'T-shirts',
        [0, 130, 85],
        [380, 395, null],
        ['Available', 'Limited'],
      ),
      product(
        'بنطلون جينز أزرق',
        'قصة مستقيمة، blue jeans',
        'Trousers',
        [40, 70, 140],
        [650, 620, 640],
      ),
      product(
        'بنطلون قماش بيج',
        'مناسب للعمل، beige trousers',
        'Trousers',
        [190, 160, 110],
        [540, 540, null],
        ['Unavailable'],
      ),
      product('فستان صيفي', 'قماش خفيف، summer dress', 'Women', [215, 90, 120], [890, null, 850]),
      product(
        'بلوزة كتان',
        'أكمام طويلة، linen blouse',
        'Women',
        [150, 110, 190],
        [470, 455, null],
      ),
    ],
  },
  {
    key: 'phones',
    name: 'موبايل زون التجريبي',
    phone: '01900000002',
    activity: 'Electronics and mobile phones',
    categories: [
      { ar: 'موبايلات', en: 'Mobile phones' },
      { ar: 'إكسسوارات موبايل', en: 'Phone accessories' },
    ],
    branches: [
      branch('فرع ميدان الحرية', east, 29.9622, 31.2598),
      branch('فرع النصر', east, 29.9671, 31.2803),
      branch('فرع شارع 7', west, 29.9559, 31.2611),
    ],
    products: [
      product(
        'موبايل تجريبي 128 جيجا',
        'شاشة 6.5 بوصة، mobile phone',
        'Mobile phones',
        [70, 80, 100],
        [7999, 7850, 7900],
      ),
      product(
        'موبايل تجريبي 256 جيجا',
        'بطارية كبيرة، mobile phone',
        'Mobile phones',
        [120, 60, 160],
        [11500, 11750, null],
      ),
      product(
        'سماعة بلوتوث',
        'لاسلكية، bluetooth headset',
        'Phone accessories',
        [30, 140, 190],
        [599.5, 575, 610],
        ['Available', 'Available', 'Limited'],
      ),
      product(
        'شاحن سريع 25 وات',
        'مدخل USB-C، fast charger',
        'Phone accessories',
        [230, 130, 40],
        [320, 299, null],
      ),
      product(
        'جراب شفاف',
        'سيليكون، phone case',
        'Phone accessories',
        [130, 170, 170],
        [95, 110, 100],
      ),
      product(
        'باور بانك 10000',
        'منفذين، power bank',
        'Phone accessories',
        [90, 90, 90],
        [720, 699, null],
        ['Unavailable'],
      ),
    ],
  },
];
