import { useEffect, useRef, useState } from 'react'
import { motion as Motion, animate, useMotionValue, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { Box, Typography, Button, useMediaQuery } from '@mui/material'
import { Link } from 'react-router-dom'
import { drawScene, PALETTES } from './buildScene'
import { scrollToTarget } from '../../../utils/smoothScroll'

// Scene progress reached by the automatic intro on page load (blueprint
// drawn, house risen). Scrolling then carries the story from here to 1.
const INTRO_END = 0.09

// How the story follows the scroll: FOLLOW sets how gently it settles, and
// MAX_SPEED caps it (in story-lengths per second; 0.14 = about 7 s end to end).
const FOLLOW = 3.2
const MAX_SPEED = 0.14

// Chapter copy: the hero text from the site, then the catalogue.
const CHAPTERS = [
  {
    from: 0,
    to: 0.1,
    side: 'left',
    tone: 'hero',
    big: true,
    eyebrow: 'Pioneer since 1965 · Mandsaur',
    title: 'Parakh Brothers',
    subtitle: '"Coloring Your Dreams for Over 60 Years"',
    lines: [],
    hero: true,
  },
  {
    from: 0.14,
    to: 0.33,
    side: 'right',
    eyebrow: '01 — Waterproofing',
    title: 'Sealed against every monsoon.',
    lines: ['Waterproofing · Dr Fixit, Nerolac', 'For terraces, walls & wet areas'],
  },
  {
    from: 0.365,
    to: 0.54,
    side: 'left',
    eyebrow: '02 — Plumbing & Sanitary',
    title: 'Water, right where you need it.',
    lines: ['Pipes & fittings · Ashirwad, Sumolex', 'Taps & toilet seats · Plumber Bathware', 'Water tanks · Waterwell', 'Geysers & heat pumps · AO Smith'],
  },
  {
    from: 0.575,
    to: 0.71,
    side: 'right',
    eyebrow: '03 — Interior Paints',
    title: 'Every room in your colour.',
    lines: ['Interior paints & primer · Nerolac, JK Maxx, Asian Paints', 'Putty · Nerolac, JK, Birla, Asian Paints', 'PU polish · Nerolac, Nippon, Asian Paints'],
  },
  {
    from: 0.745,
    to: 0.87,
    side: 'left',
    eyebrow: '04 — Exterior Paints & Textures',
    title: 'Colour that lasts outside.',
    lines: ['Exterior paints & primer · Nerolac, JK Maxx, Asian Paints', 'Marble texture, rustic & spray coats', 'Rollers, brushes, spray guns & accessories'],
    swatches: true,
  },
  {
    from: 0.905,
    to: 1.01,
    side: 'right',
    tone: 'light',
    eyebrow: 'Parakh Group',
    title: 'One stop solution for your dream home.',
    lines: ['Paints · Plumbing · Waterproofing'],
    swatches: true,
    cta: true,
  },
]

const RAIL = ['Home', 'Seal', 'Plumb', 'Interior', 'Exterior', 'Finish']

const lineV = {
  hidden: { opacity: 0, y: 28, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -18, filter: 'blur(4px)', transition: { duration: 0.3 } },
}
const groupV = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
}

const Swatches = ({ palette, onPick, light }) => (
  <Box sx={{ mt: { xs: 1.5, md: 2.5 } }}>
    <Typography sx={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', color: light ? 'rgba(255,255,255,0.75)' : '#475569', mb: 1 }}>
      Try a colour on this house
    </Typography>
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
      {PALETTES.map((pl, i) => (
        <Box
          key={pl.name}
          component="button"
          type="button"
          aria-label={pl.name}
          title={pl.name}
          onClick={() => onPick(i)}
          sx={{
            width: { xs: 34, md: 40 },
            height: { xs: 34, md: 40 },
            borderRadius: '50%',
            cursor: 'pointer',
            p: 0,
            border: palette === i ? '3px solid #f97316' : `2px solid ${light ? 'rgba(255,255,255,0.6)' : 'rgba(15,23,42,0.2)'}`,
            background: `linear-gradient(135deg, ${pl.gf} 0 50%, ${pl.ff} 50% 100%)`,
            boxShadow: palette === i ? '0 0 0 3px rgba(249,115,22,0.25)' : '0 2px 6px rgba(0,0,0,0.15)',
            transition: 'transform .2s ease',
            '&:hover': { transform: 'scale(1.12) rotate(-8deg)' },
          }}
        />
      ))}
    </Box>
  </Box>
)

const Chapter = ({ c, active, mobile, palette, onPick }) => {
  // dark text on the light blueprint and daytime sky; white only at dusk
  const light = c.tone === 'light'
  const pos = mobile
    ? { left: 20, right: 20, top: 20, textAlign: 'left' }
    : c.side === 'left'
      ? { left: '5vw', top: '50%', transform: 'translateY(-55%)', width: c.big ? 'min(600px, 40vw)' : 'min(500px, 33vw)' }
      : { right: 150, top: '50%', transform: 'translateY(-55%)', width: 'min(500px, 33vw)' }

  return (
    <Box sx={{ position: 'absolute', zIndex: 3, pointerEvents: active ? 'auto' : 'none', ...pos }}>
      <Motion.div variants={groupV} initial="hidden" animate={active ? 'show' : 'exit'}>
        <Motion.div variants={lineV}>
          <Typography
            sx={{
              display: 'inline-block',
              fontSize: { xs: '0.72rem', md: '0.82rem' },
              fontWeight: 800,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: light ? '#fbbf24' : '#c2410c',
              transition: 'color .8s ease',
              mb: { xs: 1, md: 2 },
            }}
          >
            {c.eyebrow}
          </Typography>
        </Motion.div>
        <Motion.div variants={lineV}>
          <Typography
            component={c.hero ? 'h1' : 'h2'}
            sx={{
              fontSize: mobile ? (c.hero ? '2.6rem' : '2.1rem') : c.big ? 'clamp(3rem, 6vw, 6rem)' : 'clamp(2.4rem, 4.2vw, 4.4rem)',
              fontWeight: 900,
              lineHeight: 0.98,
              letterSpacing: '-0.035em',
              color: light ? '#ffffff' : '#0f172a',
              transition: 'color .8s ease, text-shadow .8s ease',
              textShadow: light ? '0 4px 30px rgba(0,0,0,0.35)' : '0 2px 24px rgba(255,255,255,0.6)',
              mb: { xs: 1.5, md: 2.5 },
            }}
          >
            {c.title}
          </Typography>
        </Motion.div>
        {c.subtitle && (
          <Motion.div variants={lineV}>
            <Typography sx={{ fontSize: { xs: '1rem', md: '1.3rem' }, fontStyle: 'italic', fontWeight: 500, color: light ? 'rgba(255,255,255,0.9)' : '#334155', transition: 'color .8s ease', mb: 1.5 }}>
              {c.subtitle}
            </Typography>
          </Motion.div>
        )}
        {c.hero && !mobile && (
          <Motion.div variants={lineV}>
            <Typography sx={{ fontSize: '1.02rem', lineHeight: 1.65, maxWidth: 520, color: light ? 'rgba(255,255,255,0.8)' : '#334155', transition: 'color .8s ease' }}>
              The most trusted name in paints, tools, chemicals, and pesticides in Mandsaur district. From a small shop to the synonym of branded painting
              solutions - serving 3 generations with quality and trust.
            </Typography>
          </Motion.div>
        )}
        {c.lines.map((l) => (
          <Motion.div variants={lineV} key={l}>
            <Typography
              sx={{
                fontSize: { xs: '0.92rem', md: '1.08rem' },
                fontWeight: 500,
                color: light ? 'rgba(255,255,255,0.85)' : '#1e293b',
                py: { xs: 0.4, md: 0.8 },
                borderTop: light ? 'none' : '1px solid rgba(15,23,42,0.14)',
              }}
            >
              {l}
            </Typography>
          </Motion.div>
        ))}
        {c.swatches && (
          <Motion.div variants={lineV}>
            <Swatches palette={palette} onPick={onPick} light={light} />
          </Motion.div>
        )}
        {(c.hero || c.cta) && (
          <Motion.div variants={lineV}>
            <Box sx={{ display: 'flex', gap: { xs: 1, md: 1.5 }, mt: { xs: 2, md: 3 }, flexWrap: mobile ? 'nowrap' : 'wrap' }}>
              <Button component={Link} to="/products" variant="contained" size={mobile ? 'medium' : 'large'} sx={{ backgroundColor: '#f97316', fontWeight: 800, px: mobile ? 2.2 : 3.5, whiteSpace: 'nowrap', borderRadius: 99, '&:hover': { backgroundColor: '#ea580c' } }}>
                Our products
              </Button>
              <Button
                component={Link}
                to="/contact"
                variant="outlined"
                size={mobile ? 'medium' : 'large'}
                sx={{
                  whiteSpace: 'nowrap',
                  color: light ? '#fff' : '#0f172a',
                  borderColor: light ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.5)',
                  fontWeight: 800,
                  px: mobile ? 2.2 : 3.5,
                  borderRadius: 99,
                  transition: 'all .8s ease',
                  '&:hover': { borderColor: light ? '#fff' : '#0f172a', backgroundColor: light ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.06)' },
                }}
              >
                {c.cta ? 'Get a free quote' : 'Contact us'}
              </Button>
            </Box>
          </Motion.div>
        )}
      </Motion.div>
    </Box>
  )
}

// The landing scene: the blueprint draws and the house rises on load, then
// scrolling carries it through waterproofing, plumbing and paint. The pointer
// adds depth, and visitors can repaint the house from the swatches.
const BuildSequence = () => {
  const reduce = useReducedMotion()
  const mobile = !useMediaQuery('(min-width:900px)')
  const sectionRef = useRef(null)
  const canvasRef = useRef(null)
  const [active, setActive] = useState(0)
  const [palette, setPalette] = useState(0)
  const [navH, setNavH] = useState(64)
  const paintRef = useRef({ colors: PALETTES[0], prev: null, wipeStart: 0 })

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  // story progress, eased toward the scroll position at a capped speed
  const story = useMotionValue(0)
  const intro = useMotionValue(reduce ? 1 : 0)
  const railFill = useTransform(story, [0, 1], ['0%', '100%'])
  const hintOpacity = useTransform(scrollYProgress, [0, 0.03], [1, 0])

  // Automatic intro after the loader
  useEffect(() => {
    if (reduce) return
    const ctl = animate(intro, 1, { duration: 3.4, ease: [0.45, 0, 0.25, 1], delay: 0.3 })
    return () => ctl.stop()
  }, [intro, reduce])

  // Pin below the sticky navbar so nothing is hidden behind it
  useEffect(() => {
    const measure = () => setNavH(document.querySelector('header')?.offsetHeight || 64)
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const pickPalette = (i) => {
    if (i === palette) return
    paintRef.current = { colors: PALETTES[i], prev: paintRef.current.colors, wipeStart: performance.now() }
    setPalette(i)
  }

  const jumpTo = (i) => {
    const el = sectionRef.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const range = el.offsetHeight - window.innerHeight
    const target = i === 0 ? 0 : (CHAPTERS[i].from + 0.02 - INTRO_END) / (1 - INTRO_END)
    scrollToTarget(top + range * target, { offset: 0 })
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let w = 0
    let h = 0
    let frame
    let visible = true
    let lastActive = -2
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const onMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    if (!reduce) window.addEventListener('pointermove', onMove)

    const start = performance.now()
    let last = start
    let s = scrollYProgress.get()
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      // Follow the scroll gently but never faster than MAX_SPEED, so a hard
      // flick plays the story at a steady pace instead of fast-forwarding.
      const target = scrollYProgress.get()
      const diff = target - s
      const step = Math.sign(diff) * Math.min(Math.abs(diff) * FOLLOW * dt, MAX_SPEED * dt)
      s = Math.abs(diff) < 0.0002 ? target : s + step
      story.set(s)
      if (visible) {
        const i0 = intro.get() * INTRO_END
        const p = reduce ? 1 : s <= 0.0005 ? i0 : Math.max(i0, INTRO_END + s * (1 - INTRO_END))
        pointer.sx += (pointer.x - pointer.sx) * 0.06
        pointer.sy += (pointer.y - pointer.sy) * 0.06
        const pr = paintRef.current
        const wipe = pr.prev ? Math.min(1, (now - pr.wipeStart) / 1100) : 1
        drawScene(ctx, w, h, p, (now - start) / 1000, mobile, { mx: pointer.sx, my: pointer.sy, colors: pr.colors, prev: pr.prev, wipe })
        const a = CHAPTERS.findIndex((c) => p >= c.from && p < c.to)
        if (a !== lastActive) {
          lastActive = a
          setActive(a)
        }
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      io.disconnect()
    }
  }, [scrollYProgress, story, intro, mobile, reduce])

  const stageH = `calc(100svh - ${navH}px)`

  if (reduce) {
    return (
      <Box ref={sectionRef} component="section" aria-label="Parakh Brothers" sx={{ position: 'relative', height: stageH }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
        <Chapter c={CHAPTERS[5]} active mobile={mobile} palette={palette} onPick={pickPalette} />
      </Box>
    )
  }

  return (
    <Box ref={sectionRef} component="section" aria-label="Parakh Brothers" sx={{ position: 'relative', height: { xs: '520vh', md: '600vh' }, backgroundColor: '#eaf2fb' }}>
      <Box sx={{ position: 'sticky', top: navH, height: stageH, overflow: 'hidden' }}>
        <canvas ref={canvasRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />

        {CHAPTERS.map((c, i) => (
          <Chapter key={c.eyebrow} c={c} active={active === i} mobile={mobile} palette={palette} onPick={pickPalette} />
        ))}

        {/* clickable chapter rail */}
        {!mobile && (
          <Box component="nav" aria-label="Story chapters" sx={{ position: 'absolute', right: 24, top: '50%', transform: 'translateY(-50%)', zIndex: 4, display: 'flex', gap: 1.5 }}>
            <Box sx={{ position: 'relative', width: 2, backgroundColor: 'rgba(15,23,42,0.15)', borderRadius: 2 }}>
              <Motion.div style={{ height: railFill, width: 2, borderRadius: 2, background: 'linear-gradient(#f97316, #eab308, #22c55e, #0ea5e9, #a855f7)' }} />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6 }}>
              {RAIL.map((r, i) => {
                const onDark = active === 5
                return (
                  <Box
                    key={r}
                    component="button"
                    type="button"
                    onClick={() => jumpTo(i)}
                    sx={{
                      textAlign: 'left',
                      background: 'none',
                      border: 0,
                      cursor: 'pointer',
                      py: 0.5,
                      px: 0,
                      fontFamily: 'inherit',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                      transition: 'all .35s ease',
                      color: active === i ? '#f97316' : onDark ? 'rgba(255,255,255,0.6)' : 'rgba(15,23,42,0.45)',
                      transform: active === i ? 'translateX(5px)' : 'none',
                      '&:hover': { color: '#f97316', transform: 'translateX(5px)' },
                    }}
                  >
                    {String(i).padStart(2, '0')} {r}
                  </Box>
                )
              })}
            </Box>
          </Box>
        )}

        {/* scroll hint */}
        <Motion.div style={{ opacity: hintOpacity, position: 'absolute', left: '50%', bottom: mobile ? 18 : 26, x: '-50%', zIndex: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
            <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#0f172a', textShadow: '0 1px 8px rgba(255,255,255,0.7)' }}>
              Scroll to explore
            </Typography>
            <Box
              sx={{
                width: 24,
                height: 38,
                borderRadius: 12,
                border: '2px solid rgba(15,23,42,0.75)',
                position: 'relative',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  left: '50%',
                  top: 7,
                  width: 4,
                  height: 8,
                  ml: '-2px',
                  borderRadius: 2,
                  backgroundColor: '#0f172a',
                  animation: 'pbWheel 1.6s ease-in-out infinite',
                },
                '@keyframes pbWheel': { '0%': { transform: 'translateY(0)', opacity: 1 }, '100%': { transform: 'translateY(13px)', opacity: 0 } },
              }}
            />
          </Box>
        </Motion.div>
      </Box>
    </Box>
  )
}

export default BuildSequence
