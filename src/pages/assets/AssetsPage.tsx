import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Archive, Building2, Car, Landmark, Plus, ShieldCheck, Wrench } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { Badge, Button, Card, Input, Modal, ModalActions, ModalCancelButton, Money, PageHeader, Select } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { ItemActions } from '@/components/ui/ItemActions'
import type { AssetItem, InsurancePolicy, InventoryItem, MaintenanceRecord } from '@/types'
import { convertCurrency, formatMoney } from '@/lib/currency'
import { formatDate } from '@/lib/format'
import type { AssetType, Currency } from '@/types'

export function AssetsPage({
  section = 'all',
}: {
  section?: 'all' | 'property' | 'vehicle' | 'insurance' | 'inventory' | 'maintenance'
}) {
  const { t } = useTranslation()
  const {
    assets, insurances, inventory, maintenance, members, settings,
    addInventoryItem, updateInventoryItem, deleteInventoryItem,
    addAsset, updateAsset, deleteAsset,
    addInsurance, updateInsurance, deleteInsurance,
    addMaintenance, updateMaintenance, deleteMaintenance,
  } = useNestoraStore()
  const primary = settings.primaryCurrency
  const [invOpen, setInvOpen] = useState(false)
  const [assetOpen, setAssetOpen] = useState(false)
  const [insOpen, setInsOpen] = useState(false)
  const [mntOpen, setMntOpen] = useState(false)
  const [editingAsset, setEditingAsset] = useState<AssetItem | null>(null)
  const [editingInv, setEditingInv] = useState<InventoryItem | null>(null)
  const [editingIns, setEditingIns] = useState<InsurancePolicy | null>(null)
  const [editingMnt, setEditingMnt] = useState<MaintenanceRecord | null>(null)
  const [insName, setInsName] = useState('')
  const [insProvider, setInsProvider] = useState('')
  const [insPremium, setInsPremium] = useState('')
  const [insRenewal, setInsRenewal] = useState('2027-12-01')
  const [mntTitle, setMntTitle] = useState('')
  const [mntProvider, setMntProvider] = useState('')
  const [mntDate, setMntDate] = useState('2027-01-15')
  const [mntCost, setMntCost] = useState('')

  const [invName, setInvName] = useState('')
  const [invRoom, setInvRoom] = useState('Cozinha')
  const [invBrand, setInvBrand] = useState('')
  const [invPrice, setInvPrice] = useState('')
  const [invWarranty, setInvWarranty] = useState('2028-12-01')

  const [aName, setAName] = useState('')
  const [aType, setAType] = useState<AssetType>('property')
  const [aValue, setAValue] = useState('')
  const [aCurr, setACurr] = useState<Currency>(primary)

  if (section === 'insurance') {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t('navGroups.assets')}
          title={t('nav.insurance')}
          description="Apólices familiares, coberturas, prêmios e renovações."
          actions={
            <Button size="sm" onClick={() => { setEditingIns(null); setInsName(''); setInsProvider(''); setInsPremium(''); setInsOpen(true) }}>
              <Plus className="h-4 w-4" />
              Nova apólice
            </Button>
          }
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {insurances.map((ins) => (
            <Card key={ins.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#21483C]/10 text-[#21483C] dark:bg-[#91AD9C]/15 dark:text-[#CBE0D2]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-semibold">{ins.name}</h3>
                    <p className="text-[12px] text-[var(--muted-fg)]">{ins.provider} · {ins.policyNumber}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant={ins.status === 'expiring_soon' ? 'warning' : 'success'}>
                    {t(`status.${ins.status}`)}
                  </Badge>
                  <ItemActions
                    name={ins.name}
                    onEdit={() => {
                      setEditingIns(ins)
                      setInsName(ins.name)
                      setInsProvider(ins.provider)
                      setInsPremium(String(ins.premium))
                      setInsRenewal(ins.renewalDate)
                      setInsOpen(true)
                    }}
                    onDelete={() => {
                      deleteInsurance(ins.id)
                      toast.success(t('app.deletedNamed', { name: ins.name }))
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--muted)]/50 p-3 text-[12px]">
                <div>
                  <p className="text-[10.5px] text-[var(--muted-fg)]">Prêmio ({ins.cycle})</p>
                  <p className="font-semibold"><Money amount={ins.premium} currency={ins.currency} /></p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[var(--muted-fg)]">Cobertura</p>
                  <p className="font-semibold"><Money amount={ins.coverageAmount} currency={ins.currency} decimals={0} compact /></p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[var(--muted-fg)]">Renovação</p>
                  <p className="font-semibold">{formatDate(ins.renewalDate, settings.language, settings.timezone, 'short')}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <Modal open={insOpen} onClose={() => setInsOpen(false)} title={editingIns ? t('app.edit') : 'Nova apólice'}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!insName.trim()) return
              if (editingIns) {
                updateInsurance(editingIns.id, { name: insName.trim(), provider: insProvider || 'Seguradora', premium: Number(insPremium) || 0, renewalDate: insRenewal })
                toast.success(t('app.savedNamed', { name: insName.trim() }))
              } else {
                addInsurance({
                  name: insName.trim(),
                  provider: insProvider || 'Seguradora',
                  type: 'home',
                  policyNumber: '—',
                  premium: Number(insPremium) || 0,
                  currency: primary,
                  cycle: 'annual',
                  coverageAmount: 0,
                  startDate: '2026-12-28',
                  renewalDate: insRenewal,
                  memberIds: members[0]?.id ? [members[0].id] : [],
                  status: 'active',
                })
                toast.success('Apólice adicionada!')
              }
              setInsOpen(false)
            }}
          >
            <Input value={insName} onChange={(e) => setInsName(e.target.value)} required placeholder="Nome da apólice" />
            <Input value={insProvider} onChange={(e) => setInsProvider(e.target.value)} placeholder="Seguradora" />
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" value={insPremium} onChange={(e) => setInsPremium(e.target.value)} placeholder="Prêmio" />
              <Input type="date" value={insRenewal} onChange={(e) => setInsRenewal(e.target.value)} />
            </div>
            <ModalActions>
              <ModalCancelButton />
              <Button type="submit">{t('app.save')}</Button>
            </ModalActions>
          </form>
        </Modal>
      </div>
    )
  }

  if (section === 'inventory') {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t('navGroups.assets')}
          title={t('nav.inventory')}
          description="Controle de eletrodomésticos, móveis, eletrônicos e datas de garantia."
          actions={
            <Button size="sm" onClick={() => { setEditingInv(null); setInvName(''); setInvBrand(''); setInvPrice(''); setInvOpen(true) }}>
              <Plus className="h-4 w-4" />
              Novo item
            </Button>
          }
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {inventory.map((item) => (
            <Card key={item.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C5A476]/15 text-[#8A6A3B] dark:text-[#E2C9A0]">
                    <Archive className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[14.5px] font-semibold">{item.name}</h3>
                    <p className="text-[12px] text-[var(--muted-fg)]">{item.brand} · {item.room}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="default" className="capitalize">{item.category}</Badge>
                  <ItemActions
                    name={item.name}
                    onEdit={() => {
                      setEditingInv(item)
                      setInvName(item.name)
                      setInvBrand(item.brand)
                      setInvRoom(item.room)
                      setInvPrice(String(item.purchasePrice))
                      setInvWarranty(item.warrantyExpiration || '')
                      setInvOpen(true)
                    }}
                    onDelete={() => {
                      deleteInventoryItem(item.id)
                      toast.success(t('app.deletedNamed', { name: item.name }))
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[12.5px] border-t border-[var(--border)] pt-3">
                <span className="font-semibold"><Money amount={item.purchasePrice} currency={item.currency} decimals={0} /></span>
                <span className="text-[var(--muted-fg)]">
                  Garantia: {item.warrantyExpiration ? formatDate(item.warrantyExpiration, settings.language, settings.timezone, 'short') : '—'}
                </span>
              </div>
            </Card>
          ))}
        </div>

        <Modal open={invOpen} onClose={() => setInvOpen(false)} title={editingInv ? t('app.edit') : 'Adicionar item ao inventário'}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!invName.trim()) return
              if (editingInv) {
                updateInventoryItem(editingInv.id, {
                  name: invName.trim(),
                  room: invRoom,
                  brand: invBrand || '—',
                  purchasePrice: Number(invPrice) || 0,
                  warrantyExpiration: invWarranty,
                })
                toast.success(t('app.savedNamed', { name: invName.trim() }))
              } else {
                addInventoryItem({
                  name: invName.trim(),
                  category: 'appliance',
                  room: invRoom,
                  brand: invBrand || '—',
                  purchaseDate: '2026-12-28',
                  purchasePrice: Number(invPrice) || 0,
                  currency: primary,
                  warrantyExpiration: invWarranty,
                })
                toast.success('Item adicionado ao inventário!')
              }
              setInvOpen(false)
              setInvName('')
              setEditingInv(null)
            }}
            className="space-y-3"
          >
            <Input value={invName} onChange={(e) => setInvName(e.target.value)} required placeholder="Nome do item" />
            <div className="grid grid-cols-2 gap-3">
              <Input value={invBrand} onChange={(e) => setInvBrand(e.target.value)} placeholder="Marca" />
              <Input value={invRoom} onChange={(e) => setInvRoom(e.target.value)} placeholder="Cômodo" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" value={invPrice} onChange={(e) => setInvPrice(e.target.value)} placeholder="Valor" />
              <Input type="date" value={invWarranty} onChange={(e) => setInvWarranty(e.target.value)} />
            </div>
            <ModalActions>
              <ModalCancelButton />
              <Button type="submit">{t('app.save')}</Button>
            </ModalActions>
          </form>
        </Modal>
      </div>
    )
  }

  if (section === 'maintenance') {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t('navGroups.assets')}
          title={t('nav.maintenance')}
          description="Histórico e agenda de revisões preventivas de imóveis, veículos e eletrodomésticos."
          actions={
            <Button size="sm" onClick={() => { setEditingMnt(null); setMntTitle(''); setMntProvider(''); setMntCost(''); setMntOpen(true) }}>
              <Plus className="h-4 w-4" />
              Nova manutenção
            </Button>
          }
        />
        <div className="space-y-3">
          {maintenance.map((m) => (
            <Card key={m.id} className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--muted)] text-[var(--fg)]">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-[14px]">{m.title}</p>
                  <p className="text-[12px] text-[var(--muted-fg)]">
                    {m.provider} · {formatDate(m.scheduledDate, settings.language, settings.timezone, 'medium')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-[14px] tabular-nums">
                  {m.cost > 0 ? <Money amount={m.cost} currency={m.currency} /> : 'Sem custo'}
                </span>
                <Badge variant={m.status === 'completed' ? 'success' : 'sage'}>{t(`status.${m.status}`)}</Badge>
                <ItemActions
                  name={m.title}
                  onEdit={() => {
                    setEditingMnt(m)
                    setMntTitle(m.title)
                    setMntProvider(m.provider)
                    setMntDate(m.scheduledDate)
                    setMntCost(String(m.cost))
                    setMntOpen(true)
                  }}
                  onDelete={() => {
                    deleteMaintenance(m.id)
                    toast.success(t('app.deletedNamed', { name: m.title }))
                  }}
                />
              </div>
            </Card>
          ))}
        </div>
        <Modal open={mntOpen} onClose={() => setMntOpen(false)} title={editingMnt ? t('app.edit') : 'Nova manutenção'}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!mntTitle.trim()) return
              if (editingMnt) {
                updateMaintenance(editingMnt.id, { title: mntTitle.trim(), provider: mntProvider || 'Prestador', scheduledDate: mntDate, cost: Number(mntCost) || 0 })
                toast.success(t('app.savedNamed', { name: mntTitle.trim() }))
              } else {
                addMaintenance({
                  title: mntTitle.trim(),
                  targetType: 'property',
                  targetId: assets[0]?.id || '',
                  provider: mntProvider || 'Prestador',
                  scheduledDate: mntDate,
                  cost: Number(mntCost) || 0,
                  currency: primary,
                  status: 'scheduled',
                })
                toast.success('Manutenção adicionada!')
              }
              setMntOpen(false)
            }}
          >
            <Input value={mntTitle} onChange={(e) => setMntTitle(e.target.value)} required placeholder="Título" />
            <Input value={mntProvider} onChange={(e) => setMntProvider(e.target.value)} placeholder="Prestador" />
            <div className="grid grid-cols-2 gap-3">
              <Input type="date" value={mntDate} onChange={(e) => setMntDate(e.target.value)} />
              <Input type="number" value={mntCost} onChange={(e) => setMntCost(e.target.value)} placeholder="Custo" />
            </div>
            <ModalActions>
              <ModalCancelButton />
              <Button type="submit">{t('app.save')}</Button>
            </ModalActions>
          </form>
        </Modal>
      </div>
    )
  }

  const filteredAssets = assets.filter((a) => section === 'all' || a.type === section)
  const totalEquity = filteredAssets.reduce(
    (s, a) => s + convertCurrency(a.currentValue - a.outstandingDebt, a.currency, primary),
    0
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.assets')}
        title={section === 'property' ? t('nav.properties') : section === 'vehicle' ? t('nav.vehicles') : t('nav.assetsOverview')}
        description="Acompanhe valor atual, patrimônio líquido, despesas associadas e histórico."
        actions={
          <Button size="sm" onClick={() => { setEditingAsset(null); setAName(''); setAValue(''); setAssetOpen(true) }}>
            <Plus className="h-4 w-4" />
            Novo bem
          </Button>
        }
      />

      <Card className="bg-nestora-hero border-0 text-[#F7F5EF] p-6">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#C5A476]">Patrimônio líquido dos bens exibidos ({primary})</p>
        <p className="mt-1 text-[34px] font-semibold tabular-nums">
          <Money amount={totalEquity} currency={primary} decimals={0} />
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {filteredAssets.map((a) => {
          const equity = a.currentValue - a.outstandingDebt
          const Icon = a.type === 'property' ? Building2 : a.type === 'vehicle' ? Car : Landmark
          return (
            <Card key={a.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#21483C] text-[#F7F5EF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-semibold">{a.name}</h3>
                    <p className="text-[12px] text-[var(--muted-fg)]">{a.locationOrPlate} · {a.currency}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="champagne" className="capitalize">{a.type}</Badge>
                  <ItemActions
                    name={a.name}
                    onEdit={() => {
                      setEditingAsset(a)
                      setAName(a.name)
                      setAType(a.type)
                      setAValue(String(a.currentValue))
                      setACurr(a.currency)
                      setAssetOpen(true)
                    }}
                    onDelete={() => {
                      deleteAsset(a.id)
                      toast.success(t('app.deletedNamed', { name: a.name }))
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--muted)]/50 p-3 text-[12px]">
                <div>
                  <p className="text-[10.5px] text-[var(--muted-fg)]">Valor atual</p>
                  <p className="font-semibold"><Money amount={a.currentValue} currency={a.currency} decimals={0} compact /></p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[var(--muted-fg)]">Saldo devedor</p>
                  <p className="font-semibold"><Money amount={a.outstandingDebt} currency={a.currency} decimals={0} compact /></p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[var(--muted-fg)]">Equity líquido</p>
                  <p className="font-semibold text-[#2C6E58] dark:text-[#7CD0B0]"><Money amount={equity} currency={a.currency} decimals={0} compact /></p>
                </div>
              </div>

              <div className="h-[110px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={a.valueHistory}>
                    <XAxis dataKey="period" tick={{ fill: 'var(--muted-fg)', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--popover)', borderColor: 'var(--border)', borderRadius: 10, fontSize: 11.5 }}
                      formatter={(v: number) => formatMoney(v, a.currency, settings.language, { decimals: 0 })}
                    />
                    <Area type="monotone" dataKey="value" stroke="#C5A476" strokeWidth={2} fill="#C5A476" fillOpacity={0.18} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-3 text-[11.5px]">
                {Object.entries(a.specs).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <span className="text-[var(--muted-fg)]">{k}:</span>
                    <span className="font-medium truncate">{v}</span>
                  </div>
                ))}
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={assetOpen} onClose={() => setAssetOpen(false)} title={editingAsset ? t('app.edit') : 'Cadastrar novo bem'}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!aName.trim() || !Number(aValue)) return
            if (editingAsset) {
              updateAsset(editingAsset.id, {
                name: aName.trim(),
                type: aType,
                currentValue: Number(aValue),
                currency: aCurr,
              })
              toast.success(t('app.savedNamed', { name: aName.trim() }))
            } else {
              addAsset({
                name: aName.trim(),
                type: aType,
                currentValue: Number(aValue),
                purchaseValue: Number(aValue),
                currency: aCurr,
                purchaseDate: '2026-12-28',
                outstandingDebt: 0,
                monthlyExpense: 0,
                relatedMemberIds: members[0]?.id ? [members[0].id] : [],
                valueHistory: [{ period: '2026', value: Number(aValue) }],
                specs: { Origem: 'Cadastro manual' },
              })
              toast.success('Bem adicionado ao patrimônio!')
            }
            setAssetOpen(false)
            setAName('')
            setAValue('')
            setEditingAsset(null)
          }}
          className="space-y-3"
        >
          <Input value={aName} onChange={(e) => setAName(e.target.value)} required placeholder="Nome do bem" />
          <div className="grid grid-cols-3 gap-2">
            <Select value={aType} onChange={(e) => setAType(e.target.value as AssetType)}>
              <option value="property">Imóvel</option>
              <option value="vehicle">Veículo</option>
              <option value="personal">Pessoal</option>
              <option value="investment">Investimento</option>
            </Select>
            <Input type="number" value={aValue} onChange={(e) => setAValue(e.target.value)} required placeholder="Valor" />
            <Select value={aCurr} onChange={(e) => setACurr(e.target.value as Currency)}>
              <option value="EUR">EUR</option>
              <option value="BRL">BRL</option>
            </Select>
          </div>
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
