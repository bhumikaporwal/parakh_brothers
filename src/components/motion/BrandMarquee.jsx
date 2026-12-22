import { useRef } from 'react'
import { motion as Motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { Box, Typography } from '@mui/material'

import nerolac from '../../assets/products/kansai-nerolac.jpeg'
import asian from '../../assets/products/asian-paints.jpeg'
import berger from '../../assets/products/berger.jpeg'
import indigo from '../../assets/products/indigo.jpeg'
import rayband from '../../assets/products/rayband.jpeg'
import jk from '../../assets/products/jk-putty.jpeg'
import birla from '../../assets/products/birla.jpeg'
import taparia from '../../assets/products/taparia.jpeg'
import venus from '../../assets/products/venus.jpeg'
import eastman from '../../assets/products/eastman.png'
import mangalam from '../../assets/products/mangalam.png'
import superRods from '../../assets/products/super.jpeg'
import asha from '../../assets/products/asha.png'

const LOGOS = [
  { src: nerolac, name: 'Kansai Nerolac' },
  { src: asian, name: 'Asian Paints' },
  { src: berger, name: 'Berger' },
  { src: indigo, name: 'Indigo Paints' },
  { src: rayband, name: 'Rayband' },
  { src: jk, name: 'JK Wall Putty' },
  { src: birla, name: 'Birla White' },
  { src: taparia, name: 'Taparia' },
  { src: venus, name: 'Venus' },
  { src: eastman, name: 'Eastman' },
  { src: mangalam, name: 'Mangalam' },
  { src: superRods, name: 'Super' },
  { src: asha, name: 'Asha' },
]

const WORDS = ['Paints', 'Putty', 'Tools', 'Welding', 'Chemicals', 'Pesticides', 'Safety', 'Farming']
const WORD_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899']

// Two bands: giant category words that slide sideways as you scroll, and an
// endless ticker of the brands we stock.
const BrandMarquee = () => {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const x = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['5%', '-35%'])

  const words = [...WORDS, ...WORDS]

  return (
    <Box ref={ref} component="section" aria-label="Brands we stock" sx={{ py: { xs: 5, md: 8 }, overflow: 'hidden', backgroundColor: '#0f172a', position: 'relative' }}>
      <Motion.div style={{ x, display: 'flex', gap: '3vw', whiteSpace: 'nowrap', willChange: 'transform' }}>
        {words.map((w, i) => (
          <Typography
            key={i}
            component="span"
            sx={{
              fontSize: { xs: '3.2rem', md: '7rem' },
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: '-0.03em',
              textTransform: 'uppercase',
              color: i % 2 ? 'transparent' : WORD_COLORS[i % WORD_COLORS.length],
              WebkitTextStroke: i % 2 ? `2px ${WORD_COLORS[i % WORD_COLORS.length]}` : 'none',
              m: 0,
            }}
          >
            {w}
            <Box component="span" sx={{ color: 'rgba(255,255,255,0.35)', WebkitTextStroke: 0, mx: '1.5vw' }}>✦</Box>
          </Typography>
        ))}
      </Motion.div>

      <Box
        sx={{
          mt: { xs: 4, md: 6 },
          maskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)',
          '&:hover .pb-ticker': { animationPlayState: 'paused' },
          '@keyframes pbTicker': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
          '@media (prefers-reduced-motion: reduce)': { '& .pb-ticker': { animation: 'none' } },
        }}
      >
        <Box className="pb-ticker" sx={{ display: 'flex', width: 'max-content', animation: 'pbTicker 40s linear infinite' }}>
          {[...LOGOS, ...LOGOS].map((logo, i) => (
            <Box
              key={i}
              sx={{
                flex: '0 0 auto',
                mx: { xs: 1, md: 1.5 },
                width: { xs: 110, md: 150 },
                height: { xs: 64, md: 84 },
                borderRadius: 3,
                backgroundColor: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 1.5,
                transition: 'transform 0.3s ease',
                '&:hover': { transform: 'translateY(-4px) rotate(-2deg)' },
              }}
            >
              <Box component="img" src={logo.src} alt={i < LOGOS.length ? logo.name : ''} aria-hidden={i >= LOGOS.length} loading="lazy" sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  )
}

export default BrandMarquee
