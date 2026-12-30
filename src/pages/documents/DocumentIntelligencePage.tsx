import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  Check,
  FileCheck2,
  FileText,
  Send,
  Sparkles,
  CalendarPlus,
  ArrowLeftRight,
  Link2,
} from 'lucide-react'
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
  EmptyState,
  PageHeader,
  ProgressBar,
  Select,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { APP_TODAY } from '@/lib/cashClosing'

const PIPELINE_STEPS = [
  'Upload recebido',
  'Classificação do documento',
  'Extração simulada de texto',
  'Identificação de entidades e cláusulas',
  'Revisão humana pronta',
]

export function DocumentIntelligencePage() {
  const { t } = useTranslation()
  const { documents, members, assets, accounts, addTransaction, addEvent, settings } = useNestoraStore()
  const docsWithAI = documents.filter((d) => d.extracted)
  const [selectedId, setSelectedId] = useState(docsWithAI[0]?.id || documents[0]?.id)
  const activeDoc = documents.find((d) => d.id === selectedId) || documents[0]

  const [pipelineStep, setPipelineStep] = useState(5)
  const [processing, setProcessing] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  // Editable extracted fields
  const [company, setCompany] = useState(activeDoc?.extracted?.companyName || '')
  const [value, setValue] = useState(String(activeDoc?.extracted?.contractValue || ''))
  const [expiration, setExpiration] = useState(activeDoc?.extracted?.expirationDate || activeDoc?.expirationDate || '')
  const [memberId, setMemberId] = useState(activeDoc?.extracted?.relatedMemberId || members[0]?.id || '')
  const [assetId, setAssetId] = useState(activeDoc?.extracted?.relatedAssetId || '')

  // Simulated document chat
  const [question, setQuestion] = useState('')
  const [chat, setChat] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text:
        settings.language === 'pt-BR'
          ? 'Revise os campos extraídos deste documento da família. Pergunte sobre prazos, renovação ou valores.'
          : 'Review the extracted fields from this family document. Ask about dates, renewal or amounts.',
    },
  ])

  const selectDocument = (id: string) => {
    setSelectedId(id)
    setConfirmed(false)
    const d = documents.find((x) => x.id === id)
    if (d?.extracted) {
      setCompany(d.extracted.companyName)
      setValue(String(d.extracted.contractValue || ''))
      setExpiration(d.extracted.expirationDate || '')
      setMemberId(d.extracted.relatedMemberId || members[0]?.id || '')
      setAssetId(d.extracted.relatedAssetId || '')
    }
  }

  const runDemoPipeline = () => {
    setProcessing(true)
    setConfirmed(false)
    setPipelineStep(0)
    let current = 0
    const timer = setInterval(() => {
      current += 1
      setPipelineStep(current)
      if (current >= PIPELINE_STEPS.length) {
        clearInterval(timer)
        setProcessing(false)
        toast.success('Extração simulada concluída — revise os campos antes de confirmar.')
      }
    }, 450)
  }

  const handleConfirm = () => {
    if (!activeDoc) return
    const accountId = accounts[0]?.id
    const num = Number(value) || 0
    if (num > 0) {
      if (!accountId) {
        toast.error(settings.language === 'pt-BR' ? 'Cadastre uma conta antes de criar o lançamento.' : 'Add an account before creating the transaction.')
        return
      }
      addTransaction({
        description: `${activeDoc.title}${company ? ` (${company})` : ''}`,
        amount: num,
        currency: activeDoc.extracted?.currency || settings.primaryCurrency,
        type: 'expense',
        category: activeDoc.category === 'insurance' ? 'insurance' : 'housing',
        accountId,
        date: expiration || APP_TODAY,
        memberId: memberId || members[0]?.id || '',
        recurrence: 'monthly',
        status: 'scheduled',
        isShared: true,
        assetId: assetId || undefined,
      })
    }
    if (expiration) {
      addEvent({
        title: `Renovação — ${activeDoc.title}`,
        date: expiration,
        type: 'renewal',
        memberIds: [memberId || members[0]?.id || ''],
        recurrence: 'annual',
        relatedEntity: { type: 'document', id: activeDoc.id },
      })
    }
    setConfirmed(true)
    toast.success('Registros financeiros e lembrete criados a partir da sua revisão!')
  }

  const askQuestion = (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim()) return
    if (!activeDoc) return
    const q = question.trim()
    let reply =
      settings.language === 'pt-BR'
        ? `Com base no documento "${activeDoc.title}", o vencimento informado é ${expiration || 'não especificado'}${company ? ` junto a ${company}` : ''}.`
        : `Based on "${activeDoc.title}", the recorded expiration is ${expiration || 'unspecified'}${company ? ` with ${company}` : ''}.`
    if (q.toLowerCase().includes('valor') || q.toLowerCase().includes('value') || q.toLowerCase().includes('custo')) {
      reply =
        settings.language === 'pt-BR'
          ? `O valor informado é ${activeDoc.extracted?.currency || settings.primaryCurrency} ${value || '0'}.`
          : `The recorded value is ${activeDoc.extracted?.currency || settings.primaryCurrency} ${value || '0'}.`
    }
    setChat((prev) => [...prev, { role: 'user', text: q }, { role: 'assistant', text: reply }])
    setQuestion('')
  }

  if (!activeDoc) {
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow={t('navGroups.documents')}
          title={t('documents.intelligenceTitle')}
          description={t('documents.intelligenceSub')}
        />
        <EmptyState
          icon={FileText}
          title={t('documents.intelligenceEmptyTitle')}
          description={t('documents.intelligenceEmpty')}
          action={
            <Link to="/documents/vault">
              <Button size="sm">{t('documents.upload')}</Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.documents')}
        title={t('documents.intelligenceTitle')}
        description={t('documents.intelligenceSub')}
        actions={
          <>
            <Select value={selectedId} onChange={(e) => selectDocument(e.target.value)} className="w-auto min-w-[230px]">
              {documents.map((d) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </Select>
            <Button onClick={runDemoPipeline} disabled={processing}>
              <Sparkles className="h-4 w-4" />
              {processing ? 'Processando...' : t('documents.runDemoPipeline')}
            </Button>
          </>
        }
      />

      <DemoBanner text={t('documents.intelligenceBanner')} />

      {/* Progress pipeline */}
      <Card className="p-4">
        <div className="mb-2 flex items-center justify-between text-[12px]">
          <span className="font-semibold text-[var(--fg)]">Pipeline de análise</span>
          <span className="text-[var(--muted-fg)] tabular-nums">
            {pipelineStep}/{PIPELINE_STEPS.length} etapas
          </span>
        </div>
        <ProgressBar value={pipelineStep} max={PIPELINE_STEPS.length} color="#21483C" />
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PIPELINE_STEPS.map((label, idx) => {
            const done = idx < pipelineStep
            return (
              <div
                key={label}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                  done
                    ? 'bg-[#21483C]/10 text-[#21483C] dark:bg-[#91AD9C]/15 dark:text-[#CBE0D2]'
                    : 'bg-[var(--muted)]/60 text-[var(--muted-fg)]'
                }`}
              >
                {done ? <Check className="h-3 w-3 shrink-0" /> : <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />}
                <span className="truncate">{label}</span>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Split-screen Document Viewer + Extracted Fields */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Synthetic PDF viewer */}
        <Card className="overflow-hidden lg:col-span-6 flex flex-col">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--muted)]/40 px-4 py-2.5 text-[12px]">
            <span className="flex items-center gap-2 font-medium truncate">
              <FileText className="h-4 w-4 text-[#C5A476]" />
              {activeDoc.fileName}
            </span>
            <Badge variant="champagne">{t('app.simulatedAI')}</Badge>
          </div>
          <div className="flex-1 bg-[#EAE6DC] p-6 dark:bg-[#131815]">
            {activeDoc.localPreviewUrl ? (
              activeDoc.fileType === 'image' ? (
                <img src={activeDoc.localPreviewUrl} alt={activeDoc.title} className="mx-auto max-h-[520px] w-full rounded-xl object-contain" />
              ) : (
                <iframe src={activeDoc.localPreviewUrl} title={activeDoc.title} className="h-[520px] w-full rounded-xl border border-[var(--border)] bg-white" />
              )
            ) : (
            <div className="mx-auto max-w-[460px] rounded-xl border border-black/10 bg-white p-7 text-[#202723] shadow-lg space-y-4">
              <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#21483C]">
                    Documento Oficial (Sintético)
                  </p>
                  <h3 className="mt-1 font-editorial text-[22px] font-semibold leading-tight">
                    {activeDoc.title}
                  </h3>
                </div>
                <FileCheck2 className="h-6 w-6 text-[#C5A476]" />
              </div>

              <div className="space-y-2.5 text-[12px] leading-relaxed text-neutral-700">
                <p>
                  <strong>Emissor:</strong>{' '}
                  <mark className="rounded bg-[#C5A476]/25 px-1">{company}</mark>
                </p>
                <p>
                  <strong>Tipo:</strong>{' '}
                  <mark className="rounded bg-[#91AD9C]/30 px-1">{activeDoc.extracted?.documentType || t(`docCategories.${activeDoc.category}`)}</mark>
                </p>
                {value && (
                  <p>
                    <strong>Valor / Referência:</strong>{' '}
                    <mark className="rounded bg-[#C5A476]/25 px-1">
                      {activeDoc.extracted?.currency || 'EUR'} {value} ({activeDoc.extracted?.paymentFrequency || 'Mensal'})
                    </mark>
                  </p>
                )}
                {expiration && (
                  <p>
                    <strong>Validade / Renovação:</strong>{' '}
                    <mark className="rounded bg-[#21483C]/15 px-1">{expiration}</mark>
                  </p>
                )}
                <p className="pt-2 text-neutral-600">
                  {activeDoc.extracted?.summary || 'Documento classificado automaticamente para revisão e vínculo com o universo familiar.'}
                </p>
                <p className="text-[11px] italic text-neutral-500 pt-2">
                  Condições: {activeDoc.extracted?.renewalConditions || 'Revisar cláusula de aviso prévio antes da data limite.'}
                </p>
              </div>
              <div className="border-t border-neutral-200 pt-3 flex justify-between text-[10px] text-neutral-400">
                <span>Ref: {activeDoc.id.toUpperCase()}</span>
                <span>Confiança simulada: {activeDoc.extracted?.confidence || 92}%</span>
              </div>
            </div>
            )}
          </div>
        </Card>

        {/* Right: Structured review + suggested actions + chat */}
        <div className="space-y-4 lg:col-span-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t('documents.extractedFields')}</CardTitle>
                <CardDescription>Corrija qualquer campo antes de confirmar os vínculos.</CardDescription>
              </div>
              <Badge variant="success">{activeDoc.extracted?.confidence || 92}% confiança</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--muted-fg)]">Empresa / Emissor</label>
                  <Input value={company} onChange={(e) => setCompany(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--muted-fg)]">Valor ({activeDoc.extracted?.currency || 'EUR'})</label>
                  <Input type="number" value={value} onChange={(e) => setValue(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--muted-fg)]">Data de vencimento</label>
                  <Input type="date" value={expiration} onChange={(e) => setExpiration(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--muted-fg)]">Membro relacionado</label>
                  <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--muted-fg)]">Ativo relacionado</label>
                  <Select value={assetId} onChange={(e) => setAssetId(e.target.value)}>
                    <option value="">Nenhum</option>
                    {assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </Select>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-[var(--muted)]/50 p-3.5 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted-fg)]">
                  {t('documents.suggestedActions')}
                </p>
                <div className="flex items-center gap-2 text-[12.5px]">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#21483C] dark:text-[#91AD9C]" />
                  <span>Criar lançamento agendado recorrente ({value || '0'} {activeDoc.extracted?.currency || 'EUR'})</span>
                </div>
                <div className="flex items-center gap-2 text-[12.5px]">
                  <CalendarPlus className="h-3.5 w-3.5 text-[#C5A476]" />
                  <span>Agendar lembrete de renovação para {expiration || '—'}</span>
                </div>
                <div className="flex items-center gap-2 text-[12.5px]">
                  <Link2 className="h-3.5 w-3.5 text-[#91AD9C]" />
                  <span>Vincular ao membro e ativo no Life Graph</span>
                </div>
              </div>

              <Button onClick={handleConfirm} disabled={confirmed} className="w-full">
                {confirmed ? (
                  <>
                    <Check className="h-4 w-4" />
                    Registros criados com sucesso
                  </>
                ) : (
                  t('documents.confirmCreate')
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Document AI Chat */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#C5A476]" />
                <CardTitle>{t('documents.askDocument')}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {chat.map((msg, i) => (
                  <div
                    key={i}
                    className={`rounded-xl px-3 py-2 text-[12.5px] leading-relaxed ${
                      msg.role === 'user'
                        ? 'ml-8 bg-[#21483C] text-[#F7F5EF]'
                        : 'mr-8 bg-[var(--muted)] text-[var(--fg)]'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}
              </div>
              <form onSubmit={askQuestion} className="flex gap-2">
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ex: Qual o valor e data de renovação?"
                />
                <Button type="submit" size="icon" aria-label="Send">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
