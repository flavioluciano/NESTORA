import React from 'react'

interface State {
  error: Error | null
}

export class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6">
          <div className="max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-center">
            <h1 className="text-[18px] font-semibold text-[var(--fg)]">Não foi possível abrir esta página</h1>
            <p className="mt-2 text-[13px] text-[var(--muted-fg)]">
              Recarregue o Nestora. Se o problema continuar, volte ao painel e tente de novo.
            </p>
            <button
              type="button"
              className="mt-4 rounded-xl bg-[#21483C] px-4 py-2 text-[13px] font-semibold text-[#F7F5EF]"
              onClick={() => {
                this.setState({ error: null })
                window.location.assign('/')
              }}
            >
              Voltar ao painel
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
