import * as T from 'three';
import {createGlass} from './glass.js';
import {createLight} from './light.js';
import {crystal,lens} from './crystal.js';
import {createCuttingHead,createPolisher} from './wheels.js';

const root=document.documentElement, film=document.querySelector('.film');
const stage=film.querySelector('.film-stage'), canvas=stage.querySelector('canvas');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const ss=t=>{t=clamp(t,0,1);return t*t*t*(t*(6*t-15)+10)};

// glass.js (hikari-glass) builds a 2.428-unit tumbler with its cut band at
// local y 0.58..2.06. The film scales it uniformly to 2.12 so the lighting and
// camera rig keep one consistent world scale.
const S=2.12/2.428;
const BAND0=0.58, BAND1=2.06;

const chapters=[
  ['The cut','Eight diamond wheels close in, one ring of cuts.'],
  ['The pass','Past the wheels, a diamond edge holds its line, groove by groove.'],
  ['The polish','A felt wheel follows the line and lifts the frost to clear crystal.'],
  ['The light','One top light, and the table answers in cut glass.']
];
let chapter=-1;
function caption(i){
  if(i===chapter)return;
  chapter=i;
  film.querySelector('.film-chapter').textContent='0'+(i+1)+'   /   04';
  film.querySelector('h2').textContent=chapters[i][0];
  film.querySelector('p').textContent=chapters[i][1];
}

// ---- timeline -------------------------------------------------------------
// cutAmount drives hikari-glass's 8-channel toolpath timeline (0..1).
function cutAmount(p){return smooth(0.04,0.56,p)}
function polishQ(p){return smooth(0.595,0.80,p)}
function polishLocal(p){return p<0.595?0.50:mix(0.50,2.12,polishQ(p))}
function polishContact(p){return clamp(polishLocal(p),BAND0,BAND1)}
function polishYWorld(p){return polishContact(p)*S}
function yawAt(p){return 0.60*smooth(0.58,0.80,p)+0.55*smooth(0.80,1.0,p)}
function lampAt(p){return smooth(0.80,0.93,p)}
// maps the film's light chapter onto light.js's power/reveal thresholds
function lightQ(p){return 0.72+0.23*smooth(0.80,0.93,p)}
function polPhiAt(p){return mix(0.42,0.15,smooth(0.60,0.80,p))}

// ---- camera ---------------------------------------------------------------
const cyl=(r,phi,y)=>new T.Vector3(r*Math.sin(phi),y,r*Math.cos(phi));
const pose={eye:new T.Vector3(),target:new T.Vector3(),fov:34,ap:10,focus:new T.Vector3()};
// featured channel (wheel 0) contact, updated every frame from glass.js
const feat={az:0,y:0,pos:new T.Vector3()};

function keyed(p,keys,out){
  let i=0;
  while(i<keys.length-2&&p>keys[i+1].p)i++;
  const a=keys[i],b=keys[Math.min(i+1,keys.length-1)];
  const t=clamp((p-a.p)/Math.max(1e-6,b.p-a.p),0,1), s=ss(t);
  out.eye.copy(cyl(mix(a.r,b.r,s),mix(a.phi,b.phi,s),mix(a.y,b.y,s)));
  out.target.set(mix(a.tx,b.tx,s),mix(a.ty,b.ty,s),mix(a.tz,b.tz,s));
  out.focus.set(mix(a.fx,b.fx,s),mix(a.fy,b.fy,s),mix(a.fz,b.fz,s));
  out.fov=mix(a.fov,b.fov,s);
  out.ap=mix(a.ap,b.ap,s);
}

const LIVE={eye:new T.Vector3(),target:new T.Vector3(),fov:34,ap:10,focus:new T.Vector3()};

function macroFollow(p,out){
  const k=clamp((p-0.40)/0.145,0,1), e=ss(k);
  const wx=feat.pos.x*S, wy=feat.pos.y*S, wz=feat.pos.z*S;
  const gap=mix(0.42,0.38,e), r=mix(1.72,1.62,e), dy=mix(0.12,0.07,e);
  out.eye.copy(cyl(r,feat.az+gap,wy+dy));
  out.target.set(wx*0.95,wy+0.02,wz*0.95);
  out.focus.set(wx,wy,wz);
  out.fov=mix(25,23,e);
  out.ap=mix(2.2,2.8,e);
  return out;
}
function polishPose(p,out,glass){
  const py=polishYWorld(p), pp=polPhiAt(p), yaw=yawAt(p);
  out.eye.copy(cyl(2.00,pp+0.42,py+0.16));
  const sp=glass.surfacePoint(pp-yaw,polishContact(p));
  const rw=sp.radius*S;
  const cx=Math.sin(pp)*rw, cz=Math.cos(pp)*rw;
  out.target.set(cx*0.95,py+0.0,cz*0.95);
  out.focus.set(cx,py,cz);
  out.fov=33.5;
  out.ap=3.4;
  return out;
}

const topKeys=[
  {p:0.000,r:2.95,phi:0.62,y:6.10,tx:0.02,ty:1.20,tz:0.05,fov:33.5,ap:0.45,fx:0.05,fy:1.35,fz:0.30},
  {p:0.100,r:2.70,phi:0.55,y:5.75,tx:0.02,ty:1.18,tz:0.05,fov:33.5,ap:0.50,fx:0.05,fy:1.30,fz:0.35},
  {p:0.200,r:2.35,phi:0.48,y:5.25,tx:0.04,ty:1.16,tz:0.08,fov:33.5,ap:0.65,fx:0.10,fy:1.25,fz:0.40},
  {p:0.270,r:2.00,phi:0.44,y:4.60,tx:0.06,ty:1.18,tz:0.18,fov:33.5,ap:0.85,fx:0.15,fy:1.25,fz:0.50},
  {p:0.320,r:1.62,phi:0.43,y:3.95,tx:0.10,ty:1.20,tz:0.35,fov:33.4,ap:1.00,fx:0.20,fy:1.20,fz:0.60}
];
const lightKeys=[
  {p:0.840,r:2.55,phi:0.52,y:1.66,tx:0.00,ty:1.34,tz:0.28,fov:33.0,ap:1.8,fx:0.10,fy:1.25,fz:0.60},
  {p:0.885,r:3.65,phi:0.43,y:1.12,tx:-0.10,ty:1.12,tz:0.08,fov:32.5,ap:1.4,fx:0.15,fy:1.10,fz:0.85},
  {p:0.940,r:4.95,phi:0.34,y:1.08,tx:-0.40,ty:1.05,tz:0.02,fov:31.5,ap:1.0,fx:0.20,fy:1.05,fz:0.88},
  {p:1.000,r:6.25,phi:0.29,y:1.30,tx:-0.78,ty:1.02,tz:0.02,fov:31.0,ap:0.42,fx:0.24,fy:1.05,fz:0.88}
];

function poseAt(p,portrait,glass,out){
  if(p<=0.32){
    keyed(p,topKeys,out);
  }else if(p<=0.40){
    keyed(0.32,topKeys,LIVE);
    macroFollow(p,out);
    const w=ss(clamp((p-0.32)/0.08,0,1));
    out.eye.lerpVectors(LIVE.eye,out.eye,w);
    out.target.lerpVectors(LIVE.target,out.target,w);
    out.focus.lerpVectors(LIVE.focus,out.focus,w);
    out.fov=mix(LIVE.fov,out.fov,w);
    out.ap=mix(LIVE.ap,out.ap,w);
  }else if(p<=0.545){
    macroFollow(p,out);
  }else if(p<0.585){
    // pull back to a three-quarter breather while the wheels retract
    macroFollow(p,LIVE);
    keyed(0.585,[
      {p:0.545,r:1.72,phi:0.38,y:1.0,tx:0.05,ty:1.0,tz:0.1,fov:25,ap:2.8,fx:0.1,fy:1.0,fz:0.8},
      {p:0.585,r:3.80,phi:0.26,y:1.38,tx:0.00,ty:1.02,tz:0.00,fov:32.0,ap:2.6,fx:0.2,fy:1.05,fz:0.6}
    ],out);
    const w=ss(clamp((p-0.545)/0.04,0,1));
    out.eye.lerpVectors(LIVE.eye,out.eye,w);
    out.target.lerpVectors(LIVE.target,out.target,w);
    out.focus.lerpVectors(LIVE.focus,out.focus,w);
    out.fov=mix(LIVE.fov,out.fov,w);
    out.ap=mix(LIVE.ap,out.ap,w);
  }else if(p<0.645){
    keyed(0.585,[
      {p:0.585,r:3.80,phi:0.26,y:1.38,tx:0.00,ty:1.02,tz:0.00,fov:32.0,ap:2.6,fx:0.2,fy:1.05,fz:0.6},
      {p:0.645,r:2.0,phi:0.6,y:0.9,tx:0.05,ty:0.9,tz:0.05,fov:33.5,ap:3.4,fx:0.2,fy:0.9,fz:0.8}
    ],LIVE);
    polishPose(p,out,glass);
    const w=ss(clamp((p-0.585)/0.06,0,1));
    out.eye.lerpVectors(LIVE.eye,out.eye,w);
    out.target.lerpVectors(LIVE.target,out.target,w);
    out.focus.lerpVectors(LIVE.focus,out.focus,w);
    out.fov=mix(LIVE.fov,out.fov,w);
    out.ap=mix(LIVE.ap,out.ap,w);
  }else if(p<=0.795){
    polishPose(p,out,glass);
  }else{
    polishPose(0.795,LIVE,glass);
    keyed(p,[
      {p:0.795,r:2.00,phi:0.57,y:1.98,tx:LIVE.target.x,ty:LIVE.target.y,tz:LIVE.target.z,fov:33.5,ap:3.4,fx:LIVE.focus.x,fy:LIVE.focus.y,fz:LIVE.focus.z},
      ...lightKeys
    ],out);
  }
  if(portrait){
    const wide=p<0.33||p>0.80;
    if(wide){ out.target.x*=0.2; out.target.z*=0.3; }
    const k=wide?1.12:1.05;
    out.eye.sub(out.target).multiplyScalar(k).add(out.target);
    out.target.y-=wide?0.22:0.05;
    out.fov+=wide?4:0;
    out.focus.y-=wide?0.10:0.02;
  }
  return out;
}

// ---- renderer -------------------------------------------------------------
function init(){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false});
  if(!renderer.capabilities.isWebGL2){renderer.dispose();throw Error('WebGL2 unavailable')}
  renderer.debug.onShaderError=(_gl,_program,vs,fs)=>{throw Error(_gl.getShaderInfoLog(vs)+_gl.getShaderInfoLog(fs))};
  const scene=new T.Scene();
  scene.background=new T.Color(0x050607);
  const camera=new T.PerspectiveCamera(34,1,.03,60);
  const material=crystal(T), u=material.uniforms;
  const glass=createGlass(T,{material,lowDetail:innerWidth<760});
  glass.group.scale.setScalar(S);
  scene.add(glass.group);
  const head=createCuttingHead(T,{count:8,radius:0.34});
  head.group.scale.setScalar(S);
  const polisher=createPolisher(T,{radius:0.34});
  polisher.group.scale.setScalar(S);
  scene.add(head.group,polisher.group);
  const light=createLight({THREE:T,scene,radius:1,height:4.4,floorY:0,facets:16});
  const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1),samples:0});
  const post=new T.Scene(),screen=new T.Camera(-1,1,1,-1,0,1);
  const effect=lens(T,target);
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),effect));
  const polSurf={position:new T.Vector3(),normal:new T.Vector3(),tangent:new T.Vector3(),axis:new T.Vector3()};
  const polContact={position:new T.Vector3(),normal:new T.Vector3()};
  const fwd=new T.Vector3(), tmpFocus=new T.Vector3();
  let width=0,height=0,previous=-1,full=false;
  if(location.hash.includes('debug'))window.__hikari={renderer,scene,camera,material,glass,head,polisher,light,target,effect,poseAt};
  return function draw(p,settled){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(width===w&&height===h&&previous===p&&full===settled)return;
    const portrait=w/h<0.85;
    if(width!==w||height!==h||full!==settled){
      const limit=settled?(portrait?1.1e6:2e6):(portrait?4e5:8e5);
      const scale=Math.min(devicePixelRatio,Math.sqrt(limit/(w*h)));
      const x=Math.round(w*scale),y=Math.round(h*scale);
      renderer.setSize(x,y,false);target.setSize(x,y);
      effect.uniforms.pixel.value.set(1/x,1/y);
      camera.aspect=w/h;camera.updateProjectionMatrix();
      width=w;height=h;full=settled;
    }
    previous=p;

    // glass, wheels, polish — contacts come straight from glass.js
    const cut=cutAmount(p), yaw=yawAt(p);
    glass.group.rotation.y=yaw;
    glass.setProgress(cut);
    const contacts=glass.getContacts(cut);
    feat.az=contacts[0].azimuth; feat.pos.copy(contacts[0].position); feat.y=contacts[0].position.y;
    const retract=0.55*(1-smooth(0,0.05,p))+0.9*smooth(0.54,0.60,p);
    head.group.visible=p<0.605;
    if(head.group.visible){
      head.setContacts(contacts,retract);
      head.setSpin(p*430);
    }
    const showPol=p>0.60&&p<0.815;
    polisher.group.visible=showPol;
    if(showPol){
      const pp=polPhiAt(p), pyL=polishContact(p);
      const sp=glass.surfacePoint(pp-yaw,pyL,polSurf);
      polContact.position.set(Math.sin(pp)*sp.radius,pyL,Math.cos(pp)*sp.radius);
      polContact.normal.set(Math.sin(pp),0,Math.cos(pp));
      polisher.setContact(polContact,0);
      polisher.setSpin(p*150);
      polisher.setWet(smooth(0.585,0.605,p)*(1-smooth(0.79,0.808,p)));
    }

    // material + light state
    u.uPolishY.value=polishLocal(p);
    u.uMist.value=smooth(0.595,0.615,p)*(1-smooth(0.79,0.805,p));
    u.uLamp.value=lampAt(p);
    u.uExposure.value=0.98+0.10*smooth(0.80,0.94,p);
    light.update(lightQ(p),yaw);

    // camera
    poseAt(p,portrait,glass,pose);
    camera.position.copy(pose.eye);
    camera.fov=pose.fov;camera.updateProjectionMatrix();
    camera.lookAt(pose.target);
    fwd.copy(pose.target).sub(pose.eye).normalize();
    tmpFocus.copy(pose.focus).sub(pose.eye).dot(fwd);
    effect.uniforms.focus.value=Math.max(0.05,tmpFocus);
    effect.uniforms.aperture.value=pose.ap*(portrait?1.25:1);
    effect.uniforms.uBloom.value=0.28*smooth(0.80,0.95,p);

    renderer.setRenderTarget(target);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(post,screen);
  };
}

let draw,frame=0,timeout,failed=false;
function render(settled=false){
  frame=0;
  const rect=film.getBoundingClientRect(),h=stage.clientHeight;
  root.classList.toggle('in-film',rect.bottom>h*.5);
  if(rect.bottom<0||rect.top>innerHeight)return;
  const still=failed||motion.matches;
  root.classList.toggle('still',still);
  if(still){caption(3);return}
  const p=clamp(-rect.top/Math.max(1,rect.height-h),0,1);
  caption(p<0.32?0:p<0.585?1:p<0.795?2:3);
  film.style.setProperty('--progress',p);
  try{
    draw??=init();
    draw(p,settled);
  }catch(error){
    console.warn('HIKARI still frame',error);
    failed=true;render();
  }
}
function request(){
  if(!frame)frame=requestAnimationFrame(()=>render());
  clearTimeout(timeout);timeout=setTimeout(()=>render(true),180);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;request()});
canvas.addEventListener('webglcontextrestored',()=>{failed=false;draw=null;request()});
motion.addEventListener('change',request);
addEventListener('scroll',request,{passive:true});
addEventListener('resize',request);
root.classList.add('cinema');
render(true);
