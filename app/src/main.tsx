import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { upgradeStore } from './storage/version'
import { markOnboarding } from './storage/onboarding'
import './ui/index.css'
import App from './ui/App.tsx'

// Before anything reads the store: data kept by an older version is brought up to this one; a first visit gets
// the Welcome panel
markOnboarding(upgradeStore().previous)

const render = (page: ReactNode) => createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)

// #ui: the interface's elements on one page (ui/gallery), for who works on it; linked from nowhere. ?ui=dock: one of
// them alone, in the page's frames
if (window.location.hash === '#ui' || new URLSearchParams(window.location.search).has('ui')) void import('./ui/gallery/Gallery.tsx').then(({ default: Gallery }) => render(<Gallery />))
else render(<App />)
