// The interface theme: dark or light as chosen in Settings, else as the system. It's data-theme on <html>, which
// index.css follows; index.html sets it first, before anything is drawn

import { loadTheme, onThemeChange } from '../../storage/store'

const BACKGROUND = { dark: '#0d0d0d', light: '#f9f9f7' } // index.css's --bg

/** Keeps the page in the chosen theme, following the settings and the system */
export function followTheme(): void {
  const systemDark = matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    const chosen = loadTheme()
    const theme = chosen === 'system' ? (systemDark.matches ? 'dark' : 'light') : chosen
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BACKGROUND[theme])
  }
  apply()
  onThemeChange(apply)
  systemDark.addEventListener('change', apply)
}
