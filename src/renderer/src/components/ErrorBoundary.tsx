import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Logo } from '../lib/Logo'

interface Props {
  children: ReactNode
}
interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[renderer] ErrorBoundary:', error, info.componentStack)
  }

  handleReload = (): void => {
    this.setState({ error: null })
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="screen center">
          <div className="setup-card" style={{ textAlign: 'center', alignItems: 'center' }}>
            <Logo size={48} />
            <div className="empty-title">Algo deu errado</div>
            <div className="empty-sub">
              O painel encontrou um erro inesperado. Recarregar costuma resolver.
            </div>
            <button className="primary-btn" onClick={this.handleReload}>
              Recarregar
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
