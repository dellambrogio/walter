// What shows when drawing the app fails, instead of a blank page: what happened and how to go on. It relies on nothing of the
// app's (no store, no map), as that may be what failed.

import { Component, type ReactNode } from 'react'

export class CrashScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    document.getElementById('splash')?.remove() // it lies over everything, and only the map takes it away
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="crash" role="alert">
        <h1>Something went wrong</h1>
        <p>Walter had to stop. Your saved hikes and settings are still in this browser.</p>
        <div className="crash-actions">
          <button type="button" className="primary" onClick={() => window.location.reload()}>Reload</button>
          {/* without the link's part (#stage=…), in case that's what fails */}
          <button type="button" onClick={() => window.location.replace(window.location.pathname)}>Start from the map</button>
        </div>
      </main>
    )
  }
}
