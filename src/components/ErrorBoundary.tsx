import React, { type ReactNode } from 'react';
type P = { children: ReactNode };
type S = { failed: boolean };

// ბოლო თავდაცვა: შეცდომისას თეთრი ეკრანის ნაცვლად გადატვირთვის ღილაკი ჩანს
export default class ErrorBoundary extends React.Component<P, S> {
  declare props: P;
  state: S = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error('App crashed:', error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, background: '#32353F', color: '#F3F4F6', fontFamily: 'sans-serif', padding: 24, textAlign: 'center' }}>
        <div style={{ fontSize: 15 }}>დაფიქსირდა შეცდომა</div>
        <button
          onClick={() => {
            try { const s = JSON.parse(localStorage.getItem('minimalist_yt_playlists') || '{}'); if (s.state) { s.state.appMode = 'selection'; localStorage.setItem('minimalist_yt_playlists', JSON.stringify(s)); } } catch { /* ignore */ }
            location.reload();
          }}
          style={{ background: '#FFC93C', color: '#32353F', border: 0, padding: '10px 20px', fontWeight: 700, cursor: 'pointer' }}
        >
          გადატვირთვა
        </button>
      </div>
    );
  }
}
