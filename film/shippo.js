import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const stage=document.querySelector('.film-stage');
const canvas=stage.querySelector('canvas'), hint=stage.querySelector('.film-controls span');

async function showCup(){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const {scene}=await new GLTFLoader().loadAsync('film/shippo.glb');
  const box=new T.Box3().setFromObject(scene);
  scene.position.sub(box.getCenter(new T.Vector3()));
  const cup=new T.Group();
  cup.add(scene);
  cup.scale.setScalar(2/box.getSize(new T.Vector3()).y);
  const camera=new T.PerspectiveCamera(32,1,.1,30);
  // Studio strips sampled along reflection and refraction directions.
  const glass=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,
    vertexShader:`
      varying vec3 n,p;
      void main(){
        n=normalMatrix*normal;
        vec4 v=modelViewMatrix*vec4(position,1.);
        p=v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 n,p;
      float strip(float d,float w){return exp(-d*d/(w*w));}
      vec3 studio(vec3 r){
        float a=atan(r.x,r.z);
        return vec3(.06,.085,.12)+vec3(.28,.35,.43)*smoothstep(-.4,.8,r.y)
          +vec3(1.,.91,.76)*(1.6*strip(a+1.24,.18)+strip(a-2.55,.075))
          +vec3(.76,.9,1.)*(2.*strip(a-1.8,.28)+strip(a+.56,.045)+1.6*strip(r.y-.68,.09))
          +vec3(.9,.8,.65)*strip(r.y+.82,.12);
      }
      void main(){
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 I=normalize(p);
        float f=pow(1.-clamp(dot(-I,N),0.,1.),3.);
        vec3 R=reflect(I,N),B=refract(I,N,1./1.535);
        vec3 col=studio(R)*(.62+.6*f)+studio(B)*.38+vec3(.34,.39,.46)*f;
        gl_FragColor=vec4(col,.69+.3*f);
      }`
  });
  scene.traverse(o=>{if(o.isMesh)o.material=glass});
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const decayTime=.30; // Seconds per e-fold of angular speed.
  let yaw=.28,pitch=.27,drag,frame=0;
  let preset;
  let vx=0,vy=0,lastTime=0;
  function draw(){
    cup.rotation.set(pitch,yaw,0,'XYZ');
    renderer.render(cup,camera);
  }
  function rotate(dx,dy){
    yaw+=dx;
    pitch=T.MathUtils.clamp(pitch+dy,-1.5,1.5);
    if(Math.abs(pitch)===1.5)vy=0;
  }
  function stop(){
    preset=null;
    vx=vy=0;
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(preset){
      const t=reducedMotion.matches?1:T.MathUtils.clamp((now-preset.start)/620,0,1);
      const progress=1-Math.pow(1-t,4);
      pitch=T.MathUtils.lerp(preset.pitch,preset.goal,progress);
      yaw=preset.yaw+progress*preset.turn;
      if(t===1)preset=null;
    }else if(reducedMotion.matches)stop();
    // Integrate exponential drag exactly, even when frames are uneven.
    const dt=(now-lastTime)/1000;
    if(dt>0 && (vx||vy)){
      const decay=Math.exp(-dt/decayTime);
      const travel=decayTime*(1-decay);
      rotate(vx*travel,vy*travel);
      vx*=decay;
      vy*=decay;
      lastTime=now;
      if(Math.hypot(vx,vy)<.02)stop();
    }
    draw();
    if(vx||vy||preset)schedule();
  }
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.position.z=Math.max(5.5,4.15/camera.aspect);
    camera.setViewOffset(w,h,0,h*.035,w,h);
    draw();
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    stop();
    drag=e;
  };
  canvas.onpointermove=e=>{
    if(drag?.pointerId!==e.pointerId)return;
    const dx=(e.clientX-drag.clientX)*.012;
    const dy=e.pointerType==='touch'?0:(e.clientY-drag.clientY)*.008;
    if(!dx&&!dy)return;
    // Smooth recent pointer velocity. A reversal should take effect immediately.
    const dt=T.MathUtils.clamp((e.timeStamp-drag.timeStamp)/1000,.001,.1);
    const weight=1-Math.exp(-dt/.055);
    vx=T.MathUtils.lerp(vx*dx<0?0:vx,dx/dt,weight);
    vy=T.MathUtils.lerp(vy*dy<0?0:vy,dy/dt,weight);
    const scale=Math.max(1,Math.hypot(vx,vy)/5.5);
    vx/=scale;
    vy/=scale;
    rotate(dx,dy);
    drag=e;
    // Leave a short gap for the next pointer sample before coasting.
    lastTime=performance.now()+24;
    schedule();
  };
  canvas.onpointercancel=e=>{
    if(drag?.pointerId===e.pointerId)stop();
  };
  canvas.onlostpointercapture=e=>{
    if(drag?.pointerId===e.pointerId)drag=null;
  };
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];
    if(delta){e.preventDefault();stop();rotate(...delta);schedule()}
  };
  const views=document.querySelector('.views');
  views.hidden=false;
  views.onclick=e=>{
    if(!e.target.matches('button'))return;
    stop();
    const goal=Number(e.target.dataset.pitch);
    const turn=goal===.27?Math.atan2(Math.sin(.28-yaw),Math.cos(.28-yaw)):0;
    preset={pitch,yaw,goal,turn,start:performance.now()};
    schedule();
  };
  hint.textContent='Drag to rotate';
  stage.classList.add('ready');
}
showCup().catch(error=>{
  console.warn(error);
  canvas.hidden=true;
  hint.textContent='Shippo  /  Crystal';
});
