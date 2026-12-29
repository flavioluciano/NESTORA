import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Money, PageHeader } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import type { Currency } from '@/types'

type NodeKind = 'family' | 'member' | 'asset' | 'account' | 'document' | 'insurance' | 'goal' | 'event'

interface GraphNode {
  id: string
  label: string
  subtitle: string
  kind: NodeKind
  x: number
  y: number
  color: string
  amount?: number
  currency?: Currency
  meta?: Record<string, string>
}

interface GraphEdge {
  from: string
  to: string
  label?: string
}

const KIND_COLOR: Record<NodeKind, string> = {
  family: '#21483C',
  member: '#2B5D4D',
  asset: '#C5A476',
  account: '#3B6478',
  document: '#7B6D5A',
  insurance: '#2C6E58',
  goal: '#91AD9C',
  event: '#9E7E50',
}

export function LifeGraphPage() {
  const { t } = useTranslation()
  const { settings, members, assets, accounts, documents, insurances, goals, events } = useNestoraStore()
  const [filter, setFilter] = useState<'all' | NodeKind>('all')
  const [selectedId, setSelectedId] = useState<string>('family_root')
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState<{ x: number; y: number } | null>(null)

  const { nodes, edges } = useMemo(() => {
    const cx = 500
    const cy = 365
    const list: GraphNode[] = [
      {
        id: 'family_root',
        label: settings.familyName,
        subtitle: `${members.length} membros · ${settings.country}`,
        kind: 'family',
        x: cx,
        y: cy,
        color: '#21483C',
      },
    ]
    const links: GraphEdge[] = []

    const placeRing = <T,>(
      items: T[],
      radius: number,
      startAngle: number,
      arc: number,
      build: (item: T, x: number, y: number) => { node: GraphNode; connectTo?: string[] }
    ) => {
      items.forEach((item, idx) => {
        const angle =
          items.length === 1
            ? startAngle
            : startAngle + (arc * idx) / Math.max(1, items.length - (arc >= Math.PI * 1.9 ? 0 : 1))
        const x = cx + Math.cos(angle) * radius
        const y = cy + Math.sin(angle) * radius
        const res = build(item, x, y)
        list.push(res.node)
        ;(res.connectTo || ['family_root']).forEach((target) => {
          links.push({ from: target, to: res.node.id })
        })
      })
    }

    // Inner ring: Family members
    placeRing(members, 130, -Math.PI / 2, Math.PI * 2, (m, x, y) => ({
      node: {
        id: m.id,
        label: m.nickname,
        subtitle: t(`roles.${m.role}`),
        kind: 'member',
        x,
        y,
        color: m.avatarColor,
        amount: m.monthlyIncome,
        currency: m.incomeCurrency,
      },
      connectTo: ['family_root'],
    }))

    // Middle ring: Assets + Accounts + Goals
    const middleItems = [
      ...assets.slice(0, 4).map((a) => ({
        id: a.id,
        label: a.name.split('—')[0].trim(),
        subtitle: a.locationOrPlate || a.type,
        kind: 'asset' as NodeKind,
        amount: a.currentValue,
        currency: a.currency,
        connectTo: ['family_root', ...a.relatedMemberIds.slice(0, 1)],
      })),
      ...accounts.slice(0, 4).map((acc) => ({
        id: acc.id,
        label: acc.name,
        subtitle: `${acc.institution} · ${acc.currency}`,
        kind: 'account' as NodeKind,
        amount: acc.balance,
        currency: acc.currency,
        connectTo: ['family_root', acc.ownerId],
      })),
      ...goals.slice(0, 3).map((g) => ({
        id: g.id,
        label: g.title.split('—')[0].trim(),
        subtitle: `${Math.round((g.currentAmount / g.targetAmount) * 100)}% concluído`,
        kind: 'goal' as NodeKind,
        amount: g.currentAmount,
        currency: g.currency,
        connectTo: ['family_root'],
      })),
    ]

    placeRing(middleItems, 238, -Math.PI * 0.85, Math.PI * 2, (item, x, y) => ({
      node: { ...item, x, y, color: KIND_COLOR[item.kind] },
      connectTo: item.connectTo,
    }))

    // Outer ring: Key documents + Insurance + Upcoming events
    const outerItems = [
      ...documents.slice(0, 5).map((d) => ({
        id: d.id,
        label: d.title.slice(0, 22),
        subtitle: t(`docCategories.${d.category}`),
        kind: 'document' as NodeKind,
        connectTo: [d.assetId || d.memberId || 'family_root'],
      })),
      ...insurances.slice(0, 3).map((ins) => ({
        id: ins.id,
        label: ins.name,
        subtitle: ins.provider,
        kind: 'insurance' as NodeKind,
        amount: ins.premium,
        currency: ins.currency,
        connectTo: [ins.assetId || 'family_root'],
      })),
      ...events.slice(0, 3).map((ev) => ({
        id: ev.id,
        label: ev.title.slice(0, 22),
        subtitle: ev.date,
        kind: 'event' as NodeKind,
        connectTo: [ev.memberIds[0] || 'family_root'],
      })),
    ]

    placeRing(outerItems, 325, -Math.PI * 0.7, Math.PI * 2, (item, x, y) => ({
      node: { ...item, x, y, color: KIND_COLOR[item.kind] },
      connectTo: item.connectTo,
    }))

    return { nodes: list, edges: links }
  }, [settings, members, assets, accounts, documents, insurances, goals, events, t])

  const selectedNode = nodes.find((n) => n.id === selectedId) || nodes[0]
  const connectedIds = useMemo(() => {
    const s = new Set<string>([selectedId])
    edges.forEach((e) => {
      if (e.from === selectedId) s.add(e.to)
      if (e.to === selectedId) s.add(e.from)
    })
    return s
  }, [edges, selectedId])

  const relatedNodes = useMemo(
    () => nodes.filter((n) => n.id !== selectedId && connectedIds.has(n.id)),
    [nodes, connectedIds, selectedId]
  )

  const filterChips: { id: 'all' | NodeKind; label: string }[] = [
    { id: 'all', label: t('lifeGraph.allTypes') },
    { id: 'member', label: t('lifeGraph.members') },
    { id: 'asset', label: t('lifeGraph.assets') },
    { id: 'account', label: t('lifeGraph.accounts') },
    { id: 'document', label: t('lifeGraph.documents') },
    { id: 'insurance', label: t('lifeGraph.insurance') },
    { id: 'goal', label: t('lifeGraph.goals') },
    { id: 'event', label: t('lifeGraph.events') },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.intelligence')}
        title={t('lifeGraph.title')}
        description={t('lifeGraph.subtitle')}
        actions={
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.max(0.65, z - 0.15))} aria-label="Zoom out">
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.min(1.6, z + 0.15))} aria-label="Zoom in">
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setZoom(1)
                setPan({ x: 0, y: 0 })
              }}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {t('lifeGraph.resetZoom')}
            </Button>
          </div>
        }
      />

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {filterChips.map((chip) => (
          <button
            key={chip.id}
            onClick={() => setFilter(chip.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition cursor-pointer ${
              filter === chip.id
                ? 'border-[#21483C] bg-[#21483C] text-[#F7F5EF] dark:border-[#91AD9C] dark:bg-[#91AD9C] dark:text-[#111614]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] hover:text-[var(--fg)]'
            }`}
          >
            {chip.id !== 'all' && (
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: KIND_COLOR[chip.id] }} />
            )}
            {chip.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Interactive SVG canvas */}
        <Card className="relative overflow-hidden lg:col-span-8 flex flex-col min-h-[560px] bg-[var(--card)]">
          <div className="border-b border-[var(--border)] px-4 py-2 text-[11px] text-[var(--muted-fg)]">
            {t('lifeGraph.clickHint')}
          </div>
          <svg
            viewBox="0 0 1000 720"
            className="h-[530px] w-full select-none cursor-grab active:cursor-grabbing"
            onMouseDown={(e) => setDragging({ x: e.clientX - pan.x, y: e.clientY - pan.y })}
            onMouseMove={(e) => {
              if (!dragging) return
              setPan({ x: e.clientX - dragging.x, y: e.clientY - dragging.y })
            }}
            onMouseUp={() => setDragging(null)}
            onMouseLeave={() => setDragging(null)}
          >
            <g transform={`translate(${pan.x + 500 * (1 - zoom)}, ${pan.y + 365 * (1 - zoom)}) scale(${zoom})`}>
              {/* Concentric decorative orbital rings */}
              <circle cx={500} cy={365} r={130} fill="none" stroke="var(--border)" strokeDasharray="4 6" />
              <circle cx={500} cy={365} r={238} fill="none" stroke="var(--border)" strokeDasharray="4 6" />
              <circle cx={500} cy={365} r={325} fill="none" stroke="var(--border)" strokeDasharray="4 8" />

              {/* Edges */}
              {edges.map((e, idx) => {
                const a = nodes.find((n) => n.id === e.from)
                const b = nodes.find((n) => n.id === e.to)
                if (!a || !b) return null
                const isHighlighted = e.from === selectedId || e.to === selectedId
                const hiddenByFilter = filter !== 'all' && a.kind !== filter && b.kind !== filter && a.kind !== 'family' && b.kind !== 'family'
                if (hiddenByFilter) return null
                return (
                  <line
                    key={idx}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={isHighlighted ? '#C5A476' : 'var(--border)'}
                    strokeWidth={isHighlighted ? 2.2 : 1.1}
                    strokeOpacity={isHighlighted ? 0.95 : 0.65}
                  />
                )
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const isCenter = node.kind === 'family'
                const isSelected = node.id === selectedId
                const isDimmed =
                  (filter !== 'all' && node.kind !== filter && !isCenter) ||
                  (selectedId !== 'family_root' && !connectedIds.has(node.id))
                const radius = isCenter ? 38 : node.kind === 'member' ? 24 : 18

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={(ev) => {
                      ev.stopPropagation()
                      setSelectedId(node.id)
                    }}
                    className="cursor-pointer transition-opacity duration-200"
                    style={{ opacity: isDimmed ? 0.25 : 1 }}
                  >
                    {isSelected && (
                      <circle r={radius + 8} fill="none" stroke="#C5A476" strokeWidth={2.5} strokeOpacity={0.75} />
                    )}
                    <circle
                      r={radius}
                      fill={node.color}
                      stroke="#F7F5EF"
                      strokeWidth={isCenter ? 3 : 2}
                    />
                    <text
                      textAnchor="middle"
                      dy="4"
                      fontSize={isCenter ? 11 : 9}
                      fontWeight={700}
                      fill="#F7F5EF"
                    >
                      {node.label.slice(0, isCenter ? 7 : 2).toUpperCase()}
                    </text>
                    <text
                      y={radius + 14}
                      textAnchor="middle"
                      fontSize={isCenter ? 12 : 10}
                      fontWeight={isSelected ? 700 : 500}
                      fill="var(--fg)"
                    >
                      {node.label}
                    </text>
                  </g>
                )
              })}
            </g>
          </svg>
        </Card>

        {/* Contextual Node Details Panel */}
        <Card className="lg:col-span-4 flex flex-col">
          <CardHeader>
            <div>
              <Badge variant="champagne" className="mb-2 capitalize">{selectedNode.kind}</Badge>
              <CardTitle className="text-[19px]">{selectedNode.label}</CardTitle>
              <p className="mt-1 text-[12.5px] text-[var(--muted-fg)]">{selectedNode.subtitle}</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 flex-1">
            {selectedNode.amount !== undefined && selectedNode.currency && (
              <div className="rounded-xl bg-[var(--muted)]/55 p-3.5">
                <p className="text-[11px] uppercase tracking-wider text-[var(--muted-fg)]">Impacto financeiro</p>
                <p className="mt-1 text-[22px] font-semibold">
                  <Money amount={selectedNode.amount} currency={selectedNode.currency} decimals={0} />
                </p>
              </div>
            )}

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                {t('lifeGraph.relationships')} ({relatedNodes.length})
              </p>
              <div className="max-h-[310px] overflow-y-auto space-y-1.5 pr-1">
                {relatedNodes.map((rn) => (
                  <button
                    key={rn.id}
                    onClick={() => setSelectedId(rn.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-left text-[12.5px] transition hover:bg-[var(--muted)]/60 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: rn.color }} />
                      <span className="truncate font-medium">{rn.label}</span>
                    </div>
                    <span className="text-[10.5px] text-[var(--muted-fg)] capitalize shrink-0">{rn.kind}</span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
