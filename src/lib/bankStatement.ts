import { generateId } from '@/lib/utils'
import type {
  BankConnection,
  BankProvider,
  BudgetCategoryId,
  FinancialAccount,
  StatementLine,
  Transaction,
  TransactionType,
} from '@/types'

export const BANK_META: Record<
  BankProvider,
  { name: string; short: string; accountId: string; color: string; exportHint: string }
> = {
  aib: {
    name: 'Allied Irish Banks',
    short: 'AIB',
    accountId: 'acc_aib',
    color: '#6B2D5B',
    exportHint: 'Internet Banking → Accounts → Export transactions (CSV)',
  },
  boi: {
    name: 'Bank of Ireland',
    short: 'Bank of Ireland',
    accountId: 'acc_boi',
    color: '#002B5C',
    exportHint: '365 online → Current account → Download statement (CSV)',
  },
}

export const DEMO_STATEMENTS: Record<BankProvider, string> = {
  aib: `Posted Transactions Date,Description,Debit Amount,Credit Amount,Balance
21/12/2026,DUNNES STORES DUN LAOGHAIRE,86.40,,14734.05
22/12/2026,TRANSFER TO BANK OF IRELAND,350.00,,14384.05
24/12/2026,CIRCLE K SANDYFORD,42.15,,14341.90
25/12/2026,DART LUAS LEAP CARD TOP UP,40.00,,14301.90
26/12/2026,TESCO IRELAND STILLORGAN,54.80,,14247.10
28/12/2026,TRANSFER TO BANK OF IRELAND,200.00,,14047.10
28/12/2026,APPLEGREEN CABINTEELY,28.60,,14018.50
`,
  boi: `Date,Details,Debit,Credit,Balance
22/12/2026,TRANSFER FROM AIB JOINT,,350.00,6670.00
23/12/2026,ELECTRIC IRELAND DD,96.20,,6573.80
27/12/2026,BOOTS PHARMACY DUN LAOGHAIRE,18.45,,6555.35
28/12/2026,TRANSFER FROM AIB JOINT,,200.00,6755.35
28/12/2026,SUPERVALU CABINTEELY,63.10,,6692.25
`,
}

const CATEGORY_RULES: { pattern: RegExp; category: BudgetCategoryId; type?: TransactionType }[] = [
  { pattern: /salary|payroll|wages|stripe|intercom/i, category: 'income', type: 'income' },
  { pattern: /tesco|dunnes|supervalu|lidl|aldi|marks.?spencer/i, category: 'groceries' },
  { pattern: /circle k|applegreen|leap|dart|luas|parking|fuel|petrol/i, category: 'transportation' },
  { pattern: /electric ireland|bord gais|virgin media|eir |energia/i, category: 'utilities' },
  { pattern: /vhi|boots|pharmacy|chemist|laya/i, category: 'healthcare' },
  { pattern: /allianz|axa|insurance|seguro/i, category: 'insurance' },
  { pattern: /netflix|spotify|disney|prime video/i, category: 'subscriptions' },
  { pattern: /montessori|school|college/i, category: 'education' },
  { pattern: /transfer|tfr|aib|bank of ireland|\bboi\b/i, category: 'savings', type: 'transfer' },
]

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        quoted = !quoted
      }
    } else if (char === delimiter && !quoted) {
      cells.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  cells.push(current.trim())
  return cells
}

function detectDelimiter(text: string): string {
  const sample = text.split(/\r?\n/).find((line) => line.includes(',') || line.includes(';')) || ''
  return sample.split(';').length > sample.split(',').length ? ';' : ','
}

function parseAmount(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const cleaned = raw.replace(/[€£$\s]/g, '').replace(/,/g, '')
  if (!cleaned || cleaned === '-') return undefined
  const negative = /^\(.*\)$/.test(cleaned) || cleaned.startsWith('-')
  const value = Number(cleaned.replace(/[()]/g, '').replace(/^-/, ''))
  if (!Number.isFinite(value)) return undefined
  return negative ? -Math.abs(value) : value
}

function parseDate(raw: string): string | undefined {
  const value = raw.trim()
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const dmy = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/)
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  const named = Date.parse(value)
  if (!Number.isNaN(named)) return new Date(named).toISOString().slice(0, 10)
  return undefined
}

function headerIndex(headers: string[], candidates: string[]): number {
  return headers.findIndex((header) => candidates.some((candidate) => header.includes(candidate)))
}

export function suggestFromDescription(
  description: string,
  signedAmount: number
): { type: TransactionType; category: BudgetCategoryId; looksLikeTransfer: boolean } {
  const looksLikeTransfer = /transfer|tfr|to bank of ireland|from aib|from bank of ireland|to aib/i.test(description)
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(description)) {
      if (rule.type === 'transfer' || looksLikeTransfer) {
        return { type: 'transfer', category: 'savings', looksLikeTransfer: true }
      }
      if (rule.type === 'income' || signedAmount > 0) {
        return { type: 'income', category: rule.category === 'income' ? 'income' : rule.category, looksLikeTransfer: false }
      }
      return { type: 'expense', category: rule.category, looksLikeTransfer: false }
    }
  }
  if (looksLikeTransfer) return { type: 'transfer', category: 'savings', looksLikeTransfer: true }
  if (signedAmount > 0) return { type: 'income', category: 'income', looksLikeTransfer: false }
  return { type: 'expense', category: 'other', looksLikeTransfer: false }
}

export function parseBankStatement(
  text: string,
  accountId: string,
  connectionId: string,
  sourceLabel?: string
): StatementLine[] {
  const delimiter = detectDelimiter(text)
  const rows = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => splitCsvLine(line, delimiter))

  const headerRowIndex = rows.findIndex((row) =>
    row.some((cell) => /date|data|posted/i.test(cell)) &&
    row.some((cell) => /desc|detail|narrative|particular/i.test(cell) || /debit|credit|amount|valor/i.test(cell))
  )
  if (headerRowIndex < 0) return []

  const headers = rows[headerRowIndex].map((cell) => cell.toLowerCase())
  const dateIdx = headerIndex(headers, ['date', 'data'])
  const descIdx = headerIndex(headers, ['desc', 'detail', 'narrative', 'particular', 'memo'])
  const debitIdx = headerIndex(headers, ['debit', 'débito', 'debito', 'saída', 'saida'])
  const creditIdx = headerIndex(headers, ['credit', 'crédito', 'credito', 'entrada'])
  const amountIdx = headerIndex(headers, ['amount', 'valor'])
  const balanceIdx = headerIndex(headers, ['balance', 'saldo'])

  const lines: StatementLine[] = []
  for (const row of rows.slice(headerRowIndex + 1)) {
    const date = parseDate(row[dateIdx] || '')
    const description = (row[descIdx] || row.filter(Boolean)[1] || '').replace(/\s+/g, ' ').trim()
    if (!date || !description) continue

    let signed: number | undefined
    if (debitIdx >= 0 || creditIdx >= 0) {
      const debit = parseAmount(row[debitIdx]) || 0
      const credit = parseAmount(row[creditIdx]) || 0
      signed = credit - Math.abs(debit)
    } else if (amountIdx >= 0) {
      signed = parseAmount(row[amountIdx])
    }
    if (signed === undefined || signed === 0) continue

    const suggestion = suggestFromDescription(description, signed)
    lines.push({
      id: generateId('stl'),
      connectionId,
      accountId,
      date,
      description,
      amount: Number(signed.toFixed(2)),
      balance: balanceIdx >= 0 ? parseAmount(row[balanceIdx]) : undefined,
      status: 'unmatched',
      suggestedType: suggestion.type,
      suggestedCategory: suggestion.category,
      sourceLabel,
    })
  }
  return lines
}

function daysBetween(a: string, b: string): number {
  const ms = Math.abs(new Date(`${a}T12:00:00Z`).getTime() - new Date(`${b}T12:00:00Z`).getTime())
  return Math.round(ms / 86400000)
}

function similarText(a: string, b: string): boolean {
  const left = a.toLowerCase()
  const right = b.toLowerCase()
  if (left.includes(right) || right.includes(left)) return true
  const tokens = left.split(/[^a-z0-9]+/).filter((token) => token.length > 3)
  return tokens.some((token) => right.includes(token))
}

export function matchStatementLines(
  lines: StatementLine[],
  transactions: Transaction[]
): StatementLine[] {
  const used = new Set(lines.filter((line) => line.matchedTransactionId).map((line) => line.matchedTransactionId as string))
  return lines.map((line) => {
    if (line.status !== 'unmatched' && line.status !== 'waiting_pair') return line
    const absAmount = Math.abs(line.amount)
    const candidate = transactions.find((tx) => {
      if (used.has(tx.id)) return false
      if (tx.accountId !== line.accountId && tx.toAccountId !== line.accountId) return false
      if (Math.abs(tx.amount - absAmount) > 0.009) return false
      if (daysBetween(tx.date, line.date) > 3) return false
      if (tx.type === 'expense' && line.amount > 0) return false
      if (tx.type === 'income' && line.amount < 0) return false
      return similarText(tx.description, line.description) || daysBetween(tx.date, line.date) <= 1
    })
    if (!candidate) return line
    used.add(candidate.id)
    return { ...line, status: 'matched', matchedTransactionId: candidate.id }
  })
}

export function pairTransferLines(
  lines: StatementLine[],
  connections: BankConnection[],
  accounts: FinancialAccount[]
): StatementLine[] {
  const next = lines.map((line) => ({ ...line }))
  const open = next.filter((line) => line.status === 'unmatched' || line.status === 'waiting_pair')

  for (const outgoing of open) {
    if (outgoing.amount >= 0 || outgoing.transferPairId) continue
    const incoming = open.find(
      (candidate) =>
        candidate.id !== outgoing.id &&
        !candidate.transferPairId &&
        candidate.accountId !== outgoing.accountId &&
        candidate.amount > 0 &&
        Math.abs(candidate.amount + outgoing.amount) < 0.009 &&
        daysBetween(candidate.date, outgoing.date) <= 2 &&
        (outgoing.suggestedType === 'transfer' ||
          candidate.suggestedType === 'transfer' ||
          /transfer|tfr|aib|boi|bank of ireland/i.test(`${outgoing.description} ${candidate.description}`))
    )
    if (!incoming) {
      if (outgoing.suggestedType === 'transfer') outgoing.status = 'waiting_pair'
      continue
    }
    outgoing.status = 'transfer'
    incoming.status = 'transfer'
    outgoing.transferPairId = incoming.id
    incoming.transferPairId = outgoing.id
    outgoing.suggestedType = 'transfer'
    incoming.suggestedType = 'transfer'
    outgoing.suggestedToAccountId = incoming.accountId
    incoming.suggestedToAccountId = outgoing.accountId
  }

  for (const line of next) {
    if (line.status === 'unmatched' && line.suggestedType === 'transfer') {
      const other = connections.find((connection) => connection.accountId !== line.accountId)
      line.status = 'waiting_pair'
      line.suggestedToAccountId = other?.accountId || accounts.find((account) => account.id !== line.accountId)?.id
    }
  }
  return next
}

export function statementFingerprint(line: Pick<StatementLine, 'accountId' | 'date' | 'description' | 'amount'>): string {
  return `${line.accountId}|${line.date}|${line.description.toLowerCase()}|${line.amount.toFixed(2)}`
}
