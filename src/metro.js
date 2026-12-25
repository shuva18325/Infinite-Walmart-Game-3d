// ================================ MARKET STREET ================================
// Platform 020. Train, tunnel rings, track, columns and signs are modelled and baked in Blender
// (tools/metro_*.py). The track lies .95 m below the platform; Pit knows where.
const Pit={D:.95,on:false,rows:[[-17,-13],[12,16]],
  at(x,z){if(!this.on||Math.abs(x)>43)return 0;for(const [a,b] of this.rows)if(z>a&&z<b)return a<0&&z>-16&&x>-19.3&&x<9.3?0:this.D;return 0},
  floor(){const v=[],ix=[],w=GRID_W/2;for(const [a,b] of [[-GRID_D/2,-17],[-13,12],[16,GRID_D/2]]){const s=v.length/3;v.push(-w,-b,0,w,-b,0,w,-a,0,-w,-a,0);ix.push(s,s+1,s+2,s,s+2,s+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(v.map((_,i)=>i%3===2?1:0),3));g.setIndex(ix);return g},
  // loose things fall onto the track, not onto thin air
  ground(){Phys.floor.position.y=-this.D;const B=new CANNON.Body({mass:0,material:Phys.solid});for(const [a,b] of [[-GRID_D/2-4,-17],[-13,12],[16,GRID_D/2+4]])B.addShape(new CANNON.Box(new CANNON.Vec3(60,.6,(b-a)/2)),new CANNON.Vec3(0,-.6,(a+b)/2));B.addShape(new CANNON.Box(new CANNON.Vec3(14.2,.3,1.5)),new CANNON.Vec3(-5,-.3,-14.5));Phys.w.addBody(B)},
  // creatures climb down and up like you do
  frame(dt){if(!this.on)return;const k=1-Math.exp(-dt*9);for(const e of enemies){const m=e.mesh;if(!m)continue;const d=this.at(e.x,e.z);e.pit=(e.pit??d)+(d-(e.pit??d))*k;const y=m.position.y,b=y===e.pitY?e.pitB:y;e.pitB=b;m.position.y=e.pitY=b-e.pit}}
};
// one mesh out of several baked parts, each [name, x, y, z, mirror x, turn y]
function rawParts(P){const o={};for(const [n,p] of Object.entries(P))o[n]={v:Float32Array.from(fromB64(p.v,Int16Array),v=>v/32767*p.e),n:Float32Array.from(fromB64(p.n,Int8Array),v=>v/127),u:Float32Array.from(fromB64(p.u,Int16Array),v=>v/32767),i:fromB64(p.i,Uint16Array)};return o}
function fuseParts(raw,list){let nv=0,ni=0;for(const [n] of list){nv+=raw[n].v.length;ni+=raw[n].i.length}const V=new Float32Array(nv),N=new Float32Array(nv),C=new Float32Array(nv/3*2),I=new Uint32Array(ni);let a=0,q=0;
  for(const [n,x=0,y=0,z=0,sx=1,ry=0] of list){const r=raw[n],b=a/3,c=Math.cos(ry),s=Math.sin(ry);
    for(let i=0;i<r.v.length;i+=3){const X=r.v[i]*sx,Z=r.v[i+2],nx=r.n[i]*sx,nz=r.n[i+2];V[a+i]=X*c+Z*s+x;V[a+i+1]=r.v[i+1]+y;V[a+i+2]=Z*c-X*s+z;N[a+i]=nx*c+nz*s;N[a+i+1]=r.n[i+1];N[a+i+2]=nz*c-nx*s}
    C.set(r.u,b*2);for(let i=0;i<r.i.length;i+=3){I[q++]=b+r.i[i];I[q++]=b+r.i[i+(sx<0?2:1)];I[q++]=b+r.i[i+(sx<0?1:2)]}a+=r.v.length}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(V,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(C,2));g.setAttribute('uv2',g.attributes.uv);g.setIndex(new THREE.BufferAttribute(I,1));return g}
const Metro={x0:-17,x1:18,X:31,cars:[-12.1,2.1],z:-14.56,cols:[-14.5,-9.5,-4.5,4.5,8.5,13.5],
  stock(){
    if(!this.raw){this.raw=rawParts(METRO.parts);this.tex=[];this.kept={};
      const tex=(s,a,o={})=>{const t=texNew(s,'image/avif',{flipY:false,anisotropy:a,...o});this.tex.push(t);surfTex['metro'+this.tex.length]=t;return t};this.newTex=tex;
      const mat=(k,o={})=>{const nt=tex(METRO[k+'t'],4),m=new THREE.MeshStandardMaterial({map:tex(METRO[k+'c'],8),normalMap:nt,roughnessMap:nt,roughness:1,metalness:.2,...o});m.defines={...m.defines,SCANNED:1};
        m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vUv).b,.06,1.);')};m.customProgramCacheKey=()=>'prop';fixedAssets.add(m);return m};
      this.mat={e:mat('e',{metalness:.42}),u:mat('u'),s:mat('s')};const lm=tex(METRO.l,2,{encoding:THREE.sRGBEncoding});this.inside=[0,1].map(()=>{const m=mat('i',{lightMap:lm,lightMapIntensity:METRO.lk,metalness:.12});return m});
      const pic=(k,o={},n)=>{const m=new THREE.MeshStandardMaterial({map:tex(METRO[k],8,o),roughness:.6});if(n){m.normalMap=m.roughnessMap=tex(METRO[n],4,o);m.roughness=1}m.defines={...m.defines,SCANNED:1};if(n){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vUv).b,.06,1.);')};m.customProgramCacheKey=()=>'prop'}fixedAssets.add(m);return m};
      const wrap={wrapS:THREE.RepeatWrapping};this.tab=pic('tabc',{},'tabn');this.bor=pic('borc',wrap,'born');this.post=pic('post');for(const m of [this.tab,this.bor])m.color.setScalar(1.35);this.card=[0,1].map(()=>{const m=new THREE.MeshBasicMaterial({map:tex(METRO.card,8)});fixedAssets.add(m);return m})}
    this.tex.forEach(t=>texNeed(t))},
  geo(key,list){return this.kept[key]||(this.kept[key]=fuseParts(this.raw,list))},
  put(g,m,p=world,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o},
  // many of one part: [x, y, z, turn y, stretch x]
  many(n,list,shadow,m=this.mat.s){if(!list.length)return;const o=geo(new THREE.InstancedMesh(this.geo(n,[[n]]),m,list.length)),t=new THREE.Object3D();list.forEach(([x,y,z,r=0,sx=1],i)=>{t.position.set(x,y,z);t.rotation.set(0,r,0);t.scale.set(sx,1,1);t.updateMatrix();o.setMatrixAt(i,t.matrix)});o.receiveShadow=true;o.castShadow=!!shadow;o.frustumCulled=false;world.add(o);return o},
  // the curve every wall beside the track follows: metres along it -> [distance from the wall, height, lean]
  arc:(()=>{const p=[];for(let i=0;i<=3;i++)p.push([.12,-1+2.55*i/3,1,0]);for(let i=1;i<=22;i++){const a=Math.PI/2*i/22,nx=Math.cos(a)/3.38,ny=-Math.sin(a)/3.27,l=Math.hypot(nx,ny);p.push([3.5-3.38*Math.cos(a),1.55+3.27*Math.sin(a),nx/l,ny/l])}let s=-1;p.forEach((q,i)=>{if(i)s+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);q.push(s)});return p})(),
  // tiles, soot or a mosaic strip along that curve.  s=1 north wall, -1 south
  vault(mat,x0,x1,z,s,o={}){const V=[],N=[],C=[],A=[],I=[],P=this.arc.filter(p=>p[1]>=(o.from??-2)-.001&&p[1]<=(o.to??9)+.001),n=P.length,off=o.off||0;for(const x of [x0,x1])P.forEach((p,i)=>{V.push(x,p[1]+p[3]*off,z+s*(p[0]+p[2]*off));N.push(0,p[3],s*p[2]);C.push(s*x/(o.w||1),1-i/(n-1));A.push(p[4])});
    for(let i=0;i<n-1;i++){const a=i,b=i+n,c=i+n+1,d=i+1;s>0?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)}const g=geo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(C,2));g.setAttribute('arcV',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);const m=part(world,g,mat);m.receiveShadow=true;return m},
  // concrete face above an arch, where a round tunnel meets a square room
  brow(mat){const sh=new THREE.Shape(),P=this.arc.filter(p=>p[1]>=1.54);sh.moveTo(0,1.55);sh.lineTo(0,5);sh.lineTo(3.5,5);for(let i=P.length-1;i>=0;i--)sh.lineTo(P[i][0],P[i][1]);const m=part(world,geo(new THREE.ExtrudeGeometry(sh,{depth:.36,bevelEnabled:false})),mat);m.receiveShadow=true;return m},
  // platform lamps: [x, z, lit].  Rows and columns stay 8 m apart, the flicker map needs that
  lamps(){const L=[];for(let x=-36;x<=36;x+=8)for(let z=-12;z<=12;z+=8){const hall=Math.abs(x)<17,cross=Math.abs(x)>31;if(!hall&&!cross&&Math.abs(z)<9||hall&&Math.abs(x)<5&&z===-4)continue;L.push([x,z,hall?!['-12,-4','4,12'].includes(x+','+z):cross?Math.abs(z)>9:!['-20,-12','-28,12','28,-12'].includes(x+','+z)])}return L},
  lamp(x,z,lit){const y=Math.abs(x)>17&&Math.abs(x)<31?4.12:4.30,g=this.tubeG||(this.tubeG=(()=>{const g=[];for(const a of[-.79,.79])for(const q of[-.052,.052]){const c=new THREE.CylinderGeometry(.0135,.0135,1.46,8);c.rotateZ(Math.PI/2);c.translate(a,-.062,q);g.push(c)}const o=new THREE.BufferGeometry(),P=[],N=[],I=[];for(const c of g){const b=P.length/3;P.push(...c.attributes.position.array);N.push(...c.attributes.normal.array);for(const i of c.index.array)I.push(b+i)}o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setIndex(I);return o})());
    this.put(this.geo('lamp',[['batten',-.79],['batten',.79]]),this.mat.s,world,x,y,z);const m=new THREE.Mesh(g,MAT.fixtureOn);m.position.set(x,y,z);world.add(m);fixtures.push({x,z,litAtNight:lit,mesh:m,flicker:.7,gain:1.15})}
};
function metroStation(){
  const M=Metro;M.stock();Pit.on=true;Pit.ground();Mix.trainAt=0;const {x0,x1,X}=M,D=Pit.D,b=instances(),soot=surf('soot',{m:3,tint:0xb0a99c,grime:1.1}),face=surf('soot',{m:3,tint:0x7d776c,grime:1.4}),stone=surf('ballast',{m:1.5,tint:0xb9b2a6,grime:.9,macro:.8,wet:.25}),tile=surf('subway',{m:2.7,grime:1.5,arc:1}),dark=coat(0x050606,.95),steel=surf('rustpaint',{m:1.5,tint:0x6a6a62,grime:1.1,metal:.2});
  const wallAt=(x,z)=>{const i=gi(...worldToCell(x,z));if(grid[i]===G_WALK)grid[i]=G_PROPS},strip=(m,z0,z1,y,nx=0,xa=-58,xb=58)=>{const o=part(world,geo(new THREE.PlaneGeometry(xb-xa,z1-z0)),m,(xa+xb)/2,y,(z0+z1)/2);o.rotation.x=-Math.PI/2;o.receiveShadow=true;return o},side=(m,z,s,y0,y1,xa=-58,xb=58)=>{const o=part(world,geo(new THREE.PlaneGeometry(xb-xa,y1-y0)),m,(xa+xb)/2,(y0+y1)/2,z);if(s<0)o.rotation.y=Math.PI;o.receiveShadow=true;return o};
  const rings=[],tracks=[],edges=[],cables=[],bulbs=[],girder=[];
  for(const s of [1,-1]){                                                     // s=1 north track, wall on -z; s=-1 south track
    const wz=s>0?-17:16,ez=s>0?-13:12,tz=wz+s*2.44,ry=s>0?Math.PI:0;
    strip(stone,Math.min(wz,ez),Math.max(wz,ez),-D);side(face,ez,-s,-D,0);side(face,wz,s,-D,0);
    // the refuge under the platform edge
    for(let x=x0+.9;x<x1;x+=1.8)b.put('hole',cubeUnit,dark,x,-.52,ez-s*.004,1.36,.62,.03);
    for(let x=-42;x<43;x+=2.1)tracks.push([x,0,tz,s>0?0:Math.PI]);
    for(const q of [-1,1]){b.put('farrail',cubeUnit,steel,51,-D+.10,tz+q*.7175,15,.14,.07);b.put('farrail',cubeUnit,steel,-51,-D+.10,tz+q*.7175,15,.14,.07)}
    for(let i=0;i<19;i++)edges.push([x0+(i+.5)*(x1-x0)/19,0,ez,ry,(x1-x0)/19/1.8]);
    for(const [a,c] of [[-43,x0],[x1,43]]){b.put('nose',cubeUnit,soot,(a+c)/2,-.045,ez-s*-.10,c-a,.10,.30)}
    // round iron tunnels, tiled station, square crossings
    for(let x=-57;x<57;x++){const c=x+.5;if(c>x0&&c<x1||Math.abs(c)>X&&Math.abs(c)<43.2)continue;rings.push([s>0?x+1:x,0,wz,ry]);if(Math.abs(c)<X)rings.push([s>0?x:x+1,0,wz+s*7,ry+Math.PI])}
    M.vault(tile,x0,x1,wz,s);M.vault(M.bor,x0,x1,wz,s,{from:2.2,to:2.5,off:.012,w:.836});
    for(const [x,q] of [[x0,0],[x1,-.36],[-X,-.36],[X,0]])for(const h of [0,1]){if(h===0&&Math.abs(x)<X)continue;const o=M.brow(soot);o.rotation.y=(h?-s:s)>0?-Math.PI/2:Math.PI/2;o.position.set(x+q+((h?-s:s)>0?.36:0),0,h?wz+s*7:wz)}
    for(const x of [-43,43]){const far=part(world,geo(new THREE.PlaneGeometry(8,7)),flat(0x000000),x*1.33,2,wz+s*3);far.rotation.y=x>0?-Math.PI/2:Math.PI/2;b.put('lintel',cubeUnit,soot,x+Math.sign(x)*.3,4.75,wz+s*2,.6,.5,4);const q=part(world,geo(new THREE.PlaneGeometry(15,6)),soot,x+Math.sign(x)*7.5,2,ez+s*.02);if(s>0)q.rotation.y=Math.PI;for(let i=0;i<4;i++)grid[gi(x>0?87:0,worldToCell(0,wz+s*(i+.5))[1])]=G_PROPS}
    for(let x=-42;x<42;x+=2)if(x+2<x0&&x>-X||x>x1&&x+2<X)cables.push([s>0?x+2:x,.55,wz,ry]);
    for(const [x,on] of [[-28,0],[-22.5,1],[23,1],[28.5,0]]){bulbs.push([x,2.2,wz+s*.26,ry+Math.PI]);egg(world,flat(on?0xffb25c:0x2a2418),x,2.2,wz+s*.35,.075,.075,.06,12).material.color.multiplyScalar(on?3.2:1);if(on){const l=new THREE.PointLight(0xffa552,3,11,1.5);l.position.set(x,2.3,wz+s*1);world.add(l)}}
    for(let x=x0+1;x<x1;x+=2)girder.push([x,0,ez-s*.25,Math.PI/2]);
  }
  M.many('ring',rings.filter(r=>r[0]<0));M.many('ring',rings.filter(r=>r[0]>=0));M.many('track',tracks);M.many('edge',edges);M.many('cable',cables);M.many('bulkhead',bulbs);
  // riveted columns under riveted beams
  const col=[],beams=[...girder];for(const x of M.cols){for(const z of [-10.5,9.5]){col.push([x,0,z]);wallAt(x,z);volStamp(x,z,.36,.36,0,4.6);shade(world,x,z,1.5,1.5,.8)}for(let k=0;k<13;k++)beams.push([x,0,-12.2+2*k])}
  M.many('column',col,true);M.many('beam',beams);
  // names in mosaic, paper in frames
  const lean=y=>{const P=M.arc;for(let i=1;i<P.length;i++)if(P[i][1]>=y){const t=(y-P[i-1][1])/(P[i][1]-P[i-1][1]);return[lerp(P[i-1][0],P[i][0],t),Math.atan2(-lerp(P[i-1][3],P[i][3],t),lerp(P[i-1][2],P[i][2],t))]}},
    hang=(g,m,x,y,s,out)=>{const [d,a]=lean(y),o=part(world,g,m,x,y,(s>0?-17:16)+s*(d+out));o.rotation.order='YXZ';o.rotation.y=s>0?0:Math.PI;o.rotation.x=a;o.receiveShadow=true;return o},
    tabG=geo(new THREE.PlaneGeometry(2.95,.795)),postG=[0,1,2,3].map(i=>{const g=geo(new THREE.PlaneGeometry(1.18,1.78)),u=g.attributes.uv;for(let k=0;k<4;k++){u.setX(k,(u.getX(k)+i)/4);u.setY(k,1-u.getY(k))}return g});{const u=tabG.attributes.uv;for(let k=0;k<4;k++)u.setY(k,1-u.getY(k))}
  for(const [x,s] of [[-12.4,-1],[.5,-1],[13.4,-1],[13.4,1],[-14.6,1]])hang(tabG,M.tab,x,1.30,s,.012);
  const frames=[];[[-8.7,-1],[-5.6,-1],[-2.9,-1],[4,-1],[6.9,-1],[9.6,-1],[16.8,-1],[-15.8,-1],[10.4,1],[16.6,1]].forEach(([x,s],i)=>{frames.push([x,1.12,(s>0?-17:16)+s*.135,s>0?0:Math.PI]);const p=part(world,postG[i*3%4],M.post,x,1.12,(s>0?-17:16)+s*.146);p.rotation.y=s>0?0:Math.PI;p.receiveShadow=true});
  M.many('frame',frames);
  // boards over the platform that nobody updates
  const [lc,lx]=_cvWH(1024,192),lt=geo(new THREE.CanvasTexture(lc)),led=flat(0xffffff,{map:lt});led.color.setScalar(2.2);const ind=[];
  for(const [x,z] of [[-6.8,-11.2],[10.6,-11.2],[-8.6,8.2],[10.8,8.2]]){ind.push([x,3.32,z,Math.PI/2]);for(const k of [-1,1])sign(world,led,x+k*.106,3.32,z,2.36,.4,k*Math.PI/2)}
  M.many('indic',ind);let lastMsg=-1;const msgs=[['LAST STOP','1 MIN'],['LAST STOP','1 MIN'],['STAND BEHIND','THE YELLOW LINE'],['LAST STOP','1 MIN'],['DO NOT LEAN OUT','TO LOOK FOR IT'],['LAST STOP','0 MIN'],['THANK YOU FOR','WAITING '+(1997+(game.worldSeed%20))]];
  Doom.frame.push(()=>{const n=Math.floor(game.time/5)%msgs.length,off=game.power==='OFF',k=off?-2:n;if(k===lastMsg)return;lastMsg=k;const x=lx;x.fillStyle='#060403';x.fillRect(0,0,1024,192);if(!off){x.fillStyle='#ff9a22';x.font='bold 78px monospace';x.textAlign='left';x.fillText(msgs[n][0],26,82);x.textAlign=/MIN/.test(msgs[n][1])?'right':'left';x.fillText(msgs[n][1],/MIN/.test(msgs[n][1])?1000:26,168)}x.fillStyle='#000b';for(let i=0;i<1024;i+=5)x.fillRect(i,0,1.6,192);for(let i=0;i<192;i+=5)x.fillRect(0,i,1024,1.6);lt.needsUpdate=true});
  // signals: always red
  const sig=[[19.4,1.95,-16.35,-1],[-18.4,1.95,15.35,1]];M.many('signal',sig.map(([x,y,z,k])=>[x,y,z,k*Math.PI/2]));
  for(const [x,y,z,k] of sig){for(const [dy,c] of [[.17,0xff1c0a],[-.17,0x0c1a10]])egg(world,flat(c),x+k*.03,y+dy,z,.02,.058,.058,12).material.color.multiplyScalar(dy>0?4:1);const l=new THREE.PointLight(0xff2a10,1.3,7,1.7);l.position.set(x+k*.6,y+.1,z);world.add(l)}
  metroTrain(b);metroHall(b,soot,steel);b.finish();
}
// two cars, long out of service. The second one has its doors open and its lights on.
function metroTrain(b){
  const M=Metro,z=M.z,T=[0,Math.PI],mods=[-4.4,0,4.4],flick=[];
  const pane=M.pane||(M.pane=(()=>{const [c,x]=_cvWH(256,256),r=mulberry32(8);x.fillStyle='rgba(30,34,30,.30)';x.fillRect(0,0,256,256);for(let i=0;i<70;i++){const g=x.createRadialGradient(0,0,0,0,0,1);x.save();x.translate(r()*256,r()*256);x.rotate(r()*3);x.scale(10+r()*60,4+r()*26);g.addColorStop(0,'rgba(120,110,84,'+r()*.13+')');g.addColorStop(1,'rgba(120,110,84,0)');x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()}x.strokeStyle='rgba(200,205,190,.20)';for(let i=0;i<16;i++){x.lineWidth=.6+r();x.beginPath();let X=r()*256,Y=r()*256;x.moveTo(X,Y);for(let q=0;q<4;q++)x.lineTo(X+=(r()-.5)*70,Y+=(r()-.5)*40);x.stroke()}
      const m=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,roughness:.12,metalness:.1,side:THREE.DoubleSide,envMapIntensity:1.6});fixedAssets.add(m);return m})()),
    quads=(key,list)=>M.kept[key]||(M.kept[key]=(()=>{const V=[],N=[],C=[],I=[];for(const {p,u=[0,0,1,1],n} of list){const s=V.length/3;p.forEach(q=>V.push(...q));for(let i=0;i<4;i++)N.push(...n);C.push(u[0],u[3],u[2],u[3],u[2],u[1],u[0],u[1]);I.push(s,s+1,s+2,s,s+2,s+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(C,2));g.setIndex(I);return g})()),
    wall=(x,y,w,h,Z,s,u)=>({p:[[x-s*w/2,y-h/2,Z],[x+s*w/2,y-h/2,Z],[x+s*w/2,y+h/2,Z],[x-s*w/2,y+h/2,Z]],n:[0,0,s],u});
  M.cars.forEach((t,car)=>{const g=joint(world,t,0,z),live=car===1,open=(m,s)=>live&&m===0&&s===1,light=Input.mobile&&!live;
    M.put(M.geo('body',[...mods.flatMap(x=>T.map(r=>['side',x,0,0,1,r])),...T.map(r=>['front',0,0,0,1,r])]),M.mat.e,g);M.put(M.geo('gear',[...mods.map(x=>['roof',x]),['under'],['bogie',-4.6],['bogie',4.6]]),M.mat.u,g);
    const m=M.inside[car];if(!light)M.put(M.geo('cabin',[...mods.flatMap(x=>T.map(r=>['int',x,0,0,1,r])),...T.map(r=>['bulk',0,0,0,1,r])]),m,g);
    const shut=[];for(const x of mods)T.forEach((r,i)=>{if(!open(x,i?-1:1))for(const k of [-1,1])shut.push(['leaf',x,0,0,k,r])});M.put(M.geo('doors'+car,shut),m,g);
    if(live)for(const k of [-1,1])M.put(M.geo('leafs'+k,[['leaf',0,0,0,k]]),m,g,k*.60);
    // glass, lamps, cards
    const win=[],tubes=[],cards=[];for(const x of mods)for(const s of [1,-1]){for(const q of [-1,1]){win.push(wall(x+q*1.52,1.34,1.02,.78,s*1.40,s));if(!open(x,s))win.push(wall(x+q*.34,1.29,.35,.84,s*1.372,s))}
      tubes.push({p:[[x-2.19,2.187,s*.50],[x+2.19,2.187,s*.50],[x+2.19,2.187,s*.78],[x-2.19,2.187,s*.78]],n:[0,-1,0]});
      const at=(X,w,u,h=.25)=>{const ax=X,dy=h/2*.69,dz=h/2*.72;cards.push({p:[[ax+s*w/2,2.045-dy,s*(1.135+dz)],[ax-s*w/2,2.045-dy,s*(1.135+dz)],[ax-s*w/2,2.045+dy,s*(1.135-dz)],[ax+s*w/2,2.045+dy,s*(1.135-dz)]],n:[0,-.7,-s*.7],u})};
      at(x,2.02,[0,0,1,.484],.124);const j=((x/4.4+1)*2+(s>0?0:1))|0;at(x-1.62,.98,[(j%4)/4,.5,(j%4+.992)/4,1]);at(x+1.62,.98,[((j+2)%4)/4,.5,((j+2)%4+.992)/4,1])}
    const w=M.put(quads('glass'+car,win),pane,g);w.receiveShadow=false;w.renderOrder=3;const tm=flat(0xffeec4,{side:THREE.DoubleSide});M.put(quads('tubes',tubes),tm,g);if(!light)M.put(quads('cards',cards),M.card[car],g);
    // words on the outside
    const word=(t,w,h,x,y,zz,s,c='#d9d2bd')=>{const o=sign(g,flat(0xffffff,{map:graphic(1024,Math.round(1024*h/w),(q,W,H)=>{q.clearRect(0,0,W,H);q.fillStyle=c;q.font='900 '+H*.86+'px Arial, sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText(t,W/2,H*.54,W*.98);q.globalCompositeOperation='destination-out';const r=mulberry32(t.length*3+car);for(let i=0;i<220;i++){q.fillStyle='rgba(0,0,0,'+r()*.8+')';q.beginPath();q.ellipse(r()*W,r()*H,r()**3*22,r()**3*6+.6,r(),0,7);q.fill()}}),transparent:true,depthWrite:false}),x,y,zz,w,h,s>0?0:Math.PI);o.material.color.setScalar(.62);return o};
    word('MARKET STREET LINE',2.5,.13,-2.2,1.935,1.4325,1);word('020'+(3+car),.42,.12,5.0,1.935,1.4325,1);
    for(const s of [-1,1]){const lit=live&&s>0,o=sign(g,flat(0xffffff,{map:graphic(512,96,(q,W,H)=>{q.fillStyle='#050403';q.fillRect(0,0,W,H);q.fillStyle=lit?'#ffb52e':'#3a2c14';q.font='bold 66px monospace';q.textAlign='center';q.fillText(lit?'LAST STOP':'NO SERVICE',W/2,71,W*.95);q.fillStyle='#0009';for(let i=0;i<W;i+=4)q.fillRect(i,0,1.3,H)})}),s*6.938,2.17,0,1.08,.19,s*Math.PI/2);o.material.color.setScalar(lit?2.4:.8);
      for(const k of [-1,1])for(const q of [.835,1.025]){const on=lit&&!(k>0&&q>1);egg(g,flat(on?0xfff2cf:0x1c1d1b),s*6.925,.44,k*q,.012,.054,.054,14).material.color.multiplyScalar(on?7:1)}
      if(!live&&s<0)for(const k of [-1,1])egg(g,flat(0xff1808),-6.94,.44,k*.60,.03,.036,.036,10).material.color.multiplyScalar(3)}
    // one box casts the shadow for the lot
    const sh=M.ghost||(M.ghost=(()=>{const q=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});fixedAssets.add(q);return q})()),sb=part(g,geo(new THREE.BoxGeometry(13.7,2.7,2.7)),sh,0,1.3,0);sb.castShadow=true;
    const L=new THREE.PointLight(0xffe0a6,live?1.9:.5,live?8.5:6,1.5);L.position.set(t+(live?0:1),1.95,z+(live?.9:.3));world.add(L);
    let next=0,k=1;flick.push(dt=>{const off=game.power==='OFF';if(live){next-=dt;if(next<=0){next=Math.random()<.16?.05+Math.random()*.12:2+Math.random()*7;k=next<.3?.35+Math.random()*.4:1}}else{next-=dt;if(next<=0){k=Math.random()<.24?.5+Math.random()*.5:.045;next=k>.1?.03+Math.random()*.16:.4+Math.random()*5}}
      const v=k*(off?live?.35:.02:1);m.lightMapIntensity=METRO.lk*v;tm.color.setHex(0xffeec4).multiplyScalar(.03+3.4*v);M.card[car].color.setScalar(.02+.62*v);L.intensity=(live?1.9:.8)*v});
    });
  Doom.frame.push(dt=>{Pit.frame(dt);for(const f of flick)f(dt)});
  // headlamp on the rails
  const H=new THREE.PointLight(0xfff0c8,2.4,13,1.3);H.position.set(11.3,.35,z);world.add(H);for(const q of [-1.025,-.835,.835]){const m=part(world,Gate.fan||(Gate.fan=Gate.cone()),M.beam||(M.beam=(()=>{const q=Gate.beamMat();q.color.setHex(0x6b6250);fixedAssets.add(q);return q})()),9.05,.44,z+q);m.rotation.set(0,Math.PI/2,0);m.scale.set(1.5,1.5,2.6);m.castShadow=false}
  // solid train, one lit aisle you can walk into
  for(let x=-19;x<9;x++)for(const r of [-15.5,-14.5,-13.5]){const i=gi(...worldToCell(x+.5,r));grid[i]=r===-14.5&&x>=-4&&x<8||r===-13.5&&(x===1||x===2)?G_WALK:G_PROPS}
  volStamp(-5,-14.5,28,.5,0,2.6);
}
// the platform itself: lift house, benches, kiosk, two ways out that are not
function metroHall(b,soot,steel){
  const M=Metro,wall=shellMat('w'),dark=coat(0x101413,.6,.3),blue=surf('steelblue',{m:1.6,tint:0xc4dcea,grime:1.2}),shut=surf('shutter',{m:2.2,tint:0x9c9a90,grime:1.4}),box=(m,x,y,z,w,h,d)=>b.put('mh'+m.id,cubeUnit,m,x,y,z,w,h,d),solid=(x,z,w,d)=>{for(let i=Math.floor(x-w/2+.2);i<x+w/2-.2;i++)for(let j=Math.floor(z-d/2+.2);j<z+d/2-.2;j++){const k=gi(...worldToCell(i+.5,j+.5));if(grid[k]===G_WALK)grid[k]=G_PROPS}},glow=(t,s,x,y,z,w,h,ry,ink='#f4f1e4',bg='#17452f')=>{const m=flat(0xffffff,{map:graphic(1024,Math.round(1024*h/w),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=ink;c.lineWidth=H*.03;c.strokeRect(H*.07,H*.07,W-H*.14,H-H*.14);c.fillStyle=ink;c.textAlign='center';c.font='900 '+H*(s?.5:.62)+'px Arial, sans-serif';c.fillText(t,W/2,H*(s?.56:.72),W*.9);if(s){c.font='bold '+H*.2+'px Arial, sans-serif';c.fillText(s,W/2,H*.83,W*.88)}})});m.color.setScalar(1.35);return sign(world,m,x,y,z,w,h,ry)};
  // lift house: the back of the cabin gets proper walls
  for(const k of [-1,1])box(wall,.5+k*2.56,2.5,-2.2,.14,5,4.7);box(wall,.5,2.5,.18,5.26,5,.14);for(const k of [-1,1]){box(dark,.5+k*2.64,.09,-2.2,.03,.18,4.7);box(dark,.5+k*2.62,.6,.22,.14,1.2,.14)}box(dark,.5,.09,.26,5.26,.18,.03);solid(.5,-.2,5,1);
  // the line map, the only thing on this platform that is lit on purpose
  box(dark,.5,1.75,.30,3.3,1.5,.10);const map=flat(0xffffff,{map:graphic(1024,460,(c,W,H)=>{const r=mulberry32(12);c.fillStyle='#e9e4d3';c.fillRect(0,0,W,H);c.fillStyle='#14304f';c.fillRect(0,0,W,58);c.fillStyle='#f0ecdc';c.font='900 36px Arial, sans-serif';c.fillText('MARKET STREET TRANSIT',22,42);c.lineWidth=11;c.lineJoin=c.lineCap='round';const L=[['#1b4fa0',[[40,300],[300,300],[420,190],[980,190]]],['#b8342a',[[90,120],[260,120],[420,300],[640,300],[760,400],[960,400]]],['#d89a1e',[[120,420],[420,420],[640,190],[640,90],[900,90]]]];for(const [k,p] of L){c.strokeStyle=k;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()}const S=[[90,300,'HARBOR'],[210,300,'CANAL'],[420,190,'MARKET ST'],[560,190,'AISLE 14'],[640,190,'GARDEN CENTER'],[800,190,'COLD CHAIN'],[960,190,'LAST STOP'],[170,120,'DEPOT'],[640,300,'RETURNS'],[880,400,'STAFF ONLY'],[250,420,'POOL ROOMS'],[780,90,'ROOF']];c.font='bold 15px Arial, sans-serif';for(const [x,y,t] of S){c.fillStyle='#fff';c.strokeStyle='#111';c.lineWidth=4;c.beginPath();c.arc(x,y,9,0,7);c.fill();c.stroke();c.fillStyle='#111';c.fillText(t,x-24,y-17)}c.strokeStyle='#b01c10';c.lineWidth=5;c.beginPath();c.ellipse(420,190,44,26,0,0,7);c.stroke();c.fillStyle='#b01c10';c.font='italic bold 25px "Comic Sans MS", cursive';c.fillText('you are here',250,252);c.fillText('(still)',452,252);c.strokeStyle='#111c';c.lineWidth=7;for(let i=0;i<34;i++){c.beginPath();c.moveTo(930+r()*70,165+r()*50);c.lineTo(930+r()*70,165+r()*50);c.stroke()}})});map.color.setScalar(.95);sign(world,map,.5,1.75,.355,3.1,1.36,0);
  const ml=new THREE.PointLight(0xfff4d8,.9,5,1.6);ml.position.set(.5,2.6,1.3);world.add(ml);box(dark,.5,2.58,.42,3.3,.06,.2);
  for(const [x,ry] of [[-2.16,-Math.PI/2],[3.16,Math.PI/2]])glow(x<0?'LIFT  →':'←  LIFT','',x,3.0,-2.2,2.0,.44,ry);
  // ways out, shut
  for(const [x,k] of [[M.x0,1],[M.x1,-1]]){const z=1;box(soot,x+k*.12,1.45,z,.24,2.9,3.7);box(shut,x+k*.27,1.30,z,.06,2.6,3.0);for(const q of [-1,1])box(steel,x+k*.30,1.40,z+q*1.62,.20,2.8,.22);box(steel,x+k*.30,2.86,z,.26,.34,3.5);glow('EXIT','STREET LEVEL',x+k*.445,3.38,z,2.3,.56,k*Math.PI/2);box(dark,x+k*.38,3.38,z,.1,.64,2.4);box(steel,x+k*.32,.34,z,.05,.10,2.9)}
  // closed newsstand
  {const x=12.2,z=1.6;box(blue,x,1.3,z,3.2,2.6,1.9);box(shut,x,1.55,z-.97,2.6,1.5,.05);box(shut,x,1.80,z+.97,2.6,1.02,.05);
    // somebody left the light on in there
    const lit=flat(0xffffff,{map:graphic(512,96,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#7a4a18');g.addColorStop(1,'#ffd694');c.fillStyle=g;c.fillRect(0,0,W,H);const r=mulberry32(6);for(let i=0;i<26;i++){c.fillStyle='rgba(30,16,6,'+(.35+r()*.5)+')';const w=10+r()*24,h=20+r()*50;c.fillRect(r()*W,H-h,w,h)}c.fillStyle='#120a04';c.beginPath();c.ellipse(362,H,26,60,0,0,7);c.fill();c.beginPath();c.arc(362,30,17,0,7);c.fill()})});lit.color.setScalar(1.5);sign(world,lit,x,1.045,z+.957,2.56,.49,0);const nl=new THREE.PointLight(0xffb866,2.2,6.5,1.5);nl.position.set(x,1.1,z+1.7);world.add(nl);Doom.frame.push(()=>{const k=game.power==='OFF'?.05:Math.sin(game.time*.31)>.93?.12+Math.random()*.2:1;lit.color.setScalar(1.5*k);nl.intensity=2.2*k});
    for(const s of [-1,1]){const p=part(world,geo((()=>{const g=new THREE.PlaneGeometry(1.0,1.5),u=g.attributes.uv,i=s>0?2:0;for(let k=0;k<4;k++){u.setX(k,(u.getX(k)+i)/4);u.setY(k,1-u.getY(k))}return g})()),M.post,x+s*1.612,1.42,z);p.rotation.y=s*Math.PI/2;p.receiveShadow=true}for(const s of [-1,1]){box(steel,x,.80,z+s*1.10,2.9,.05,.34);const a=part(world,geo(new THREE.BoxGeometry(3.5,.03,.9)),blue,x,2.48,z+s*1.30);a.rotation.x=s*.34;a.castShadow=true}box(dark,x,2.66,z,3.4,.12,2.1);for(const s of [-1,1])glow('NEWS','YESTERDAY, TODAY AND YESTERDAY',x,2.98,z+s*.6,2.4,.5,s>0?0:Math.PI,'#f4e3b0','#5c1a14');box(dark,x,2.98,z,2.46,.56,1.15);solid(x,z,4,2);volStamp(x,z,3.2,1.9,0,2.6);shade(world,x,z,5,3.6,.7)}
}
// what the night left: paint, rats, cables that came down
function rotStation(rng){
  const at=(m,x,y,z,w,h,ry)=>{const o=part(world,geo(new THREE.PlaneGeometry(w,h)),m,x,y,z);o.rotation.y=ry;return o},red='#a5201a',wht='#cfc7b4',grn='#4d8a52';
  at(spray('IT RIDES TOO',red,900,260,150,2),-14.4,.62,-13.098,3.0,.86,0);at(spray('LAST STOP\nIS NOT A STOP',wht,900,420,150,5),-8.0,1.2,15.78,2.6,1.2,Math.PI);
  at(spray('they announce\nyour name',wht,900,420,130,9),-16.985,1.7,-5.4,3.4,1.6,Math.PI/2);at(spray('DON\'T BOARD',red,900,300,160,11),17.985,2.0,-5.6,3.8,1.25,-Math.PI/2);
  const tally=geo(new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.8,map:graphic(512,512,(c,w,h)=>{const r=mulberry32(3);c.strokeStyle='#d6cfbd';c.lineWidth=5;c.lineCap='round';for(let j=0;j<7;j++)for(let i=0;i<7;i++){const x=24+i*68,y=30+j*66;for(let k=0;k<4;k++){c.beginPath();c.moveTo(x+k*11+r()*3,y+r()*4);c.lineTo(x+k*11+r()*3,y+38+r()*4);c.stroke()}c.beginPath();c.moveTo(x-5,y+34);c.lineTo(x+42,y+6);c.stroke()}})}));
  at(tally,-16.985,1.6,6.2,1.7,1.7,Math.PI/2);at(tally,17.985,1.5,7.2,1.7,1.7,-Math.PI/2);
  for(let i=0;i<20;i++){const n=rng()<.5,x=(rng()<.5?-1:1)*(19+rng()*11),z=(n?-14.5:13.5)+(rng()-.5)*3,l=.6+rng()*1.6,q=rng()*6;line3(world,G.black,[[x,4.4,z],[x+.05,4.4-l*.6,z+.05],[x+Math.cos(q)*.25,4.4-l,z+Math.sin(q)*.25]],.012,10,5)}
  for(let i=0;i<8;i++){const s=i%2?-1:1,z=(s<0?-14.5:13.5)+(s<0?(rng()<.5?-1.9:.9):rng()*2.4-1.2),rat=stockNeed('street_rat').clone();rat.scale.setScalar(1.75);let x=s<0?12+rng()*20:rng()*60-30,v=0,t=0,dir=1;const lo=s<0?10:-40;world.add(rat);
    Doom.frame.push(dt=>{t-=dt;const near=dist2d(player.x,player.z,x,z)<5;if(near&&v<1){v=3.4;dir=Math.sign(x-player.x)||1;t=2}else if(t<=0){t=.5+Math.random()*2.6;v=Math.random()<.5?0:1.1+Math.random();if(Math.random()<.35)dir=-dir}x+=dir*v*dt;if(x>40)dir=-1;if(x<lo)dir=1;rat.position.set(x,(v?Math.abs(Math.sin(game.time*19))*.012:0)-Pit.D,z);rat.rotation.y=dir>0?Math.PI/2:-Math.PI/2;rat.visible=dist2d(player.x,player.z,x,z)<16})}
}
