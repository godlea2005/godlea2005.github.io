export type Theme = 'dark' | 'light'
export type ThemePreference = Theme | 'system'

const key = 'wenhao-theme'
const promptKey = 'wenhao-theme-prompt-dismissed'

function readStorage(name: 'localStorage' | 'sessionStorage', storageKey: string) {
  try { return window[name].getItem(storageKey) } catch { return null }
}

function writeStorage(name: 'localStorage' | 'sessionStorage', storageKey: string, value: string) {
  try { window[name].setItem(storageKey, value) } catch { /* Keep the current in-memory choice. */ }
}

export function saveThemePreference(preference: ThemePreference) {
  writeStorage('localStorage', key, preference)
}

export function shouldOfferSystemTheme() {
  return getInitialPreference() !== 'system'
    && readStorage('localStorage', promptKey) !== '1'
    && readStorage('sessionStorage', promptKey) !== '1'
}

export function dismissSystemThemeOffer(permanent: boolean) {
  writeStorage(permanent ? 'localStorage' : 'sessionStorage', promptKey, '1')
}

export function getInitialPreference(): ThemePreference {
  const saved = readStorage('localStorage', key)
  return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'light'
}

export function resolveTheme(preference: ThemePreference): Theme {
  if (preference !== 'system') return preference
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function getInitialTheme(): Theme {
  return resolveTheme(getInitialPreference())
}

export function applyTheme(theme: Theme, persist = true) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b0d10' : '#f4f5f6')
  if (persist) saveThemePreference(theme)
}
