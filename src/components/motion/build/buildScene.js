// Draws one frame of the "finish your home" scroll story onto a 2D canvas.
// p = scroll progress 0..1, t = time in seconds (for water flow, sway).
// Pure drawing code: no React, so frames can be rendered for any progress.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (p, a, b) => clamp((p - a) / (b - a))
const easeOut = (t) => 1 - Math.pow(1 - t, 3)
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const backOut = (t) => {
  const c1 = 1.5
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const lerp = (a, b, t) => a + (b - a) * t

const hexCache = {}
const rgb = (h) => {
  if (!hexCache[h]) {
    const n = parseInt(h.slice(1), 16)
    hexCache[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  return hexCache[h]
}
const mix = (c1, c2, t) => {
  const a = rgb(c1)
  const b = rgb(c2)
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`
}

// Deterministic pseudo-random so bricks and stars don't flicker between frames
const rand = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

// ---------------------------------------------------------------- geometry
// Local coordinates: ground line at y = 0, house centred on x = 0, up is -y.
const GF = { x: -350, y: -220, w: 700, h: 220 }
const FF = { x: -290, y: -440, w: 580, h: 204 }
const SLAB = { x: -372, y: -236, w: 744, h: 16 }
const ROOF = { x: -312, y: -456, w: 624, h: 16 }

const GF_OPEN = [
  { x: -55, y: -170, w: 110, h: 170, door: true },
  { x: -290, y: -165, w: 140, h: 95 },
  { x: 150, y: -165, w: 140, h: 95 },
]
const FF_OPEN = [
  { x: -235, y: -395, w: 140, h: 100 },
  { x: 50, y: -410, w: 150, h: 174, door: true },
]


// Plumbing lines (polylines in local coords)
const PIPES = [
  { kind: 'cold', pts: [[190, -462], [190, -322], [-250, -322], [-250, -262]] },
  { kind: 'cold', pts: [[190, -322], [190, -122], [-300, -122], [-300, -62]] },
  { kind: 'hot', pts: [[55, -366], [55, -342], [-228, -342], [-228, -262]] },
  { kind: 'drain', pts: [[-262, -246], [-326, -246], [-326, 14], [-440, 14], [-440, 22]] },
]
const polyLength = (pts) => {
  let L = 0
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return L
}
PIPES.forEach((pp) => (pp.len = polyLength(pp.pts)))

function strokePartial(ctx, pts, t) {
  const total = polyLength(pts) * t
  let acc = 0
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const L = Math.hypot(x1 - x0, y1 - y0)
    if (acc + L >= total) {
      const k = (total - acc) / L
      ctx.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)
      break
    }
    ctx.lineTo(x1, y1)
    acc += L
  }
  ctx.stroke()
}

const rectPath = (r) => [[r.x, r.y + r.h], [r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]
const BLUEPRINT = [
  [[-420, 0], [420, 0]],
  rectPath(GF),
  rectPath(FF),
  rectPath(ROOF),
  ...GF_OPEN.map(rectPath),
  ...FF_OPEN.map(rectPath),
  [[150, -456], [150, -530], [230, -530], [230, -456]],
]

const SKYLINE = Array.from({ length: 14 }, (_, i) => ({
  x: i / 13,
  w: 0.05 + rand(i + 40) * 0.06,
  h: 0.08 + rand(i + 70) * 0.16,
}))
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: rand(i + 500), y: rand(i + 900) * 0.55, r: 0.6 + rand(i + 1300) * 1.3 }))

// Camera: horizontal offset (fraction of width) and zoom over the story
// Camera: horizontal offset (fraction of width) and zoom over the story
const CAMERA = [
  { p: 0.0, x: 0.21, z: 0.9 },
  { p: 0.095, x: 0.21, z: 0.96 },
  { p: 0.155, x: -0.21, z: 1 },
  { p: 0.33, x: -0.21, z: 1 },
  { p: 0.38, x: 0.21, z: 1.08 },
  { p: 0.54, x: 0.21, z: 1.08 },
  { p: 0.59, x: -0.21, z: 1.08 },
  { p: 0.71, x: -0.21, z: 1.08 },
  { p: 0.76, x: 0.21, z: 1 },
  { p: 0.87, x: 0.21, z: 1 },
  { p: 0.92, x: -0.21, z: 0.98 },
  { p: 1.0, x: -0.21, z: 0.98 },
]
function camera(p) {
  for (let i = 1; i < CAMERA.length; i++) {
    const a = CAMERA[i - 1]
    const b = CAMERA[i]
    if (p <= b.p) {
      const k = 0.5 - 0.5 * Math.cos(Math.PI * seg(p, a.p, b.p))
      return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k) }
    }
  }
  return CAMERA[CAMERA.length - 1]
}

// opts: { mx, my } smoothed pointer (-1..1) for parallax,
//       { colors, prev, wipe } exterior palette and repaint progress
export function drawScene(ctx, w, h, p, t = 0, mobile = false, opts = {}) {
  const mx = opts.mx || 0
  const my = opts.my || 0
  const blue = 1 - seg(p, 0.035, 0.075) // blueprint amount
  const dusk = seg(p, 0.88, 0.98)
  const groundY = mobile ? h * 0.86 : h * 0.8
  const S = mobile ? w / 860 : Math.min((w * 0.5) / 760, h / 960)
  const cam = camera(p)
  const cx = w / 2 + (mobile ? 0 : cam.x * w)
  const Z = S * (mobile ? lerp(1, cam.z, 0.6) : cam.z)

  // ---- sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY)
  sky.addColorStop(0, mix('#8ec5f5', '#1c1f4c', dusk))
  sky.addColorStop(0.65, mix('#d6ebfb', '#a2477a', dusk))
  sky.addColorStop(1, mix('#fff3df', '#f7a04b', dusk))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // stars
  const starA = seg(p, 0.93, 1)
  if (starA > 0) {
    ctx.fillStyle = `rgba(255,255,255,${starA * 0.8})`
    STARS.forEach((s, i) => {
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i)
      ctx.globalAlpha = starA * tw
      ctx.beginPath()
      ctx.arc(s.x * w, s.y * groundY, s.r, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.globalAlpha = 1
  }

  // sun
  const sunX = mobile ? w * 0.86 : lerp(w * 0.78, w * 0.9, dusk) - cam.x * w * 0.1 - mx * 8
  const sunY = lerp(mobile ? h * 0.47 : h * 0.2, groundY - 10, easeInOut(dusk))
  const sunR = mobile ? 18 : Math.max(28, h * 0.05)
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 5)
  glow.addColorStop(0, mix('#fff7d1', '#ffb347', dusk) .replace('rgb', 'rgba').replace(')', ',0.55)'))
  glow.addColorStop(1, 'rgba(255,200,120,0)')
  ctx.fillStyle = glow
  ctx.fillRect(sunX - sunR * 5, sunY - sunR * 5, sunR * 10, sunR * 10)
  ctx.fillStyle = mix('#fff1b8', '#ff8a3d', dusk)
  ctx.beginPath()
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2)
  ctx.fill()

  drawClouds(ctx, w, h, p, t, mobile)

  // distant town, slight parallax against the camera
  const town = mix('#b9d1e6', '#2a2c5c', dusk)
  SKYLINE.forEach((b, i) => {
    const bx = (b.x * 1.2 - 0.1) * w - cam.x * w * 0.25 - mx * 22
    const bw = b.w * w
    const bh = b.h * h
    ctx.fillStyle = town
    ctx.fillRect(bx, groundY - bh, bw, bh)
    if (dusk > 0.3) {
      ctx.fillStyle = `rgba(255,210,120,${(dusk - 0.3) * 0.9})`
      for (let k = 0; k < 4; k++) {
        if (rand(i * 10 + k) > 0.55) ctx.fillRect(bx + bw * (0.2 + 0.2 * k), groundY - bh * (0.3 + 0.15 * (k % 3)), 4, 5)
      }
    }
  })

  // ground band
  ctx.fillStyle = mix('#8a6a4a', '#3a2a24', dusk)
  ctx.fillRect(0, groundY, w, h - groundY)
  const grassA = seg(p, 0.88, 0.93)
  ctx.fillStyle = mix('#c79b6b', '#4b3a2e', dusk)
  ctx.fillRect(0, groundY, w, 6)
  if (grassA > 0) {
    ctx.fillStyle = mix('#6fa84b', '#2f4f2a', dusk)
    ctx.globalAlpha = grassA
    ctx.fillRect(0, groundY, w, 10 * S + 4)
    ctx.globalAlpha = 1
  }

  // ---------------- local space
  ctx.save()
  ctx.translate(cx + mx * 26, groundY + my * 6)
  ctx.scale(Z, Z)

  // the front walls go see-through for the plumbing and the interiors
  const xray = seg(p, 0.37, 0.4) * (1 - seg(p, 0.52, 0.555))
  const cut = seg(p, 0.555, 0.585) * (1 - seg(p, 0.72, 0.745))
  const frontA = 1 - Math.max(0.7 * xray, 0.9 * cut)

  drawRooms(ctx, p, t, cut)
  drawShell(ctx, p, frontA)
  drawInteriors(ctx, p, dusk, frontA)
  drawDamp(ctx, p, frontA)
  drawWaterproofing(ctx, p, t, frontA)
  drawTank(ctx, p)
  drawPlumbing(ctx, p, t)
  drawPaint(ctx, p, t, opts)
  drawFinish(ctx, p, t, dusk)
  drawScaffold(ctx, p, 1)
  drawRain(ctx, p, t)

  // blueprint outline, drawn at the start and lingering as a guide
  const bpDraw = easeInOut(seg(p, 0.0, 0.035))
  const bpA = 1 - seg(p, 0.1, 0.18)
  if (bpA > 0 && bpDraw > 0) {
    ctx.save()
    ctx.strokeStyle = '#1d4ed8'
    ctx.globalAlpha = bpA * (0.35 + 0.6 * blue)
    ctx.lineWidth = 2 / Z
    ctx.setLineDash([10 / Z, 7 / Z])
    BLUEPRINT.forEach((pts) => strokePartial(ctx, pts, bpDraw))
    ctx.setLineDash([])
    ctx.restore()
  }
  ctx.restore()

  // ---- blueprint paper over everything at the start
  if (blue > 0) {
    ctx.save()
    ctx.globalAlpha = blue * 0.97
    ctx.fillStyle = '#eaf2fb'
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = blue * 0.12
    ctx.strokeStyle = '#2563eb'
    ctx.lineWidth = 1
    const g = 32
    ctx.beginPath()
    for (let x = (cx % g); x < w; x += g) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
    }
    for (let y = (groundY % g); y < h; y += g) {
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
    }
    ctx.stroke()
    ctx.restore()
    // redraw the outline on top of the paper
    ctx.save()
    ctx.translate(cx + mx * 26, groundY + my * 6)
    ctx.scale(Z, Z)
    ctx.strokeStyle = '#1d4ed8'
    ctx.globalAlpha = blue
    ctx.lineWidth = 2 / Z
    ctx.setLineDash([10 / Z, 7 / Z])
    BLUEPRINT.forEach((pts) => strokePartial(ctx, pts, bpDraw))
    ctx.setLineDash([])
    const dimA = seg(p, 0.02, 0.035)
    if (dimA > 0) {
      ctx.globalAlpha = blue * dimA
      ctx.lineWidth = 1.5 / Z
      ctx.beginPath()
      ctx.moveTo(-350, 50)
      ctx.lineTo(350, 50)
      ctx.moveTo(-350, 40)
      ctx.lineTo(-350, 60)
      ctx.moveTo(350, 40)
      ctx.lineTo(350, 60)
      ctx.moveTo(-400, 0)
      ctx.lineTo(-400, -456)
      ctx.moveTo(-410, 0)
      ctx.lineTo(-390, 0)
      ctx.moveTo(-410, -456)
      ctx.lineTo(-390, -456)
      ctx.stroke()
      ctx.fillStyle = '#1e3a8a'
      ctx.font = '600 18px Roboto, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('12.0 m', 0, 82)
      ctx.save()
      ctx.translate(-424, -228)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText('8.5 m', 0, 0)
      ctx.restore()
    }
    ctx.restore()
  }

  // ---- dusk warmth
  if (dusk > 0) {
    const v = ctx.createRadialGradient(w / 2, h * 0.5, h * 0.2, w / 2, h * 0.5, h)
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, `rgba(10,8,30,${dusk * 0.45})`)
    ctx.fillStyle = v
    ctx.fillRect(0, 0, w, h)
  }
}

// ------------------------------------------------------------- pieces
const SHELL = '#d3cdc2'
const SHELL_DARK = '#b5afa5'

// The finished structure rises out of the blueprint (no construction shown)
function drawShell(ctx, p, frontA) {
  const k = easeOut(seg(p, 0.04, 0.088))
  if (k <= 0) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(-500, -480 * k - 10, 1000, 480 * k + 30)
  ctx.clip()
  ctx.globalAlpha = frontA
  // plinth
  ctx.fillStyle = SHELL_DARK
  ctx.fillRect(GF.x - 14, -10, GF.w + 28, 10)
  ctx.fillStyle = SHELL
  ctx.fillRect(GF.x, GF.y, GF.w, GF.h - 10)
  ctx.fillRect(FF.x, FF.y, FF.w, FF.h)
  ctx.fillStyle = SHELL_DARK
  ctx.fillRect(SLAB.x, SLAB.y, SLAB.w, SLAB.h)
  ctx.fillRect(ROOF.x, ROOF.y, ROOF.w, ROOF.h)
  ctx.fillRect(ROOF.x, ROOF.y - 20, ROOF.w, 20)
  // leading edge glow while it rises
  if (k < 1) {
    ctx.globalAlpha = (1 - k) * 0.8
    ctx.fillStyle = '#93c5fd'
    ctx.fillRect(-400, -480 * k - 4, 800, 4)
  }
  ctx.restore()
}

const DAMP = [
  { x: -250, y: -120, r: 46 },
  { x: 230, y: -60, r: 38 },
  { x: -150, y: -330, r: 40 },
  { x: 200, y: -420, r: 34 },
  { x: -300, y: -40, r: 30 },
]
function drawDamp(ctx, p, frontA) {
  const a = seg(p, 0.16, 0.2) * (1 - seg(p, 0.25, 0.3)) * frontA
  if (a <= 0) return
  ctx.save()
  DAMP.forEach((d, i) => {
    const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r)
    g.addColorStop(0, `rgba(84,68,48,${0.65 * a})`)
    g.addColorStop(0.7, `rgba(84,68,48,${0.38 * a})`)
    g.addColorStop(1, 'rgba(92,78,58,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(d.x, d.y, d.r * (1 + rand(i) * 0.4), d.r * 0.8, rand(i + 3), 0, Math.PI * 2)
    ctx.fill()
    // a drip streak under each patch
    ctx.fillStyle = `rgba(92,78,58,${0.22 * a})`
    ctx.fillRect(d.x - 2, d.y, 4, d.r * 1.3)
  })
  ctx.restore()
}

const COAT = '#2f7fd1'
function drawWaterproofing(ctx, p, t, frontA) {
  const roof = easeInOut(seg(p, 0.2, 0.25))
  const walls = easeInOut(seg(p, 0.24, 0.3))
  const wallFade = 1 - seg(p, 0.31, 0.35)
  const roofKeep = 1 - seg(p, 0.865, 0.885) // covered by the final roof band
  ctx.save()
  // terrace membrane, applied left to right
  if (roof > 0 && roofKeep > 0) {
    ctx.globalAlpha = roofKeep
    ctx.fillStyle = COAT
    ctx.fillRect(ROOF.x, ROOF.y - 26, ROOF.w * roof, 8)
    if (roof < 1) {
      // applicator brush
      const bx = ROOF.x + ROOF.w * roof
      ctx.fillStyle = '#1f2937'
      ctx.fillRect(bx - 3, ROOF.y - 70, 5, 46)
      ctx.fillStyle = COAT
      ctx.fillRect(bx - 16, ROOF.y - 30, 32, 10)
    }
  }
  // wall coat, sweeping down with a bright wet edge
  if (walls > 0 && wallFade > 0) {
    const top = ROOF.y - 20
    const front = top + (0 - top) * walls
    ctx.globalAlpha = wallFade * frontA
    ctx.beginPath()
    ctx.rect(FF.x, top, FF.w, FF.y + FF.h - top)
    ctx.rect(GF.x, GF.y - 16, GF.w, GF.h + 16)
    ctx.clip()
    ctx.fillStyle = 'rgba(47,127,209,0.32)'
    ctx.fillRect(-400, top, 800, front - top)
    if (walls < 1) {
      const g = ctx.createLinearGradient(0, front - 30, 0, front)
      g.addColorStop(0, 'rgba(191,219,254,0)')
      g.addColorStop(1, 'rgba(191,219,254,0.95)')
      ctx.fillStyle = g
      ctx.fillRect(-400, front - 30, 800, 30)
    }
    // sheen sweeping across once sealed
    const sheen = seg(p, 0.3, 0.34)
    if (sheen > 0 && sheen < 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      const sx = -500 + sheen * 1000
      ctx.beginPath()
      ctx.moveTo(sx, top)
      ctx.lineTo(sx + 60, top)
      ctx.lineTo(sx - 140, 0)
      ctx.lineTo(sx - 200, 0)
      ctx.fill()
    }
  }
  ctx.restore()
}

const DROPS = Array.from({ length: 140 }, (_, i) => ({ x: rand(i + 2000) * 1500 - 750, o: rand(i + 3000), s: 0.8 + rand(i + 4000) * 0.4 }))
function drawRain(ctx, p, t) {
  const a = seg(p, 0.15, 0.18) * (1 - seg(p, 0.33, 0.36))
  if (a <= 0) return
  const sealed = seg(p, 0.29, 0.31)
  ctx.save()
  ctx.strokeStyle = `rgba(232,241,252,${0.75 * a})`
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.beginPath()
  DROPS.forEach((d) => {
    const y = ((t * 700 * d.s + d.o * 900) % 900) - 860
    const x = d.x + (y + 860) * 0.12
    // on the roof the drops stop at the terrace
    const onRoof = x > ROOF.x && x < ROOF.x + ROOF.w
    const floor = onRoof ? ROOF.y - 26 : 0
    if (y > floor) return
    ctx.moveTo(x, y)
    ctx.lineTo(x + 3, y + 22)
  })
  ctx.stroke()
  // once sealed, drops bead and splash off the terrace
  if (sealed > 0) {
    ctx.strokeStyle = `rgba(186,220,250,${0.9 * a * sealed})`
    ctx.lineWidth = 1.6
    for (let i = 0; i < 14; i++) {
      const ph = (t * 1.8 + rand(i + 50)) % 1
      const x = ROOF.x + 20 + rand(i + 70) * (ROOF.w - 40)
      const y = ROOF.y - 26
      const r = 4 + ph * 14
      ctx.globalAlpha = 1 - ph
      ctx.beginPath()
      ctx.arc(x, y, r, Math.PI * 1.1, Math.PI * 1.9)
      ctx.stroke()
    }
    // water running off the edges into the drain line
    ctx.globalAlpha = sealed
    ctx.strokeStyle = `rgba(148,184,219,${0.8 * a})`
    ctx.lineWidth = 3
    ctx.setLineDash([8, 10])
    ctx.lineDashOffset = -t * 120
    ctx.beginPath()
    ctx.moveTo(ROOF.x - 4, ROOF.y - 20)
    ctx.lineTo(ROOF.x - 4, 0)
    ctx.moveTo(ROOF.x + ROOF.w + 4, ROOF.y - 20)
    ctx.lineTo(ROOF.x + ROOF.w + 4, 0)
    ctx.stroke()
  }
  ctx.restore()
}

function drawClouds(ctx, w, h, p, t, mobile) {
  const a = seg(p, 0.14, 0.18) * (1 - seg(p, 0.34, 0.38))
  if (a <= 0) return
  ctx.save()
  // overcast tint
  ctx.fillStyle = `rgba(71,85,105,${0.32 * a})`
  ctx.fillRect(0, 0, w, h)
  const n = mobile ? 4 : 6
  for (let i = 0; i < n; i++) {
    const cxp = ((rand(i + 10) + t * 0.01 * (1 + i * 0.2)) % 1.2) - 0.1
    const x = cxp * w
    const y = mobile ? h * 0.42 + rand(i + 20) * h * 0.04 : h * 0.12 + rand(i + 20) * h * 0.12
    const r = mobile ? 16 + rand(i + 30) * 10 : 46 + rand(i + 30) * 30
    ctx.fillStyle = `rgba(100,116,139,${0.85 * a})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.arc(x + r * 0.9, y + r * 0.2, r * 0.8, 0, Math.PI * 2)
    ctx.arc(x - r * 0.9, y + r * 0.25, r * 0.7, 0, Math.PI * 2)
    ctx.arc(x + r * 0.2, y - r * 0.5, r * 0.75, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// Rooms seen through the cut-away front, each painted a different colour
const ROOMS = [
  { x: -338, y: -208, w: 330, h: 198, color: '#e8b29c', furn: 'sofa' },
  { x: 8, y: -208, w: 330, h: 198, color: '#b3cfa4', furn: 'kitchen' },
  { x: -278, y: -428, w: 270, h: 192, color: '#a6bde3', furn: 'bed' },
  { x: 8, y: -428, w: 270, h: 192, color: '#f0cf86', furn: 'desk' },
]
function drawRooms(ctx, p, t, cut) {
  if (cut <= 0) return
  ctx.save()
  ctx.globalAlpha = cut
  // inner structure
  ctx.fillStyle = '#8f8a82'
  ctx.fillRect(GF.x, GF.y, GF.w, GF.h)
  ctx.fillRect(FF.x, FF.y, FF.w, FF.h)
  ROOMS.forEach((r, i) => {
    const area = { x: r.x, y: r.y, w: r.w, h: r.h - 14 }
    ctx.fillStyle = '#efebe4'
    ctx.fillRect(r.x, r.y, r.w, r.h)
    const k = seg(p, 0.585 + i * 0.03, 0.585 + i * 0.03 + 0.05)
    const roller = paintArea(ctx, area, k, r.color, t)
    // floor
    ctx.fillStyle = i < 2 ? '#a77a52' : '#c9a27a'
    ctx.fillRect(r.x, r.y + r.h - 14, r.w, 14)
    // ceiling light
    const lx = r.x + r.w / 2
    ctx.fillStyle = '#374151'
    ctx.fillRect(lx - 1, r.y, 2, 22)
    ctx.fillStyle = '#fde68a'
    ctx.beginPath()
    ctx.arc(lx, r.y + 26, 7, 0, Math.PI * 2)
    ctx.fill()
    drawFurniture(ctx, r)
    if (k > 0 && k < 1) drawRoller(ctx, roller, r.color)
  })
  ctx.restore()
}

function drawFurniture(ctx, r) {
  const fy = r.y + r.h - 14
  ctx.save()
  if (r.furn === 'sofa') {
    ctx.fillStyle = '#4b5563'
    ctx.beginPath()
    ctx.roundRect(r.x + 60, fy - 54, 150, 54, 10)
    ctx.fill()
    ctx.fillStyle = '#6b7280'
    ctx.fillRect(r.x + 72, fy - 38, 126, 22)
    // frame on the wall + lamp
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(r.x + 96, r.y + 54, 78, 50)
    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(r.x + 104, r.y + 62, 62, 34)
    ctx.fillStyle = '#374151'
    ctx.fillRect(r.x + 250, fy - 90, 4, 90)
    ctx.fillStyle = '#fef3c7'
    ctx.beginPath()
    ctx.moveTo(r.x + 236, fy - 90)
    ctx.lineTo(r.x + 268, fy - 90)
    ctx.lineTo(r.x + 260, fy - 118)
    ctx.lineTo(r.x + 244, fy - 118)
    ctx.fill()
  } else if (r.furn === 'kitchen') {
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(r.x + 30, fy - 70, 240, 70)
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(r.x + 26, fy - 76, 248, 8)
    ctx.fillStyle = '#cbd5e1'
    for (let i = 0; i < 4; i++) ctx.fillRect(r.x + 40 + i * 58, fy - 60, 50, 52)
    // tap over the sink
    ctx.fillStyle = '#94a3b8'
    ctx.fillRect(r.x + 150, fy - 100, 5, 24)
    ctx.fillRect(r.x + 150, fy - 100, 22, 5)
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(r.x + 50, r.y + 40, 200, 40)
  } else if (r.furn === 'bed') {
    ctx.fillStyle = '#7c4a2d'
    ctx.fillRect(r.x + 40, fy - 70, 12, 70)
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(r.x + 50, fy - 40, 170, 26)
    ctx.fillStyle = '#6366f1'
    ctx.fillRect(r.x + 100, fy - 44, 120, 30)
    ctx.fillStyle = '#7c4a2d'
    ctx.fillRect(r.x + 46, fy - 14, 180, 14)
  } else {
    ctx.fillStyle = '#7c4a2d'
    ctx.fillRect(r.x + 50, fy - 56, 130, 8)
    ctx.fillRect(r.x + 56, fy - 48, 6, 48)
    ctx.fillRect(r.x + 168, fy - 48, 6, 48)
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(r.x + 90, fy - 96, 60, 38)
    ctx.fillStyle = '#3f8f3a'
    ctx.beginPath()
    ctx.arc(r.x + 225, fy - 50, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#b45309'
    ctx.fillRect(r.x + 212, fy - 30, 26, 30)
  }
  ctx.restore()
}

export const PALETTES = [
  { name: 'Terracotta & sand', gf: '#d8673e', ff: '#efd9b0', band: '#1f6f6b' },
  { name: 'Sage & ivory', gf: '#8fa98b', ff: '#f3ecdc', band: '#3f5a43' },
  { name: 'Ocean & white', gf: '#3f7cac', ff: '#eef2f5', band: '#1e3a5f' },
  { name: 'Sunflower & grey', gf: '#e9b949', ff: '#d9dcdf', band: '#4b5563' },
  { name: 'Rose & cream', gf: '#c97b84', ff: '#f5e6d3', band: '#6b2d3c' },
  { name: 'Charcoal & ochre', gf: '#4a4f55', ff: '#e3b35b', band: '#1f2937' },
]

function paintFull(ctx, c) {
  ctx.fillStyle = c.gf
  ctx.fillRect(GF.x, GF.y, GF.w, GF.h - 10)
  ctx.fillStyle = c.ff
  ctx.fillRect(FF.x, FF.y, FF.w, FF.h)
  ctx.fillStyle = c.band
  ctx.fillRect(SLAB.x, SLAB.y, SLAB.w, SLAB.h)
  ctx.fillRect(ROOF.x, ROOF.y - 20, ROOF.w, ROOF.h + 20)
}

function drawPaint(ctx, p, t, opts = {}) {
  const C = opts.colors || PALETTES[0]
  const gf = seg(p, 0.745, 0.81)
  const ff = seg(p, 0.81, 0.865)
  const band = easeOut(seg(p, 0.865, 0.885))
  const r1 = paintArea(ctx, { x: GF.x, y: GF.y, w: GF.w, h: GF.h - 10 }, gf, C.gf, t)
  const r2 = paintArea(ctx, FF, ff, C.ff, t)
  if (band > 0) {
    ctx.fillStyle = C.band
    ctx.fillRect(SLAB.x, SLAB.y, SLAB.w * band, SLAB.h)
    ctx.fillRect(ROOF.x, ROOF.y - 20, ROOF.w * band, ROOF.h + 20)
  }
  // visitor picked a new palette: the old colours are rolled over left to right
  const wipe = opts.wipe ?? 1
  if (opts.prev && wipe < 1 && ff >= 1) {
    const e = easeInOut(wipe)
    const edge = ROOF.x - 20 + (ROOF.w + 80) * e
    ctx.save()
    ctx.beginPath()
    ctx.rect(edge, -600, 800, 700)
    ctx.clip()
    paintFull(ctx, opts.prev)
    ctx.restore()
    const ry = lerp(FF.y + 20, -30, 0.5 + 0.5 * Math.sin(wipe * Math.PI * 7))
    drawRoller(ctx, { x: edge - 25, y: ry, w: 50 }, ry < SLAB.y ? C.ff : C.gf)
  }
  // re-draw the dark openings over the fresh paint until the glass goes in
  const op = 1 - seg(p, 0.875, 0.9)
  if (gf > 0 && op > 0) {
    ctx.fillStyle = '#3b3430'
    ctx.globalAlpha = op
    ;[...GF_OPEN, ...FF_OPEN].forEach((o) => ctx.fillRect(o.x, o.y, o.w, o.h))
    ctx.globalAlpha = 1
  }
  if (gf > 0 && gf < 1) drawRoller(ctx, r1, C.gf)
  if (ff > 0 && ff < 1) drawRoller(ctx, r2, C.ff)
  const r = gf > 0 && gf < 1 ? r1 : ff > 0 && ff < 1 ? r2 : null
  if (r) {
    ctx.fillStyle = gf < 1 ? C.gf : C.ff
    for (let i = 0; i < 5; i++) {
      const ph = (t * 1.3 + i * 0.21) % 1
      ctx.globalAlpha = 1 - ph
      ctx.beginPath()
      ctx.arc(r.x + (rand(i) - 0.5) * 70, r.y + 12 + ph * 50, 2 + rand(i + 9) * 2, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}

function drawTank(ctx, p) {
  const q = seg(p, 0.355, 0.39)
  if (q <= 0) return
  const y = lerp(-260, 0, backOut(q))
  ctx.save()
  ctx.translate(0, y)
  // parapet
  ctx.fillStyle = '#a7a39b'
  ctx.fillRect(-312, -476, 624, 20)
  // tank
  ctx.fillStyle = '#1f2937'
  ctx.beginPath()
  ctx.roundRect(150, -540, 82, 66, 10)
  ctx.fill()
  ctx.fillStyle = '#374151'
  ;[-524, -506, -488].forEach((ry) => ctx.fillRect(150, ry, 82, 4))
  ctx.fillStyle = '#111827'
  ctx.fillRect(176, -548, 30, 10)
  ctx.restore()
}

function drawPlumbing(ctx, p, t) {
  const draw = seg(p, 0.38, 0.47)
  if (draw <= 0) return
  const conceal = 1 - 0.94 * seg(p, 0.52, 0.555)
  const flow = seg(p, 0.43, 0.46) * (1 - seg(p, 0.52, 0.555))
  ctx.save()
  ctx.globalAlpha = conceal
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // geyser
  ctx.fillStyle = '#f8fafc'
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(30, -428, 50, 64, 10)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#ef4444'
  ctx.beginPath()
  ctx.arc(55, -396, 5, 0, Math.PI * 2)
  ctx.fill()
  // manhole chamber
  ctx.fillStyle = '#6b7280'
  ctx.fillRect(-470, 18, 62, 42)
  ctx.fillStyle = '#4b5563'
  ctx.fillRect(-476, 14, 74, 8)

  PIPES.forEach((pp, i) => {
    const k = seg(draw, i * 0.12, i * 0.12 + 0.6)
    if (k <= 0) return
    const wdt = pp.kind === 'drain' ? 12 : 8
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = wdt + 4
    strokePartial(ctx, pp.pts, k)
    ctx.strokeStyle = pp.kind === 'drain' ? '#9ca3af' : pp.kind === 'hot' ? '#f1f5f9' : '#e2e8f0'
    ctx.lineWidth = wdt
    strokePartial(ctx, pp.pts, k)
    if (flow > 0 && k >= 1) {
      ctx.save()
      ctx.globalAlpha = conceal * flow
      ctx.strokeStyle = pp.kind === 'hot' ? '#f97316' : pp.kind === 'drain' ? '#64748b' : '#0ea5e9'
      ctx.lineWidth = wdt * 0.45
      ctx.setLineDash([12, 14])
      ctx.lineDashOffset = -t * (pp.kind === 'drain' ? 40 : 70)
      strokePartial(ctx, pp.pts, 1)
      ctx.restore()
    }
  })
  // taps with falling droplets
  ;[[-250, -262], [-300, -62]].forEach(([x, y], i) => {
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(x - 4, y - 2, 18, 8)
    ctx.fillRect(x + 10, y, 6, 10)
    if (flow > 0) {
      ctx.fillStyle = '#38bdf8'
      for (let d = 0; d < 3; d++) {
        const ph = (t * 1.6 + d / 3 + i * 0.3) % 1
        ctx.globalAlpha = conceal * flow * (1 - ph)
        ctx.beginPath()
        ctx.arc(x + 13, y + 14 + ph * 40, 3, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = conceal
    }
  })
  ctx.restore()
}

const STRIP = 50

function paintArea(ctx, area, q, color, t) {
  if (q <= 0) return null
  const n = Math.ceil(area.w / STRIP)
  const pos = q * n
  const full = Math.floor(pos)
  const frac = pos - full
  ctx.fillStyle = color
  ctx.fillRect(area.x, area.y, Math.min(area.w, full * STRIP), area.h)
  if (full < n) {
    const x = area.x + full * STRIP
    const sw = Math.min(STRIP, area.x + area.w - x)
    // strip painted downwards with a soft wet edge
    const hh = area.h * frac
    ctx.fillRect(x, area.y, sw, hh)
    ctx.beginPath()
    for (let i = 0; i <= 6; i++) {
      const xx = x + (sw * i) / 6
      ctx.lineTo(xx, area.y + hh + Math.sin(i * 2.1 + t * 3) * 3)
    }
    ctx.lineTo(x + sw, area.y + hh - 4)
    ctx.lineTo(x, area.y + hh - 4)
    ctx.fill()
    return { x: x + sw / 2, y: area.y + hh, w: sw }
  }
  return null
}

function drawRoller(ctx, r, color) {
  if (!r) return
  ctx.save()
  ctx.translate(r.x, r.y)
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#374151'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(r.w / 2 + 2, 0)
  ctx.lineTo(r.w / 2 + 10, 0)
  ctx.lineTo(r.w / 2 + 10, 26)
  ctx.lineTo(r.w / 2 - 2, 46)
  ctx.stroke()
  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 9
  ctx.beginPath()
  ctx.moveTo(r.w / 2 - 2, 46)
  ctx.lineTo(r.w / 2 - 14, 110)
  ctx.stroke()
  // roller sleeve
  ctx.fillStyle = color
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(-r.w / 2 - 2, -9, r.w + 4, 18, 8)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawInteriors(ctx, p, dusk, frontA) {
  const gfA = seg(p, 0.045, 0.085)
  const ffA = seg(p, 0.045, 0.085)
  const lit = seg(p, 0.92, 1)
  const fill = (o, a) => {
    a *= frontA
    if (a <= 0) return
    ctx.globalAlpha = a
    ctx.fillStyle = mix('#3b3430', '#2a211c', dusk)
    ctx.fillRect(o.x, o.y, o.w, o.h)
    if (lit > 0) {
      ctx.globalAlpha = a * lit
      const g = ctx.createLinearGradient(0, o.y, 0, o.y + o.h)
      g.addColorStop(0, '#ffd88a')
      g.addColorStop(1, '#f59e0b')
      ctx.fillStyle = g
      ctx.fillRect(o.x, o.y, o.w, o.h)
    }
    ctx.globalAlpha = 1
  }
  GF_OPEN.forEach((o) => fill(o, gfA))
  FF_OPEN.forEach((o) => fill(o, ffA))
}

function drawFinish(ctx, p, t, dusk) {
  const q = easeOut(seg(p, 0.875, 0.915))
  const lit = seg(p, 0.92, 1)
  if (q <= 0) return
  ctx.save()
  ctx.globalAlpha = q
  const glassDay = (o) => {
    const g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h)
    g.addColorStop(0, 'rgba(186,222,255,0.85)')
    g.addColorStop(0.5, 'rgba(120,170,215,0.85)')
    g.addColorStop(1, 'rgba(70,110,160,0.9)')
    return g
  }
  const windows = [GF_OPEN[1], GF_OPEN[2], FF_OPEN[0], FF_OPEN[1]]
  windows.forEach((o) => {
    ctx.globalAlpha = q * (1 - lit)
    ctx.fillStyle = glassDay(o)
    ctx.fillRect(o.x, o.y, o.w, o.h)
    ctx.globalAlpha = q
    // frames
    ctx.strokeStyle = '#2b2b2b'
    ctx.lineWidth = 6
    ctx.strokeRect(o.x, o.y, o.w, o.h)
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(o.x + o.w / 2, o.y)
    ctx.lineTo(o.x + o.w / 2, o.y + o.h)
    if (!o.door) {
      ctx.moveTo(o.x, o.y + o.h * 0.35)
      ctx.lineTo(o.x + o.w, o.y + o.h * 0.35)
    }
    ctx.stroke()
    // sill
    ctx.fillStyle = '#d6d3cd'
    if (!o.door) ctx.fillRect(o.x - 8, o.y + o.h, o.w + 16, 7)
  })
  // reflection sweep across the glass
  const sweep = (t * 0.25) % 1
  if (lit < 0.5) {
    windows.forEach((o) => {
      ctx.save()
      ctx.beginPath()
      ctx.rect(o.x, o.y, o.w, o.h)
      ctx.clip()
      ctx.globalAlpha = q * 0.35 * (1 - lit * 2)
      ctx.fillStyle = '#ffffff'
      const sx = o.x - o.w + sweep * o.w * 3
      ctx.beginPath()
      ctx.moveTo(sx, o.y)
      ctx.lineTo(sx + 24, o.y)
      ctx.lineTo(sx + 24 - o.h * 0.5, o.y + o.h)
      ctx.lineTo(sx - o.h * 0.5, o.y + o.h)
      ctx.fill()
      ctx.restore()
    })
  }
  // porch step
  ctx.fillStyle = '#9ca3af'
  ctx.fillRect(GF_OPEN[0].x - 20, -8, GF_OPEN[0].w + 40, 8)
  // main door
  const d = GF_OPEN[0]
  ctx.globalAlpha = q
  const wood = ctx.createLinearGradient(d.x, 0, d.x + d.w, 0)
  wood.addColorStop(0, '#6b3f22')
  wood.addColorStop(0.5, '#8a5530')
  wood.addColorStop(1, '#5e361c')
  ctx.fillStyle = wood
  ctx.fillRect(d.x + 4, d.y + 4, d.w - 8, d.h - 4)
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'
  ctx.lineWidth = 2
  for (let i = 1; i < 5; i++) {
    ctx.beginPath()
    ctx.moveTo(d.x + 4 + ((d.w - 8) * i) / 5, d.y + 10)
    ctx.lineTo(d.x + 4 + ((d.w - 8) * i) / 5, -6)
    ctx.stroke()
  }
  ctx.fillStyle = '#e5c07b'
  ctx.fillRect(d.x + d.w - 22, -90, 5, 26)
  // balcony glass railing
  const bd = FF_OPEN[1]
  ctx.fillStyle = 'rgba(200,230,255,0.35)'
  ctx.fillRect(bd.x - 30, -236 - 56, bd.w + 60, 56)
  ctx.strokeStyle = '#2b2b2b'
  ctx.lineWidth = 3
  ctx.strokeRect(bd.x - 30, -236 - 56, bd.w + 60, 56)
  // wall lamps
  ;[d.x - 22, d.x + d.w + 14].forEach((x) => {
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(x, -150, 8, 18)
    if (lit > 0) {
      const g = ctx.createRadialGradient(x + 4, -140, 0, x + 4, -140, 70)
      g.addColorStop(0, `rgba(255,214,140,${0.75 * lit})`)
      g.addColorStop(1, 'rgba(255,214,140,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - 66, -210, 140, 140)
    }
  })
  // plants
  const pl = backOut(seg(p, 0.9, 0.94))
  if (pl > 0) {
    ;[[-120, 0], [120, 0], [-330, 0], [330, 0]].forEach(([x, y], i) => {
      const s = pl * (i < 2 ? 1 : 1.3)
      ctx.fillStyle = '#7c4a2d'
      ctx.fillRect(x - 14 * s, y - 24 * s, 28 * s, 24 * s)
      ctx.fillStyle = mix('#3f8f3a', '#1f4a24', dusk)
      ctx.beginPath()
      ctx.arc(x, y - 36 * s, 22 * s, 0, Math.PI * 2)
      ctx.arc(x - 14 * s, y - 28 * s, 14 * s, 0, Math.PI * 2)
      ctx.arc(x + 14 * s, y - 28 * s, 14 * s, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  ctx.restore()
}

function drawScaffold(ctx, p, height) {
  const a = seg(p, 0.725, 0.75) * (1 - seg(p, 0.87, 0.9))
  if (a <= 0) return
  const top = -Math.min(470, 40 + 470 * height)
  ctx.save()
  ctx.globalAlpha = a
  ctx.strokeStyle = '#6b7280'
  ctx.lineWidth = 3
  ctx.beginPath()
  ;[-390, 390].forEach((x) => {
    for (let k = 0; k < 2; k++) {
      const px = x + (x < 0 ? -k * 34 : k * 34)
      ctx.moveTo(px, 0)
      ctx.lineTo(px, top)
    }
    for (let y = -60; y > top; y -= 60) {
      ctx.moveTo(x - 34, y)
      ctx.lineTo(x + 34, y)
    }
  })
  ctx.stroke()
  ctx.fillStyle = '#a16207'
  ;[-390, 390].forEach((x) => {
    for (let y = -120; y > top; y -= 120) ctx.fillRect(x - 40, y - 5, 80, 6)
  })
  ctx.restore()
}
