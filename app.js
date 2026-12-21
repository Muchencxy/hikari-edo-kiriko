/* HIKARI — Edo Kiriko storefront interactions (vanilla JS, no dependencies). */
(function () {
  'use strict';

  const DATA = window.HIKARI;
  if (!DATA) return;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const money = (n) => '$' + Number(n).toLocaleString('en-US');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const productsById = new Map(DATA.products.map((p) => [p.id, p]));
  const patternsById = new Map(DATA.patterns.map((p) => [p.id, p]));
  const categoryLabel = new Map(DATA.categories.map((c) => [c.id, c.label]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* =====================================================================
     Pattern geometry — crisp SVG linework for the six cuts.
     Each function returns inner SVG markup on a 200 × 200 grid.
     ===================================================================== */
  const f = (n) => Math.round(n * 100) / 100;
  const pts = (arr) => arr.map((p) => f(p[0]) + ',' + f(p[1])).join(' ');
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  function hexVertices(cx, cy, s) {
    const vs = [];
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 2 + (k * Math.PI) / 3;
      vs.push([cx + s * Math.cos(a), cy + s * Math.sin(a)]);
    }
    return vs;
  }

  const MOTIFS = {
    asanoha() {
      const s = 42;
      const w = Math.sqrt(3) * s;
      const vStep = 1.5 * s;
      let out = '';
      for (let row = -1; row <= 4; row++) {
        const cy = row * vStep;
        const xoff = row & 1 ? w / 2 : 0;
        for (let col = -1; col <= 3; col++) {
          const cx = col * w + xoff;
          const vs = hexVertices(cx, cy, s);
          out += '<polygon points="' + pts(vs) + '"/>';
          for (let k = 0; k < 3; k++) {
            out += '<line x1="' + f(vs[k][0]) + '" y1="' + f(vs[k][1]) + '" x2="' + f(vs[k + 3][0]) + '" y2="' + f(vs[k + 3][1]) + '"/>';
          }
          for (let k = 0; k < 6; k++) {
            const a = vs[k];
            const b = vs[(k + 1) % 6];
            const c = [cx, cy];
            out += '<polygon points="' + pts([mid(a, b), mid(b, c), mid(c, a)]) + '"/>';
          }
        }
      }
      return out;
    },
    kikukiri() {
      const cx = 100;
      const cy = 100;
      const pt = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const petal = (a, r0, r1, spread) => {
        const p0 = pt(r0, a - spread);
        const tip = pt(r1, a);
        const p1 = pt(r0, a + spread);
        const c1 = pt(r0 + (r1 - r0) * 0.58, a - spread * 0.72);
        const c2 = pt(r0 + (r1 - r0) * 0.58, a + spread * 0.72);
        return (
          'M' + f(p0[0]) + ' ' + f(p0[1]) +
          ' Q' + f(c1[0]) + ' ' + f(c1[1]) + ' ' + f(tip[0]) + ' ' + f(tip[1]) +
          ' Q' + f(c2[0]) + ' ' + f(c2[1]) + ' ' + f(p1[0]) + ' ' + f(p1[1])
        );
      };
      let out = '';
      const N = 18;
      for (let i = 0; i < N; i++) {
        out += '<path d="' + petal((i * 2 * Math.PI) / N, 27, 94, (Math.PI / N) * 0.84) + '"/>';
      }
      for (let i = 0; i < N; i++) {
        out += '<path d="' + petal(((i + 0.5) * 2 * Math.PI) / N, 15, 63, (Math.PI / N) * 0.78) + '"/>';
      }
      out += '<circle cx="100" cy="100" r="13"/><circle cx="100" cy="100" r="3.6"/>';
      return out;
    },
    nanako() {
      let out = '';
      for (let row = 0; row < 9; row++) {
        const y = 12 + row * 22;
        const off = row & 1 ? 11 : 0;
        for (let col = 0; col < 10; col++) {
          const x = 8 + off + col * 22;
          if (x > 200) continue;
          out += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="5.2"/>';
        }
      }
      return out;
    },
    seigaiha() {
      const R = 34;
      const rowH = 18;
      let out = '';
      let row = 0;
      for (let y = R - 4; y < 236; y += rowH, row++) {
        const off = row & 1 ? R : 0;
        for (let x = -R + off - 22; x < 246; x += 2 * R) {
          out += '<path class="motif-bg" d="M' + f(x - R) + ' ' + f(y) + ' A' + R + ' ' + R + ' 0 0 1 ' + f(x + R) + ' ' + f(y) + ' Z"/>';
          const radii = [R, R * 0.68, R * 0.36];
          for (let i = 0; i < radii.length; i++) {
            const r = radii[i];
            out += '<path d="M' + f(x - r) + ' ' + f(y) + ' A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(x + r) + ' ' + f(y) + '"/>';
          }
        }
      }
      return out;
    },
    kagome() {
      const s = 40;
      const w = Math.sqrt(3) * s;
      const vStep = 1.5 * s;
      let out = '';
      for (let row = -1; row <= 4; row++) {
        const cy = row * vStep;
        const xoff = row & 1 ? w / 2 : 0;
        for (let col = -1; col <= 3; col++) {
          const cx = col * w + xoff;
          const vs = hexVertices(cx, cy, s);
          out += '<polygon points="' + pts(vs) + '"/>';
          out += '<polygon points="' + pts([vs[0], vs[2], vs[4]]) + '"/>';
          out += '<polygon points="' + pts([vs[1], vs[3], vs[5]]) + '"/>';
        }
      }
      return out;
    },
    yarai() {
      let out = '';
      for (let x = 8; x <= 200; x += 32) {
        out += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="200"/>';
        out += '<line x1="' + (x + 9) + '" y1="0" x2="' + (x + 9) + '" y2="200"/>';
      }
      const rails = [26, 74, 122, 170];
      rails.forEach((y) => {
        out += '<line x1="0" y1="' + y + '" x2="200" y2="' + y + '"/>';
        out += '<line x1="0" y1="' + (y + 5) + '" x2="200" y2="' + (y + 5) + '"/>';
      });
      for (let x = 8; x <= 200; x += 32) {
        rails.forEach((y) => {
          out += '<line x1="' + x + '" y1="' + (y + 5) + '" x2="' + (x + 9) + '" y2="' + y + '"/>';
        });
      }
      return out;
    },
  };

  function motifSVG(id, layerClass) {
    const fn = MOTIFS[id];
    if (!fn) return '';
    const cls = layerClass ? ' class="' + layerClass + '"' : '';
    return '<svg' + cls + ' viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + fn() + '</svg>';
  }

  /* =====================================================================
     Hero: faceted caustics generated from Subaru's star-cut geometry
     + featured piece + light parallax
     ===================================================================== */
  const SPECTRAL = ['#2BC4C9', '#E3B23C', '#D8435B'];
  function facetPt(cx, cy, r, deg) {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }
  // One crisp, flat-faceted refraction fan: hard-edged wedges split into radial
  // facet bands, each a solid spectral fill with its own alpha — no gradients.
  function facetFan(o) {
    const bands = o.bands || [[0, 0.28, 0.24], [0.28, 0.52, 0.38], [0.52, 0.78, 0.42], [0.78, 1, 0.22]];
    let out = '';
    o.angles.forEach((deg, i) => {
      const col = o.colors[i % o.colors.length];
      bands.forEach((b) => {
        const ra = o.r0 + (o.r1 - o.r0) * b[0];
        const rb = o.r0 + (o.r1 - o.r0) * b[1];
        const sa = o.spreadIn + (o.spreadOut - o.spreadIn) * b[0];
        const sb = o.spreadIn + (o.spreadOut - o.spreadIn) * b[1];
        const p1 = facetPt(o.cx, o.cy, ra, deg - sa);
        const p2 = facetPt(o.cx, o.cy, rb, deg - sb);
        const p3 = facetPt(o.cx, o.cy, rb, deg + sb);
        const p4 = facetPt(o.cx, o.cy, ra, deg + sa);
        out += '<polygon points="' + pts([p1, p2, p3, p4]) + '" fill="' + col + '" opacity="' + b[2] + '"/>';
      });
      const e1 = facetPt(o.cx, o.cy, o.r0, deg - o.spreadIn);
      const e2 = facetPt(o.cx, o.cy, o.r1, deg - o.spreadOut);
      out += '<line x1="' + f(e1[0]) + '" y1="' + f(e1[1]) + '" x2="' + f(e2[0]) + '" y2="' + f(e2[1]) + '" stroke="' + col + '" stroke-width="1" opacity="0.7"/>';
    });
    return out;
  }
  function starOverlay(cx, cy, r, cxStroke, cyStroke) {
    const tri = (offset) => {
      const ps = [0, 1, 2].map((k) => facetPt(cx, cy, r, -90 + offset + k * 120));
      return '<polygon points="' + pts(ps) + '" fill="none" stroke="' + (offset ? cyStroke : cxStroke) + '" stroke-width="1.2" opacity="0.55"/>';
    };
    return tri(0) + tri(60) + '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(r * 0.22) + '" fill="none" stroke="' + cyStroke + '" stroke-width="1" opacity="0.45"/>';
  }
  function buildHeroCaustics() {
    const host = $('[data-hero-caustics]');
    if (!host) return;
    const cx = 1253;
    const cy = 280;
    const angles = [];
    for (let i = 0; i < 9; i++) angles.push(98 + i * 6.2);
    const fan = facetFan({
      cx, cy, angles, colors: SPECTRAL,
      r0: 52, r1: 1120, spreadIn: 3.2, spreadOut: 9.4,
      bands: [[0, 0.24, 0.17], [0.24, 0.5, 0.29], [0.5, 0.78, 0.33], [0.78, 1, 0.17]],
    });
    const shards = [
      [548, 792, 30, '#2BC4C9'], [664, 844, 22, '#E3B23C'], [792, 798, 34, '#D8435B'],
      [918, 850, 20, '#2BC4C9'], [1022, 790, 26, '#E3B23C'], [1132, 858, 17, '#D8435B'],
    ].map(([x, y, r, c]) => '<polygon points="' + pts([[x - r, y], [x, y - r * 0.62], [x + r, y], [x, y + r * 0.62]]) + '" fill="' + c + '" opacity="0.28"/>').join('');
    host.innerHTML =
      '<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      fan +
      starOverlay(cx, cy, 128, '#E3B23C', '#2BC4C9') +
      shards +
      '</svg>';
  }
  // Crisp cut-derived caustic art for the dark grid note (no gradient smear).
  function causticTileSVG() {
    const angles = [];
    for (let i = 0; i < 8; i++) angles.push(108 + i * 7.6);
    const fan = facetFan({
      cx: 344, cy: 26, angles, colors: ['#2BC4C9', '#E3B23C', '#D8435B'],
      r0: 16, r1: 560, spreadIn: 2.2, spreadOut: 11,
      bands: [[0, 0.3, 0.16], [0.3, 0.58, 0.26], [0.58, 0.84, 0.22], [0.84, 1, 0.1]],
    });
    return (
      '<svg class="grid-note__art" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      fan +
      starOverlay(344, 26, 64, '#E3B23C', '#2BC4C9') +
      '</svg>'
    );
  }

  function renderFeatured() {
    const host = $('[data-featured-buy]');
    if (!host) return;
    const p = DATA.products.find((x) => x.featured) || DATA.products[0];
    host.innerHTML =
      '<div class="featured">' +
      '<div class="featured__line">' +
      '<span class="featured__name">' + esc(p.name) + '</span>' +
      '<span class="featured__pattern">' + esc(p.pattern) + ' · ' + esc(p.patternLong) + '</span>' +
      '<span class="featured__price">' + money(p.price) + '</span>' +
      '</div>' +
      '<div class="featured__actions">' +
      '<button class="btn btn--ink" type="button" data-add-to-cart="' + esc(p.id) + '">Add to cart</button>' +
      '<a class="link-arrow" href="#collection">See the collection</a>' +
      '</div>' +
      '</div>';
  }

  function setupHeroLight() {
    const hero = $('.hero');
    if (!hero || reduceMotion.matches || !finePointer.matches) return;
    let raf = null;
    hero.addEventListener('pointermove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty('--shift-x', (nx * -8).toFixed(1) + 'px');
        hero.style.setProperty('--shift-y', (ny * -6).toFixed(1) + 'px');
        const beams = $('.hero__caustics svg', hero);
        if (beams) beams.style.transform = 'translate3d(' + (nx * 10).toFixed(1) + 'px,' + (ny * 8).toFixed(1) + 'px,0)';
      });
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--shift-x', '0px');
      hero.style.setProperty('--shift-y', '0px');
      const beams = $('.hero__caustics svg', hero);
      if (beams) beams.style.transform = 'translate3d(0,0,0)';
    });
  }

  /* =====================================================================
     Pattern atlas + interactive light study
     ===================================================================== */
  let activePattern = 'asanoha';

  // Simplified at-rest icon drawings: fewer, larger elements so each cut reads at 40px.
  const ICON_MOTIFS = {
    kikukiri() {
      const cx = 100;
      const cy = 100;
      const pt = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const petal = (a, r0, r1, spread) => {
        const p0 = pt(r0, a - spread);
        const tip = pt(r1, a);
        const p1 = pt(r0, a + spread);
        const c1 = pt(r0 + (r1 - r0) * 0.58, a - spread * 0.72);
        const c2 = pt(r0 + (r1 - r0) * 0.58, a + spread * 0.72);
        return (
          'M' + f(p0[0]) + ' ' + f(p0[1]) +
          ' Q' + f(c1[0]) + ' ' + f(c1[1]) + ' ' + f(tip[0]) + ' ' + f(tip[1]) +
          ' Q' + f(c2[0]) + ' ' + f(c2[1]) + ' ' + f(p1[0]) + ' ' + f(p1[1])
        );
      };
      let out = '';
      const N = 12;
      for (let i = 0; i < N; i++) {
        out += '<path d="' + petal((i * 2 * Math.PI) / N, 34, 96, (Math.PI / N) * 0.72) + '"/>';
      }
      for (let i = 0; i < N; i++) {
        out += '<path d="' + petal(((i + 0.5) * 2 * Math.PI) / N, 18, 58, (Math.PI / N) * 0.62) + '"/>';
      }
      out += '<circle cx="100" cy="100" r="11"/>';
      return out;
    },
    nanako() {
      let out = '';
      for (let row = 0; row < 5; row++) {
        const y = 24 + row * 38;
        const off = row & 1 ? 19 : 0;
        for (let col = 0; col < 5; col++) {
          const x = 18 + off + col * 38;
          if (x > 194) continue;
          out += '<circle cx="' + x + '" cy="' + y + '" r="7.2"/>';
        }
      }
      return out;
    },
  };
  function motifIcon(id) {
    return ICON_MOTIFS[id] ? ICON_MOTIFS[id]() : MOTIFS[id]();
  }

  function setupPatterns() {
    const stage = $('#light-stage');
    if (!stage) return;
    const art = $('[data-stage-art]', stage);
    const rows = $$('.p-row');

    const setPattern = (id, opts) => {
      const pat = patternsById.get(id);
      if (!pat) return;
      activePattern = id;
      const markup = MOTIFS[id]();
      art.innerHTML =
        '<div class="light-stack" style="position:absolute;inset:0">' +
        '<svg class="light-layer light-layer--base" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + markup + '</svg>' +
        '<svg class="light-layer light-layer--chroma light-layer--aqua" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + markup + '</svg>' +
        '<svg class="light-layer light-layer--chroma light-layer--amber" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + markup + '</svg>' +
        '<svg class="light-layer light-layer--chroma light-layer--ruby" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + markup + '</svg>' +
        '</div>';
      stage.dataset.pattern = id;
      $('[data-stage-name]', stage).textContent = pat.romaji;
      $('[data-stage-en]', stage).textContent = pat.en;
      $('[data-stage-jp]', stage).textContent = pat.jp;
      rows.forEach((row) => {
        const on = row.dataset.patternBtn === id;
        row.classList.toggle('is-active', on);
        row.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (opts && opts.focusStage && !opts.fromPointer) stage.focus({ preventScroll: true });
    };

    rows.forEach((row) => {
      row.addEventListener('click', () => setPattern(row.dataset.patternBtn, { focusStage: false }));
    });

    // small motif icons
    $$('.p-row__motif').forEach((el) => {
      el.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">' + motifIcon(el.dataset.motif) + '</svg>';
    });

    // default state
    setPattern(activePattern);

    const moveLight = (clientX, clientY) => {
      const r = stage.getBoundingClientRect();
      const x = Math.min(94, Math.max(6, ((clientX - r.left) / r.width) * 100));
      const y = Math.min(92, Math.max(8, ((clientY - r.top) / r.height) * 100));
      stage.style.setProperty('--lx', x.toFixed(1) + '%');
      stage.style.setProperty('--ly', y.toFixed(1) + '%');
    };
    stage.addEventListener('pointermove', (e) => moveLight(e.clientX, e.clientY));
    stage.addEventListener('pointerdown', (e) => moveLight(e.clientX, e.clientY));

    // keyboard: arrows move the light; Home resets
    stage.addEventListener('keydown', (e) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      let x = parseFloat(getComputedStyle(stage).getPropertyValue('--lx')) || 54;
      let y = parseFloat(getComputedStyle(stage).getPropertyValue('--ly')) || 46;
      // CSS percentages; step in % of stage
      const step = e.shiftKey ? 12 : 6;
      if (e.key === 'ArrowLeft') x -= step;
      if (e.key === 'ArrowRight') x += step;
      if (e.key === 'ArrowUp') y -= step;
      if (e.key === 'ArrowDown') y += step;
      if (e.key === 'Home') { x = 54; y = 46; }
      x = Math.min(94, Math.max(6, x));
      y = Math.min(92, Math.max(8, y));
      stage.style.setProperty('--lx', x + '%');
      stage.style.setProperty('--ly', y + '%');
    });

    // hero strip jump links select the cut too
    $$('[data-pattern-jump]').forEach((a) => {
      a.addEventListener('click', () => {
        setPattern(a.dataset.patternJump);
      });
    });
  }

  /* =====================================================================
     Collection grid + filters
     ===================================================================== */
  let currentFilter = 'all';

  function cardHTML(p) {
    const cat = categoryLabel.get(p.category) || '';
    return (
      '<article class="card" data-product="' + esc(p.id) + '">' +
      '<button class="card__media" type="button" data-quickview="' + esc(p.id) + '" aria-label="View ' + esc(p.name) + '">' +
      '<img src="' + esc(p.images[0]) + '" width="1300" height="1021" loading="lazy" decoding="async" alt="' + esc(p.name) + ' — ' + esc(p.patternLong) + ' in hand-cut Edo Kiriko crystal.">' +
      '</button>' +
      '<div class="card__body">' +
      '<div class="card__meta"><span>' + esc(p.pattern) + '</span>' + (p.isNew ? '<span class="card__badge">New</span>' : '<span>' + esc(cat) + '</span>') + '</div>' +
      '<h3 class="card__name"><button class="card__name-btn" type="button" data-quickview="' + esc(p.id) + '">' + esc(p.name) + '</button></h3>' +
      '<p class="card__tag">' + esc(p.tagline) + '</p>' +
      '<div class="card__foot">' +
      '<span class="card__price">' + money(p.price) + ' <span class="card__jpy">¥' + p.priceJpy.toLocaleString('en-US') + '</span></span>' +
      '<button class="card__add" type="button" data-add-to-cart="' + esc(p.id) + '">Add to cart</button>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderGrid() {
    const grid = $('#product-grid');
    if (!grid) return;
    const items = DATA.products.filter((p) => currentFilter === 'all' || p.category === currentFilter);
    const notes =
      currentFilter === 'all'
        ? '<a class="grid-note grid-note--dark" href="#patterns">' +
          causticTileSVG() +
          '<span class="grid-note__title">Find your cut.</span>' +
          '<span class="grid-note__text">Six patterns, one moving light. See how a single cut bends colour across the glass.</span>' +
          '<span class="grid-note__arrow">Move the light</span>' +
          '</a>' +
          '<a class="grid-note grid-note--light" href="#care">' +
          '<span class="grid-note__title">Cut to be used.</span>' +
          '<span class="grid-note__text">Hand-wash care, shipping and our breakage promise — everything for keeping crystal clear.</span>' +
          '<span class="grid-note__arrow">Care &amp; shipping</span>' +
          '</a>'
        : '';
    grid.innerHTML = items.map(cardHTML).join('') + notes;
    const status = $('[data-grid-status]');
    if (status) {
      status.textContent =
        currentFilter === 'all'
          ? DATA.products.length + ' hand-cut pieces · made by Kagami Crystal, Tokyo'
          : 'Showing ' + items.length + ' of ' + DATA.products.length + ' pieces · ' + categoryLabel.get(currentFilter);
    }
    $$('.chip[data-filter]').forEach((chip) => {
      const on = chip.dataset.filter === currentFilter;
      chip.classList.toggle('is-active', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setFilter(id) {
    if (!categoryLabel.has(id)) return;
    currentFilter = id;
    renderGrid();
  }

  function setupFilters() {
    $$('.chip[data-filter]').forEach((chip) => {
      chip.addEventListener('click', () => setFilter(chip.dataset.filter));
    });
    $$('[data-filter-link]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        setFilter(link.dataset.filterLink);
        const collection = $('#collection');
        if (collection) collection.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      });
    });
  }

  /* =====================================================================
     Toast
     ===================================================================== */
  let toastTimer = null;
  function showToast(message, actionLabel, actionFn) {
    const toast = $('[data-toast]');
    if (!toast) return;
    toast.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);
    if (actionLabel && actionFn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        actionFn();
        hideToast();
      });
      toast.appendChild(btn);
    }
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, actionLabel ? 6000 : 3200);
  }
  function hideToast() {
    const toast = $('[data-toast]');
    if (toast) toast.classList.remove('is-visible');
  }

  /* =====================================================================
     Cart
     ===================================================================== */
  const CART_KEY = 'hikari-cart-v1';
  let cart = loadCart();

  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((item) => item && productsById.has(item.id) && Number(item.qty) > 0)
        .map((item) => ({ id: item.id, qty: Math.min(99, Math.max(1, Math.floor(Number(item.qty)))) }));
    } catch (err) {
      return [];
    }
  }
  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (err) {
      /* storage can be unavailable; cart stays in memory */
    }
  }
  function cartCount() {
    return cart.reduce((n, i) => n + i.qty, 0);
  }
  function cartSubtotal() {
    return cart.reduce((sum, i) => sum + productsById.get(i.id).price * i.qty, 0);
  }
  function addToCart(id, qty) {
    const p = productsById.get(id);
    if (!p) return;
    const add = Math.max(1, Math.floor(qty || 1));
    const found = cart.find((i) => i.id === id);
    if (found) found.qty = Math.min(99, found.qty + add);
    else cart.push({ id, qty: add });
    saveCart();
    syncCart();
    showToast('Added — ' + p.name, 'View bag', openCart);
  }
  function setQty(id, qty) {
    const found = cart.find((i) => i.id === id);
    if (!found) return;
    const n = Math.max(0, Math.min(99, Math.floor(qty)));
    if (n === 0) cart = cart.filter((i) => i.id !== id);
    else found.qty = n;
    saveCart();
    syncCart();
  }

  function cartItemHTML(item) {
    const p = productsById.get(item.id);
    if (!p) return '';
    return (
      '<div class="cart-item" data-cart-id="' + esc(p.id) + '">' +
      '<div class="cart-item__img"><img src="' + esc(p.images[0]) + '" width="1300" height="1021" loading="lazy" alt=""></div>' +
      '<div>' +
      '<p class="cart-item__name">' + esc(p.name) + '</p>' +
      '<p class="cart-item__meta">' + esc(p.pattern) + ' · ' + esc(p.patternLong) + '</p>' +
      '<div class="qty" role="group" aria-label="Quantity for ' + esc(p.name) + '">' +
      '<button type="button" data-qty-dec aria-label="Decrease quantity of ' + esc(p.name) + '">−</button>' +
      '<span aria-live="polite">' + item.qty + '</span>' +
      '<button type="button" data-qty-inc aria-label="Increase quantity of ' + esc(p.name) + '">+</button>' +
      '</div>' +
      '</div>' +
      '<div class="cart-item__right">' +
      '<span class="cart-item__price">' + money(p.price * item.qty) + '</span>' +
      '<button class="cart-item__remove" type="button" data-remove-item>Remove</button>' +
      '</div>' +
      '</div>'
    );
  }

  function syncCart() {
    const count = cartCount();
    const subtotal = cartSubtotal();
    const threshold = DATA.brand.freeShippingAt;

    // header
    $$('[data-cart-count]').forEach((el) => { el.textContent = String(count); });
    const bagBtn = $('[data-open-cart]');
    if (bagBtn) bagBtn.setAttribute('aria-label', 'Open cart, ' + count + (count === 1 ? ' item' : ' items'));

    // drawer
    const itemsEl = $('[data-cart-items]');
    const emptyEl = $('[data-cart-empty]');
    const footEl = $('[data-cart-foot]');
    const shipEl = $('[data-cart-ship]');
    if (itemsEl) {
      itemsEl.innerHTML = cart.map(cartItemHTML).join('');
      itemsEl.hidden = cart.length === 0;
    }
    if (emptyEl) emptyEl.hidden = cart.length !== 0;
    if (footEl) footEl.hidden = cart.length === 0;
    if (shipEl) {
      shipEl.hidden = cart.length === 0;
      if (cart.length) {
        const remaining = Math.max(0, threshold - subtotal);
        const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
        shipEl.innerHTML =
          (remaining > 0
            ? 'Add <strong>' + money(remaining) + '</strong> for complimentary express shipping.'
            : '<strong>Complimentary express shipping included.</strong>') +
          '<div class="ship-bar" role="presentation"><i style="width:' + pct + '%"></i></div>';
      }
    }
    const subEl = $('[data-cart-subtotal]');
    if (subEl) subEl.textContent = money(subtotal);

    // checkout summary (if populated)
    syncCheckoutSummary();
  }

  /* =====================================================================
     Product quick view
     ===================================================================== */
  const quickview = $('#quickview');
  let qvState = { id: null, qty: 1, imgIndex: 0 };

  function openQuickview(id) {
    const p = productsById.get(id);
    if (!p || !quickview) return;
    qvState = { id, qty: 1, imgIndex: 0 };
    const content = $('[data-quickview-content]', quickview);
    const thumbs = p.images
      .map(
        (src, i) =>
          '<button type="button" data-qv-thumb="' + i + '"' + (i === 0 ? ' class="is-active"' : '') + ' aria-label="Show image ' + (i + 1) + ' of ' + p.images.length + '">' +
          '<img src="' + esc(src) + '" width="1300" height="1021" alt="" loading="lazy"></button>'
      )
      .join('');
    const details = p.details
      .map((d) => '<div><dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd></div>')
      .join('');
    content.innerHTML =
      '<button class="icon-btn qv__close" type="button" data-close-quickview aria-label="Close product details">Close</button>' +
      '<div class="qv__media">' +
      '<div class="qv__main"><img data-qv-main src="' + esc(p.images[0]) + '" width="1300" height="1021" alt="' + esc(p.name) + ' — ' + esc(p.patternLong) + ' in hand-cut Edo Kiriko crystal."></div>' +
      (p.images.length > 1 ? '<div class="qv__thumbs" role="group" aria-label="Product images">' + thumbs + '</div>' : '') +
      '</div>' +
      '<div class="qv__body">' +
      '<h2 class="qv__title" id="qv-title">' + esc(p.name) + '</h2>' +
      '<p class="qv__pattern">' + esc(p.pattern) + ' — ' + esc(p.patternLong) + '</p>' +
      '<p class="qv__price">' + money(p.price) + ' <small>≈ ¥' + p.priceJpy.toLocaleString('en-US') + ' (tax included)</small></p>' +
      '<p class="qv__desc">' + esc(p.description) + '</p>' +
      '<dl class="qv__details">' + details + '</dl>' +
      '<div class="qv__buy">' +
      '<div class="qty" role="group" aria-label="Quantity">' +
      '<button type="button" data-qv-minus aria-label="Decrease quantity">−</button>' +
      '<span data-qv-qty aria-live="polite">1</span>' +
      '<button type="button" data-qv-plus aria-label="Increase quantity">+</button>' +
      '</div>' +
      '<button class="btn btn--ink" type="button" data-qv-add>Add to cart</button>' +
      '</div>' +
      '<p class="qv__note">Ships from Tokyo in 5–7 working days, double-boxed and insured. Gift note available at checkout. USD price is an indicative conversion from the maker’s JPY retail price.</p>' +
      '</div>';
    if (typeof quickview.showModal === 'function') quickview.showModal();
    else quickview.setAttribute('open', '');
  }
  function closeQuickview() {
    if (!quickview) return;
    if (typeof quickview.close === 'function' && quickview.open) quickview.close();
    else quickview.removeAttribute('open');
  }
  function setQvQty(n) {
    qvState.qty = Math.max(1, Math.min(99, n));
    const el = $('[data-qv-qty]', quickview);
    if (el) el.textContent = String(qvState.qty);
  }
  function setQvImage(i) {
    const p = productsById.get(qvState.id);
    if (!p) return;
    qvState.imgIndex = Math.max(0, Math.min(p.images.length - 1, i));
    const main = $('[data-qv-main]', quickview);
    if (main) main.src = p.images[qvState.imgIndex];
    $$('[data-qv-thumb]', quickview).forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.qvThumb) === qvState.imgIndex);
    });
  }

  function setupQuickview() {
    if (!quickview) return;
    quickview.addEventListener('click', (e) => {
      if (e.target === quickview) { closeQuickview(); return; }
      const thumb = e.target.closest('[data-qv-thumb]');
      if (thumb) { setQvImage(Number(thumb.dataset.qvThumb)); return; }
      if (e.target.closest('[data-qv-minus]')) { setQvQty(qvState.qty - 1); return; }
      if (e.target.closest('[data-qv-plus]')) { setQvQty(qvState.qty + 1); return; }
      if (e.target.closest('[data-close-quickview]')) { closeQuickview(); return; }
      if (e.target.closest('[data-qv-add]')) {
        const id = qvState.id;
        const qty = qvState.qty;
        closeQuickview();
        if (id) addToCart(id, qty);
      }
    });
  }

  /* =====================================================================
     Cart drawer
     ===================================================================== */
  const cartDialog = $('#cart-dialog');

  function openCart() {
    if (!cartDialog) return;
    syncCart();
    if (typeof cartDialog.showModal === 'function') cartDialog.showModal();
    else cartDialog.setAttribute('open', '');
  }
  function closeCart() {
    if (!cartDialog) return;
    if (typeof cartDialog.close === 'function' && cartDialog.open) cartDialog.close();
    else cartDialog.removeAttribute('open');
  }

  function setupCart() {
    document.addEventListener('click', (e) => {
      const opener = e.target.closest('[data-open-cart]');
      if (opener) { openCart(); return; }
      const addBtn = e.target.closest('[data-add-to-cart]');
      if (addBtn) {
        addToCart(addBtn.dataset.addToCart, 1);
        const original = addBtn.textContent;
        if (addBtn.classList.contains('card__add')) {
          addBtn.textContent = 'Added ✓';
          setTimeout(() => { addBtn.textContent = original === 'Added ✓' ? 'Add to cart' : original; }, 1400);
        }
        return;
      }
      const qv = e.target.closest('[data-quickview]');
      if (qv) { openQuickview(qv.dataset.quickview); return; }
      if (e.target.closest('[data-close-cart]')) {
        const wasEmpty = !$('[data-cart-empty]')?.hidden;
        closeCart();
        if (wasEmpty) {
          const collection = $('#collection');
          if (collection) collection.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
        }
      }
    });

    if (cartDialog) {
      cartDialog.addEventListener('click', (e) => {
        if (e.target === cartDialog) { closeCart(); return; }
        const row = e.target.closest('[data-cart-id]');
        if (!row) return;
        const id = row.dataset.cartId;
        const item = cart.find((i) => i.id === id);
        if (!item) return;
        if (e.target.closest('[data-qty-inc]')) { setQty(id, item.qty + 1); return; }
        if (e.target.closest('[data-qty-dec]')) { setQty(id, item.qty - 1); return; }
        if (e.target.closest('[data-remove-item]')) { setQty(id, 0); return; }
      });
    }
  }

  /* =====================================================================
     Demo checkout
     ===================================================================== */
  const checkoutDialog = $('#checkout-dialog');
  const checkoutForm = $('[data-checkout-form]');
  let lastOrderSummary = '';

  function syncCheckoutSummary() {
    const itemsEl = $('[data-checkout-items]');
    if (!itemsEl) return;
    if (!itemsEl.dataset.built) return;
    itemsEl.innerHTML = cart
      .map((i) => {
        const p = productsById.get(i.id);
        return '<div class="checkout__item"><span>' + esc(p.name) + '<small>Qty ' + i.qty + ' · ' + esc(p.pattern) + '</small></span><span>' + money(p.price * i.qty) + '</span></div>';
      })
      .join('');
    const totalEl = $('[data-checkout-total]');
    if (totalEl) totalEl.textContent = money(cartSubtotal());
  }

  function openCheckout() {
    if (!checkoutDialog) return;
    if (!cart.length) {
      showToast('Your bag is empty — add a piece first.');
      return;
    }
    closeCart();
    // reset view
    const body = $('[data-checkout-body]', checkoutDialog);
    const done = $('[data-checkout-done]', checkoutDialog);
    const errorEl = $('[data-checkout-error]', checkoutDialog);
    if (body) body.hidden = false;
    if (done) done.hidden = true;
    if (errorEl) errorEl.hidden = true;
    if (checkoutForm) {
      checkoutForm.reset();
      $$('[aria-invalid="true"]', checkoutForm).forEach((el) => el.removeAttribute('aria-invalid'));
    }
    const itemsEl = $('[data-checkout-items]');
    if (itemsEl) itemsEl.dataset.built = '1';
    syncCheckoutSummary();
    if (typeof checkoutDialog.showModal === 'function') checkoutDialog.showModal();
    else checkoutDialog.setAttribute('open', '');
    const first = checkoutForm && checkoutForm.querySelector('input');
    if (first) setTimeout(() => first.focus(), 60);
  }
  function closeCheckout() {
    if (!checkoutDialog) return;
    if (typeof checkoutDialog.close === 'function' && checkoutDialog.open) checkoutDialog.close();
    else checkoutDialog.removeAttribute('open');
  }

  function validateCheckout() {
    if (!checkoutForm) return { ok: false, first: null, message: 'Form unavailable.' };
    const fields = $$('input[required], select[required]', checkoutForm);
    let firstInvalid = null;
    let message = '';
    fields.forEach((field) => {
      field.removeAttribute('aria-invalid');
      const val = field.value.trim();
      let bad = !val;
      let note = 'Please complete every required field.';
      if (!bad && field.type === 'email') {
        bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
        note = 'Please enter a valid email address.';
      }
      if (bad) {
        field.setAttribute('aria-invalid', 'true');
        if (!firstInvalid) { firstInvalid = field; message = note; }
      }
    });
    return { ok: !firstInvalid, first: firstInvalid, message };
  }

  function setupCheckout() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-checkout]')) { openCheckout(); return; }
      if (e.target.closest('[data-close-checkout]')) { closeCheckout(); }
    });
    if (checkoutDialog) {
      checkoutDialog.addEventListener('click', (e) => {
        if (e.target === checkoutDialog) closeCheckout();
      });
    }
    if (!checkoutForm) return;
    checkoutForm.addEventListener('input', (e) => {
      if (e.target && e.target.hasAttribute && e.target.hasAttribute('aria-invalid')) {
        e.target.removeAttribute('aria-invalid');
      }
    });
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const errorEl = $('[data-checkout-error]', checkoutForm.parentElement || checkoutDialog);
      const result = validateCheckout();
      if (!result.ok) {
        if (errorEl) {
          errorEl.textContent = result.message || 'Please check the highlighted fields.';
          errorEl.hidden = false;
        }
        if (result.first) result.first.focus();
        return;
      }
      if (errorEl) errorEl.hidden = true;
      const name = (checkoutForm.elements.firstName.value + ' ' + checkoutForm.elements.lastName.value).trim();
      const email = checkoutForm.elements.email.value.trim();
      const total = cartSubtotal();
      const count = cartCount();
      const lines = cart
        .map((i) => {
          const p = productsById.get(i.id);
          return i.qty + ' × ' + p.name + ' (' + money(p.price * i.qty) + ')';
        })
        .join(', ');
      lastOrderSummary = 'A demo order for ' + name + ' (' + email + '): ' + lines + '. Total ' + money(total) + '.';

      // write the demo order to local storage so the demo has a record
      try {
        const orders = JSON.parse(localStorage.getItem('hikari-demo-orders-v1') || '[]');
        orders.push({ at: new Date().toISOString(), name, email, items: cart.map((i) => ({ ...i })), total, count });
        localStorage.setItem('hikari-demo-orders-v1', JSON.stringify(orders.slice(-20)));
      } catch (err) { /* ignore */ }

      const done = $('[data-checkout-done]', checkoutDialog);
      const body = $('[data-checkout-body]', checkoutDialog);
      const summaryEl = $('[data-checkout-summary]', checkoutDialog);
      if (summaryEl) summaryEl.textContent = lastOrderSummary;
      if (body) body.hidden = true;
      if (done) done.hidden = false;
      cart = [];
      saveCart();
      syncCart();
      const heading = $('.checkout__done h3', checkoutDialog);
      if (heading) heading.focus && heading.focus();
    });
  }

  /* =====================================================================
     Mobile menu
     ===================================================================== */
  function setupMenu() {
    const dialog = $('#menu-dialog');
    if (!dialog) return;
    const open = () => {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    };
    const close = () => {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
    };
    $$('[data-open-menu]').forEach((btn) => btn.addEventListener('click', open));
    $$('[data-close-menu]', dialog).forEach((btn) => btn.addEventListener('click', close));
    $$('[data-menu-link]', dialog).forEach((link) => link.addEventListener('click', close));
    dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  }

  /* =====================================================================
     Newsletter
     ===================================================================== */
  function setupNewsletter() {
    const form = $('[data-newsletter]');
    if (!form) return;
    const input = $('input[type="email"]', form);
    const msg = $('[data-newsletter-msg]', form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = input ? input.value.trim() : '';
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      if (!ok) {
        if (msg) { msg.textContent = 'Please enter a valid email address.'; msg.classList.add('is-error'); }
        if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
        return;
      }
      if (input) input.removeAttribute('aria-invalid');
      if (msg) { msg.textContent = 'Thank you — you’re on the list. We’ll write rarely.'; msg.classList.remove('is-error'); }
      form.reset();
      const btn = $('button[type="submit"]', form);
      if (btn) { btn.textContent = 'On the list'; btn.disabled = true; }
    });
    if (input) {
      input.addEventListener('input', () => {
        if (input.hasAttribute('aria-invalid')) input.removeAttribute('aria-invalid');
        if (msg && msg.classList.contains('is-error')) { msg.textContent = ''; msg.classList.remove('is-error'); }
      });
    }
  }

  /* =====================================================================
     Init
     ===================================================================== */
  buildHeroCaustics();
  renderFeatured();
  setupHeroLight();
  setupPatterns();
  renderGrid();
  setupFilters();
  setupQuickview();
  setupCart();
  setupCheckout();
  setupMenu();
  setupNewsletter();
  syncCart();
})();
