// Eight high-speed diamond cutting heads that close in around the glass, plus
// the single felt polishing wheel. Each head is built in a frame whose origin
// is the blade contact point: +X points radially away from the glass, +Y is
// up and +Z is the horizontal tangent (the spin axis). Every head carries an
// abrasive rim, slotted steel body, bolted hub, spindle bearing, finned motor,
// machined bracket, coolant nozzle, and they all share one support ring.
export function createCuttingHead(THREE, options = {}) {
  const count = options.count ?? 8
  const Rw = options.radius ?? 0.34
  const ringRadius = options.ringRadius ?? 1.85
  const group = new THREE.Group()
  group.name = 'HIKARI cutting head'

  const envGLSL = `
    float bell(float x) { return exp(-x * x); }
    vec3 envStudio(vec3 d) {
      float a = atan(d.x, d.z);
      float y = d.y;
      vec3 c = vec3(0.020, 0.022, 0.026);
      c += vec3(1.0, 0.965, 0.90) * 0.80 * pow(max(y, 0.0), 1.8);
      c += vec3(1.0, 0.955, 0.89) * 1.8 * bell((a + 0.78) * 4.6) * smoothstep(-0.35, 0.2, y) * (1.0 - smoothstep(0.55, 0.95, y));
      c += vec3(0.80, 0.88, 1.0) * 1.05 * bell((a - 1.72) * 3.8) * smoothstep(-0.3, 0.25, y) * (1.0 - smoothstep(0.5, 0.9, y));
      c += vec3(1.0, 0.985, 0.95) * 2.2 * bell((a - 2.52) * 9.0) * bell((y - 0.18) * 2.6);
      c += vec3(1.0, 0.82, 0.62) * 0.42 * bell((a + 2.36) * 2.8) * smoothstep(0.0, -0.3, y) * (1.0 - smoothstep(-0.5, -0.9, y));
      c += vec3(0.30, 0.31, 0.33) * 0.22 * bell((y - 0.02) * 6.0);
      return c;
    }`

  function metalMaterial(tint, gloss = 0.5, brush = 0) {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTint: { value: new THREE.Color(tint) }, uGloss: { value: gloss }, uBrush: { value: brush } },
      vertexShader: `
        varying vec3 vW, vN, vL;
        void main() {
          vL = position;
          vW = (modelMatrix * vec4(position, 1.0)).xyz;
          vN = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vW, vN, vL;
        uniform vec3 uTint;
        uniform float uGloss, uBrush;
        ${envGLSL}
        void main() {
          vec3 N = normalize(vN);
          vec3 V = normalize(cameraPosition - vW);
          if (!gl_FrontFacing) N = -N;
          vec3 R = reflect(-V, N);
          float facing = max(dot(N, V), 0.0);
          float f = pow(1.0 - facing, 4.0);
          vec3 env = envStudio(R);
          vec3 col = env * uTint * (0.42 + 0.58 * f);
          float key = pow(max(dot(R, normalize(vec3(-0.38, 0.72, 0.58))), 0.0), mix(10.0, 110.0, uGloss));
          col += vec3(1.0, 0.965, 0.90) * key * (0.7 + 2.0 * uGloss);
          // subtle brushed streak along local radius when requested
          float streak = 0.92 + 0.08 * sin(length(vL.xy) * 900.0 + vL.z * 40.0);
          col *= mix(1.0, streak, uBrush);
          col += uTint * 0.018;
          col += env * pow(1.0 - facing, 2.6) * 0.45;
          gl_FragColor = vec4(max(col, 0.0), 1.0);
        }`
    })
  }

  const steel = metalMaterial(0x596069, 0.5, 0.6)
  const dark = metalMaterial(0x24272c, 0.34, 0.25)
  const brass = metalMaterial(0x8a6a3e, 0.58, 0.4)
  const copper = metalMaterial(0x7c4c2b, 0.45, 0.1)

  // ---- rotor: slotted steel disc with bonded diamond rim ----------------
  const rotorMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vW, vN, vL;
      void main() {
        vL = position;
        vW = (modelMatrix * vec4(position, 1.0)).xyz;
        vN = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vW, vN, vL;
      ${envGLSL}
      float hash(vec2 p) {
        vec3 a = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
        a += dot(a, a.yzx + 33.33);
        return fract((a.x + a.y) * a.z);
      }
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        if (!gl_FrontFacing) N = -N;
        vec3 R = reflect(-V, N);
        float facing = max(dot(N, V), 0.0);
        float rim = length(vL.xy);
        float ang = atan(vL.y, vL.x);
        vec3 env = envStudio(R);
        float key = max(dot(N, normalize(vec3(-0.38, 0.72, 0.58))), 0.0);
        vec3 col;
        if (rim > 0.298) {
          // bonded diamond rim: bronze matrix, concentric grain, bright grit
          float rings = 0.5 + 0.5 * sin(rim * 2100.0 + sin(ang * 4.0) * 1.6);
          vec2 g = vec2(ang * 110.0, rim * 620.0);
          float h1 = hash(floor(g));
          float h2 = hash(floor(g * 2.1 + 7.0));
          float grain = smoothstep(0.60, 0.92, h1);
          float grain2 = smoothstep(0.72, 0.98, h2);
          vec3 bond = mix(vec3(0.045, 0.033, 0.024), vec3(0.21, 0.15, 0.09), 0.25 + 0.5 * rings + 0.25 * h1);
          bond = mix(bond, vec3(0.62, 0.60, 0.55), grain * 0.34 + grain2 * 0.20);
          float diff = 0.30 + 0.70 * key;
          col = bond * (0.22 + 0.78 * diff) * 1.05;
          col += env * vec3(0.95, 0.90, 0.82) * (0.05 + 0.16 * grain + 0.26 * grain2);
          float edge = smoothstep(0.329, 0.339, rim);
          col += vec3(1.0, 0.93, 0.82) * edge * (0.07 + 0.32 * key + 0.20 * pow(facing, 8.0));
          col += env * 0.20 * (1.0 - rim + 0.30);
        } else if (rim > 0.146) {
          // slotted, brushed steel body
          float sectors = 6.0;
          float sa = ang / (6.2831853 / sectors) + 0.5;
          vec2 hp = vec2((fract(sa) - 0.5) * (6.2831853 / sectors) * rim, rim - 0.228);
          float hd = length(hp);
          float slot = smoothstep(0.024, 0.020, hd);
          float bevel = smoothstep(0.034, 0.023, hd) - slot;
          float brush = 0.5 + 0.5 * sin(rim * 1500.0);
          vec3 st = vec3(0.105, 0.12, 0.145) * (0.72 + 0.28 * brush);
          col = st * (0.24 + 0.76 * (0.32 + 0.68 * key));
          col += env * vec3(0.88, 0.90, 0.95) * (0.065 + 0.075 * brush);
          col += vec3(0.70, 0.74, 0.80) * bevel * (0.25 + 0.4 * key);
          col = mix(col, vec3(0.026, 0.028, 0.032), slot);
          col += env * pow(1.0 - facing, 2.2) * 0.16;
        } else {
          col = vec3(0.09, 0.095, 0.10);
        }
        col += env * pow(max(dot(R, normalize(vec3(0.3, 0.9, 0.2))), 0.0), 30.0) * 0.35;
        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }`
  })

  // ---- shared geometries -------------------------------------------------
  const lathe = (pts, seg = 72) => {
    const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg)
    g.rotateX(Math.PI / 2)
    return g
  }
  const hw = 0.026
  const discGeo = lathe([
    [0.146, -0.021], [0.286, -0.021], [0.318, -0.023], [0.331, -hw],
    [0.337, -0.019], [0.340, -0.011], [0.340, 0.011], [0.337, 0.019],
    [0.331, hw], [0.318, 0.023], [0.286, 0.021], [0.146, 0.021]
  ], 96)
  const hubGeo = lathe([
    [0.0, -0.082], [0.040, -0.082], [0.062, -0.072], [0.092, -0.060],
    [0.104, -0.036], [0.108, 0.0], [0.104, 0.036], [0.092, 0.060],
    [0.062, 0.072], [0.040, 0.082], [0.0, 0.082]
  ], 48)
  const bearingGeo = lathe([
    [0.060, 0.034], [0.082, 0.042], [0.082, 0.060], [0.066, 0.070],
    [0.066, 0.168], [0.082, 0.176], [0.082, 0.196], [0.060, 0.206]
  ], 36)
  // finned spindle motor
  const finPts = [[0.060, 0.200], [0.090, 0.214], [0.095, 0.228]]
  for (let i = 0; i < 5; i++) {
    const z = 0.250 + i * 0.050
    finPts.push([0.095, z - 0.012], [0.104, z - 0.008], [0.104, z + 0.008], [0.095, z + 0.012])
  }
  finPts.push([0.095, 0.508], [0.086, 0.522], [0.060, 0.532], [0.0, 0.536])
  const motorGeo = lathe(finPts, 40)
  const nutGeo = (() => { const g = new THREE.CylinderGeometry(0.030, 0.030, 0.026, 6); g.rotateX(Math.PI / 2); return g })()
  const boltGeo = (() => { const g = new THREE.CylinderGeometry(0.011, 0.011, 0.020, 6); g.rotateX(Math.PI / 2); return g })()
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
  const saddleGeo = box(0.17, 0.10, 0.13)
  const postGeo = box(0.085, 0.34, 0.10)
  const armGeo = box(0.24, 0.07, 0.085)
  const clampGeo = box(0.10, 0.12, 0.105)
  // a slim coolant pipe that ends in front of the blade, near the contact
  const tubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(Rw * 0.98, 0.17, 0.135),
    new THREE.Vector3(Rw * 0.62, 0.145, 0.125),
    new THREE.Vector3(0.105, 0.105, 0.105),
    new THREE.Vector3(0.055, 0.075, 0.095)
  ])
  const tubeGeo = new THREE.TubeGeometry(tubeCurve, 16, 0.0085, 8, false)
  const tipGeo = (() => { const g = new THREE.CylinderGeometry(0.014, 0.010, 0.028, 12); g.rotateX(Math.PI / 2); return g })()

  // ---- one cutting head --------------------------------------------------
  const wheels = []
  for (let k = 0; k < count; k++) {
    const wg = new THREE.Group()
    wg.name = `cutting head ${k + 1}`

    const rotor = new THREE.Group()
    rotor.position.set(Rw, 0, 0)
    const disc = new THREE.Mesh(discGeo, rotorMat)
    rotor.add(disc)
    const hub = new THREE.Mesh(hubGeo, dark)
    rotor.add(hub)
    const nutF = new THREE.Mesh(nutGeo, brass); nutF.position.z = -0.094; rotor.add(nutF)
    const nutB = new THREE.Mesh(nutGeo, dark); nutB.position.z = 0.094; rotor.add(nutB)
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2
      const bolt = new THREE.Mesh(boltGeo, brass)
      bolt.position.set(Math.cos(a) * 0.072, Math.sin(a) * 0.072, -0.085)
      rotor.add(bolt)
    }
    wg.add(rotor)

    // static spindle stack (local centre at the wheel centre)
    const stack = new THREE.Group()
    stack.position.set(Rw, 0, 0)
    const bearing = new THREE.Mesh(bearingGeo, steel); stack.add(bearing)
    const motor = new THREE.Mesh(motorGeo, dark); stack.add(motor)
    const saddle = new THREE.Mesh(saddleGeo, dark); saddle.position.set(0, 0.115, 0.30); stack.add(saddle)
    const post = new THREE.Mesh(postGeo, dark); post.position.set(0, 0.29, 0.30); stack.add(post)
    const arm = new THREE.Mesh(armGeo, dark); arm.position.set(0.15, 0.46, 0.30); stack.add(arm)
    const clamp = new THREE.Mesh(clampGeo, steel); clamp.position.set(0.30, 0.46, 0.30); stack.add(clamp)
    // bracket bolts
    for (const dx of [-0.045, 0.045]) {
      const bolt = new THREE.Mesh(boltGeo, brass); bolt.position.set(dx, 0.115, 0.335); stack.add(bolt)
    }
    wg.add(stack)

    // coolant nozzle (built in wheel-local coords, origin at the contact)
    const tube = new THREE.Mesh(tubeGeo, copper); wg.add(tube)
    const tip = new THREE.Mesh(tipGeo, brass); tip.position.set(0.055, 0.075, 0.095); wg.add(tip)

    group.add(wg)
    wheels.push({ group: wg, rotor })
  }

  // ---- controls ----------------------------------------------------------
  // Each channel's contact comes from glass.js: position, surface normal,
  // toolpath tangent and bitangent (= spin axis). The wheel frame is built
  // directly from that basis (X = normal, Y = groove tangent, Z = spin axis),
  // so the blade's rim plane always contains the groove it is cutting.
  const _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3()
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion()
  function setContacts(contacts, retract = 0) {
    for (let k = 0; k < contacts.length && k < wheels.length; k++) {
      const c = contacts[k]
      const wg = wheels[k].group
      _X.copy(c.normal).normalize()
      _Y.copy(c.tangent).addScaledVector(_X, -c.tangent.dot(_X)).normalize()
      _Z.crossVectors(_X, _Y).normalize()
      _M.makeBasis(_X, _Y, _Z)
      _Q.setFromRotationMatrix(_M)
      wg.quaternion.copy(_Q)
      wg.position.copy(c.position).addScaledVector(_X, retract)
    }
  }
  function setSpin(angle) {
    for (const w of wheels) w.rotor.rotation.z = angle
  }
  function setVisible(v) { group.visible = v }
  function dispose() {
    group.removeFromParent()
    // shared materials
    for (const m of [steel, dark, brass, copper, rotorMat]) m.dispose?.()
    // geometries are small; let GC handle the rest
  }
  return { group, wheels, setContacts, setSpin, setVisible, dispose }
}

// Single felt polishing wheel, same contact frame as the cutters.
export function createPolisher(THREE, options = {}) {
  const Rf = options.radius ?? 0.34
  const group = new THREE.Group()
  group.name = 'HIKARI polisher'

  const envGLSL = `
    float bell(float x) { return exp(-x * x); }
    vec3 envStudio(vec3 d) {
      float a = atan(d.x, d.z);
      float y = d.y;
      vec3 c = vec3(0.04, 0.042, 0.047);
      c += vec3(1.0, 0.965, 0.90) * 1.35 * pow(max(y, 0.0), 1.6);
      c += vec3(1.0, 0.955, 0.89) * 2.6 * bell((a + 0.78) * 4.6) * smoothstep(-0.35, 0.2, y) * (1.0 - smoothstep(0.55, 0.95, y));
      c += vec3(0.80, 0.88, 1.0) * 1.5 * bell((a - 1.72) * 3.8) * smoothstep(-0.3, 0.25, y) * (1.0 - smoothstep(0.5, 0.9, y));
      c += vec3(1.0, 0.985, 0.95) * 3.0 * bell((a - 2.52) * 9.0) * bell((y - 0.18) * 2.6);
      c += vec3(1.0, 0.82, 0.62) * 0.65 * bell((a + 2.36) * 2.8) * smoothstep(0.0, -0.3, y) * (1.0 - smoothstep(-0.5, -0.9, y));
      return c;
    }`

  function metal(tint, gloss) {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTint: { value: new THREE.Color(tint) }, uGloss: { value: gloss } },
      vertexShader: `
        varying vec3 vW, vN, vL;
        void main() {
          vL = position;
          vW = (modelMatrix * vec4(position, 1.0)).xyz;
          vN = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vW, vN, vL;
        uniform vec3 uTint;
        uniform float uGloss;
        ${envGLSL}
        void main() {
          vec3 N = normalize(vN);
          vec3 V = normalize(cameraPosition - vW);
          if (!gl_FrontFacing) N = -N;
          vec3 R = reflect(-V, N);
          float facing = max(dot(N, V), 0.0);
          float f = pow(1.0 - facing, 4.0);
          vec3 env = envStudio(R);
          vec3 col = env * uTint * (0.42 + 0.58 * f);
          float key = pow(max(dot(R, normalize(vec3(-0.38, 0.72, 0.58))), 0.0), mix(10.0, 100.0, uGloss));
          col += vec3(1.0, 0.965, 0.90) * key * (0.6 + 1.8 * uGloss);
          col += env * pow(1.0 - facing, 2.6) * 0.45 + uTint * 0.018;
          gl_FragColor = vec4(max(col, 0.0), 1.0);
        }`
    })
  }
  const steel = metal(0x6e747c, 0.55)
  const dark = metal(0x3c4046, 0.35)
  const brass = metal(0x9a7748, 0.55)

  // felt shader: soft, fibrous off-white wool with gentle shading
  const feltMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vW, vN, vL;
      void main() {
        vL = position;
        vW = (modelMatrix * vec4(position, 1.0)).xyz;
        vN = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vW, vN, vL;
      uniform float uWet;
      ${envGLSL}
      float hash(vec2 p) {
        vec3 a = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
        a += dot(a, a.yzx + 33.33);
        return fract((a.x + a.y) * a.z);
      }
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        if (!gl_FrontFacing) N = -N;
        float facing = max(dot(N, V), 0.0);
        float rim = length(vL.xy);
        float ang = atan(vL.y, vL.x);
        float fib = hash(floor(vec2(ang * 90.0, rim * 380.0)));
        float fib2 = hash(floor(vec2(ang * 240.0 + 3.0, rim * 700.0)));
        float key = max(dot(N, normalize(vec3(-0.38, 0.72, 0.58))), 0.0);
        vec3 base = mix(vec3(0.52, 0.50, 0.46), vec3(0.76, 0.74, 0.70), 0.30 + 0.45 * fib + 0.25 * fib2);
        // wet, pale polishing compound on the outer felt
        float wet = uWet * smoothstep(0.24, 0.335, rim);
        base = mix(base, vec3(0.70, 0.73, 0.76), wet * 0.5);
        vec3 col = base * (0.26 + 0.74 * (0.30 + 0.70 * key));
        col += envStudio(reflect(-V, N)) * 0.12 * base;
        col += vec3(0.95, 0.94, 0.92) * pow(fib2, 9.0) * 0.28;
        col += vec3(0.85, 0.83, 0.80) * pow(1.0 - facing, 2.8) * 0.32;
        col *= 0.86 + 0.14 * smoothstep(0.05, 0.34, rim);
        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }`,
    uniforms: { uWet: { value: 0 } }
  })

  const lathe = (pts, seg = 72) => {
    const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg)
    g.rotateX(Math.PI / 2)
    return g
  }
  const feltGeo = lathe([
    [0.085, -0.070], [0.235, -0.070], [0.300, -0.062], [0.326, -0.040],
    [0.336, -0.012], [0.336, 0.012], [0.326, 0.040], [0.300, 0.062],
    [0.235, 0.070], [0.085, 0.070]
  ], 96)
  const hubGeo = lathe([
    [0.0, -0.092], [0.040, -0.092], [0.066, -0.078], [0.090, -0.062],
    [0.098, -0.035], [0.098, 0.035], [0.090, 0.062], [0.066, 0.078],
    [0.040, 0.092], [0.0, 0.092]
  ], 48)
  const bearingGeo = lathe([
    [0.052, 0.082], [0.074, 0.090], [0.074, 0.110], [0.060, 0.120],
    [0.060, 0.210], [0.074, 0.220], [0.074, 0.238], [0.052, 0.246]
  ], 36)
  const motorGeo = lathe([
    [0.058, 0.240], [0.086, 0.256], [0.092, 0.270], [0.092, 0.300],
    [0.100, 0.304], [0.100, 0.322], [0.092, 0.326], [0.092, 0.356],
    [0.100, 0.360], [0.100, 0.378], [0.092, 0.382], [0.092, 0.412],
    [0.100, 0.416], [0.100, 0.434], [0.092, 0.438], [0.092, 0.470],
    [0.084, 0.488], [0.056, 0.500], [0.0, 0.504]
  ], 40)
  const nutGeo = (() => { const g = new THREE.CylinderGeometry(0.030, 0.030, 0.026, 6); g.rotateX(Math.PI / 2); return g })()
  const boltGeo = (() => { const g = new THREE.CylinderGeometry(0.011, 0.011, 0.020, 6); g.rotateX(Math.PI / 2); return g })()

  const rotor = new THREE.Group()
  rotor.position.set(Rf, 0, 0)
  rotor.add(new THREE.Mesh(feltGeo, feltMat))
  rotor.add(new THREE.Mesh(hubGeo, dark))
  const nut = new THREE.Mesh(nutGeo, brass); nut.position.z = -0.104; rotor.add(nut)
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2
    const bolt = new THREE.Mesh(boltGeo, brass)
    bolt.position.set(Math.cos(a) * 0.067, Math.sin(a) * 0.067, -0.093)
    rotor.add(bolt)
  }
  group.add(rotor)

  // static spindle stack and overhanging tool post
  const stack = new THREE.Group()
  stack.position.set(Rf, 0, 0)
  stack.add(new THREE.Mesh(bearingGeo, steel))
  stack.add(new THREE.Mesh(motorGeo, dark))
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.10, 0.14), dark)
  saddle.position.set(0, 0.115, 0.38); stack.add(saddle)
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.40, 0.10), dark)
  post.position.set(0, 0.31, 0.38); stack.add(post)
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.075, 0.09), dark)
  arm.position.set(0.25, 0.52, 0.38); stack.add(arm)
  group.add(stack)

  const _PX = new THREE.Vector3(), _PY = new THREE.Vector3(), _PZ = new THREE.Vector3()
  const _PM = new THREE.Matrix4(), _PQ = new THREE.Quaternion()
  function setContact(contact, retract = 0) {
    // X = surface normal (radial), Y = up projected onto the surface, Z = spin axis
    _PX.copy(contact.normal).normalize()
    _PY.set(0, 1, 0).addScaledVector(_PX, -_PX.y).normalize()
    _PZ.crossVectors(_PX, _PY).normalize()
    _PM.makeBasis(_PX, _PY, _PZ)
    _PQ.setFromRotationMatrix(_PM)
    group.quaternion.copy(_PQ)
    group.position.copy(contact.position).addScaledVector(_PX, retract)
  }
  function setSpin(angle) { rotor.rotation.z = angle }
  function setWet(v) { feltMat.uniforms.uWet.value = v }
  function dispose() {
    group.removeFromParent()
    for (const m of [steel, dark, brass, feltMat]) m.dispose?.()
  }
  return { group, rotor, setContact, setSpin, setWet, dispose }
}
