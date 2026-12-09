import { Component } from 'react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // In production, consider integrating with an error reporting service (e.g. Sentry)
    if (import.meta.env.DEV) {
      console.error('App error:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <h2>Something went wrong.</h2>
          {import.meta.env.DEV && this.state.error?.message ? (
            <p style={{ color: '#8c2525', margin: '0.75rem 0', fontSize: '0.875rem' }}>
              {this.state.error.message}
            </p>
          ) : null}
          <button type="button" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
