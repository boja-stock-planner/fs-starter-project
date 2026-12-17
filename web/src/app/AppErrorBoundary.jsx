import { Component } from 'react';

export class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return <section className="card"><p>Ada yang tidak beres di halaman ini. Data tidak berubah.</p><button type="button" onClick={() => window.location.reload()}>Muat ulang</button></section>;
    return this.props.children;
  }
}
