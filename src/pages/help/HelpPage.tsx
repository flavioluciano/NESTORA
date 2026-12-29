import React from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, Globe2, Lock, Sparkles } from 'lucide-react'
import { Card, PageHeader } from '@/components/ui/primitives'

export function HelpPage() {
  const { t } = useTranslation()
  const faqs = [
    {
      icon: Globe2,
      title: 'Idioma, moeda e país são realmente independentes?',
      body: 'Sim. Você pode usar Português com EUR, Português com BRL, English com EUR ou English com BRL. Valores originais são preservados e consolidados usando a taxa demonstrativa exibida no painel.',
    },
    {
      icon: Lock,
      title: 'Meus arquivos enviados ficam salvos na nuvem?',
      body: 'Os dados da família já ficam no espaço autenticado do Supabase. Arquivos selecionados no Cofre ainda são pré-visualizados só nesta sessão do navegador.',
    },
    {
      icon: Sparkles,
      title: 'Como funcionam a IA e o Family Twin?',
      body: 'Tanto o Document Intelligence quanto o Assistente IA e o Family Twin usam simulações locais e fórmulas matemáticas transparentes para demonstrar a experiência do produto.',
    },
    {
      icon: BookOpen,
      title: 'Atalhos úteis',
      body: 'Pressione ⌘K (ou Ctrl+K) em qualquer página para abrir a paleta de comandos, navegar rapidamente entre módulos, alternar idioma ou ativar o modo privacidade.',
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.account')}
        title={t('nav.help')}
        description="Guia rápido do protótipo Nestora — The Family Operating System."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {faqs.map((f) => {
          const Icon = f.icon
          return (
            <Card key={f.title} className="p-5 space-y-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#21483C]/10 text-[#21483C] dark:bg-[#91AD9C]/15 dark:text-[#CBE0D2]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-[15px] font-semibold">{f.title}</h3>
              <p className="text-[13px] leading-relaxed text-[var(--muted-fg)]">{f.body}</p>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
