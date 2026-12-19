import React from 'react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('UI ErrorBoundary caught an error:', error, errorInfo)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      const msg = this.state.error?.message || 'An unexpected error occurred.'
      const isChunkError =
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Loading chunk') ||
        msg.includes('Importing a module script failed')

      return (
        <div className="card" style={{ margin: '2rem auto', maxWidth: '600px', textAlign: 'center', padding: '2rem' }}>
          <h2 style={{ marginBottom: '0.75rem' }}>
            {isChunkError ? 'Page failed to load' : 'Something went wrong'}
          </h2>
          <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>
            {isChunkError
              ? 'The application module could not be loaded (this usually happens after a server restart or update). Click below to reload.'
              : msg}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              Reload Page
            </button>
            <button type="button" className="btn btn-outline" onClick={this.handleReset}>
              Try Again
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
