import * as THREE from './three.js';

export const roadZ=x=>Math.sin(x*.01)*20;
export function getH(x,z){
  const d=Math.abs(z-roadZ(x)),m=Math.min(1,Math.max(0,(d-20)/70)),s=m*m*(3-2*m);
  const n=(Math.sin(x*.011+1)*Math.cos(z*.009)+1)*22+Math.sin(x*.035+z*.027)*5+Math.sin(z*.013+2)*14;
  return s*(n*(.4+Math.abs(z)/260)+2);
}
export function pushOut(p,r,cols){
  let hit=false;
  for(const c of cols){
    const nx=Math.max(c.x-c.hw,Math.min(p.x,c.x+c.hw)),nz=Math.max(c.z-c.hd,Math.min(p.z,c.z+c.hd));
    const dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
    if(d<r){hit=true;if(d>1e-4){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}else p.x+=r}
  }
  return hit;
}

const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
function tex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
function ribbon(path,n,w,mat,yo){
  const p=[],uv=[],idx=[];
  for(let i=0;i<=n;i++){
    const t=i/n,[x,z]=path(t),[x2,z2]=path(Math.min(1,t+.001)),[x0,z0]=path(Math.max(0,t-.001));
    let dx=x2-x0,dz=z2-z0;const l=Math.hypot(dx,dz);dx/=l;dz/=l;
    for(const s of[-1,1]){const px=x+dz*s*w/2,pz=z-dx*s*w/2;p.push(px,getH(px,pz)+yo,pz);uv.push(s>0?1:0,i)}
    if(i<n){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;return m;
}

export function buildWorld(scene,shadowSize=1024,treeTries=2600){
  scene.fog=new THREE.Fog(0xcfe6f2,150,650);

  // lights
  scene.add(new THREE.HemisphereLight(0xcfe8ff,0x4a6a3a,1.6));
  const sun=new THREE.DirectionalLight(0xfff2d6,2.6);
  sun.castShadow=true;sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:1,far:320});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0005;sun.shadow.normalBias=.5;
  scene.add(sun,sun.target);

  // sky dome + clouds
  const skyTex=tex(2,256,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#3f8fd8');gr.addColorStop(.5,'#8cc8f0');gr.addColorStop(1,'#d6ecf7');
    g.fillStyle=gr;g.fillRect(0,0,w,h)});
  skyTex.wrapS=skyTex.wrapT=THREE.ClampToEdgeWrapping;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(900,16,12),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false,depthWrite:false}));
  const cloudTex=tex(64,64,(g,w,h)=>{
    const gr=g.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.fillRect(0,0,w,h)});
  for(let i=0;i<10;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,fog:false,depthWrite:false,transparent:true}));
    const a=rnd()*6.283,r=550;s.position.set(Math.cos(a)*r,150+rnd()*120,Math.sin(a)*r);s.scale.set(220+rnd()*120,70,1);sky.add(s);
  }
  scene.add(sky);

  // terrain (vertex-coloured, height-based grass -> dark forest -> rock)
  const g=new THREE.PlaneGeometry(1400,1400,170,170).rotateX(-Math.PI/2),pos=g.attributes.position,col=new Float32Array(pos.count*3);
  const cl=new THREE.Color(),lo=new THREE.Color(0x78a63f),mid=new THREE.Color(0x3f6e2b),hi=new THREE.Color(0x7c7a6a);
  for(let i=0;i<pos.count;i++){
    const h=getH(pos.getX(i),pos.getZ(i));pos.setY(i,h);
    cl.copy(lo).lerp(mid,Math.min(1,h/40)).lerp(hi,Math.max(0,(h-110)/50)).multiplyScalar(.9+rnd()*.2);
    col.set([cl.r,cl.g,cl.b],i*3);
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  const ter=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));ter.receiveShadow=true;scene.add(ter);

  // asphalt road with edge lines + dashed centre line; dirt side road
  const roadTex=tex(64,128,(g,w,h)=>{
    g.fillStyle='#3d3d40';g.fillRect(0,0,w,h);g.fillStyle='#e8e8e8';g.fillRect(3,0,3,h);g.fillRect(w-6,0,3,h);
    g.fillStyle='#e8d46a';g.fillRect(w/2-2,0,4,h*.3)});
  roadTex.repeat.set(1,1/3);
  scene.add(ribbon(t=>{const x=-600+t*1200;return[x,roadZ(x)]},150,12,new THREE.MeshLambertMaterial({map:roadTex}),.05));
  scene.add(ribbon(t=>[70+t*30,roadZ(70)-6-t*190],30,5,new THREE.MeshLambertMaterial({color:0x8b6b47}),.08));

  // forest: two instanced meshes (foliage + trunk)
  const fol=new THREE.InstancedMesh(new THREE.ConeGeometry(2.4,8,7).translate(0,5,0),new THREE.MeshLambertMaterial({color:0xffffff}),treeTries),
        trk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.25,.35,2,5).translate(0,1,0),new THREE.MeshLambertMaterial({color:0x5a3d28}),treeTries);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),ps=new THREE.Vector3(),c3=new THREE.Color();
  let k=0;
  for(let i=0;i<treeTries;i++){
    const x=(rnd()-.5)*1200,z=(rnd()-.5)*1200,d=Math.abs(z-roadZ(x)),h=getH(x,z);
    if(d<22||h>140||(h<8&&rnd()>.15)||(Math.abs(x)<170&&d<60&&rnd()>.1))continue;
    const s=.7+rnd()*.9;
    q.setFromAxisAngle(new THREE.Vector3(0,1,0),rnd()*6.28);ps.set(x,h-.2,z);sc.set(s,s*(.9+rnd()*.5),s);
    m4.compose(ps,q,sc);fol.setMatrixAt(k,m4);trk.setMatrixAt(k,m4);
    fol.setColorAt(k,c3.setHSL(.27+rnd()*.05,.45,.16+rnd()*.1));k++;
  }
  fol.count=trk.count=k;fol.castShadow=false;scene.add(fol,trk);

  // village houses along the road (box + hip roof, window facade texture)
  const colliders=[],walls=[0xe8dcc0,0xd9c9a0,0xcfd8d4,0xe5b98a,0xb9c9d9],roofs=[0xa8432f,0x8a3a28,0x7a4a2e];
  const facade=tex(128,128,(g,w,h)=>{
    g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#3a4a5a';for(const x of[20,76])g.fillRect(x,34,32,50);
    g.fillStyle='#8a8a80';g.fillRect(0,h-6,w,6)});
  const roofGeo=new THREE.ConeGeometry(.7071,1,4).rotateY(Math.PI/4);
  for(let x=-150;x<=170;x+=26+rnd()*8)for(const side of[-1,1]){
    const w=9+rnd()*4,d=8+rnd()*3,fl=2+(rnd()*2|0),H=fl*3.2,cx=x,cz=roadZ(x)+side*(24+rnd()*6),gy=getH(cx,cz);
    const t=facade.clone();t.needsUpdate=true;t.repeat.set(Math.round(w/4),fl);
    const body=new THREE.Mesh(new THREE.BoxGeometry(w,H,d),new THREE.MeshLambertMaterial({map:t,color:walls[rnd()*walls.length|0]}));
    body.position.set(cx,gy+H/2,cz);body.castShadow=body.receiveShadow=true;
    const roof=new THREE.Mesh(roofGeo,new THREE.MeshLambertMaterial({color:roofs[rnd()*roofs.length|0]}));
    roof.scale.set(w+1.2,3,d+1.2);roof.position.set(cx,gy+H+1.5,cz);roof.castShadow=true;
    scene.add(body,roof);colliders.push({x:cx,z:cz,hw:w/2,hd:d/2});
  }
  return{colliders,sun,sky};
}
