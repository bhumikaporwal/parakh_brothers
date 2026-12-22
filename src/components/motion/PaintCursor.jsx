import { useEffect, useState } from 'react'
import { motion as Motion, useMotionValue, useSpring } from 'framer-motion'

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899']

// A soft blob of paint that trails the mouse and changes colour on each click.
// Only on devices with a real mouse; the normal cursor stays visible.
const PaintCursor = () => {
  const [enabled, setEnabled] = useState(false)
  const [color, setColor] = useState(0)
  const [hovering, setHovering] = useState(false)
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 260, damping: 28, mass: 0.5 })
  const sy = useSpring(y, { stiffness: 260, damping: 28, mass: 0.5 })

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || calm) return
    setEnabled(true)
    const move = (e) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setHovering(!!e.target.closest('a, button, [role="button"]'))
    }
    const click = () => setColor((c) => (c + 1) % COLORS.length)
    window.addEventListener('mousemove', move)
    window.addEventListener('mousedown', click)
    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mousedown', click)
    }
  }, [x, y])

  if (!enabled) return null

  return (
    <Motion.div
      aria-hidden="true"
      animate={{ width: hovering ? 56 : 22, height: hovering ? 56 : 22, backgroundColor: COLORS[color] }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      style={{
        x: sx,
        y: sy,
        translateX: '-50%',
        translateY: '-50%',
        position: 'fixed',
        top: 0,
        left: 0,
        borderRadius: '50%',
        pointerEvents: 'none',
        zIndex: 2100,
        mixBlendMode: 'multiply',
        opacity: 0.55,
      }}
    />
  )
}

export default PaintCursor
