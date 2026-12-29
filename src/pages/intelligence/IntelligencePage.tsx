import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowUpRight, Bot, Send, Sparkles, X } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DemoBanner,
  Input,
  PageHeader,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { formatMoney } from '@/lib/currency'

const SUGGESTED_PT = [
  'Quanto gastamos com alimentação este mês?',
  'Podemos comprar um carro de €10.000?',
  'Quais documentos vencem nos próximos 90 dias?',
  'Quanto dinheiro podemos economizar este ano?',
  'Quais são nossas despesas recorrentes?',
  'Quanto custa manter nossa casa por mês?',
]

const SUGGESTED_EN = [
  'How much did we spend on groceries this month?',
  'Can we afford a €10,000 car?',
  'Which documents expire in the next 90 days?',
  'How much can we save this year?',
  'What are our recurring subscriptions?',
  'How much does maintaining our home cost per month?',
]

export function IntelligencePage({
  defaultTab = 'insights',
  savingsOnly = false,
}: {
  defaultTab?: 'insights' | 'assistant'
  savingsOnly?: boolean
}) {
  const { t } = useTranslation()
  const { settings, insights, dismissInsight, documents } = useNestoraStore()
  const confirm = useConfirm()
  const metrics = useFamilyMetrics()
  const locale = settings.language
  const primary = settings.primaryCurrency

  const [tab, setTab] = useState<'insights' | 'assistant'>(defaultTab)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text:
        locale === 'pt-BR'
          ? 'Olá! Sou o assistente demonstrativo do Nestora. Minhas respostas são simuladas a partir dos dados fictícios da sua família neste navegador.'
          : 'Hello! I am the Nestora demo assistant. My answers are simulated locally using your mock family records.',
    },
  ])

  const answerQuestion = (q: string) => {
    const lower = q.toLowerCase()
    const fmt = (v: number) => formatMoney(v, primary, locale, { decimals: 0 })
    let reply = ''
    if (lower.includes('alimenta') || lower.includes('grocer')) {
      const val = metrics.spendingByCategory.groceries || 0
      reply = `No período atual, os gastos registrados em Mercado somam ${fmt(val)} (convertidos para ${primary} usando a taxa demonstrativa).`
    } else if (lower.includes('carro') || lower.includes('car')) {
      reply = `Com saldo disponível de ${fmt(metrics.availableBalance)} e reserva de emergência de ${metrics.emergencyMonths.toFixed(1)} meses, comprar um carro de € 10.000 reduziria a liquidez imediata, mas manteria a família financeiramente estável. Recomendo simular o cenário no Family Twin.`
    } else if (lower.includes('documento') || lower.includes('expir') || lower.includes('90')) {
      const names = metrics.expiringDocs.slice(0, 4).map((d) => d.title).join(', ')
      reply = `${metrics.expiringDocs.length} documentos vencem nos próximos 90 dias: ${names || 'nenhum alerta urgente'}.`
    } else if (lower.includes('economiz') || lower.includes('save')) {
      const annual = metrics.monthlySurplus * 12
      reply = `No ritmo atual (${metrics.savingsRate.toFixed(1)}% de taxa de poupança), vocês podem acumular cerca de ${fmt(Math.max(0, annual))} nos próximos 12 meses. Revisar assinaturas pode acrescentar cerca de € 492/ano.`
    } else if (lower.includes('recorrente') || lower.includes('subscri')) {
      reply = `As assinaturas ativas totalizam ${fmt(metrics.monthlySubscriptions)}/mês (${fmt(metrics.monthlySubscriptions * 12)}/ano).`
    } else if (lower.includes('casa') || lower.includes('home')) {
      const housing = (metrics.spendingByCategory.housing || 0) + (metrics.spendingByCategory.utilities || 0)
      reply = `O custo mensal consolidado de moradia e contas da casa está em ${fmt(housing)}.`
    } else {
      reply = `Resposta simulada com base nos dados locais (${documents.length} documentos, patrimônio líquido de ${fmt(metrics.netWorth)} e ${metrics.emergencyMonths.toFixed(1)} meses de reserva). Experimente uma das perguntas sugeridas!`
    }
    setMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'assistant', text: reply }])
    setInput('')
  }

  const visibleInsights = insights.filter((i) => {
    if (i.dismissed) return false
    if (savingsOnly) return i.type === 'saving' || i.type === 'opportunity'
    return true
  })

  const suggestions = locale === 'pt-BR' ? SUGGESTED_PT : SUGGESTED_EN

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.intelligence')}
        title={savingsOnly ? t('nav.savingsOpps') : tab === 'assistant' ? t('nav.aiAssistant') : t('nav.intelligenceCenter')}
        description="Recomendações proativas e respostas baseadas exclusivamente nos dados demonstrativos locais."
        actions={
          !savingsOnly && (
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
              <button
                onClick={() => setTab('insights')}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                  tab === 'insights' ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]'
                }`}
              >
                Insights
              </button>
              <button
                onClick={() => setTab('assistant')}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                  tab === 'assistant' ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]'
                }`}
              >
                {t('nav.aiAssistant')}
              </button>
            </div>
          )
        }
      />

      <DemoBanner text="IA simulada localmente para demonstração. Nenhum serviço externo de inteligência artificial ou open banking está conectado." />

      {tab === 'insights' || savingsOnly ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleInsights.map((ins) => (
            <Card key={ins.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#C5A476]" />
                    <Badge variant={ins.priority === 'high' ? 'warning' : ins.priority === 'medium' ? 'champagne' : 'sage'}>
                      {ins.type}
                    </Badge>
                  </div>
                  <button
                    onClick={async () => {
                      const name = locale === 'pt-BR' ? ins.titlePt : ins.titleEn
                      const ok = await confirm({
                        message: t('app.confirmDismissNamed', { name }),
                        tone: 'danger',
                      })
                      if (!ok) return
                      dismissInsight(ins.id)
                    }}
                    className="rounded-lg p-1 text-[var(--muted-fg)] hover:bg-[var(--muted)] cursor-pointer"
                    aria-label="Dismiss"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h3 className="mt-3 text-[15.5px] font-semibold">
                  {locale === 'pt-BR' ? ins.titlePt : ins.titleEn}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted-fg)]">
                  {locale === 'pt-BR' ? ins.summaryPt : ins.summaryEn}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between">
                <Link
                  to={ins.actionRoute}
                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#21483C] hover:underline dark:text-[#91AD9C]"
                >
                  {locale === 'pt-BR' ? ins.actionLabelPt : ins.actionLabelEn}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-8 flex flex-col h-[540px]">
            <CardHeader className="border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#21483C] text-[#C5A476]">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle>Nestora Assistant</CardTitle>
                  <CardDescription>{t('app.simulatedAI')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto space-y-3 py-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-auto bg-[#21483C] text-[#F7F5EF]'
                      : 'bg-[var(--muted)] text-[var(--fg)]'
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (input.trim()) answerQuestion(input.trim())
              }}
              className="border-t border-[var(--border)] p-3 flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pergunte sobre finanças, documentos ou patrimônio..."
              />
              <Button type="submit">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Perguntas sugeridas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {suggestions.map((q) => (
                <button
                  key={q}
                  onClick={() => answerQuestion(q)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--muted)]/35 px-3.5 py-2.5 text-left text-[12.5px] transition hover:border-[#C5A476]/60 hover:bg-[var(--muted)] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
