import { createHash } from 'node:crypto';

// Fictional shops and products for local testing, always the same for the same version.
// Centres are approximate. The areas inside a district are spread around its centre.
const districts = [
  ['Cairo', 'Maadi', 29.96, 31.262, 5],
  ['Cairo', 'Nasr City', 30.06, 31.335, 2],
  ['Cairo', 'Madinat Nasr-2', 30.048, 31.365, 2],
  ['Cairo', 'Misr al-Gadida', 30.09, 31.325, 2],
  ['Cairo', 'Nuzha', 30.117, 31.35, 1],
  ['Cairo', 'New Cairo-1', 30.025, 31.47, 2],
  ['Cairo', 'Zamalik', 30.061, 31.22, 1],
  ['Cairo', 'Qasr Al-Nile', 30.043, 31.233, 1],
  ['Cairo', 'Shubra', 30.078, 31.246, 1],
  ['Cairo', 'Al Sahil', 30.09, 31.25, 1],
  ['Cairo', 'Ain Shams', 30.13, 31.33, 1],
  ['Cairo', 'Hilwan', 29.85, 31.335, 1],
  ['Cairo', 'Basatin', 29.985, 31.275, 1],
  ['Cairo', 'Al Zaytun', 30.106, 31.305, 1],
  ['Cairo', 'Abdin', 30.044, 31.247, 1],
  ['Cairo', 'Sayyida Zainab', 30.032, 31.243, 1],
  ['Giza', 'DuqqI', 30.038, 31.211, 2],
  ['Giza', 'Al-Aguza', 30.056, 31.205, 1],
  ['Giza', 'Al-Ahram', 29.992, 31.15, 2],
  ['Giza', 'Umraniyya', 30.008, 31.19, 1],
  ['Giza', 'Shaykh Zayed', 30.045, 30.98, 1],
  ['Giza', '6 October-1', 29.97, 30.94, 1],
  ['Alexandria', 'Sidi Gabir', 31.22, 29.945, 2],
  ['Alexandria', 'Muntazah', 31.27, 30.0, 2],
  ['Alexandria', 'Al Raml', 31.235, 29.965, 1],
  ['Alexandria', 'Al Attarin', 31.197, 29.903, 1],
].map(([governorate, city, latitude, longitude, weight]) => ({
  governorate,
  city,
  latitude,
  longitude,
  weight,
}));

// Arabic colours agree with the product: masculine first, then feminine.
const colors = [
  ['أسود', 'سوداء', 'black', [52, 54, 60]],
  ['أبيض', 'بيضاء', 'white', [205, 210, 216]],
  ['أحمر', 'حمراء', 'red', [196, 56, 48]],
  ['أزرق', 'زرقاء', 'blue', [40, 92, 172]],
  ['أخضر', 'خضراء', 'green', [30, 122, 82]],
  ['بيج', 'بيج', 'beige', [203, 172, 124]],
  ['رمادي', 'رمادية', 'grey', [130, 137, 145]],
  ['كحلي', 'كحلي', 'navy', [30, 44, 88]],
  ['بني', 'بنية', 'brown', [120, 78, 50]],
  ['وردي', 'وردية', 'pink', [218, 118, 146]],
];
const plain = [
  [70, 96, 130],
  [60, 63, 70],
  [168, 92, 52],
  [44, 112, 98],
];

const kind = (category, picture, ar, en, variants, prices, options = {}) => ({
  category,
  picture,
  ar,
  en,
  variants,
  prices,
  ...options,
});
const she = { feminine: true };
const noColor = { plain: true };
const sizes = { ar: 'المقاسات من S إلى XXL', en: 'sizes S to XXL' };
const shoes = { ar: 'المقاسات من 38 إلى 45', en: 'sizes 38 to 45' };

const activities = [
  {
    name: 'Clothing and accessories',
    share: 0.45,
    shops: ['أزياء', 'بوتيك', 'ستايل', 'ملابس', 'خزانة'],
    categories: [
      { ar: 'ملابس رجالي', en: 'Men' },
      { ar: 'تيشرتات', en: 'T-shirts', parent: 'Men' },
      { ar: 'بنطلونات', en: 'Trousers', parent: 'Men' },
      { ar: 'قمصان', en: 'Shirts', parent: 'Men' },
      { ar: 'جواكت', en: 'Jackets', parent: 'Men' },
      { ar: 'ملابس حريمي', en: 'Women' },
      { ar: 'فساتين', en: 'Dresses', parent: 'Women' },
      { ar: 'بلوزات', en: 'Blouses', parent: 'Women' },
      { ar: 'عبايات', en: 'Abayas', parent: 'Women' },
      { ar: 'ملابس أطفال', en: 'Kids' },
      { ar: 'أحذية', en: 'Shoes' },
      { ar: 'شنط', en: 'Bags' },
      { ar: 'ساعات', en: 'Watches' },
    ],
    kinds: [
      kind(
        'T-shirts',
        'tshirt',
        'تيشرت',
        'T-shirt',
        ['قطن', 'بولو', 'أوفر سايز', 'رياضي', 'مطبوع'],
        [180, 620],
        { note: sizes },
      ),
      kind('Shirts', 'shirt', 'قميص', 'shirt', ['كتان', 'أكسفورد', 'كاجوال', 'مقلم'], [350, 950], {
        note: sizes,
      }),
      kind(
        'Trousers',
        'trousers',
        'بنطلون',
        'trousers',
        ['جينز', 'قماش', 'تشينو', 'رياضي'],
        [380, 1100],
        { note: sizes },
      ),
      kind(
        'Jackets',
        'jacket',
        'جاكيت',
        'jacket',
        ['جينز', 'جلد صناعي', 'شتوي', 'بليزر'],
        [850, 2900],
        { note: sizes },
      ),
      kind('Dresses', 'dress', 'فستان', 'dress', ['سهرة', 'صيفي', 'كاجوال', 'طويل'], [550, 2600], {
        note: sizes,
      }),
      kind('Blouses', 'shirt', 'بلوزة', 'blouse', ['كتان', 'شيفون', 'قطن', 'ساتان'], [280, 850], {
        ...she,
        note: sizes,
      }),
      kind('Abayas', 'abaya', 'عباية', 'abaya', ['خروج', 'مطرزة', 'كريب', 'بيتي'], [600, 2400], {
        ...she,
        note: sizes,
      }),
      kind('Kids', 'tshirt', 'تيشرت أطفال', 'kids T-shirt', ['قطن', 'مطبوع', 'رياضي'], [120, 380], {
        note: { ar: 'من سنتين إلى 12 سنة', en: 'ages 2 to 12' },
      }),
      kind('Kids', 'trousers', 'بنطلون أطفال', 'kids trousers', ['جينز', 'قطن'], [180, 480], {
        note: { ar: 'من سنتين إلى 12 سنة', en: 'ages 2 to 12' },
      }),
      kind(
        'Shoes',
        'shoe',
        'كوتشي',
        'sneakers',
        ['جري', 'كاجوال', 'كرة قدم', 'خفيف'],
        [450, 2600],
        { note: shoes },
      ),
      kind('Shoes', 'shoe', 'حذاء', 'shoes', ['جلد', 'رسمي', 'سهل اللبس'], [600, 2400], {
        note: shoes,
      }),
      kind('Bags', 'bag', 'شنطة', 'bag', ['ظهر', 'يد', 'سفر', 'كروس'], [300, 1900], {
        ...she,
        note: { ar: 'خامة متينة وجيوب داخلية', en: 'inner pockets' },
      }),
      kind(
        'Watches',
        'watch',
        'ساعة',
        'watch',
        ['رجالي', 'حريمي', 'رقمية', 'كلاسيك'],
        [350, 4200],
        { ...she, note: { ar: 'مقاومة لرذاذ المياه', en: 'splash resistant' } },
      ),
    ],
  },
  {
    name: 'Electronics and mobile phones',
    share: 0.25,
    shops: ['موبايلات', 'تكنو', 'إلكترونيات', 'ديجيتال'],
    categories: [
      { ar: 'موبايلات', en: 'Mobile phones' },
      { ar: 'إكسسوارات موبايل', en: 'Phone accessories' },
      { ar: 'لابتوبات', en: 'Laptops' },
      { ar: 'شاشات', en: 'Screens' },
    ],
    kinds: [
      kind(
        'Mobile phones',
        'phone',
        'موبايل',
        'mobile phone',
        ['64 جيجا', '128 جيجا', '256 جيجا', '512 جيجا'],
        [3900, 32000],
        { note: { ar: 'شريحتين وشاشة 6.5 بوصة', en: 'dual SIM' } },
      ),
      kind(
        'Phone accessories',
        'headset',
        'سماعة',
        'headset',
        ['بلوتوث', 'سلكية', 'رأس', 'ألعاب'],
        [120, 2400],
        { ...she, note: { ar: 'صوت واضح وميكروفون', en: 'with microphone' } },
      ),
      kind(
        'Phone accessories',
        'charger',
        'شاحن',
        'charger',
        ['20 وات', '33 وات', '65 وات', 'سيارة'],
        [110, 950],
        { note: { ar: 'مدخل USB-C', en: 'USB-C' } },
      ),
      kind(
        'Phone accessories',
        'phoneCase',
        'جراب',
        'phone case',
        ['سيليكون', 'مقاوم للصدمات', 'جلد'],
        [60, 420],
        { note: { ar: 'حماية للكاميرا', en: 'camera protection' } },
      ),
      kind(
        'Phone accessories',
        'powerBank',
        'باور بانك',
        'power bank',
        ['10000', '20000', '30000'],
        [450, 1900],
        { note: { ar: 'منفذين للشحن', en: 'two ports' } },
      ),
      kind(
        'Laptops',
        'laptop',
        'لابتوب',
        'laptop',
        ['14 بوصة', '15.6 بوصة', 'ألعاب', 'مكتبي'],
        [14500, 62000],
        { note: { ar: 'رام 16 جيجا وSSD', en: '16 GB RAM, SSD' } },
      ),
      kind(
        'Screens',
        'screen',
        'شاشة',
        'screen',
        ['32 بوصة', '43 بوصة', '55 بوصة', 'كمبيوتر 24 بوصة'],
        [4200, 26000],
        { ...she, note: { ar: 'مدخلين HDMI', en: 'smart TV or monitor, HDMI' } },
      ),
    ],
  },
  {
    name: 'Furniture and household goods',
    share: 0.18,
    shops: ['أثاث', 'مفروشات', 'بيت', 'ديكور'],
    categories: [
      { ar: 'غرف معيشة', en: 'Living rooms' },
      { ar: 'غرف نوم', en: 'Bedrooms' },
      { ar: 'أدوات مطبخ', en: 'Kitchenware' },
      { ar: 'إضاءة', en: 'Lighting' },
    ],
    kinds: [
      kind(
        'Living rooms',
        'sofa',
        'كنبة',
        'sofa',
        ['3 مقاعد', 'سرير', 'ركنة', 'مودرن'],
        [5500, 34000],
        { ...she, note: { ar: 'خشب زان وقماش قابل للغسيل', en: 'washable fabric' } },
      ),
      kind(
        'Living rooms',
        'chair',
        'كرسي',
        'chair',
        ['سفرة', 'مكتب', 'هزاز', 'بلاستيك'],
        [350, 5200],
        { note: { ar: 'مريح وسهل التنظيف', en: 'easy to clean' } },
      ),
      kind(
        'Living rooms',
        'table',
        'ترابيزة',
        'table',
        ['سفرة', 'قهوة', 'قابلة للطي'],
        [700, 14000],
        { ...she, note: { ar: 'سطح مقاوم للخدش', en: 'scratch resistant' } },
      ),
      kind(
        'Bedrooms',
        'bed',
        'سرير',
        'bed',
        ['120 سم', '160 سم', 'أطفال', 'دورين'],
        [4500, 27000],
        { note: { ar: 'خشب طبيعي', en: 'solid wood' } },
      ),
      kind(
        'Kitchenware',
        'pot',
        'حلة',
        'cooking pot',
        ['جرانيت', 'ستانلس', 'ألومنيوم', 'ضغط'],
        [220, 2600],
        { ...she, note: { ar: 'مناسبة لكل المواقد', en: 'for all stoves' } },
      ),
      kind(
        'Lighting',
        'lamp',
        'أباجورة',
        'lamp',
        ['مكتب', 'أرضية', 'أطفال', 'مودرن'],
        [180, 2300],
        { ...she, note: { ar: 'لمبة LED', en: 'LED bulb' } },
      ),
    ],
  },
  {
    name: 'Car spare parts',
    share: 0.12,
    shops: ['قطع غيار', 'أوتو', 'مركز خدمة'],
    categories: [
      { ar: 'كاوتش وبطاريات', en: 'Tyres and batteries' },
      { ar: 'فرامل وإضاءة', en: 'Brakes and lights' },
      { ar: 'زيوت وفلاتر', en: 'Oils and filters' },
    ],
    kinds: [
      kind(
        'Tyres and batteries',
        'tyre',
        'كاوتش',
        'tyre',
        ['مقاس 14', 'مقاس 15', 'مقاس 16', 'مقاس 17'],
        [1500, 6800],
        { ...noColor, note: { ar: 'إنتاج حديث وضمان سنة', en: 'one year warranty' } },
      ),
      kind(
        'Tyres and batteries',
        'battery',
        'بطارية سيارة',
        'car battery',
        ['55 أمبير', '70 أمبير', '90 أمبير'],
        [1900, 5600],
        { ...noColor, note: { ar: 'ضمان سنة', en: 'one year warranty' } },
      ),
      kind(
        'Brakes and lights',
        'brake',
        'تيل فرامل',
        'brake pads',
        ['أمامي', 'خلفي', 'سيراميك'],
        [350, 2300],
        { ...noColor, note: { ar: 'لأغلب السيارات', en: 'for most cars' } },
      ),
      kind(
        'Brakes and lights',
        'headlight',
        'كشاف سيارة',
        'headlight',
        ['LED', 'أمامي', 'ضباب'],
        [250, 5200],
        { ...noColor, note: { ar: 'تركيب سهل', en: 'easy to fit' } },
      ),
      kind(
        'Oils and filters',
        'bottle',
        'زيت موتور',
        'motor oil',
        ['5W-30', '10W-40', '20W-50'],
        [280, 1500],
        { ...noColor, note: { ar: 'عبوة 4 لتر', en: '4 litres' } },
      ),
      kind('Oils and filters', 'filter', 'فلتر', 'filter', ['زيت', 'هواء', 'تكييف'], [70, 650], {
        ...noColor,
        note: { ar: 'لأغلب السيارات', en: 'for most cars' },
      }),
    ],
  },
];

const shopNames = [
  'النيل',
  'المدينة',
  'الهرم',
  'الياسمين',
  'اللوتس',
  'النور',
  'الريحان',
  'الفيروز',
  'المرجان',
  'الزهراء',
  'الواحة',
  'البستان',
  'الشروق',
  'الميدان',
  'القمر',
  'السندباد',
  'الكنز',
  'المحطة',
  'الربيع',
  'التوفيق',
];
const streets = [
  'شارع المدرسة',
  'شارع السوق',
  'شارع النخيل',
  'شارع الجامع',
  'شارع المحطة',
  'شارع النصر',
  'شارع الحرية',
  'شارع السلام',
];

// A small seeded generator (mulberry32), so each run makes the same market.
function randomFrom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const digest = (text) =>
  createHash('sha256')
    .update('market-v1:' + text)
    .digest('hex');
function id(text) {
  const hex = digest(text);
  const parts = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    '4' + hex.slice(13, 16),
    'a' + hex.slice(17, 20),
  ];
  return [...parts, hex.slice(20, 32)].join('-');
}

// Image files of the market share this prefix, so they are easy to tell apart.
export const imagePrefix = 'da7a5e70';
export const marketShops = 420;
export { activities, districts };

export function buildMarket(areas) {
  const random = randomFrom(20261230);
  const choose = (items) => items[Math.floor(random() * items.length)];
  const between = (low, high) => low + random() * (high - low);
  // Each area appears as often as its district weighs, so every area gets some shops.
  const spots = areas
    .flatMap((area) => Array(area.weight).fill(area))
    .map((area) => ({ area, order: random() }))
    .sort((a, b) => a.order - b.order);
  let spot = 0;
  const market = { shops: [], branches: [], products: [], listings: [] };
  for (let index = 0; index < marketShops; index++) {
    let share = index / marketShops;
    const activity = activities.find((item) => (share -= item.share) < 0) ?? activities.at(-1);
    const shop = {
      user: id('user' + index),
      account: id('account' + index),
      id: id('shop' + index),
      login: 'market-' + String(index + 1).padStart(4, '0'),
      activity: activity.name,
      name: `${choose(activity.shops)} ${choose(shopNames)} التجريبي ${index + 1}`,
      phone: '019' + String(10000000 + index),
    };
    market.shops.push(shop);
    const branches = Array.from({ length: 1 + Math.floor(random() * 4) }, (_, number) => {
      const { area } = spots[spot++ % spots.length];
      const street = choose(streets);
      return {
        id: id(`branch${index}-${number}`),
        shop: shop.id,
        name: 'فرع ' + street,
        address: `${Math.ceil(random() * 90)} ${street}، عنوان تجريبي`,
        ...{ governorate: area.governorateId, city: area.cityId, area: area.id },
        latitude: area.latitude + between(-0.004, 0.004),
        longitude: area.longitude + between(-0.004, 0.004),
        phone: shop.phone,
      };
    });
    market.branches.push(...branches);
    const names = new Set();
    const wanted = 14 + Math.floor(random() * 14);
    for (let attempt = 0; attempt < 90 && names.size < wanted; attempt++) {
      const type = choose(activity.kinds);
      const variant = choose(type.variants);
      const [he, sheColor, english, rgb] = choose(colors);
      const color = type.plain ? '' : ' ' + (type.feminine ? sheColor : he);
      const name = `${type.ar} ${variant}${color}`;
      if (names.has(name)) continue;
      names.add(name);
      const key = `product${index}-${names.size}`;
      // Squaring keeps most prices near the lower end, as in a real market.
      const price = type.prices[0] + random() ** 2 * (type.prices[1] - type.prices[0]);
      const product = {
        id: id(key),
        image: id(key + 'image'),
        display: imagePrefix + digest(key + 'display').slice(8, 32),
        thumbnail: imagePrefix + digest(key + 'thumbnail').slice(8, 32),
        shop: shop.id,
        activity: activity.name,
        category: type.category,
        name,
        details: `${type.note.ar}. ${type.plain ? '' : english + ' '}${type.en}, ${type.note.en}`,
        minutes: Math.floor(random() * 60 * 24 * 60),
        picture: type.picture,
        color: type.plain ? choose(plain) : rgb,
      };
      market.products.push(product);
      for (const [number, branch] of branches.entries()) {
        if (number && random() < 0.2) continue;
        const stock = random();
        const step = price < 300 ? 5 : price < 3000 ? 10 : 50;
        market.listings.push({
          id: id(`${key}-${number}`),
          product: product.id,
          shop: shop.id,
          branch: branch.id,
          price: Math.max(step, Math.round((price * between(0.95, 1.05)) / step) * step),
          availability: stock < 0.8 ? 1 : stock < 0.92 ? 2 : 3,
          minutes: Math.floor(random() * product.minutes),
        });
      }
    }
  }
  return market;
}
