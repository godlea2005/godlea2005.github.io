import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { applyTheme, dismissSystemThemeOffer, getInitialPreference, resolveTheme, saveThemePreference, shouldOfferSystemTheme, type ThemePreference } from './theme'

export function useThemePreference() {
  const [preference, updatePreference] = useState<ThemePreference>(getInitialPreference)
  const [showThemePrompt, setShowThemePrompt] = useState(shouldOfferSystemTheme)
  const dismissThemePrompt = useCallback((permanent: boolean) => {
    dismissSystemThemeOffer(permanent)
    setShowThemePrompt(false)
  }, [])
  const setPreference = useCallback((next: ThemePreference) => {
    updatePreference(next)
    dismissThemePrompt(next === 'system')
  }, [dismissThemePrompt])
  const [systemTheme, setSystemTheme] = useState(() => resolveTheme('system'))
  useEffect(() => {
    const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null
    const sync = () => setSystemTheme(media?.matches ? 'dark' : 'light')
    media?.addEventListener('change', sync)
    sync()
    return () => media?.removeEventListener('change', sync)
  }, [])
  const theme = preference === 'system' ? systemTheme : preference
  useLayoutEffect(() => { applyTheme(theme, false) }, [theme])
  useEffect(() => { saveThemePreference(preference) }, [preference])
  return { theme, preference, setPreference, showThemePrompt, dismissThemePrompt }
}
