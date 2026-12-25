// ================================ NEZER ROOM CLASS ================================
// The thing behind the glass is "Complex Entity - Lifeform Fellow" by bac (CC BY 4.0, Sketchfab):
// a man-shaped knot of black wire. Its own skeleton moves it here.
function artNezerEntity(){
  const F=FELLOW,g=joint(),q=geo(new THREE.BufferGeometry());
  q.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(fromB64(F.v,Int16Array),v=>v/32767*F.e),3));q.setAttribute('normal',new THREE.BufferAttribute(fromB64(F.n,Int8Array),3,true));
  q.setAttribute('skinIndex',new THREE.BufferAttribute(fromB64(F.j,Uint8Array),4));q.setAttribute('skinWeight',new THREE.BufferAttribute(fromB64(F.w,Uint8Array),4,true));q.setIndex(new THREE.BufferAttribute(fromB64(F.i,Uint16Array),1));
  const bones=F.bones.map(()=>new THREE.Bone());F.par.forEach((p,i)=>{const o=p<0?[0,0,0]:F.p[p];bones[i].position.set(F.p[i][0]-o[0],F.p[i][1]-o[1],F.p[i][2]-o[2]);(p<0?g:bones[p]).add(bones[i])});
  g.updateMatrixWorld(true);const m=new THREE.SkinnedMesh(q,coat(0x0c0909,.24,.42,{side:THREE.DoubleSide,envMapIntensity:1.5}));g.add(m);m.bind(new THREE.Skeleton(bones),new THREE.Matrix4());m.frustumCulled=false;m.castShadow=true;
  const at=n=>bones[F.bones.indexOf(n)],rnd=[...F.bones].map((_,i)=>[1.7+i*.37,2.9+i*.53,i*2.1]);
  // w 0: dead still.  1: everything pulls toward you
  g.userData.pose=(t,w)=>{const jerk=Math.sin(t*2.3)>.2?1:.35;F.bones.forEach((n,i)=>{const r=rnd[i],a=w*.16*jerk;bones[i].rotation.set(Math.sin(t*r[0]*5+r[2])*a,Math.sin(t*r[1]*3+r[2])*a,Math.sin(t*r[1]*6+r[2]*2)*a)});
    for(const [n,x,z] of[['n10',-1.25,-.18],['n14',-1.15,.18],['n11',-.35,0],['n15',-.45,0],['n8',.22,0],['n17',.1,.35],['n20',.25,0],['n23',-.2,0]])if(at(n)){at(n).rotation.x+=x*w;at(n).rotation.z+=z*w}};
  g.userData.head=at('n17');return g;
}
// black cladding, a low black ceiling, cold light at the foot of the glass and a lit screen behind, so you see the shape first
function nezerDress(cx,cz,w,d){
  const wall=surf('steelblue',{m:2.1,tint:0x23262b,grime:1.1,metal:.35,rough:.62}),rib=coat(0x101215,.5,.5),cold=flat(0xdff2ff),W=w/2-1.03,D=d/2-1.03,H=4.15,L=w-2,g=joint(world,cx-.5,0,cz-.5),c=joint(world,cx,0,cz);
  // the room is even-sized, so its middle sits half a tile off the glass; the doorway is one tile right of that
  for(const [x,z,ry,door] of[[0,-D,0,1],[0,D,Math.PI,0],[-W,0,Math.PI/2,0],[W,0,-Math.PI/2,0]]){const s=joint(g,x,0,z);s.rotation.y=ry;
    if(door)for(const [a,b] of[[-L/2,0],[2,L/2]])part(s,geo(new THREE.BoxGeometry(b-a,H,.06)),wall,(a+b)/2,H/2,0);else part(s,geo(new THREE.BoxGeometry(L,H,.06)),wall,0,H/2,0);
    if(door)block(s,rib,1,3.4,0,2.1,1.5,.12);
    for(let i=0;i<=8;i++){const u=-L/2+i*L/8;if(door&&u>-.1&&u<2.1)continue;block(s,rib,u,H/2,.07,.10,H,.10)}if(!door)for(const y of[.09,1.35,H-.1])block(s,rib,0,y,.06,L,.09,.09);union(s,.5,.4)}
  part(g,geo(new THREE.BoxGeometry(L+.1,.08,L+.1)),coat(0x0a0b0c,.9),0,H,0);
  for(const [x,z,a,b] of[[0,-2.32,4.2,.05],[0,2.32,4.2,.05],[-2.32,0,.05,4.2],[2.32,0,.05,4.2]]){part(c,geo(new THREE.BoxGeometry(a,.035,b)),cold,x,.05,z);part(c,geo(new THREE.BoxGeometry(a,.035,b)),cold,x*.86,3.18,z*.86)}
  for(const [y,z,i] of[[2.9,-1.35,1.5],[1.3,1.2,.7]]){const l=new THREE.PointLight(0xd6ecff,i,8.5,1.5);l.position.set(0,y,z);c.add(l)}
  const pane=graphic(512,320,(x,w,h)=>{const q=x.createRadialGradient(w*.5,h*.45,10,w*.5,h*.5,300);q.addColorStop(0,'#c9d8dc');q.addColorStop(.55,'#8b9ba0');q.addColorStop(1,'#39444a');x.fillStyle=q;x.fillRect(0,0,w,h);const r=mulberry32(8);for(let i=0;i<220;i++){x.fillStyle=`rgba(18,22,22,${r()*.13})`;x.beginPath();x.ellipse(r()*w,r()*h,8+r()*60,3+r()*26,r()*3,0,7);x.fill()}for(let i=0;i<26;i++){x.fillStyle=`rgba(12,14,14,${.1+r()*.25})`;const u=r()*w;x.fillRect(u,r()*h*.4,1+r()*3,40+r()*200)}x.fillStyle='#0c0f10';for(const u of[.25,.5,.75])x.fillRect(u*w-3,0,6,h);x.fillRect(0,h*.5-3,w,6)});
  const lit=sign(c,flat(0xffffff,{map:pane}),0,2.06,D-.62,7.6,3.9,Math.PI);lit.material.color.setScalar(2.7);for(const [x,y,a,b] of[[0,4.03,7.8,.12],[0,.10,7.8,.12],[-3.85,2.06,.14,4],[3.85,2.06,.14,4]])block(c,rib,x,y,D-.64,a,b,.12);
  {const l=new THREE.PointLight(0xc4dce6,3.2,11,1.4);l.position.set(0,2.1,D-1.3);c.add(l)}
  sign(c,stenciled('NEZER','ROOM CLASS   /   DO NOT SCHEDULE','#d8c6ff','#0d0a14',4,false),0,3.72,-2.36,2.0,.5,Math.PI);
}
