// ================================ PEOPLE ====================================
// Rigged scans (Microsoft Rocketbox, MIT) driven by motion capture. Poses are
// solved here rather than through THREE.Bone so limbs can be stretched, aimed
// and stuttered per entity; matrices go straight to the skinning texture.
const Cast={bodies:{},clips:{},bone:null,dummy:null,ident:null};
const Q4={mul(o,i,a,j,b,k){const x=a[j],y=a[j+1],z=a[j+2],w=a[j+3],X=b[k],Y=b[k+1],Z=b[k+2],W=b[k+3];o[i]=w*X+x*W+y*Z-z*Y;o[i+1]=w*Y-x*Z+y*W+z*X;o[i+2]=w*Z+x*Y-y*X+z*W;o[i+3]=w*W-x*X-y*Y-z*Z},
  rot(q,i,x,y,z,o){const a=q[i],b=q[i+1],c=q[i+2],w=q[i+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[0]=x+w*tx+b*tz-c*ty;o[1]=y+w*ty+c*tx-a*tz;o[2]=z+w*tz+a*ty-b*tx;return o}};
const fromB64=(d,T)=>{const s=atob(d),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new T(a.buffer)};
function castInit(){
  Cast.names=PEOPLE.bones;Cast.bone=n=>Cast.names.indexOf(n);
  for(const [k,c] of Object.entries(PEOPLE.clips))Cast.clips[k]={...c,q:Float32Array.from(fromB64(c.q,Int16Array),v=>v/32767)};
  Cast.dummy=Cast.names.map(()=>new THREE.Bone());Cast.ident=Cast.names.map(()=>new THREE.Matrix4());
}
function castTex(id,k){const t=texNew(PEOPLE.cast[id].tex[k],'image/avif',{anisotropy:8});(Cast.wait=Cast.wait||[]).push(t.ready);return t}
// face presets in rest space: [bone, dx,dy,dz (metres)] or jaw drop in radians
const FACE={
  greeter:{move:[['LMouthCorner',.016,.017,-.007],['RMouthCorner',-.016,.017,-.007],['LCaninus',.007,.008,0],['RCaninus',-.007,.008,0],['LUpperlip',.004,.006,0],['RUpperlip',-.004,.006,0],['LMouthBottom',.007,.001,0],['RMouthBottom',-.007,.001,0],['LEyeBlinkTop',0,.0035,0],['REyeBlinkTop',0,.0035,0],['LCheek',.003,.006,.002],['RCheek',-.003,.006,.002]],jaw:.10},
  manager:{move:[['LMouthCorner',-.009,-.004,0],['RMouthCorner',.009,-.004,0],['LEyeBlinkTop',0,.004,0],['REyeBlinkTop',0,.004,0]],jaw:.62},
  crawler:{move:[['LMouthCorner',.007,.004,-.003],['RMouthCorner',-.007,.004,-.003],['LEyeBlinkTop',0,.004,0],['REyeBlinkTop',0,.004,0]],jaw:.48},
  stocker:{move:[],jaw:.16},roller:{move:[['LMouthCorner',-.004,-.006,0],['RMouthCorner',.004,-.006,0]],jaw:.22},
  specter:{move:[],jaw:.55},worker:{move:[['LEyeBlinkTop',0,-.004,0],['REyeBlinkTop',0,-.004,0]],jaw:.03},office:{move:[['LEyeBlinkTop',0,-.004,0],['REyeBlinkTop',0,-.004,0]],jaw:.05},
  child:{move:[],jaw:0},operator:{move:[],jaw:.05}};
function castBody(id){
  if(Cast.bodies[id]){Object.values(Cast.bodies[id].T).forEach(t=>texNeed(t));return Cast.bodies[id]}
  const src=PEOPLE.cast[id],d=src.like?PEOPLE.cast[src.like]:src,n=Cast.names.length,g=new THREE.BufferGeometry(),map=d.bones.map(b=>Math.max(0,Cast.names.indexOf(b)));
  const v=fromB64(d.v,Int16Array),pos=Float32Array.from(v,x=>x/32767*d.ext),ji=fromB64(d.j,Uint8Array).map(b=>map[b]);
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(fromB64(d.n,Int8Array),3,true));
  g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(fromB64(d.uv,Uint16Array),x=>x/32768),2));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(ji,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(fromB64(d.w,Uint8Array),4,true));g.setIndex(new THREE.BufferAttribute(fromB64(d.i,Uint16Array),1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),2.2);
  const parts=[];for(const [k,s,c] of d.groups){const m=k==='body'?0:k==='head'?1:2;if(m===2&&!src.tex.o_c)continue;g.addGroup(s,c,m);parts.push(m)}
  // rest pose, reordered onto the shared bone list
  const p=new Float32Array(n*3),q=new Float32Array(n*4),par=new Int16Array(n).fill(-1);for(let i=0;i<n;i++)q[i*4+3]=1;
  d.bones.forEach((b,i)=>{const t=map[i];for(let k=0;k<3;k++)p[t*3+k]=d.p[i*3+k];for(let k=0;k<4;k++)q[t*4+k]=d.q[i*4+k];par[t]=d.par[i]<0?-1:map[d.par[i]]});
  const WP=new Float32Array(n*3),WQ=new Float32Array(n*4),o=[0,0,0];
  const world=()=>{for(let i=0;i<n;i++){const j=par[i];if(j<0){WP.set(p.subarray(i*3,i*3+3),i*3);WQ.set(q.subarray(i*4,i*4+4),i*4);continue}Q4.mul(WQ,i*4,WQ,j*4,q,i*4);Q4.rot(WQ,j*4,p[i*3],p[i*3+1],p[i*3+2],o);for(let k=0;k<3;k++)WP[i*3+k]=WP[j*3+k]+o[k]}};
  world();const rp=WP.slice(),rq=WQ.slice(),axis=new Int8Array(n),inv=new Float32Array(n*9);
  for(let i=0;i<n;i++){const X=-rq[i*4],Y=-rq[i*4+1],Z=-rq[i*4+2],W=rq[i*4+3];inv.set([1-2*(Y*Y+Z*Z),2*(X*Y+Z*W),2*(X*Z-Y*W),2*(X*Y-Z*W),1-2*(X*X+Z*Z),2*(Y*Z+X*W),2*(X*Z+Y*W),2*(Y*Z-X*W),1-2*(X*X+Y*Y)],i*9)}
  for(let i=0;i<n;i++){const j=par[i];if(j<0)continue;const a=[0,1,2].sort((a,b)=>Math.abs(p[i*3+b])-Math.abs(p[i*3+a]))[0];if(!/Finger[0-4]$|Clav|Thigh|Eye|Lip|Mouth|Jaw/.test(Cast.names[i]))axis[j]=a}
  const f=FACE[id];if(f){for(const [b,x,y,z] of f.move){const i=Cast.bone(b),j=par[i];if(i<0)continue;const c=[-rq[j*4],-rq[j*4+1],-rq[j*4+2],rq[j*4+3]];Q4.rot(c,0,x,y,z,o);for(let k=0;k<3;k++)p[i*3+k]+=o[k]}}
  const mat=Cast.bone('MJaw'),jq=q.slice(mat*4,mat*4+4);
  const T={};for(const k in src.tex)T[k]=castTex(id,k);
  return Cast.bodies[id]={id,geo:g,parts:[...new Set(parts)],p,q,par,rp,rq,inv,axis,h:d.h,T,jaw:mat,jq,face:f||{jaw:0}};
}
function castMats(B,o={}){
  const base=(c,n)=>{const m=geo(new THREE.MeshStandardMaterial({map:B.T[c],normalMap:B.T[n],roughnessMap:B.T[n],roughness:o.rough??1,metalness:0,color:o.tint??0xffffff,normalScale:new THREE.Vector2(o.bump??1,-(o.bump??1)),envMapIntensity:.9}));m.defines={...m.defines,SCANNED:1};
    if(o.ghost){m.transparent=true;m.depthWrite=true}
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{gh:{value:o.ghost||0},skinK:{value:c==='h_c'&&!o.plastic?1:0}});
      s.fragmentShader='uniform sampler2D noiseT;uniform float gh,clock,skinK;\n'+s.fragmentShader.replace('texelRoughness.g','texelRoughness.b').replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*texture2D(roughnessMap,vUv).b,.05,1.);')
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.16,.045,.03)*skinK*(gV.r*gK*lampC*.6+gV.a*.35);`)
        .replace('#include <output_fragment>',`#include <output_fragment>
          if(gh>0.){float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.6);vec4 nn=texture2D(noiseT,vec2(vUv.x*1.3,vUv.y*1.3-clock*.045));float d=nn.g*.6+nn.r*.4;
            float L=dot(diffuseColor.rgb,vec3(.3,.55,.15));float feet=smoothstep(.02,.55,vUv.y*0.+d);gl_FragColor.rgb=mix(gl_FragColor.rgb*.6,vec3(.34,.55,.60)*(L*1.5+.05+fr*.8)*1.15,gh);gl_FragColor.a=clamp((.42+L*.55+fr*.75)*smoothstep(.20,.46,d+fr*.22),0.,.96)*mix(1.,.94,gh);}`)};
    m.customProgramCacheKey=()=>'cast';return m};
  const hair=B.T.o_c&&geo(new THREE.MeshStandardMaterial({map:B.T.o_c,alphaTest:.42,side:THREE.DoubleSide,roughness:.7,color:o.tint??0xffffff}));if(hair){hair.defines={...hair.defines,SCANNED:1};if(o.ghost)hair.visible=false}
  return [base('b_c','b_n'),base('h_c','h_n'),hair||MAT.silhouette];
}
function castRig(id,o={}){
  const B=castBody(id),n=Cast.names.length,g=joint(),mats=castMats(B,o),mesh=new THREE.SkinnedMesh(B.geo,mats),sk=new THREE.Skeleton(Cast.dummy,Cast.ident);
  sk.update=()=>{if(sk.boneTexture)sk.boneTexture.needsUpdate=true};mesh.bindMode='detached';mesh.bind(sk,new THREE.Matrix4());sk.computeBoneTexture();   // allocates the array the card really reads; done now so r.M is that one
  mesh.castShadow=mesh.receiveShadow=!o.ghost;mesh.frustumCulled=!o.tall;g.add(mesh);
  const len=new Float32Array(n).fill(1);for(const [k,v] of Object.entries(o.stretch||{}))Cast.names.forEach((b,i)=>{if(b.replace(/^[LR] /,'')===k||b===k)len[i]=v});
  const head=joint(g),chest=joint(g);g.userData.head=joint();
  return {g,mesh,B,o,sk,len,M:sk.boneMatrices,WP:new Float32Array(n*3),WQ:new Float32Array(n*4),LQ:new Float32Array(n*4),head,chest,snap:g.userData.head,phase:Math.random()*20,idle:Math.random()*40,v:0,reach:0,look:new THREE.Vector3(0,0,1),acc:9};
}
function clipInto(c,f,out,w){            // accumulate a looped clip sample, weight w (w=1 replaces)
  const n=c.b.length,F=((f%c.n)+c.n)%c.n,a=Math.floor(F),b=(a+1)%c.n,t=F-a,A=a*n*4,Bb=b*n*4,q=c.q;
  for(let k=0;k<n;k++){const o=c.b[k]*4,i=A+k*4,j=Bb+k*4;const s=q[i]*q[j]+q[i+1]*q[j+1]+q[i+2]*q[j+2]+q[i+3]*q[j+3]<0?-t:t;
    let x=q[i]*(1-t)+q[j]*s,y=q[i+1]*(1-t)+q[j+1]*s,z=q[i+2]*(1-t)+q[j+2]*s,W=q[i+3]*(1-t)+q[j+3]*s;
    if(w<1){const d=x*out[o]+y*out[o+1]+z*out[o+2]+W*out[o+3]<0?-w:w;x=out[o]*(1-w)+x*d;y=out[o+1]*(1-w)+y*d;z=out[o+2]*(1-w)+z*d;W=out[o+3]*(1-w)+W*d}
    const l=1/Math.hypot(x,y,z,W);out[o]=x*l;out[o+1]=y*l;out[o+2]=z*l;out[o+3]=W*l}
}
const _v=[0,0,0],_w=[0,0,0],_q=new Float32Array(4),_q2=new Float32Array(4);
function solve(r,opt={}){                // forward kinematics + aims, writes skin matrices
  const B=r.B,n=Cast.names.length,{WP,WQ,LQ,len}=r,N=Cast.ix||(Cast.ix={h:Cast.bone('Head'),k:Cast.bone('Neck'),lu:Cast.bone('L UpperArm'),ru:Cast.bone('R UpperArm'),lf:Cast.bone('L Forearm'),rf:Cast.bone('R Forearm'),lh:Cast.bone('L Hand'),rh:Cast.bone('R Hand'),s1:Cast.bone('Spine1'),s2:Cast.bone('Spine2'),ground:['L Toe0','R Toe0','L Foot','R Foot','L Hand','R Hand'].map(Cast.bone),lie:[['Pelvis',.115],['Spine2',.13],['Head',.105],['L Calf',.06],['R Calf',.06],['L Forearm',.05],['R Forearm',.05],['L UpperArm',.085],['R UpperArm',.085]].map(([b,r])=>[Cast.bone(b),r])});
  const aim=(i,x,y,z,ax,ay,az,w,max)=>{   // turn bone i so its world axis a points at direction (x,y,z)
    let d=ax*x+ay*y+az*z,cx=ay*z-az*y,cy=az*x-ax*z,cz=ax*y-ay*x,s=Math.hypot(cx,cy,cz)||1e-6,an=Math.min(max,Math.atan2(s,d))*w,h=Math.sin(an/2)/s;
    _q[0]=cx*h;_q[1]=cy*h;_q[2]=cz*h;_q[3]=Math.cos(an/2);_q2.set(WQ.subarray(i*4,i*4+4));Q4.mul(WQ,i*4,_q,0,_q2,0)};
  for(let i=0;i<n;i++){const j=B.par[i];
    if(j<0){WP[0]=0;WP[1]=B.p[1];WP[2]=0;WQ.set(LQ.subarray(i*4,i*4+4),i*4)}
    else{Q4.mul(WQ,i*4,WQ,j*4,LQ,i*4);const a=B.axis[j],x=B.p[i*3]*(a===0?len[j]:1),y=B.p[i*3+1]*(a===1?len[j]:1),z=B.p[i*3+2]*(a===2?len[j]:1);Q4.rot(WQ,j*4,x,y,z,_v);WP[i*3]=WP[j*3]+_v[0];WP[i*3+1]=WP[j*3+1]+_v[1];WP[i*3+2]=WP[j*3+2]+_v[2]}
    if(opt.lean&&(i===N.s1||i===N.s2)){Q4.rot(WQ,0,0,0,0,_w);const h=opt.lean*.25;_q[0]=Math.sin(h);_q[1]=0;_q[2]=0;_q[3]=Math.cos(h);_q2.set(WQ.subarray(i*4,i*4+4));Q4.mul(WQ,i*4,_q,0,_q2,0)}
    if((i===N.k||i===N.h)&&(opt.lookW||opt.snap||opt.tilt)){
      const c=[-B.rq[i*4],-B.rq[i*4+1],-B.rq[i*4+2],B.rq[i*4+3]];Q4.rot(c,0,0,0,1,_w);Q4.rot(WQ,i*4,_w[0],_w[1],_w[2],_v);
      if(opt.lookW)aim(i,r.look.x,r.look.y,r.look.z,_v[0],_v[1],_v[2],opt.lookW*(i===N.k?.4:.9),i===N.k?.6:1.15);
      if(i===N.h&&(opt.snap||opt.tilt)){Q4.rot(WQ,i*4,_w[0],_w[1],_w[2],_v);const h=(opt.snap||0)*.5;_q[0]=_v[0]*Math.sin(h);_q[1]=_v[1]*Math.sin(h);_q[2]=_v[2]*Math.sin(h);_q[3]=Math.cos(h);_q2.set(WQ.subarray(i*4,i*4+4));Q4.mul(WQ,i*4,_q,0,_q2,0)}}
    if((opt.reach||opt.arms)&&(i===N.lu||i===N.ru||i===N.lf||i===N.rf)){const a=B.axis[i],kid=i===N.lu?N.lf:i===N.ru?N.rf:i===N.lf?N.lh:N.rh,sg=Math.sign(B.p[kid*3+a])||1;Q4.rot(WQ,i*4,a===0?sg:0,a===1?sg:0,a===2?sg:0,_v);
      const left=i===N.lu||i===N.lf,fore=i===N.lf||i===N.rf,side=left?1:-1,up=fore?.12:-.22,wob=Math.sin(r.idle*3+side)*.10,t=[side*(fore?-.16:.24)+wob*.4,(opt.reachY||0)+up+wob,1];let w=opt.reach||0;
      const s=opt.arms&&(left?opt.arms.l:opt.arms.r);if(s){const q=fore?s.f:s.u;for(let k=0;k<3;k++)t[k]+=(q[k]-t[k])*s.w;w=Math.max(w,s.w)}
      if(w>.01){const l=Math.hypot(t[0],t[1],t[2])||1;aim(i,t[0]/l,t[1]/l,t[2]/l,_v[0],_v[1],_v[2],w,3)}}
  }
  if(B.face.jaw){const i=B.jaw,j=B.par[i],a=B.face.jaw*(opt.jaw??1);_q[0]=Math.sin(a/2);_q[1]=0;_q[2]=0;_q[3]=Math.cos(a/2);const c=[-B.rq[j*4],-B.rq[j*4+1],-B.rq[j*4+2],B.rq[j*4+3]];Q4.mul(_q2,0,c,0,_q,0);Q4.mul(_q,0,_q2,0,B.rq,j*4);const L=new Float32Array(4);Q4.mul(L,0,_q,0,B.jq,0);
    const redo=[i];for(let k=i;k<n;k++)if(redo.includes(B.par[k]))redo.push(k);for(const k of redo){const P=B.par[k];if(k===i)Q4.mul(WQ,k*4,WQ,P*4,L,0);else{Q4.mul(WQ,k*4,WQ,P*4,LQ,k*4);Q4.rot(WQ,P*4,B.p[k*3],B.p[k*3+1],B.p[k*3+2],_v);for(let m=0;m<3;m++)WP[k*3+m]=WP[P*3+m]+_v[m]}}}
  let low=9;for(const k of N.ground)if(k>=0)low=Math.min(low,WP[k*3+1]-(k===N.lh||k===N.rh?.03:Math.min(B.rp[k*3+1],.1)));
  if(opt.lie)for(const [k,q] of N.lie)if(k>=0)low=Math.min(low,WP[k*3+1]-q);
  const dy=(opt.float||0)-low;
  const m=r.M,R=B.inv,rp=B.rp;      // M = W * stretch * rest^-1
  for(let i=0;i<n;i++){const o=i*16,q=i*4,k=i*9,x=WQ[q],y=WQ[q+1],z=WQ[q+2],w=WQ[q+3],ax=B.axis[i],s0=ax===0?len[i]:1,s1=ax===1?len[i]:1,s2=ax===2?len[i]:1;
    const a0=(1-2*(y*y+z*z))*s0,a1=2*(x*y+z*w)*s0,a2=2*(x*z-y*w)*s0,a3=2*(x*y-z*w)*s1,a4=(1-2*(x*x+z*z))*s1,a5=2*(y*z+x*w)*s1,a6=2*(x*z+y*w)*s2,a7=2*(y*z-x*w)*s2,a8=(1-2*(x*x+y*y))*s2;
    for(let c=0;c<3;c++){const b0=R[k+c*3],b1=R[k+c*3+1],b2=R[k+c*3+2],j=o+c*4;m[j]=a0*b0+a3*b1+a6*b2;m[j+1]=a1*b0+a4*b1+a7*b2;m[j+2]=a2*b0+a5*b1+a8*b2;m[j+3]=0}
    const u=rp[i*3],v=rp[i*3+1],t=rp[i*3+2];m[o+12]=WP[i*3]-(m[o]*u+m[o+4]*v+m[o+8]*t);m[o+13]=WP[i*3+1]+dy-(m[o+1]*u+m[o+5]*v+m[o+9]*t);m[o+14]=WP[i*3+2]-(m[o+2]*u+m[o+6]*v+m[o+10]*t);m[o+15]=1}
  const put=(O,i)=>{O.position.set(WP[i*3],WP[i*3+1]+dy,WP[i*3+2]);const c=[-B.rq[i*4],-B.rq[i*4+1],-B.rq[i*4+2],B.rq[i*4+3]];Q4.mul(_q,0,WQ,i*4,c,0);O.quaternion.set(_q[0],_q[1],_q[2],_q[3])};
  put(r.head,N.h);put(r.chest,N.s2);
}
// ---- who works on which floor ------------------------------------------------
const TALL={Thigh:1.72,Calf:1.74,Spine:1.25,Spine1:1.32,Spine2:1.18,Neck:1.7,UpperArm:1.78,Forearm:1.9,Clavicle:1.12,'Finger0':1.5,'Finger01':1.5,'Finger1':1.7,'Finger11':1.7,'Finger12':1.6,'Finger2':1.7,'Finger21':1.7,'Finger22':1.6,'Finger3':1.7,'Finger31':1.7,'Finger32':1.6,'Finger4':1.7,'Finger41':1.7};
const MOVES={stocker:['sway','drunk','runhurt'],greeter:['idle','walk','run'],roller:['idle','walk','run'],manager:['idle','shamble','walk'],worker:['nervous','walk','run'],crawler:['crawl','crawl','crawl'],child:['idle','walk','run'],
  specter:['sway','shamble','shamble'],ghost:['nervous','walkf','walkf'],faceless:['idle','shamble','walk'],assembler:['nervous','limp','run'],echo:['idle','walk','run'],ornament:['idle','drag','drag']};
function castFor(e){
  const t=e.type,b=game.biome,wet=['FLOODED','LV515','LV2000','BACKWATER'].includes(b),cold=b==='COLD'||b==='LV011',alt=(e.x*7.1+e.z*3.3|0)&1;
  if(t==='manager')return['manager',{stretch:TALL,tall:1}];if(t==='crawler')return['crawler',{stretch:{Forearm:1.24,UpperArm:1.12,Calf:1.18,Neck:1.35},rough:b==='LV045'?.6:.8,tint:b==='LV045'?0xb08a78:0xffffff,tall:1}];
  if(t==='specter')return['specter',{ghost:1}];if(t==='ghost')return[alt?'office':'worker',{ghost:.9}];if(t==='echo')return['faceless',{ghost:.55,tint:0x8fa0a8}];
  if(t==='faceless')return['faceless',{stretch:{Neck:1.28,UpperArm:1.12,Forearm:1.16}}];if(t==='child')return['child',{}];
  if(t==='assembler')return['mannequin',{rough:.62,plastic:1,stretch:{'R Forearm':1.42,'R UpperArm':1.2,Neck:1.4}}];if(t==='ornament')return['ornament',{rough:.62,plastic:1,stretch:{Neck:1.3,Forearm:1.15}}];
  if(t==='roller')return['roller',wet?{rough:.5}:{}];if(t==='worker')return[b==='LV011'?'operator':alt?'office':'worker',cold?{tint:0xc4dbe8}:{}];
  if(t==='greeter')return b==='LV808'?['mannequinf',{rough:.5,plastic:1,stretch:{Neck:1.5}}]:b==='LV222'?['office',{}]:['greeter',b==='LV234'?{tint:0xb9ccd6,rough:.6}:{}];
  if(b==='LV020')return['roller',{tint:0xc9c3b4}];if(b==='LV12245'||b==='LV515')return['operator',wet?{rough:.45,tint:0x8fa79c}:{}];
  return['stocker',wet?{rough:.42,tint:0x92aaa2}:cold?{tint:0xbdd6e6}:b==='LV404'?{tint:0x6d6b78}:{}];
}
function rigBody(e){
  const [id,o]=castFor(e),r=castRig(id,o),s=e.type==='manager'?1:e.type==='crawler'?1:e.def().h/r.B.h;
  r.g.scale.setScalar(s);r.size=s;e.rig=r;
  if(e.type==='roller'){const c=prop('cart',r.g,0,0,.86,1.25,0,0);for(const m of c.children)m.castShadow=true;c.scale.multiplyScalar(1/s);r.cart=c}
  if(e.type==='ornament'){const wire=coat(0x16301c,.7),pts=[];for(let i=0;i<=70;i++){const a=i*.62,y=.40-i*.0105,q=.138+.02*Math.sin(i*.4);pts.push([Math.sin(a)*q*1.12,y-.18,Math.cos(a)*q*.86])}line3(r.chest,wire,pts,.0045,220,5);
    r.bulbs=[0xff3b2e,0xffc04a,0x4adf7a,0x5a9cff].map(c=>flat(c));pts.forEach((p,i)=>{if(i%2)egg(r.chest,r.bulbs[(i>>1)%4],p[0]*1.05,p[1]-.012,p[2]*1.05,.009,.015,.009,6)})}
  moveRig(e,0);return r.g;
}
// turn bones of a pose in body space ({bone:[x,y,z] radians}); everything below a bone follows it
const _bw=new Float32Array(4*120),_bq=new Float32Array(4);
const turns=o=>{const m=new Map();for(const k in o){const i=Cast.bone(k);if(i>=0)m.set(i,o[k])}return m};
const euler=(x,y,z,q)=>{const a=Math.cos(x/2),b=Math.sin(x/2),c=Math.cos(y/2),d=Math.sin(y/2),e=Math.cos(z/2),f=Math.sin(z/2);q[0]=b*c*e+a*d*f;q[1]=a*d*e-b*c*f;q[2]=a*c*f-b*d*e;q[3]=a*c*e+b*d*f;return q};
function bend(B,L,map,w=1){
  const n=B.par.length;for(let i=0;i<n;i++){const j=B.par[i];if(j<0)for(let k=0;k<4;k++)_bw[i*4+k]=L[i*4+k];else Q4.mul(_bw,i*4,_bw,j*4,L,i*4);
    const r=map.get(i);if(!r)continue;euler(r[0]*w,r[1]*w,r[2]*w,_bq);Q4.mul(_bw,i*4,_bq,0,_bw.slice(i*4,i*4+4),0);if(j<0)for(let k=0;k<4;k++)L[i*4+k]=_bw[i*4+k];else{const c=[-_bw[j*4],-_bw[j*4+1],-_bw[j*4+2],_bw[j*4+3]];Q4.mul(L,i*4,c,0,_bw,i*4)}}
}
const mixPose=(o,a,b,t)=>{for(let i=0;i<o.length;i+=4){const d=a[i]*b[i]+a[i+1]*b[i+1]+a[i+2]*b[i+2]+a[i+3]*b[i+3]<0?-t:t;let x=a[i]*(1-t)+b[i]*d,y=a[i+1]*(1-t)+b[i+1]*d,z=a[i+2]*(1-t)+b[i+2]*d,w=a[i+3]*(1-t)+b[i+3]*d;const l=1/(Math.hypot(x,y,z,w)||1);o[i]=x*l;o[i+1]=y*l;o[i+2]=z*l;o[i+3]=w*l}};
// ---- strikes: wind up, land, follow through. direction keys are for the left arm (+x) ----
const BLOW={T:[0,.17,.24,.34,.86],                // rest, cocked, contact, through, back to guard
  swipe:{u:[[.7,.7,-.3],[-.2,.05,1],[-.6,-.5,.75]],f:[[.2,1,-.15],[-.5,-.12,.9],[-.9,-.55,.35]],twist:[.5,-.62,-.78],lean:[-.16,.34,.46],step:[-.10,.34,.26]},
  slam:{u:[[.22,1,-.3],[.1,-.05,1],[.06,-.55,.85]],f:[[-.12,.75,-.75],[-.12,-.25,1],[-.12,-.8,.6]],twist:[0,0,0],lean:[-.34,.52,.72],step:[-.12,.42,.34]},
  shove:{u:[[.35,-.45,.35],[.12,-.12,1],[.12,-.2,1]],f:[[.05,.1,1],[0,.02,1],[0,0,1]],twist:[.1,-.1,-.1],lean:[-.12,.42,.36],step:[-.22,.5,.36]},
  grab:{u:[[.6,.1,.7],[.12,.02,1],[0,-.12,1]],f:[[.3,.35,.9],[-.25,.05,1],[-.4,-.2,.8]],twist:[.1,-.1,-.1],lean:[-.05,.34,.4],step:[-.06,.36,.3]}};
const BLOWS={manager:'slam',roller:'shove',specter:'grab',echo:'grab',faceless:'grab',child:'grab'};
function strike(e,at=0){const r=e.rig;if(!r)return;r.blow={t:at,k:BLOW[BLOWS[e.type]||'swipe'],s:r.hand=-(r.hand||-1)}}
function flinch(e,dmg){const r=e.rig;if(!r)return;const f=r.fl&&r.fl.t<.05?r.fl:{t:0,a:0,s:Math.random()<.5?-1:1};f.a=Math.min(e.type==='manager'?.45:1.35,f.a+Math.max(.12,dmg/34));
  const y=e.mesh.rotation.y,dx=player.x-e.x,dz=player.z-e.z,l=Math.hypot(dx,dz)||1;f.z=(dx*Math.sin(y)+dz*Math.cos(y))/l;f.x=(dx*Math.cos(y)-dz*Math.sin(y))/l;r.fl=f}
const _m3=new Map();
function moveRig(e,dt){
  const r=e.rig,t=e.type,far=dist2d(e.x,e.z,player.x,player.z);r.acc+=dt;const busy=r.blow||r.fl,jerk=t==='assembler'&&!busy?.10:0,gap=jerk||(far>24?.07:0);if(dt&&r.acc<gap)return;if(dt&&!e.mesh?.visible){r.px=e.x;r.pz=e.z;return}
  // legs follow the ground really covered, so nothing skates or marches on the spot
  const real=Math.max(r.acc,1e-4);let v=e.pace??0;if(dt&&e.pace===undefined){const g=Math.hypot(e.x-(r.px??e.x),e.z-(r.pz??e.z));v=g>1.3?0:Math.min(8,g/real)}r.px=e.x;r.pz=e.z;
  dt=dt?Math.min(r.acc,.2):0;r.acc=0;
  const k=1-Math.exp(-dt*9);r.v+=(v-r.v)*k;r.idle+=dt;
  const [ci,cm,cr]=(MOVES[t]||MOVES.worker).map(n=>Cast.clips[n]),s=r.size*(t==='manager'?1.75:1),run=cr!==cm?clamp((r.v/s-cm.speed*1.25)/Math.max(.4,cr.speed*.75-cm.speed*1.25),0,1):0,go=clamp(r.v/(.32*s),0,1);
  const rate=r.v/s/(cm.speed*(1-run)+cr.speed*run);r.phase+=dt*Math.min(t==='crawler'?3.8:2.4,rate);           // phase in seconds of clip time, normalised below
  r.LQ.set(r.B.q);
  if(t==='crawler'){clipInto(cm,r.phase*cm.fps+Math.sin(r.idle*.8)*.35,r.LQ,1)}
  else{clipInto(ci,r.idle*ci.fps,r.LQ,1);if(go>.01){clipInto(cm,r.phase*cm.fps,r.LQ,go);if(run>.01)clipInto(cr,r.phase*cm.fps*cr.n/cm.n,r.LQ,run*go)}
    r.low=(r.low||0)+((e.repairT>0?1:0)-(r.low||0))*(1-Math.exp(-dt*5));if(r.low>.02)clipInto(Cast.clips.crouch,r.idle*9,r.LQ,r.low)}
  // it always knows where you are
  const yaw=e.mesh?e.mesh.rotation.y:0,dx=player.x-e.x,dz=player.z-e.z,l=Math.hypot(dx,dz)||1,py=(player.crouch?.95:1.62)-(t==='manager'?2.9:t==='crawler'?.55:1.6*r.size),lx=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/l,lz=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/l;
  const care=far<16&&!e.poseOnly&&lz>-.55&&!['worker','child'].includes(t)&&!(e.stun>0)||t==='child'&&far<9,tx=care?lx:0,ty=care?clamp(py/Math.max(l,1),-.9,.7):0,tz=care?Math.max(lz,.05):1;
  const kk=1-Math.exp(-dt*(t==='stocker'?2.5:6));r.look.x+=(tx-r.look.x)*kk;r.look.y+=(ty-r.look.y)*kk;r.look.z+=(tz-r.look.z)*kk;r.look.normalize();
  r.lookW=(r.lookW||0)+((care?1:0)-(r.lookW||0))*kk;
  const hunt=e.state==='HUNT'||e.state==='SEEKNOISE'||e.state==='SIEGE',want=t==='crawler'||t==='child'||t==='worker'||e.poseOnly||e.stun>0?0:hunt&&far<7?.78:0;
  r.reach+=((t==='roller'?1:want)-r.reach)*(1-Math.exp(-dt*5));
  const snap=r.snap.rotation.z*1.5+(e.stun>0?Math.sin(r.idle*50)*.4:0),reachY=t==='roller'?-.52:t==='manager'?-.45:clamp(py/Math.max(l,1),-.5,.3);
  // layered body language: strike, flinch, stun, pinned under your stare
  let bx=0,by=0,bz=0,hx=0,step=0,knee=0,arms=null,jaw=0;
  if(r.blow){const b=r.blow,K=b.k,T=BLOW.T;b.t+=dt;if(b.t>=T[4])r.blow=null;else{
    let i=b.t<T[1]?0:b.t<T[2]?1:b.t<T[3]?2:3,u=clamp((b.t-T[i])/(T[i+1]-T[i]),0,1);u=i===1?u*u:i===0?1-(1-u)**2:u*u*(3-2*u);
    const A=(a,c)=>{const p=i===0?a[0]:a[i-1],q=i===3?a[2]:a[i];return p[c]+(q[c]-p[c])*(i===0?1:u)},S=a=>{const p=i===0?0:a[i-1],q=i===3?0:a[i];return p+(q-p)*u};
    const w=i===0?u:i===3?1-u:1,both=K!==BLOW.swipe,arm=sd=>({w,u:[A(K.u,0)*sd,A(K.u,1)+(i>0&&i<3?reachY*.6:0),A(K.u,2)],f:[A(K.f,0)*sd,A(K.f,1)+(i>0&&i<3?reachY*.6:0),A(K.f,2)]});
    arms={};if(both||b.s>0)arms.l=arm(1);if(both||b.s<0)arms.r=arm(-1);by+=S(K.twist)*(both?1:b.s)*.5;bx+=S(K.lean)*(t==='crawler'?-.35:.5);step+=S(K.step)*(t==='crawler'?1.5:1);hx-=S(K.lean)*.4;jaw=1}}
  if(r.fl){const f=r.fl;f.t+=dt;const q=(f.t<.05?f.t/.05:Math.exp(-(f.t-.05)*7))*f.a;if(f.t>.7)r.fl=null;else{bx-=q*.34*f.z;by+=q*.42*(f.x+f.s*.35);bz+=q*.16*f.s;hx-=q*.42*f.z;knee+=q*.32;step-=q*.13*f.z;jaw=Math.max(jaw,q)}}
  if(e.stun>0){const j=Math.sin(r.idle*41),q=Math.sin(r.idle*27+1);bx+=.26+j*.05;bz+=q*.06;hx+=.3;knee+=.35;arms={l:{w:.75,u:[.45+q*.2,-.8,.35],f:[.1,-.2+j*.35,.9]},r:{w:.75,u:[-.45+j*.2,-.8,.35],f:[-.1,-.2-q*.35,.9]}}}
  if(e.pinned){bx+=Math.sin(r.idle*33)*.010;by+=Math.sin(r.idle*2.1)*.05;bz+=Math.sin(r.idle*29+2)*.012}
  if(t!=='crawler'){const br=Math.sin(r.idle*1.9)*(hunt?.028:.016);bx+=br;hx-=br}
  if(bx||by||bz||knee){const m=_m3;m.clear();const N=Cast.ib||(Cast.ib=['Spine1','Spine2','Head','L Thigh','R Thigh','L Calf','R Calf'].map(Cast.bone));m.set(N[0],[bx,by,bz]);m.set(N[1],[bx,by,bz]);m.set(N[2],[hx,-by*1.2,0]);if(knee&&t!=='crawler'){m.set(N[3],[-knee,0,0]);m.set(N[4],[-knee*.7,0,0]);m.set(N[5],[knee*1.8,0,0]);m.set(N[6],[knee*1.4,0,0])}bend(r.B,r.LQ,m)}
  r.g.position.z=step*(t==='manager'?1.5:1);
  solve(r,{lookW:t==='crawler'?r.lookW*.75:r.lookW,snap,lean:(hunt?.20:0)*go+(t==='roller'?.24*go:0),reach:r.reach>.02?r.reach:0,reachY,arms,float:t==='specter'||t==='ghost'?.14+Math.sin(r.idle*1.3)*.05:0,
    jaw:(t==='manager'||t==='crawler'||t==='specter')?(hunt||jaw>.4?1:.35+.12*Math.sin(r.idle*.9)):Math.max(hunt?1.6:1,jaw*2.2)});
  if(r.bulbs)r.bulbs.forEach((b,i)=>b.color.setHex([0xff3b2e,0xffc04a,0x4adf7a,0x5a9cff][i]).multiplyScalar(Math.sin(r.idle*2.2+i*1.7)>-.2?5:.15));
  if(r.cart)r.cart.rotation.z=Math.sin(r.phase*21)*.012*go;
  const beat=Math.floor(r.phase*cm.fps/(cm.n/2));if(r.v>.35&&beat!==e.lastBeat&&far<18&&!e.poseOnly){e.lastBeat=beat;Mix.enemy(e,far)}
}
// ---- going down: knees give, the body follows, and it stays where it fell ----
const Fallen=[];
const LIE={buckle:{'L Thigh':[-.95,0,.12],'R Thigh':[-.6,0,-.12],'L Calf':[1.75,0,0],'R Calf':[1.5,0,0],'L Foot':[.3,0,0],'R Foot':[.3,0,0],Spine1:[.22,.1,0],Spine2:[.22,.1,0],Neck:[.35,0,.2]},
  prone:{'L Thigh':[.05,0,.26],'R Thigh':[-.5,0,-.42],'L Calf':[.12,0,0],'R Calf':[1.0,0,0],'L Foot':[.9,0,0],'R Foot':[.7,0,0],Neck:[-.12,.5,0],Head:[-.1,.6,.1],'L UpperArm':[-2.35,0,.55],'L Forearm':[-.2,0,-.9],'R UpperArm':[.12,0,-.42],'R Forearm':[-.2,0,-.35]},
  supine:{'L Thigh':[-.12,0,.30],'R Thigh':[-.62,0,-.22],'L Calf':[.15,0,0],'R Calf':[1.05,0,0],'L Foot':[.5,.3,0],Neck:[.05,-.35,.1],Head:[.05,-.5,.1],'L UpperArm':[.12,0,1.05],'L Forearm':[-.25,0,.35],'R UpperArm':[.05,0,-.62],'R Forearm':[-.75,0,.5]}};
function fall(e){
  const r=e.rig,g=e.mesh,B=r.B,n=B.par.length,yaw=g.rotation.y,dx=player.x-e.x,dz=player.z-e.z,l=Math.hypot(dx,dz)||1,front=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/l,hard=(r.fl?.a||0)>.8;
  let back=front>0?Math.random()<(hard?.85:.4):Math.random()<.15;const free=q=>[.6,1.2,1.7].every(d=>!cellBlocked(...worldToCell(e.x+Math.sin(yaw)*d*q,e.z+Math.cos(yaw)*d*q)));if(e.type==='crawler')back=false;else if(!free(back?-1:1)&&free(back?1:-1))back=!back;
  const from=new Float32Array(n*4);for(let i=0;i<n;i++){const j=B.par[i];if(j<0)from.set(r.WQ.subarray(i*4,i*4+4),i*4);else Q4.mul(from,i*4,[-r.WQ[j*4],-r.WQ[j*4+1],-r.WQ[j*4+2],r.WQ[j*4+3]],0,r.WQ,i*4)}
  const base=()=>{const L=B.q.slice();clipInto(Cast.clips.idle,2,L,1);return L},P=LIE.map||(LIE.map={buckle:turns(LIE.buckle),prone:turns(LIE.prone),supine:turns(LIE.supine)});
  const a=base(),b=base();bend(B,a,P.buckle);bend(B,b,back?P.supine:P.prone);if(e.type==='crawler'){euler(1.47,0,0,_bq);Q4.mul(b,0,_bq,0,b.slice(0,4),0)}
  const c={e,r,g,from,a,b,back,t:0,x:e.x,z:e.z,yaw,stiff:!!r.o.plastic,slow:e.type==='manager'?1.55:e.type==='ornament'||r.o.plastic?1.15:1,push:hard?1.5:.5,spin:(Math.random()-.5)*.5,dir:Math.atan2(-dx,-dz),low:e.type==='crawler'};
  if(r.cart){world.attach(r.cart);c.cart=r.cart;c.roll=1.2;r.cart=null}
  if(r.bulbs)r.bulbs.forEach(q=>q.color.setHex(0x120a08));
  Fallen.push(c);const cap=Input.mobile||Q.level===0?4:9;while(Fallen.length>cap)bury(Fallen.shift());
  if(!c.stiff&&!r.o.ghost){const m=new THREE.MeshBasicMaterial({color:0x1c0405,map:pool(),transparent:true,opacity:.86,depthWrite:false});disposables.push(m);const q=c.pool=new THREE.Mesh(pool.g||(pool.g=(()=>{const g=new THREE.PlaneGeometry(1,1);g.dispose=()=>{};return g})()),m);q.rotation.set(-Math.PI/2,0,Math.random()*6);q.visible=false;world.add(q)}
}
function pool(){if(pool.t)return pool.t;const t=pool.t=graphic(256,256,(c,w)=>{const r=mulberry32(31);c.clearRect(0,0,w,w);c.fillStyle='#fff';c.filter='blur(3px)';c.beginPath();const f=[r()*6,r()*6,r()*6,r()*6];for(let i=0;i<=140;i++){const a=i/140*PI2,q=w*(.33+.055*Math.sin(a*2+f[0])+.045*Math.sin(a*3+f[1])+.022*Math.sin(a*7+f[2])+.014*Math.sin(a*13+f[3]));c.lineTo(w/2+Math.cos(a)*q,w/2+Math.sin(a)*q)}c.fill();for(let i=0;i<14;i++){const a=r()*7,q=w*(.38+r()*.08);c.beginPath();c.arc(w/2+Math.cos(a)*q,w/2+Math.sin(a)*q,1.5+r()*5,0,7);c.fill()}});t.dispose=()=>{};fixedAssets.add(t);return t}
function bury(c){world.remove(c.g);c.r.sk.dispose?.();if(c.pool)world.remove(c.pool)}
function fallenFrame(dt){
  for(const c of Fallen){if(c.done)continue;c.t+=dt;const {r,e}=c,q=c.t/c.slow,L=r.LQ;
    const k=clamp((q-(c.stiff?0:.20))/(c.stiff?.72:.58),0,1),b=c.stiff?0:clamp(q/.30,0,1),ease=x=>x*x*(3-2*x);
    if(c.low)mixPose(L,c.from,c.b,ease(clamp(q/.45,0,1)));else if(c.stiff){L.set(c.from)}else{mixPose(L,c.from,c.a,ease(b));if(k>0)mixPose(L,L,c.b,ease(clamp(k*1.12,0,1)))}
    const land=c.stiff?.72:.78,after=q-land,bounce=after>0?Math.sin(Math.min(after*13,Math.PI))*Math.exp(-after*6)*(c.stiff?.12:.05):0,p=c.low?0:(Math.min(1,k**2.3)*(c.back?1.50:1.47)-bounce)*(c.back?-1:1);
    euler(p,0,0,_bq);Q4.mul(L,0,_bq,0,L.slice(0,4),0);
    const push=c.push*(1-Math.exp(-c.t*4))*.28,off=Math.sin(p)*r.B.h*r.size*(r.o.tall?.75:.42),yaw=c.yaw+c.spin*ease(k),x=c.x+Math.sin(yaw)*off,z=c.z+Math.cos(yaw)*off,px=x+Math.sin(c.dir)*push,pz=z+Math.cos(c.dir)*push;
    if(cellBlocked(...worldToCell(px,pz))){c.g.position.x=c.lx??c.x;c.g.position.z=c.lz??c.z}else{c.lx=px;c.lz=pz;c.g.position.x=px;c.g.position.z=pz}
    c.g.position.y=0;c.g.rotation.set(0,yaw,0);r.g.position.set(0,0,0);if(e.blob)e.blob.scale.y=1+Math.abs(Math.sin(p))*.6;
    solve(r,{lie:1,jaw:1.3});
    if(!c.hit&&after>=0){c.hit=1;const far=dist2d(c.x,c.z,player.x,player.z);Mix.play(c.stiff?'pipe':'slam',c.stiff?.34:.42,c.stiff?.7:e.type==='manager'?.5:.72,{x:c.x,z:c.z});if(far<7)shakeCam(e.type==='manager'?.9:.16)}
    if(c.pool&&after>.3){c.pool.visible=true;const w=1.5*(1-Math.exp(-(after-.3)*.55))+.05;c.pool.scale.set(w,w*.85,1);c.pool.position.set(c.g.position.x-Math.sin(yaw)*off*.1,.017,c.g.position.z-Math.cos(yaw)*off*.1)}
    if(c.cart&&c.roll>.02){c.roll*=Math.exp(-dt*1.6);const nx=c.cart.position.x+Math.sin(c.yaw)*c.roll*dt,nz=c.cart.position.z+Math.cos(c.yaw)*c.roll*dt;if(!cellBlocked(...worldToCell(nx+Math.sin(c.yaw)*.4,nz+Math.cos(c.yaw)*.4))){c.cart.position.x=nx;c.cart.position.z=nz}else c.roll=0}
    if(after>7)c.done=1}
}
const POSES=[['idle',4],['wave',18],['nervous',20],['work',30],['roll',12],['walk',3],['idle',30],['push',5]];
function porcelain(female){                // shop mannequin: same bodies, frozen, plastic
  const i=porcelain.n=(porcelain.n||0)+1,f=female??i%2===0,r=castRig(f?'mannequinf':'mannequin',{rough:.6,plastic:1}),[c,k]=POSES[(i*3)%POSES.length];
  r.LQ.set(r.B.q);clipInto(Cast.clips[c],k,r.LQ,1);solve(r,{});r.g.scale.setScalar(1.02);r.g.userData.rig=r;egg(r.g,coat(0x4a4c4e,.3,.8),0,.012,0,.24,.012,.24,28);shade(r.g,0,0,1.22,1.25);return r.g;
}
