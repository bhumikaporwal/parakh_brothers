import { useRef } from 'react'
import { motion as Motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'

// As you scroll past the hero it shrinks into a rounded card, drifts up and
// fades, so the next section appears to slide over it.
const HeroParallax = ({ children }) => {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })

  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.9])
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const radius = useTransform(scrollYProgress, [0, 0.6], [0, 40])
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35])

  if (reduce) return <div>{children}</div>

  return (
    <div ref={ref} style={{ position: 'relative', background: '#f8f9fa' }}>
      <Motion.div style={{ scale, y, borderRadius: radius, opacity, overflow: 'hidden', transformOrigin: '50% 0%' }}>
        {children}
      </Motion.div>
    </div>
  )
}

export default HeroParallax
