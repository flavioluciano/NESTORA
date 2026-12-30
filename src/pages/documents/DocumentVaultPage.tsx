import React, { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  Clock,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  Search,
  Share2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  DemoBanner,
  EmptyState,
  Input,
  MemberAvatar,
  Modal,
  ModalActions,
  PageHeader,
  Select,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { daysUntil, formatDate, formatFileSize } from '@/lib/format'
import { householdApi } from '@/lib/householdApi'
import { generateId } from '@/lib/utils'
import { APP_TODAY } from '@/lib/cashClosing'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { DocumentCategory, FamilyDocument } from '@/types'

const ALL_DOC_CATEGORIES: DocumentCategory[] = [
  'identification',
  'passports',
  'birth_certificates',
  'residency',
  'employment',
  'payslips',
  'bank_statements',
  'rental_agreements',
  'property',
  'vehicle',
  'insurance',
  'medical',
  'education',
  'tax',
  'receipts',
  'warranties',
  'other',
]

export function DocumentVaultPage({
  mode = 'all',
}: {
  mode?: 'all' | 'contracts' | 'shared' | 'expirations'
}) {
  const { t } = useTranslation()
  const {
    documents,
    members,
    assets,
    settings,
    addDocument,
    updateDocument,
    toggleFavoriteDoc,
    deleteDocument,
  } = useNestoraStore()
  const confirm = useConfirm()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<'all' | DocumentCategory>('all')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<FamilyDocument | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [editingDoc, setEditingDoc] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editCategory, setEditCategory] = useState<DocumentCategory>('other')
  const [editExpiration, setEditExpiration] = useState('')
  const [editMemberId, setEditMemberId] = useState('')
  const [editAssetId, setEditAssetId] = useState('')

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const file = files[0]
    const owner = members[0]
    setUploadProgress(20)
    try {
      const documentId = generateId('doc')
      let storagePath: string | undefined
      let previewUrl = URL.createObjectURL(file)
      let fileType: FamilyDocument['fileType'] = file.type.startsWith('image/') ? 'image' : file.type === 'application/pdf' ? 'pdf' : 'doc'
      let fileSizeKB = Math.max(1, Math.round(file.size / 1024))
      if (isSupabaseConfigured) {
        const uploaded = await householdApi.uploadDocument(file, documentId)
        storagePath = uploaded.storagePath
        previewUrl = uploaded.previewUrl || previewUrl
        fileType = uploaded.fileType
        fileSizeKB = uploaded.fileSizeKB
      }
      setUploadProgress(100)
      addDocument({
        id: documentId,
        title: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        fileType,
        fileSizeKB,
        category: category === 'all' ? 'other' : category,
        uploadDate: APP_TODAY,
        memberId: owner?.id,
        tags: storagePath ? ['Cofre'] : ['Local'],
        isFavorite: false,
        sharedWith: owner?.id ? [owner.id] : [],
        previewColor: '#21483C',
        storagePath,
        localPreviewUrl: previewUrl,
        versions: [{ version: 1, date: APP_TODAY, uploadedBy: owner?.name || 'Família', note: storagePath ? 'Arquivo salvo no Cofre da família' : 'Pré-visualização local' }],
      })
      toast.success(`${file.name} enviado ao Cofre.`)
    } catch (error) {
      console.error(error)
      toast.error(t('documents.uploadError'))
    } finally {
      setTimeout(() => setUploadProgress(null), 300)
    }
  }

  const filtered = useMemo(() => {
    return documents
      .filter((d) => {
        if (mode === 'contracts' && !d.isContract) return false
        if (mode === 'shared' && d.sharedWith.length < 2) return false
        if (mode === 'expirations' && !d.expirationDate) return false
        if (onlyFavorites && !d.isFavorite) return false
        if (category !== 'all' && d.category !== category) return false
        if (search.trim()) {
          const q = search.toLowerCase()
          return (
            d.title.toLowerCase().includes(q) ||
            d.fileName.toLowerCase().includes(q) ||
            d.tags.some((tg) => tg.toLowerCase().includes(q)) ||
            t(`docCategories.${d.category}`).toLowerCase().includes(q)
          )
        }
        return true
      })
      .sort((a, b) => {
        if (mode === 'expirations') {
          return (a.expirationDate || '9999') > (b.expirationDate || '9999') ? 1 : -1
        }
        return a.uploadDate < b.uploadDate ? 1 : -1
      })
  }, [documents, mode, onlyFavorites, category, search, t])

  const pageTitle =
    mode === 'contracts'
      ? t('nav.contracts')
      : mode === 'shared'
        ? t('nav.sharedDocs')
        : mode === 'expirations'
          ? t('nav.expirations')
          : t('nav.vault')

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.documents')}
        title={pageTitle}
        description={t('documents.vaultSub')}
        actions={
          <>
            <Link to="/documents/intelligence">
              <Button variant="outline" size="sm">
                <FileCheck2 className="h-3.5 w-3.5 text-[#C5A476]" />
                {t('documents.analyzeWithAI')}
              </Button>
            </Link>
            <Button size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" />
              {t('documents.upload')}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </>
        }
      />

      <DemoBanner text={t('documents.vaultBanner')} />

      {/* Drag and drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-5 text-center transition ${
          dragging
            ? 'border-[#21483C] bg-[#21483C]/8'
            : 'border-[var(--input)] bg-[var(--card)]/60 hover:bg-[var(--card)]'
        }`}
      >
        <Upload className="h-5 w-5 text-[#21483C] dark:text-[#91AD9C]" />
        <p className="mt-1.5 text-[13px] font-semibold">{t('documents.uploadTitle')}</p>
        <p className="mt-0.5 text-[11.5px] text-[var(--muted-fg)]">{t('documents.uploadHint')}</p>
        {uploadProgress !== null && (
          <div className="mt-3 w-full max-w-xs overflow-hidden rounded-full bg-[var(--muted)] h-1.5">
            <div className="h-full bg-[#21483C] transition-all" style={{ width: `${uploadProgress}%` }} />
          </div>
        )}
      </div>

      {/* Filters */}
      <Card className="p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted-fg)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('documents.vaultSearch')}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="w-auto">
              <option value="all">{t('app.all')} ({t('app.category')})</option>
              {ALL_DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>{t(`docCategories.${c}`)}</option>
              ))}
            </Select>
            <Button
              size="sm"
              variant={onlyFavorites ? 'champagne' : 'outline'}
              onClick={() => setOnlyFavorites((v) => !v)}
            >
              <Star className="h-3.5 w-3.5" />
              {t('documents.favorites')}
            </Button>
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--muted)]/50 p-0.5">
              <button
                onClick={() => setView('grid')}
                className={`rounded-lg p-1.5 cursor-pointer ${view === 'grid' ? 'bg-[var(--card)] shadow-xs' : 'text-[var(--muted-fg)]'}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setView('list')}
                className={`rounded-lg p-1.5 cursor-pointer ${view === 'list' ? 'bg-[var(--card)] shadow-xs' : 'text-[var(--muted-fg)]'}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={t('app.noResults')}
          description={t('documents.vaultEmpty')}
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((doc) => {
            const member = members.find((m) => m.id === doc.memberId)
            const days = doc.expirationDate ? daysUntil(doc.expirationDate) : null
            return (
              <Card
                key={doc.id}
                className="group overflow-hidden transition hover:border-[#21483C]/40 hover:shadow-[var(--shadow-card)] flex flex-col"
              >
                {/* Thumbnail */}
                <button
                  onClick={() => setSelectedDoc(doc)}
                  className="relative flex h-28 w-full flex-col items-start justify-between p-4 text-left cursor-pointer"
                  style={{
                    background: `linear-gradient(145deg, ${doc.previewColor} 0%, #17231E 100%)`,
                  }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F7F5EF]">
                      {doc.fileType}
                    </span>
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleFavoriteDoc(doc.id)
                      }}
                      className="rounded-full p-1 text-white/80 hover:bg-white/15"
                    >
                      <Star className={`h-3.5 w-3.5 ${doc.isFavorite ? 'fill-[#C5A476] text-[#C5A476]' : ''}`} />
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#F7F5EF]/90">
                    <FileText className="h-4 w-4 text-[#C5A476]" />
                    <span className="text-[11px] truncate max-w-[180px]">{t(`docCategories.${doc.category}`)}</span>
                  </div>
                </button>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <button
                      onClick={() => setSelectedDoc(doc)}
                      className="text-left text-[13.5px] font-semibold leading-snug text-[var(--fg)] hover:underline cursor-pointer line-clamp-2"
                    >
                      {doc.title}
                    </button>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {doc.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="default">{tag === 'Supabase' ? 'Cofre' : tag}</Badge>
                      ))}
                      {days !== null && days <= 90 && (
                        <Badge variant={days <= 60 ? 'warning' : 'sage'}>
                          <Clock className="h-2.5 w-2.5" />
                          {days}d
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--muted-fg)]">
                    <div className="flex items-center gap-1.5">
                      {member && <MemberAvatar initials={member.initials} color={member.avatarColor} size="xs" />}
                      <span>{formatFileSize(doc.fileSizeKB, settings.language)}</span>
                    </div>
                    <button
                      onClick={async () => {
                        const ok = await confirm({
                          message: t('app.confirmDeleteNamed', { name: doc.title }),
                          confirmLabel: t('app.delete'),
                          tone: 'danger',
                        })
                        if (!ok) return
                        if (doc.storagePath) {
                          try {
                            await householdApi.deleteDocumentFile(doc.storagePath)
                          } catch (error) {
                            console.error(error)
                            toast.error(t('documents.uploadError'))
                            return
                          }
                        }
                        deleteDocument(doc.id)
                        toast.success(t('app.deletedNamed', { name: doc.title }))
                      }}
                      aria-label={t('app.delete')}
                      title={t('app.delete')}
                      className="rounded p-1 hover:bg-[#B4433B]/10 hover:text-[#B4433B] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[var(--border)] bg-[var(--muted)]/40 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-fg)]">
                <tr>
                  <th className="px-4 py-3">Documento</th>
                  <th className="px-4 py-3">{t('app.category')}</th>
                  <th className="px-4 py-3">{t('app.member')}</th>
                  <th className="px-4 py-3">Vencimento</th>
                  <th className="px-4 py-3">Tamanho</th>
                  <th className="px-4 py-3 text-right">{t('app.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((doc) => {
                  const member = members.find((m) => m.id === doc.memberId)
                  const days = doc.expirationDate ? daysUntil(doc.expirationDate) : null
                  return (
                    <tr key={doc.id} className="hover:bg-[var(--muted)]/30">
                      <td className="px-4 py-3">
                        <button onClick={() => setSelectedDoc(doc)} className="font-medium hover:underline cursor-pointer text-left">
                          {doc.title}
                        </button>
                        <p className="text-[11px] text-[var(--muted-fg)]">{doc.fileName}</p>
                      </td>
                      <td className="px-4 py-3"><Badge variant="default">{t(`docCategories.${doc.category}`)}</Badge></td>
                      <td className="px-4 py-3 text-[var(--muted-fg)]">{member?.nickname || '—'}</td>
                      <td className="px-4 py-3">
                        {doc.expirationDate ? (
                          <span className="flex items-center gap-1.5 tabular-nums">
                            {formatDate(doc.expirationDate, settings.language, settings.timezone, 'short')}
                            {days !== null && days <= 90 && (
                              <Badge variant={days <= 60 ? 'warning' : 'sage'}>{days}d</Badge>
                            )}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3 text-[var(--muted-fg)] tabular-nums">{formatFileSize(doc.fileSizeKB, settings.language)}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => toggleFavoriteDoc(doc.id)} className="p-1.5 cursor-pointer">
                          <Star className={`h-4 w-4 ${doc.isFavorite ? 'fill-[#C5A476] text-[#C5A476]' : 'text-[var(--muted-fg)]'}`} />
                        </button>
                        <button
                          onClick={async () => {
                            const ok = await confirm({
                              message: t('app.confirmDeleteNamed', { name: doc.title }),
                              confirmLabel: t('app.delete'),
                              tone: 'danger',
                            })
                            if (!ok) return
                            if (doc.storagePath) {
                              try {
                                await householdApi.deleteDocumentFile(doc.storagePath)
                              } catch (error) {
                                console.error(error)
                                toast.error(t('documents.uploadError'))
                                return
                              }
                            }
                            deleteDocument(doc.id)
                            toast.success(t('app.deletedNamed', { name: doc.title }))
                          }}
                          aria-label={t('app.delete')}
                          title={t('app.delete')}
                          className="p-1.5 text-[var(--muted-fg)] hover:text-[#B4433B] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Document Detail Modal */}
      <Modal
        open={Boolean(selectedDoc)}
        onClose={() => { setSelectedDoc(null); setEditingDoc(false) }}
        title={selectedDoc?.title || ''}
        subtitle={selectedDoc ? `${selectedDoc.fileName} · ${formatFileSize(selectedDoc.fileSizeKB, settings.language)}` : ''}
        maxWidth="max-w-2xl"
        guardUnsaved={false}
      >
        {selectedDoc && (
          <div className="space-y-4">
            {selectedDoc.localPreviewUrl ? (
              selectedDoc.fileType === 'image' ? (
                <img src={selectedDoc.localPreviewUrl} alt={selectedDoc.title} className="max-h-72 w-full rounded-xl object-contain bg-[var(--muted)]" />
              ) : (
                <iframe src={selectedDoc.localPreviewUrl} title={selectedDoc.title} className="h-72 w-full rounded-xl border border-[var(--border)]" />
              )
            ) : (
              <div
                className="flex h-44 flex-col items-center justify-center rounded-2xl p-6 text-[#F7F5EF]"
                style={{ background: `linear-gradient(145deg, ${selectedDoc.previewColor} 0%, #16221D 100%)` }}
              >
                <FileText className="h-10 w-10 text-[#C5A476]" />
                <p className="mt-2 text-[14px] font-semibold">{selectedDoc.fileName}</p>
                <p className="text-[11.5px] text-[#F7F5EF]/70">{t('documents.previewUnavailable')}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-[12.5px]">
              <div className="rounded-xl bg-[var(--muted)]/50 p-3">
                <p className="text-[11px] text-[var(--muted-fg)]">{t('app.category')}</p>
                <p className="font-semibold">{t(`docCategories.${selectedDoc.category}`)}</p>
              </div>
              <div className="rounded-xl bg-[var(--muted)]/50 p-3">
                <p className="text-[11px] text-[var(--muted-fg)]">Vencimento</p>
                <p className="font-semibold">
                  {selectedDoc.expirationDate
                    ? formatDate(selectedDoc.expirationDate, settings.language, settings.timezone, 'medium')
                    : 'Sem vencimento'}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--muted)]/50 p-3">
                <p className="text-[11px] text-[var(--muted-fg)]">Bem relacionado</p>
                <p className="font-semibold">
                  {assets.find((a) => a.id === selectedDoc.assetId)?.name || 'Nenhum'}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--muted)]/50 p-3">
                <p className="text-[11px] text-[var(--muted-fg)] flex items-center gap-1"><Share2 className="h-3 w-3" /> {t('documents.sharing')}</p>
                <p className="font-semibold">{selectedDoc.sharedWith.length} membros</p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                {t('documents.versionHistory')}
              </h4>
              <div className="space-y-1.5">
                {selectedDoc.versions.map((v) => (
                  <div key={v.version} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-[12px]">
                    <span><strong>v{v.version}</strong> · {v.note}</span>
                    <span className="text-[var(--muted-fg)]">{formatDate(v.date, settings.language, settings.timezone, 'short')}</span>
                  </div>
                ))}
              </div>
            </div>

            {editingDoc ? (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!selectedDoc || !editTitle.trim()) return
                  updateDocument(selectedDoc.id, {
                    title: editTitle.trim(),
                    category: editCategory,
                    expirationDate: editExpiration || undefined,
                    memberId: editMemberId || undefined,
                    assetId: editAssetId || undefined,
                  })
                  setSelectedDoc({
                    ...selectedDoc,
                    title: editTitle.trim(),
                    category: editCategory,
                    expirationDate: editExpiration || undefined,
                    memberId: editMemberId || undefined,
                    assetId: editAssetId || undefined,
                  })
                  setEditingDoc(false)
                  toast.success(t('app.savedNamed', { name: editTitle.trim() }))
                }}
              >
                <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
                <Select value={editCategory} onChange={(e) => setEditCategory(e.target.value as DocumentCategory)}>
                  {ALL_DOC_CATEGORIES.map((item) => (
                    <option key={item} value={item}>{t(`docCategories.${item}`)}</option>
                  ))}
                </Select>
                <Input type="date" value={editExpiration} onChange={(e) => setEditExpiration(e.target.value)} />
                <Select value={editMemberId} onChange={(e) => setEditMemberId(e.target.value)}>
                  <option value="">{t('app.member')}</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </Select>
                <Select value={editAssetId} onChange={(e) => setEditAssetId(e.target.value)}>
                  <option value="">Nenhum bem</option>
                  {assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
                </Select>
                <ModalActions>
                  <Button type="button" variant="outline" onClick={() => setEditingDoc(false)}>{t('app.cancel')}</Button>
                  <Button type="submit">{t('app.save')}</Button>
                </ModalActions>
              </form>
            ) : (
            <ModalActions className="justify-between">
              <Link to="/documents/intelligence" onClick={() => setSelectedDoc(null)}>
                <Button variant="champagne" size="sm">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  {t('documents.analyzeWithAI')}
                </Button>
              </Link>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingDoc(true)
                    setEditTitle(selectedDoc.title)
                    setEditCategory(selectedDoc.category)
                    setEditExpiration(selectedDoc.expirationDate || '')
                    setEditMemberId(selectedDoc.memberId || '')
                    setEditAssetId(selectedDoc.assetId || '')
                  }}
                >
                  {t('app.edit')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setSelectedDoc(null)}>
                  {t('app.close')}
                </Button>
              </div>
            </ModalActions>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
