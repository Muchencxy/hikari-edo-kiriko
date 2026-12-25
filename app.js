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

  const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>';
  const studioObserver=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    studioObserver.disconnect();
    const script=document.createElement('script');
    script.src='film/shippo.min.js';
    script.onerror=()=>$('.film-controls span').textContent='Shippo / Crystal';
    document.head.append(script);
  },{rootMargin:'450px'});
  studioObserver.observe($('#studio'));

  // Change the photograph and its destination together, only on request.
  const slides=[
    ['Edo Kiriko','江戸切子',$('.story p').textContent,'Shop the collection','all'],
    ['Sake Glasses','酒器','A small pour brings the fine cuts of a sake cup into focus. Explore cups and carafes for the table.','Shop sake ware','sake'],
    ['Flower Vases','花器','A single branch or a handful of stems. Discover cut crystal in shapes made for flowers.','Shop vases','vases']
  ];
  let slide=0;
  function turn(step){
    slide=(slide+step+slides.length)%slides.length;
    const [title,jp,caption,label,category]=slides[slide];
    $$('.photos img').forEach((img,i)=>{
      img.classList.toggle('active',i===slide);
      img.setAttribute('aria-hidden',i!==slide);
    });
    $('.story h1').textContent=title;
    $('.origin span').textContent=jp;
    $('.story p').textContent=caption;
    $('.story a span').textContent=label;
    $('.story a').dataset.category=category;
    $('#number').textContent='0'+(slide+1);
    $('.pager').style.setProperty('--offset',slide*100+'%');
  }
  turn(0);
  $('.prev').onclick=()=>turn(-1);
  $('.next').onclick=()=>turn(1);
  let start;
  $('.cover').addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
  $('.cover').addEventListener('touchend',e=>{
    const end=e.changedTouches[0],dx=end.clientX-start.clientX;
    if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(end.clientY-start.clientY))turn(dx<0?1:-1);
  });

  const categories=DATA.categories;
  const categoryLinks=categories.map(c=>`<a href="#collection" data-category="${c.id}">${esc(c.label)}</a>`).join('');
  $('#shoplinks').innerHTML=categoryLinks;
  $('#filters').innerHTML=categories.map(c=>`<button data-filter="${c.id}">${esc(c.label)}</button>`).join('');
  const featured=['hanaguruma','sakura-nagare','temari-vase','chrysanthemum-sake'];
  const ordered=[...featured.map(id=>productsById.get(id)),...DATA.products.filter(p=>!featured.includes(p.id))];
  function piece(p){
    return `<button class="piece" data-piece="${p.id}">
      <span class="product-photo"><img src="${p.images[0]}" alt="" loading="lazy"></span>
      <strong>${esc(p.name)}</strong><small>${money(p.price)}</small></button>`;
  }
  function collection(id,expanded=false){
    const list=ordered.filter(p=>id==='all'||p.category===id);
    const short=id==='all'&&!expanded;
    $('#grid').innerHTML=(short?list.slice(0,4):list).map(piece).join('');
    $('#more').hidden=!short;
    $$('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.filter===id));
  }
  collection('all');
  $('#more').onclick=()=>{
    collection('all',true);
    $$('.piece')[4].focus({preventScroll:true});
  };
  $('#filters').onclick=e=>{
    if(e.target.dataset.filter)collection(e.target.dataset.filter,true);
  };
  const examples={asanoha:'asanoha-tumbler',kikukiri:'chrysanthemum-sake',nanako:'fish-scales-carafe',kagome:'drape-tumbler',yarai:'yarai-sake'};
  $('#swatches').innerHTML=DATA.patterns.map(p=>`<button data-motif="${p.id}">${motifSVG(p.id)}${p.romaji}</button>`).join('');
  function pattern(id){
    const p=patternsById.get(id);
    $$('[data-motif]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.motif===id));
    $('#pattern').innerHTML=`<h3>${p.en}<span lang="ja">${p.jp}</span></h3><p>${esc(p.note)}</p>`+
      (examples[id]?`<button class="textlink" data-piece="${examples[id]}">See on glass ${arrow}</button>`:'');
  }
  pattern('asanoha');
  $('#swatches').onclick=e=>{
    const target=e.target.closest('button');
    if(target)pattern(target.dataset.motif);
  };

  const drawer=$('#drawer'),content=$('#content');
  function panel(name,title,html){
    drawer.dataset.panel=name;
    $('#panel-title').textContent=title;
    content.innerHTML=html;
    if(!drawer.open)drawer.showModal();
    drawer.scrollTop=0;
    $('#dismiss').focus({preventScroll:true});
  }
  $('#dismiss').onclick=()=>drawer.close();
  drawer.onclick=e=>{
    if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close();
  };
  const shop=$('#shop');
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&shop.open){shop.open=false;$('summary',shop).focus()}
  });
  document.addEventListener('focusin',e=>{if(!shop.contains(e.target))shop.open=false});
  document.addEventListener('click',e=>{
    const target=e.target.closest('a,button');
    if(!shop.contains(e.target)||target?.matches('a'))shop.open=false;
    if(!target)return;
    const {open,piece:id,category}=target.dataset;
    if(target.matches('a[href^="#"]')&&drawer.open)drawer.close();
    if(category)collection(category,true);
    if(id)product(productsById.get(id));
    if(open==='bag')bag();
    if(open==='search')search();
    if(open==='menu')panel('menu','Explore',categoryLinks+'<a href="#craft">The Craft</a><a href="#patterns">Patterns</a><a href="#studio">3D Studio</a><a href="#care">Care & service</a>');
  });
  function search(){
    panel('search','Search',`<input type="search" aria-label="Search the collection" placeholder="Find a glass, colour or pattern" id="query">
      <p role="status" id="matches"></p><div id="results"></div>`);
    const query=$('#query');
    query.oninput=()=>{
      const terms=query.value.toLowerCase().trim().split(/\s+/);
      const list=ordered.filter(p=>{
        const text=[p.name,p.sku,p.pattern,p.patternLong,p.details.flat().join(' '),p.tagline].join(' ').toLowerCase();
        return terms.every(t=>text.includes(t));
      });
      $('#matches').textContent=list.length?list.length+(list.length===1?' piece':' pieces'):'No matches. Try “sake”, “blue” or “vase”.';
      $('#results').innerHTML=list.map(piece).join('');
    };
    query.oninput();
    query.focus();
  }
  function quantity(n){
    return `<div class="qty"><button aria-label="Decrease quantity" data-step="-1" ${n===1?'disabled':''}></button><output>${n}</output><button aria-label="Increase quantity" data-step="1" ${n>=99?'disabled':''}></button></div>`;
  }
  function product(p){
    const thumbs=p.images.length>1?p.images.map((src,i)=>`<button data-photo="${i}" aria-label="View photo ${i+1}" aria-pressed="${!i}"><img src="${src}" alt=""></button>`).join(''):'';
    panel('product',p.name,`
      <div class="mainphoto"><img alt="${esc(p.name)}" src="${p.images[0]}"></div>
      <div class="thumbs">${thumbs}</div>
      <div class="row"><h3>${money(p.price)}</h3><small>USD &nbsp; / &nbsp; ${esc(p.sku)}</small></div>
      <p>${esc(p.description)}</p>
      <div class="purchase">${quantity(1)}<button id="add" class="primary">Add to bag ${arrow}</button></div>
      <dl>${p.details.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <a href="#care" class="textlink">Care &amp; shipping</a>`);
    let n=1;
    $('.thumbs').onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      $('.mainphoto img').src=p.images[btn.dataset.photo];
      $$('.thumbs button').forEach(t=>t.setAttribute('aria-pressed',t===btn));
    };
    $('.qty').onclick=e=>{
      if(!e.target.dataset.step)return;
      n+=Number(e.target.dataset.step);
      $('output').textContent=n;
      $('[data-step="-1"]').disabled=n<=1;
      $('[data-step="1"]').disabled=n>=99;
    };
    $('#add').onclick=()=>{
      cart.set(p.id,Math.min(99,(cart.get(p.id)||0)+n));
      save();bag();
    };
  }

  const cart=new Map(),key='hikari-cart-v1';
  try{
    for(const item of JSON.parse(localStorage.getItem(key)||'[]')){
      if(productsById.has(item.id)&&Number.isInteger(item.qty)&&item.qty>0)cart.set(item.id,Math.min(99,item.qty));
    }
  }catch{}
  function save(){
    const count=Array.from(cart.values()).reduce((a,b)=>a+b,0);
    $('#count').textContent=count;
    $('[data-open="bag"]').setAttribute('aria-label','Shopping bag, '+count+' items');
    try{localStorage.setItem(key,JSON.stringify(Array.from(cart,([id,qty])=>({id,qty}))))}catch{}
  }
  save();
  const items=()=>Array.from(cart,([id,n])=>({p:productsById.get(id),n}));
  const subtotal=()=>items().reduce((total,{p,n})=>total+p.price*n,0);
  function total(){
    return `<div class="row total"><span>Subtotal · USD</span><strong>${money(subtotal())}</strong></div>
      <p>${subtotal()>=DATA.brand.freeShippingAt?'Complimentary express shipping included.':'Add '+money(DATA.brand.freeShippingAt-subtotal())+' for complimentary express shipping.'}</p>`;
  }
  function bag(){
    if(!cart.size){
      panel('bag','Your bag',`<p>Your bag is empty.</p><a href="#collection" data-category="all" class="primary">Shop the collection ${arrow}</a>`);
      return;
    }
    const rows=items().map(({p,n})=>`<article class="item" data-id="${p.id}">
      <img src="${p.images[0]}" alt=""><div><div class="row"><strong>${esc(p.name)}</strong><span>${money(p.price*n)}</span></div>
      <div class="row">${quantity(n)}<button class="remove">Remove</button></div></div></article>`).join('');
    panel('bag','Your bag',`<div id="items">${rows}</div>${total()}<button class="primary" id="checkout-btn">Demo checkout ${arrow}</button><button class="textlink" id="continue">Continue browsing</button>`);
    $('#items').onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      const id=btn.closest('article').dataset.id;
      if(btn.matches('.remove'))cart.delete(id);
      else cart.set(id,cart.get(id)+Number(btn.dataset.step));
      const pos=drawer.scrollTop;
      save();bag();
      drawer.scrollTop=pos;
      $('#items [data-id="'+id+'"] [data-step="'+btn.dataset.step+'"]')?.focus({preventScroll:true});
    };
    $('#continue').onclick=()=>drawer.close();
    $('#checkout-btn').onclick=checkout;
  }
  function checkout(){
    panel('checkout','Checkout',$('#checkout').innerHTML);
    $('#summary').innerHTML=items().map(({p,n})=>`<div class="row"><span>${esc(p.name)} × ${n}</span>${money(p.price*n)}</div>`).join('')+total();
    $('#order').onsubmit=e=>{
      e.preventDefault();
      const input=$$('#order input').find(field=>!field.value.trim());
      if(input){input.focus();input.setCustomValidity('Please fill in this field.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
      const receipt={date:new Date().toISOString(),items:Array.from(cart),subtotal:subtotal()};
      try{
        const history=JSON.parse(localStorage.getItem('hikari-v3-receipts')||'[]');
        localStorage.setItem('hikari-v3-receipts',JSON.stringify([receipt,...history].slice(0,20)));
      }catch{}
      cart.clear();save();
      panel('done','Thank you',`<p>Demo order complete. No payment was taken and nothing will be shipped.</p><a class="textlink" href="#collection">Back to the collection ${arrow}</a>`);
    };
  }
  $('#letters').onsubmit=e=>{
    e.preventDefault();e.target.reset();
    $('#letters small').textContent='Signup preview complete. Your address was not saved.';
  };
})();
