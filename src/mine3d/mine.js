import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

// The model is authored in Blender axes (x east, y north, z up). v() converts to three's y-up.
const v=(x,y,z)=>new THREE.Vector3(x,z,-y);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,f)=>a+(b-a)*f;
const root=document.querySelector('.mine');
if(root)start().catch(e=>{console.warn('3D mine unavailable:',e.message);root.classList.add('off')});

async function start(){
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,small=matchMedia('(max-width:760px)').matches;
const canvas=root.querySelector('canvas'),$=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NeutralToneMapping;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.5,5000);
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),base=root.dataset.base||'mine/';
const [gltf,D]=await Promise.all([loader.loadAsync(base+'mine.glb'),fetch(base+'mine.json').then(r=>{if(!r.ok)throw Error('data '+r.status);return r.json()})]);

const gb=new THREE.Box3().setFromObject(gltf.scene.getObjectByName('ground')),E3=[-gb.min.x,gb.max.x,Math.min(-gb.min.z,gb.max.z)].map(x=>x.toFixed(1));
const farc=(()=>{const g=gltf.scene.children.find(o=>o.name.startsWith('far')),a=[];g.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position,c=o.geometry.attributes.color,w=new THREE.Vector3();g.updateWorldMatrix(true,true);for(let i=0;i<p.count;i++){w.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(Math.abs(w.x-100)<330&&Math.abs(w.z)<230)a.push(c.getX(i))}}});const m=.25*a.reduce((x,y)=>x+y,0)/(a.length||1);return`vec3(${m.toFixed(3)})`})();
// ---- look: black, grey and white. Only the ore has colour.
const C=(r,g,b)=>new THREE.Color().setRGB(r,g,b),std=(c,rough=.7,metal=0,emit=0)=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});if(emit){m.emissive=c.clone();m.emissiveIntensity=emit}return m};
const M={white:std(C(.036,.037,.04),.35),yel:std(C(.80,.80,.78),.45),teal:std(C(.05,.052,.055),.5),dark:std(C(.012,.012,.013),.6),rub:std(C(.018,.018,.018),.9),steel:std(C(.2,.2,.21),.45,.5),conc:std(C(.3,.3,.3),.9),
 ore:std(C(.40,.045,.018),.92),oreA:std(C(.40,.10,.048),.92),oreB:std(C(.40,.045,.018),.92),oreC:std(C(.17,.02,.013),.92),lamp:std(C(1,.97,.92),.5,0,3),glow:std(C(1,.97,.92),.5,0,2.2),cyan:std(C(1,.97,.92),.5,0,2.2),win:std(C(.10,.11,.12),.15,0,0),
 red:std(C(.8,.05,.015),.5,0,1.1),green:std(C(1,1,1),.5,0,3),tree:std(C(.07,.075,.068),1),ground:std(C(.60,.59,.58),.97),far:std(C(.42,.42,.42),1)};
const noise=`
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.1)*.27${small?'*1.85':'+n3(p*4.3)*.15+n3(p*9.1)*.08'};}`;
function earthy(m,scale,bump,vary){m.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'+noise).replace('#include <color_fragment>',`#include <color_fragment>
 float nz=fb(vW*${scale.toFixed(2)});diffuseColor.rgb*=1.+(nz-.5)*${vary.toFixed(2)};`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float fade=exp(-length(vViewPosition)*.007);vec3 q=vW*${scale.toFixed(2)};float e=.07,c0=fb(q);vec3 g=vec3(fb(q+vec3(e,0,0))-c0,fb(q+vec3(0,e,0))-c0,fb(q+vec3(0,0,e))-c0)/e;vec3 wn=inverseTransformDirection(normal,viewMatrix);g-=dot(g,wn)*wn;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*${bump.toFixed(2)}*fade);}`)}}
earthy(M.ground,.85,.75,.75);earthy(M.white,.9,.05,.55);earthy(M.steel,.9,.05,.5);earthy(M.conc,.7,.15,.5);for(const k of ['ore','oreA','oreB','oreC'])earthy(M[k],1.5,.8,1.1);
M.tree.side=THREE.DoubleSide;M.tree.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*(sin(position.x*9.+position.y*7.)*.06);vW=(instanceMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'+noise).replace('#include <color_fragment>',`#include <color_fragment>
 {float d=length(vViewPosition),k=d<140.?2.6:.9,l=n3(vW*k)*.6+n3(vW*k*2.3)*.4;if(l<.42)discard;diffuseColor.rgb*=.35+1.5*(l-.3)*(gl_FrontFacing?1.:.4);}`)};
{const f=M.ground.onBeforeCompile;M.ground.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n{float ed=min(min(vW.x+EX0,EX1-vW.x),EZ-abs(vW.z));diffuseColor.rgb=mix(FARC,diffuseColor.rgb,smoothstep(0.,70.,ed+(nz-.5)*30.));}'.replace('FARC',farc).replace('EX0',E3[0]).replace('EX1',E3[1]).replace('EZ',E3[2]))}}
const withCol={};for(const k in M)withCol[k]=null;
const matFor=(name,hasCol)=>{const b=M[name]||M.dark;if(!hasCol)return b;if(!withCol[name]){const c=b.clone();c.onBeforeCompile=b.onBeforeCompile;c.customProgramCacheKey=()=>name+'vc';c.vertexColors=true;withCol[name]=c}return withCol[name]};
for(const k of ['ground','white','steel','conc','ore','oreA','oreB','oreC'])M[k].customProgramCacheKey=()=>k;
const N={};gltf.scene.traverse(o=>{if(o.name)N[o.name]=o;if(o.isMesh){o.material=matFor(o.material.name,!!o.geometry.attributes.color);o.castShadow=!/^(far|ground)/.test(o.name);o.receiveShadow=true}});
const world=new THREE.Group();scene.add(world);
const ground=N.ground,far=gltf.scene.children.find(o=>o.name.startsWith('far'));
world.add(ground,far,N.static);

// ---- instanced trees and rocks
const plain=o=>{o.updateMatrix();const g=o.geometry.clone();for(const k of ['position','normal']){const a=g.attributes[k],f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){f[i*3]=a.getX(i);f[i*3+1]=a.getY(i);f[i*3+2]=a.getZ(i)}g.setAttribute(k,new THREE.BufferAttribute(f,3))}return g.applyMatrix4(o.matrix)};
const dm=new THREE.Object3D();
function scatter(rows,pre,mat,place){for(let k=0;k<5;k++){const L=rows.filter(r=>r[0]===k),I=new THREE.InstancedMesh(plain(N[pre+k]),mat,L.length);L.forEach((r,i)=>{place(r);dm.updateMatrix();I.setMatrixAt(i,dm.matrix)});I.castShadow=I.receiveShadow=true;world.add(I)}}
scatter(small?D.trees.filter((_,i)=>i%2):D.trees,'tree',M.tree,r=>{dm.position.copy(v(r[1],r[2],r[3]));dm.scale.set(r[4],r[5],r[4]);dm.rotation.set(0,r[6],0)});
scatter(D.rocks,'rock',M.ore,r=>{dm.position.copy(v(r[1],r[2],r[3]));dm.scale.set(r[4],r[6],r[5]);dm.rotation.set(r[7],r[9],r[8])});

// ---- sky, sun, fog
const sky=new THREE.Mesh(new THREE.SphereGeometry(4000,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:C(.62,.63,.64)},b:{value:C(.34,.37,.41)}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(0.,.55,p.y)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));scene.add(sky);
scene.fog=new THREE.FogExp2(C(.6,.61,.62),.00115);
{const es=new THREE.Scene(),e=sky.clone();es.add(e);const fl=new THREE.Mesh(new THREE.CircleGeometry(3000,24),new THREE.MeshBasicMaterial({color:C(.16,.15,.14)}));fl.rotation.x=-Math.PI/2;fl.position.y=-40;es.add(fl);const sb=new THREE.Mesh(new THREE.SphereGeometry(260,12,8),new THREE.MeshBasicMaterial({color:C(14,13,12)}));sb.position.copy(v(-.62,-.58,.55)).multiplyScalar(2200);es.add(sb);const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(es,0,1,5000).texture;pm.dispose()}
const hemi=new THREE.HemisphereLight(C(.80,.84,.9),C(.34,.33,.32),1.5),sun=new THREE.DirectionalLight(C(1,.96,.92),3.6);scene.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(small?1024:2048,small?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.18;sun.shadow.camera.near=10;sun.shadow.camera.far=700;
const SD=v(-.62,-.58,.55).normalize();
function aimSun(at,r){const c=sun.shadow.camera;if(Math.abs(c.right-r)>r*.04){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix()}const s=2*r/sun.shadow.mapSize.x*6;at=at.clone().divideScalar(s).round().multiplyScalar(s);sun.target.position.copy(at);sun.position.copy(at).addScaledVector(SD,300)}

// ---- road
const P=D.path,LEN=D.LEN,at=(s,off,rev)=>{s=clamp(s,2,LEN-4);const q=u=>{const x=clamp(u/3,0,P.length-1.001),i=Math.floor(x),f=x-i;return v(...[0,1,2].map(k=>mix(P[i][k],P[i+1][k],f)))};const a=q(s-2.2),b=q(s+2.2),p=q(s),d=b.sub(a).normalize();if(rev)d.negate();const left=new THREE.Vector3(0,1,0).cross(d).normalize();return[p.addScaledVector(left,off),d]};
// ---- trucks
const contractor=std(C(.34,.34,.34),.6),swapped=std(C(.16,.15,.145),.95);earthy(swapped,2.6,.5,.7);swapped.customProgramCacheKey=()=>'swapped';
class Truck{constructor(i){this.g=N.truck.clone(true);this.i=i;this.n={};this.g.traverse(o=>{this.n[o.name]=o});this.cab=N.cab.clone(true);this.g.add(this.cab);this.w=[0,1,2,3].map(k=>this.n['wheel'+k]);this.body=[];this.g.traverse(o=>{if(o.isMesh&&o.material===M.white)this.body.push(o)});this.load=this.n.load;this.loadMesh=[];this.load.traverse(o=>{if(o.isMesh)this.loadMesh.push(o)});this.run=0;world.add(this.g)}
 put(p,d,dist=0,tip=0){this.g.position.copy(p);this.g.rotation.set(0,Math.atan2(-d.z,d.x),Math.asin(clamp(d.y,-1,1)),'YZX');this.n.bed.rotation.z=tip;for(const w of this.w)w.rotation.z=-dist/1.25}
 fill(f){this.load.visible=f>.04;this.load.scale.y=Math.max(f,.04);this.load.position.y=-1.3*(1-f)*.6}
 drive(s,rev,full){const[p,d]=at(s,3.1,rev);this.put(p,d,rev?-s:s);this.fill(full);this.p=p;this.d=d}}
N.truck.rotation.order='YZX';const T=Array.from({length:7},(_,i)=>new Truck(i));
const beams=[];for(const t of T.slice(0,5)){const l=new THREE.SpotLight(C(1,.95,.86),0,70,.5,.7,1.2);l.position.set(5,2.4,0);l.target.position.set(24,-1,0);t.g.add(l,l.target);beams.push(l)}
// ---- digger, gate, train, drone, belt
const dig=N.digger;world.add(dig);dig.position.copy(v(D.digger[0],D.digger[1],D.digger[2]));dig.rotation.y=D.digger[3];
const pose=(sw,b,k,u,full)=>{N.dh.rotation.y=sw;N.db.rotation.z=-b;N.dk.rotation.z=-k;N.du.rotation.z=-u;N.dore.visible=full>.05;N.dore.scale.setScalar(Math.max(full,.05))};
const arm=N.arm;world.add(arm,N.sigR,N.sigG,N.train,N.drone);arm.position.copy(v(...D.arm));N.train.position.copy(v(D.rail,0,.4));N.drone.scale.setScalar(2.2);
const[A,B]=D.belt.map(p=>v(...p)),[GX,GY]=D.gate,CX=D.cx,AN=v(...D.an);
const rockG=plain(N.rock2),belt=new THREE.InstancedMesh(rockG,M.ore,small?90:170),fall=new THREE.InstancedMesh(rockG,M.ore,80),rnd=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)};
belt.frustumCulled=fall.frustumCulled=false;belt.castShadow=fall.castShadow=true;world.add(belt,fall);
const nightLights=[[CX+2,20,13],[GX-3,GY-16,12],[-15,8,-19],[CX+61,20,30]].map(p=>{const l=new THREE.PointLight(C(1,.9,.76),0,95,1.5);l.position.copy(v(...p));world.add(l);return l});

const DN=small?90:170,dust=new THREE.Points(new THREE.BufferGeometry(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:C(.5,.48,.46)},h:{value:800}},vertexShader:'attribute vec2 k;varying float o;uniform float h;void main(){o=k.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(k.x*h/max(-m.z,1.),h*.6);o*=smoothstep(4.,14.,-m.z);}',fragmentShader:'uniform vec3 c;varying float o;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,o*pow(max(0.,1.-r),1.6));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
dust.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(DN*3),3));dust.geometry.setAttribute('k',new THREE.BufferAttribute(new Float32Array(DN*2),2));dust.frustumCulled=false;world.add(dust);let di=0;
const puff=(p,r,o)=>{if(di<DN){dust.geometry.attributes.position.setXYZ(di,p.x,p.y,p.z);dust.geometry.attributes.k.setXY(di++,r,o)}};
function dusty(t){di=0;const per=Math.floor((DN-20)/4);for(const q of T.slice(1,5))for(let j=0;j<per;j++){const a=((j/per+t*.16)%1),id=Math.floor(j/per+t*.16)*per+j,s=3+a*26;puff(q.p.clone().addScaledVector(q.d,-s).add(new THREE.Vector3((rnd(id)-.5)*(3+a*4),.5+a*3.2*rnd(id+5),(rnd(id+2)-.5)*(3+a*4))),3+a*8,.16*Math.sin(Math.PI*Math.min(1,a+.12))*(1-a))}
 const k=t%17;for(let j=0;j<20;j++){const a=(k-1.6-j*.12)/3.5;if(a>0&&a<1)puff(v(CX+3+rnd(j)*3,33+(rnd(j+4)-.5)*6,2+a*6),3+a*7,.22*(1-a)*Math.min(1,a*6))}
 while(di<DN)puff(T[1].p,0,0);dust.geometry.attributes.position.needsUpdate=dust.geometry.attributes.k.needsUpdate=true}
// ---- state the visitor can change
const S={stage:2,swap:false,night:0,nightTo:0,view:'all',az:0,el:0,zoom:1};
function dress(){const crew=S.stage<2;for(const t of T){t.cab.visible=crew;const hired=S.stage===0;for(const m of t.body)m.material=hired?contractor:M.white}}
const key=(K,t)=>{for(let i=1;i<K.length;i++)if(t<=K[i][0]){const a=K[i-1],b=K[i],f=sm((t-a[0])/(b[0]-a[0]));return a.slice(1).map((x,j)=>mix(x,b[j+1],f))}return K.at(-1).slice(1)};
const SW=[[0,0,.02,1,.5,0],[1.2,0,.12,.7,-.2,.9],[2.3,-.1,-.62,1.2,-.5,1],[3.7,-1.87,-.65,1.25,-.5,1],[4.8,-1.9,-.65,1.2,1,0],[5.5,-1.8,-.66,1.2,.8,0],[7.5,0,.02,1,.5,0]];
let gateState={y:GY+46,hold:0,arm:0,ok:null};
function sim(t,dt){
 // 0: being loaded, three passes then a fresh truck
 const c=t%7.5,pass=Math.floor(t/7.5)%3;pose(...key(SW,c));const lp=v(-9.3,-3.4,-30),ld=new THREE.Vector3(Math.cos(.45),0,-Math.sin(.45));T[0].put(lp,ld);T[0].fill((pass+sm((c-4.1)/1))/3);
 for(let j=0;j<40;j++){const a=c-4.05-j*.018;if(a>0&&a<.62){dm.position.copy(v(-10.3+(j%7-3)*.3,-4+(j%5-2)*.33,-22.6-(j%3)*.4-8*a*a));dm.scale.setScalar(.25+rnd(j)*.35)}else dm.scale.setScalar(0);dm.rotation.set(a*5+j,j,0);dm.updateMatrix();fall.setMatrixAt(j,dm.matrix)}
 // 1-4: round trips on the haul road
 const lap=LEN-95,sp=7.5;[0,.5].forEach((o,i)=>{T[1+i].drive(50+(t*sp+o*lap+60)%lap,false,1)});[.25,.75].forEach((o,i)=>{T[3+i].drive(LEN-45-(t*sp*1.15+o*lap)%lap,true,0)});
 // 5: tipping at the crusher, then out for the next load
 const k=t%17,tx=CX-5.2;let x=tx,tip=0,full=1;if(k<6){tip=.86*sm((k-.5)/2.2)*(1-sm((k-4.6)/1.4));full=1-sm((k-1.5)/1.7)}else if(k<11.5){x=tx-46*sm((k-6)/5.5);full=0}else x=tx-46*(1-sm((k-11.5)/5.3));T[5].put(v(x,33,0),new THREE.Vector3(-1,0,0),-x,tip);T[5].fill(full);
 for(let j=0;j<40;j++){const a=k-1.4-j*.045;if(a>0&&a<.75){dm.position.copy(v(CX+1.6+a*2+(j%4)*.3,33+(j%9-4)*.45,3-4.9*a*a+(j%3)*.3));dm.scale.setScalar(.25+rnd(j)*.35)}else dm.scale.setScalar(0);dm.rotation.set(a*5+j,j,0);dm.updateMatrix();fall.setMatrixAt(40+j,dm.matrix)}fall.instanceMatrix.needsUpdate=true;
 // belt
 for(let i=0;i<belt.count;i++){const f=(i/belt.count+t*.05)%1;dm.position.lerpVectors(A,B,f);dm.position.z+=(rnd(i)-.5)*.9;dm.position.y+=.15+rnd(i+9)*.25;dm.scale.setScalar(.22+rnd(i+3)*.22);dm.rotation.set(i,i*2,0);dm.updateMatrix();belt.setMatrixAt(i,dm.matrix)}belt.instanceMatrix.needsUpdate=true;
 // 6: the gate. A swapped load is held until the visitor puts the right ore back
 const G=gateState,stop=GY+6;if(calm)Object.assign(G,{y:stop,hold:2,ok:!S.swap,arm:S.swap?0:1});G.hold=Math.abs(G.y-stop)<.3?G.hold+dt:0;const pass6=G.hold>1.7&&!S.swap;if(pass6)G.ok=true;if(S.swap&&G.y>=stop-.3)G.ok=G.hold>1.2?false:null;
 if(G.y>stop+.05)G.y=Math.max(stop,G.y-Math.min(9,2+(G.y-stop)*1.1)*dt);else if(G.ok===true&&(G.arm>.85||G.y<stop-1))G.y-=Math.min(9,1.5+(stop-G.y)*.9)*dt;else if(G.y!==stop&&G.y>stop-.1)G.y=stop;
 if(G.y<GY-75){G.y=GY+52;G.ok=null}
 G.arm+=clamp((G.ok===true?1:0)-G.arm,-dt*1.1,dt*1.1);arm.rotation.z=-1.35*sm(G.arm);N.sigG.visible=G.ok===true;N.sigR.visible=!N.sigG.visible;
 T[6].put(v(GX,G.y,Math.abs(G.y-GY)<11?.32:0),new THREE.Vector3(0,0,1),-G.y);T[6].fill(1);for(const m of T[6].loadMesh)m.material=S.swap?swapped:M.ore;
 dusty(t);N.train.position.z=-((t*3.2)%13.6);N.drone.position.copy(v(30+70*Math.cos(t*.11),-70+34*Math.sin(t*.11),34+2*Math.sin(t*.7)));
}
// ---- camera: one pose per chapter
const wide=()=>clamp(1.9/cam.aspect,1.08,2.1);
const pv=a=>v(...a),pq=(a,b,f)=>pv(a).lerp(pv(b),f);
const SHOT=[
 f=>[pq([-118,-128,62],[-40,-146,52],f),pv([25,5,-14]),34],
 f=>[pq([9.5,-15.5,-25.2],[4.5,-20,-23],f),pv([-10.5,-6,-26]),38],
 f=>{const t=follow(),c=t.p,inn=new THREE.Vector3(-c.x,0,-c.z).normalize();return[c.clone().addScaledVector(t.d,19-5*f).addScaledVector(inn,14).add(new THREE.Vector3(0,7.5+2*f,0)),c.clone().add(new THREE.Vector3(0,1.5,0)),36]},
 f=>[pq([CX-13,4,10],[D.an[0]-9,D.an[1]-14,D.an[2]+5.5],sm(f*1.3-.15)),pq([CX+4,33,4.5],[D.an[0]+1,D.an[1],D.an[2]+.9],sm(f*1.3-.15)),36],
 f=>[pq([CX+105,62,22],[CX+110,6,26],f),pq([CX+58,24,4],[CX+57,-8,3],f),36],
 f=>[pq([GX-12,GY-31,3.4],[GX-15,GY-36,5.2],f),pv([GX+1,GY+2,4]),36],
 ()=>orbit()];
let fol=null;function follow(){const ok=t=>t.p&&t.sNow>70&&t.sNow<LEN-95;if(!fol||!ok(fol))fol=[T[1],T[2]].filter(ok)[0]||T[1];return fol}
const VIEW={all:[[92,-4,-8],262,-1.28,.56],pit:[[-12,-6,-26],46,-.55,.52],crusher:[[CX+16,33,7],50,-1.15,.34],stacks:[[CX+60,4,4],74,-.2,.42],gate:[[GX,GY,4],38,-2.05,.17]};
const now={c:new THREE.Vector3(92,-8,4),d:262,az:-1.28,el:.56};
function orbit(snap){const w=VIEW[S.view],k=snap?1:.06,c=pv(w[0]);now.c.lerp(c,k);now.d=mix(now.d,w[1]*S.zoom,k);now.az=mix(now.az,w[2]+S.az,k*1.6>1?1:k*1.6);now.el=mix(now.el,clamp(w[3]+S.el,.06,1.45),k*1.6>1?1:k*1.6);const r=now.d*Math.cos(now.el);return[new THREE.Vector3(now.c.x+r*Math.sin(now.az),now.c.y+now.d*Math.sin(now.el),now.c.z+r*Math.cos(now.az)),now.c.clone(),36]}
// keep the camera above the ground
const ray=new THREE.Raycaster();
// ---- scroll
const track=root,caps=$$('.cap3'),rows=$$('.rec li'),CH=SHOT.length;let prog=0,shown=-1,par=new THREE.Vector2(),parT=new THREE.Vector2();
const top=document.querySelector('.top');let hh=64;const head=()=>{hh=top?top.offsetHeight:0;root.style.setProperty('--hh',hh+'px')};
const read=()=>{const r=track.getBoundingClientRect(),h=r.height-(innerHeight-hh);return h>50?clamp((hh-r.top)/h)*CH:0};
const photo=$('.today'),hero=$('.hero3'),rec=$('.rec'),res=$('.rec .res'),play=$('.play'),bar=$('.prog i');
function ui(p){const ch=clamp(Math.floor(p),0,CH-1);
 const w=sm((p-.12)/.5);photo.style.clipPath=`inset(0 0 0 ${w*100}%)`;photo.style.visibility=w>=1?'hidden':'';$('.seam').style.left=w*100+'%';$('.seam').style.opacity=w>0&&w<1?1:0;
 hero.style.opacity=1-sm((p-.5)/.3);hero.style.visibility=p>.8?'hidden':'';hero.inert=p>.8;
 caps.forEach((c,i)=>{const d=p-(i+1),o=i+1===CH-1?sm(d/.14+.5):sm((d+.06)/.14)*(1-sm((d-.72)/.14));c.style.opacity=o;c.style.transform=`translateY(${(1-o)*(d<.4?26:-26)}px)`;c.style.visibility=o<.02?'hidden':''});
 rec.classList.toggle('on',p>1.02);const n=[1.25,2.3,3.55,4.35,5.3];rows.forEach((r,i)=>r.classList.toggle('on',p>n[i]));play.classList.toggle('on',p>CH-1);play.inert=p<=CH-1;canvas.classList.toggle('grab',p>CH-1);bar.style.transform=`scaleX(${p/CH})`;
 if(ch!==shown){if(ch===5&&shown===4&&!S.swap&&!calm){gateState.y=GY+27;gateState.ok=null;gateState.hold=0;gateState.arm=0}shown=ch}}
function result(){const G=gateState;let txt='Waiting',cls='';const late=prog>5;if(S.swap){txt=G.ok===false?'Held for a person to check':'Checking';cls=G.ok===false?'bad':''}else if(late)txt=G.ok===true?'Match. Released':'Checking';if(res.textContent!==txt)res.textContent=txt;res.className='res '+cls+((late&&(G.ok===true||S.swap))?' on':'');const g=rows[4].querySelector('b'),gt=S.swap?'Fines, not lumps':'95.2 t, lumps';if(g.textContent!==gt)g.textContent=gt;rows[4].classList.toggle('bad',S.swap)}
// ---- render loop, only while on screen
let W=0,H=0,last=0,time=21,live=false,pr=Math.min(devicePixelRatio,small?1.5:1.75),slow=0;
function size(){W=canvas.clientWidth;H=canvas.clientHeight;if(!W)return;cam.aspect=W/H;R.setPixelRatio(pr);R.setSize(W,H,false);dust.material.uniforms.h.value=H*pr*1.5}
function light(){const n=S.night;R.toneMappingExposure=mix(1.05,1.3,n);sun.intensity=mix(4.4,.5,n);sun.color.setRGB(mix(1,.55,n),mix(.96,.68,n),mix(.92,1,n));hemi.intensity=mix(.55,.5,n);scene.fog.color.setRGB(mix(.6,.022,n),mix(.61,.026,n),mix(.62,.036,n));sky.material.uniforms.a.value.copy(scene.fog.color);sky.material.uniforms.b.value.setRGB(mix(.34,.006,n),mix(.37,.008,n),mix(.41,.014,n));dust.material.uniforms.c.value.setScalar(mix(.5,.03,n));for(const l of beams)l.intensity=n*420;for(const l of nightLights)l.intensity=n*1500;M.win.emissive.setRGB(1*n,.86*n,.66*n);M.win.emissiveIntensity=2;scene.environmentIntensity=mix(.55,.05,n)}
function frame(ms){if(!live)return;requestAnimationFrame(frame);const raw=(ms-last)/1000;last=ms;tick(Math.min(raw||0,.05));
 if(raw>.045&&raw<.5)slow++;else if(slow>0)slow-=.5;if(slow>40&&pr>.9){pr=Math.max(.9,pr*.8);slow=0;size()}}
function tick(dt,snap){if(!W)return;if(!calm)time+=dt;const target=read();prog=snap||calm?target:mix(prog,target,1-Math.exp(-dt*7));if(Math.abs(prog-target)<.0005)prog=target;
 S.night=snap?S.nightTo:mix(S.night,S.nightTo,1-Math.exp(-dt*3));light();sim(time,calm?.05:dt);T[1].sNow=50+(time*7.5+60)%(LEN-95);T[2].sNow=50+(time*7.5+.5*(LEN-95)+60)%(LEN-95);
 const p=Math.min(prog,CH-.001),i=Math.floor(p),f=p-i,e=i<CH-1?sm((f-.72)/.28):0;
 let[a,b,fov]=SHOT[i](clamp(f/.9));if(e>0){const[a2,b2,f2]=SHOT[i+1](0),far_=a.distanceTo(a2);a=a.clone().lerp(a2,e);a.y+=Math.sin(Math.PI*e)*far_*.22;b=b.clone().lerp(b2,e);fov=mix(fov,f2,e)}
 par.lerp(parT,.05);const dist=a.distanceTo(b);if(i<CH-1){const right=new THREE.Vector3().subVectors(b,a).cross(cam.up).normalize();a.addScaledVector(right,par.x*dist*.035);a.y+=par.y*dist*.02}
 const k=wide();a.sub(b).multiplyScalar(k).add(b);
 if(i>0){ray.set(new THREE.Vector3(a.x,80,a.z),new THREE.Vector3(0,-1,0));ray.near=0;ray.far=200;const g=ground.visible&&Math.abs(a.x-100)<235&&Math.abs(a.z)<135?hgt(a.x,a.z):0;if(a.y<g+2)a.y=g+2}
 cam.position.copy(a);cam.fov=fov;cam.lookAt(b);
 // on wide screens the words sit left, so push the subject right
 const shift=W>900?(i===1?.01:-.055):0,up=W>900?0:.10;cam.setViewOffset(W,H,i<CH-1||1?shift*W*(i===0?.5:1):0,up*H,W,H);cam.updateProjectionMatrix();
 aimSun(b,clamp(dist*k*.95,26,210));ui(prog);result();R.render(scene,cam)}
// height lookup from the ground mesh
const hg=(()=>{const a=ground.geometry.attributes.position,w=new THREE.Vector3(),m=new Map();ground.updateWorldMatrix(true,false);for(let i=0;i<a.count;i++){w.fromBufferAttribute(a,i).applyMatrix4(ground.matrixWorld);const q=Math.round(w.x/4)+','+Math.round(w.z/4),z=m.get(q);if(z===undefined||w.y>z)m.set(q,w.y)}return m})(),hgt=(x,z)=>hg.get(Math.round(x/4)+','+Math.round(z/4))??0;

// ---- controls
const press=(g,b)=>g.forEach(x=>x.setAttribute('aria-pressed',x===b));
const st=$$('[data-stage]'),vw=$$('[data-view]');
st.forEach(b=>b.onclick=()=>{S.stage=+b.dataset.stage;press(st,b);dress();$('.say').textContent=b.dataset.say;poke()});
vw.forEach(b=>b.onclick=()=>{S.view=b.dataset.view;S.az=S.el=0;S.zoom=1;press(vw,b);poke()});
$('[data-swap]').onclick=e=>{S.swap=!S.swap;e.currentTarget.setAttribute('aria-pressed',S.swap);if(S.swap){if(gateState.y<GY+5.5){gateState.y=GY+30}gateState.ok=null;gateState.hold=0;S.view='gate';S.az=S.el=0;S.zoom=1;press(vw,vw.find(b=>b.dataset.view==='gate'))}else gateState.hold=0;e.currentTarget.textContent=S.swap?'Put the right ore back':'Swap the load';$('.say').textContent=S.swap?'The load at the gate is no longer the ore on the record. Watch the barrier.':'The load matches its record again, so the gate can open.';poke()};
$('[data-night]').onclick=e=>{S.nightTo=S.nightTo?0:1;e.currentTarget.setAttribute('aria-pressed',!!S.nightTo);poke()};
$$('[data-zoom]').forEach(b=>b.onclick=()=>{S.zoom=clamp(S.zoom*(+b.dataset.zoom),.45,1.7);poke()});
let drag=null;canvas.addEventListener('pointerdown',e=>{if(prog<CH-1)return;drag=[e.clientX,e.clientY,S.az,S.el];canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;S.az=drag[2]-(e.clientX-drag[0])*.006;S.el=clamp(drag[3]+(e.clientY-drag[1])*.004,-.5,1);poke()});
for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,()=>{drag=null});
canvas.addEventListener('keydown',e=>{const d={ArrowLeft:[-.15,0],ArrowRight:[.15,0]}[e.key];if(d&&prog>=CH-1){S.az+=d[0];e.preventDefault();poke()}});
if(!small)addEventListener('pointermove',e=>parT.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight));
// with reduced motion nothing runs on its own: draw once per scroll or press
const poke=()=>{if(calm){orbit(true);tick(0,true)}};
dress();head();
{const n=root.nextElementSibling,y=n.getBoundingClientRect().top,de=document.documentElement;de.style.overflowAnchor='none';root.classList.add('ready');const d=n.getBoundingClientRect().top-y;if(y<innerHeight*.5)scrollBy({top:d,behavior:'instant'});requestAnimationFrame(()=>{de.style.overflowAnchor=''})}
size();new ResizeObserver(()=>{head();size();if(calm||!live)tick(0,true)}).observe(canvas);tick(0,true);
if(calm)addEventListener('scroll',()=>tick(0,true),{passive:true});
else new IntersectionObserver(([e])=>{const on=e.isIntersecting&&!document.hidden;if(on&&!live){live=true;last=performance.now();requestAnimationFrame(frame)}else if(!on)live=false}).observe(root);
document.addEventListener('visibilitychange',()=>{if(document.hidden)live=false;else if(!calm&&root.offsetParent&&!live){const r=root.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight){live=true;last=performance.now();requestAnimationFrame(frame)}}});
root.mine={S,tick:(dt,snap)=>tick(dt,snap),set time(t){time=t},gate:gateState,orbit};
}
