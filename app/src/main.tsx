import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { upgradeStore } from './storage/version'
import { markOnboarding } from './storage/onboarding'
import './ui/index.css'
import App from './ui/App.tsx'

// Before anything reads the store: data kept by an older version is brought up to this one; a first visit gets
// the Welcome panel
markOnboarding(upgradeStore().previous)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
