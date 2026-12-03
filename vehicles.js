import * as THREE from './three.js';
import {getH,pushOut} from './world.js';

export class Car{
  constructor(scene,x,z,color,heading=0){
    const g=this.mesh=new THREE.Group(),L=c=>new THREE.MeshLambertMaterial({color:c});
    const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m};
    const body=L(color);
    add(new THREE.BoxGeometry(1.8,.6,4.2),body,0,.65,0);
    add(new THREE.BoxGeometry(1.6,.55,2.1),L(0x1d2a33),0,1.2,-.2);
    add(new THREE.BoxGeometry(1.62,.1,1.9),body,0,1.52,-.2);
    this.wheels=[[-.9,1.3],[.9,1.3],[-.9,-1.3],[.9,-1.3]].map(([wx,wz])=>{
      const p=new THREE.Group(),w=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.25,12).rotateZ(Math.PI/2),L(0x151515));
      p.position.set(wx,.35,wz);w.castShadow=true;p.add(w);g.add(p);return{p,w};
    });
    scene.add(g);this.pos=g.position;this.pos.set(x,getH(x,z),z);
    this.heading=heading;this.speed=0;this.steer=0;this.driven=false;
  }
  exitPos(){return{x:this.pos.x+Math.cos(this.heading)*2.4,z:this.pos.z-Math.sin(this.heading)*2.4}}
  update(dt,input,cols){
    const thr=this.driven?input.y:0;
    if(thr>0)this.speed+=thr*(this.speed<0?24:12)*dt;
    else if(thr<0)this.speed+=thr*(this.speed>0?22:8)*dt;
    const sg=Math.sign(this.speed);
    this.speed-=this.speed*.35*dt+sg*Math.min(Math.abs(this.speed),1.5*dt);
    if(this.driven&&input.jump)this.speed-=sg*Math.min(Math.abs(this.speed),30*dt);
    this.speed=Math.max(-8,Math.min(30,this.speed));
    const tgt=(this.driven?-input.x:0)*.55/(1+Math.abs(this.speed)*.08);
    this.steer+=(tgt-this.steer)*Math.min(1,dt*8);
    this.heading+=this.speed/2.6*Math.tan(this.steer)*dt;
    const sh=Math.sin(this.heading),ch=Math.cos(this.heading);
    this.pos.x+=sh*this.speed*dt;this.pos.z+=ch*this.speed*dt;
    if(pushOut(this.pos,1.5,cols))this.speed*=.4;
    const hf=getH(this.pos.x+sh*2,this.pos.z+ch*2),hb=getH(this.pos.x-sh*2,this.pos.z-ch*2);
    this.pos.y=(hf+hb)/2;
    this.mesh.rotation.set(-Math.atan2(hf-hb,4),this.heading,0,'YXZ');
    this.wheels.forEach((w,i)=>{w.w.rotation.x+=this.speed*dt/.35;if(i<2)w.p.rotation.y=this.steer});
  }
}
