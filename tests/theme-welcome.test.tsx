import { StrictMode } from 'react'
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getInitialPreference } from '../src/lib/theme'
import { useThemePreference } from '../src/lib/useThemePreference'
import { ThemeWelcome } from '../src/components/ThemeWelcome'

beforeEach(() => { localStorage.clear(); sessionStorage.clear() })
afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); sessionStorage.clear() })

function WelcomeHarness() {
  const { showThemePrompt, setPreference, dismissThemePrompt } = useThemePreference()
  return showThemePrompt ? <ThemeWelcome onAccept={() => setPreference('system')} onDismiss={dismissThemePrompt} /> : null
}

it('defaults to light but preserves all existing explicit preferences', () => {
  expect(getInitialPreference()).toBe('light')
  for (const preference of ['dark', 'light', 'system'] as const) {
    localStorage.setItem('wenhao-theme', preference)
    expect(getInitialPreference()).toBe(preference)
  }
  localStorage.setItem('wenhao-theme', 'invalid')
  expect(getInitialPreference()).toBe('light')
})

it('offers a nonmodal choice without moving focus and remembers accepting system', async () => {
  render(<StrictMode><button>原有入口</button><WelcomeHarness /></StrictMode>)
  expect(screen.getByRole('region', { name: '外观偏好' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(document.activeElement).toBe(document.body)
  await userEvent.click(screen.getByRole('button', { name: '是，跟随系统' }))
  expect(localStorage.getItem('wenhao-theme')).toBe('system')
  expect(screen.queryByRole('region', { name: '外观偏好' })).not.toBeInTheDocument()
  cleanup()
  sessionStorage.clear()
  render(<WelcomeHarness />)
  expect(screen.queryByRole('region', { name: '外观偏好' })).not.toBeInTheDocument()
})

it('temporary dismissal lasts for the tab session only', async () => {
  const view = render(<WelcomeHarness />)
  await userEvent.click(screen.getByRole('button', { name: '暂不' }))
  view.unmount()
  const next = render(<WelcomeHarness />)
  expect(screen.queryByRole('region', { name: '外观偏好' })).not.toBeInTheDocument()
  next.unmount()
  sessionStorage.clear()
  render(<WelcomeHarness />)
  expect(screen.getByRole('region', { name: '外观偏好' })).toBeInTheDocument()
  expect(getInitialPreference()).toBe('light')
})

it('never prompts again after refusal with the checkbox checked', async () => {
  const view = render(<WelcomeHarness />)
  await userEvent.click(screen.getByRole('checkbox', { name: '不再提示' }))
  await userEvent.click(screen.getByRole('button', { name: '暂不' }))
  view.unmount()
  sessionStorage.clear()
  render(<WelcomeHarness />)
  expect(screen.queryByRole('region', { name: '外观偏好' })).not.toBeInTheDocument()
  expect(getInitialPreference()).toBe('light')
})

it('tracks live OS changes only after choosing system, and allows manual override', () => {
  let dark = true
  const listeners = new Set<() => void>()
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    get matches() { return dark },
    addEventListener: (_event: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_event: string, cb: () => void) => listeners.delete(cb),
  }) as MediaQueryList)
  const view = renderHook(useThemePreference)
  expect(view.result.current.theme).toBe('light')
  act(() => view.result.current.setPreference('system'))
  expect(view.result.current.theme).toBe('dark')
  act(() => { dark = false; listeners.forEach(cb => cb()) })
  expect(view.result.current.theme).toBe('light')
  act(() => view.result.current.setPreference('dark'))
  act(() => { dark = true; listeners.forEach(cb => cb()) })
  act(() => { dark = false; listeners.forEach(cb => cb()) })
  expect(view.result.current.theme).toBe('dark')
  expect(view.result.current.showThemePrompt).toBe(false)
  view.unmount()
  expect(listeners.size).toBe(0)
})

it('keeps an existing manual dark theme when declining the prompt', () => {
  localStorage.setItem('wenhao-theme', 'dark')
  const view = renderHook(useThemePreference)
  expect(view.result.current.showThemePrompt).toBe(true)
  act(() => view.result.current.dismissThemePrompt(false))
  expect(view.result.current.theme).toBe('dark')
})

it('still works when reading or writing browser storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  const view = renderHook(useThemePreference)
  expect(view.result.current.theme).toBe('light')
  act(() => view.result.current.setPreference('system'))
  expect(view.result.current.preference).toBe('system')
  expect(view.result.current.showThemePrompt).toBe(false)
})
