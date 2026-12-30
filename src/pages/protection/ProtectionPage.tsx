import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LifeBuoy, Plus, Shield, ShieldAlert } from 'lucide-react'
import { Badge, Button, Card, DemoBanner, EmptyState, Input, Modal, ModalActions, ModalCancelButton, PageHeader, Select, Textarea } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { ItemActions } from '@/components/ui/ItemActions'
import type { DigitalLegacyItem, EmergencyChecklistItem, TrustedContact } from '@/types'

export function ProtectionPage({ section }: { section: 'emergency' | 'legacy' | 'contacts' }) {
  const { t } = useTranslation()
  const {
    trustedContacts,
    emergencyChecklist,
    legacyItems,
    toggleEmergencyCheck,
    addEmergencyItem,
    updateEmergencyItem,
    deleteEmergencyItem,
    addTrustedContact,
    updateTrustedContact,
    deleteTrustedContact,
    addLegacyItem,
    updateLegacyItem,
    deleteLegacyItem,
  } = useNestoraStore()
  const [contactOpen, setContactOpen] = useState(false)
  const [legacyOpen, setLegacyOpen] = useState(false)
  const [emergencyOpen, setEmergencyOpen] = useState(false)
  const [editingContact, setEditingContact] = useState<TrustedContact | null>(null)
  const [editingLegacy, setEditingLegacy] = useState<DigitalLegacyItem | null>(null)
  const [editingEmergency, setEditingEmergency] = useState<EmergencyChecklistItem | null>(null)
  const [emTitle, setEmTitle] = useState('')
  const [emHint, setEmHint] = useState('')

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
            <Button size="sm" onClick={() => { setEditingContact(null); setCName(''); setCRel(''); setCPhone(''); setCEmail(''); setContactOpen(true) }}><Plus className="h-4 w-4" />Contato</Button>
          ) : section === 'legacy' ? (
            <Button size="sm" onClick={() => { setEditingLegacy(null); setLService(''); setLIdent(''); setLInst(''); setLegacyOpen(true) }}><Plus className="h-4 w-4" />Instrução</Button>
          ) : (
            <Button size="sm" onClick={() => { setEditingEmergency(null); setEmTitle(''); setEmHint(''); setEmergencyOpen(true) }}><Plus className="h-4 w-4" />Item</Button>
          )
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
            {emergencyChecklist.length === 0 ? (
              <p className="text-[13px] text-[var(--muted-fg)]">{t('protection.emptyChecklist')}</p>
            ) : emergencyChecklist.map((item) => (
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
                <ItemActions
                  name={item.title}
                  onEdit={() => {
                    setEditingEmergency(item)
                    setEmTitle(item.title)
                    setEmHint(item.locationHint)
                    setEmergencyOpen(true)
                  }}
                  onDelete={() => {
                    deleteEmergencyItem(item.id)
                    toast.success(t('app.deletedNamed', { name: item.title }))
                  }}
                />
              </label>
            ))}
          </Card>

          <Card className="p-5 lg:col-span-5 space-y-3">
            <h3 className="text-[15.5px] font-semibold">Contatos prioritários</h3>
            {trustedContacts.length === 0 ? (
              <p className="text-[13px] text-[var(--muted-fg)]">{t('protection.emptyContacts')}</p>
            ) : trustedContacts.slice(0, 3).map((tc) => (
              <div key={tc.id} className="rounded-xl bg-[var(--muted)]/50 p-3 text-[12.5px]">
                <p className="font-semibold">{tc.name} ({tc.country})</p>
                <p className="text-[var(--muted-fg)]">{tc.relationship} · {tc.phone}</p>
              </div>
            ))}
          </Card>
        </div>
      )}

      {section === 'legacy' && (
        legacyItems.length === 0 ? (
          <EmptyState icon={Shield} title={t('protection.emptyLegacyTitle')} description={t('protection.emptyLegacy')} />
        ) : (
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
                  <div className="flex items-center gap-1">
                    <Badge variant={item.status === 'documented' ? 'success' : 'warning'}>
                      {item.status === 'documented' ? 'Documentado' : 'Revisar'}
                    </Badge>
                    <ItemActions
                      name={item.serviceName}
                      onEdit={() => {
                        setEditingLegacy(item)
                        setLService(item.serviceName)
                        setLIdent(item.accountIdentifier)
                        setLInst(item.instruction)
                        setLegacyOpen(true)
                      }}
                      onDelete={() => {
                        deleteLegacyItem(item.id)
                        toast.success(t('app.deletedNamed', { name: item.serviceName }))
                      }}
                    />
                  </div>
                </div>
                <p className="text-[12px] text-[var(--muted-fg)]">Identificador (não sensível): <strong>{item.accountIdentifier}</strong></p>
                <p className="text-[13px] leading-relaxed">{item.instruction}</p>
                <p className="text-[11.5px] text-[#9E7E50]">Contato designado: {contact?.name || '—'}</p>
              </Card>
            )
          })}
        </div>
        )
      )}

      {section === 'contacts' && (
        trustedContacts.length === 0 ? (
          <EmptyState icon={LifeBuoy} title={t('protection.emptyContactsTitle')} description={t('protection.emptyContacts')} />
        ) : (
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
                <div className="flex items-center gap-1">
                  <Badge variant="champagne">{tc.accessLevel.replace('_', ' ')}</Badge>
                  <ItemActions
                    name={tc.name}
                    onEdit={() => {
                      setEditingContact(tc)
                      setCName(tc.name)
                      setCRel(tc.relationship)
                      setCPhone(tc.phone)
                      setCEmail(tc.email)
                      setContactOpen(true)
                    }}
                    onDelete={() => {
                      deleteTrustedContact(tc.id)
                      toast.success(t('app.deletedNamed', { name: tc.name }))
                    }}
                  />
                </div>
              </div>
              <p className="text-[12.5px]">{tc.phone} · {tc.email}</p>
              {tc.notes && <p className="text-[12px] text-[var(--muted-fg)]">{tc.notes}</p>}
            </Card>
          ))}
        </div>
        )
      )}

      <Modal open={contactOpen} onClose={() => setContactOpen(false)} title={editingContact ? t('app.edit') : 'Novo contato de confiança'}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!cName.trim()) return
            if (editingContact) {
              updateTrustedContact(editingContact.id, {
                name: cName.trim(),
                relationship: cRel || 'Família',
                phone: cPhone,
                email: cEmail,
              })
              toast.success(t('app.savedNamed', { name: cName.trim() }))
            } else {
              addTrustedContact({
                name: cName.trim(),
                relationship: cRel || 'Família',
                phone: cPhone,
                email: cEmail,
                country: 'IE',
                accessLevel: 'emergency_only',
              })
              toast.success('Contato adicionado!')
            }
            setContactOpen(false)
            setEditingContact(null)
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

      <Modal open={legacyOpen} onClose={() => setLegacyOpen(false)} title={editingLegacy ? t('app.edit') : 'Nova instrução de legado (sem senhas)'}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!lService.trim()) return
            if (editingLegacy) {
              updateLegacyItem(editingLegacy.id, {
                serviceName: lService.trim(),
                accountIdentifier: lIdent || 'Referência não sensível',
                instruction: lInst || 'Consultar documentos oficiais.',
              })
              toast.success(t('app.savedNamed', { name: lService.trim() }))
            } else {
              addLegacyItem({
                serviceName: lService.trim(),
                category: 'other',
                accountIdentifier: lIdent || 'Referência não sensível',
                instruction: lInst || 'Consultar documentos oficiais.',
                designatedContactId: trustedContacts[0]?.id || '',
                status: 'documented',
              })
              toast.success('Instrução registrada!')
            }
            setLegacyOpen(false)
            setEditingLegacy(null)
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

      <Modal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} title={editingEmergency ? t('app.edit') : 'Novo item do plano'}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!emTitle.trim()) return
            if (editingEmergency) {
              updateEmergencyItem(editingEmergency.id, { title: emTitle.trim(), locationHint: emHint || 'Casa' })
              toast.success(t('app.savedNamed', { name: emTitle.trim() }))
            } else {
              addEmergencyItem({
                title: emTitle.trim(),
                category: 'home',
                completed: false,
                responsibleId: '',
                locationHint: emHint || 'Casa',
              })
              toast.success('Item adicionado ao plano!')
            }
            setEmergencyOpen(false)
            setEditingEmergency(null)
            setEmTitle('')
            setEmHint('')
          }}
          className="space-y-3"
        >
          <Input value={emTitle} onChange={(e) => setEmTitle(e.target.value)} required placeholder="O que precisa estar pronto" />
          <Input value={emHint} onChange={(e) => setEmHint(e.target.value)} placeholder="Onde fica" />
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
