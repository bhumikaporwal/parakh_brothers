import { motion as Motion, useReducedMotion } from 'framer-motion'

const STROKES = ['#ef4444', '#f97316', '#22c55e', '#3b82f6', '#a855f7', '#ec4899']

// Wraps a page section: a brush stroke paints itself across the top, and the
// section rises out of a soft clip-mask as it enters the viewport.
const SectionReveal = ({ children, index = 0, id }) => {
  const reduce = useReducedMotion()
  const color = STROKES[index % STROKES.length]

  if (reduce) return <div id={id}>{children}</div>

  return (
    <div id={id} style={{ position: 'relative' }}>
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 24"
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: -6, left: 0, width: '100%', height: 14, zIndex: 3, pointerEvents: 'none' }}
      >
        <Motion.path
          d="M4 14 C 180 4, 340 22, 520 12 S 860 4, 1000 14 S 1150 18, 1196 10"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.9 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 1.3, ease: [0.65, 0, 0.35, 1] }}
        />
      </svg>
      <Motion.div
        initial={{ opacity: 0, y: 70, clipPath: 'inset(40px 24px 0px 24px round 32px)' }}
        whileInView={{ opacity: 1, y: 0, clipPath: 'inset(-80px -80px -80px -80px round 0px)' }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </Motion.div>
    </div>
  )
}

export default SectionReveal
