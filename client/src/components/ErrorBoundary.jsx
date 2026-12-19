import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
          <div className="card" style={{ maxWidth: 440, textAlign: 'center' }}>
            <h1 style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>Something went wrong</h1>
            <p style={{ color: '#64748b', marginBottom: '1.25rem', fontSize: '0.92rem' }}>
              An unexpected display error occurred. Please reload the page to continue.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload EthioPay
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
