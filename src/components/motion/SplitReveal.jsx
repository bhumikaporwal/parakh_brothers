import { motion, useReducedMotion } from 'framer-motion'

// Splits text into words that rise up from behind a mask, one after another.
// `as` lets it render inside any element; style the parent as usual.
const SplitReveal = ({ text, delay = 0, stagger = 0.07, inView = false, as = 'span' }) => {
  const reduce = useReducedMotion()
  const Tag = motion[as] || motion.span
  const words = text.split(' ')

  const container = {
    hidden: {},
    show: { transition: { staggerChildren: stagger, delayChildren: delay } },
  }
  const word = {
    hidden: { y: reduce ? 0 : '110%', opacity: reduce ? 0 : 1 },
    show: { y: '0%', opacity: 1, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
  }

  const trigger = inView
    ? { whileInView: 'show', viewport: { once: true, amount: 0.6 } }
    : { animate: 'show' }

  return (
    <Tag variants={container} initial="hidden" {...trigger} aria-label={text} style={{ display: 'inline-block' }}>
      {words.map((w, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', paddingBottom: '0.08em' }}
        >
          <motion.span variants={word} style={{ display: 'inline-block', willChange: 'transform' }}>
            {w}
            {i < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}

export default SplitReveal
