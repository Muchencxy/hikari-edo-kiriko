// Three r160. Neutral crystal-studio lighting for the wide cut goblet.
// The glass rotates about +Y, the camera looks from +Z, and the rig stays
// outside the glass group so every projection is anchored in world space.
export function createLight({ THREE, scene, radius = 1, height = 4.4, floorY = 0,
                              facets = 24, intensity = 105 }) {
  const rig = new THREE.Group();
  rig.name = 'HIKARI light';
  rig.position.y = floorY;

  // Soft overhead key. Its axis intersects the tabletop near the glass foot so
  // the tall shadow and the refracted fan fall toward the front right.
  const distance = height * 2.45;
  const spot = new THREE.SpotLight(0xfff4e8, 0,
    0, Math.atan2(2.85 * radius, distance), 0.82, 2);
  spot.position.set(-1.62 * radius, distance, -0.94 * radius);
  spot.target.position.set(0, 0, 0);
  rig.add(spot, spot.target);

  const uniforms = {
    powerLevel: { value: 0 }, reveal: { value: 0 },
    yaw: { value: 0 }, cuts: { value: facets }
  };
  function layer(width, depth, shader, order, blending) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms,
        blending: blending ?? (order === -1 ? THREE.AdditiveBlending : THREE.NormalBlending),
        vertexShader: `
          varying vec2 st;
          void main() {
            st = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
          }`,
        fragmentShader: `
          varying vec2 st;
          uniform float powerLevel, reveal, yaw, cuts;
          float bell(float x) { return exp(-x*x); }
          float hash(vec2 p) {
            vec3 a = fract(p.xyx * vec3(.1031, .1030, .0973));
            a += dot(a, a.yzx + 33.33);
            return fract((a.x + a.y) * a.z);
          }
          void main() {
            ${shader}
          }`
      }));
    mesh.renderOrder = order;
    rig.add(mesh);
    return mesh;
  }

  // Tabletop: a dark neutral studio surface under a soft top light. The thick
  // foot blocks direct light while the cut body folds it into an eight-point
  // star caustic with a dense diamond lattice, carried by the glass yaw. Two
  // fixed black cards trim the outer pool and keep the highlights restrained.
  const table = layer(18 * radius, 18 * radius, `
    vec2 p = (st - .5) * 18.;
    float r = length(p);
    float n = clamp(floor(cuts + .5), 6., 48.);
    float grain = hash(floor(p * 347.)) * .55 + hash(floor(p * 71.)) * .45;

    // Light travel on the table plane: from the key at back-left toward front-right.
    vec2 sun = normalize(vec2(1.65, -0.96));
    vec2 side = vec2(-sun.y, sun.x);

    // Elliptical falloff of the overhead spot, with a soft shoulder.
    float pr = length(p * vec2(.99, 1.05));
    float pool = bell(pr * .445);
    float core = bell(pr * .285);

    // Black flags: two fixed soft cards carving the pool edges.
    float cardA = 1. - smoothstep(.58, 1.02, abs(dot(p, normalize(vec2(.94, .34))) - 2.42));
    float cardB = 1. - smoothstep(.50, .94, abs(dot(p, normalize(vec2(.86, .51))) + 2.54));
    float cards = (1. - .52 * cardA) * (1. - .44 * cardB);

    // Contact shadow of the thick foot and the cast shadow trailing toward sun.
    float foot = smoothstep(.60, .97, length(p - sun * .08));
    vec2 sp = p - sun * .42;
    float shadowCast = smoothstep(.14, 1.08, length(vec2(dot(sp, sun) / 1.30, dot(sp, side) / .95)));
    float occ = mix(.18, 1., shadowCast) * mix(.09, 1., foot);

    vec3 surface = vec3(.0158, .0150, .0142) * (.74 + .26 * grain);
    surface += powerLevel * vec3(.296, .288, .276) * (pool * (.64 + .36 * core) * cards * occ) * 0.85;

    // The star cut projects an eight-point envelope with nested caustic
    // crests, while the diamond cut fills each petal with a crossing lattice.
    // Everything is sampled in glass-local polar coordinates so it turns with
    // the goblet and the crests slide across the table as the yaw changes.
    vec2 q = p - sun * .30;
    float d = length(q);
    float a0 = atan(q.y, q.x);
    float a = a0 - yaw;
    float star = .5 + .5 * cos(8. * a + .30 * sin(3. * a + .5));
    float tip = pow(star, 1.70);
    float facet = .5 + .5 * cos(n * a + .90 * sin(2. * a) + 1.30);
    float R = 1.36 + 1.04 * tip + .10 * facet + .07 * sin(2. * a + .8);
    float span = d - R;

    // Antialiased crest width, broadened by a little tabletop diffusion.
    float aa = fwidth(span);
    float ws = sqrt((.024 + .018 * abs(span)) * (.024 + .018 * abs(span)) + .60 * aa * aa);
    float disp = .011 + .013 * abs(span);
    float c1 = bell(span / ws);
    float c1r = bell((span + disp) / ws);
    float c1b = bell((span - disp) / ws);
    float c2 = bell((span + .30 + .05 * sin(5. * a + 1.9)) / (ws * 1.7));
    float c3 = bell((span + .62 - .04 * sin(4. * a + .7)) / (ws * 2.3));
    vec3 starCore = vec3(c1r, c1, c1b) * .62;
    vec3 starSoft = vec3(1., .972, .930) * (c2 * .60 + c3 * .30) * .34;

    // Soft spokes through the star tips with restrained radial beads.
    float ray = pow(.5 + .5 * cos(8. * a + .26 * sin(3. * a + .4)), 9.);
    float bead = .50 + .50 * cos(span * 24. + 2.2 * sin(2. * a + 1.1));
    float rayMask = smoothstep(.80, 1.32, d) * (1. - smoothstep(R - .10, R + .58, d));
    vec3 rays = vec3(1., .965, .920) * (ray * rayMask * (.42 + .58 * bead)) * .20;

    // Dense diamond lattice kept inside the star petals.
    float nl = clamp(floor(n * .5 + .5), 6., 18.);
    float k1 = nl * a + 10.5 * d + .45 * sin(3. * a + .8);
    float k2 = nl * a - 10.5 * d - .45 * sin(2. * a - .5);
    float wl0 = .30 + .12 * abs(d - 1.7);
    float f1 = fwidth(k1), f2 = fwidth(k2);
    float w1 = sqrt(wl0 * wl0 + .70 * f1 * f1);
    float w2 = sqrt(wl0 * wl0 + .70 * f2 * f2);
    float lat1 = bell(sin(k1) / w1) * (.32 / w1);
    float lat2 = bell(sin(k2) / w2) * (.32 / w2);
    float latEnv = smoothstep(.74, 1.16, d) * (1. - smoothstep(R + .10, R + .72, d));
    latEnv *= .62 + .38 * sin(6. * d + 1.7 * a0 - .6);
    vec3 lattice = vec3(1., .972, .930) * ((lat1 + lat2) * .55 + lat1 * lat2 * 1.40) * latEnv * .20;

    float bias = .80 + .20 * cos(a0 + .53);
    float contact = mix(.10, 1., smoothstep(.58, 1.00, r));
    vec3 caus = starCore + starSoft + rays + lattice;
    caus *= bias * cards * contact * (1. - .28 * (1. - shadowCast));
    surface += powerLevel * caus * 6.2;

    float edge = 1. - smoothstep(4.9, 8.85, r);
    gl_FragColor = vec4(surface, reveal * edge);
  `, -2);
  table.name = 'table';
  table.rotation.x = -Math.PI / 2;
  table.position.y = -.002 * radius;

  // A whisper of neutral haze falling from the key, with soft strands.
  const beam = layer(6 * radius, distance, `
    float y = st.y;
    float x = ((st.x - .5) * 6. + 1.58 * y) / (1.70 * (1. - y) + .11);
    float core = bell(1.24 * x);
    float halo = bell(2.52 * x);
    float strand = .84 + .16 * sin(x * 9. + y * 7.8) * sin(x * 4. - y * 3.1);
    float density = (core * .72 + halo * .28) * strand;
    density *= smoothstep(0., .30, y) * (1. - smoothstep(.62, .97, y));
    gl_FragColor = vec4(.905, .890, .862, powerLevel * density * (.046 + .165 * y));
  `, -1);
  beam.name = 'beam';
  beam.position.set(0, distance / 2, -1.07 * radius);

  scene.add(rig);

  function update(progress, rotationY = 0) {
    const power = THREE.MathUtils.smoothstep(progress, .85, .94);
    const reveal = THREE.MathUtils.smoothstep(progress, .72, .82);
    uniforms.powerLevel.value = power;
    uniforms.reveal.value = reveal;
    uniforms.yaw.value = rotationY % (2 * Math.PI);
    table.visible = reveal > 0;
    beam.visible = power > 0;
    spot.intensity = intensity * power * (height / 4.4) ** 2;
  }
  function dispose() {
    rig.removeFromParent();
    for (const mesh of [table, beam]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    spot.dispose();
  }
  update(0);
  return { update, dispose, rig, spot, table, beam };
}
