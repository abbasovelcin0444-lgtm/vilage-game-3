export const input={x:0,y:0,jump:false,run:false,use:false,cam:false,dx:0,dy:0,wheel:0};
const keys={},$=id=>document.getElementById(id);
if(matchMedia('(pointer:coarse)').matches||'ontouchstart' in window)document.body.classList.add('touch');
addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;if(e.code==='KeyE')input.use=true;if(e.code==='KeyV')input.cam=true});
addEventListener('keyup',e=>keys[e.code]=0);

let sx=0,sy=0,bj=false,sid=null;
const zone=$('stickZone'),knob=$('knob');
function stick(e){
  const r=zone.getBoundingClientRect();
  let dx=(e.clientX-r.left-r.width/2)/50,dy=(e.clientY-r.top-r.height/2)/50;
  const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}
  sx=dx;sy=-dy;knob.style.transform=`translate(${dx*40}px,${dy*40}px)`;
}
zone.addEventListener('pointerdown',e=>{sid=e.pointerId;zone.setPointerCapture(sid);stick(e)});
zone.addEventListener('pointermove',e=>{if(e.pointerId===sid)stick(e)});
const endStick=e=>{if(e.pointerId===sid){sid=null;sx=sy=0;knob.style.transform=''}};
zone.addEventListener('pointerup',endStick);zone.addEventListener('pointercancel',endStick);

const hold=(id,f)=>{const b=$(id);
  b.addEventListener('pointerdown',e=>{e.preventDefault();f(true)});
  b.addEventListener('pointerup',()=>f(false));b.addEventListener('pointercancel',()=>f(false))};
hold('bJump',v=>bj=v);hold('bUse',v=>{if(v)input.use=true});hold('bCam',v=>{if(v)input.cam=true});

const cv=$('c'),looks=new Map();
cv.addEventListener('pointerdown',e=>{looks.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{const p=looks.get(e.pointerId);if(!p)return;input.dx+=e.clientX-p[0];input.dy+=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY});
const endLook=e=>looks.delete(e.pointerId);
cv.addEventListener('pointerup',endLook);cv.addEventListener('pointercancel',endLook);
cv.addEventListener('wheel',e=>{input.wheel+=e.deltaY},{passive:true});
cv.addEventListener('contextmenu',e=>e.preventDefault());

export function poll(){
  const k=keys;
  let x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+sx,
      y=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+sy;
  const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}
  input.x=x;input.y=y;input.jump=!!k.Space||bj;input.run=!!(k.ShiftLeft||k.ShiftRight)||m>.92;
}
