// Shared scroll helper so nav links work with Lenis smooth scrolling.
// Falls back to native smooth scrolling when Lenis is not running
// (e.g. reduced-motion users or touch devices).
const NAV_OFFSET = -72

export function scrollToTarget(target, options = {}) {
  const lenis = window.__lenis
  if (lenis) {
    lenis.scrollTo(target, { offset: typeof target === 'number' ? 0 : NAV_OFFSET, duration: 1.4, ...options })
    return
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' })
  } else {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY + NAV_OFFSET
    window.scrollTo({ top, behavior: 'smooth' })
  }
}
