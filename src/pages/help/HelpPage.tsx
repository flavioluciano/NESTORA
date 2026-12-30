import React from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, Download, Globe2, Lock, Sparkles } from 'lucide-react'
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
      body: 'Os dados e os arquivos do Cofre ficam no espaço autenticado da família no Supabase. A Edge Function grava o arquivo e devolve um link temporário para pré-visualizar.',
    },
    {
      icon: Sparkles,
      title: 'Como funcionam a IA e o Family Twin?',
      body: 'O Assistente, o Family Twin e o Document Intelligence usam os dados atuais da família. As projeções seguem fórmulas transparentes e a revisão humana continua obrigatória.',
    },
    {
      icon: Download,
      title: 'Como instalar no celular?',
      body: 'No Android, use Instalar o Nestora quando o aviso aparecer, ou o menu do Chrome e Adicionar à tela inicial. No iPhone, abra no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. O Nestora abre em tela cheia, como um aplicativo.',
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
        description="Guia rápido do Nestora — The Family Hub."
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
