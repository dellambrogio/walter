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

render(<App />)
