import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LifeBuoy, Plus, Shield, ShieldAlert } from 'lucide-react'
import { Badge, Button, Card, DemoBanner, Input, Modal, ModalActions, ModalCancelButton, PageHeader, Select, Textarea } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'

export function ProtectionPage({ section }: { section: 'emergency' | 'legacy' | 'contacts' }) {
  const { t } = useTranslation()
  const {
    trustedContacts,
    emergencyChecklist,
    legacyItems,
    toggleEmergencyCheck,
    addTrustedContact,
    addLegacyItem,
  } = useNestoraStore()
  const [contactOpen, setContactOpen] = useState(false)
  const [legacyOpen, setLegacyOpen] = useState(false)

  const [cName, setCName] = useState('')
  const [cRel, setCRel] = useState('')
  const [cPhone, setCPhone] = useState('')
  const [cEmail, setCEmail] = useState('')

  const [lService, setLService] = useState('')
  const [lIdent, setLIdent] = useState('')
  const [lInst, setLInst] = useState('')

  const title =
    section === 'emergency'
      ? t('nav.emergency')
      : section === 'legacy'
        ? t('nav.legacy')
        : t('nav.trustedContacts')

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.protection')}
        title={title}
        description="Preparação privada e organizada para imprevistos. Nunca armazene senhas, PINs ou frases de recuperação."
        actions={
          section === 'contacts' ? (
            <Button size="sm" onClick={() => setContactOpen(true)}><Plus className="h-4 w-4" />Contato</Button>
          ) : section === 'legacy' ? (
            <Button size="sm" onClick={() => setLegacyOpen(true)}><Plus className="h-4 w-4" />Instrução</Button>
          ) : null
        }
      />

      <DemoBanner text="Protótipo visual de planejamento de emergência. Nenhuma senha, credencial bancária ou fluxo real de liberação é armazenado ou ativado." />

      {section === 'emergency' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="h-5 w-5 text-[#C5A476]" />
              <h3 className="text-[15.5px] font-semibold">Checklist de prontidão familiar</h3>
            </div>
            {emergencyChecklist.map((item) => (
              <label key={item.id} className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3 cursor-pointer hover:bg-[var(--muted)]/40">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => toggleEmergencyCheck(item.id)}
                  className="mt-1 h-4 w-4 accent-[#21483C]"
                />
                <div className="flex-1">
                  <p className={`text-[13.5px] font-medium ${item.completed ? 'line-through text-[var(--muted-fg)]' : ''}`}>{item.title}</p>
                  <p className="text-[11.5px] text-[var(--muted-fg)]">Local: {item.locationHint}</p>
                </div>
                <Badge variant="outline" className="capitalize">{item.category}</Badge>
              </label>
            ))}
          </Card>

          <Card className="p-5 lg:col-span-5 space-y-3">
            <h3 className="text-[15.5px] font-semibold">Contatos prioritários</h3>
            {trustedContacts.slice(0, 3).map((tc) => (
              <div key={tc.id} className="rounded-xl bg-[var(--muted)]/50 p-3 text-[12.5px]">
                <p className="font-semibold">{tc.name} ({tc.country})</p>
                <p className="text-[var(--muted-fg)]">{tc.relationship} · {tc.phone}</p>
              </div>
            ))}
          </Card>
        </div>
      )}

      {section === 'legacy' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {legacyItems.map((item) => {
            const contact = trustedContacts.find((c) => c.id === item.designatedContactId)
            return (
              <Card key={item.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Shield className="h-5 w-5 text-[#21483C] dark:text-[#91AD9C]" />
                    <h3 className="text-[15px] font-semibold">{item.serviceName}</h3>
                  </div>
                  <Badge variant={item.status === 'documented' ? 'success' : 'warning'}>
                    {item.status === 'documented' ? 'Documentado' : 'Revisar'}
                  </Badge>
                </div>
                <p className="text-[12px] text-[var(--muted-fg)]">Identificador (não sensível): <strong>{item.accountIdentifier}</strong></p>
                <p className="text-[13px] leading-relaxed">{item.instruction}</p>
                <p className="text-[11.5px] text-[#9E7E50]">Contato designado: {contact?.name || '—'}</p>
              </Card>
            )
          })}
        </div>
      )}

      {section === 'contacts' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {trustedContacts.map((tc) => (
            <Card key={tc.id} className="p-5 space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#21483C]/10 text-[#21483C] dark:text-[#91AD9C]">
                    <LifeBuoy className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-semibold">{tc.name}</h3>
                    <p className="text-[12px] text-[var(--muted-fg)]">{tc.relationship} · {tc.country}</p>
                  </div>
                </div>
                <Badge variant="champagne">{tc.accessLevel.replace('_', ' ')}</Badge>
              </div>
              <p className="text-[12.5px]">{tc.phone} · {tc.email}</p>
              {tc.notes && <p className="text-[12px] text-[var(--muted-fg)]">{tc.notes}</p>}
            </Card>
          ))}
        </div>
      )}

      <Modal open={contactOpen} onClose={() => setContactOpen(false)} title="Novo contato de confiança">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!cName.trim()) return
            addTrustedContact({
              name: cName.trim(),
              relationship: cRel || 'Família',
              phone: cPhone,
              email: cEmail,
              country: 'IE',
              accessLevel: 'emergency_only',
            })
            toast.success('Contato adicionado!')
            setContactOpen(false)
            setCName('')
          }}
          className="space-y-3"
        >
          <Input value={cName} onChange={(e) => setCName(e.target.value)} required placeholder="Nome completo" />
          <Input value={cRel} onChange={(e) => setCRel(e.target.value)} placeholder="Parentesco / função" />
          <Input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Telefone" />
          <Input value={cEmail} onChange={(e) => setCEmail(e.target.value)} placeholder="Email" />
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>

      <Modal open={legacyOpen} onClose={() => setLegacyOpen(false)} title="Nova instrução de legado (sem senhas)">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!lService.trim()) return
            addLegacyItem({
              serviceName: lService.trim(),
              category: 'other',
              accountIdentifier: lIdent || 'Referência não sensível',
              instruction: lInst || 'Consultar documentos oficiais.',
              designatedContactId: trustedContacts[0]?.id || '',
              status: 'documented',
            })
            toast.success('Instrução registrada!')
            setLegacyOpen(false)
            setLService('')
            setLIdent('')
            setLInst('')
          }}
          className="space-y-3"
        >
          <Input value={lService} onChange={(e) => setLService(e.target.value)} required placeholder="Serviço ou patrimônio" />
          <Input value={lIdent} onChange={(e) => setLIdent(e.target.value)} placeholder="Identificador (NUNCA senhas)" />
          <Textarea value={lInst} onChange={(e) => setLInst(e.target.value)} placeholder="Instruções para a família" />
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
