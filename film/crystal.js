// Colourless cut crystal in a dark neutral studio: a broad soft key, a soft
// top light, a cool fill and a hard back rim, with black flags everywhere
// else. The glass geometry comes from hikari-glass's new glass.js: every V cut
// is real geometry, and its `aCut` vertex attribute marks freshly cut grooves
// (which render as pale frosted glass until the polishing line clears them).
export function crystal(T) {
  return new T.ShaderMaterial({
    uniforms: {
      uPolishY: { value: -5 },     // grooves above this local height stay frosted
      uMist: { value: 0 },         // polishing line mist
      uLamp: { value: 0 },         // overhead hero lamp
      uExposure: { value: 1 },
      uFrostTone: { value: 0.66 }
    },
    vertexShader: `
      attribute float aCut;
      varying vec3 P, N, L;
      varying float vCut;
      void main() {
        L = position;
        vCut = aCut;
        P = (modelMatrix * vec4(position, 1.0)).xyz;
        N = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
      }`,
    fragmentShader: `
      varying vec3 P, N, L;
      varying float vCut;
      uniform float uPolishY, uMist, uLamp, uExposure, uFrostTone;
      #define ARC 0.3613
      float sq(float x) { return x * x; }
      float bell(float x) { return exp(-x * x); }
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      // Reflection environment: wide soft sources so facets shade smoothly,
      // plus one narrow hard strip for crystal sparkle.
      vec3 envRefl(vec3 d) {
        float a = atan(d.x, d.z);
        float y = d.y;
        vec3 c = vec3(0.012, 0.013, 0.016);
        // wide key softbox, front-left
        float kd = dot(d, normalize(vec3(-0.58, 0.34, 0.74)));
        c += vec3(1.0, 0.965, 0.905) * 1.20 * smoothstep(0.58, 0.97, kd);
        // soft overhead box
        float td = dot(d, normalize(vec3(0.05, 1.0, 0.12)));
        c += vec3(0.94, 0.95, 0.98) * 0.52 * smoothstep(0.70, 0.985, td);
        // cool fill strip, right
        c += vec3(0.74, 0.84, 1.0) * 0.95
             * bell((a - 1.52) * 3.4) * smoothstep(-0.28, 0.08, y) * (1.0 - smoothstep(0.44, 0.82, y));
        // hard back-right rim strip
        c += vec3(1.0, 0.985, 0.95) * 3.2 * bell((a - 2.48) * 8.5) * bell((y - 0.19) * 2.7);
        // warm bounce, low left
        c += vec3(1.0, 0.80, 0.58) * 0.42 * bell((a + 2.28) * 2.8)
             * smoothstep(0.02, -0.28, y) * (1.0 - smoothstep(-0.50, -0.88, y));
        // tall soft front window: a quiet vertical sheen through the clear body
        c += vec3(0.52, 0.58, 0.68) * 0.34 * bell((a - 0.30) * 2.1)
             * smoothstep(-0.45, 0.05, y) * (1.0 - smoothstep(0.50, 0.88, y));
        // gentle floor/horizon glow
        c += vec3(0.26, 0.27, 0.29) * 0.13 * bell((y - 0.02) * 4.5);
        // overhead hero lamp
        vec3 ld = normalize(vec3(-0.12, 1.0, 0.16));
        float l = max(dot(d, ld), 0.0);
        c += vec3(1.0, 0.955, 0.88) * (pow(l, 70.0) * 6.5 + pow(l, 8.0) * 0.28) * uLamp;
        return c;
      }
      // What the glass transmits: a dark room with the top lamp and a couple
      // of soft windows, so the body stays clear instead of milky.
      vec3 envTrans(vec3 d) {
        float y = d.y;
        vec3 c = vec3(0.0045, 0.0050, 0.0060);
        vec3 ld = normalize(vec3(-0.12, 1.0, 0.16));
        float l = max(dot(d, ld), 0.0);
        c += vec3(1.0, 0.955, 0.88) * (pow(l, 40.0) * 1.6 + pow(l, 8.0) * 0.07) * uLamp;
        float wd = dot(d, normalize(vec3(-0.55, 0.20, -0.81)));
        c += vec3(0.68, 0.80, 0.96) * 0.34 * smoothstep(0.86, 0.995, wd);
        float wm = dot(d, normalize(vec3(0.72, -0.16, 0.67)));
        c += vec3(1.0, 0.82, 0.60) * 0.22 * smoothstep(0.88, 0.995, wm);
        c += vec3(0.014, 0.016, 0.020) * (0.40 + 0.60 * clamp(y + 0.4, 0.0, 1.0));
        return c;
      }
      vec3 envGlint(vec3 d) {
        float lk = pow(max(dot(d, normalize(vec3(-0.58, 0.34, 0.74))), 0.0), 70.0) * 1.7
                 + pow(max(dot(d, normalize(vec3(0.05, 1.0, 0.12))), 0.0), 80.0) * 1.3
                 + pow(max(dot(d, normalize(vec3(0.45, 0.30, -0.84))), 0.0), 100.0) * 1.5
                 + pow(max(dot(d, normalize(vec3(-0.55, 0.20, -0.81))), 0.0), 60.0) * 0.7;
        return vec3(1.0, 0.965, 0.92) * lk;
      }
      void main() {
        vec3 v = normalize(cameraPosition - P);
        vec3 n = normalize(N);
        if (!gl_FrontFacing) n = -n;
        float radial = length(L.xz);
        vec3 rHat = normalize(vec3(L.x, 0.0, L.z) + vec3(1e-6));
        vec3 tHat = vec3(L.z, 0.0, -L.x) / max(radial, 1e-4);
        float outer = smoothstep(0.0, 0.30, dot(n, rHat));
        float facing = clamp(dot(n, v), 0.0, 1.0);
        float fres = 0.04 + 0.96 * pow(1.0 - facing, 5.0);

        // reflection
        vec3 r = reflect(-v, n);
        vec3 refl = envRefl(r);

        // refraction into the glass and out through the far wall
        vec3 t = refract(-v, n, 0.6575);
        float path;
        float a2 = dot(t.xz, t.xz);
        if (a2 > 0.02) {
          float b2 = 2.0 * dot(P.xz, t.xz);
          float Reff = 0.925;
          float c2 = dot(P.xz, P.xz) - Reff * Reff;
          float disc = max(b2 * b2 - 4.0 * a2 * c2, 0.0);
          path = max((-b2 + sqrt(disc)) / (2.0 * a2), 0.02);
        } else {
          path = 0.52;
        }
        path = min(path, 2.4);
        vec3 farP = P + t * path;
        vec3 rFar = normalize(vec3(farP.x, 0.0, farP.z) + vec3(1e-6));
        vec3 tFar = normalize(vec3(farP.z, 0.0, -farP.x) + vec3(1e-6));
        vec3 back = rFar;
        vec3 b = reflect(t, back);
        vec3 exG = refract(t, back, 0.6575);
        vec3 exR = refract(t, back, 0.6470);
        vec3 exB = refract(t, back, 0.6680);
        vec3 tr;
        if (dot(exG, exG) < 0.01) {
          tr = envTrans(b);
        } else {
          tr = vec3(envTrans(exR).r, envTrans(exG).g, envTrans(exB).b);
        }
        // thick solid foot gathers and bounces light
        float base = 1.0 - smoothstep(0.08, 0.58, L.y);
        vec3 foot = envGlint(normalize(vec3(r.x, -max(r.y, 0.10) - 0.18, r.z)));
        tr += envTrans(normalize(vec3(t.x, -0.35, t.z))) * base * 0.6;
        tr += foot * base * 0.9;
        tr += envGlint(normalize(b + rFar * 0.5)) * 0.20;

        vec3 tint = vec3(0.975, 0.995, 1.0);
        vec3 core = tr * tint;
        vec3 c = mix(core, refl, fres);
        c += refl * 0.05;
        // crisp glints from the hard strip
        float glint = pow(max(dot(r, normalize(vec3(-0.62, 0.42, 0.66))), 0.0), 110.0)
                    + pow(max(dot(r, normalize(vec3(0.45, 0.30, -0.84))), 0.0), 150.0) * 0.8;
        c += vec3(1.0, 0.97, 0.92) * glint * 1.9;
        c += refl * 0.07 * pow(1.0 - facing, 2.0);

        // polishing state: freshly cut grooves are frosted until the line clears them
        float band = smoothstep(0.55, 0.585, L.y) * (1.0 - smoothstep(2.055, 2.085, L.y));
        float unpolished = smoothstep(uPolishY - 0.032, uPolishY + 0.032, L.y);
        float frost = clamp(vCut, 0.0, 1.0) * unpolished * outer;
        float grainA = vnoise(vec2((L.x + L.z) * 150.0, L.y * 150.0));
        float grainB = 0.62 * vnoise(vec2(L.x * 270.0 + L.z * 55.0, L.y * 270.0))
                     + 0.38 * vnoise(vec2(L.x * 570.0 - L.z * 80.0, L.y * 570.0 + 3.7));

        // polishing line: a bright frothy band that clears the frost behind it
        float mist = exp(-sq((L.y - uPolishY) / 0.050)) * band * outer * uMist;
        c += vec3(0.90, 0.92, 0.95) * mist * (0.26 + 0.5 * grainB + 0.22 * grainA);
        c += vec3(1.0) * pow(grainB, 12.0) * mist * 0.8;

        // frosted (ground) glass: diffuse, pale, finely grained
        float ndl = max(dot(n, normalize(vec3(-0.35, 0.72, 0.6))), 0.0);
        vec3 matte = vec3(uFrostTone) * (0.26 + 0.74 * ndl) * (0.82 + 0.18 * grainB);
        matte += vec3(0.92, 0.92, 0.90) * pow(grainA, 9.0) * 0.22;
        matte += envRefl(reflect(-v, normalize(n + vec3(grainB - 0.5, grainA - 0.5, 0.0) * 0.45))) * 0.18;
        c = mix(c, matte, clamp(frost, 0.0, 1.0) * 0.95);

        // gentle contact darkening keeps the silhouette legible
        c *= 0.86 + 0.14 * smoothstep(0.0, 0.45, facing);
        gl_FragColor = vec4(max(c * uExposure, 0.0), 1.0);
      }`
  })
}

// Depth-aware macro focus with highlight bloom and a soft vignette.
export function lens(T, target) {
  return new T.ShaderMaterial({
    uniforms: {
      image: { value: target.texture }, depthMap: { value: target.depthTexture },
      focus: { value: 1 }, aperture: { value: 1 }, pixel: { value: new T.Vector2() },
      uBloom: { value: 0.0 }
    },
    vertexShader: `varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      varying vec2 u;
      uniform sampler2D image, depthMap;
      uniform float focus, aperture, uBloom;
      uniform vec2 pixel;
      void main() {
        float z = texture2D(depthMap, u).x;
        float d = 0.03 / max(1.0 - z * 0.99925, 1e-4);
        float rad = min(6.0, abs(d - focus) * aperture);
        vec3 c = texture2D(image, u).rgb;
        vec3 glow = vec3(0.0);
        if (rad > 0.55) {
          vec2 a = vec2(0.74, 0.67);
          float w = 1.0;
          for (int i = 1; i <= 16; i++) {
            a = mat2(-0.7374, 0.6755, -0.6755, -0.7374) * a;
            vec3 s = texture2D(image, u + a * sqrt(float(i) / 16.0) * pixel * rad).rgb;
            float f = 1.0 + min(1.3, dot(s, vec3(0.33)) * 0.95);
            c += s * f;
            w += f;
            glow += max(s - vec3(0.65), vec3(0.0));
          }
          c /= w;
          glow = glow / 16.0;
        }
        if (uBloom > 0.001) {
          vec3 b = vec3(0.0);
          for (int i = 1; i <= 12; i++) {
            float ang = float(i) * 2.39996;
            vec2 off = vec2(cos(ang), sin(ang)) * sqrt(float(i) / 12.0);
            vec3 s = texture2D(image, u + off * pixel * 11.0).rgb;
            b += max(s - vec3(0.7), vec3(0.0));
          }
          c += b / 12.0 * uBloom * 1.4;
        }
        c += glow * 0.35;
        c *= 1.0 - 0.72 * dot(u - 0.5, u - 0.5);
        c = c * (1.0 + c * 0.30) / (1.0 + c);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  })
}
