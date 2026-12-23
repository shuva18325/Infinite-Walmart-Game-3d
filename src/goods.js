// ================================ GROCERIES ===================================
// Real container shapes, one wrap texture each. Unit space: 1 wide, 1 tall, front is +z.
function loft(rows,n=14,front=1){               // rows: [y,width,depth,squareness 0..1]
  const v=[],uv=[],ix=[],K=n+1;
  for(const [y,w,d=w,q=0] of rows)for(let i=0;i<=n;i++){const a=i/n*PI2,s=-Math.sin(a),c=-Math.cos(a),e=1-q*.78,X=Math.sign(s)*Math.abs(s)**e,Z=Math.sign(c)*Math.abs(c)**e;v.push(X*w/2,y,Z*d/2);uv.push(i/n,y)}
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const a=(j-1)*K+i,b=j*K+i;ix.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
  // outward winding, then one smooth seam
  const P=g.attributes.position,A=V3(),B=V3(),C=V3();let f=0;for(let k=0;k<ix.length;k+=3){A.fromBufferAttribute(P,ix[k]);B.fromBufferAttribute(P,ix[k+1]);C.fromBufferAttribute(P,ix[k+2]);const N=B.clone().sub(A).cross(C.clone().sub(A));f+=N.x*A.x+N.z*A.z}
  if(f<0){for(let k=0;k<ix.length;k+=3)[ix[k+1],ix[k+2]]=[ix[k+2],ix[k+1]];g.setIndex(ix)}
  g.computeVertexNormals();const N=g.attributes.normal;for(let j=0;j<rows.length;j++){const a=j*K,b=a+n;A.fromBufferAttribute(N,a).add(B.fromBufferAttribute(N,b)).normalize();N.setXYZ(a,A.x,A.y,A.z);N.setXYZ(b,A.x,A.y,A.z)}
  return g;
}
const PACK={
  soda:()=>loft([[0,.5],[.012,.84],[.05,.94],[.27,.94],[.33,.88],[.39,.94],[.62,.94],[.72,.80],[.82,.52],[.885,.33],[.9,.33],[.905,.42],[.975,.42],[.985,.36],[.985,0]]),
  can:()=>loft([[0,.84],[.02,.94],[.045,.95],[.055,.92],[.945,.92],[.955,.95],[.985,.95],[1,.88],[.972,.85],[.972,0]],16),
  jug:()=>loft([[0,.80,.62,.75],[.02,.96,.74,.75],[.50,.96,.74,.75],[.66,.90,.70,.7],[.78,.66,.56,.55],[.85,.46,.44,.2],[.86,.50,.50,0],[.96,.50,.50,0],[.975,.44,.44,0],[.975,0,0,0]],16),
  spray:()=>loft([[0,.70,.50,.7],[.02,.84,.60,.7],[.40,.84,.60,.7],[.58,.72,.54,.6],[.74,.42,.40,.2],[.80,.34,.34,0],[.81,.42,.42,0],[.95,.42,.42,0],[.97,.34,.34,0],[.97,0,0,0]],16),
  salt:()=>loft([[0,.92],[.03,.95],[.04,.92],[.93,.92],[.935,.95],[.985,.95],[1,.90],[.985,.86],[.985,0]],16),
  carton:()=>{const g=new THREE.BufferGeometry(),a=.42,y=.72,t=.93,f=[];const quad=(p,u)=>f.push([p,u]);
    const U=(k)=>[[k/4,(k+1)/4]][0];for(const [k,nx,nz] of [[0,0,-1],[1,-1,0],[2,0,1],[3,1,0]]){const [u0,u1]=U(k),L=[nz*-a+nx*a,nx*a+nz*a].slice(),rt=[nz,-nx],c=[nx*a,nz*a];const lx=c[0]-rt[0]*a,lz=c[1]-rt[1]*a,rx=c[0]+rt[0]*a,rz=c[1]+rt[1]*a;quad([[lx,0,lz],[rx,0,rz],[rx,y,rz],[lx,y,lz]],[[u0,0],[u1,0],[u1,y],[u0,y]]);
      if(nz)quad([[lx,y,lz],[rx,y,rz],[rx,t,nz*.02],[lx,t,nz*.02]],[[u0,y],[u1,y],[u1,t],[u0,t]]);else quad([[lx,y,lz],[rx,y,rz],[nx*a,t,0],[nx*a,t,0]],[[u0,y],[u1,y],[(u0+u1)/2,t],[(u0+u1)/2,t]])}
    for(const s of [-1,1])quad([[-s*a,t,s*.02],[s*a,t,s*.02],[s*a,1,s*.02],[-s*a,1,s*.02]],[[.5,t],[.75,t],[.75,1],[.5,1]]);
    const v=[],uv=[],ix=[];f.forEach(([p,u],i)=>{p.forEach(q=>v.push(...q));u.forEach(q=>uv.push(...q));const b=i*4;ix.push(b,b+1,b+2,b,b+2,b+3)});g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g},
  bag:()=>loft([[0,.80,.62,.8],[.02,.90,.72,.75],[.30,.94,.80,.55],[.62,.92,.74,.55],[.80,.92,.46,.6],[.90,.92,.14,.7],[.92,.92,.05,.7],[1,.92,.04,.7]],16),
  box:()=>{const g=new THREE.BoxGeometry(1,1,1),u=g.attributes.uv,F=.74;for(let i=0;i<u.count;i++){const f=i>>2,x=u.getX(i),y=u.getY(i);if(f===4||f===5)u.setXY(i,x*F,y);else if(f<2)u.setXY(i,F+.005+x*(1-F-.005),y);else u.setXY(i,.02+x*.1,.975+y*.02)}return g},
};
// shape, facings per metre, height, width factor, gloss, art
const GOODS=[
  ['box',4,.392,1,.52,'SUNRISE','OAT FLAKES','#e8a21c','#8d2417','flakes'],['soda',6,.366,.98,.16,'SUMMIT','SPRING WATER','#1c78b8','#0d3f78','peak'],['soda',6,.352,.98,.16,'NOVA','CHERRY SODA','#b51f2b','#4d0a12','cherry'],['bag',5,.330,1,.34,'MEADOW','FINE COFFEE','#1d5a45','#0d2a20','beans'],
  ['salt',6,.262,.95,.62,'POPPY','SEA SALT','#1f4f86','#f0dfae','salt'],['carton',6,.372,1.02,.45,'NORTH','WHOLE MILK','#e9edee','#17548c','milk'],['can',6,.236,.98,.30,'CROWN','GOLDEN CORN','#4c7a26','#f0b832','corn'],['box',4,.384,1,.50,'ARCADE','CHOCO CRUNCH','#5d2f6e','#f0a03a','choco'],
  ['can',6,.232,.98,.30,'FIELD','TOMATO SOUP','#b3251d','#f6ead0','tomato'],['jug',4,.372,1,.26,'MIST','LAUNDRY','#1689a8','#f4c431','foam'],['spray',6,.366,1.04,.24,'PURE','CLEANER','#e9e6dd','#2465b4','spark'],['soda',6,.352,.98,.16,'FROST','LEMON FIZZ','#6ea428','#1f4a17','lemon']];
const Art={
  ball(c,x,y,r,a,b,k=.35){const g=c.createRadialGradient(x-r*k,y-r*k,r*.08,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()},
  bowl(c,x,y,w){let g=c.createLinearGradient(x-w,0,x+w,0);g.addColorStop(0,'#8fa3b4');g.addColorStop(.35,'#ffffff');g.addColorStop(1,'#71879b');c.fillStyle=g;c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x-w*.8,y+w*.86,x+w*.8,y+w*.86,x+w,y);c.fill();c.fillStyle='#e9eef2';c.beginPath();c.ellipse(x,y,w,w*.30,0,0,7);c.fill();c.fillStyle='#fffdf4';c.beginPath();c.ellipse(x,y,w*.92,w*.25,0,0,7);c.fill()},
  flakes(c,x,y,s,r){Art.bowl(c,x,y+s*.2,s);for(let i=0;i<70;i++){const a=r()*7,q=r()**.6*s*.82;c.save();c.translate(x+Math.cos(a)*q,y+s*.2+Math.sin(a)*q*.24-r()*s*.24);c.rotate(r()*6);const g=c.createLinearGradient(-20,-12,20,12);g.addColorStop(0,'#ffd27a');g.addColorStop(1,'#a45a14');c.fillStyle=g;c.beginPath();c.ellipse(0,0,s*.13,s*.08,0,0,7);c.fill();c.strokeStyle='#7d3f0c66';c.lineWidth=2;c.stroke();c.restore()}},
  choco(c,x,y,s,r){Art.bowl(c,x,y+s*.2,s);for(let i=0;i<90;i++){const a=r()*7,q=r()**.6*s*.8;Art.ball(c,x+Math.cos(a)*q,y+s*.2+Math.sin(a)*q*.24-r()*s*.22,s*.085,'#b87440','#2c1206')}},
  peak(c,x,y,s){c.fillStyle='#bfe3f7';c.beginPath();c.moveTo(x-s*1.4,y+s*.6);c.lineTo(x-s*.55,y-s*.25);c.lineTo(x-s*.2,y+s*.05);c.lineTo(x+s*.25,y-s*.7);c.lineTo(x+s*1.4,y+s*.6);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(x+s*.25,y-s*.7);c.lineTo(x+s*.62,y-s*.2);c.lineTo(x+s*.36,y-s*.28);c.lineTo(x+s*.2,y-s*.08);c.lineTo(x+s*.03,y-s*.3);c.fill();c.fillStyle='#0d4f8c';c.beginPath();c.moveTo(x-s*1.4,y+s*.6);c.quadraticCurveTo(x,y+s*.25,x+s*1.4,y+s*.6);c.lineTo(x+s*1.4,y+s*.8);c.lineTo(x-s*1.4,y+s*.8);c.fill()},
  cherry(c,x,y,s){c.strokeStyle='#4f7a22';c.lineWidth=s*.07;c.beginPath();c.moveTo(x-s*.42,y+s*.2);c.quadraticCurveTo(x-s*.2,y-s*.5,x+s*.2,y-s*.7);c.quadraticCurveTo(x+s*.4,y-s*.3,x+s*.46,y+s*.1);c.stroke();Art.ball(c,x-s*.42,y+s*.32,s*.42,'#ff8d86','#6d0410');Art.ball(c,x+s*.46,y+s*.24,s*.40,'#ff8d86','#6d0410')},
  lemon(c,x,y,s){for(const [a,b,q] of [[-.4,.1,.55],[.45,.2,.5]]){const X=x+a*s,Y=y+b*s,R=q*s;c.fillStyle='#f2d21d';c.beginPath();c.arc(X,Y,R,0,7);c.fill();c.fillStyle='#fffbe0';c.beginPath();c.arc(X,Y,R*.88,0,7);c.fill();for(let i=0;i<9;i++){c.fillStyle=i%2?'#f7e25a':'#f3d73a';c.beginPath();c.moveTo(X,Y);c.arc(X,Y,R*.8,i*.698+.05,i*.698+.64);c.fill()}}},
  beans(c,x,y,s,r){for(let i=0;i<46;i++){c.save();c.translate(x+(r()-.5)*s*2.1,y+(r()-.3)*s*1.0);c.rotate(r()*6);const g=c.createRadialGradient(-s*.06,-s*.05,2,0,0,s*.2);g.addColorStop(0,'#a8683a');g.addColorStop(1,'#2a1006');c.fillStyle=g;c.beginPath();c.ellipse(0,0,s*.19,s*.125,0,0,7);c.fill();c.strokeStyle='#170702';c.lineWidth=s*.022;c.beginPath();c.moveTo(-s*.17,0);c.quadraticCurveTo(0,s*.05,s*.17,0);c.stroke();c.restore()}},
  salt(c,x,y,s,r){c.fillStyle='#f6f2e4';c.beginPath();c.moveTo(x-s*1.1,y+s*.6);c.quadraticCurveTo(x-s*.2,y-s*.7,x+s*.1,y-s*.55);c.quadraticCurveTo(x+s*.5,y-s*.4,x+s*1.1,y+s*.6);c.fill();for(let i=0;i<260;i++){c.fillStyle=r()<.5?'#ffffff':'#c9c0a4';c.fillRect(x+(r()-.5)*s*1.7,y+s*.6-r()*s*.7,4,4)}},
  milk(c,x,y,s){c.fillStyle='#17548c';c.beginPath();c.ellipse(x,y+s*.15,s*1.05,s*.62,0,0,7);c.fill();const g=c.createLinearGradient(x-s*.4,0,x+s*.4,0);g.addColorStop(0,'#c8d6e0');g.addColorStop(.4,'#fff');g.addColorStop(1,'#a9bccb');c.fillStyle=g;c.beginPath();c.moveTo(x-s*.34,y-s*.42);c.lineTo(x+s*.34,y-s*.42);c.lineTo(x+s*.27,y+s*.6);c.lineTo(x-s*.27,y+s*.6);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(x,y-s*.42,s*.34,s*.09,0,0,7);c.fill()},
  corn(c,x,y,s,r){for(let j=0;j<7;j++)for(let i=0;i<13;i++){Art.ball(c,x+(i-6)*s*.17+(j%2)*s*.085,y-s*.42+j*s*.17,s*.10,'#fff2a0','#cf8a10')}},
  tomato(c,x,y,s){Art.ball(c,x-s*.45,y+s*.1,s*.5,'#ff9a78','#8f0f08');Art.ball(c,x+s*.42,y+s*.16,s*.46,'#ff9a78','#8f0f08');c.fillStyle='#3e6d21';for(const [a,b] of [[-.45,-.34],[.42,-.24]])for(let i=0;i<5;i++){c.save();c.translate(x+a*s,y+b*s);c.rotate(i*1.257);c.beginPath();c.ellipse(0,-s*.13,s*.045,s*.15,0,0,7);c.fill();c.restore()}},
  foam(c,x,y,s,r){for(let i=0;i<44;i++){const R=s*(.05+r()*.17),X=x+(r()-.5)*s*2,Y=y+(r()-.4)*s*1.0;c.strokeStyle='#ffffffcc';c.lineWidth=3;c.fillStyle='#ffffff38';c.beginPath();c.arc(X,Y,R,0,7);c.fill();c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(X-R*.35,Y-R*.35,R*.18,0,7);c.fill()}},
  spark(c,x,y,s){c.fillStyle='#2465b4';for(const [a,b,q] of [[0,0,.62],[-.7,.35,.3],[.66,-.3,.34],[.6,.5,.2]]){c.save();c.translate(x+a*s,y+b*s);c.beginPath();for(let i=0;i<8;i++){const R=(i%2?.2:1)*q*s,t=i*.785;c.lineTo(Math.sin(t)*R,-Math.cos(t)*R)}c.fill();c.restore()}},
};
let goodsMat=null;
function goods(){
  if(goodsMat)return goodsMat;
  return goodsMat=GOODS.map(([shape,,,,gloss,name,sub,bg,ink,art],q)=>{
    const box=shape==='box',W=box?704:1024,Hh=box?768:640,light=bg[1]==='e'&&bg[2]>'4';
    const map=graphic(W,Hh,(c,w,h)=>{const r=mulberry32(q*17+5),fw=box?w*.74:w*.5,cx=box?fw/2:w*.5,Y=v=>h*(1-v);
      const soda=shape==='soda',lab=soda?[.31,.66]:shape==='can'?[.055,.945]:shape==='salt'?[.04,.93]:shape==='jug'?[.10,.62]:shape==='spray'?[.08,.52]:shape==='carton'?[0,.93]:shape==='bag'?[0,.9]:[0,1];
      // the container itself
      const g=c.createLinearGradient(0,0,0,h);if(soda){const l={peak:['#9cc9de','#5d9dbf'],cherry:['#5a0a12','#2b0408'],lemon:['#b9c85a','#8c9f35']}[art];g.addColorStop(0,l[0]);g.addColorStop(1,l[1])}else if(shape==='can'){g.addColorStop(0,'#c9cccd');g.addColorStop(1,'#8f9496')}else{g.addColorStop(0,bg);g.addColorStop(1,bg)}
      c.fillStyle=g;c.fillRect(0,0,w,h);
      if(soda){for(let i=0;i<60;i++){c.fillStyle='rgba(255,255,255,'+r()*.10+')';c.fillRect(r()*w,0,1+r()*6,h)}c.fillStyle={peak:'#eef4f7',cherry:'#e9e2dc',lemon:'#f2d21d'}[art];c.fillRect(0,0,w,Y(.893));for(let x=0;x<w;x+=9){c.fillStyle='#0000002c';c.fillRect(x,0,3,Y(.905))}}
      if(shape==='jug'||shape==='spray'){c.fillStyle=ink;c.fillRect(0,0,w,Y(shape==='jug'?.855:.805));for(let x=0;x<w;x+=12){c.fillStyle='#00000030';c.fillRect(x,0,4,Y(.86))}}
      if(shape==='salt'){c.fillStyle='#d8d4c6';c.fillRect(0,0,w,Y(.93))}
      // the label
      const y1=Y(lab[1]),y0=Y(lab[0]),lh=y0-y1;c.save();c.beginPath();c.rect(0,y1,w,lh);c.clip();
      const L=c.createLinearGradient(0,y1,0,y0);L.addColorStop(0,bg);L.addColorStop(.62,bg);L.addColorStop(1,light?bg:ink);c.fillStyle=L;c.fillRect(0,y1,w,lh);
      c.save();c.translate(cx,y1+lh*.62);c.globalAlpha=.16;c.fillStyle='#fff';for(let i=0;i<18;i++){c.rotate(PI2/18);c.beginPath();c.moveTo(0,0);c.lineTo(-40,-h);c.lineTo(40,-h);c.fill()}c.restore();
      const S=Math.min(fw*.34,lh*(soda?.42:.27));Art[art](c,cx,y1+lh*(soda?.74:.66),S,r);
      // brand
      const bs=soda?lh*.36:Math.min(lh*.22,fw*.26);c.save();c.translate(cx,y1+lh*(soda?.25:.21));c.rotate(-.045);c.fillStyle=light?ink:ink;const bw=fw*.94;c.beginPath();c.moveTo(-bw/2,-bs*.62);c.quadraticCurveTo(0,-bs*.86,bw/2,-bs*.62);c.lineTo(bw/2*.96,bs*.46);c.quadraticCurveTo(0,bs*.72,-bw/2*.96,bs*.46);c.fill();
      c.textAlign='center';c.textBaseline='middle';c.font=`italic 900 ${bs}px "Arial Black",Arial,sans-serif`;c.lineJoin='round';const pale=ink[1]==='f';c.strokeStyle=pale?'#7a1c10':'#00000088';c.lineWidth=bs*.13;c.strokeText(name,0,0,bw*.86);c.fillStyle=pale?'#fff':'#fffaf0';c.fillText(name,0,0,bw*.86);c.restore();
      c.textAlign='center';c.fillStyle=light?'#1b2a3a':'#fff';c.font=`bold ${bs*.34}px Arial`;c.fillText(sub,cx,y1+lh*(soda?.52:.40),fw*.8);
      if(!soda){c.font=`${Math.max(13,lh*.026)}px Arial`;c.fillText('NET WT 12 OZ (340g)',cx,y0-lh*.04)}
      // back and sides: facts panel, barcode, small print
      const px=box?fw+(w-fw)*.10:w*.02,pw=box?(w-fw)*.8:w*.17,py=y1+lh*.16,ph=lh*.62;if(!soda||1){c.fillStyle='#f3f0e6';c.fillRect(px,py,pw,ph);c.fillStyle='#17181a';c.textAlign='left';c.font=`900 ${pw*.13}px Arial`;c.fillText('Nutrition Facts',px+6,py+pw*.09,pw-12);c.fillRect(px+6,py+pw*.17,pw-12,5);for(let i=0;i<11;i++){const yy=py+pw*.24+i*(ph-pw*.3)/11;c.fillRect(px+6,yy,(pw-12)*(.35+r()*.3),4);c.fillRect(px+pw-30,yy,22,4);c.fillRect(px+6,yy+9,pw-12,1)}
        if(!box){const bx=w*.80;c.fillStyle='#f3f0e6';c.fillRect(bx,py+ph*.4,w*.14,ph*.5);c.fillStyle='#111';for(let i=0;i<38;i++)if(r()<.6)c.fillRect(bx+10+i*(w*.14-20)/38,py+ph*.45,1+r()*3,ph*.36)}}
      if(shape==='carton'){c.strokeStyle='#00000026';c.lineWidth=3;for(let k=0;k<=4;k++){c.beginPath();c.moveTo(k*w/4,0);c.lineTo(k*w/4,h);c.stroke()}c.beginPath();c.moveTo(0,Y(.72));c.lineTo(w,Y(.72));c.stroke()}
      c.restore();
      if(box){c.fillStyle='#00000030';c.fillRect(fw-1,0,3,h);for(const y of [0,h-5]){c.fillStyle='#ffffff55';c.fillRect(0,y,w,2)}for(let i=0;i<26;i++){c.fillStyle='rgba(245,235,215,'+(.15+r()*.4)+')';c.fillRect(r()<.5?fw-4+r()*6:r()*4,r()*h,2+r()*3,3+r()*16)}}
      if(shape==='bag'){for(let i=0;i<90;i++){c.strokeStyle=(i%2?'rgba(255,255,255,':'rgba(0,0,0,')+r()*.13+')';c.lineWidth=1+r()*4;const x=r()*w,y=r()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*90,y+(r()-.5)*120);c.stroke()}}
      for(let i=0;i<700;i++){c.fillStyle='rgba(30,22,14,'+r()*.10+')';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*2)}});
    map.dispose=()=>{};map.anisotropy=8;const m=new THREE.MeshStandardMaterial({map,roughness:gloss,metalness:0,envMapIntensity:shape==='soda'?1.5:1});m.defines={SCANNED:1};fixedAssets.add(m);return m});
}
