import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShoppingBasket,
  Store,
  Tag,
  TrendingDown,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, PageHeader } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { formatMoney } from '@/lib/currency'
import { formatDate } from '@/lib/format'
import {
  fetchIrishLocations,
  fetchRecentPricesForStore,
  findCheapestStore,
  IRISH_REFERENCE_CATALOG,
  IRISH_SUPERMARKETS,
  matchReferenceProducts,
  searchLiveIrishProducts,
  type LiveCatalogProduct,
  type LiveIrishStore,
  type LivePriceRecord,
  type ReferenceProduct,
} from '@/services/irishMarkets'

const QUICK_SEARCHES = ['milk', 'bread', 'butter', 'coffee', 'pasta', 'yogurt', 'cheese', 'oats', 'tea', 'chocolate']

const NUTRI_COLOR: Record<string, string> = {
  a: 'bg-emerald-600 text-white',
  b: 'bg-lime-500 text-white',
  c: 'bg-amber-400 text-neutral-900',
  d: 'bg-orange-500 text-white',
  e: 'bg-rose-600 text-white',
}

export function IrishMarketsPage() {
  const { settings, members, addShoppingItem } = useNestoraStore()
  const { i18n } = useTranslation()
  const isPt = i18n.language === 'pt-BR'

  const [query, setQuery] = useState('')
  const [liveResults, setLiveResults] = useState<LiveCatalogProduct[]>([])
  const [searchingLive, setSearchingLive] = useState(false)
  const [liveError, setLiveError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  const [stores, setStores] = useState<LiveIrishStore[]>([])
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null)
  const [storePrices, setStorePrices] = useState<LivePriceRecord[]>([])
  const [loadingStores, setLoadingStores] = useState(true)
  const [loadingStorePrices, setLoadingStorePrices] = useState(false)

  const [activeTab, setActiveTab] = useState<'compare' | 'live_stores'>('compare')

  // Load real Irish supermarkets from Open Prices API on mount
  useEffect(() => {
    let alive = true
    setLoadingStores(true)
    fetchIrishLocations()
      .then((list) => {
        if (!alive) return
        setStores(list)
        if (list.length > 0) {
          setSelectedStoreId(list[0].id)
        }
      })
      .catch(() => {
        if (!alive) return
        setStores([])
      })
      .finally(() => {
        if (alive) setLoadingStores(false)
      })
    return () => {
      alive = false
    }
  }, [])

  // Load real recent receipt prices when a store is selected
  useEffect(() => {
    if (!selectedStoreId) return
    let alive = true
    setLoadingStorePrices(true)
    fetchRecentPricesForStore(selectedStoreId)
      .then((list) => {
        if (!alive) return
        setStorePrices(list)
      })
      .catch(() => {
        if (!alive) return
        setStorePrices([])
      })
      .finally(() => {
        if (alive) setLoadingStorePrices(false)
      })
    return () => {
      alive = false
    }
  }, [selectedStoreId])

  const runLiveSearch = async (term?: string) => {
    const q = (term ?? query).trim()
    if (!q) return
    setQuery(q)
    setSearchingLive(true)
    setLiveError(null)
    setHasSearched(true)
    try {
      const results = await searchLiveIrishProducts(q)
      setLiveResults(results)
      if (results.length === 0) {
        setLiveError(
          isPt
            ? 'Nenhum produto encontrado na API aberta agora. Veja a comparação de referência abaixo ou abra direto nos mercados oficiais.'
            : 'No products found in the open API right now. Check the reference comparison below or open official store sites directly.'
        )
      }
    } catch {
      setLiveError(
        isPt
          ? 'Falha temporária ao consultar Open Prices / Open Food Facts.'
          : 'Temporary error querying Open Prices / Open Food Facts.'
      )
      setLiveResults([])
    } finally {
      setSearchingLive(false)
    }
  }

  const refMatches = useMemo(() => matchReferenceProducts(query), [query])

  const addRefToList = (prod: ReferenceProduct) => {
    const best = findCheapestStore(prod.prices)
    const store = IRISH_SUPERMARKETS.find((s) => s.id === best.storeId)
    addShoppingItem({
      name: `${prod.emoji} ${prod.name} (${store?.shortName || ''})`,
      quantity: prod.unit,
      category: prod.category === 'dairy' ? 'dairy' : prod.category === 'produce' ? 'produce' : prod.category === 'household' ? 'household' : 'pantry',
      estimatedPrice: best.price,
      currency: 'EUR',
      checked: false,
      addedBy: members[0]?.id || 'mem_rafael',
    })
    toast.success(
      isPt
        ? `${prod.name} adicionado à lista (${store?.shortName}: €${best.price.toFixed(2)})`
        : `${prod.name} added to shopping list (${store?.shortName}: €${best.price.toFixed(2)})`
    )
  }

  const addLiveToList = (name: string, qty: string, price: number | null, store: string | null) => {
    addShoppingItem({
      name: store ? `${name} (${store})` : name,
      quantity: qty || '1 un',
      category: 'pantry',
      estimatedPrice: price ?? undefined,
      currency: 'EUR',
      checked: false,
      addedBy: members[0]?.id || 'mem_rafael',
    })
    toast.success(isPt ? `${name} adicionado à lista de compras!` : `${name} added to shopping list!`)
  }

  // Basket total across all 5 Irish supermarkets using the full reference catalog
  const sampleBasketTotals = useMemo(() => {
    const items = refMatches.length > 0 ? refMatches.slice(0, 8) : IRISH_REFERENCE_CATALOG.slice(0, 8)
    return IRISH_SUPERMARKETS.map((s) => ({
      store: s,
      total: items.reduce((sum, item) => sum + item.prices[s.id], 0),
    })).sort((a, b) => a.total - b.total)
  }, [refMatches])

  const selectedStore = stores.find((s) => s.id === selectedStoreId)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isPt ? 'Irlanda · Consulta ao Vivo' : 'Ireland · Live Lookup'}
        title={isPt ? 'Mercados da Irlanda' : 'Irish Supermarkets'}
        description={
          isPt
            ? 'Busque produtos reais via Open Food Facts & Open Prices (EUR), compare cestas entre os 5 grandes mercados e abra os sites oficiais com 1 clique.'
            : 'Search real products via Open Food Facts & Open Prices (EUR), compare baskets across all 5 major chains, and jump directly to official stores.'
        }
        actions={
          <Badge variant="success" className="gap-1.5 px-3 py-1">
            {loadingStores ? <Loader2 className="h-3 w-3 animate-spin" /> : stores.length > 0 ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {stores.length > 0
              ? `${stores.length} ${isPt ? 'lojas IE conectadas (Open Prices)' : 'IE stores connected (Open Prices)'}`
              : isPt
                ? 'Modo referência'
                : 'Reference mode'}
          </Badge>
        }
      />

      {/* Vibrant Hero Search Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F766E] via-[#1B4D3E] to-[#1E3A5F] p-6 text-white shadow-xl sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-[#F59E0B]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-10 h-44 w-44 rounded-full bg-[#38BDF8]/20 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
              <Tag className="h-3 w-3 text-[#FCD34D]" />
              {isPt ? 'API aberta ao vivo + Comparador IE' : 'Live open API + IE comparator'}
            </span>
            <span className="text-[11.5px] text-white/75">
              Tesco · Dunnes Stores · SuperValu · Lidl · Aldi
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              runLiveSearch()
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-neutral-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isPt ? 'Buscar produto (ex: milk, leite, butter, coffee, pasta...)' : 'Search product (e.g. milk, butter, coffee, pasta...)'}
                className="h-11 w-full rounded-2xl border-0 bg-white pl-10 pr-4 text-[14px] text-neutral-900 placeholder:text-neutral-500 shadow-lg focus:outline-none focus:ring-2 focus:ring-[#FCD34D]"
              />
            </div>
            <Button
              type="submit"
              disabled={searchingLive}
              className="h-11 rounded-2xl bg-[#F59E0B] px-5 text-[13.5px] font-bold text-[#1A160B] hover:bg-[#E08E07] shadow-lg"
            >
              {searchingLive ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {isPt ? 'Buscar ao vivo' : 'Search live'}
            </Button>
          </form>

          {/* Quick chips */}
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-white/70">{isPt ? 'Populares:' : 'Popular:'}</span>
            {QUICK_SEARCHES.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => runLiveSearch(chip)}
                className="rounded-full bg-white/12 px-2.5 py-1 text-[11.5px] font-medium text-white transition hover:bg-white/25 cursor-pointer capitalize"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Direct official retailer search links when query typed */}
          {query.trim().length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FCD34D]">
                {isPt ? 'Conferir preço real agora em:' : 'Verify live shelf price at:'}
              </span>
              {IRISH_SUPERMARKETS.map((s) => (
                <a
                  key={s.id}
                  href={s.searchUrl(query)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-sm transition hover:scale-[1.03]"
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.shortName}
                  <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Honest Data Source Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-3.5 text-[12.5px] text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/35 dark:text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <p className="leading-relaxed">
          {isPt ? (
            <>
              <strong>Transparência sobre tempo real:</strong> Tesco IE, Dunnes, SuperValu, Lidl IE e Aldi IE não oferecem APIs públicas abertas. O Nestora conecta-se <strong>ao vivo</strong> às APIs abertas <strong>Open Food Facts</strong> e <strong>Open Prices (Irlanda/EUR)</strong> para fotos, códigos de barras e preços reais de notas fiscais enviadas pela comunidade — e combina com nossa tabela de <strong>referência IE</strong> (estimativa) + links diretos oficiais de cada mercado.
            </>
          ) : (
            <>
              <strong>Real-time transparency:</strong> Tesco IE, Dunnes, SuperValu, Lidl IE and Aldi IE do not provide open public REST APIs. Nestora connects <strong>live</strong> to <strong>Open Food Facts</strong> and <strong>Open Prices (Ireland/EUR)</strong> for real product photos, barcodes and crowdsourced receipt prices — paired with our clearly labelled <strong>IE reference</strong> table and direct official retailer links.
            </>
          )}
        </p>
      </div>

      {/* Live Search Results Section */}
      {hasSearched && (
        <Card className="overflow-hidden border-emerald-500/30">
          <CardHeader className="bg-emerald-50/60 dark:bg-emerald-950/20 border-b border-[var(--border)]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Wifi className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>
                  {isPt ? `Resultados ao vivo para "${query}"` : `Live results for "${query}"`}
                </CardTitle>
                <CardDescription>
                  {isPt ? 'Dados retornados diretamente de Open Prices & Open Food Facts' : 'Fetched directly from Open Prices & Open Food Facts'}
                </CardDescription>
              </div>
            </div>
            <Badge variant="success">API Live · {liveResults.length}</Badge>
          </CardHeader>
          <CardContent className="p-4">
            {searchingLive ? (
              <div className="flex items-center justify-center gap-2.5 py-10 text-[13px] text-[var(--muted-fg)]">
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                {isPt ? 'Consultando Open Prices & Open Food Facts...' : 'Querying Open Prices & Open Food Facts...'}
              </div>
            ) : liveError && liveResults.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[var(--muted-fg)]">{liveError}</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {liveResults.map((item) => (
                  <div
                    key={item.code}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3.5 transition hover:border-emerald-500/50 hover:shadow-md"
                  >
                    <div>
                      <div className="relative mb-3 flex h-28 items-center justify-center overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800/60">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-contain p-2" />
                        ) : (
                          <ShoppingBasket className="h-8 w-8 text-neutral-400" />
                        )}
                        {item.nutriscore && NUTRI_COLOR[item.nutriscore.toLowerCase()] && (
                          <span
                            className={`absolute right-2 top-2 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${NUTRI_COLOR[item.nutriscore.toLowerCase()]}`}
                          >
                            {item.nutriscore}
                          </span>
                        )}
                        <span className="absolute left-2 top-2 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                          {item.latestPriceIsIrish ? 'IE' : 'EU'}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--fg)]">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--muted-fg)]">
                        {item.brand || '—'} {item.quantity ? `· ${item.quantity}` : ''}
                      </p>
                    </div>

                    <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                      {item.latestEurPrice !== null ? (
                        <div className="mb-2">
                          <div className="flex items-baseline justify-between">
                            <span className="text-[18px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {formatMoney(item.latestEurPrice, 'EUR', settings.language)}
                            </span>
                            <span className="text-[10px] text-[var(--muted-fg)]">
                              {item.latestPriceDate ? formatDate(item.latestPriceDate, settings.language, settings.timezone, 'short') : ''}
                            </span>
                          </div>
                          <p className="truncate text-[10.5px] text-[var(--muted-fg)]">
                            {item.latestPriceStore || 'Open Prices'} ({item.latestPriceIsIrish ? 'Irlanda' : 'EUR Open Prices'})
                          </p>
                        </div>
                      ) : (
                        <p className="mb-2 text-[11px] text-[var(--muted-fg)]">
                          {isPt ? 'Sem preço recente — confira nos sites' : 'No recent price — verify online'}
                        </p>
                      )}
                      <Button
                        size="xs"
                        className="w-full"
                        onClick={() =>
                          addLiveToList(item.productName, item.quantity, item.latestEurPrice, item.latestPriceStore)
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {isPt ? 'Adicionar à lista' : 'Add to list'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveTab('compare')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition cursor-pointer ${
            activeTab === 'compare'
              ? 'bg-[#21483C] text-[#F7F5EF] shadow-sm'
              : 'border border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] hover:text-[var(--fg)]'
          }`}
        >
          <TrendingDown className="h-4 w-4" />
          {isPt ? 'Comparador 5 Mercados IE (Referência)' : '5-Store IE Comparator (Reference)'}
        </button>
        <button
          onClick={() => setActiveTab('live_stores')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition cursor-pointer ${
            activeTab === 'live_stores'
              ? 'bg-[#0F766E] text-white shadow-sm'
              : 'border border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] hover:text-[var(--fg)]'
          }`}
        >
          <Store className="h-4 w-4" />
          {isPt ? 'Notas reais na Irlanda (Open Prices Ao Vivo)' : 'Live Irish Receipts (Open Prices)'}
        </button>
      </div>

      {activeTab === 'compare' ? (
        <div className="space-y-5">
          {/* Side-by-side basket ranking */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {sampleBasketTotals.map((entry, idx) => {
              const cheapest = idx === 0
              return (
                <Card
                  key={entry.store.id}
                  className={`relative overflow-hidden p-4 transition hover:shadow-md ${
                    cheapest ? 'ring-2 ring-emerald-500 border-emerald-500/40' : ''
                  }`}
                >
                  <div className="h-1.5 w-full absolute inset-x-0 top-0" style={{ backgroundColor: entry.store.color }} />
                  <div className="flex items-center justify-between gap-1 pt-1">
                    <span className="text-[13px] font-bold">{entry.store.shortName}</span>
                    {cheapest && (
                      <Badge variant="success" className="text-[9.5px] px-1.5">
                        {isPt ? 'Menor' : 'Lowest'}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-2 text-[22px] font-bold tabular-nums text-[var(--fg)]">
                    {formatMoney(entry.total, 'EUR', settings.language)}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[var(--muted-fg)] leading-tight">
                    {isPt ? entry.store.taglinePt : entry.store.taglineEn}
                  </p>
                  <a
                    href={query.trim() ? entry.store.searchUrl(query) : entry.store.homepage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                    style={{ color: entry.store.color }}
                  >
                    {isPt ? 'Abrir loja' : 'Open store'}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </Card>
              )
            })}
          </div>

          {/* Product comparison table */}
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>{isPt ? 'Comparação por produto (Estimativa EUR)' : 'Product comparison (EUR Reference)'}</CardTitle>
                <CardDescription>
                  {isPt
                    ? `${refMatches.length} itens exibidos — clique em "+" para adicionar o menor preço à sua Lista de compras.`
                    : `${refMatches.length} items shown — click "+" to add the lowest price to your Shopping List.`}
                </CardDescription>
              </div>
              <Badge variant="champagne">{isPt ? 'Referência IE' : 'IE Reference'}</Badge>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead className="border-y border-[var(--border)] bg-[var(--muted)]/40 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                  <tr>
                    <th className="px-4 py-3">{isPt ? 'Produto' : 'Product'}</th>
                    {IRISH_SUPERMARKETS.map((s) => (
                      <th key={s.id} className="px-3 py-3 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                          {s.shortName}
                        </span>
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right">{isPt ? 'Ação' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {refMatches.map((prod) => {
                    const best = findCheapestStore(prod.prices)
                    return (
                      <tr key={prod.id} className="hover:bg-[var(--muted)]/30 transition">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="text-[20px]">{prod.emoji}</span>
                            <div>
                              <p className="font-semibold text-[var(--fg)]">{prod.name}</p>
                              <p className="text-[11px] text-[var(--muted-fg)]">
                                {prod.brand} · {prod.unit}
                              </p>
                            </div>
                          </div>
                        </td>
                        {IRISH_SUPERMARKETS.map((s) => {
                          const isBest = s.id === best.storeId
                          return (
                            <td
                              key={s.id}
                              className={`px-3 py-3 text-right tabular-nums whitespace-nowrap ${
                                isBest
                                  ? 'font-bold text-emerald-700 dark:text-emerald-400'
                                  : 'text-[var(--muted-fg)]'
                              }`}
                            >
                              {formatMoney(prod.prices[s.id], 'EUR', settings.language)}
                            </td>
                          )
                        })}
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={IRISH_SUPERMARKETS.find((x) => x.id === best.storeId)?.searchUrl(prod.name)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted-fg)] hover:text-[var(--fg)] hover:bg-[var(--muted)]"
                              title={isPt ? 'Conferir preço real no site' : 'Check live price on site'}
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <Button size="xs" onClick={() => addRefToList(prod)}>
                              <Plus className="h-3.5 w-3.5" />
                              {isPt ? 'Lista' : 'Add'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        /* Live Irish stores & community receipt prices */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>{isPt ? 'Lojas na Irlanda (Open Prices)' : 'Stores in Ireland (Open Prices)'}</CardTitle>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setLoadingStores(true)
                  fetchIrishLocations().then(setStores).finally(() => setLoadingStores(false))
                }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingStores ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[500px] overflow-y-auto">
              {loadingStores ? (
                <div className="py-8 text-center text-[12.5px] text-[var(--muted-fg)]">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-emerald-600" />
                  {isPt ? 'Carregando lojas reais...' : 'Loading live stores...'}
                </div>
              ) : stores.length === 0 ? (
                <p className="py-6 text-center text-[12.5px] text-[var(--muted-fg)]">
                  {isPt ? 'Não foi possível carregar lojas agora.' : 'Could not load stores right now.'}
                </p>
              ) : (
                stores.map((st) => {
                  const active = st.id === selectedStoreId
                  return (
                    <button
                      key={st.id}
                      onClick={() => setSelectedStoreId(st.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'border-[var(--border)] hover:bg-[var(--muted)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-neutral-200 overflow-hidden">
                          {st.logoUrl ? (
                            <img src={st.logoUrl} alt={st.name} className="h-7 w-7 object-contain" />
                          ) : (
                            <Store className="h-4 w-4 text-[#0F766E]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold">{st.name}</p>
                          <p className="flex items-center gap-1 truncate text-[11px] text-[var(--muted-fg)]">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {st.city} {st.postcode ? `· ${st.postcode}` : ''}
                          </p>
                        </div>
                      </div>
                      <Badge variant="sage">{st.priceCount}</Badge>
                    </button>
                  )
                })
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader>
              <div>
                <CardTitle>{selectedStore ? `${selectedStore.name} — ${selectedStore.city}` : isPt ? 'Preços reais recentes' : 'Recent real prices'}</CardTitle>
                <CardDescription>
                  {isPt ? 'Registros reais enviados pela comunidade ao Open Prices (EUR).' : 'Real crowdsourced records submitted to Open Prices (EUR).'}
                </CardDescription>
              </div>
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" />
                Live IE
              </Badge>
            </CardHeader>
            <CardContent>
              {loadingStorePrices ? (
                <div className="py-12 text-center text-[13px] text-[var(--muted-fg)]">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-emerald-600" />
                  {isPt ? 'Carregando notas fiscais reais...' : 'Loading real receipt prices...'}
                </div>
              ) : storePrices.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[var(--muted-fg)]">
                  {isPt ? 'Selecione outra loja para visualizar preços.' : 'Select another store to inspect prices.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {storePrices.map((pr) => (
                    <div key={pr.id} className="flex items-center gap-3 rounded-2xl border border-[var(--border)] p-3 hover:border-emerald-500/40 transition">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800/60">
                        {pr.imageUrl ? (
                          <img src={pr.imageUrl} alt={pr.productName} className="h-full w-full object-contain p-1" />
                        ) : (
                          <ShoppingBasket className="h-5 w-5 text-neutral-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold">{pr.productName}</p>
                        <p className="truncate text-[11px] text-[var(--muted-fg)]">
                          {pr.brand || '—'} · {formatDate(pr.date, settings.language, settings.timezone, 'short')}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="text-[15px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {formatMoney(pr.price, 'EUR', settings.language)}
                          </span>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => addLiveToList(pr.productName, pr.quantity || '1', pr.price, pr.storeName)}
                          >
                            + {isPt ? 'Lista' : 'List'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
