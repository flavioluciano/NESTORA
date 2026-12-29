/**
 * Irish Supermarket Product & Price Service
 *
 * Transparency note:
 * Tesco Ireland, Dunnes Stores, SuperValu, Lidl Ireland and Aldi Ireland do NOT
 * provide official public CORS-enabled REST APIs for browser apps.
 *
 * This service combines THREE clearly labelled data sources:
 * 1. LIVE_OPEN_PRICES  — Real crowdsourced EUR receipt prices & Irish stores
 *                        from https://prices.openfoodfacts.org/api/v1/
 * 2. LIVE_OFF_CATALOG  — Real Ireland-tagged product catalog, photos & Nutri-Score
 *                        from https://world.openfoodfacts.org/api/v2/
 * 3. REFERENCE_IE      — Curated household reference prices across all 5 chains
 *                        for instant basket comparison (clearly labelled as estimated)
 *                        paired with direct official search links to each retailer.
 */

export type SupermarketId = 'tesco' | 'dunnes' | 'supervalu' | 'lidl' | 'aldi'

export interface IrishSupermarket {
  id: SupermarketId
  name: string
  shortName: string
  color: string
  bgSoft: string
  taglinePt: string
  taglineEn: string
  searchUrl: (query: string) => string
  homepage: string
}

export const IRISH_SUPERMARKETS: IrishSupermarket[] = [
  {
    id: 'tesco',
    name: 'Tesco Ireland',
    shortName: 'Tesco',
    color: '#00539F',
    bgSoft: '#E6F0FA',
    taglinePt: 'Clubcard & entrega ampla',
    taglineEn: 'Clubcard deals & wide delivery',
    searchUrl: (q) => `https://www.tesco.ie/groceries/en-IE/search?query=${encodeURIComponent(q)}`,
    homepage: 'https://www.tesco.ie/groceries/',
  },
  {
    id: 'dunnes',
    name: 'Dunnes Stores',
    shortName: 'Dunnes',
    color: '#1F2937',
    bgSoft: '#ECEEF1',
    taglinePt: 'Vouchers €10 a cada €50',
    taglineEn: '€10 off €50 grocery vouchers',
    searchUrl: (q) => `https://www.dunnesstoresgrocery.com/sm/delivery/rsid/258/results?q=${encodeURIComponent(q)}`,
    homepage: 'https://www.dunnesstoresgrocery.com/',
  },
  {
    id: 'supervalu',
    name: 'SuperValu',
    shortName: 'SuperValu',
    color: '#C8102E',
    bgSoft: '#FDE8EC',
    taglinePt: 'Marcas irlandesas & Real Rewards',
    taglineEn: 'Irish produce & Real Rewards',
    searchUrl: (q) => `https://shop.supervalu.ie/sm/delivery/rsid/5550/results?q=${encodeURIComponent(q)}`,
    homepage: 'https://shop.supervalu.ie/',
  },
  {
    id: 'lidl',
    name: 'Lidl Ireland',
    shortName: 'Lidl',
    color: '#0050AA',
    bgSoft: '#FFF7DB',
    taglinePt: 'Ótimo custo-benefício diário',
    taglineEn: 'Everyday value & Lidl Plus',
    searchUrl: (q) => `https://www.lidl.ie/q/search?q=${encodeURIComponent(q)}`,
    homepage: 'https://www.lidl.ie/',
  },
  {
    id: 'aldi',
    name: 'Aldi Ireland',
    shortName: 'Aldi',
    color: '#F37021',
    bgSoft: '#FFF0E6',
    taglinePt: 'Preços baixos na cesta básica',
    taglineEn: 'Low-cost household staples',
    searchUrl: (q) => `https://groceries.aldi.ie/en-GB/Search?keywords=${encodeURIComponent(q)}`,
    homepage: 'https://groceries.aldi.ie/',
  },
]

export interface LiveIrishStore {
  id: number
  name: string
  brand: string | null
  city: string
  postcode: string
  priceCount: number
  logoUrl: string | null
}

export interface LivePriceRecord {
  id: number
  code: string
  productName: string
  brand: string | null
  quantity: string | null
  imageUrl: string | null
  nutriscore: string | null
  price: number
  currency: string
  date: string
  isDiscounted: boolean
  priceWithoutDiscount: number | null
  storeName: string
  storeCity: string
  storeBrandLogo: string | null
  source: 'open_prices_ie' | 'open_prices_eu' | 'open_food_facts'
}

export interface ReferenceProduct {
  id: string
  name: string
  brand: string
  unit: string
  category: 'dairy' | 'bakery' | 'produce' | 'meat' | 'pantry' | 'drinks' | 'household'
  keywords: string[]
  emoji: string
  prices: Record<SupermarketId, number>
}

/**
 * Curated everyday Irish grocery reference prices (EUR) — clearly labelled as
 * estimated reference values for side-by-side comparison, NOT live shelf API quotes.
 */
export const IRISH_REFERENCE_CATALOG: ReferenceProduct[] = [
  {
    id: 'ref_milk',
    name: 'Fresh Whole Milk 2L',
    brand: 'Avonmore / Own Brand',
    unit: '2L',
    category: 'dairy',
    keywords: ['milk', 'leite', 'dairy', 'avonmore', 'whole'],
    emoji: '🥛',
    prices: { tesco: 2.39, dunnes: 2.35, supervalu: 2.49, lidl: 2.19, aldi: 2.19 },
  },
  {
    id: 'ref_bread',
    name: 'Family Pan White Bread',
    brand: "Brennans",
    unit: '800g',
    category: 'bakery',
    keywords: ['bread', 'pao', 'pão', 'brennans', 'sliced'],
    emoji: '🍞',
    prices: { tesco: 1.99, dunnes: 1.95, supervalu: 2.09, lidl: 1.69, aldi: 1.69 },
  },
  {
    id: 'ref_butter',
    name: 'Irish Creamery Butter',
    brand: 'Kerrygold',
    unit: '454g',
    category: 'dairy',
    keywords: ['butter', 'manteiga', 'kerrygold'],
    emoji: '🧈',
    prices: { tesco: 4.99, dunnes: 4.89, supervalu: 5.15, lidl: 4.49, aldi: 4.49 },
  },
  {
    id: 'ref_eggs',
    name: 'Free Range Irish Eggs',
    brand: 'Local Farm',
    unit: '12 pack',
    category: 'dairy',
    keywords: ['egg', 'eggs', 'ovo', 'ovos'],
    emoji: '🥚',
    prices: { tesco: 3.49, dunnes: 3.39, supervalu: 3.69, lidl: 2.99, aldi: 2.99 },
  },
  {
    id: 'ref_oats',
    name: 'Progress Oatlets Porridge',
    brand: "Flahavan's",
    unit: '1.5kg',
    category: 'pantry',
    keywords: ['oats', 'aveia', 'porridge', 'flahavan'],
    emoji: '🥣',
    prices: { tesco: 3.25, dunnes: 3.19, supervalu: 3.35, lidl: 2.69, aldi: 2.69 },
  },
  {
    id: 'ref_tea',
    name: 'Gold Blend Tea Bags',
    brand: "Barry's Tea",
    unit: '80 bags',
    category: 'drinks',
    keywords: ['tea', 'cha', 'chá', 'barry'],
    emoji: '🍵',
    prices: { tesco: 3.99, dunnes: 3.79, supervalu: 4.19, lidl: 3.29, aldi: 3.29 },
  },
  {
    id: 'ref_bananas',
    name: 'Fairtrade Bananas',
    brand: 'Fresh Produce',
    unit: '1kg',
    category: 'produce',
    keywords: ['banana', 'bananas', 'fruit', 'fruta'],
    emoji: '🍌',
    prices: { tesco: 1.59, dunnes: 1.55, supervalu: 1.69, lidl: 1.45, aldi: 1.45 },
  },
  {
    id: 'ref_strawberries',
    name: 'Irish Strawberries',
    brand: 'Keelings',
    unit: '400g',
    category: 'produce',
    keywords: ['strawberr', 'morango', 'berries', 'keeling'],
    emoji: '🍓',
    prices: { tesco: 3.49, dunnes: 3.29, supervalu: 3.59, lidl: 2.99, aldi: 2.99 },
  },
  {
    id: 'ref_chicken',
    name: 'Irish Chicken Fillets',
    brand: 'Bord Bia Quality',
    unit: '500g',
    category: 'meat',
    keywords: ['chicken', 'frango', 'fillet', 'meat', 'carne'],
    emoji: '🍗',
    prices: { tesco: 4.99, dunnes: 4.89, supervalu: 5.29, lidl: 4.39, aldi: 4.39 },
  },
  {
    id: 'ref_salmon',
    name: 'Atlantic Salmon Fillets',
    brand: 'Organic Irish',
    unit: '240g',
    category: 'meat',
    keywords: ['salmon', 'salmao', 'salmão', 'fish', 'peixe'],
    emoji: '🐟',
    prices: { tesco: 5.49, dunnes: 5.29, supervalu: 5.79, lidl: 4.69, aldi: 4.69 },
  },
  {
    id: 'ref_coffee',
    name: 'Specialty Coffee Beans',
    brand: 'Roast / Lavazza',
    unit: '500g',
    category: 'drinks',
    keywords: ['coffee', 'cafe', 'café', 'beans', 'espresso'],
    emoji: '☕',
    prices: { tesco: 7.49, dunnes: 7.19, supervalu: 7.89, lidl: 6.49, aldi: 6.49 },
  },
  {
    id: 'ref_olive_oil',
    name: 'Extra Virgin Olive Oil',
    brand: 'Mediterranean',
    unit: '750ml',
    category: 'pantry',
    keywords: ['olive', 'oil', 'azeite', 'oleo'],
    emoji: '🫒',
    prices: { tesco: 7.99, dunnes: 7.69, supervalu: 8.29, lidl: 6.89, aldi: 6.79 },
  },
  {
    id: 'ref_pasta',
    name: 'Penne Rigate Pasta',
    brand: 'Barilla / Italian',
    unit: '500g',
    category: 'pantry',
    keywords: ['pasta', 'macarrao', 'macarrão', 'penne', 'spaghetti'],
    emoji: '🍝',
    prices: { tesco: 1.85, dunnes: 1.79, supervalu: 1.99, lidl: 1.39, aldi: 1.35 },
  },
  {
    id: 'ref_rice',
    name: 'Basmati Long Grain Rice',
    brand: 'Tilda / Own Brand',
    unit: '1kg',
    category: 'pantry',
    keywords: ['rice', 'arroz', 'basmati'],
    emoji: '🍚',
    prices: { tesco: 3.19, dunnes: 2.99, supervalu: 3.49, lidl: 2.49, aldi: 2.45 },
  },
  {
    id: 'ref_yogurt',
    name: 'Greek Style Natural Yogurt',
    brand: 'Glenisk / Own Brand',
    unit: '500g',
    category: 'dairy',
    keywords: ['yogurt', 'iogurte', 'greek', 'skyr', 'glenisk'],
    emoji: '🫙',
    prices: { tesco: 2.49, dunnes: 2.39, supervalu: 2.69, lidl: 1.89, aldi: 1.89 },
  },
  {
    id: 'ref_avocado',
    name: 'Ripe Hass Avocados',
    brand: 'Fresh Produce',
    unit: '2 pack',
    category: 'produce',
    keywords: ['avocado', 'abacate'],
    emoji: '🥑',
    prices: { tesco: 2.29, dunnes: 2.19, supervalu: 2.49, lidl: 1.95, aldi: 1.95 },
  },
  {
    id: 'ref_detergent',
    name: 'Laundry Liquid Bio',
    brand: 'Persil / Eco',
    unit: '1.4L (40 washes)',
    category: 'household',
    keywords: ['detergent', 'detergente', 'laundry', 'sabao', 'washing'],
    emoji: '🧴',
    prices: { tesco: 9.5, dunnes: 9.0, supervalu: 9.99, lidl: 6.99, aldi: 6.79 },
  },
  {
    id: 'ref_blueberries',
    name: 'Fresh Blueberries',
    brand: 'Berry Select',
    unit: '200g',
    category: 'produce',
    keywords: ['blueberr', 'mirtilo', 'berries'],
    emoji: '🫐',
    prices: { tesco: 2.99, dunnes: 2.89, supervalu: 3.19, lidl: 2.49, aldi: 2.49 },
  },
  {
    id: 'ref_cheese',
    name: 'Irish Mature Cheddar',
    brand: 'Dublin / Kerry',
    unit: '400g',
    category: 'dairy',
    keywords: ['cheese', 'queijo', 'cheddar'],
    emoji: '🧀',
    prices: { tesco: 3.49, dunnes: 3.39, supervalu: 3.69, lidl: 2.79, aldi: 2.79 },
  },
  {
    id: 'ref_tomato',
    name: 'Vine Cherry Tomatoes',
    brand: 'Irish Grown',
    unit: '250g',
    category: 'produce',
    keywords: ['tomato', 'tomate'],
    emoji: '🍅',
    prices: { tesco: 2.19, dunnes: 2.09, supervalu: 2.29, lidl: 1.79, aldi: 1.79 },
  },
]

const OPEN_PRICES_BASE = 'https://prices.openfoodfacts.org/api/v1'
const OFF_SEARCH_BASE = 'https://world.openfoodfacts.org/api/v2/search'

export async function fetchIrishLocations(): Promise<LiveIrishStore[]> {
  const res = await fetch(
    `${OPEN_PRICES_BASE}/locations?osm_address_country_code=IE&order_by=-price_count&size=16`
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  return (data.items || []).map((item: Record<string, unknown>) => ({
    id: Number(item.id),
    name: String(item.osm_name || 'Supermarket'),
    brand: item.osm_brand ? String(item.osm_brand) : null,
    city: String(item.osm_address_city || 'Ireland'),
    postcode: String(item.osm_address_postcode || ''),
    priceCount: Number(item.price_count || 0),
    logoUrl: item.osm_brand_logo_url ? String(item.osm_brand_logo_url) : null,
  }))
}

export async function fetchRecentPricesForStore(locationId: number): Promise<LivePriceRecord[]> {
  const res = await fetch(`${OPEN_PRICES_BASE}/prices?location_id=${locationId}&order_by=-date&size=12`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  return (data.items || []).map((it: any) => ({
    id: it.id,
    code: it.product_code || it.product?.code || '',
    productName: it.product?.product_name || it.product_name || `Barcode ${it.product_code}`,
    brand: it.product?.brands || null,
    quantity: it.product?.quantity || null,
    imageUrl: it.product?.image_url || null,
    nutriscore: it.product?.nutriscore_grade || null,
    price: Number(it.price || 0),
    currency: String(it.currency || 'EUR'),
    date: String(it.date || ''),
    isDiscounted: Boolean(it.price_is_discounted),
    priceWithoutDiscount: it.price_without_discount ? Number(it.price_without_discount) : null,
    storeName: String(it.location?.osm_name || 'Ireland Store'),
    storeCity: String(it.location?.osm_address_city || 'Ireland'),
    storeBrandLogo: it.location?.osm_brand_logo_url || null,
    source: 'open_prices_ie',
  }))
}

export interface LiveCatalogProduct {
  code: string
  productName: string
  brand: string
  quantity: string
  imageUrl: string | null
  nutriscore: string | null
  stores: string
  priceCount: number
  latestEurPrice: number | null
  latestPriceStore: string | null
  latestPriceDate: string | null
  latestPriceIsIrish: boolean
}

const PORTUGUESE_TO_EN: Record<string, string> = {
  leite: 'milk',
  pao: 'bread',
  pão: 'bread',
  manteiga: 'butter',
  ovo: 'eggs',
  ovos: 'eggs',
  aveia: 'oats',
  cha: 'tea',
  chá: 'tea',
  cafe: 'coffee',
  café: 'coffee',
  frango: 'chicken',
  salmao: 'salmon',
  salmão: 'salmon',
  azeite: 'olive oil',
  macarrao: 'pasta',
  macarrão: 'pasta',
  arroz: 'rice',
  iogurte: 'yogurt',
  queijo: 'cheese',
  abacate: 'avocado',
  morango: 'strawberry',
  mirtilo: 'blueberry',
  tomate: 'tomato',
  chocolate: 'chocolate',
  biscoito: 'biscuit',
  cereal: 'cereal',
  suco: 'juice',
  agua: 'water',
  água: 'water',
}

export function normalizeQuery(raw: string): string {
  const lower = raw.trim().toLowerCase()
  for (const [pt, en] of Object.entries(PORTUGUESE_TO_EN)) {
    if (lower.includes(pt)) return en
  }
  return lower
}

export async function searchLiveIrishProducts(query: string): Promise<LiveCatalogProduct[]> {
  const normalized = normalizeQuery(query)
  if (!normalized) return []

  const results: LiveCatalogProduct[] = []

  // 1) Try Open Prices product search (returns real products WITH verified price_count)
  try {
    const prodRes = await fetch(
      `${OPEN_PRICES_BASE}/products?product_name__like=${encodeURIComponent(normalized)}&order_by=-price_count&size=10`
    )
    if (prodRes.ok) {
      const prodData = await prodRes.json()
      const items = (prodData.items || []).filter((p: any) => p.product_name && p.price_count > 0)

      // Fetch latest EUR price for top 6 products in parallel
      const enriched = await Promise.all(
        items.slice(0, 8).map(async (p: any): Promise<LiveCatalogProduct> => {
          let latestEurPrice: number | null = null
          let latestPriceStore: string | null = null
          let latestPriceDate: string | null = null
          let latestPriceIsIrish = false

          try {
            const prRes = await fetch(
              `${OPEN_PRICES_BASE}/prices?product_code=${encodeURIComponent(p.code)}&currency=EUR&order_by=-date&size=5`
            )
            if (prRes.ok) {
              const prData = await prRes.json()
              const priceItems: any[] = prData.items || []
              const ieMatch = priceItems.find(
                (x) => x.location?.osm_address_country_code === 'IE'
              )
              const chosen = ieMatch || priceItems[0]
              if (chosen) {
                latestEurPrice = Number(chosen.price)
                latestPriceStore = chosen.location?.osm_name || null
                latestPriceDate = chosen.date || null
                latestPriceIsIrish = Boolean(ieMatch)
              }
            }
          } catch {
            // Keep product even if individual price fetch fails
          }

          return {
            code: String(p.code),
            productName: String(p.product_name),
            brand: String(p.brands || ''),
            quantity: String(p.quantity || ''),
            imageUrl: p.image_url || null,
            nutriscore: p.nutriscore_grade || null,
            stores: '',
            priceCount: Number(p.price_count || 0),
            latestEurPrice,
            latestPriceStore,
            latestPriceDate,
            latestPriceIsIrish,
          }
        })
      )
      results.push(...enriched)
    }
  } catch {
    // Fallback to Open Food Facts below
  }

  // 2) Also query Ireland-tagged products by category when possible
  const categoryMap: Record<string, string> = {
    milk: 'milks',
    bread: 'breads',
    butter: 'butters',
    yogurt: 'yogurts',
    cheese: 'cheeses',
    pasta: 'pastas',
    rice: 'rices',
    coffee: 'coffees',
    tea: 'teas',
    chocolate: 'chocolates',
    oats: 'oats',
    juice: 'fruit-juices',
    water: 'waters',
    cereal: 'breakfast-cereals',
  }
  const catTag = categoryMap[normalized]
  if (catTag && results.length < 6) {
    try {
      const offRes = await fetch(
        `${OFF_SEARCH_BASE}?countries_tags_en=ireland&categories_tags_en=${catTag}&page_size=6&fields=code,product_name,brands,quantity,image_small_url,nutriscore_grade,stores`
      )
      if (offRes.ok) {
        const offData = await offRes.json()
        const existingCodes = new Set(results.map((r) => r.code))
        for (const p of offData.products || []) {
          if (!p.product_name || existingCodes.has(p.code)) continue
          results.push({
            code: String(p.code),
            productName: String(p.product_name),
            brand: String(p.brands || ''),
            quantity: String(p.quantity || ''),
            imageUrl: p.image_small_url || null,
            nutriscore: p.nutriscore_grade || null,
            stores: String(p.stores || ''),
            priceCount: 0,
            latestEurPrice: null,
            latestPriceStore: p.stores ? String(p.stores).split(',')[0].trim() : null,
            latestPriceDate: null,
            latestPriceIsIrish: true,
          })
        }
      }
    } catch {
      // ignore
    }
  }

  return results
}

export function matchReferenceProducts(query: string): ReferenceProduct[] {
  const q = query.trim().toLowerCase()
  if (!q) return IRISH_REFERENCE_CATALOG
  const normalized = normalizeQuery(q)
  return IRISH_REFERENCE_CATALOG.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(normalized) ||
      item.brand.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.includes(q) || q.includes(k) || k.includes(normalized))
  )
}

export function findCheapestStore(prices: Record<SupermarketId, number>): {
  storeId: SupermarketId
  price: number
} {
  let best: SupermarketId = 'lidl'
  let min = Infinity
  for (const [id, price] of Object.entries(prices) as [SupermarketId, number][]) {
    if (price < min) {
      min = price
      best = id
    }
  }
  return { storeId: best, price: min }
}
