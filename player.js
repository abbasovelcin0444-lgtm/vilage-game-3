import * as THREE from './three.js';
import {getH,roadZ,pushOut} from './world.js';

export class Player{
  constructor(scene){
    const g=this.mesh=new THREE.Group(),M=c=>new THREE.MeshLambertMaterial({color:c});
    const B=(w,h,d,c,x,y,z,to=g)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);m.castShadow=true;to.add(m);return m};
    B(.5,.7,.28,0x3b5d7a,0,1.15,0);B(.3,.3,.3,0xe0b08a,0,1.65,0);
    const limb=(x,y,w,h,c)=>{const p=new THREE.Group();p.position.set(x,y,0);g.add(p);B(w,h,.2,c,0,-h/2,0,p);return p};
    this.legs=[-1,1].map(s=>limb(s*.14,.8,.2,.8,0x2b2b33));
    this.arms=[-1,1].map(s=>limb(s*.36,1.45,.14,.6,0x3b5d7a));
    scene.add(g);this.pos=g.position;this.pos.set(-6,0,roadZ(-6)+9);this.pos.y=getH(-6,this.pos.z);
    this.vy=0;this.heading=0;this.t=0;
  }
  update(dt,input,camYaw,cols){
    const sy=Math.sin(camYaw),cy=Math.cos(camYaw);
    const dx=sy*input.y-cy*input.x,dz=cy*input.y+sy*input.x,m=Math.hypot(dx,dz),sp=input.run?6.5:3.2;
    if(m>.05){
      let d=Math.atan2(dx,dz)-this.heading;d=Math.atan2(Math.sin(d),Math.cos(d));this.heading+=d*Math.min(1,dt*12);
      const k=Math.min(1,m)*sp*dt/m;this.pos.x+=dx*k;this.pos.z+=dz*k;this.t+=dt*sp*1.6;
    }
    pushOut(this.pos,.45,cols);
    const gy=getH(this.pos.x,this.pos.z);
    if(input.jump&&this.pos.y<=gy+.05)this.vy=6;
    this.vy-=18*dt;this.pos.y+=this.vy*dt;if(this.pos.y<gy){this.pos.y=gy;this.vy=0}
    const s=m>.05?Math.sin(this.t)*.7:0;
    this.legs[0].rotation.x=s;this.legs[1].rotation.x=-s;this.arms[0].rotation.x=-s;this.arms[1].rotation.x=s;
    this.mesh.rotation.y=this.heading;
  }
}
