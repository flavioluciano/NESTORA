import { APP_TODAY } from '@/lib/cashClosing'
import { daysUntil } from '@/lib/format'
import type {
  FamilyDocument,
  FinancialAccount,
  FinancialGoal,
  IntelligenceInsight,
  SubscriptionItem,
  Transaction,
} from '@/types'

interface InsightSource {
  accounts: FinancialAccount[]
  transactions: Transaction[]
  documents: FamilyDocument[]
  subscriptions: SubscriptionItem[]
  goals: FinancialGoal[]
  insights?: IntelligenceInsight[]
}

function insight(
  partial: Omit<IntelligenceInsight, 'titleKey' | 'summaryKey'>
): IntelligenceInsight {
  return {
    titleKey: partial.id,
    summaryKey: `${partial.id}.desc`,
    ...partial,
  }
}

export function buildHouseholdInsights(source: InsightSource): IntelligenceInsight[] {
  const items: IntelligenceInsight[] = []

  if (source.accounts.length === 0) {
    items.push(
      insight({
        id: 'ins_first_account',
        type: 'missing_doc',
        titlePt: 'Cadastre a primeira conta da família',
        titleEn: 'Add the first household account',
        summaryPt: 'Sem uma conta, lançamentos, extratos e o fechamento de caixa ainda não conseguem começar.',
        summaryEn: 'Without an account, transactions, statements and cash closing cannot start yet.',
        priority: 'high',
        actionRoute: '/finances/accounts',
        actionLabelPt: 'Adicionar conta',
        actionLabelEn: 'Add account',
      })
    )
  }

  if (source.documents.length === 0) {
    items.push(
      insight({
        id: 'ins_first_document',
        type: 'missing_doc',
        titlePt: 'Envie o primeiro documento ao Cofre',
        titleEn: 'Upload the first vault document',
        summaryPt: 'Passaportes, contratos e apólices ficam ligados ao espaço privado da família, guardados com segurança.',
        summaryEn: 'Passports, contracts and policies stay linked to the family’s private space and stored securely.',
        priority: 'medium',
        actionRoute: '/documents/vault',
        actionLabelPt: 'Abrir Cofre',
        actionLabelEn: 'Open vault',
      })
    )
  }

  const overdue = source.transactions.filter(
    (tx) => tx.type === 'expense' && tx.status !== 'paid' && tx.date <= APP_TODAY
  )
  if (overdue.length > 0) {
    items.push(
      insight({
        id: 'ins_overdue_bills',
        type: 'risk',
        titlePt: `${overdue.length} conta${overdue.length === 1 ? '' : 's'} para pagar`,
        titleEn: `${overdue.length} bill${overdue.length === 1 ? '' : 's'} waiting to be paid`,
        summaryPt: 'Há despesas pendentes ou vencidas neste espaço familiar. Revise e marque o que já foi pago.',
        summaryEn: 'This family workspace has pending or overdue expenses. Review them and mark what is already paid.',
        impactAmount: overdue.reduce((sum, tx) => sum + tx.amount, 0),
        currency: overdue[0]?.currency,
        priority: 'high',
        actionRoute: '/finances/bills',
        actionLabelPt: 'Ver contas',
        actionLabelEn: 'View bills',
      })
    )
  }

  const expiring = source.documents.filter(
    (doc) => doc.expirationDate && daysUntil(doc.expirationDate) <= 90
  )
  if (expiring.length > 0) {
    const first = expiring[0]
    items.push(
      insight({
        id: 'ins_expiring_docs',
        type: 'renewal',
        titlePt: `${expiring.length} documento${expiring.length === 1 ? '' : 's'} vence${expiring.length === 1 ? '' : 'm'} em até 90 dias`,
        titleEn: `${expiring.length} document${expiring.length === 1 ? '' : 's'} expire within 90 days`,
        summaryPt: `${first.title} é o próximo vencimento. Revise o Cofre e agende a renovação.`,
        summaryEn: `${first.title} is the next expiration. Review the vault and schedule the renewal.`,
        priority: 'high',
        actionRoute: '/documents/expirations',
        actionLabelPt: 'Ver vencimentos',
        actionLabelEn: 'View expirations',
      })
    )
  }

  const activeSubs = source.subscriptions.filter((sub) => sub.status !== 'paused')
  const monthlySubs = activeSubs.reduce((sum, sub) => {
    const monthly = sub.cycle === 'annual' ? sub.amount / 12 : sub.amount
    return sum + monthly
  }, 0)
  if (monthlySubs >= 40) {
    items.push(
      insight({
        id: 'ins_subscriptions',
        type: 'saving',
        titlePt: 'Revise as assinaturas da casa',
        titleEn: 'Review household subscriptions',
        summaryPt: `As recorrências ativas somam cerca de ${monthlySubs.toFixed(0)} por mês. Cancele o que a família não usa.`,
        summaryEn: `Active recurrences add up to about ${monthlySubs.toFixed(0)} per month. Cancel what the family does not use.`,
        impactAmount: Math.round(monthlySubs * 12),
        currency: activeSubs[0]?.currency,
        priority: 'medium',
        actionRoute: '/intelligence/savings',
        actionLabelPt: 'Ver economia',
        actionLabelEn: 'View savings',
      })
    )
  }

  const emergency = source.goals.find((goal) => goal.category === 'emergency')
  if (source.accounts.length > 0 && !emergency) {
    items.push(
      insight({
        id: 'ins_emergency_goal',
        type: 'goal',
        titlePt: 'Crie uma reserva de emergência',
        titleEn: 'Create an emergency reserve',
        summaryPt: 'Uma meta de reserva ajuda o Family Twin e o painel a medir quantos meses a casa consegue cobrir.',
        summaryEn: 'An emergency goal helps Family Twin and the dashboard measure how many months the household can cover.',
        priority: 'low',
        actionRoute: '/family/goals',
        actionLabelPt: 'Criar meta',
        actionLabelEn: 'Create goal',
      })
    )
  }

  const dismissed = new Set((source.insights || []).filter((item) => item.dismissed).map((item) => item.id))
  return items.map((item) => (dismissed.has(item.id) ? { ...item, dismissed: true } : item))
}
