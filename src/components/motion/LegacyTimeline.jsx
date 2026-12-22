import { useLayoutEffect, useRef, useState } from 'react'
import { motion as Motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { Box, Typography, useMediaQuery } from '@mui/material'
import { EmojiEvents } from '@mui/icons-material'

import founders from '../../assets/team/founders.jpeg'
import rajesh from '../../assets/team/rajesh.jpeg'
import varun from '../../assets/team/varun.jpeg'
import shop1 from '../../assets/shop/shop1.jpeg'
import shop3 from '../../assets/shop/shop3.jpg'

const CHAPTERS = [
  {
    mark: '1965',
    title: 'Where it began',
    text: 'The first generation of Parakh brothers opens a small shop in Mandsaur and lays a foundation of trust.',
    img: founders,
    color: '#f97316',
  },
  {
    mark: 'First',
    title: 'Branded paints come to town',
    text: 'We were the beginner of branded wall paints in Mandsaur, bringing names people now trust to every home.',
    img: shop3,
    color: '#ef4444',
  },
  {
    mark: 'Gen II',
    title: 'Paints, tools & the farm',
    text: 'Rajesh Parakh joins at 16 and builds the paint wing. Naresh Parakh grows tools and pesticides, serving our farmers.',
    img: rajesh,
    color: '#22c55e',
  },
  {
    mark: '1999',
    title: 'National awards begin',
    text: 'We start winning national sales awards, competing with big-city dealers across the state, and we still do.',
    icon: true,
    color: '#eab308',
  },
  {
    mark: 'Gen III',
    title: 'A new generation',
    text: 'Varun Parakh, groomed by the seniors, connects a 60-year-old business with a modern, fast-changing market.',
    img: varun,
    color: '#3b82f6',
  },
  {
    mark: 'Today',
    title: 'Colouring the town',
    text: 'Part of the Platinum & Diamond core group of Kansai Nerolac, trusted for paints, tools, chemicals and pesticides.',
    img: shop1,
    color: '#a855f7',
  },
]

const Panel = ({ c, vertical }) => (
  <Box
    sx={{
      flex: '0 0 auto',
      width: vertical ? '100%' : { md: '62vw', lg: '54vw' },
      height: vertical ? 'auto' : '68vh',
      display: 'grid',
      gridTemplateColumns: vertical ? '1fr' : '1fr 1fr',
      borderRadius: 5,
      overflow: 'hidden',
      backgroundColor: 'rgba(255,255,255,0.06)',
      border: '1px solid rgba(255,255,255,0.14)',
      backdropFilter: 'blur(6px)',
    }}
  >
    <Box sx={{ position: 'relative', minHeight: vertical ? 220 : 'auto', overflow: 'hidden', background: c.icon ? `radial-gradient(circle at 50% 40%, ${c.color}, #0f172a 75%)` : '#111' }}>
      {c.img ? (
        <Box component="img" src={c.img} alt="" loading="lazy" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmojiEvents sx={{ fontSize: vertical ? 110 : 180, color: '#fff', filter: 'drop-shadow(0 10px 30px rgba(0,0,0,0.4))' }} />
        </Box>
      )}
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: c.color }} />
    </Box>
    <Box sx={{ p: { xs: 3, md: 5 }, display: 'flex', flexDirection: 'column', justifyContent: 'center', color: '#fff' }}>
      <Typography
        component="span"
        sx={{ fontSize: { xs: '3.2rem', md: '5.5rem' }, fontWeight: 900, lineHeight: 0.9, letterSpacing: '-0.01em', color: 'transparent', WebkitTextStroke: `2px ${c.color}`, mb: 2 }}
      >
        {c.mark}
      </Typography>
      <Typography component="h3" sx={{ fontSize: { xs: '1.5rem', md: '2rem' }, fontWeight: 800, mb: 1.5, color: '#fff' }}>
        {c.title}
      </Typography>
      <Typography sx={{ fontSize: { xs: '1rem', md: '1.1rem' }, lineHeight: 1.7, color: 'rgba(255,255,255,0.78)' }}>{c.text}</Typography>
    </Box>
  </Box>
)

const Intro = ({ vertical }) => (
  <Box sx={{ flex: '0 0 auto', width: vertical ? '100%' : { md: '38vw', lg: '34vw' }, color: '#fff', pr: vertical ? 0 : 4 }}>
    <Typography sx={{ color: '#f97316', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', fontSize: '0.85rem', mb: 2 }}>Our legacy</Typography>
    <Typography component="h2" sx={{ fontSize: { xs: '2.6rem', md: '4.4rem' }, fontWeight: 900, lineHeight: 1, letterSpacing: '-0.03em', color: '#fff', mb: 3 }}>
      Sixty years, <br />three generations.
    </Typography>
    {!vertical && <Typography sx={{ color: 'rgba(255,255,255,0.6)' }}>Keep scrolling →</Typography>}
  </Box>
)

// Desktop: the section pins in place while the chapters slide past sideways
// and the backdrop shifts colour. Mobile / reduced motion: a simple stack.
const LegacyTimeline = () => {
  const reduce = useReducedMotion()
  const desktop = useMediaQuery('(min-width:900px)')
  const vertical = reduce || !desktop

  const sectionRef = useRef(null)
  const trackRef = useRef(null)
  const [distance, setDistance] = useState(0)

  useLayoutEffect(() => {
    if (vertical || !trackRef.current) return
    const measure = () => setDistance(Math.max(0, trackRef.current.scrollWidth - window.innerWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(trackRef.current)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [vertical])

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance])
  const bg = useTransform(scrollYProgress, [0, 0.35, 0.65, 1], ['#0f172a', '#1e1b4b', '#052e2b', '#2e1065'])
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  if (vertical) {
    return (
      <Box ref={sectionRef} component="section" aria-label="Our legacy" sx={{ position: 'relative', backgroundColor: '#0f172a', px: 2, py: 8 }}>
        <Box sx={{ maxWidth: 640, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Intro vertical />
          {CHAPTERS.map((c) => (
            <Motion.div key={c.mark} initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
              <Panel c={c} vertical />
            </Motion.div>
          ))}
        </Box>
      </Box>
    )
  }

  return (
    <Motion.section ref={sectionRef} aria-label="Our legacy" style={{ height: `calc(100vh + ${distance}px)`, backgroundColor: bg, position: 'relative' }}>
      <Box sx={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
        <Motion.div ref={trackRef} style={{ x, display: 'flex', alignItems: 'center', gap: '4vw', padding: '0 6vw', willChange: 'transform' }}>
          <Intro />
          {CHAPTERS.map((c) => (
            <Panel key={c.mark} c={c} />
          ))}
        </Motion.div>
        <Box sx={{ position: 'absolute', left: '6vw', right: '6vw', bottom: '6vh', height: 3, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 2 }}>
          <Motion.div style={{ width: bar, height: '100%', borderRadius: 2, background: 'linear-gradient(90deg, #f97316, #eab308, #22c55e, #3b82f6, #a855f7)' }} />
        </Box>
      </Box>
    </Motion.section>
  )
}

export default LegacyTimeline
