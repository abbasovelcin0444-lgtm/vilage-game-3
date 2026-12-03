import * as THREE from './js/three.js';
import {buildWorld,getH,roadZ} from './js/world.js';
import {Player} from './js/player.js';
import {Car} from './js/vehicles.js';
import {input,poll} from './js/controls.js';

const android=/Android/i.test(navigator.userAgent);
const R=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:!android,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
let pr=Math.min(devicePixelRatio,android?1:2);

const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.3,1200);
const world=buildWorld(scene,android?1024:2048,android?1800:2600);
const player=new Player(scene);
const cars=[[0,0xe9e9e4],[-35,0xa32a22],[30,0x2f5d3a]].map(([x,c])=>new Car(scene,x,roadZ(x)+3,c,Math.PI/2));

let msg=document.getElementById('msg'),mode='walk',car=null,free=false,yaw=0,pitch=.35,dist=5.5,t0=performance.now(),fAcc=0,fN=0;
const $=id=>document.getElementById(id),hint=$('hint'),spd=$('spd'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function resize(){R.setPixelRatio(pr);R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

function nearest(){
  let b=null,bd=5;
  for(const c of cars){const d=Math.hypot(c.pos.x-player.pos.x,c.pos.z-player.pos.z);if(d<bd){bd=d;b=c}}
  return b;
}
function interact(){
  if(mode==='walk'){
    const c=nearest();if(!c)return;
    car=c;c.driven=true;mode='drive';player.mesh.visible=false;dist=8.5;pitch=.25;
  }else{
    const p=car.exitPos();player.pos.set(p.x,getH(p.x,p.z),p.z);player.mesh.visible=true;
    car.driven=false;car=null;mode='walk';dist=5.5;
  }
}

function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-t0)/1000);t0=now;poll();

  yaw-=input.dx*.005;pitch=clamp(pitch+input.dy*.004,.05,1.3);dist=clamp(dist+input.wheel*.01,3,16);
  input.dx=input.dy=input.wheel=0;
  if(input.cam){free=!free;input.cam=false}
  if(input.use){input.use=false;interact()}

  if(mode==='walk')player.update(dt,input,yaw,world.colliders);
  for(const c of cars)c.update(dt,input,world.colliders);

  // camera: orbit target; in driving it swings behind the car unless free cam is on
  if(mode==='drive'&&!free){
    let d=car.heading-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw+=d*(1-Math.exp(-4*dt));
  }
  const tg=mode==='drive'?car.pos:player.pos,ty=tg.y+(mode==='drive'?1.4:1.5),cp=Math.cos(pitch);
  cam.position.set(tg.x-Math.sin(yaw)*cp*dist,ty+Math.sin(pitch)*dist,tg.z-Math.cos(yaw)*cp*dist);
  cam.position.y=Math.max(cam.position.y,getH(cam.position.x,cam.position.z)+.8);
  cam.lookAt(tg.x,ty,tg.z);
  cam.fov=62+(mode==='drive'?Math.abs(car.speed)*.45:0);cam.updateProjectionMatrix();

  world.sun.position.set(tg.x+60,tg.y+90,tg.z+40);world.sun.target.position.copy(tg);world.sun.target.updateMatrixWorld();
  world.sky.position.copy(cam.position);

  spd.textContent=mode==='drive'?Math.round(Math.abs(car.speed)*3.6)+' km/h':'';
  hint.textContent=free?'Sərbəst kamera (V)':mode==='drive'?'E — maşından çıx':nearest()?'E — maşına min':'';

  // adaptive quality: drop resolution if the device can't hold ~30 fps
  fAcc+=dt;fN++;
  if(fAcc>2){if(fN/fAcc<28&&pr>.6){pr=Math.max(.6,pr-.2);resize()}fAcc=fN=0}
  R.render(scene,cam);
  if(msg){msg.remove();msg=null}
}
requestAnimationFrame(loop);
