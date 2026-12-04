import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

export function useHeaderDocking(headerRef: RefObject<HTMLElement | null>, frozen: boolean) {
  const [docked, setDocked] = useState(() => window.scrollY >= 120)
  const [geometry, setGeometry] = useState({ distance: 0, offset: 0 })

  useEffect(() => {
    if (frozen) return
    const sync = () => {
      const y = window.scrollY
      setDocked(current => current ? y > 72 : y >= 120)
    }
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [frozen])

  useLayoutEffect(() => {
    const header = headerRef.current
    if (!header) return
    const controls = Array.from(header.children) as HTMLElement[]
    const measure = () => {
      const [brand, nav, actions] = controls.map(control => control.offsetWidth)
      if (!brand || !nav || !actions) return
      const available = header.clientWidth - brand - nav - actions
      // Shrink the gaps on narrow screens. If the controls cannot fit, leave
      // their existing responsive positions alone rather than overlapping.
      const gap = Math.min(12, Math.max(0, available / 2))
      const next = { distance: Math.max(0, (available - gap * 2) / 2), offset: available >= 0 ? (brand - actions) / 2 : 0 }
      setGeometry(current => current.distance === next.distance && current.offset === next.offset ? current : next)
    }
    measure()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(header)
    controls.forEach(control => observer?.observe(control))
    window.addEventListener('resize', measure)
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure) }
  }, [headerRef])

  return {
    docked,
    style: {
      '--header-fold-distance': `${geometry.distance}px`,
      '--header-nav-offset': `${geometry.offset}px`,
    } as CSSProperties,
  }
}
