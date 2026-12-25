// ================================ NEZER ROOM CLASS ================================
// The thing behind the glass is "Complex Entity - Lifeform Fellow" by bac (CC BY 4.0, Sketchfab):
// a man-shaped knot of black wire. Its own skeleton moves it here.
function artNezerEntity(){
  const F=FELLOW,g=joint(),q=geo(new THREE.BufferGeometry());
  q.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(fromB64(F.v,Int16Array),v=>v/32767*F.e),3));q.setAttribute('normal',new THREE.BufferAttribute(fromB64(F.n,Int8Array),3,true));
  q.setAttribute('skinIndex',new THREE.BufferAttribute(fromB64(F.j,Uint8Array),4));q.setAttribute('skinWeight',new THREE.BufferAttribute(fromB64(F.w,Uint8Array),4,true));q.setIndex(new THREE.BufferAttribute(fromB64(F.i,Uint16Array),1));
  const knees=['n20','n23'].map(n=>F.bones.indexOf(n)),NB=F.bones.length,si=q.attributes.skinIndex,sw=q.attributes.skinWeight,py=q.attributes.position;
  for(let i=0;i<si.count;i++)for(let a=0;a<4;a++){const k=knees.indexOf(si.array[i*4+a]),w=sw.array[i*4+a];if(k<0||!w)continue;const t=1-THREE.MathUtils.smoothstep(py.getY(i),.50,.70);if(t<=0)continue;let f=0;for(let b=1;b<4;b++)if(sw.array[i*4+b]<sw.array[i*4+f])f=b;if(t>.98||f===a){si.array[i*4+a]=NB+k;continue}sw.array[i*4+f]=Math.round(w*t);si.array[i*4+f]=NB+k;sw.array[i*4+a]=w-Math.round(w*t);break}
  const bones=[...F.bones,0,0].map(()=>new THREE.Bone());knees.forEach((b,k)=>{bones[NB+k].position.set(k?.02:-.02,.60-F.p[b][1],.01);bones[b].add(bones[NB+k])});F.par.forEach((p,i)=>{const o=p<0?[0,0,0]:F.p[p];bones[i].position.set(F.p[i][0]-o[0],F.p[i][1]-o[1],F.p[i][2]-o[2]);(p<0?g:bones[p]).add(bones[i])});
  g.updateMatrixWorld(true);const m=new THREE.SkinnedMesh(q,coat(0x0c0909,.24,.42,{side:THREE.DoubleSide,envMapIntensity:1.5}));g.add(m);m.bind(new THREE.Skeleton(bones),new THREE.Matrix4());m.frustumCulled=false;m.castShadow=true;
  const b=n=>bones[F.bones.indexOf(n)],[chest,head,hl,hr,la,lf,ra,rf,lc,rc,pl,pr]=['n8','n17','n20','n23','n10','n11','n14','n15','n9','n13','n19','n22'].map(b),root=b('n7'),[kl,kr]=[bones[NB],bones[NB+1]];
  // t seconds, ph stride, go 0-1 walking, reach 0-1 hands up on the glass, slam 0-1, hy/hp/tilt head, w 0-1 frenzy
  g.userData.pose=({t=0,ph=0,go=0,reach=0,slam=0,hy=0,hp=0,tilt=0,w=0,low=0,run=0,gp=0,stride=3.2,howl=0,over=0,lunge=0,y=0})=>{root.rotation.set(0,0,0);kl.rotation.set(0,0,0);kr.rotation.set(0,0,0);const S=Math.sin,j=(a,k)=>w*a*(S(t*(23+k*7))*.6+S(t*(41+k*5)+k)*.4),st=S(ph)*go,slide=S(t*.62)*.20*reach;
    chest.rotation.set(.05*S(t*1.3)+.15*reach+.30*slam+.12*go+j(.10,1),.12*st,.045*S(t*.8)+.05*st+j(.08,2));head.rotation.set(hp-.10*reach-.12*go+j(.2,3),hy+j(.25,4),tilt+j(.3,5));
    for(const [h,p,k] of[[hl,pl,1],[hr,pr,-1]]){h.rotation.set(k*st*.48+j(.10,k)-low*1.25,0,k*(.02*S(t*.7)+low*.30));p.rotation.set(k*st*.12,0,0);h.scale.y=1-.13*Math.max(0,k*Math.cos(ph))*go}
    for(const [u,f,c,k] of[[la,lf,lc,1],[ra,rf,rc,-1]]){const free=1-reach;c.rotation.z=k*(.05*S(t*1.3)+.10*reach);
      u.rotation.set(-.76*reach+k*st*-.5*free+.10*S(t*.9+k)*free+.75*slam+k*slide+j(.22,k+6),0,k*(.06*S(t*.75+k)*free+.10*reach));f.rotation.set(-(.16+.10*S(t*1.4+k*1.7))*free-1.72*reach-.35*go*free+.35*slam-k*slide*.6+j(.35,k+8),0,-k*.12*reach)}
    // walking bends the knee that is coming forward
    for(const [n,k] of[[kl,1],[kr,-1]])n.rotation.x=.85*Math.max(0,k*Math.cos(ph))*go;
    if(over>0){chest.rotation.x-=.42*over;for(const [u,f,k] of[[la,lf,1],[ra,rf,-1]]){u.rotation.x-=1.75*over;u.rotation.z+=k*.25*over;f.rotation.x+=1.1*over}}
    if(howl>0){root.rotation.x-=.16*howl;chest.rotation.x-=.34*howl;head.rotation.x-=.62*howl;head.rotation.z+=.35*S(t*31)*howl;for(const [u,f,k] of[[la,lf,1],[ra,rf,-1]]){u.rotation.z-=k*(.75+.05*S(t*37+k))*howl;u.rotation.x+=.30*howl;f.rotation.x-=.55*howl}}
    if(run>.001)gallop(run,gp,stride,y,lunge,hy,tilt,t)};
  // four feet, and each one stays where it was put down until the body has passed over it
  const mixr=(o,x,y,z,k)=>o.rotation.set(lerp(o.rotation.x,x,k),lerp(o.rotation.y,y,k),lerp(o.rotation.z,z,k)),
    limb=(py,pz,ty,tz,a,b,s)=>{const dy=ty-py,dz=tz-pz,D=clamp(Math.hypot(dy,dz),Math.abs(a-b)+.03,(a+b)*.998),f=Math.atan2(-dz,-dy);return[f+s*Math.acos(clamp((a*a+D*D-b*b)/(2*a*D),-1,1)),-s*(Math.PI-Math.acos(clamp((a*a+b*b-D*D)/(2*a*b),-1,1)))]},
    foot=(p,duty,S,lift)=>{p=((p%1)+1)%1;const a=duty*S/2;if(p<duty)return[0,a-2*a*p/duty];const u=(p-duty)/(1-duty),e=u*u*(3-2*u);return[Math.sin(Math.PI*u)**.8*lift,-a+2*a*e]};
  function gallop(k,gp,S,y,lunge,hy,tilt,t){const w=Math.PI*2,a1=.80+.12*Math.sin(w*(gp-.37))-.34*lunge,a2=.60+.13*Math.sin(w*(gp-.40))-.30*lunge,sum=a1+a2,yaw=.02*Math.sin(w*gp);
    mixr(root,a1,yaw,0,k);mixr(chest,a2,-yaw,.035*Math.sin(w*gp+1),k);mixr(head,-sum*.86+.10*Math.sin(w*gp)-.15*lunge,hy*.7,tilt*.8+.12*Math.sin(t*19),k);
    const [ny,nz]=[1.479+y,.016],r=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a)],s1=r([.636,-.083],a1),s2=r([.640,.035],sum),sy=ny+s1[0]+s2[0],sz=nz+s1[1]+s2[1];
    for(const [h,n,p,q,o] of[[hl,kl,pl,1,0],[hr,kr,pr,-1,.13]]){const [fy,fz]=foot(gp+o,.32,S,.34),[a,b]=limb(1.163+y,.105,.05+fy,.13+fz,.565,.56,-1);mixr(h,a,0,q*.05,k);mixr(n,b,0,0,k);p.rotation.x*=1-k;h.scale.y=lerp(h.scale.y,1,k)}
    for(const [u,f,c,q,o] of[[la,lf,lc,1,.50],[ra,rf,rc,-1,.62]]){const [fy,fz]=foot(gp+o,.34,S,.46),z=sz+.10+fz+lunge*(1.15-.2*fz),[a,b]=limb(sy,sz,.10+fy+lunge*(1.25+.2*q),z,.945,1.06,1);mixr(c,0,0,q*.05,k);mixr(u,a-sum,0,q*(-.10-.10*lunge),k);mixr(f,b,0,0,k)}}
  g.userData.head=head;g.userData.tips=[[kl,-.55],[kr,-.55],[lf,-1.05],[rf,-1.05]];g.userData.pose({});return g;
}
// out of the glass: down the corridors after you, and through any door in the way
function nezerHunt(dt){const e=nezer.ent,A=e.a||(e.a={}),TOP=5.1;e.hitT=(e.hitT||0)-dt;A.smash=0;A.out=(A.out||0)+dt;const [cx,cz]=worldToCell(e.x,e.z);let tx=player.x,tz=player.z;
  if(!losClear(e.x,e.z,player.x,player.z)){let c=[cx,cz],n=0;for(;n<4;n++){let v=flowField[gi(...c)],b=null;for(const [i,j] of[[1,0],[-1,0],[0,1],[0,-1]]){const q=flowField[gi(c[0]+i,c[1]+j)];if(q<v){v=q;b=[c[0]+i,c[1]+j]}}if(!b)break;
      const i=gi(...b),[bx,bz]=cellToWorld(...b);
      if(grid[i]===G_BARR){if(n)break;const d=doorAt(i);A.want=Math.atan2(bx-e.x,bz-e.z);A.smash=1;A.sp=0;if(e.hitT<=0){e.hitT=.85;A.slam=1;A.over=0;if(d)d.hit(110);else damageBarricadeAt(...b,110)}return}
      if(!n||losClear(e.x,e.z,bx,bz)){tx=bx;tz=bz}c=b}}
  // he winds up, he leans into corners, and he does not get faster than this
  const dx=tx-e.x,dz=tz-e.z,l=Math.hypot(dx,dz)||1,to=Math.atan2(dx,dz),off=Math.abs(Math.atan2(Math.sin(to-(A.want??to)),Math.cos(to-(A.want??to))));A.want=to;
  A.sp=A.out<.85?0:Math.min(TOP,Math.max(1.2,(A.sp||0)*(1-Math.min(.45,off*.38)))+dt*6.5);const v=Math.min(l,A.sp*dt);e.x+=dx/l*v;e.z+=dz/l*v;A.step=(A.step||0)+v}
// what it does behind the glass. Called every frame while you are anywhere near.
function nezerAlive(dt){
  const n=nezer,e=n.ent,r=n.room,A=e.a||(e.a={t:Math.random()*9,ph:0,x:0,z:0,go:0,reach:0,yaw:Math.PI,hy:0,hp:0,tilt:0,tq:0,tT:1,slam:0,sT:2,wx:0,wz:0,wT:0,shake:0});
  const dx=player.x-e.x-A.x,dz=player.z-e.z-A.z,l=Math.hypot(dx,dz)||1,ry=[Math.sin(player.yaw),Math.cos(player.yaw)],seen=-(dx*ry[0]+dz*ry[1])/l>.5,inside=Math.abs(player.x-r.cx+.5)<6.6&&Math.abs(player.z-r.cz+.5)<6.6,gallery=!inside&&Math.abs(player.x-r.cx+.5)<11.6&&Math.abs(player.z-r.cz+.5)<4.6,asleep=(e.sleep=Math.max(0,(e.sleep||0)-dt))>0&&!e.freed,near=(inside||gallery)&&!asleep,rage=e.active&&!e.freed&&!asleep,ease=k=>1-Math.exp(-dt*k),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
  A.near=near;A.seen=seen;A.gallery=gallery;if(l>32&&!e.freed)return;A.t+=dt*(asleep?.35:1);let want=A.yaw,go=0;
  if(e.freed){want=A.want??Math.atan2(dx,dz);e.x+=A.x;e.z+=A.z;A.x=A.z=0;const st=A.step||0,sp=A.sp||0,g0=A.gp||0;A.step=0;A.stride=1.5+sp*.36;go=sp>.2?1:0;A.ph+=st/1.35*Math.PI;A.gp=g0+st/A.stride;
    A.run=(A.run||0)+((sp>1&&!A.smash?1:0)-(A.run||0))*ease(A.smash?11:6);A.howl=(A.howl||0)+((A.out||0)<.75&&!A.smash?1-(A.howl||0):-(A.howl||0))*ease(10);A.over=(A.over||0)+((A.smash&&e.hitT<.6?1:0)-(A.over||0))*ease(A.slam>.3?26:11);A.lunge=(A.lunge||0)+(clamp((3.6-l)/1.8,0,1)*(sp>1?1:0)-(A.lunge||0))*ease(9);
    if(A.run>.5)for(const [o,f] of[[0,0],[.13,0],[.50,1],[.62,1]])if(Math.floor(A.gp+o)>Math.floor(g0+o)){Mix.play(f?'pipe':'slam',f?.17:.24,f?.40:.52,{x:e.x,z:e.z});if(l<14)shakeCam((f?.10:.20)*(1-l/14));Steam.puff(e.x+(Math.random()-.5)*.5,.06,e.z+(Math.random()-.5)*.5,(Math.random()-.5)*.8,.2,(Math.random()-.5)*.8,.14,1)}}
  else{
    let tx,tz;if(near){const k=.78/Math.max(Math.abs(dx),Math.abs(dz),.01);const q=(Math.sin(A.t*.83)*.30+Math.sin(A.t*.31+2)*.22)/l;const wide=Math.abs(dx)>Math.abs(dz);tx=clamp((wide?dx*k:dx*.40)-dz*q,-.92,.92);tz=clamp((wide?dz*.40:dz*k)+dx*q,-.92,.92)}else if(asleep){tx=A.x;tz=A.z}else{A.wT-=dt;if(A.wT<=0){A.wT=1.6+Math.random()*3;A.wx=(Math.random()-.5)*1.5;A.wz=(Math.random()-.5)*1.5}tx=A.wx;tz=A.wz}
    // it is quicker when you are not watching
    const mx=tx-A.x,mz=tz-A.z,m=Math.hypot(mx,mz),v=Math.min(m*3.2,(rage?3.4:near?1.25:.6)*(seen?1:3.4));if(m>.004){A.x+=mx/m*Math.min(m,v*dt);A.z+=mz/m*Math.min(m,v*dt)}go=clamp(v/1.0,0,1)*(m>.05?1:0);A.ph+=dt*(3.2+v*3.4)*(go>.05?1:0);
    want=near?Math.atan2(dx,dz):go>.1?Math.atan2(mx,mz):A.yaw;A.home=m<.24;
  }
  {const m=dt*(e.freed?8.5:seen?3.6:11),q=clamp(turn(want-A.yaw),-m,m);A.yaw+=q;A.roll=(A.roll||0)+((e.freed&&dt?clamp(q/dt,-5,5)*-.055:0)*(A.run||0)-(A.roll||0))*ease(7)}A.go+=(go-A.go)*ease(7);
  const up=e.freed?(A.smash?.55:.12):near&&A.home?1:0;A.reach+=(up-A.reach)*ease(rage?9:3.2);
  // the head never quite holds still
  A.tT-=dt;if(A.tT<=0){A.tT=.25+Math.random()*(near?1.7:3.2);A.tq=Math.random()<.3?0:(Math.random()-.5)*1.7}A.tilt+=(A.tq-A.tilt)*ease(17);const look=clamp(turn(Math.atan2(dx,dz)-A.yaw),-1.2,1.2);A.hy+=((l<16?look:0)-A.hy)*ease(6);A.hp+=((near?clamp((2.75-(player.crouch?.95:1.62))/l,-.2,.75):.12)-A.hp)*ease(5);
  // hands on the glass, then the slam
  A.sT-=dt;if(!e.freed&&near&&A.reach>.8&&A.sT<=0){A.sT=rage?.34+Math.random()*.3:2.4+Math.random()*4;A.slam=1;A.shake=1;Mix.play('slam',rage?.5:.34,1.25+Math.random()*.2,{x:e.x+A.x,z:e.z+A.z});if(Math.random()<.4)Mix.play('glass',.10,.55,e);shakeCam(rage?.4:.2);if(!rage)n.agitation+=1.5}
  A.slam*=Math.exp(-dt*7);A.shake*=Math.exp(-dt*5);
  n.glass.panes.forEach((p,i)=>{const h=p.userData.home||(p.userData.home=p.position.clone()),q=Math.sin(A.t*88+i)*A.shake*.022;p.position.set(h.x+(i>1?q:0),h.y,h.z+(i<2?q:0))});
  const run=e.freed?A.run||0:0,dip=-.27-.075*Math.cos(6.283*((A.gp||0)-.30)),w=e.freed?.30*(1-run)+.06:rage?.5:0,bob=Math.abs(Math.sin(A.ph))*.05*A.go*(1-run)+dip*run;A.low=(A.low||0)+((asleep?1:0)-(A.low||0))*ease(1.6);e.g.position.set(e.x+A.x+Math.sin(A.t*57)*.045*w*(1-run),bob-A.low*.95,e.z+A.z);e.g.rotation.set(0,A.yaw,A.roll||0);
  e.g.userData.pose({t:A.t,ph:A.ph,go:A.go,reach:A.reach,slam:A.slam,hy:A.hy,hp:A.hp+A.low*.5,tilt:A.tilt*(1-A.low),w,low:A.low,run,gp:A.gp||0,stride:A.stride||3,howl:e.freed?A.howl||0:0,over:e.freed?A.over||0:0,lunge:A.lunge||0,y:dip*run});
}
// the way in: one sealed steel door, nowhere near the groceries
function nezerDoor(cells,x,z){
  const g=joint(world,x,0,z),steel=brushed(0x2d3036,.5),dark=coat(0x101215,.5,.5),violet=flat(0x8f5cff),wall=shellMat('w'),leaves=[-1,1].map(k=>{const o=joint(g,k*.505,0,0);part(o,geo(new THREE.BoxGeometry(1.0,2.72,.16)),steel,0,1.36,0);for(const s of[-1,1]){for(const y of[.10,.95,1.80,2.62])block(o,dark,0,y,s*.09,.96,.07,.03);block(o,dark,-k*.44,1.36,s*.09,.06,2.6,.03);part(o,geo(new THREE.BoxGeometry(.02,2.5,.012)),violet,-k*.40,1.36,s*.092)}union(o,.5,.4);return o});
  part(g,geo(new THREE.BoxGeometry(2,2.3,.998)),wall,0,3.85,0);
  for(const s of[-1,1]){for(const k of[-1,1])block(g,dark,k*1.04,1.42,s*.50,.17,2.84,.12);block(g,dark,0,2.78,s*.50,2.25,.17,.12);sign(g,hazardTape(),0,2.78,s*.565,2.1,.12,s<0?Math.PI:0)}
  sign(g,stenciled('NEZER CLASS','AUTHORIZED STAFF ONLY   /   DOOR CLOSES BY ITSELF','#cdb6ff','#0d0a14',4,false),0,3.32,-.53,2.3,.58,Math.PI);
  const lamps=[-1,1].map(s=>{block(g,dark,-s*1.42,1.42,s*.53,.2,.32,.06);return egg(g,flat(0xff3a20),-s*1.42,1.50,s*.565,.026,.026,.014,10)});
  union(g,.5,.4);const d={g,leaves,lamps,cells,x,z,p:0,open:false,t:0,burst:false};
  for(const s of[-1,1])interactables.push({x,z:z+s*1.35,r:2.1,dur:.7,prompt:'',aim:[x,z],getPrompt:()=>d.open||d.burst?'':'Open the Nezer room [hold E]',canUse:()=>!d.open&&!d.burst,onDone:()=>{d.open=true;d.t=0;Mix.play('slide',.4,.75,d);emitNoise(x,z,9,.4,'door');if(s<0&&!d.told){d.told=1;subtitle('Authorized staff only. You are staff, technically.','#cdb6ff',3)}}});
  return d;
}
function nezerDoorFrame(dt){const d=nezer.door;if(!d)return;if(nezer.glass.broken&&!d.burst){d.burst=d.open=true;Mix.play('slam',.7,.6,d)}
  const was=d.p<.6,here=Math.abs(player.x-d.x)<1.5&&Math.abs(player.z-d.z)<1.3;if(d.open){d.t=here?0:d.t+dt;if(d.t>4&&!d.burst){d.open=false;Mix.play('slide',.35,.9,d)}}
  const p0=d.p;d.p=clamp(d.p+(d.open?dt*1.7:-dt*1.7),here&&!d.open?d.p:0,1);if(p0>0&&!d.p)Mix.play('slam',.3,1.1,d);
  d.leaves.forEach((o,i)=>o.position.x=(i?1:-1)*(.505+d.p*.985));d.lamps.forEach(l=>l.material.color.setHex(d.open?0x3ae07a:0xff3a20));if(was!==d.p<.6||!d.set){d.set=1;for(const [x,z] of d.cells)grid[gi(x,z)]=d.p<.6?G_PROPS:G_WALK}
}
// black cladding, a low black ceiling, cold light at the foot of the glass and a lit screen behind, so you see the shape first
function nezerDress(cx,cz,w,d){
  const wall=surf('plaster',{m:2.2,tint:0xe6edf0,grime:.9,rough:.7}),rib=coat(0x2a2f35,.5,.5),cold=flat(0xdff2ff),W=w/2-1.03,D=d/2-1.03,H=4.15,L=w-2,g=joint(world,cx-.5,0,cz-.5),c=joint(world,cx,0,cz);
  // the room is even-sized, so its middle sits half a tile off the glass; the doorway is one tile right of that
  for(const [x,z,ry,kind] of[[0,-D,0,'door'],[0,D,Math.PI,''],[-W,0,Math.PI/2,'win'],[W,0,-Math.PI/2,'win']]){const s=joint(g,x,0,z),skin=(u,y,w,h)=>part(s,geo(new THREE.BoxGeometry(w,h,.06)),wall,u,y,0);s.rotation.y=ry;
    // window runs from z -3 to 3 in room space
    if(kind==='door'){skin(-L/4,H/2,L/2,H);skin(1+L/4,H/2,L/2-2,H);block(s,rib,1,3.4,0,2.1,1.5,.12)}else if(kind==='win'){skin(-4.5,H/2,3,H);skin(4.5,H/2,3,H);skin(0,.43,6,.86);skin(0,3.63,6,1.06)}else skin(0,H/2,L,H);
    for(let i=0;i<=8;i++){const u=-L/2+i*L/8;if(kind==='door'&&u>-.1&&u<2.1||kind==='win'&&Math.abs(u)<2.9)continue;block(s,rib,u,H/2,.07,.10,H,.10)}if(!kind)for(const y of[.09,1.35,H-.1])block(s,rib,0,y,.06,L,.09,.09);union(s,.5,.4)}
  part(g,geo(new THREE.BoxGeometry(L+.1,.08,L+.1)),coat(0xc9d1d6,.9),0,H,0);
  for(const x of[-3.9,3.9])for(const z of[-3.4,0,3.4])part(c,geo(new THREE.BoxGeometry(1.1,.05,2.4)),cold,x-.5,H-.06,z-.5);
  for(const [x,z,a,b] of[[0,-2.32,4.2,.05],[0,2.32,4.2,.05],[-2.32,0,.05,4.2],[2.32,0,.05,4.2]]){part(c,geo(new THREE.BoxGeometry(a,.035,b)),cold,x,.05,z);part(c,geo(new THREE.BoxGeometry(a,.035,b)),cold,x*.86,3.18,z*.86)}
  for(const [y,z,i] of[[3.0,-3.6,5.5],[3.0,2.6,5.0]]){const l=new THREE.PointLight(0xe6f3ff,i,12,1.25);l.position.set(0,y,z);c.add(l)}
  const pane=graphic(512,320,(x,w,h)=>{const q=x.createRadialGradient(w*.5,h*.45,10,w*.5,h*.5,300);q.addColorStop(0,'#c9d8dc');q.addColorStop(.55,'#8b9ba0');q.addColorStop(1,'#39444a');x.fillStyle=q;x.fillRect(0,0,w,h);const r=mulberry32(8);for(let i=0;i<220;i++){x.fillStyle=`rgba(18,22,22,${r()*.13})`;x.beginPath();x.ellipse(r()*w,r()*h,8+r()*60,3+r()*26,r()*3,0,7);x.fill()}for(let i=0;i<26;i++){x.fillStyle=`rgba(12,14,14,${.1+r()*.25})`;const u=r()*w;x.fillRect(u,r()*h*.4,1+r()*3,40+r()*200)}x.fillStyle='#0c0f10';for(const u of[.25,.5,.75])x.fillRect(u*w-3,0,6,h);x.fillRect(0,h*.5-3,w,6)});
  const lit=sign(c,flat(0xffffff,{map:pane}),0,2.06,D-.62,7.6,3.9,Math.PI);lit.material.color.setScalar(2.1);for(const [x,y,a,b] of[[0,4.03,7.8,.12],[0,.10,7.8,.12],[-3.85,2.06,.14,4],[3.85,2.06,.14,4]])block(c,rib,x,y,D-.64,a,b,.12);
  {const l=new THREE.PointLight(0xc4dce6,3.2,11,1.4);l.position.set(0,2.1,D-1.3);c.add(l)}
  sign(c,stenciled('NEZER','ROOM CLASS   /   DO NOT SCHEDULE','#d8c6ff','#0d0a14',4,false),0,3.72,-2.36,2.0,.5,Math.PI);
}
