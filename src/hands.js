// ============================== FIRST PERSON HANDS ============================
// Posed offline from a real hand skeleton (tools/hands.py). Frame: y runs along whatever
// is being held, toward the thumb; z points back to the elbow; the bar passes through 0.
const Hand={geo:{},mat:null};
function handMats(){
  if(Hand.mat)return Hand.mat;
  const tex=(s,rep)=>{const t=new THREE.Texture(),im=new Image();t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.dispose=()=>{};t.ready=new Promise(ok=>{im.onload=()=>{t.image=im;t.needsUpdate=true;ok()};im.onerror=()=>ok(console.error('hand'))});im.src='data:image/avif;base64,'+s;surfTex['hand'+Object.keys(surfTex).length]=t;return t};
  const mk=(c,t,o={})=>{const nt=tex(t),m=new THREE.MeshStandardMaterial({map:tex(c),normalMap:nt,roughnessMap:nt,roughness:1,metalness:0,envMapIntensity:.8,...o});m.defines={...m.defines,SCANNED:1};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(texture2D(roughnessMap,vUv).b,.06,1.);')};m.customProgramCacheKey=()=>'prop';fixedAssets.add(m);return m};
  const knit=new THREE.MeshStandardMaterial({color:0x1b1d20,roughness:.94});knit.defines={...knit.defines,SCANNED:1};fixedAssets.add(knit);
  return Hand.mat=[mk(HANDS.gc,HANDS.gt),knit,mk(HANDS.sc,HANDS.st,{side:THREE.DoubleSide,color:0xd8dce4})];
}
function handGeo(pose){
  if(Hand.geo[pose])return Hand.geo[pose];const P=HANDS.poses[pose],e=HANDS.e;
  return Hand.geo[pose]=[['v','n','g',8192],['cv','cn','c',4096],['sv','sn','s',4096]].map(([v,n,k,q])=>{const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(fromB64(P[v],Int16Array),a=>a/32767*e),3));g.setAttribute('normal',new THREE.BufferAttribute(fromB64(P[n],Int8Array),3,true));
    g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(fromB64(HANDS[k].u,Int16Array),a=>a/q),2));g.setIndex(new THREE.BufferAttribute(fromB64(HANDS[k].i,Uint16Array),1));g.dispose=()=>{};return g});
}
// up: direction the thumb side of the held bar points. back: where the elbow is. left hands are mirrored.
function gripHand(parent,pose,at,up,back,{left=false,s=1.35}={}){
  const o=joint(parent,...at);o.name='sleeves';const m=handMats();
  const y=V3(...up).normalize(),z=V3(...back);z.addScaledVector(y,-z.dot(y)).normalize();const x=new THREE.Vector3().crossVectors(y,z);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));o.scale.set(left?-s:s,s,s);
  handGeo(pose).forEach((g,i)=>{const k=new THREE.Mesh(g,m[i]);k.receiveShadow=true;k.frustumCulled=false;o.add(k)});return o;
}
