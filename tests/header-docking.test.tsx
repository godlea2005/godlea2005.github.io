import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useHeaderDocking } from '../src/lib/useHeaderDocking'

beforeEach(() => { Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 }) })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })
function scroll(y: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
  fireEvent.scroll(window)
}
function useDock(frozen: boolean) { return useHeaderDocking(useRef<HTMLElement>(null), frozen) }

it('converges at 120, holds through the threshold band, and expands near the top', () => {
  const view = renderHook(() => useDock(false))
  expect(view.result.current.docked).toBe(false)
  scroll(119)
  expect(view.result.current.docked).toBe(false)
  scroll(120)
  expect(view.result.current.docked).toBe(true)
  scroll(100)
  expect(view.result.current.docked).toBe(true)
  scroll(72)
  expect(view.result.current.docked).toBe(false)
})

it('handles an initially scrolled page and defers changes until overlays close', () => {
  scroll(200)
  const view = renderHook(({ frozen }) => useDock(frozen), { initialProps: { frozen: false } })
  expect(view.result.current.docked).toBe(true)
  view.rerender({ frozen: true })
  scroll(0)
  expect(view.result.current.docked).toBe(true)
  view.rerender({ frozen: false })
  expect(view.result.current.docked).toBe(false)
})

it('measures a centered compact group and remeasures after resize', () => {
  let width = 1000
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return this.tagName === 'HEADER' ? width : 0 })
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return Number(this.dataset.width ?? 0) })
  const disconnect = vi.fn()
  let resize: () => void = () => {}
  vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { resize = cb } observe() {} disconnect = disconnect })
  function Header() {
    const ref = useRef<HTMLElement>(null)
    const { style } = useHeaderDocking(ref, false)
    return <header ref={ref} style={style}><a data-width="160" /><div data-width="150" /><div data-width="76" /></header>
  }
  const view = render(<Header />)
  const header = view.container.querySelector('header')!
  expect(header.style.getPropertyValue('--header-fold-distance')).toBe('295px')
  expect(header.style.getPropertyValue('--header-nav-offset')).toBe('42px')
  act(() => { width = 410; resize() })
  expect(header.style.getPropertyValue('--header-fold-distance')).toBe('0px')
  expect(header.style.getPropertyValue('--header-nav-offset')).toBe('42px')
  view.unmount()
  expect(disconnect).toHaveBeenCalled()
})

it('removes scroll and resize listeners on unmount', () => {
  const remove = vi.spyOn(window, 'removeEventListener')
  const view = renderHook(() => useDock(false))
  view.unmount()
  expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function))
})
