// ================================ ENGINE: LIGHT, SURFACES, PICTURE ==========
// Linear-light pipeline. Every fixture is ray-marched against walls and shelving
// into a two-layer light map; all lit materials read it (see the ShaderChunk
// patches), so characters, props and architecture share the same soft light.
THREE.ColorManagement.legacyMode=false;              // hex colours are sRGB, maths is linear
const VOL_R=3, VOL_W=88*VOL_R, VOL_H=64*VOL_R;
const Vol={
  top:new Float32Array(88*64), solid:new Float32Array(88*64), lampH:4.35, outdoor:false, here:1, envRef:1,
  tex:(()=>{const t=new THREE.DataTexture(new Uint16Array(VOL_W*VOL_H*8),VOL_W,VOL_H*2,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;return t})(),
  flickTex:(()=>{const t=new THREE.DataTexture(new Uint8Array(16*16*4).fill(255),16,16);t.minFilter=t.magFilter=THREE.LinearFilter;return t})(),
};
const U={volA:{value:Vol.tex},volF:{value:Vol.flickTex},volG:{value:new THREE.Vector4(0,0,16,16)},lampC:{value:new THREE.Color(1,1,1)},
  bounceC:{value:new THREE.Color(1,1,1)},volM:{value:new THREE.Vector4(1,1,1,0)},noiseT:{value:null},clock:{value:0},fogLit:{value:1}};
{
  const C=THREE.ShaderChunk;
  C.map_fragment=C.map_fragment.replace('diffuseColor *= sampledDiffuseColor;','sampledDiffuseColor.rgb=pow(sampledDiffuseColor.rgb,vec3(2.2));\n\tdiffuseColor *= sampledDiffuseColor;');
  C.emissivemap_fragment=C.emissivemap_fragment.replace('totalEmissiveRadiance *= emissiveColor.rgb;','totalEmissiveRadiance *= pow(emissiveColor.rgb,vec3(2.2));');
  {const a='light.color = spotLight.color * spotAttenuation;',b='light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );',i=C.lights_pars_begin.indexOf(a);
   if(i<0||C.lights_pars_begin.indexOf(b,i)<0)console.error('spot patch');
   C.lights_pars_begin=C.lights_pars_begin.slice(0,i)+C.lights_pars_begin.slice(i).replace(b,'light.color *= saturate(1.-lightDistance/spotLight.distance)/(1.+lightDistance*lightDistance*.055);')}
  C.lights_pars_begin+=`
uniform sampler2D volA,volF; uniform vec4 volG,volM; uniform vec3 lampC,bounceC;
vec4 volAt(vec3 p){ vec2 u=clamp((p.xz+vec2(44.,32.))*vec2(1./88.,1./64.),.004,.996);
  return mix(texture2D(volA,vec2(u.x,u.y*.5)),texture2D(volA,vec2(u.x,u.y*.5+.5)),smoothstep(.1,2.3,p.y)); }
float flickAt(vec3 p){ return texture2D(volF,((p.xz-volG.xy)*.125+.5)/volG.zw).r; }`;
  C.lights_fragment_begin=C.lights_fragment_begin.replace('IncidentLight directLight;',`IncidentLight directLight;
vec3 gN=inverseTransformDirection(normal,viewMatrix), gP=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
vec4 gV=volAt(gP+gN*vec3(.22,.1,.22)); float gK=flickAt(gP); float gKey=mix(1.,gV.r*gK,volM.w);`)
   .replace('getDirectionalLightInfo( directionalLight, geometry, directLight );','getDirectionalLightInfo( directionalLight, geometry, directLight );\n\t\tdirectLight.color*=gKey;');
  C.lights_fragment_maps=C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometry.normal );','')
   .replace('radiance += getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness );','radiance += getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness )*clamp((gV.r*gK+gV.a)*volM.z,.015,1.7);')
   .replace('#if defined( RE_IndirectDiffuse )',`#if defined( RE_IndirectDiffuse )
  { vec3 F=vec3(gV.g,sqrt(max(0.,gV.r*gV.r-gV.g*gV.g-gV.b*gV.b)),gV.b);
    float e=max(0.,dot(gN,F))*.8+gV.r*(.30*(1.-abs(gN.y))+.10*(.5+.5*gN.y));
    irradiance+=PI*(lampC*e*gK*volM.x+bounceC*gV.a*(.93+.07*gN.y)*volM.y*(.35+.65*gK)); }`);
  // painted props were authored for gamma-space light; lift their mid-tones once, scans are exempt
  for(const k of ['lights_physical_fragment','lights_lambert_fragment'])C[k]='\n#ifndef SCANNED\n diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.76));\n#endif\n'+C[k];
  C.fog_pars_fragment=C.fog_pars_fragment.replace('uniform vec3 fogColor;','uniform vec3 fogColor; uniform float fogLit;');
  C.fog_fragment=C.fog_fragment.replace('fogColor, fogFactor','fogColor*fogLit, fogFactor');
  THREE.Material.prototype.onBeforeCompile=function(s){Object.assign(s.uniforms,U)};
}
{ // shared tiling noise: r fine, g mid, b broad, a blotches
  const n=256,d=new Uint8Array(n*n*4),r=mulberry32(77);
  for(let c=0;c<4;c++){const f=new Float32Array(n*n);
    for(const [cell,amp] of [[[4,.5],[2,.5]],[[16,.6],[8,.3],[4,.2]],[[64,.7],[32,.35],[16,.15]],[[42.667,.7],[21.333,.3],[8,.2]]][c]){
      const g=Math.round(n/cell),v=Array.from({length:g*g},r);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){let u=x/n*g,w=y/n*g,i=u|0,j=w|0;u-=i;w-=j;u=u*u*(3-2*u);w=w*w*(3-2*w);
        const q=(a,b)=>v[(a%g)+(b%g)*g];f[x+y*n]+=amp*((q(i,j)*(1-u)+q(i+1,j)*u)*(1-w)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*w)}}
    let lo=9,hi=-9;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<f.length;i++)d[i*4+c]=(f[i]-lo)/(hi-lo)*255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.noiseT.value=t;
}
// ---- surfaces: world-projected scans with grime, paint bands and wetness ----
const surfTex={};
function surfMap(id,k){const key=id+k;if(surfTex[key])return texNeed(surfTex[key]);
  const t=surfTex[key]=texNew(SURF[id][k],'image/avif',{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8});
  return t}
// o: m metres per repeat, tint, rough, bump, wet 0-1, grime 0-1, free (hide repeats), band [[y0,y1,colour,roughness]], refl (floors)
function surf(id,o={}){
  const m=geo(new THREE.MeshStandardMaterial({color:o.tint??0xffffff,roughness:1,metalness:o.metal??0,map:surfMap(id,'c'),normalMap:surfMap(id,'n'),side:o.side??THREE.FrontSide}));
  const bands=o.band||[];m.receiveShadow=true;m.defines={...m.defines,SCANNED:1};if(o.arc)m.defines.ARCUV=1;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{sA:{value:new THREE.Vector4(1/(o.m||2),o.rough??1,o.bump??1,o.wet||0)},sB:{value:new THREE.Vector4(o.grime??.5,o.free?1:0,o.macro??.5,o.refl?1:0)},
      bandC:{value:bands.map(b=>new THREE.Color(b[2]))},bandY:{value:bands.map(b=>new THREE.Vector4(b[0],b[1],b[3]??-1,b[4]??.9))}});
    s.vertexShader='varying vec3 sP,sN;\n#ifdef ARCUV\nattribute float arcV;varying float vArc;\n#endif\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 sw=vec4(transformed,1.);vec3 sn=objectNormal;
      #ifdef USE_INSTANCING
      sw=instanceMatrix*sw;sn=mat3(instanceMatrix)*(sn/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2])));
      #endif
      sP=(modelMatrix*sw).xyz;sN=mat3(modelMatrix)*sn;
      #ifdef ARCUV
      vArc=arcV;
      #endif`);
    s.fragmentShader=`varying vec3 sP,sN;
      #ifdef ARCUV
      varying float vArc;
      #endif
      uniform sampler2D noiseT;uniform vec4 sA,sB;uniform float clock;
      ${bands.length?`uniform vec3 bandC[${bands.length}];uniform vec4 bandY[${bands.length}];`:''}
      vec3 sT,sBt;vec2 sUV;vec4 sNrm;float sRough,sWet;
      `+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 gn=normalize(sN),an=abs(gn);
      if(an.y>.7){sUV=vec2(sP.x,-sP.z);sT=vec3(1.,0.,0.);sBt=vec3(0.,0.,-1.);if(gn.y<0.){sUV.y=-sUV.y;sBt=-sBt;}}
      else if(an.x>an.z){float q=sign(gn.x);sUV=vec2(-q*sP.z,sP.y);sT=vec3(0.,0.,-q);sBt=vec3(0.,1.,0.);}
      else {float q=sign(gn.z);sUV=vec2(q*sP.x,sP.y);sT=vec3(q,0.,0.);sBt=vec3(0.,1.,0.);}
      #ifdef ARCUV
      {float q=gn.z>0.?1.:-1.;sUV=vec2(q*sP.x,vArc);sT=vec3(q,0.,0.);sBt=cross(gn,sT);}
      #endif
      vec4 nz=texture2D(noiseT,sUV*.043),nf=texture2D(noiseT,sUV*.31);
      vec2 uv0=sUV*sA.x;vec4 cc=texture2D(map,uv0);sNrm=texture2D(normalMap,uv0);
      if(sB.y>.5){float k=smoothstep(.42,.58,nz.b+(nf.g-.5)*.22);vec2 u1=vec2(-uv0.y,uv0.x)*.87+.37;vec4 c1=texture2D(map,u1),n1=texture2D(normalMap,u1);n1.xy=vec2(n1.y,1.-n1.x);cc=mix(cc,c1,k);sNrm=mix(sNrm,n1,k);}
      vec3 col=pow(cc.rgb,vec3(2.2));sRough=clamp(sNrm.b*sA.y,.04,1.);
      ${bands.map((b,i)=>`{float e=(nf.r-.5)*.006;float w=smoothstep(bandY[${i}].x-.003,bandY[${i}].x+.003,sP.y+e)*(1.-smoothstep(bandY[${i}].y-.003,bandY[${i}].y+.003,sP.y+e));
        float chip=smoothstep(.79,.84,nf.g*.6+nz.r*.25+nf.r*.25);w*=bandY[${i}].w*(1.-chip*.8);float L=dot(col,vec3(.3,.55,.15));col=mix(col,bandC[${i}]*(.45+1.1*L),w);if(bandY[${i}].z>=0.)sRough=mix(sRough,bandY[${i}].z,w);}`).join('\n')}
      col*=mix(1.,.62+.76*nz.b,sB.z);
      float dirt=0.;
      if(an.y<.7){ dirt=exp(-sP.y*3.4)*.62+exp(-(5.-sP.y)*2.6)*.3; float run=texture2D(noiseT,vec2(sUV.x*.9,sUV.y*.035)).g; dirt+=smoothstep(.58,.9,run)*smoothstep(.2,.7,nz.a)*.4; }
      else dirt=smoothstep(.55,.95,nz.a+nf.g*.18)*.42;
      dirt=clamp(dirt*sB.x*1.35,0.,.85);col*=mix(vec3(1.),vec3(.30,.25,.19),dirt);sRough=mix(sRough,.86,dirt*.7);
      sWet=0.;
      if(sA.w>0.&&gn.y>.7){ float pud=nz.b*.62+nz.a*.3+nf.g*.14; sWet=smoothstep(1.02-sA.w*.62,1.09-sA.w*.62,pud); float damp=smoothstep(.9-sA.w*.62,1.06-sA.w*.62,pud);
        col*=mix(1.,.5,damp);sRough=mix(mix(sRough,sRough*.55,damp),.035,sWet); }
      diffuseColor.rgb*=col;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=sRough;')
     .replace('#include <normal_fragment_maps>',`{vec2 q=(sNrm.xy*2.-1.)*sA.z*(1.-sWet*.96);
        vec3 wN=normalize(gn+sT*q.x+sBt*q.y);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}`)
     .replace('#include <output_fragment>',`#include <output_fragment>
        if(sB.w>.5&&gn.y>.7)gl_FragColor.a=clamp(.05+.94*sRough,.05,.99);`);
  };
  m.customProgramCacheKey=()=>'surf'+bands.length;
  return m;
}
// ---- light bake ---------------------------------------------------------------
function volStamp(x,z,w,d,y0,y1,ry=0){             // register something that blocks light
  if(y0>3.1||y1<.22)return;const c=Math.abs(Math.cos(ry)),s=Math.abs(Math.sin(ry)),W=(w*c+d*s)/2,D=(w*s+d*c)/2,f=(w*d)/(4*W*D||1);
  for(let i=Math.max(0,Math.floor(x-W+44));i<=Math.min(87,Math.floor(x+W+44-1e-4));i++)for(let j=Math.max(0,Math.floor(z-D+32));j<=Math.min(63,Math.floor(z+D+32-1e-4));j++){
    const a=Math.max(0,Math.min(i-43,x+W)-Math.max(i-44,x-W))*Math.max(0,Math.min(j-31,z+D)-Math.max(j-32,z-D))*f;
    if(a<.02)continue;const k=i+j*88;Vol.solid[k]+=a*(y1-Math.max(0,y0));Vol.top[k]=Math.max(Vol.top[k],y1)}
}
function volBake(){
  const top=new Float32Array(5632),den=new Float32Array(5632);
  for(let i=0;i<5632;i++){const g=grid[i];
    if(g===G_WALL){top[i]=5.2;den[i]=1}else if(g===G_SHELF){top[i]=2.55;den[i]=1}
    else{top[i]=Vol.top[i];den[i]=top[i]?Math.min(.96,Vol.solid[i]/top[i]):0;if(g===G_PROPS&&!top[i]){top[i]=.85;den[i]=.55}}}
  const N=VOL_W*VOL_H,EA=new Float32Array(N*3),EB=new Float32Array(N*3),R=VOL_R,out=Vol.outdoor;
  if(!out)for(const f of fixtures){ if(!f.on)continue;const rad=12.5,ly=Vol.lampH;
    const x0=Math.max(0,(f.x+44-rad)*R|0),x1=Math.min(VOL_W-1,(f.x+44+rad)*R|0),z0=Math.max(0,(f.z+32-rad)*R|0),z1=Math.min(VOL_H-1,(f.z+32+rad)*R|0);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const x=(i+.5)/R-44,z=(j+.5)/R-32,ex=f.x+Math.max(-1.4,Math.min(1.4,x-f.x)),dx=ex-x,dz=f.z-z,d=Math.hypot(dx,dz);if(d>rad)continue;
      let ta=1,tb=1,inside=true;const n=Math.ceil(d*2);
      for(let s=0;s<n;s++){const t=s/n,k=(x+dx*t+44|0)+(z+dz*t+32|0)*88,h=top[k];if(inside&&h>.3&&h<4.5)continue;inside=false;if(h>.3){if(ly*t<h)ta*=1-den[k]*.62;if(2.2+(ly-2.2)*t<h)tb*=1-den[k]*.62;if(tb<.02&&ta<.02)break}}
      const fade=1-(d/rad)**4,put=(E,dy,t)=>{const r2=d*d+dy*dy,r=Math.sqrt(r2),e=26*dy/r/(r2+1.6)*t*fade*(f.gain||1),o=(i+j*VOL_W)*3;E[o]+=e;E[o+1]+=e*dx/r;E[o+2]+=e*dz/r};
      put(EA,ly,ta);put(EB,ly-2.2,tb*.62)}}
  // diffuse bounce: light creeps cell to cell, walls stop it
  let A=new Float32Array(5632),B=new Float32Array(5632),S=new Float32Array(5632);
  for(let z=0;z<64;z++)for(let x=0;x<88;x++){const k=x+z*88;if(top[k]>4.5)continue;let s=0;for(let a=0;a<R;a++)for(let b=0;b<R;b++)s+=EA[((x*R+a)+(z*R+b)*VOL_W)*3];S[k]=out?1:s/(R*R)}
  for(let it=0;it<34;it++){for(let z=1;z<63;z++)for(let x=1;x<87;x++){const k=x+z*88;if(top[k]>4.5){B[k]=0;continue}
      let s=0,w=0;for(const q of [k-1,k+1,k-88,k+88]){const o=top[q]>4.5?1:top[q]>1.4?den[q]*.35:0;s+=A[q]*(1-o)+A[k]*.86*o;w++}
      B[k]=S[k]*.075+s/w*.93}[A,B]=[B,A]}
  if(out)A.fill(1);else{let m=0,n=0;for(let k=0;k<5632;k++)if(top[k]<4.5){m+=A[k];n++}m/=n||1;for(let k=0;k<5632;k++)if(top[k]<4.5)A[k]=Math.max(A[k]*.78+m*.5,game.power==='OFF'?0:game.shift==='NIGHT'?.07:.17)}
  // contact occlusion
  let occ=new Float32Array(N),tmp=new Float32Array(N);
  for(let j=0;j<VOL_H;j++)for(let i=0;i<VOL_W;i++){const k=(i/R|0)+(j/R|0)*88;occ[i+j*VOL_W]=Math.min(1,top[k]/1.6)*den[k]}
  for(let p=0;p<2;p++)for(const [sx,sz] of [[1,0],[0,1]]){for(let j=0;j<VOL_H;j++)for(let i=0;i<VOL_W;i++){let s=0;for(let q=-2;q<=2;q++)s+=occ[Math.max(0,Math.min(VOL_W-1,i+q*sx))+Math.max(0,Math.min(VOL_H-1,j+q*sz))*VOL_W];tmp[i+j*VOL_W]=s/5}[occ,tmp]=[tmp,occ]}
  const d=Vol.tex.image.data,hf=THREE.DataUtils.toHalfFloat,cell=(x,z)=>{x=Math.max(0,Math.min(87,x));z=Math.max(0,Math.min(63,z));const k=x+z*88;return top[k]>4.5?-1:A[k]};
  for(let j=0;j<VOL_H;j++)for(let i=0;i<VOL_W;i++){
    const u=(i+.5)/R-.5,v=(j+.5)/R-.5,x=Math.floor(u),z=Math.floor(v),fu=u-x,fv=v-z;let a=0,w=0;
    for(const [p,q,g] of [[0,0,(1-fu)*(1-fv)],[1,0,fu*(1-fv)],[0,1,(1-fu)*fv],[1,1,fu*fv]]){const c=cell(x+p,z+q);if(c>=0){a+=c*g;w+=g}}
    a=w>.01?a/w:0;const o=i+j*VOL_W,kc=(i/R|0)+(j/R|0)*88,ao=top[kc]>.3&&top[kc]<4.5?.72:1-.72*Math.min(1,occ[o]*1.2),l=o*4,h=(o+N)*4;
    d[l]=hf(EA[o*3]*(.45+.55*ao));d[l+1]=hf(EA[o*3+1]);d[l+2]=hf(EA[o*3+2]);d[l+3]=hf(a*ao);
    d[h]=hf(EB[o*3]);d[h+1]=hf(EB[o*3+1]);d[h+2]=hf(EB[o*3+2]);d[h+3]=hf(a*(.4+.6*ao))}
  Vol.EA=EA;Vol.A=A;Vol.tex.needsUpdate=true;
}
function volSample(x,z){if(!Vol.EA)return 1;const i=Math.max(0,Math.min(VOL_W-1,(x+44)*VOL_R|0)),j=Math.max(0,Math.min(VOL_H-1,(z+32)*VOL_R|0));return Vol.EA[(i+j*VOL_W)*3]*U.volM.value.x+Vol.A[(i/VOL_R|0)+(j/VOL_R|0)*88]*U.volM.value.y}
// ---- mood: colour and strength of light per floor -----------------------------
// lamp colour, bounce colour, fog colour, fog density, lamp strength, ambient strength, grade [lift, gain, saturation]
const MOOD={
  NEZER:[0xe4efff,0xa9b6c6,0x161b22,.016,.78,.62],
  RETAIL:[0xf2f7ff,0xdfe3df,0x8d9a9e,.010,1,1],ARMORY:[0xffe2b0,0xc99c66,0x4a3521,.016,.75,.7],BACKROOMS:[0xe4ffd8,0x9fae95,0x222b24,.022,.65,.75],
  COLD:[0xdff2ff,0xb5cfdf,0x9fb9c6,.020,1,.9],YELLOW_HALL:[0xfff3cf,0xe3cf9a,0x8d7f52,.018,.95,1.0],EMPLOYEE_MAZE:[0xe9f2ff,0xaebccb,0x39434e,.017,.8,.95],
  SEASONAL:[0xffd8c0,0xb58676,0x2c1713,.022,.7,.8],WRONG:[0xffe6dc,0xe0b9ab,0xb08d84,.021,1.05,1.05],CHECKOUTS:[0xe6fff4,0xc2d6cd,0x71877f,.018,.95,.95],
  FLOODED:[0xcfffe6,0x6f9282,0x172a24,.030,.68,.8],BACKWATER:[0xe8fffb,0xb9e2df,0x9fc9c6,.021,1.1,1.25],LV000:[0xfff0d4,0xcdbf9f,0x5e543f,.013,1,1.15],
  LV020:[0xeef6de,0xaab39a,0x1d231c,.014,2.1,1.85],LV100:[0xffeccb,0xb9c79c,0xa9b190,.020,1,1],HYPER:[0xfff4e6,0xd9dde2,0xaab4bd,.012,1.05,1.05],
  LV234:[0xdcf4ff,0x7f98ab,0x18262f,.026,.7,.55],LV666:[0xff9a78,0xb0604c,0x2c0e0a,.030,.8,.95],LV12245:[0xffd59a,0xb8935f,0x3d2e1f,.016,.95,1],
  LV2000:[0xd5f1ff,0x7fa8ba,0x20323a,.025,.7,.65],LV404:[0xe6e0ff,0x77718f,0x131119,.034,.8,1.0],LV011:[0xd6f0ff,0xaacbdc,0xa7c3d0,.050,.95,1.05],
  LV045:[0xffa660,0xb86d42,0x3a1c0e,.024,.85,1],LV090:[0xd8b6ff,0x6c3f86,0x100818,.026,.42,.6],LV222:[0xffc6ad,0xa86a58,0x3b1b14,.026,.7,.65],
  LV333:[0xffdfae,0x8d7a5c,0x1c150e,.028,.85,1.05],LV515:[0xd4ffe0,0x5f8872,0x13231e,.028,.75,.85],LV777:[0xffd29a,0xc18a55,0x4a2e18,.014,.8,.85],
  LV808:[0xe2f6ea,0x71877a,0x18231f,.024,.8,.85],LV999:[0xffdf9d,0xd9a552,0x6d4c1f,.016,1,1.05],LVAPO0:[0xffe0a4,0xe0b060,0xd9a94f,.018,1,1.1],
  LVAPO:[0xff7436,0x7a3a2c,0x481607,.0125,1,.42],SCORCH:[0xff9a4e,0xb0502a,0x8a3416,.016,1,.8]};
const OUTDOOR=['LVAPO','LVAPO0','SCORCH','LV100'];
CFG.maxRealLights=0;
function storeLights(){
  const [lamp,bounce,fog,dens,kl,ka]=MOOD[game.biome]||MOOD.RETAIL,off=game.power==='OFF',night=game.shift==='NIGHT',out=Vol.outdoor=OUTDOOR.includes(game.biome);
  U.lampC.value.setHex(lamp);const bc=U.bounceC.value.setHex(bounce);bc.multiplyScalar(1/Math.max(bc.r,bc.g,bc.b)).lerp(new THREE.Color(1,1,1),.38).multiplyScalar(.82);
  if(lampMat)lampMat.color.copy(U.lampC.value).multiplyScalar(7.5);
  U.volM.value.set(out?0:.54*kl,(out?.30:1.5)*ka*(night&&!out?.62:1),1,out?0:1);
  const w=game.weather;scene.fog.color.setHex(fog);scene.fog.density=dens*(w==='FOGBANK'?4:w==='STORM'?1.6:1)*(off?1.5:1)*(player.nvg?.5:1);
  ambientLight.color.setHex(off?0xff3a26:bounce);ambientLight.intensity=player.nvg?.5:off?.006:.012;hemiLight.intensity=0;Night.amb=ambientLight.intensity;
  const k=Night.key;k.color.setHex(lamp);k.intensity=out?SUN[game.biome][1]:.38*kl;Night.rim.visible=false;
  scene.background=new THREE.Color(fog).multiplyScalar(out?1:.5);Night.fog=scene.fog.density;
  volBake();volFlick(0);U.fogLit.value=off?.05:1;Night.envDirty=2;
}
const SUN={LVAPO:[[.88,.42,.15],2.1],LVAPO0:[[.1,.45,-1],2.6],SCORCH:[[.2,.5,-1],3.2],LV100:[[.55,.8,.35],2.1]};
function volFlick(dt){
  if(!fixtures.length){U.volG.value.set(0,0,16,16);return}
  let x0=1e9,z0=1e9;for(const f of fixtures){x0=Math.min(x0,f.x);z0=Math.min(z0,f.z)}U.volG.value.set(x0,z0,16,16);
  const d=Vol.flickTex.image.data;d.fill(255);
  for(const f of fixtures){ let v=1;
    if(f.on){ f.flickT=(f.flickT||f.x*3.1+f.z)+dt;const bad=f.litAtNight&&((f.x*7.3+f.z*3.7)%5+5)%5<1.4,t=f.flickT;
      if(game.shift==='NIGHT'||bad){const s=Math.sin(t*2.1)+Math.sin(t*5.3+1)+Math.sin(t*.7);v=s>1.55?(Math.random()<.5?.12:.9):.96+Math.random()*.06}
      if(f.thunderFlick>0){f.thunderFlick-=dt;v*=Math.random()<.5?.15:1}}
    f.level=v;const i=Math.round((f.x-x0)/8),j=Math.round((f.z-z0)/8);d[(i+j*16)*4]=v*255;
    f.mesh.material=f.on&&v>.3?MAT.fixtureOn:MAT.fixtureOff}
  Vol.flickTex.needsUpdate=true;
}
let lampMat=null;
function updateLights(dt){
  U.clock.value=game.time;volFlick(dt);doomFrame(dt);
  if(scene.userData.lightningT>0){scene.userData.lightningT-=dt;ambientLight.intensity=.6;if(scene.userData.lightningT<=0)ambientLight.intensity=Night.amb}
  if(generatorInfo){generatorInfo.emLight.visible=game.power==='OFF';if(game.power==='OFF')generatorInfo.emLight.material=Math.sin(game.time*6)>0?MAT.eyes:MAT.emergency}
  flashSpot.visible=true;flashSpot.shadow.autoUpdate=player.flashlight;lampsFrame(dt);
  if(player.flashlight){ const lag=1-Math.exp(-dt*14),d=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);
    Night.aim=Night.aim?Night.aim.lerp(d,lag).normalize():d.clone();
    flashSpot.position.copy(camera.position).add(new THREE.Vector3(.18,-.22,0).applyEuler(camera.rotation));flashSpot.target.position.copy(flashSpot.position).addScaledVector(Night.aim,10)}
  el('nvg').style.display=player.nvg?'block':'none';if(player.nvg)ambientLight.intensity=Math.max(ambientLight.intensity,.5);
}
function glows(){}                                    // bloom does this now
function softShadows(){
  const l=Night.key,ok=renderer.capabilities.isWebGL2&&!Input.mobile;renderer.shadowMap.enabled=ok;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  l.castShadow=ok;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.15,far:48});l.shadow.camera.updateProjectionMatrix();
  l.shadow.bias=-.0004;l.shadow.normalBias=.03;l.shadow.radius=2.2;scene.add(l.target);
  flashSpot.distance=34;flashSpot.angle=.58;flashSpot.penumbra=1;flashSpot.intensity=2.5;flashSpot.map=torchCookie();flashSpot.color.setHex(0xfff1d6);
  flashSpot.castShadow=ok;flashSpot.shadow.mapSize.set(1024,1024);flashSpot.shadow.camera.near=.35;flashSpot.shadow.bias=-.0012;flashSpot.shadow.normalBias=.02;flashSpot.shadow.radius=2;
}
function torchCookie(){                            // reflector rings, hot centre, a smudge on the lens
  const [c,x]=_cv(256),im=x.createImageData(256,256),r=mulberry32(5);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const u=(i-127.5)/127.5,v=(j-127.5)/127.5,d=Math.hypot(u*1.02,v),a=Math.atan2(v,u);
    let k=.34+.62*Math.exp(-d*d*7)+.10*Math.exp(-(((d-.62)/.05)**2))+.05*Math.sin(d*34+Math.sin(a*3)*.8)*Math.exp(-d*1.4);k*=1-.22*Math.exp(-(((u+.28)/.16)**2+((v-.2)/.09)**2));k*=Math.max(0,Math.min(1,(1-d)*5));
    const o=(i+j*256)*4;im.data[o]=k*255;im.data[o+1]=k*250;im.data[o+2]=k*(236-26*d);im.data[o+3]=255}
  x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.dispose=()=>{};return t}
// capture what the floor actually looks like and reflect that
function captureEnv(){
  const r=renderer;if(direct()){scene.environment=(studioScene(),studio.scene.environment);U.volM.value.z=.35;return}
  if(!Night.cube){envBlack();Night.cube=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});Night.cubeCam=new THREE.CubeCamera(.3,70,Night.cube);}
  let best=null;for(let i=0;i<220;i++){const a=i*2.399963,q=Math.sqrt(i)*1.1,x=44+Math.cos(a)*q|0,z=38+Math.sin(a)*q|0;if(x<3||z<3||x>84||z>60)continue;let open=0;for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)open+=!cellBlocked(x+u,z+v);if(!best||open>best[0])best=[open,x,z];if(open===25)break}
  const [px,pz]=cellToWorld(best[1],best[2]),old=scene.environment,tm=r.toneMapping,hid=[VM.group,...enemies.map(e=>e.mesh)].filter(o=>o&&o.visible);
  hid.forEach(o=>o.visible=false);r.toneMapping=THREE.NoToneMapping;scene.environment=envBlack();const fi=flashSpot.intensity,sa=r.shadowMap.autoUpdate;flashSpot.intensity=0;r.shadowMap.autoUpdate=false;
  Night.cubeCam.position.set(px,1.7,pz);Night.cubeCam.update(r,scene);const rt=Night.pmrem.fromCubemap(Night.cube.texture);
  scene.environment=rt.texture;if(Night.envRT)Night.envRT.dispose();Night.envRT=rt;r.toneMapping=tm;flashSpot.intensity=fi;r.shadowMap.autoUpdate=sa;hid.forEach(o=>o.visible=true);
  U.volM.value.z=1/Math.max(.04,volSample(px,pz));
}
// ---- picture: HDR scene > depth effects > bloom > film ------------------------
const Q={level:2,scale:1};                            // 2 full, 1 no reflections, 0 direct
let film=null;
function filmReady(){if(!film)filmInit();const v=renderer.getDrawingBufferSize(new THREE.Vector2()),w=v.x|0,h=v.y|0,n=Q.level?4:0;let T=film.T;if(!T||T.w!==w||T.h!==h||T.n!==n){if(T){for(const o of [T.main,T.ao,T.ao2,...T.down,...T.up])o.dispose();T.main.depthTexture.dispose()}T=film.T=filmTargets(w,h);T.n=n}return T}
function filmTargets(w,h){
  const hdr=(x,y,o={})=>new THREE.WebGLRenderTarget(x,y,{type:THREE.HalfFloatType,depthBuffer:false,...o});
  const main=hdr(w,h,{depthBuffer:true,samples:Q.level?4:0});main.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
  const down=[],up=[];let x=w,y=h;for(let i=0;i<6;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);down.push(hdr(x,y));if(i<5)up.push(hdr(x,y))}
  return {main,down,up,ao:hdr(w>>1,h>>1,{type:THREE.UnsignedByteType}),ao2:hdr(w>>1,h>>1,{type:THREE.UnsignedByteType}),w,h};
}
function filmInit(){
  const vert='varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(u,f)=>{const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:'varying vec2 st;\n'+f,depthTest:false,depthWrite:false,toneMapped:false});m.onBeforeCompile=()=>{};return m};
  const t=()=>({value:null}),v2=()=>({value:new THREE.Vector2()}),cam={P:{value:new THREE.Matrix4()},iP:{value:new THREE.Matrix4()},V:{value:new THREE.Matrix4()}};
  const view=`uniform sampler2D dT;uniform mat4 P,iP,V;vec3 vp(vec2 u){vec4 p=iP*vec4(vec3(u,texture2D(dT,u).r)*2.-1.,1.);return p.xyz/p.w;}`;
  const post=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;post.add(quad);
  film={post,quad,cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),camU:cam,
    down:mk({t:t(),px:v2(),first:{value:0}},`uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=texture2D(t,st+o*px).rgb;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);c=clamp(c,0.,48.);if(first>.5)c/=1.+max(c.r,max(c.g,c.b))*.06;return c;}
      void main(){vec3 c=s(vec2(0.))*.125+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125+(s(vec2(0.,-2.))+s(vec2(0.,2.))+s(vec2(2.,0.))+s(vec2(-2.,0.)))*.0625+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125;gl_FragColor=vec4(c,1.);}`),
    up:mk({a:t(),b:t(),px:v2(),k:{value:.6}},`uniform sampler2D a,b;uniform vec2 px;uniform float k;vec3 s(vec2 o){return texture2D(b,st+o*px).rgb;}
      void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.,0.))+s(vec2(1.,0.))+s(vec2(0.,-1.))+s(vec2(0.,1.)))*.125+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.0625;gl_FragColor=vec4(mix(texture2D(a,st).rgb,c,k),1.);}`),
    ao:mk({dT:t(),...cam,px:v2()},view+`uniform vec2 px;void main(){vec3 p=vp(st);if(p.z<-45.){gl_FragColor=vec4(1.);return;}
      vec3 a=vp(st+vec2(px.x,0.))-p,b=p-vp(st-vec2(px.x,0.)),c=vp(st+vec2(0.,px.y))-p,d=p-vp(st-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float r=.55,o=0.,ph=(mod(gl_FragCoord.x,4.)*4.+mod(gl_FragCoord.y,4.)+mod(gl_FragCoord.x*gl_FragCoord.y,4.)*.25)*.39269908;
      for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,an=ph+float(i)*2.39996;vec2 off=vec2(cos(an),sin(an))*sqrt(f)*r*P[0][0]*.5/max(.35,-p.z);off.y*=P[1][1]/P[0][0];vec3 q=vp(st+off)-p;float l2=dot(q,q);o+=max(0.,dot(q,n)-.02*-p.z*.2)/(l2+.012)*smoothstep(r*r,0.,l2);}
      gl_FragColor=vec4(clamp(1.-o*.082,0.,1.));}`),
    blur:mk({t:t(),dT:t(),px:v2(),...cam},view+`uniform sampler2D t;uniform vec2 px;void main(){float z=vp(st).z,s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 u=st+(vec2(float(i),float(j))+.5)*px;float k=exp(-abs(vp(u).z-z)*7.);s+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(s/max(w,.001));}`),
    out:mk({cT:t(),bT:t(),b0:t(),b1:t(),b2:t(),b3:t(),aT:t(),dT:t(),...cam,px:v2(),expo:{value:1},time:{value:0},ssr:{value:1},fx:{value:1},noiseT:U.noiseT,tintLo:{value:new THREE.Color(1,1,1)},tintHi:{value:new THREE.Color(1,1,1)},grade:{value:new THREE.Vector4(1.04,1,.5,1)}},view+`
      uniform sampler2D cT,bT,b0,b1,b2,b3,aT,noiseT;uniform vec2 px;uniform float expo,time,ssr,fx;
      vec3 ok(vec3 c){return any(isnan(c))||any(isinf(c))?vec3(0.):c;}
uniform vec3 tintLo,tintHi;uniform vec4 grade;
      float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec2 q=st-.5;vec4 c4=texture2D(cT,st);vec3 c=ok(c4.rgb);float ca=dot(q,q)*.0032;c.r=mix(c.r,texture2D(cT,st+q*ca).r,.8);c.b=mix(c.b,texture2D(cT,st-q*ca).b,.8);
        c=ok(c);c*=mix(1.,texture2D(aT,st).r,.92*fx);
        if(ssr>.5&&c4.a<.93){ vec3 p=vp(st);bool water=c4.a<.03;float ro=water?.03:(c4.a-.05)/.94;
          vec3 wp=(vec4(p,0.)*V).xyz;vec3 up=vec3(0.,1.,0.);vec2 j=(vec2(ign(gl_FragCoord.xy),ign(gl_FragCoord.yx+31.7))-.5);
          if(water){vec2 k=(wp.xz)*.21;up.xz+=(texture2D(noiseT,k+time*.021).rg+texture2D(noiseT,k*1.7-time*.027).gr-1.)*.055;}
          up.xz+=j*ro*ro*.22;up=normalize(up);vec3 n=normalize((V*vec4(up,0.)).xyz),v=normalize(p),r=reflect(v,n);
          float fr=(water?.03:.045)+(1.-(water?.03:.045))*pow(1.-max(0.,-dot(v,n)),water?4.:5.);fr*=(1.-ro)*(1.-ro);
          if(fr>.004){float hit=-1.;vec2 hu;
            float L=40.;if(p.z+r.z*L>-.12)L=(-.12-p.z)/r.z;vec3 e3=p+r*L;vec4 h0=P*vec4(p,1.),h1=P*vec4(e3,1.);vec2 a=h0.xy/h0.w*.5+.5,b=h1.xy/h1.w*.5+.5,dd=b-a;float i0=1./p.z,i1=1./e3.z;
            float m=1.;vec2 lim=mix((vec2(0.)-a)/dd,(vec2(1.)-a)/dd,step(0.,dd));m=min(1.,max(.0,min(lim.x,lim.y)));
            float jt=ign(gl_FragCoord.xy+7.),ps=0.,sp=-999.;
            for(int i=0;i<48;i++){float s=m*pow((float(i)+.35+jt*.65)/48.,1.25);vec2 u=a+dd*s;float rz=1./mix(i0,i1,s),sz=vp(u).z,g=sz-rz;
              if(g>.015-rz*.0015&&g<.3-rz*.075){float lo=ps,hi=s;for(int k=0;k<7;k++){float md=(lo+hi)*.5;vec2 q2=a+dd*md;if(vp(q2).z>1./mix(i0,i1,md))hi=md;else lo=md;}hu=a+dd*hi;float zr=1./mix(i0,i1,hi);if(vp(hu).z-zr<.05-zr*.012){hit=length(e3-p)*hi*i1/mix(i0,i1,hi);break;}}
              else if(sp-rz>.0&&sp-rz<.4-rz*.12){float q2=(1./sp-i0)/(i1-i0);vec2 uq=a+dd*q2;vec3 w=vp(uq);if(q2>=ps-.02&&abs(w.z-sp)<.05-sp*.02&&dot(w-p,n)>.2){hu=uq;hit=length(e3-p)*q2*i1/mix(i0,i1,q2);break;}}
              sp=sz;ps=s;}
            if(hit>0.){float bl=clamp(ro*3.4*(1.-exp(-hit*.3))*4.2,0.,4.);vec3 g=bl<1.?mix(texture2D(cT,hu).rgb,texture2D(b0,hu).rgb,bl):bl<2.?mix(texture2D(b0,hu).rgb,texture2D(b1,hu).rgb,bl-1.):bl<3.?mix(texture2D(b1,hu).rgb,texture2D(b2,hu).rgb,bl-2.):mix(texture2D(b2,hu).rgb,texture2D(b3,hu).rgb,bl-3.);
              vec2 e=smoothstep(vec2(0.),vec2(.09),hu)*smoothstep(vec2(0.),vec2(.05,.03),1.-hu);c=mix(c,min(ok(g),vec3(14.)),fr*e.x*e.y);}}}
        c=mix(c,ok(texture2D(bT,st).rgb),.055*fx);
        c*=expo*(1.-dot(q,q)*.95);c=aces(c);
        float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,grade.x);c*=mix(tintLo,tintHi,smoothstep(0.,.75,l));c=pow(max(c,0.),vec3(1./2.2));
        vec3 g3=fract(vec3(gl_FragCoord.xyx+fract(time*7.13)*619.)*.1031);g3+=dot(g3,g3.yzx+33.33);float g1=fract((g3.x+g3.y)*g3.z);g3=fract(vec3(gl_FragCoord.yxy+fract(time*3.71)*877.)*.1131);g3+=dot(g3,g3.yzx+33.33);c+=(g1+fract((g3.x+g3.y)*g3.z)-1.)*.026*(1.-l*.6);
        gl_FragColor=vec4(c,1.);}`)};
}
function filmPass(m,target,set){for(const k in set)if(m.uniforms[k])m.uniforms[k].value=set[k];film.quad.material=m;renderer.setRenderTarget(target);renderer.render(film.post,film.cam)}
function picture(){
  if(Night.envDirty&&--Night.envDirty===0)captureEnv();
  const seen=volSample(player.x,player.z),want=clamp(1.0/Math.pow(Math.max(.05,seen),.55),.66,2.6);Vol.expo=Vol.expo?Vol.expo+(want-Vol.expo)*.045:want;
  flashSpot.intensity=player.flashlight?2.5*Math.min(1,1.3/Vol.expo):0;U.fogLit.value+=((Vol.outdoor?1:clamp(seen*.8,.03,1.1))-U.fogLit.value)*.08;
  if(direct()){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=Vol.expo*1.1;renderer.render(scene,camera);return}
  renderer.toneMapping=THREE.NoToneMapping;
  const T=filmReady(),fx=Q.level>0;
  renderer.setRenderTarget(T.main);renderer.render(scene,camera);
  const C=film.camU;C.P.value.copy(camera.projectionMatrix);C.iP.value.copy(camera.projectionMatrixInverse);C.V.value.copy(camera.matrixWorldInverse);
  const px=(t,k=1)=>new THREE.Vector2(k/t.width,k/t.height),D=T.main.depthTexture;
  if(fx){filmPass(film.ao,T.ao,{dT:D,px:px(T.main)});filmPass(film.blur,T.ao2,{t:T.ao.texture,dT:D,px:px(T.ao)});
  let src=T.main;for(const [i,d] of T.down.entries()){filmPass(film.down,d,{t:src.texture,px:px(src),first:i?0:1});src=d}
  for(let i=4;i>=0;i--){const lo=i===4?T.down[5]:T.up[i+1];filmPass(film.up,T.up[i],{a:T.down[i].texture,b:lo.texture,px:px(lo),k:.62})}}
  filmPass(film.out,null,{cT:T.main.texture,bT:T.up[0].texture,b0:T.down[0].texture,b1:T.down[1].texture,b2:T.down[2].texture,b3:T.down[3].texture,aT:T.ao2.texture,dT:D,px:px(T.main),expo:Vol.expo,time:game.time%97,ssr:Q.level>1?1:0,fx:fx?1:0});
}
// ---- what every floor is built from --------------------------------------------
// f floor, w wall, c ceiling, trim colours; numbers after ids are metres per repeat
const BUILD={
  RETAIL:{f:['vct',1.83,{rough:.78,refl:1}],w:['paintbrick',3.1,{tint:0xf3f1ea,band:[[0,1.25,0x24507e,.45],[1.25,1.36,0xe0a427,.4]]}],c:['deck',2.6,{tint:0xd9dcdc}]},
  ARMORY:{f:['polished',3,{tint:0x9a9284,refl:1}],w:['osb',2.4,{tint:0xc9b08c,band:[[0,1.1,0x33362b,.7]]}],c:['deck',2.6,{tint:0x3b3e3c}]},
  BACKROOMS:{f:['concrete',4,{refl:1,wet:.38,free:1}],w:['concwall',3.4,{grime:1,band:[[0,1.5,0x3f5a49,.55]]}],c:['deck',2.6,{tint:0x575d5a,grime:1}]},
  COLD:{f:['polished',3.4,{tint:0xc6d2d8,refl:1,rough:.7}],w:['deck',2.2,{tint:0xe7eef0,grime:.35}],c:['deck',2.6,{tint:0xaebbc0}]},
  YELLOW_HALL:{f:['carpetold',2.6,{wet:0,grime:.8}],w:['wallpaper',2.3,{grime:.7}],c:['dropceil',1.22,{tint:0xf0e2b4,grime:.8}]},
  EMPLOYEE_MAZE:{f:['vctworn',1.83,{refl:1,rough:.9}],w:['plaster',3,{band:[[0,1.2,0x35597d,.5],[1.2,1.26,0x1d2c3a,.4]],grime:.8}],c:['dropceil',1.22,{}]},
  SEASONAL:{f:['vctworn',1.83,{refl:1,tint:0xb9a79b}],w:['plasterold',3.2,{tint:0xa66f62,grime:1,band:[[0,1.3,0x2c4635,.6]]}],c:['deck',2.6,{tint:0x40322f}]},
  WRONG:{f:['vct',1.83,{rough:.55,refl:1,tint:0xffeae2}],w:['plaster',3,{tint:0xffe4da,grime:.15,band:[[0,1.25,0xc58f82,.4]]}],c:['deck',2.6,{tint:0xf1dcd5}]},
  CHECKOUTS:{f:['vct',1.83,{refl:1}],w:['paintbrick',3.1,{tint:0xe4efe9,band:[[0,1.25,0x2f6d62,.45]]}],c:['deck',2.6,{tint:0xc4cfca}]},
  FLOODED:{f:['concrete',4,{free:1,refl:1,tint:0x8a9488}],w:['peelgreen',3.6,{grime:1}],c:['corrugated',2.4,{tint:0x6a746c,grime:1}]},
  BACKWATER:{f:['pool',2.4,{refl:1}],w:['pool',2.4,{grime:.45}],c:['pool',2.4,{grime:.2}],trim:0xbfd6d4},
  LV000:{f:['carpet',2,{grime:.6}],w:['plaster',3,{tint:0xe5d9bf,grime:.5}],c:['dropceil',1.22,{}],trim:0x4a4238},
  LV020:{f:['slab',2.4,{wet:.68,refl:1,tint:0xb8b4a8,grime:1}],w:['subway',2.7,{grime:1.5}],c:['mould',5,{tint:0x84887a,grime:1}],trim:0x23302b},
  LV100:{f:['stone',3.2,{wet:.45,refl:1,grime:.9}],w:['redbrick',2.6,{grime:.8}],c:['deck',2.6,{}]},
  HYPER:{f:['marble',3.2,{refl:1,rough:.6,tint:0xe9ebef,grime:.1}],w:['plaster',3,{grime:.1}],c:['dropceil',1.22,{grime:.1}]},
  LV234:{f:['checker',2.8,{refl:1,rough:.7}],w:['steelblue',3,{tint:0x9fb0ba}],c:['deck',2.6,{tint:0x3a444b}]},
  LV666:{f:['burnt',3.6,{free:1,refl:1,wet:.2}],w:['peel',3.4,{tint:0xb98d80,grime:1.3}],c:['mould',5,{tint:0x5c4a44,grime:1}]},
  LV12245:{f:['polished',3.4,{refl:1,tint:0xb5afa2}],w:['factory',3,{tint:0xc8bda8,grime:.9}],c:['corrugated',2.4,{tint:0x9a958a}]},
  LV2000:{f:['carpet',2,{grime:1}],w:['plasterold',3.2,{tint:0xa9c2c9,grime:1.1}],c:['dropceil',1.22,{tint:0xbfd0d2,grime:1.2}]},
  LV404:{f:['rubber',2,{refl:1,rough:1.1}],w:['concwall',3.4,{tint:0x77727f,grime:1}],c:['mould',5,{tint:0x2a2930}]},
  LV011:{f:['polished',3.4,{tint:0xdbe9f0,refl:1,rough:.6}],w:['container',2.4,{tint:0xe2eef3,grime:.3}],c:['deck',2.6,{tint:0xc9d8de}]},
  LV045:{f:['plate',2,{refl:1,wet:.35}],w:['redbrick',2.6,{grime:1.4,tint:0xb79a8c}],c:['corrugated',2.4,{tint:0x54443c,grime:1}]},
  LV090:{f:['rubber',2,{refl:1,rough:.42,tint:0x9a92b4}],w:['steelblue',3,{tint:0x8e7fb0}],c:['deck',2.6,{tint:0x1c1826}]},
  LV222:{f:['vctworn',1.83,{refl:1,tint:0xd9b7a9}],w:['paintbrick',3.1,{tint:0xc4978a,grime:1,band:[[0,1.25,0x6d2c24,.5]]}],c:['deck',2.6,{tint:0x6d5650}]},
  LV333:{f:['plankold',2.6,{refl:1,grime:.8}],w:['ply',2.4,{tint:0xa98e6d,grime:1}],c:['dropceil',1.22,{tint:0x9a8b75,grime:1.2}]},
  LV515:{f:['concrete',4,{free:1,refl:1}],w:['container',2.4,{tint:0x6f8f7e,grime:1.3}],c:['corrugated',2.4,{tint:0x5c6a62,grime:1}]},
  LV777:{f:['parquet',2.6,{refl:1}],w:['plaster',3,{tint:0xe8cfa6,grime:.35,band:[[0,1.15,0x5a3a22,.5]]}],c:['dropceil',1.22,{tint:0xfff0d6,grime:.4}],trim:0x4b2f1b},
  LV808:{f:['burnt',3.6,{free:1,refl:1}],w:['factory',3,{grime:1.1,tint:0xa3b0a6}],c:['corrugated',2.4,{tint:0x5b6662,grime:1}]},
  LV999:{f:['marble',3.2,{refl:1,tint:0xf0cf8e}],w:['plaster',3,{tint:0xf0cb82,grime:.25,band:[[0,1.15,0x6f4a1f,.4]]}],c:['dropceil',1.22,{tint:0xffe3a8,grime:.2}],trim:0x7a5420},
  LVAPO0:{f:['marble',3.4,{refl:1,tint:0xf3d9a4}],w:['marble',3.4,{}],c:['deck',2.6,{}]},
  LVAPO:{f:['asphalt',4,{refl:1,wet:.5,grime:.7,free:1}],w:['redbrick',2.6,{grime:1.2}],c:['deck',2.6,{}]},
  NEZER:{f:['polished',3.2,{tint:0x8f959b,refl:1,rough:.85}],w:['concwall',3.4,{tint:0xbfc5ca,grime:.8,band:[[0,1.16,0x262a33,.5],[1.16,1.22,0x7a55d8,.4]]}],c:['dropceil',1.22,{tint:0xc9d0d6,grime:.7}],trim:0x15181c},
  SCORCH:{f:['sand',4.5,{free:1,tint:0xd6a071}],w:['stone',3.2,{}],c:['deck',2.6,{}]}};
function shellMat(k){const [id,m,o]=(BUILD[game.biome]||BUILD.RETAIL)[k];return surf(id,{m,...o})}
function finishWalls(){
  // exposed wall faces only, plus skirting and a bump rail
  const out=['SCORCH','LVAPO','LVAPO0','HYPER'].includes(game.biome),mat=shellMat('w'),v=[],nn=[],ix=[],base=instances(),B=BUILD[game.biome]||BUILD.RETAIL,trim=coat(B.trim??0x23282b,.55,.1);
  for(let cx=0;cx<GRID_W;cx++)for(let cz=0;cz<GRID_D;cz++){
    if(out&&(cx===0||cz===0||cx===87||cz===63))continue;
    if(grid[gi(cx,cz)]!==G_WALL||armoryInfo&&cx===armoryInfo.cellX&&cz===armoryInfo.cellZ)continue;
    for(const [x,z] of [[-1,0],[1,0],[0,-1],[0,1]]){
      if(cx+x<0||cz+z<0||cx+x>=GRID_W||cz+z>=GRID_D||grid[gi(cx+x,cz+z)]===G_WALL)continue;
      let [a,b]=cellToWorld(cx,cz);a+=x*.5;b+=z*.5;const s=v.length/3;
      for(const [f,h] of [[-.5,0],[.5,0],[.5,5],[-.5,5]]){v.push(a+f*z,h,b-f*x);nn.push(x,0,z)}
      ix.push(s,s+1,s+2,s,s+2,s+3);
      base.put('kick',cubeUnit,trim,a+x*.012,.07,b+z*.012,x?.03:1.005,.14,z?.03:1.005);
    }}
  const g=geo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setIndex(ix);
  const m=part(world,g,mat);m.receiveShadow=true;m.name='walls';base.finish();
}
