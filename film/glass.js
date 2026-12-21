// Hikari cut-crystal tumbler for Three.js r160. Y up, front +Z (azimuth 0).
// The caller owns any supplied material.
//
// The vessel is a colourless, wide-mouthed, slightly flared, short tumbler with a
// thick solid base, a rounded rim and a smooth inner wall. Eight diamond wheels
// sit at equal 45-degree divisions around the circumference and cut simultaneously
// along symmetric toolpaths: two passes of each diagonal family build a dense
// diamond lattice, then four passes cut eight-ray starbursts centred on lattice
// crossings. Every groove is a real radial V cut generated locally from the
// toolpath as each wheel advances; vertices outside the active cut bands never move.
//
// Public interface (see INTERFACE.md):
//   createGlass(THREE, options) -> {
//     group, body, setProgress(p), getContact(p, target), getContacts(p), dispose,
//     wheelCount, spec
//   }

const TAU = Math.PI * 2

export const WHEEL_COUNT = 8
export const WHEEL_STEP = TAU / WHEEL_COUNT

// Vessel dimensions (local units, Y up). The mouth is widest at the rolled rim.
const CUT_Y0 = 0.58 // bottom of the cut band on the outer wall
const CUT_Y1 = 2.06 // top of the cut band
const R0 = 0.90 // reference radius for unwrapped arc coordinates
const SLOPE = 1.15 // lattice helix slope, radians of azimuth per unit height
const Y_MID = 1.32 // lattice crossing height of the first families
const TRAVEL_RATE = 0.32 // reposition travel duration per unit surface distance
const STROKE_COUNT = 8 // 4 lattice passes + 4 starburst passes per wheel
const SKIRT_TOP = 2.36 // outer wall height where the rim roll begins

export function createGlass(THREE, options = {}) {
  const group = new THREE.Group()
  const geometry = new THREE.BufferGeometry()
  const material = options.material ?? new THREE.MeshPhysicalMaterial({
    // Colourless clear crystal: no blue tint, no attenuation colour, no logo.
    color: 0xffffff,
    roughness: 0.028,
    metalness: 0,
    transmission: 1,
    ior: 1.52,
    thickness: 0.42,
    attenuationColor: 0xffffff,
    attenuationDistance: 8,
    envMapIntensity: 1.45,
    clearcoat: 0.45,
    clearcoatRoughness: 0.025,
    specularIntensity: 1,
    specularColor: 0xffffff
  })
  const body = new THREE.Mesh(geometry, material)
  body.name = 'Hikari crystal'
  group.add(body)

  const clamp = (v, lo = 0, hi = 1) => v < lo ? lo : v > hi ? hi : v
  const smooth = t => {
    t = t < 0 ? 0 : t > 1 ? 1 : t
    return t * t * (3 - 2 * t)
  }

  // Outer wall radius and wall thickness across the cut band and up to the rim.
  const rOut = y => {
    const t = (y - CUT_Y0) / (SKIRT_TOP - CUT_Y0)
    return 0.880 + 0.020 * t + 0.088 * t * t * t
  }
  const wallAt = y => 0.088 - 0.016 * clamp((y - CUT_Y0) / (SKIRT_TOP - CUT_Y0))
  const rIn = y => rOut(y) - wallAt(y)

  // ---------------------------------------------------------------------------
  // Closed lathe profile: underside -> foot -> outer wall -> rolled rim ->
  // inner wall -> fillet -> thick cavity floor. One uniform grid spans the cut
  // band so the V cuts are real geometry with a closed, manifold surface.
  // ---------------------------------------------------------------------------
  const step = options.lowDetail ? 12 : 20
  const N = 16 * step
  const H = 6 * step
  const dy = (CUT_Y1 - CUT_Y0) / H
  const ringR = []
  const ringY = []
  const addRing = (r, y) => {
    ringR.push(r)
    ringY.push(y)
    return ringR.length - 1
  }

  const baseProfile = [
    [0.130, 0.051], [0.250, 0.047], [0.370, 0.039], [0.470, 0.028], [0.540, 0.016],
    [0.600, 0.005], [0.640, 0.000], [0.680, 0.001], [0.720, 0.007], [0.755, 0.017],
    [0.785, 0.033], [0.810, 0.055], [0.832, 0.084], [0.850, 0.120], [0.863, 0.165],
    [0.871, 0.225], [0.875, 0.300], [0.877, 0.380], [0.878, 0.460], [0.879, 0.520]
  ]
  for (const [r, y] of baseProfile) addRing(r, y)

  const cutBase = ringR.length
  const cutY = new Float64Array(H + 1)
  const cutR = new Float64Array(H + 1)
  for (let j = 0; j <= H; j++) {
    const y = CUT_Y0 + dy * j
    cutY[j] = y
    cutR[j] = rOut(y)
    addRing(cutR[j], y)
  }

  for (const y of [2.14, 2.21, 2.27, 2.32, 2.36]) addRing(rOut(y), y)

  // Rounded, rolled rim lip.
  const rim = [
    [0.991, 2.378], [0.995, 2.392], [0.996, 2.406], [0.991, 2.418], [0.980, 2.426],
    [0.965, 2.428], [0.950, 2.422], [0.938, 2.410], [0.930, 2.394], [0.924, 2.376],
    [rIn(SKIRT_TOP), SKIRT_TOP]
  ]
  for (const [r, y] of rim) addRing(r, y)

  // Smooth, uncut inner wall.
  for (const y of [2.30, 2.22, 2.13, 2.03, 1.92, 1.80, 1.68, 1.56, 1.44, 1.32,
    1.20, 1.08, 0.96, 0.86, 0.78, 0.74]) addRing(rIn(y), y)

  // Rounded fillet from the inner wall into the thick cavity floor.
  const fillet = [
    [0.787, 0.690], [0.777, 0.655], [0.762, 0.622], [0.742, 0.594], [0.716, 0.571],
    [0.684, 0.553], [0.646, 0.540], [0.600, 0.531], [0.540, 0.525], [0.460, 0.521],
    [0.360, 0.518], [0.240, 0.516], [0.130, 0.515]
  ]
  for (const [r, y] of fillet) addRing(r, y)

  const ringCount = ringR.length
  const count = ringCount * N
  const bottomPoleY = 0.052
  const innerPoleY = 0.515

  const xyz = new Float32Array(3 * (count + 2))
  const normals = new Float32Array(3 * (count + 2))
  // per-vertex "has been cut" mask (0 = untouched, 1 = inside a V groove),
  // consumed by the film's crystal shader to frost only freshly cut grooves
  const cutMaskAttr = new Float32Array(count + 2)
  const uv = new Float32Array(2 * (count + 2))
  const sinArr = new Float32Array(N)
  const cosArr = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const a = TAU * i / N
    sinArr[i] = Math.sin(a)
    cosArr[i] = Math.cos(a)
  }
  for (let r = 0; r < ringCount; r++) {
    const radius = ringR[r]
    const y = ringY[r]
    for (let i = 0; i < N; i++) {
      const k = r * N + i
      xyz[3 * k] = radius * sinArr[i]
      xyz[3 * k + 1] = y
      xyz[3 * k + 2] = radius * cosArr[i]
      uv[2 * k] = i / N
      uv[2 * k + 1] = y / 2.43
    }
  }
  xyz[3 * count + 1] = bottomPoleY
  xyz[3 * (count + 1) + 1] = innerPoleY
  normals[3 * count + 1] = -1
  normals[3 * (count + 1) + 1] = 1

  // Triangulation. Quads alternate their diagonal so the grid stays unbiased;
  // the contact sampler below uses exactly the same rule.
  const indices = new Uint32Array(6 * ringCount * N)
  let ip = 0
  for (let r = 1; r < ringCount; r++) {
    for (let i = 0; i < N; i++) {
      const i1 = i + 1 === N ? 0 : i + 1
      const a = (r - 1) * N + i
      const b = (r - 1) * N + i1
      const k = r * N + i
      const next = r * N + i1
      if (((r + i) & 1) === 0) {
        indices[ip++] = a; indices[ip++] = b; indices[ip++] = next
        indices[ip++] = a; indices[ip++] = next; indices[ip++] = k
      } else {
        indices[ip++] = a; indices[ip++] = b; indices[ip++] = k
        indices[ip++] = b; indices[ip++] = next; indices[ip++] = k
      }
    }
  }
  const lastRing = (ringCount - 1) * N
  for (let i = 0; i < N; i++) {
    const i1 = i + 1 === N ? 0 : i + 1
    indices[ip++] = count; indices[ip++] = i1; indices[ip++] = i
    indices[ip++] = count + 1; indices[ip++] = lastRing + i; indices[ip++] = lastRing + i1
  }

  // Central-difference ring normals: T_theta x T_profile, outward by winding.
  function normalRow(r) {
    const rowBase = r * N
    const hasUp = r < ringCount - 1
    const hasDown = r > 0
    for (let i = 0; i < N; i++) {
      const l = rowBase + (i === 0 ? N - 1 : i - 1)
      const h = rowBase + (i === N - 1 ? 0 : i + 1)
      const k = rowBase + i
      const up = hasUp ? rowBase + N + i : count + 1
      const down = hasDown ? rowBase - N + i : count
      const tx = xyz[3 * h] - xyz[3 * l]
      const tz = xyz[3 * h + 2] - xyz[3 * l + 2]
      const px = xyz[3 * up] - xyz[3 * down]
      const py = xyz[3 * up + 1] - xyz[3 * down + 1]
      const pz = xyz[3 * up + 2] - xyz[3 * down + 2]
      const x = -tz * py
      const y = tz * px - tx * pz
      const z = tx * py
      const len = Math.sqrt(x * x + y * y + z * z) || 1
      normals[3 * k] = x / len
      normals[3 * k + 1] = y / len
      normals[3 * k + 2] = z / len
    }
  }
  for (let r = 0; r < ringCount; r++) normalRow(r)

  // ---------------------------------------------------------------------------
  // Toolpaths in unwrapped surface coordinates (x = R0 * azimuth, y = height).
  // Each of the 8 channels executes the same strokes rotated by k * 45 degrees,
  // so all 8 wheels are always equally spaced around the circumference and cut
  // simultaneously.
  // ---------------------------------------------------------------------------
  const strokes = []
  function addStroke(kind, x0, y0, x1, y1, cfg) {
    const L = Math.hypot(x1 - x0, y1 - y0)
    const maxW = Math.max(cfg.w0, cfg.w1 ?? cfg.w0)
    const st = {
      index: strokes.length,
      kind,
      star: kind === 'star',
      x0, y0, x1, y1, L,
      ux: (x1 - x0) / L,
      uy: (y1 - y0) / L,
      D: cfg.D,
      w0: cfg.w0,
      w1: cfg.w1 ?? cfg.w0,
      fade: cfg.fade,
      taperIn: cfg.taperIn ?? 0,
      taperOut: cfg.taperOut ?? 0,
      maxW,
      reach: cfg.fade + maxW + 0.01,
      minX: Math.min(x0, x1),
      maxX: Math.max(x0, x1),
      minY: Math.min(y0, y1),
      maxY: Math.max(y0, y1)
    }
    strokes.push(st)
    return st
  }

  const latticeCfg = { D: 0.044, w0: 0.064, fade: 0.075, taperIn: 0.14, taperOut: 0.16 }
  const starCfg = { D: 0.062, w0: 0.028, w1: 0.062, fade: 0.06 }
  const plusB = WHEEL_STEP / 2 // 22.5 deg
  const minusA = WHEEL_STEP / 4 // 11.25 deg
  const minusB = 3 * WHEEL_STEP / 4 // 33.75 deg
  const yTop = CUT_Y1 - Y_MID
  const yBottom = CUT_Y0 - Y_MID

  // Pass 1: + diagonal family at 0 deg, top to bottom (the film opens at the rim).
  addStroke('lattice', R0 * (0 + SLOPE * yTop), CUT_Y1, R0 * (0 + SLOPE * yBottom), CUT_Y0, latticeCfg)
  // Pass 2: - diagonal family at 11.25 deg, top to bottom.
  addStroke('lattice', R0 * (minusA - SLOPE * yTop), CUT_Y1, R0 * (minusA - SLOPE * yBottom), CUT_Y0, latticeCfg)
  // Pass 3: + diagonal family at 22.5 deg, top to bottom.
  addStroke('lattice', R0 * (plusB + SLOPE * yTop), CUT_Y1, R0 * (plusB + SLOPE * yBottom), CUT_Y0, latticeCfg)
  // Pass 4: - diagonal family at 33.75 deg, top to bottom.
  addStroke('lattice', R0 * (minusB - SLOPE * yTop), CUT_Y1, R0 * (minusB - SLOPE * yBottom), CUT_Y0, latticeCfg)

  // Starburst rosettes: each is four straight V cuts through a centre placed on a
  // lattice crossing (+0 deg line meets the 11.25 deg line). Two long axis rays
  // and two shorter diagonal rays give the eight-ray star.
  const starY = Y_MID + minusA / (2 * SLOPE)
  const starX = R0 * (minusA / 2)
  const s45 = Math.SQRT1_2
  for (const [dx, dyv, half] of [[0, 1, 0.40], [s45, s45, 0.29], [1, 0, 0.40], [-s45, s45, 0.29]]) {
    addStroke('star', starX - dx * half, starY - dyv * half, starX + dx * half, starY + dyv * half, starCfg)
  }

  // Timeline interleaving cutting passes and short reposition travels.
  const segments = []
  let totalTime = 0
  let prevEnd = null
  for (const st of strokes) {
    if (prevEnd) {
      const dx = st.x0 - prevEnd.x
      const dyv = st.y0 - prevEnd.y
      const dist = Math.hypot(dx, dyv)
      if (dist > 1e-9) {
        const dur = dist * TRAVEL_RATE + 0.04
        segments.push({
          cut: false, t0: totalTime, t1: totalTime + dur,
          x0: prevEnd.x, y0: prevEnd.y, x1: st.x0, y1: st.y0,
          ux: dx / dist, uy: dyv / dist
        })
        totalTime += dur
      }
    }
    const dur = st.L
    segments.push({ cut: true, g: st.index, t0: totalTime, t1: totalTime + dur })
    totalTime += dur
    prevEnd = { x: st.x1, y: st.y1 }
  }

  // Tool state at progress p: per-stroke advance plus the base contact point.
  function stateAt(p, out) {
    const T = p * totalTime
    out.fill(0)
    let idx = segments.length - 1
    for (let i = 0; i < segments.length; i++) {
      if (T < segments[i].t1) { idx = i; break }
    }
    for (let i = 0; i < idx; i++) {
      const sg = segments[i]
      if (sg.cut) out[sg.g] = strokes[sg.g].L
    }
    const sg = segments[idx]
    if (sg.cut) {
      const st = strokes[sg.g]
      const u = clamp((T - sg.t0) / (sg.t1 - sg.t0))
      const a = u * st.L
      out[sg.g] = a
      return {
        x: st.x0 + st.ux * a, y: st.y0 + st.uy * a,
        dx: st.ux, dy: st.uy,
        cutting: true, stroke: sg.g, strokeProgress: u
      }
    }
    const u = clamp((T - sg.t0) / (sg.t1 - sg.t0))
    return {
      x: sg.x0 + (sg.x1 - sg.x0) * u, y: sg.y0 + (sg.y1 - sg.y0) * u,
      dx: sg.ux, dy: sg.uy,
      cutting: false, stroke: -1, strokeProgress: u
    }
  }

  // True V-groove depth along the toolpath. A stroke only cuts up to its wheel
  // plus a short leading bevel; the cross-section falls linearly to zero at the
  // groove edge (a real V), and entry/exit or star-tip profiles close the ends.
  function grooveDepth(g, x, y, a) {
    if (a <= 0) return 0
    const st = strokes[g]
    const px = x - st.x0
    const py = y - st.y0
    const s = px * st.ux + py * st.uy
    if (s < -st.reach || s > st.L + st.reach) return 0
    const sc = s < 0 ? 0 : s > st.L ? st.L : s
    let w, shape
    if (st.star) {
      const u = 2 * sc / st.L - 1
      const v = 1 - u * u
      w = st.w0 + (st.w1 - st.w0) * v
      shape = v * v
    } else {
      w = st.w0
      shape = smooth(sc / st.taperIn) * smooth((st.L - sc) / st.taperOut)
    }
    if (shape <= 0) return 0
    const d = Math.abs(px * st.uy - py * st.ux)
    if (d >= w) return 0
    const leadArg = (s - a) / st.fade
    if (leadArg >= 1) return 0
    const lead = leadArg <= 0 ? 1 : 1 - smooth(leadArg)
    const plungeArg = a / st.fade
    const plunge = plungeArg >= 1 ? 1 : smooth(plungeArg)
    return st.D * shape * lead * plunge * (1 - d / w)
  }

  // ---------------------------------------------------------------------------
  // Spatial candidates: for each cut-band vertex, precompute the grooves whose
  // expanded bounding box can reach it. Runtime depth evaluation then only
  // touches the handful of grooves near that vertex.
  // ---------------------------------------------------------------------------
  const cellMargin = Math.max(TAU * R0 / N, dy) * 1.25 + 0.008
  for (const st of strokes) st.expand = st.maxW + cellMargin
  const relX = new Float32Array(WHEEL_COUNT * N)
  for (let k = 0; k < WHEEL_COUNT; k++) {
    for (let i = 0; i < N; i++) {
      let th = TAU * i / N - k * WHEEL_STEP
      th = ((th + Math.PI) % TAU + TAU) % TAU - Math.PI
      relX[k * N + i] = R0 * th
    }
  }
  const cutRows = H + 1
  const locCount = cutRows * N
  const candStart = new Int32Array(locCount + 1)
  for (let j = 0; j < cutRows; j++) {
    const y = cutY[j]
    for (let i = 0; i < N; i++) {
      let cnt = 0
      for (let k = 0; k < WHEEL_COUNT; k++) {
        const x = relX[k * N + i]
        for (let g = 0; g < STROKE_COUNT; g++) {
          const st = strokes[g]
          if (x >= st.minX - st.expand && x <= st.maxX + st.expand &&
            y >= st.minY - st.expand && y <= st.maxY + st.expand) cnt++
        }
      }
      candStart[j * N + i + 1] = cnt
    }
  }
  for (let q = 1; q <= locCount; q++) candStart[q] += candStart[q - 1]
  const candIds = new Int32Array(candStart[locCount])
  const cursor = new Int32Array(candStart.subarray(0, locCount))
  for (let j = 0; j < cutRows; j++) {
    const y = cutY[j]
    for (let i = 0; i < N; i++) {
      const vloc = j * N + i
      for (let k = 0; k < WHEEL_COUNT; k++) {
        const x = relX[k * N + i]
        for (let g = 0; g < STROKE_COUNT; g++) {
          const st = strokes[g]
          if (x >= st.minX - st.expand && x <= st.maxX + st.expand &&
            y >= st.minY - st.expand && y <= st.maxY + st.expand) {
            candIds[cursor[vloc]++] = k * STROKE_COUNT + g
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Progressive cutting. Geometry is a pure function of progress: affected
  // vertices are recomputed from scratch as the maximum V depth of every groove
  // at that progress, so scrubbing forward and back is bit-exact and reversible.
  // ---------------------------------------------------------------------------
  let progress = 0
  let advances = new Float64Array(STROKE_COUNT)
  let scratchAdv = new Float64Array(STROKE_COUNT)
  let current = stateAt(0, advances)

  const mark = new Int32Array(locCount)
  let markStamp = 0
  const rowMark = new Int32Array(cutRows)
  let rowStamp = 0
  const ringMark = new Int32Array(ringCount)
  let ringStamp = 0
  const dirty = []
  const dirtyRows = []
  const dirtyRings = []

  function setProgress(value) {
    let p = Number(value)
    if (!Number.isFinite(p)) return
    p = p < 0 ? 0 : p > 1 ? 1 : p
    if (p === progress) return

    const nextState = stateAt(p, scratchAdv)

    markStamp++
    rowStamp++
    if (markStamp > 2e9) { mark.fill(0); rowMark.fill(0); markStamp = 1; rowStamp = 1 }
    dirty.length = 0
    dirtyRows.length = 0

    // Mark every vertex whose displacement can differ between old and new state:
    // the surface strip swept by each stroke whose advance changed.
    for (let g = 0; g < STROKE_COUNT; g++) {
      const aOld = advances[g]
      const aNew = scratchAdv[g]
      if (aOld === aNew) continue
      const st = strokes[g]
      const sMin = Math.max(0, Math.min(aOld, aNew) - st.fade)
      const sMax = Math.min(st.L, Math.max(aOld, aNew) + st.fade)
      const ax = st.x0 + st.ux * sMin
      const ay = st.y0 + st.uy * sMin
      const bx = st.x0 + st.ux * sMax
      const by = st.y0 + st.uy * sMax
      const margin = st.maxW + cellMargin
      const xMin = Math.min(ax, bx) - margin
      const xMax = Math.max(ax, bx) + margin
      const yMin = Math.min(ay, by) - margin
      const yMax = Math.max(ay, by) + margin
      const jStart = Math.max(0, Math.floor((yMin - CUT_Y0) / dy))
      const jEnd = Math.min(H, Math.ceil((yMax - CUT_Y0) / dy))
      for (let k = 0; k < WHEEL_COUNT; k++) {
        const a0 = xMin / R0 + k * WHEEL_STEP
        const a1 = xMax / R0 + k * WHEEL_STEP
        let c0 = Math.floor(a0 / TAU * N) - 1
        const c1 = Math.ceil(a1 / TAU * N) + 1
        let span = c1 - c0 + 1
        if (span >= N) { c0 = 0; span = N }
        for (let j = jStart; j <= jEnd; j++) {
          const rowBase = j * N
          for (let t = 0; t < span; t++) {
            let ic = (c0 + t) % N
            if (ic < 0) ic += N
            const vloc = rowBase + ic
            if (mark[vloc] !== markStamp) {
              mark[vloc] = markStamp
              dirty.push(vloc)
            }
          }
        }
      }
    }

    // Recompute the true union of V grooves at the affected vertices.
    const cutOffset = cutBase * N
    for (let q = 0; q < dirty.length; q++) {
      const vloc = dirty[q]
      const j = (vloc / N) | 0
      const i = vloc - j * N
      const y = cutY[j]
      let depth = 0
      const c0 = candStart[vloc]
      const c1 = candStart[vloc + 1]
      for (let c = c0; c < c1; c++) {
        const id = candIds[c]
        const g = id % STROKE_COUNT
        if (scratchAdv[g] <= 0) continue
        const k = (id / STROKE_COUNT) | 0
        const d = grooveDepth(g, relX[k * N + i], y, scratchAdv[g])
        if (d > depth) depth = d
      }
      const gv = cutOffset + vloc
      const rad = cutR[j] - depth
      xyz[3 * gv] = rad * sinArr[i]
      xyz[3 * gv + 2] = rad * cosArr[i]
      cutMaskAttr[gv] = depth > 0.005 ? Math.min(1, (depth - 0.003) / 0.020) : 0
      if (rowMark[j] !== rowStamp) { rowMark[j] = rowStamp; dirtyRows.push(j) }
    }

    // Normals depend on neighbouring rows, so refresh each touched row plus one
    // ring above and below it.
    ringStamp++
    if (ringStamp > 2e9) { ringMark.fill(0); ringStamp = 1 }
    dirtyRings.length = 0
    for (let q = 0; q < dirtyRows.length; q++) {
      const j = dirtyRows[q]
      for (let r = cutBase + j - 1; r <= cutBase + j + 1; r++) {
        if (r < 0 || r >= ringCount) continue
        if (ringMark[r] !== ringStamp) { ringMark[r] = ringStamp; dirtyRings.push(r) }
      }
    }
    for (let q = 0; q < dirtyRings.length; q++) normalRow(dirtyRings[q])

    const tmp = advances
    advances = scratchAdv
    scratchAdv = tmp
    current = nextState
    progress = p
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.normal.needsUpdate = true
    geometry.attributes.aCut.needsUpdate = true
  }

  // ---------------------------------------------------------------------------
  // 8-channel contact interface. Each channel's contact is sampled from the
  // actual deformed mesh at the wheel's current position, so position, normal,
  // tangent and bitangent always agree with the rendered surface.
  // ---------------------------------------------------------------------------
  const contacts = []
  for (let k = 0; k < WHEEL_COUNT; k++) {
    contacts.push({
      index: k,
      channel: k,
      wheel: k,
      position: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      bitangent: new THREE.Vector3(),
      axis: new THREE.Vector3(),
      pathDirection: new THREE.Vector3(),
      azimuth: 0,
      y: 0,
      depth: 0,
      cutting: false,
      stroke: -1,
      progress: 0,
      strokeProgress: 0
    })
  }

  function refreshContacts() {
    const st = current
    const yBase = clamp(st.y, CUT_Y0, CUT_Y1)
    let j = Math.floor((yBase - CUT_Y0) / dy)
    if (j >= H) j = H - 1
    if (j < 0) j = 0
    const v = (yBase - cutY[j]) / dy
    const row0 = (cutBase + j) * N
    const row1 = row0 + N
    const baseRadius = cutR[j] * (1 - v) + cutR[j + 1] * v
    for (let k = 0; k < WHEEL_COUNT; k++) {
      const c = contacts[k]
      let theta = st.x / R0 + k * WHEEL_STEP
      let az = theta % TAU
      if (az < 0) az += TAU
      const fi = az / TAU * N
      let i0 = Math.floor(fi)
      if (i0 >= N) i0 = N - 1
      const i1 = i0 === N - 1 ? 0 : i0 + 1
      const u = fi - i0
      const A = row0 + i0
      const B = row0 + i1
      const C = row1 + i0
      const D = row1 + i1
      const diagAD = (((cutBase + j + 1) + i0) & 1) === 0
      let wA, wB, wC, wD
      if (diagAD) {
        if (u >= v) { wA = 1 - u; wB = u - v; wC = 0; wD = v }
        else { wA = 1 - v; wB = 0; wC = v - u; wD = u }
      } else if (u + v <= 1) {
        wA = 1 - u - v; wB = u; wC = v; wD = 0
      } else {
        wA = 0; wB = 1 - v; wC = 1 - u; wD = u + v - 1
      }
      const px = wA * xyz[3 * A] + wB * xyz[3 * B] + wC * xyz[3 * C] + wD * xyz[3 * D]
      const py = wA * xyz[3 * A + 1] + wB * xyz[3 * B + 1] + wC * xyz[3 * C + 1] + wD * xyz[3 * D + 1]
      const pz = wA * xyz[3 * A + 2] + wB * xyz[3 * B + 2] + wC * xyz[3 * C + 2] + wD * xyz[3 * D + 2]
      let nx = wA * normals[3 * A] + wB * normals[3 * B] + wC * normals[3 * C] + wD * normals[3 * D]
      let ny = wA * normals[3 * A + 1] + wB * normals[3 * B + 1] + wC * normals[3 * C + 1] + wD * normals[3 * D + 1]
      let nz = wA * normals[3 * A + 2] + wB * normals[3 * B + 2] + wC * normals[3 * C + 2] + wD * normals[3 * D + 2]
      const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      nx /= nLen; ny /= nLen; nz /= nLen
      c.position.set(px, py, pz)
      c.normal.set(nx, ny, nz)

      // Toolpath direction lifted onto the cylinder at this azimuth.
      const sinT = Math.sin(az)
      const cosT = Math.cos(az)
      let tdx = st.dx * cosT
      let tdy = st.dy
      let tdz = -st.dx * sinT
      const dLen = Math.sqrt(tdx * tdx + tdy * tdy + tdz * tdz) || 1
      tdx /= dLen; tdy /= dLen; tdz /= dLen
      c.pathDirection.set(tdx, tdy, tdz)
      const dot = tdx * nx + tdy * ny + tdz * nz
      let tx = tdx - nx * dot
      let ty = tdy - ny * dot
      let tz = tdz - nz * dot
      const tLen = Math.sqrt(tx * tx + ty * ty + tz * tz)
      if (tLen < 1e-8) { tx = tdx; ty = tdy; tz = tdz }
      else { tx /= tLen; ty /= tLen; tz /= tLen }
      c.tangent.set(tx, ty, tz)
      let bx = ny * tz - nz * ty
      let by = nz * tx - nx * tz
      let bz = nx * ty - ny * tx
      const bLen = Math.sqrt(bx * bx + by * by + bz * bz) || 1
      c.bitangent.set(bx / bLen, by / bLen, bz / bLen)
      c.axis.copy(c.bitangent)

      c.azimuth = az
      c.y = py
      c.depth = Math.max(0, baseRadius - Math.hypot(px, pz))
      c.cutting = st.cutting
      c.stroke = st.stroke
      c.progress = progress
      c.strokeProgress = st.strokeProgress
    }
  }

  // Keep the geometry and the reported contacts in sync: requesting contacts at
  // another progress first moves the mesh to that progress, so every reported
  // point, tangent and normal lies on the current surface.
  function getContacts(p = progress) {
    if (p !== progress) setProgress(p)
    refreshContacts()
    return contacts
  }

  // Legacy single-contact helper: returns wheel 0's contact position.
  function getContact(p = progress, target = new THREE.Vector3()) {
    const list = getContacts(p)
    return target.copy(list[0].position)
  }

  // Outer-wall surface sample at a local azimuth / height (used to seat the
  // polishing felt wheel); returned in the glass's local frame.
  function surfacePoint(localTheta, y, out = null) {
    const yy = clamp(y, 0.10, SKIRT_TOP)
    const r = rOut(yy)
    const o = out || { position: new THREE.Vector3(), normal: new THREE.Vector3(), tangent: new THREE.Vector3(), axis: new THREE.Vector3() }
    o.angleLocal = localTheta
    o.height = yy
    o.radius = r
    o.position.set(r * Math.sin(localTheta), yy, r * Math.cos(localTheta))
    o.normal.set(Math.sin(localTheta), 0, Math.cos(localTheta))
    o.tangent.set(0, 1, 0)
    o.axis.set(Math.cos(localTheta), 0, -Math.sin(localTheta))
    return o
  }

  function dispose() {
    group.remove(body)
    geometry.dispose()
    if (!options.material) material.dispose()
  }

  const dynamic = data => new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage)
  geometry.setIndex(new THREE.BufferAttribute(indices, 1))
  geometry.setAttribute('position', dynamic(xyz))
  geometry.setAttribute('normal', dynamic(normals))
  geometry.setAttribute('aCut', new THREE.BufferAttribute(cutMaskAttr, 1).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.computeBoundingSphere()
  geometry.computeBoundingBox()

  return {
    group,
    body,
    setProgress,
    getContact,
    getContacts,
    surfacePoint,
    dispose,
    wheelCount: WHEEL_COUNT,
    spec: {
      height: 2.428,
      maxRadius: 0.996,
      baseThickness: innerPoleY,
      cutBand: [CUT_Y0, CUT_Y1],
      wheelCount: WHEEL_COUNT,
      strokeCount: STROKE_COUNT,
      latticeDepth: latticeCfg.D,
      starburstDepth: starCfg.D
    }
  }
}
