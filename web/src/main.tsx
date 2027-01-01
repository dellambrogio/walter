import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { upgradeStore } from './storage/version'
import { markOnboarding } from './storage/onboarding'
import { followTheme } from './ui/shared/theme'
import './ui/index.css'
import App from './ui/App.tsx'
import { CrashScreen } from './ui/shared/CrashScreen'
import { splashReached } from './ui/shared/splash'

splashReached('code')

// Before anything reads the store: data kept by an older version is brought up to this one; a first visit gets
// the Welcome panel
markOnboarding(upgradeStore().previous)

followTheme()

const render = (page: ReactNode) => createRoot(document.getElementById('root')!).render(<StrictMode><CrashScreen>{page}</CrashScreen></StrictMode>)

// #ui: the interface's elements on one page (developer/ui), for who works on it; linked from the menu's Developer. ?ui=hike: one of
// them alone, in the page's frames
if (window.location.hash === '#ui' || new URLSearchParams(window.location.search).has('ui')) void import('./developer/ui/Gallery.tsx').then(({ default: Gallery }) => render(<Gallery />))
// #cartography: the same for the map, its symbols, lines and washes (developer/cartography)
else if (window.location.hash === '#cartography') void import('./developer/cartography/Cartography.tsx').then(({ default: Cartography }) => render(<Cartography />))
else render(<App />)
