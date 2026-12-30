import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];

/**
 * Góc học tập 3D: bốn kiểu nhà, ba buổi. Tạo xong thì trả về bộ điều khiển cho desk.js.
 * ctx: { house, time, start, onWindow, onHouse, onTime, onRadio, onUp }
 */
export async function createScene(BOOKS,ctx,anhBia){
// vài nét chữ được vẽ thẳng lên canvas nên phải chờ phông chữ, nhưng không chờ quá 2 giây
await Promise.race([Promise.all(['600','500'].map(w=>document.fonts.load(w+' 40px Mali','aếĐ'))).catch(()=>{}),new Promise(k=>setTimeout(k,2000))]);
const stage=$('#stage'),cv=$('#c'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({canvas:cv,antialias:true});// lỗi ở đây thì desk.js chuyển sang kệ sách thường
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.NeutralToneMapping;R.setPixelRatio(Math.min(devicePixelRatio,2));
const S=new T.Scene(),cam=new T.PerspectiveCamera(24,1,1,90),mem=matchMedia('(pointer:coarse)').matches;const env=()=>{const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose()};env();
const V=(x,y,z)=>new T.Vector3(x,y,z);let until=0,playing=false;let nghi=false;const wake=(s=.2)=>{until=Math.max(until,performance.now()+s*1000+80)};
// ---------- vân bề mặt
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+rnd()*(b-a);
function tex(w,h,draw,rep,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t}
const woodDraw=(base,dark)=>(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<260;i++){const y=rr(0,h),a=rr(2,14),f=rr(.6,2),p=rr(0,6);g.strokeStyle=dark;g.globalAlpha=rr(.03,.2);g.lineWidth=rr(.6,3.2);g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*6.28*f+p)*a);g.stroke()}g.globalAlpha=1};
const woodT=tex(1024,256,woodDraw('#a8703f','#4a2509')),woodV=tex(256,1024,(g,w,h)=>{g.translate(w,0);g.rotate(Math.PI/2);woodDraw('#9c6636','#43210a')(g,h,w)}),deskT=tex(2048,512,woodDraw('#b67d49','#5a2f10'));
const M=(o)=>new T.MeshStandardMaterial({roughness:.62,envMapIntensity:.35,...o});
const wood=M({map:woodT,bumpMap:woodT,bumpScale:.6}),woodUp=M({map:woodV,bumpMap:woodV,bumpScale:.6}),deskM=M({map:deskT,roughness:.48}),paper=M({color:'#f1ead8',roughness:.9});
const add=(p,g,m,x=0,y=0,z=0,o={})=>{const e=new T.Mesh(g,m);e.position.set(x,y,z);if(o.r)e.rotation.set(...o.r);e.castShadow=o.c!==false;e.receiveShadow=true;p.add(e);return e};
const box=(w,h,d,r=.03)=>new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)),cyl=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n);
// ---------- kệ sách
const SX0=-4.65,SX1=2.85,PITCH=1.46,ROWS=[.55,-2.15],shelf=new T.Group();S.add(shelf);
const pile=new T.Group();shelf.add(pile);const shelves={},newShelf=k=>{const g=new T.Group();shelf.add(g);return shelves[k]=g},SW=SX1-SX0,SC=(SX0+SX1)/2;
{['#3f7f86','#c9574a','#d9a441','#4c6fa8','#7d9a55'].forEach((c,i)=>{const z=add(pile,box(1.75,.2,1),M({color:c}),SX0+1.2+(i%2)*.06,-3.75+i*.21,.7,{r:[0,(i%3-1)*.05,0]});add(pile,box(1.7,.13,1.02),paper,z.position.x+.04,z.position.y,.7,{r:[0,z.rotation.y,0]})})}
// ---------- bàn, giá sách, đồ trên bàn
const desk=new T.Group();S.add(desk);const DY=-2.4;
const FLOOR=-5;const desks={};const newDesk=k=>{const g=new T.Group();g.position.y=DY;desk.add(g);return desks[k]=g};
const stand=new T.Group();stand.position.set(4.25,DY,2.1);stand.rotation.y=-.1;desk.add(stand);const lean=new T.Group();lean.rotation.x=-.24;lean.position.set(0,.16,.25);stand.add(lean);
add(stand,box(2.1,.13,1.15),wood,0,.075,-.05);add(lean,box(1.9,2.3,.09),woodUp,0,1.15,-.2);add(lean,box(2.35,.13,.42),wood,0,.03,.05);add(lean,box(2.35,.2,.08),wood,0,.12,.27);
const slot=new T.Object3D();slot.position.set(0,1.5,-.01);lean.add(slot);
const lamp=new T.Group();lamp.position.set(5.75,DY,1.35);desk.add(lamp);const green=M({color:'#2f6b4c',roughness:.35,side:T.DoubleSide}),brass=M({color:'#b08a45',metalness:.8,roughness:.3});
add(lamp,cyl(.32,.36,.09,32),green,0,.045,0);const head=new T.Group();const HP=V(-.62,2.3,1.35),HD=V(-.5,-1,.2).normalize();head.position.copy(HP);head.quaternion.setFromUnitVectors(V(0,-1,0),HD);lamp.add(head);add(lamp,new T.TubeGeometry(new T.CatmullRomCurve3([V(0,.08,0),V(.03,.9,-.02),V(.05,1.75,0),V(-.02,2.45,.3),V(-.2,2.86,.82),HP.clone().addScaledVector(HD,-.62),HP.clone().addScaledVector(HD,-.34)]),60,.035,10),brass,0,0,0);const shade=green.clone();shade.emissive.set('#3f9a62');const vom=(k,m)=>add(head,new T.LatheGeometry([[.07,.3],[.17,.285],[.29,.225],[.39,.125],[.46,0],[.5,-.12]].map(([x,y])=>new T.Vector2(x*k,y*k)),48),m,0,0,0,{c:false});vom(1,shade);add(head,cyl(.07,.1,.12,24),brass,0,.33,0,{c:false});
const inner=vom(.975,new T.MeshBasicMaterial({color:'#ffe2a0',side:T.DoubleSide,toneMapped:false})),bulb=add(head,new T.SphereGeometry(.15,24,16),new T.MeshBasicMaterial({color:'#fffbe9',toneMapped:false}),0,-.05,0,{c:false});
const cup=new T.Group();cup.scale.setScalar(1.25);desk.add(cup);add(cup,cyl(.24,.22,.56,28),woodUp,0,.28,0);['#c23b3b','#e0a92e','#3b7fc2','#3f8f55','#d2622b'].forEach((c,i)=>{const a=i*1.26,g=new T.Group();g.position.set(Math.cos(a)*.1,.5,Math.sin(a)*.1);g.rotation.set(Math.sin(a)*.16,0,-Math.cos(a)*.2);cup.add(g);add(g,cyl(.04,.04,.75,6),M({color:c}),0,.2,0);add(g,cyl(.004,.04,.13,6),M({color:'#e8c595'}),0,.64,0)});
const oil=new T.Group();oil.position.set(5.72,DY,3.1);oil.rotation.y=.7;desk.add(oil);const glass=new T.MeshStandardMaterial({color:'#e6f2ee',transparent:true,opacity:.3,roughness:.08,envMapIntensity:1.6,depthWrite:false,side:T.DoubleSide}),lathe=(pts,n=32)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),NC={c:false};
add(oil,lathe([[0,0],[.4,0],[.38,.07],[.13,.16],[.1,.42],[.2,.5]]),M({color:'#3e7a6a',roughness:.2}),0,0,0,NC);add(oil,lathe([[.18,.48],[.36,.6],[.38,.78],[.2,.95],[.14,.97]]),M({color:'#3e7a6a',roughness:.2}),0,0,0,NC);add(oil,cyl(.17,.15,.14,24),brass,0,1.02,0,NC);add(oil,cyl(.035,.035,.14,12),brass,.2,1.02,0,{c:false,r:[0,0,Math.PI/2]});add(oil,lathe([[.16,1.08],[.27,1.32],[.25,1.5],[.13,1.8],[.12,2.3]]),glass,0,0,0,NC);
const flame=add(oil,lathe([[0,0],[.055,.06],[.06,.13],[.025,.26],[0,.34]],16),new T.MeshBasicMaterial({color:'#ffd873',toneMapped:false,transparent:true}),0,1.12,0,NC);
const bao=new T.Group();bao.position.set(5.72,DY,3.1);bao.rotation.y=.75;desk.add(bao);const thiec=M({color:'#6f8f86',metalness:.6,roughness:.35});add(bao,lathe([[0,0],[.46,0],[.48,.06],[.48,.3],[.42,.38],[.2,.42],[0,.42]]),thiec,0,0,0,NC);add(bao,lathe([[.2,.42],[.24,.5],[.17,.62],[0,.62]]),thiec,0,0,0,NC);add(bao,lathe([[.2,.6],[.36,.84],[.37,1.02],[.24,1.34],[.2,1.4]]),glass,0,0,0,NC);add(bao,lathe([[.24,1.4],[.27,1.46],[.2,1.6],[.24,1.66],[.12,1.82],[0,1.84]]),thiec,0,0,0,NC);for(const e of[-1,1])add(bao,new T.TubeGeometry(new T.CatmullRomCurve3([[.4,.3],[.5,.6],[.5,1.25],[.36,1.58],[.2,1.62]].map(v=>V(v[0]*e,v[1],0))),30,.045,8),thiec,0,0,0,NC);add(bao,new T.TorusGeometry(.56,.018,8,40,Math.PI),thiec,0,1.55,0,{c:false,r:[-.25,0,0]});const flame2=add(bao,flame.geometry,flame.material,0,.64,0,NC);
const halo=tex(256,256,(g,w)=>{const k=g.createRadialGradient(128,128,0,128,128,128);k.addColorStop(0,'rgba(255,176,84,.8)');k.addColorStop(.16,'rgba(255,164,72,.5)');k.addColorStop(.45,'rgba(255,140,50,.18)');k.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=k;g.fillRect(0,0,w,w)}),glows=[],glow=(p,y,d,o)=>{const e=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,opacity:o}));e.position.y=y;e.scale.setScalar(d);e.renderOrder=3;e.userData.o=o;p.add(e);glows.push(e);return e};
const core=new T.MeshBasicMaterial({color:'#fffef2',toneMapped:false,transparent:true});flame.renderOrder=flame2.renderOrder=4;for(const f of[flame,flame2]){const c=add(f,flame.geometry,core,0,.02,.03,NC);c.scale.set(.66,.74,.66);c.renderOrder=5}
flame.scale.setScalar(1.35);flame2.scale.setScalar(1.35);glow(oil,1.32,2.1,.95);glow(bao,.84,2.1,.95);glow(head,-.14,1.9,.7);
// ---------- máy cassette
const cas=new T.Group();S.add(cas);const reels=[];
const radios={},newRadio=k=>{const g=new T.Group(),b=new T.Group();cas.add(g);g.add(b);b.position.set(0,.02,.6);radios[k]=g;return[g,b]},ROT=[Math.PI/2,0,0];let needle;
{const[g0,b]=newRadio('tuong');add(g0,box(3,.14,1.1),wood,0,-.07,.55);for(const x of[-1.05,1.05])add(g0,box(.12,.6,.7),woodUp,x,-.42,.38);add(b,box(2.6,1.62,.62,.12),M({color:'#e9dfc6',roughness:.45}),0,.83,0);add(b,box(2.64,.1,.64,.04),wood,0,1.6,0);
const f=tex(1300,810,(g,w,h)=>{g.fillStyle='#e9dfc6';g.fillRect(0,0,w,h);g.fillStyle='#29241f';g.beginPath();g.roundRect(50,70,760,470,26);g.fill();g.fillStyle='#f0e6cd';g.beginPath();g.roundRect(105,115,650,380,20);g.fill();g.fillStyle='#d2622b';g.fillRect(105,300,650,56);g.fillStyle='#e8a13a';g.fillRect(105,356,650,28);g.fillStyle='#3a2414';g.font='600 58px Mali';g.fillText('Nắng học trò',150,195);g.fillStyle='#3b332b';g.beginPath();g.roundRect(215,235,430,150,75);g.fill();g.fillStyle='#4a2a12';g.font='600 62px Mali';g.fillText('Cassette',868,150);g.fillText('Tuổi Thơ',868,225);g.fillStyle='#5b4a38';for(let y=290;y<530;y+=26)for(let x=875;x<1230;x+=26){g.beginPath();g.arc(x,y,7,0,7);g.fill()}});
add(b,new T.PlaneGeometry(2.44,1.5),M({map:f,roughness:.5}),0,.82,.315,{c:false});for(const x of[-.63,-.17]){const g=new T.Group();g.position.set(x-.02,.99,.335);b.add(g);add(g,cyl(.115,.115,.03,24),paper,0,0,0,{r:[Math.PI/2,0,0]});for(let i=0;i<3;i++)add(g,box(.03,.2,.03,.005),M({color:'#3b332b'}),0,0,.01,{r:[0,0,i*Math.PI/3]});reels.push(g)}
['#6b5a48','#d2622b','#f3ebd8','#f3ebd8','#f3ebd8'].forEach((c,i)=>add(b,box(.25,.2,.16,.03),M({color:c}),-1.05+i*.28,.28,.34));for(const x of[.62,.98])add(b,cyl(.13,.14,.14,28),M({color:'#4b4239',roughness:.4}),x,.3,.36,{r:[Math.PI/2,0,0]});
const h=new T.CatmullRomCurve3([[-.95,1.6],[-.93,1.92],[-.75,1.99],[.75,1.99],[.93,1.92],[.95,1.6]].map(p=>new T.Vector3(p[0],p[1],0)));add(b,new T.TubeGeometry(h,40,.05,10),M({color:'#7a4a25'}))}
{// radio bán dẫn bọc da của nhà lá, kệ tre
const[g0,b]=newRadio('la'),tho=M({map:woodT,color:'#c4a587',roughness:.9});add(g0,box(3,.12,1.1,.02),tho,0,-.06,.55);for(const x of[-1.05,1.05]){add(g0,box(.12,.75,.12,.02),tho,x,-.45,.08);add(g0,box(.1,.95,.1,.02),tho,x,-.44,.45,{r:[.85,0,0]})}
const da=M({color:'#8a4b26',roughness:.75});add(b,box(2.3,1.5,.6,.09),da,0,.76,0);
const f=tex(1100,700,(g,w,h)=>{g.fillStyle='#96552c';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=rnd()>.5?'#7c421f55':'#b06c3d44';g.beginPath();g.arc(rr(0,w),rr(0,h),rr(1,5),0,7);g.fill()}g.strokeStyle='#e8c78c';g.lineWidth=5;g.setLineDash([16,11]);g.beginPath();g.roundRect(26,26,w-52,h-52,34);g.stroke();g.setLineDash([]);
g.fillStyle='#3a2112';for(let R=0;R<9;R++){const n=R?R*6:1;for(let q=0;q<n;q++){const a=q/n*6.283;g.beginPath();g.arc(330+Math.cos(a)*R*25,370+Math.sin(a)*R*25,8,0,7);g.fill()}}
g.fillStyle='#f4ead0';g.beginPath();g.roundRect(610,95,420,250,18);g.fill();g.strokeStyle='#c39a4e';g.lineWidth=12;g.stroke();g.fillStyle='#3a2414';g.font='600 34px Mali';['88','92','96','100','104','108'].forEach((t,i)=>g.fillText(t,626+i*66,165));g.lineWidth=3;g.strokeStyle='#3a2414';for(let i=0;i<31;i++){g.beginPath();g.moveTo(636+i*12.2,190);g.lineTo(636+i*12.2,i%5?210:226);g.stroke()}g.font='600 44px Mali';g.fillText('Bán dẫn',735,305)});
add(b,new T.PlaneGeometry(2.14,1.36),M({map:f,roughness:.7}),0,.76,.306,NC);needle=add(b,box(.022,.34,.02,.005),M({color:'#c8202c'}),.42,.98,.325,NC);
for(const x of[.36,.86]){add(b,cyl(.15,.16,.12,32),brass,x,.36,.35,{r:ROT});add(b,cyl(.1,.1,.13,24),M({color:'#efe3c4'}),x,.36,.36,{r:ROT})}
const st=new T.CatmullRomCurve3([[-1.12,1.2],[-1.05,1.62],[-.6,1.86],[.6,1.86],[1.05,1.62],[1.12,1.2]].map(p=>V(p[0],p[1],0)));const sm=add(b,new T.TubeGeometry(st,40,.05,8),da);sm.scale.z=2;add(b,cyl(.018,.026,1.7,10),M({color:'#d5d8d8',metalness:.8,roughness:.25}),.62,2.2,-.18,{r:[0,0,.38]})}
let eye;{// đài gỗ đèn điện tử của nhà gỗ
const[g0,b]=newRadio('go'),v=M({map:woodT,color:'#8a5238',roughness:.25,envMapIntensity:.7}),nga=M({color:'#efe2c0',roughness:.35});add(g0,box(3.1,.14,1.1),v,0,-.07,.55);for(const x of[-1.05,1.05]){add(g0,box(.14,.5,.75,.04),v,x,-.38,.4);add(g0,new T.SphereGeometry(.11,16,12),v,x,-.62,.7)}
add(b,box(2.7,1.7,.72,.16),v,0,.88,0);for(const x of[-1,1])add(b,cyl(.1,.07,.08,16),nga,x,.02,.2);
const f=tex(1240,760,(g,w,h)=>{g.fillStyle='#6d3f29';g.fillRect(0,0,w,h);g.fillStyle='#c9a868';g.beginPath();g.roundRect(26,26,w-52,400,34);g.fill();for(let x=30;x<w-30;x+=9){g.fillStyle=x%18?'#a98645':'#e0c68c';g.fillRect(x,30,3,392)}for(let y=34;y<420;y+=9){g.fillStyle='#8f6e3677';g.fillRect(30,y,w-60,3)}g.strokeStyle='#e5cd92';g.lineWidth=12;g.beginPath();g.roundRect(26,26,w-52,400,34);g.stroke();g.fillStyle='#f3e6bd';g.beginPath();g.roundRect(250,462,740,190,14);g.fill();g.strokeStyle='#b58a45';g.lineWidth=9;g.stroke();g.fillStyle='#5a2f12';g.font='600 38px Mali';g.textAlign='center';['Hà Nội','Huế','Sài Gòn'].forEach((t,i)=>g.fillText(t,370+i*250,522));for(let i=0;i<45;i++)g.fillRect(290+i*15,548,3,i%5?16:30);g.fillStyle='#b3252f';g.fillRect(560,474,6,166)});
add(b,new T.PlaneGeometry(2.42,1.48),M({map:f,roughness:.4}),0,.88,.366,NC);for(const x of[-.96,.96]){add(b,cyl(.19,.2,.1,32),nga,x,.37,.41,{r:ROT});add(b,cyl(.11,.12,.14,24),brass,x,.37,.44,{r:ROT})}eye=add(b,new T.CircleGeometry(.075,24),new T.MeshBasicMaterial({color:'#2b4a36'}),0,1.45,.375,NC)}
{// cassette hai loa của nhà tôn, kệ sắt
const[g0,b]=newRadio('ton'),steel=M({color:'#5a7680',metalness:.45,roughness:.45}),sil=M({color:'#bfc6c8',metalness:.55,roughness:.35}),blk=M({color:'#23282b',roughness:.5}),chrome=M({color:'#dfe4e5',metalness:.85,roughness:.2});
add(g0,box(3.1,.06,1.1,.01),steel,0,-.03,.55);add(g0,box(3.1,.14,.05,.01),steel,0,-.07,1.1);for(const x of[-1.15,1.15]){add(g0,box(.07,.8,.05,.01),steel,x,-.44,.05);add(g0,cyl(.035,.035,1.15,10),steel,x,-.42,.5,{r:[.92,0,0]})}
add(b,box(2.9,1.42,.56,.07),sil,0,.71,0);add(b,box(2.7,.34,.04,.02),blk,0,1.19,.28);
const dial=tex(1080,136,(g,w,h)=>{g.fillStyle='#23282b';g.fillRect(0,0,w,h);g.fillStyle='#ffb45e';g.font='600 40px Mali';['FM','88','92','96','100','104','108'].forEach((t,i)=>g.fillText(t,50+i*145,62));g.fillStyle='#e8eeee';for(let i=0;i<60;i++)g.fillRect(50+i*16.5,84,3,i%5?14:28)});add(b,new T.PlaneGeometry(2.6,.32),M({map:dial}),0,1.19,.303,NC);
for(const x of[-.95,.95]){add(b,cyl(.46,.46,.06,48),blk,x,.53,.28,{r:ROT});add(b,new T.TorusGeometry(.45,.035,10,48),chrome,x,.53,.31);for(const q of[.33,.22])add(b,new T.TorusGeometry(q,.014,8,40),steel,x,.53,.315);add(b,new T.SphereGeometry(.13,24,12),chrome,x,.53,.27)}
add(b,box(.84,.6,.05,.03),blk,0,.62,.28);add(b,box(.7,.42,.03,.02),M({color:'#f0e6cd'}),0,.64,.3);add(b,box(.7,.09,.032,.005),M({color:'#c23b3b'}),0,.8,.302);for(const x of[-.18,.18]){const g=new T.Group();g.position.set(x,.62,.325);b.add(g);add(g,cyl(.095,.095,.03,24),blk,0,0,0,{r:ROT});for(let i=0;i<3;i++)add(g,box(.025,.16,.03,.005),paper,0,0,.01,{r:[0,0,i*Math.PI/3]});reels.push(g)}
for(let i=0;i<6;i++)add(b,box(.12,.1,.1,.02),i==1?M({color:'#c23b3b'}):chrome,-.35+i*.14,.2,.3);
const h=new T.CatmullRomCurve3([[-1.3,1.35],[-1.3,1.78],[-1.15,1.86],[1.15,1.86],[1.3,1.78],[1.3,1.35]].map(p=>V(p[0],p[1],-.05)));add(b,new T.TubeGeometry(h,50,.045,10),blk);add(b,cyl(.015,.024,1.6,10),chrome,-.9,2.1,-.2,{r:[0,0,-.42]})}
// ---------- ba kiểu nhà
const back=new T.Group(),side=new T.Group();S.add(back,side);const OP={u0:.55,u1:3.25,y0:-1.35,y1:3.35},W=OP.u1-OP.u0,HH=OP.y1-OP.y0,UC=(OP.u0+OP.u1)/2,YC=(OP.y0+OP.y1)/2,houses={};
// ngoài cửa sổ: khung cảnh đa lớp sắc nét + bầu trời, mây trôi, địa hình vùng miền & hiệu ứng thời tiết 3D
const skyMats=[],viewMats=[],swayLayers=[],tonWinGlows=[];
const DEFAULT_WX={id:'nang_dep',name:'Nắng trong dịu nhẹ',skyTone:'clear',landscape:'village',cloudCover:.32,cloudDark:0,wind:.25,rain:0,drizzle:0,fog:0,leaves:0,petals:0,dust:.35,storm:false,sunMul:1.05,shaft:.55,indoorTint:'#fff5df',soundKind:'breeze_birds'};
let activeWx={...DEFAULT_WX};

const SKY_PAL={
  sang:{
    clear:['#5da8dc','#a7dbf2','#fff1ca'],spring:['#6cb7e2','#bbe2f2','#fff1dc'],warm:['#4f9eda','#9bd4f0','#ffe8b5'],
    hot:['#3f8fd6','#95ccf0','#ffe19c'],foehn:['#6ea0c8','#cfb899','#f5d096'],autumn:['#4c94d1','#99cef0','#fce5b8'],
    mist:['#a9bcc9','#cdd9e0','#eaf0ef'],winter_dry:['#84a6c4','#bacddd','#e7edf0'],overcast_cold:['#77899b','#9eadbc','#c5cfd8'],
    drizzle:['#7c8f9f','#a4b4c1','#cbd5dc'],humid:['#99aeb5','#bfcece','#dfe8e6'],rain:['#5e748a','#8699ab','#b2bec9'],
    rain_dark:['#465a6e','#6e8194','#95a4b3'],storm:['#2c3948','#4a5a6b','#6f7e8e']
  },
  trua:{
    clear:['#3c8ed4','#8ac8ee','#f4f1d4'],spring:['#55a4dc','#a3d5f0','#f7f1dd'],warm:['#3384cf','#84c2ec','#ffeab8'],
    hot:['#2677c8','#7bbced','#ffdf91'],foehn:['#5c8cb8','#c5ae8d','#f2c883'],autumn:['#3c86c9','#8cc4ec','#fae3b4'],
    mist:['#9fb4c2','#c6d4dc','#e6eded'],winter_dry:['#7498b8','#b1c5d8','#e2e9ee'],overcast_cold:['#6c7e90','#93a3b2','#bcc7d0'],
    drizzle:['#718596','#9aaab8','#c2cdd4'],humid:['#8ea4ac','#b7c8c8','#dae4e2'],rain:['#53697f','#7a8ea1','#a5b3bf'],
    rain_dark:['#3c4f63','#637688','#8a9aa8'],storm:['#24303e','#404f5f','#637282']
  },
  toi:{
    clear:['#09142b','#15274a','#28416b'],spring:['#0b1630','#182b50','#2d456f'],warm:['#0a152e','#17284a','#2a3f66'],
    hot:['#0d1730','#1b2a4c','#304266'],foehn:['#16192c','#292b42','#443f52'],autumn:['#09152e','#16294d','#2b446e'],
    mist:['#131f2e','#243445','#3d4f60'],winter_dry:['#0c182c','#192c46','#2f4562'],overcast_cold:['#0f1824','#1d2836','#2e3b4a'],
    drizzle:['#101924','#1f2b38','#313f4d'],humid:['#132028','#23333c','#364952'],rain:['#0b131e','#172230','#263445'],
    rain_dark:['#080f18','#121b28','#202c3a'],storm:['#050a11','#0d141f','#1a2330']
  }
};

const skyCv=document.createElement('canvas');skyCv.width=1024;skyCv.height=1024;
const skyTex=new T.CanvasTexture(skyCv);skyTex.colorSpace=T.SRGBColorSpace;skyTex.anisotropy=4;
let lastSkyKey='';

function drawSkyBackdrop(timeKey,wx){
  const tone=wx.skyTone||'clear',land=wx.landscape||'village';
  const key=timeKey+'|'+tone+'|'+land;
  if(key===lastSkyKey)return;
  lastSkyKey=key;
  const g=skyCv.getContext('2d'),w=1024,h=1024;
  const isN=timeKey==='toi';
  const pal=(SKY_PAL[timeKey]&&SKY_PAL[timeKey][tone])||SKY_PAL[timeKey].clear;
  const gr=g.createLinearGradient(0,0,0,h*.78);
  gr.addColorStop(0,pal[0]);gr.addColorStop(.52,pal[1]);gr.addColorStop(1,pal[2]);
  g.fillStyle=gr;g.fillRect(0,0,w,h);

  // Mặt trời / Mặt trăng & sao trời thực tế
  const clearish=wx.cloudCover<.62&&!wx.rain&&!wx.storm;
  if(isN){
    if(clearish){
      let sr=1337;const srnd=()=>(sr=(sr*16807)%2147483647)/2147483647;
      for(let i=0;i<95;i++){
        const sx=srnd()*w,sy=srnd()*h*.56,r=.8+srnd()*1.9;
        g.fillStyle=i%7===0?'#ffeec4':'#e6f0ff';
        g.globalAlpha=.25+srnd()*.65;
        g.beginPath();g.arc(sx,sy,r,0,7);g.fill();
      }
      g.globalAlpha=1;
      // Trăng sáng dịu trên bầu trời đêm
      const mx=650,my=240;
      const mg=g.createRadialGradient(mx,my,14,mx,my,160);
      mg.addColorStop(0,'rgba(255,248,220,.42)');mg.addColorStop(.35,'rgba(195,220,255,.16)');mg.addColorStop(1,'rgba(150,185,255,0)');
      g.fillStyle=mg;g.beginPath();g.arc(mx,my,160,0,7);g.fill();
      g.fillStyle='#fff9e2';g.beginPath();g.arc(mx,my,29,0,7);g.fill();
      g.fillStyle='#e5dcb8';g.globalAlpha=.25;
      g.beginPath();g.arc(mx-7,my-5,7,0,7);g.arc(mx+9,my+7,5,0,7);g.fill();
      g.globalAlpha=1;
    }
  }else if(wx.sunMul>.42){
    const sx=timeKey==='sang'?620:510,sy=timeKey==='sang'?315:210;
    const rad=wx.sunMul>1.1?290:220;
    const sg=g.createRadialGradient(sx,sy,12,sx,sy,rad);
    const coreC=tone==='foehn'||tone==='hot'?'rgba(255,235,170,.95)':'rgba(255,252,232,.92)';
    const midC=tone==='foehn'?'rgba(255,200,125,.35)':'rgba(255,238,184,.32)';
    sg.addColorStop(0,coreC);sg.addColorStop(.22,midC);sg.addColorStop(1,'rgba(255,235,180,0)');
    g.fillStyle=sg;g.beginPath();g.arc(sx,sy,rad,0,7);g.fill();
    g.fillStyle='#fffdf2';g.globalAlpha=Math.min(1,wx.sunMul*.85);
    g.beginPath();g.arc(sx,sy,wx.sunMul>1.1?34:28,0,7);g.fill();
    g.globalAlpha=1;
  }

  // Địa hình chân trời theo đúng vùng khí hậu của tỉnh người dùng chọn
  const hy=610;
  const dull=wx.storm||wx.rain>.5||wx.cloudDark>.45;
  const ridgeCols=isN
    ?['#1a2b42','#132236','#0e1a2a']
    :dull
    ?['#758796','#5b6e7d','#445764']
    :wx.fog>.5
    ?['#a7bbc4','#8ba4af','#6f8c96']
    :land==='mountain'
    ?['#79a5be','#588b92','#3f7267']
    :land==='highland'
    ?['#76a1b5','#54857a','#376757']
    :land==='coastal'
    ?['#6ea7c8','#4b92b5','#3b7d8c']
    :land==='river'
    ?['#7eaec2','#639879','#477e57']
    :['#83abbb','#659373','#4b7a54'];

  const drawRidge=(baseY,amp,freq,phase,col)=>{
    g.fillStyle=col;g.beginPath();g.moveTo(0,h);
    for(let x=0;x<=w;x+=16){
      const y=baseY+Math.sin(x/w*Math.PI*freq+phase)*amp+Math.cos(x/w*Math.PI*freq*2.1+phase*.7)*amp*.35;
      g.lineTo(x,y);
    }
    g.lineTo(w,h);g.closePath();g.fill();
  };

  if(land==='mountain'){
    drawRidge(hy-48,74,2.2,.4,ridgeCols[0]);
    drawRidge(hy+8,56,2.8,1.8,ridgeCols[1]);
    drawRidge(hy+62,38,3.4,3.1,ridgeCols[2]);
  }else if(land==='highland'){
    drawRidge(hy-18,46,2.0,.9,ridgeCols[0]);
    drawRidge(hy+28,36,2.6,2.3,ridgeCols[1]);
    // Dáng đồi thông cao nguyên Đà Lạt – Tây Nguyên
    g.fillStyle=ridgeCols[2];
    drawRidge(hy+74,22,2.4,.5,ridgeCols[2]);
    let pr=909;const prnd=()=>(pr=(pr*16807)%2147483647)/2147483647;
    for(let x=10;x<w;x+=19){
      const th=28+prnd()*38,py=hy+66+Math.sin(x/w*Math.PI*2.4+.5)*18;
      g.beginPath();g.moveTo(x,py-th);g.lineTo(x-11,py+12);g.lineTo(x+11,py+12);g.closePath();g.fill();
    }
  }else if(land==='coastal'){
    // Đồi ven biển xa + dải biển xanh sáng chân trời miền Trung
    drawRidge(hy-10,32,1.6,.5,ridgeCols[0]);
    const sea=g.createLinearGradient(0,hy+24,0,hy+130);
    sea.addColorStop(0,isN?'#162a42':dull?'#62788a':'#4ea0c9');
    sea.addColorStop(1,isN?'#0f1e30':dull?'#4f6373':'#78bfd9');
    g.fillStyle=sea;g.fillRect(0,hy+24,w,h-hy);
    if(!isN&&wx.sunMul>.65){
      g.fillStyle='rgba(255,248,215,.35)';
      for(let i=0;i<26;i++)g.fillRect(360+(i%5)*65+Math.sin(i)*24,hy+36+i*3.2,36+i*2,2.4);
    }
    drawRidge(hy+92,18,2.2,1.4,ridgeCols[2]);
  }else if(land==='river'){
    drawRidge(hy+14,16,2.1,.8,ridgeCols[0]);
    const riv=g.createLinearGradient(0,hy+36,0,hy+150);
    riv.addColorStop(0,isN?'#172940':dull?'#6d7e8a':'#8ac3d4');
    riv.addColorStop(1,isN?'#101d2e':dull?'#586a75':'#a7d4db');
    g.fillStyle=riv;g.fillRect(0,hy+36,w,h-hy);
    drawRidge(hy+102,14,3.1,2.2,ridgeCols[2]);
  }else{
    // Đồng bằng Bắc Bộ: lũy tre mờ & mái nhà xa
    drawRidge(hy+6,22,2.6,.7,ridgeCols[0]);
    drawRidge(hy+42,20,3.8,2.1,ridgeCols[1]);
    drawRidge(hy+78,16,4.2,1.0,ridgeCols[2]);
  }

  // Lớp sương mờ hòa chân trời
  const haze=g.createLinearGradient(0,hy-80,0,hy+120);
  haze.addColorStop(0,'rgba(255,255,255,0)');
  haze.addColorStop(.55,isN?'rgba(25,40,62,.16)':wx.fog>.35?'rgba(232,240,242,.52)':'rgba(250,246,232,.24)');
  haze.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=haze;g.fillRect(0,hy-80,w,200);
  skyTex.needsUpdate=true;
}

function cloudTex(sOff,n){
  let cs=sOff;const cr=()=>(cs=(cs*16807)%2147483647)/2147483647;
  const t=tex(1024,512,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    for(let i=0;i<n;i++){
      const cx=cr()*w,cy=75+cr()*(h-175),rx=68+cr()*135,ry=24+cr()*48;
      for(let k=0;k<5;k++){
        const px=cx+(cr()-.5)*rx*1.15,py=cy+(cr()-.5)*ry*.8,r=ry*(.75+cr()*.95);
        for(const ox of[-w,0,w]){
          const gr=g.createRadialGradient(px+ox,py-r*.18,r*.12,px+ox,py,r);
          gr.addColorStop(0,'rgba(255,255,255,.88)');
          gr.addColorStop(.55,'rgba(242,246,250,.48)');
          gr.addColorStop(1,'rgba(240,245,250,0)');
          g.fillStyle=gr;g.beginPath();g.arc(px+ox,py,r,0,7);g.fill();
        }
      }
    }
  });
  t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;return t;
}

function fogBandTex(sOff){
  let fs=sOff;const fr=()=>(fs=(fs*16807)%2147483647)/2147483647;
  const t=tex(1024,512,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    for(let i=0;i<28;i++){
      const x=fr()*w,y=60+fr()*(h-120),rx=120+fr()*200,ry=36+fr()*78;
      for(const ox of[-w,0,w]){
        const gr=g.createRadialGradient(x+ox,y,10,x+ox,y,rx);
        gr.addColorStop(0,'rgba(240,246,248,.42)');
        gr.addColorStop(.6,'rgba(232,240,244,.16)');
        gr.addColorStop(1,'rgba(232,240,244,0)');
        g.save();g.translate(x+ox,y);g.scale(1,ry/rx);g.fillStyle=gr;
        g.beginPath();g.arc(0,0,rx,0,7);g.fill();g.restore();
      }
    }
  });
  t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;return t;
}

function bush(g,a,b,y,n=360,w=1024,h=1024){
  for(let i=0;i<n;i++){
    g.fillStyle=rnd()>.5?a:b;g.globalAlpha=.86;
    g.beginPath();g.ellipse(rr(-20,w+20),y+rr(0,h-y),rr(16,42),rr(9,20),rr(0,3),0,7);g.fill();
  }
  g.globalAlpha=1;
}
function palm(g,x,y,s){
  g.strokeStyle='#7a5c3d';g.lineWidth=22*s;g.lineCap='round';
  g.beginPath();g.moveTo(x,1024);g.quadraticCurveTo(x+32*s,y,x+58*s,y-295*s);g.stroke();
  g.strokeStyle='#5b4128';g.lineWidth=4*s;
  for(let r=0;r<16;r++){const t=r/16,px=x+58*s*t,py=1024-(1024-(y-295*s))*t;g.beginPath();g.moveTo(px-9*s,py);g.lineTo(px+9*s,py);g.stroke()}
  const tx=x+58*s,ty=y-295*s;
  for(let i=0;i<11;i++){
    const a=(i/11)*6.283+.25;
    g.strokeStyle=i%2?'#447d35':'#639c44';g.lineWidth=7*s;
    g.beginPath();g.moveTo(tx,ty);
    const ex=tx+Math.cos(a)*260*s,ey=ty+Math.sin(a)*125*s+195*s;
    g.quadraticCurveTo(tx+Math.cos(a)*145*s,ty+Math.sin(a)*40*s+15*s,ex,ey);g.stroke();
    for(let k=1;k<22;k++){
      const t=k/22,u=1-t;
      const px=u*u*tx+2*u*t*(tx+Math.cos(a)*145*s)+t*t*ex;
      const py=u*u*ty+2*u*t*(ty+Math.sin(a)*40*s+15*s)+t*t*ey;
      g.strokeStyle=(i+k)%2?'#4c8839':'#75ad4f';g.lineWidth=3.6*s;
      g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a)*14*s,py+46*s*(1-t*.45));g.stroke();
    }
  }
}

function addViewPlane(p,t,x,y,z,w,h,sway){
  const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide});
  viewMats.push(m);
  const e=add(p,new T.PlaneGeometry(w,h),m,x,y,z,{c:false,r:[0,Math.PI,0]});
  e.receiveShadow=false;
  if(sway)swayLayers.push({m:e,x0:x,amp:sway.amp||.05,rot:sway.rot||.025,spd:sway.spd||1.3,ph:sway.ph||0});
  return e;
}

function outside(k,p){
  if(k==='la'){
    // Bờ kênh + bụi cây miền quê
    const backT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      g.fillStyle='rgba(116,176,184,.58)';g.fillRect(0,625,w,82);
      g.fillStyle='rgba(255,250,230,.32)';for(let i=0;i<16;i++)g.fillRect(rr(40,w-160),636+i*4.4,rr(50,140),2.4);
      bush(g,'#5a8a35','#79a648',665,340,w,h);
    });
    addViewPlane(p,backT,1.9,.6,4.95,9.6,10.2,null);
    // Hàng dừa đung đưa theo gió
    const palmT=tex(1024,1024,(g,w,h)=>{g.clearRect(0,0,w,h);palm(g,220,620,1.02);palm(g,740,650,1.22)});
    addViewPlane(p,palmT,1.9,.7,4.72,9.2,10.2,{amp:.07,rot:.03,spd:1.15,ph:.4});
    // Tàu lá chuối xanh mướt ở hai góc dưới cửa sổ
    const banT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      const leaf=(cx,cy,ang,len,wid,c1,c2)=>{
        g.save();g.translate(cx,cy);g.rotate(ang);
        g.fillStyle=c1;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.45,-wid,len,0);g.quadraticCurveTo(len*.45,wid,0,0);g.fill();
        g.strokeStyle=c2;g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(len*.95,0);g.stroke();
        g.lineWidth=2.5;g.globalAlpha=.35;
        for(let q=1;q<14;q++){const u=q/14*len;g.beginPath();g.moveTo(u,0);g.lineTo(u+14,-wid*.65*(1-Math.abs(q/14-.45)));g.moveTo(u,0);g.lineTo(u+14,wid*.65*(1-Math.abs(q/14-.45)));g.stroke()}
        g.restore();
      };
      leaf(-20,930,-.52,470,86,'#4d8b37','#7db856');
      leaf(-30,1010,-.22,420,76,'#3f782d','#69a344');
      leaf(1040,940,Math.PI+.48,490,88,'#4f8f38','#80bc5a');
      leaf(1050,1010,Math.PI+.2,410,72,'#3c742b','#68a244');
    });
    addViewPlane(p,banT,1.9,.25,2.45,7.4,8.6,{amp:.09,rot:.038,spd:1.55,ph:1.7});
  }else if(k==='ton'){
    // Xóm nhà mái tôn/ngói sát vách đặc trưng phố cũ
    const housesDef=[['#c9b597',60,410,270],['#9eb3b8',345,455,275],['#cf9970',635,385,305]];
    const backT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      housesDef.forEach(([c,x,y,bw])=>{
        g.fillStyle=c;g.fillRect(x,y,bw,h-y);
        g.fillStyle='rgba(0,0,0,.07)';g.fillRect(x+bw-22,y,22,h-y);
        g.fillStyle='#78685d';g.beginPath();g.moveTo(x-20,y+4);g.lineTo(x+bw/2,y-102);g.lineTo(x+bw+20,y+4);g.closePath();g.fill();
        g.strokeStyle='#5a4e46';g.lineWidth=4;for(let rx=x;rx<x+bw;rx+=22){g.beginPath();g.moveTo(rx,y+2);g.lineTo(x+bw/2+(rx-x-bw/2)*.25,y-92);g.stroke()}
        g.fillStyle='#3d3a38';g.fillRect(x+bw*.3,y+96,bw*.34,106);
        g.strokeStyle='#e5dcc6';g.lineWidth=5;g.strokeRect(x+bw*.3,y+96,bw*.34,106);
        g.beginPath();g.moveTo(x+bw*.47,y+96);g.lineTo(x+bw*.47,y+202);g.moveTo(x+bw*.3,y+149);g.lineTo(x+bw*.64,y+149);g.stroke();
      });
      // Cột ăng-ten cũ trên mái nhà hàng xóm
      g.strokeStyle='#4e5459';g.lineWidth=5;g.beginPath();g.moveTo(790,285);g.lineTo(790,150);g.moveTo(740,175);g.lineTo(840,175);g.moveTo(754,202);g.lineTo(826,202);g.stroke();
      bush(g,'#517f3c','#729e50',755,280,w,h);
    });
    addViewPlane(p,backT,1.9,.6,4.95,9.6,10.2,null);
    // Đèn vàng ấm sáng hắt ra từ ô cửa sổ nhà hàng xóm khi trời tối hoặc mưa bão
    const glowT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      housesDef.forEach(([,x,y,bw],idx)=>{
        if(idx===1)return;
        const wx=x+bw*.3+4,wy=y+100,ww=bw*.34-8,wh=98;
        const gr=g.createRadialGradient(wx+ww/2,wy+wh/2,8,wx+ww/2,wy+wh/2,120);
        gr.addColorStop(0,'rgba(255,214,122,.92)');gr.addColorStop(.5,'rgba(255,180,75,.32)');gr.addColorStop(1,'rgba(255,160,50,0)');
        g.fillStyle=gr;g.fillRect(wx-90,wy-90,ww+180,wh+180);
        g.fillStyle='#ffe29c';g.fillRect(wx,wy,ww,wh);
      });
    });
    const gm=new T.MeshBasicMaterial({map:glowT,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});
    tonWinGlows.push(gm);
    add(p,new T.PlaneGeometry(9.6,10.2),gm,1.9,.6,4.88,{c:false,r:[0,Math.PI,0]}).receiveShadow=false;
    // Dây điện & cành cây đung đưa ngoài hẻm
    const wireT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      g.strokeStyle='#393b3d';g.lineWidth=4;
      for(let i=0;i<3;i++){g.beginPath();g.moveTo(0,160+i*34);g.quadraticCurveTo(512,245+i*38,w,140+i*32);g.stroke()}
      bush(g,'#4b7a38','#6b984b',820,160,w,h);
    });
    addViewPlane(p,wireT,1.9,.65,3.2,8.4,9.6,{amp:.05,rot:.018,spd:1.6,ph:.9});
  }else if(k==='tuong'){
    // Vườn trường / sân nhà tường vàng cùng tán cây xanh mát
    const backT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      bush(g,'#45783a','#679c4d',470,420,w,h);
      g.fillStyle='#dfc994';g.fillRect(0,820,w,204);
      g.fillStyle='#9b7e58';g.fillRect(0,806,w,22);
    });
    addViewPlane(p,backT,1.9,.6,4.95,9.6,10.2,null);
    // Cành hoa giấy & hoa phượng buông rủ đung đưa ngoài song sắt
    const flwT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      g.strokeStyle='#5d432e';g.lineWidth=11;g.lineCap='round';
      g.beginPath();g.moveTo(-20,110);g.quadraticCurveTo(280,220,560,290);g.moveTo(1040,140);g.quadraticCurveTo(780,240,580,340);g.stroke();
      for(let i=0;i<220;i++){
        const x=rr(20,w-20),y=rr(60,460);
        if(x>360&&x<680&&y>310)continue;
        g.fillStyle=i%2?'#427734':'#659b49';g.globalAlpha=.92;
        g.beginPath();g.ellipse(x,y,rr(14,30),rr(7,15),rr(0,3),0,7);g.fill();
      }
      for(let i=0;i<185;i++){
        const x=rr(30,w-30),y=rr(95,470);
        if(x>380&&x<660&&y>320)continue;
        g.fillStyle=['#d83b7a','#ec689f','#c42c66','#e04a3d'][i%4];g.globalAlpha=.95;
        g.beginPath();g.arc(x,y,rr(8,19),0,7);g.fill();
      }
      g.globalAlpha=1;
    });
    addViewPlane(p,flwT,1.9,.85,2.55,7.8,9.2,{amp:.085,rot:.034,spd:1.4,ph:2.2});
  }else{
    // Nhà gỗ: sân vườn gạch đỏ, tường hoa + hàng cau & khóm trúc thanh tao
    const backT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      bush(g,'#4d7e3c','#72a152',635,340,w,h);
      g.fillStyle='#b56747';g.fillRect(0,855,w,169);
      g.fillStyle='#8c4a31';g.fillRect(0,842,w,18);
      for(let x=0;x<w;x+=68){g.fillStyle='rgba(70,30,18,.22)';g.fillRect(x,860,3,164)}
    });
    addViewPlane(p,backT,1.9,.6,4.95,9.6,10.2,null);
    const cauT=tex(1024,1024,(g,w,h)=>{
      g.clearRect(0,0,w,h);
      for(const[x,q]of[[210,1],[540,.88],[820,1.04]]){
        g.strokeStyle='#979180';g.lineWidth=17*q;g.lineCap='round';
        g.beginPath();g.moveTo(x,1024);g.lineTo(x+12,290/q);g.stroke();
        g.strokeStyle='#7a7465';g.lineWidth=3*q;
        for(let y=340/q;y<980;y+=34){g.beginPath();g.moveTo(x-7*q,y);g.lineTo(x+9*q,y);g.stroke()}
        for(let i=0;i<10;i++){
          const a=Math.PI*(.95+i/9*1.1);
          g.strokeStyle=i%2?'#448238':'#68a24a';g.lineWidth=12*q;
          g.beginPath();g.moveTo(x+12,290/q);
          g.quadraticCurveTo(x+12+Math.cos(a)*105,290/q+Math.sin(a)*115,x+12+Math.cos(a)*175,290/q+Math.sin(a)*55+58);
          g.stroke();
        }
      }
    });
    addViewPlane(p,cauT,1.9,.65,3.25,8.4,9.8,{amp:.075,rot:.028,spd:1.25,ph:1.1});
  }
}

// Hệ thống bầu trời chung, mây trôi, mưa/phùn/sương/lá/hoa, chớp bão & tia nắng/bụi trong phòng
const outGroup=new T.Group();side.add(outGroup);
const skyMainMat=new T.MeshBasicMaterial({map:skyTex,side:T.DoubleSide});skyMats.push(skyMainMat);
add(outGroup,new T.PlaneGeometry(18,14.5),skyMainMat,2.2,1.4,6.8,{c:false,r:[0,Math.PI,0]}).receiveShadow=false;
const skyTopMat=new T.MeshBasicMaterial({color:'#a9d4ea',side:T.DoubleSide});skyMats.push(skyTopMat);
add(outGroup,new T.PlaneGeometry(20,18),skyTopMat,10.5,8.2,7.1,{c:false,r:[0,Math.PI,0]}).receiveShadow=false;

// 2 lớp mây trôi song song tạo chiều sâu
const cTex1=cloudTex(31,14),cTex2=cloudTex(97,11);
const cMat1=new T.MeshBasicMaterial({map:cTex1,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});
const cMat2=new T.MeshBasicMaterial({map:cTex2,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
add(outGroup,new T.PlaneGeometry(17,8.8),cMat1,2.2,2.7,5.9,{c:false,r:[0,Math.PI,0]}).receiveShadow=false;
add(outGroup,new T.PlaneGeometry(15.5,7.8),cMat2,2.2,2.2,5.3,{c:false,r:[0,Math.PI,0]}).receiveShadow=false;

// Tia chớp bão ngoài trời (z = 6.3, chỉ hiện trong khoảnh khắc sấm chớp)
const boltGeo=new T.BufferGeometry().setFromPoints([V(1.9,5.4,6.3),V(1.6,3.8,6.3),V(2.1,2.6,6.3),V(1.5,1.1,6.3),V(1.9,-.5,6.3),V(1.4,-1.8,6.3)]);
const boltMat=new T.LineBasicMaterial({color:'#eef7ff',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
const boltLine=new T.Line(boltGeo,boltMat);outGroup.add(boltLine);

// Hạt mưa rào / mưa lớn / mưa bão (T.LineSegments ngoài cửa sổ z = 0.9..2.9)
const RAIN_N=260,rainPos=new Float32Array(RAIN_N*6),rainSpd=new Float32Array(RAIN_N),rainLen=new Float32Array(RAIN_N);
for(let i=0;i<RAIN_N;i++){
  const x=rr(-.4,4.2),y=rr(-1.8,4.0),z=rr(.95,2.95);
  rainSpd[i]=rr(9.5,15.5);rainLen[i]=rr(.48,.92);
  rainPos[i*6]=x;rainPos[i*6+1]=y;rainPos[i*6+2]=z;
  rainPos[i*6+3]=x;rainPos[i*6+4]=y-rainLen[i];rainPos[i*6+5]=z;
}
const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));
const rainMat=new T.LineBasicMaterial({color:'#dbe9f5',transparent:true,opacity:.48,depthWrite:false});
const rainLines=new T.LineSegments(rainGeo,rainMat);rainLines.visible=false;outGroup.add(rainLines);

// Hạt mưa phùn / mưa bụi li ti
const DRIZ_N=170,drizPos=new Float32Array(DRIZ_N*6),drizSpd=new Float32Array(DRIZ_N);
for(let i=0;i<DRIZ_N;i++){
  const x=rr(-.2,4.0),y=rr(-1.6,3.8),z=rr(.85,2.55);
  drizSpd[i]=rr(2.2,4.2);
  drizPos[i*6]=x;drizPos[i*6+1]=y;drizPos[i*6+2]=z;
  drizPos[i*6+3]=x+.06;drizPos[i*6+4]=y-.16;drizPos[i*6+5]=z;
}
const drizGeo=new T.BufferGeometry();drizGeo.setAttribute('position',new T.BufferAttribute(drizPos,3));
const drizMat=new T.LineBasicMaterial({color:'#d8e4ed',transparent:true,opacity:.38,depthWrite:false});
const drizLines=new T.LineSegments(drizGeo,drizMat);drizLines.visible=false;outGroup.add(drizLines);

// 3 dải sương mù / hơi ẩm bảng lảng ngoài cửa sổ
const fogLayers=[1.15,1.95,2.85].map((z,i)=>{
  const t=fogBandTex(211+i*73);
  const m=new T.MeshBasicMaterial({map:t,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const e=add(outGroup,new T.PlaneGeometry(9.2,7.2),m,1.9,.95,z,{c:false,r:[0,Math.PI,0]});
  e.receiveShadow=false;e.visible=false;
  return{e,m,t,spd:.012+i*.008};
});

// Lá vàng mùa thu / Gió Lào & cánh hoa mùa xuân bay qua khung cửa
const DRIFT_N=36;
const driftGeo=new T.PlaneGeometry(.15,.085);
const driftMat=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.92,side:T.DoubleSide,depthWrite:false});
const driftMesh=new T.InstancedMesh(driftGeo,driftMat,DRIFT_N);driftMesh.visible=false;outGroup.add(driftMesh);
const driftData=Array.from({length:DRIFT_N},(_,i)=>({
  x:rr(-.4,4.2),y:rr(-1.6,3.9),z:rr(1.05,2.55),
  vx:rr(.45,1.15),vy:rr(.45,.95),ph:rr(0,6.28),sp:rr(1.6,3.2),
  rx:rr(0,6),ry:rr(0,6),rz:rr(0,6),s:rr(.72,1.35)
}));
const driftObj=new T.Object3D(),driftCol=new T.Color();
function tintDrift(mode){
  const cols=mode==='petals'?['#ffd7e2','#ffeef2','#fff7d6','#f7b7c8']:['#d9932e','#c46828','#e3b344','#a85124'];
  for(let i=0;i<DRIFT_N;i++){driftCol.set(cols[i%cols.length]);driftMesh.setColorAt(i,driftCol)}
  if(driftMesh.instanceColor)driftMesh.instanceColor.needsUpdate=true;
}
tintDrift('leaves');

// Hạt mưa bắn nhẹ nơi bậu cửa sổ khi mưa rào/mưa lớn
const SILL_N=24,sillPos=new Float32Array(SILL_N*3),sillPh=new Float32Array(SILL_N);
for(let i=0;i<SILL_N;i++){sillPos[i*3]=rr(OP.u0+.12,OP.u1-.12);sillPos[i*3+1]=OP.y0+.08;sillPos[i*3+2]=rr(.22,.62);sillPh[i]=rr(0,1)}
const sillGeo=new T.BufferGeometry();sillGeo.setAttribute('position',new T.BufferAttribute(sillPos,3));
const sillMat=new T.PointsMaterial({color:'#e8f2fa',size:.075,transparent:true,opacity:.55,depthWrite:false});
const sillSpray=new T.Points(sillGeo,sillMat);sillSpray.visible=false;outGroup.add(sillSpray);

// TRONG PHÒNG: Luồng nắng xiên mềm qua cửa sổ + hạt bụi nắng bay lững lờ (chỉ hiện khi trời nắng & mở cửa)
const shaftT=tex(512,512,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,'rgba(255,244,204,.55)');gr.addColorStop(.5,'rgba(255,236,184,.2)');gr.addColorStop(1,'rgba(255,230,170,0)');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.globalCompositeOperation='destination-in';
  const hfade=g.createLinearGradient(0,0,w,0);
  hfade.addColorStop(0,'rgba(0,0,0,0)');hfade.addColorStop(.18,'rgba(0,0,0,1)');hfade.addColorStop(.82,'rgba(0,0,0,1)');hfade.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=hfade;g.fillRect(0,0,w,h);
});
const shaftMat=new T.MeshBasicMaterial({map:shaftT,color:'#ffe8b0',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});
const sunShaft=add(outGroup,new T.PlaneGeometry(3.0,5.2),shaftMat,UC,YC-.35,-1.55,{c:false,r:[.58,0,.04]});
sunShaft.receiveShadow=false;sunShaft.renderOrder=2;

const DUST_N=32,dustPos=new Float32Array(DUST_N*3),dustSeed=new Float32Array(DUST_N*3);
for(let i=0;i<DUST_N;i++){
  dustPos[i*3]=rr(OP.u0+.2,OP.u1-.2);dustPos[i*3+1]=rr(OP.y0+.4,OP.y1-.3);dustPos[i*3+2]=rr(-3.1,-.55);
  dustSeed[i*3]=dustPos[i*3];dustSeed[i*3+1]=dustPos[i*3+1];dustSeed[i*3+2]=rr(0,6.28);
}
const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3));
const dustTex=tex(64,64,(g,w)=>{const k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(255,248,215,1)');k.addColorStop(.5,'rgba(255,235,175,.45)');k.addColorStop(1,'rgba(255,230,160,0)');g.fillStyle=k;g.fillRect(0,0,w,w)});
const dustMat=new T.PointsMaterial({map:dustTex,size:.11,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
const dustPoints=new T.Points(dustGeo,dustMat);dustPoints.visible=false;dustPoints.renderOrder=3;outGroup.add(dustPoints);

let tonCurtain=null,leafCaster=null;
const leafT=tex(512,512,g=>{for(let i=0;i<150;i++){g.save();g.translate(rr(0,512),rr(0,512));g.rotate(rr(0,6));g.fillStyle='#000';g.beginPath();g.ellipse(0,0,rr(16,34),rr(6,12),0,0,7);g.fill();g.restore()}});
function leaves(p){const m=add(p,new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({map:leafT,alphaTest:.4,colorWrite:false,depthWrite:false,side:T.DoubleSide}),2.4,3.6,2.6);m.receiveShadow=false;m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leafT,alphaMap:null,alphaTest:.4,side:T.DoubleSide});if(!leafCaster)leafCaster=m}
// bốn mảng tường quanh ô cửa; u chạy dọc tường, v là chiều cao
function wallAround(p,make){const L=20,B=-7,H=16,A=7,Z=10.8,Y0=3.6,Y1=9.8;make(p,OP.u0/2,(B+H)/2,OP.u0,H-B);make(p,(OP.u1+A)/2,(B+H)/2,A-OP.u1,H-B);make(p,(Z+L)/2,(B+H)/2,L-Z,H-B);make(p,(A+Z)/2,(B+Y0)/2,Z-A,Y0-B);make(p,(A+Z)/2,(Y1+H)/2,Z-A,H-Y1);for(const u of[8.27,9.54])add(p,box(.16,7,.16),wood,u,6.7,0);for(const y of[5.65,7.7])add(p,box(4,.16,.16),wood,8.9,y,0);const w=OP.u1-OP.u0,c=(OP.u0+OP.u1)/2;make(p,c,(B+OP.y0)/2,w,OP.y0-B);make(p,c,(OP.y1+H)/2,w,H-OP.y1)}
const worldUV=(geo,x,y,w,h,s)=>{const u=geo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(x-w/2+u.getX(i)*w)/s,(y-h/2+u.getY(i)*h)/s);return geo};
const flat=(mat,s,d=.16)=>(p,x,y,w,h)=>{const g=new T.BoxGeometry(w,h,d);worldUV(g,x,y,w,h,s);add(p,g,mat,x,y,d/2)};
const frame=(p,m,t=.13,d=.34)=>{for(const u of[OP.u0,OP.u1])add(p,box(t,HH+t*2,d),m,u,YC,.05);for(const y of[OP.y0,OP.y1])add(p,box(W+t*2,t,d),m,UC,y,.05)};
// ---------- cánh cửa sổ: WIN[nhà](t), t=0 đóng, t=1 mở
const WIN={},WT={la:1,ton:1,tuong:1,go:1},seg01=(t,a,b)=>{const k=Math.min(1,Math.max(0,(t-a)/(b-a)));return k*k*(3-2*k)};
function house(k,wall,extra){const a=new T.Group(),b=new T.Group();back.add(a);side.add(b);wall(a,5.9,1,22,16,true);wallAround(b,wall);outside(k,b);leaves(b);extra(a,b);houses[k]=[a,b]}
{// NHÀ LÁ: vách lá dừa nước, khung cây tròn, mặt cửa sổ ván sơn xanh
const lt=tex(1024,1024,(g,w,h)=>{g.fillStyle='#b9935a';g.fillRect(0,0,w,h);for(let r=0;r<4;r++){for(let i=0;i<330;i++){const x=rr(-10,w),y=r*256+rr(-26,8),l=rr(235,300);g.fillStyle=['#c9a76d','#a98348','#d8bb84','#8f6c3a','#bb9659'][i%5];g.globalAlpha=rr(.45,.95);g.beginPath();g.moveTo(x,y);g.lineTo(x+rr(7,15),y);g.lineTo(x+rr(-6,12),y+l);g.fill()}const s=g.createLinearGradient(0,r*256,0,r*256+60);s.addColorStop(0,'#3a240c88');s.addColorStop(1,'#3a240c00');g.globalAlpha=1;g.fillStyle=s;g.fillRect(0,r*256,w,60)}},[1,1]);
const lm=M({map:lt,bumpMap:lt,bumpScale:3,roughness:.95}),bark=tex(128,1024,(g,w,h)=>{g.fillStyle='#6a4a34';g.fillRect(0,0,w,h);for(let i=0;i<150;i++){g.fillStyle=['#4c3222','#856249','#5a3d2a'][i%3];g.globalAlpha=rr(.15,.5);g.fillRect(rr(0,w),rr(0,h),rr(1,5),rr(40,380))}g.globalAlpha=.5;g.fillStyle='#3b2619';for(let i=0;i<9;i++){g.beginPath();g.ellipse(rr(10,118),rr(0,h),rr(4,8),rr(7,15),0,0,7);g.fill()}}),trunk=M({map:bark,bumpMap:bark,bumpScale:1.5,roughness:.85});
const pole=(p,len,r,x,y,z,ro)=>add(p,cyl(r*.93,r,len,12),trunk,x,y,z,{r:ro}),H=[0,0,Math.PI/2],nep=M({color:'#b99257',roughness:.8});
const bp=tex(1024,1024,(g,w,h)=>{g.fillStyle='#3f8fb5';g.fillRect(0,0,w,h);for(let c=0;c<8;c++){const x=c*128;g.fillStyle=['#3b89af','#4797bd','#3a84a8','#4491b6'][c%4];g.fillRect(x,0,128,h);for(let q=0;q<16;q++){g.fillStyle=rnd()>.35?'#2f7296':'#74b4cf';g.globalAlpha=rr(.12,.35);g.fillRect(x+rr(4,120),rr(0,h),rr(1,4),rr(60,400))}for(let q=0;q<5;q++){g.fillStyle='#8a6a4c';g.globalAlpha=rr(.3,.7);g.beginPath();g.ellipse(x+rr(8,120),rr(0,h),rr(2,6),rr(8,40),0,0,7);g.fill()}g.globalAlpha=1;g.fillStyle='#1f4d66';g.fillRect(x,0,5,h)}},[1,1]),bpm=M({map:bp,bumpMap:bp,bumpScale:1,roughness:.75}),blue=M({color:'#2f7fa8',roughness:.6});
const nan=tex(512,640,(g,w,h)=>{g.clearRect(0,0,w,h);g.lineWidth=15;for(const k of[-1,1])for(let q=-8;q<16;q++){g.strokeStyle=k>0?'#c9a566':'#b08a4e';g.beginPath();g.moveTo(q*74,k>0?0:h);g.lineTo(q*74+h,k>0?h:0);g.stroke()}}),nanM=M({map:nan,alphaTest:.5,side:T.DoubleSide,roughness:.8});
house('la',(p,x,y,w,h,back)=>back?flat(lm,4.2)(p,x,y,w,h):flat(bpm,4)(p,x,y,w,h),(a,b)=>{for(const y of[-3.6,-2.1,-.6,.9,2.4,4.9])add(a,box(22,.1,.05,.02),nep,5.9,y,.19);pole(a,22,.13,5.9,3.75,.26,H);for(const x of[-5.03,3.72,9])pole(a,16,.19,x,1,.12);
frame(b,blue,.17,.34);add(b,box(15,.16,.12),blue,7.5,OP.y0-.55,-.05);add(b,box(15,.16,.12),blue,7.5,OP.y1+.45,-.05);add(b,new T.PlaneGeometry(W,HH),nanM,UC,YC,.03);

{const g=new T.Group(),FH=HH+.12;g.position.set(UC,OP.y1+.04,.24);b.add(g);const lp=new T.BoxGeometry(W+.16,FH,.07);worldUV(lp,0,0,W+.16,FH,3);add(g,lp,lm,0,-FH/2,.02);
for(const z of[-.05,.09]){for(const x of[-W/2-.02,-W/6,W/6,W/2+.02])add(g,cyl(.034,.034,FH,8),nep,x,-FH/2,z);for(let q=0;q<6;q++)add(g,cyl(.034,.034,W+.2,8),nep,0,-.06-q*(FH-.12)/5,z+(z<0?-.03:.03),{r:H})}
const st=[OP.u0+.16,OP.u1-.16].map(u=>{const c=new T.Group();c.position.set(u,OP.y1-2.1,.2);b.add(c);add(c,cyl(.04,.045,2.43,8),nep,0,-1.215,0);return c});
WIN.la=t=>{g.rotation.x=-1.25*seg01(t,0,.72);st.forEach(c=>c.rotation.x=-2.2*seg01(t,.45,1))}}});
// nón lá treo vách
const nl=tex(512,256,(g,w,h)=>{g.fillStyle='#e6d3a2';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){g.strokeStyle=rnd()>.5?'#cdb47a':'#f2e4bd';g.lineWidth=rr(1,4);const x=rr(0,w);g.beginPath();g.moveTo(x,0);g.lineTo(x+rr(-6,6),h);g.stroke()}g.strokeStyle='#b0925699';g.lineWidth=2;for(let y=14;y<h;y+=17){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}});add(houses.la[0],new T.ConeGeometry(.62,.42,48,1,true),M({map:nl,roughness:.8,side:T.DoubleSide}),4.42,2.05,.42,{r:[Math.PI/2-.12,0,0]});
// gỗ mộc: bàn và kệ đóng tay
const plank=tex(1024,256,woodDraw('#a57c54','#4b2f19')),raw=['#ffffff','#e3d2c2','#f6e6d6','#d9c6b4'].map(c=>M({map:plank,color:c,roughness:.88,bumpMap:plank,bumpScale:1.4}));
const d=newDesk('la');for(let q=0;q<5;q++)add(d,box(9+(q%3-1)*.05,.15,.835,.025),raw[q%4],7.1,-.08+(q%2)*.01,.42+q*.85);for(const x of[2.95,7.2,11.2])for(const z of[.3,3.95])add(d,box(.27,2.46,.27,.03),raw[1],x,-1.37,z);for(const z of[.3,3.95])add(d,box(8.5,.36,.12,.02),raw[2],7.1,-.33,z);add(d,box(8.4,.16,.12,.02),raw[3],7.1,-1.95,3.95);for(const x of[2.95,11.2])add(d,box(.12,.16,3.6,.02),raw[3],x,-1.95,2.1);
const k=newShelf('la');for(const x of[SX0,SX1])for(const z of[.2,1.24])add(k,box(.2,8.06,.2,.025),raw[1],x,-.97,z);for(const y of[3.08,...ROWS,-3.85]){for(let q=0;q<3;q++)add(k,box(y>3?SW+.5:SW+.06,.11,.415,.02),raw[(q+(y>0?1:2))%4],SC,y-.055,.45+q*.425);add(k,box(SW+.06,.17,.07,.02),raw[2],SC,y-.16,1.3)}
for(const y of[2.35,1.55,.95,-.35,-1.15,-1.8,-2.95,-3.5])add(k,box(SW,.3,.05,.015),raw[3],SC,y,.16);for(const x of[SX0,SX1])for(const y of[1.7,-1.1])add(k,box(.06,.14,1.1,.02),raw[2],x,y,.7)}
{// NHÀ TÔN: cột bê tông, tủ kính gỗ, bàn trải khăn hoa
const rt=tex(1024,1024,(g,w,h)=>{g.fillStyle='#b4c0c4';g.fillRect(0,0,w,h);for(let i=0;i<150;i++){const x=rr(0,w),y=rr(0,h),l=rr(60,420),s=g.createLinearGradient(0,y,0,y+l),rust=rnd()>.86;s.addColorStop(0,rust?'#8f512a88':'#7b8b8f55');s.addColorStop(1,rust?'#8f512a00':'#7b8b8f00');g.fillStyle=s;g.fillRect(x,y,rr(4,26),l)}for(let y=120;y<h;y+=300)for(let x=20;x<w;x+=64){g.fillStyle='#5f5a55';g.beginPath();g.arc(x,y,5,0,7);g.fill()}});rt.wrapS=rt.wrapT=T.RepeatWrapping;
const tin=new T.MeshStandardMaterial({map:rt,metalness:.35,roughness:.5,envMapIntensity:.7,side:T.DoubleSide}),iron=M({color:'#46606a',metalness:.4,roughness:.5});
const corr=(p,x,y,w,h)=>{const n=Math.max(8,Math.round(w*22)),g=new T.PlaneGeometry(w,h,n,1),q=g.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,Math.sin((q.getX(i)+x)*15.7)*.065);worldUV(g,x,y,w,h,5);g.computeVertexNormals();return add(p,g,tin,x,y,0)};

const be=M({color:'#a5a39b',roughness:.9}),white=M({color:'#dfe6e2',metalness:.2,roughness:.5});
const hoa=(bg,cs)=>tex(512,512,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);for(let a=0;a<4;a++)for(let c=0;c<4;c++){const x=a*128+(c%2?64:0)+30,y=c*128+50;for(const ox of[0,-w]){g.fillStyle=cs[2];for(let q=0;q<3;q++){g.beginPath();g.ellipse(x+ox+Math.cos(q*2.1+.6)*40,y+Math.sin(q*2.1+.6)*40,18,8,q*2.1+.6,0,7);g.fill()}g.fillStyle=cs[(a+c)%2];for(let q=0;q<5;q++){const t=q*1.257;g.beginPath();g.arc(x+ox+Math.cos(t)*17,y+Math.sin(t)*17,14,0,7);g.fill()}g.fillStyle='#f3c94f';g.beginPath();g.arc(x+ox,y,8,0,7);g.fill()}}},[1,1]);
const cloth=(p,w,h,mat,x,y,z,o={},f=5,amp=.07)=>{const g=new T.PlaneGeometry(w,h,Math.round(w*12),6),q=g.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,Math.sin(q.getX(i)*f)*amp*(1-.45*(q.getY(i)/h+.5)));g.computeVertexNormals();return add(p,g,mat,x,y,z,o)};
house('ton',corr,(a,b)=>{for(const y of[3.9,.2,-3.4]){add(a,box(22,.17,.12),wood,5.9,y,.13)}for(const y of[OP.y1+.35,OP.y0-.35])add(b,box(15,.17,.12),wood,7.5,y,-.12);for(const x of[-5,3.7,9])add(a,box(.4,16,.4,.03),be,x,1,.1);
frame(b,white,.1,.24);for(let q=1;q<6;q++)add(b,box(.045,HH,.03,.005),white,OP.u0+W*q/6,YC,.02);for(let q=1;q<9;q++)add(b,box(W,.045,.03,.005),white,UC,OP.y0+HH*q/9,.03);
const rd=hoa('#b92b3c',['#f2b6b0','#f7e3c8','#7d1a2a']);rd.repeat.set(1.2,.8);const cPiv=new T.Group();cPiv.position.set(UC,OP.y1+.08,-.2);b.add(cPiv);cloth(cPiv,W+.2,1.75,M({map:rd,side:T.DoubleSide,roughness:.9}),0,-.88,0,{},9);tonCurtain=cPiv;add(b,cyl(.03,.03,W+.5,10),white,UC,OP.y1+.08,-.2,{r:[0,0,Math.PI/2]});

{const gs=[0,1].map(e=>{const g=new T.Group(),w=W/2-.03,h=HH-.06;g.position.set(e?OP.u1+.02:OP.u0-.02,YC,.17);b.add(g);const c=corr(g,w/2,0,w,h);c.position.set(w/2,0,0);for(const x of[.04,w-.04])for(const z of[-.09,.09])add(g,box(.07,h,.05,.01),iron,x,0,z);for(const y of[-h/2+.04,0,h/2-.04])for(const z of[-.09,.09])add(g,box(w,.07,.05,.01),iron,w/2,y,z);const dg=new T.Group();g.add(dg);const L=Math.hypot(w-.1,h/2-.1),a=Math.atan2(h/2-.1,w-.1);for(const k of[-1,1])add(g,box(L,.05,.035,.008),iron,w/2,k*h/4,-.09*(e?-1:1),{r:[0,0,k*a]});return g});
WIN.ton=t=>{gs[0].rotation.y=-1.72*seg01(t,0,.9);gs[1].rotation.y=-Math.PI+1.72*seg01(t,.1,1)}}});
// tranh lịch phong cảnh
const lc=tex(420,620,(g,w,h)=>{g.fillStyle='#b3252f';g.fillRect(0,0,w,h);g.fillStyle='#f0d27a';g.fillRect(14,14,w-28,h-28);const k=g.createLinearGradient(0,30,0,360);k.addColorStop(0,'#8ec6dc');k.addColorStop(1,'#f3e3b4');g.fillStyle=k;g.fillRect(26,26,w-52,360);g.fillStyle='#5f8d86';g.beginPath();g.moveTo(26,300);g.lineTo(120,150);g.lineTo(190,250);g.lineTo(270,120);g.lineTo(394,300);g.fill();g.fillStyle='#6fa7b5';g.fillRect(26,296,w-52,90);g.fillStyle='#7a4527';g.beginPath();g.moveTo(150,336);g.quadraticCurveTo(205,362,262,336);g.lineTo(245,352);g.lineTo(168,352);g.fill();g.fillStyle='#c2543a';g.beginPath();g.moveTo(206,332);g.lineTo(206,262);g.lineTo(250,330);g.fill();g.fillStyle='#fffaf0';g.fillRect(26,398,w-52,h-424);g.fillStyle='#b3252f';g.font='600 58px Mali';g.textAlign='center';g.fillText('Tháng 9',w/2,464);g.fillStyle='#3a2414';for(let a=0;a<4;a++)for(let c=0;c<7;c++){g.fillStyle=c==6?'#b3252f':'#3a2414';g.fillRect(58+c*46,490+a*25,22,9)}});add(houses.ton[0],new T.PlaneGeometry(1,1.48),M({map:lc,roughness:.6}),4.5,2.15,.25,{r:[-.03,0,0]});
// bàn gỗ trải khăn nylon hoa
const d=newDesk('ton'),kh=hoa('#c8323a',['#f7d9c4','#f4b8a0','#2f7a4d']);kh.repeat.set(4.2,2);const kh2=kh.clone();kh2.repeat.set(4.2,.36);kh2.needsUpdate=true;const km=M({map:kh,roughness:.38}),ks=M({map:kh2,roughness:.45,side:T.DoubleSide}),tb=M({map:woodT,color:'#9a6448',roughness:.45});
add(d,box(8.9,.12,4.1),tb,7.1,-.1,2.1);add(d,box(9.06,.05,4.26,.02),km,7.1,-.024,2.1);cloth(d,9.06,.78,ks,7.1,-.4,4.27,{},4.2,.06);cloth(d,4.26,.78,ks,2.53,-.4,2.1,{r:[0,-Math.PI/2,0]},4.2,.05);
for(const x of[2.95,7.2,11.2])for(const z of[.35,3.85])add(d,box(.3,2.44,.3,.03),tb,x,-1.38,z);add(d,box(8.3,.15,.12,.02),tb,7.1,-1.95,3.85);
// tủ kính
const k=newShelf('ton'),tk1=M({map:woodV,color:'#a2583f',roughness:.28,envMapIntensity:.6}),th=M({map:woodT,color:'#a2583f',roughness:.28,envMapIntensity:.6}),gl=new T.MeshStandardMaterial({color:'#dff2ee',transparent:true,opacity:.17,roughness:.05,envMapIntensity:2,depthWrite:false});
add(k,box(SW,6.95,.06,.01),M({map:woodT,color:'#caa583',roughness:.7}),SC,-.475,.14);for(const x of[SX0,SX1]){for(const z of[.2,1.26])add(k,box(.2,8.05,.2,.03),tk1,x,-.975,z);add(k,box(.03,5.4,.9,.005),gl,x,.35,.73,{c:false})}
add(k,box(SW+.5,.12,1.6,.04),th,SC,3.02,.74);add(k,box(SW+.3,.13,1.46,.04),th,SC,2.9,.72);add(k,box(SW,.3,.07,.03),th,SC,2.7,1.32);for(const y of ROWS)add(k,box(SW-.18,.19,1.24),th,SC,y-.095,.7);
add(k,box(.075,5.05,.05,.01),tk1,SX0+.83+PITCH*2.5,.1,1.33);add(k,box(SW,.2,1.36,.03),th,SC,-2.55,.7);add(k,box(SW-.1,1.5,1.2),th,SC,-3.4,.68);for(let q=0;q<3;q++){const x=SX0+SW*(q+.5)/3;for(const y of[-3.02,-3.77]){add(k,box(SW/3-.2,.64,.06,.02),tk1,x,y,1.31);add(k,new T.SphereGeometry(.07,16,12),brass,x,y,1.38)}}add(k,box(SW+.1,.16,1.4,.03),th,SC,-4.22,.7)}
{// NHÀ TƯỜNG
const pt=tex(1024,1024,(g,w,h)=>{g.fillStyle='#ecdcae';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=rnd()>.5?'#fff3cf':'#cdb67f';g.globalAlpha=rr(.02,.09);g.beginPath();g.ellipse(rr(0,w),rr(0,h),rr(10,90),rr(6,50),rr(0,3),0,7);g.fill()}g.globalAlpha=1});pt.wrapS=pt.wrapT=T.RepeatWrapping;
const pl=M({map:pt,bumpMap:pt,bumpScale:1.2,roughness:.95}),gr=M({color:'#6f9f86',roughness:.7}),blue=M({color:'#3f7f86',roughness:.55}),iron=M({color:'#f3efe2',metalness:.2,roughness:.45});
house('tuong',flat(pl,6,.3),(a,b)=>{add(a,box(22,4.6,.03),gr,5.9,-4.2,.32);add(a,box(22,.07,.06),M({color:'#3e6b57'}),5.9,-1.9,.33);add(b,box(14.8,4.6,.03),gr,7.4,-4.2,-.02);add(b,box(14.8,.07,.06),M({color:'#3e6b57'}),7.4,-1.9,-.03);
frame(b,blue,.15,.44);add(b,box(W+.6,.14,.6),pl,UC,OP.y0-.12,-.1);const ty=OP.y1-.95;add(b,box(W,.1,.2),blue,UC,ty,.05);for(let i=1;i<6;i++)add(b,cyl(.025,.025,HH,8),iron,OP.u0+W*i/6,YC,.12);
for(const y of[-.75,.55,1.75])for(const u of[UC-W/4,UC+W/4]){add(b,new T.TorusGeometry(.34,.026,8,36),iron,u,y,.12);add(b,new T.TorusGeometry(.17,.022,8,28),iron,u,y,.12)}for(const y of[-.1,1.15])add(b,box(W,.045,.045),iron,UC,y,.12);

{const w=W/4-.012,h=ty-OP.y0-.06,leaf=p=>{for(const x of[.045,w-.045])add(p,box(.09,h,.065),blue,x,0,0);for(const y of[-h/2+.06,0,h/2-.06])add(p,box(w,.12,.065),blue,w/2,y,0);for(let y=-h/2+.2;y<h/2-.12;y+=.098)if(Math.abs(y)>.05)add(p,box(w-.14,.135,.02,.005),blue,w/2,y,0,{r:[.6,0,0]})};
const gs=[0,1].map(e=>{const g=new T.Group(),q=new T.Group();g.position.set(e?OP.u1:OP.u0,(ty+OP.y0)/2,.3);b.add(g);leaf(g);q.position.x=w+.012;g.add(q);leaf(q);return[g,q]});
WIN.tuong=t=>{const k=1.38*seg01(t,0,.9),j=1.38*seg01(t,.1,1);gs[0][0].rotation.y=-k;gs[0][1].rotation.y=2*k;gs[1][0].rotation.y=-Math.PI+j;gs[1][1].rotation.y=-2*j}}});
const dh=tex(512,512,(g,w)=>{g.fillStyle='#f7f3e6';g.beginPath();g.arc(256,256,256,0,7);g.fill();g.fillStyle='#22303a';g.font='600 58px Mali';g.textAlign='center';g.textBaseline='middle';for(let i=1;i<=12;i++){const t=i*Math.PI/6-Math.PI/2;g.fillText(i,256+Math.cos(t)*188,260+Math.sin(t)*188)}g.lineCap='round';g.strokeStyle='#22303a';for(const[t,l,q]of[[-2.05,105,15],[-.52,155,9]]){g.lineWidth=q;g.beginPath();g.moveTo(256,256);g.lineTo(256+Math.cos(t)*l,256+Math.sin(t)*l);g.stroke()}g.fillStyle='#b3252f';g.beginPath();g.arc(256,256,13,0,7);g.fill()});
{const w=houses.tuong[0];add(w,cyl(.56,.56,.14,48),M({color:'#8d3f2c',roughness:.4}),4.42,2.35,.37,{r:[Math.PI/2,0,0]});add(w,new T.CircleGeometry(.47,48),M({map:dh,roughness:.4}),4.42,2.35,.445,{c:false})}
const d=newDesk('tuong'),vn=M({map:deskT,color:'#c98a62',roughness:.4,envMapIntensity:.45}),vd=M({map:woodT,color:'#a5674a',roughness:.3,envMapIntensity:.6});
add(d,box(9.1,.2,4.35,.07),vn,7.1,-.1,2.1);add(d,box(8.8,.12,4.1,.05),vd,7.1,-.26,2.1);// hai hộc ngăn kéo hai bên, giữa chừa trống để ngồi
const keo=(x,y,w,h)=>{add(d,box(w,h,.1,.03),vn,x,y,3.8);add(d,box(w-.26,h-.24,.05,.02),vd,x,y,3.85);add(d,cyl(.13,.13,.03,24),brass,x,y+.03,3.885,{r:[Math.PI/2,0,0]});add(d,new T.TorusGeometry(.1,.021,8,24),brass,x,y-.04,3.92)};
for(const[x0,x1]of[[2.86,4.72],[9.48,11.34]]){const c=(x0+x1)/2,w=x1-x0;add(d,box(w-.1,2.28,.08),vd,c,-1.46,.3);add(d,box(w-.1,2.28,.1),vd,c,-1.46,3.7);
for(const[x,e]of[[x0+.09,-1],[x1-.09,1]]){add(d,box(.1,2.28,3.5,.01),vd,x,-1.46,2);for(const z of[.24,3.76])add(d,box(.18,2.28,.18),vn,x,-1.46,z);for(const y of[-.42,-1.44,-2.48])add(d,box(.17,.2,3.5),vn,x,y,2);for(const y of[-.93,-1.96])add(d,box(.05,.6,2.9,.02),vn,x+e*.05,y,2)}
for(const[y,h]of[[-.65,.56],[-1.24,.56],[-1.98,.86]])keo(c,y,w-.4,h);add(d,box(w,.13,.18),vn,c,-2.53,3.78)}
add(d,box(4.8,.5,.1),vd,7.1,-.57,3.68);for(const x of[5.92,8.28])keo(x,-.6,2.2,.48);add(d,box(4.8,.3,.08),vd,7.1,-.47,.3);
const k=newShelf('tuong');for(let i=0;i<7;i++)add(k,box(SW/7+.004,7.9,.1,.012),M({map:woodV,color:['#a06a50','#965f47','#a87258'][i%3],roughness:.45}),SX0+SW/7*(i+.5),-.95,.42);
for(const x of[SX0,SX1]){add(k,box(.24,8.05,1.35),vn,x,-.975,.68);add(k,box(.12,6.1,.04,.02),vd,x,-.75,1.37);add(k,box(.34,.3,.1,.03),vn,x,2.7,1.38)}
add(k,box(SW+.7,.1,1.66,.04),vn,SC,3.03,.74);add(k,box(SW+.5,.12,1.54,.05),vd,SC,2.93,.72);add(k,box(SW+.3,.14,1.44,.05),vn,SC,2.81,.7);for(const y of[...ROWS,-3.85])add(k,box(SW-.18,.19,1.3),vn,SC,y-.095,.68);add(k,box(SW-.2,.95,.1),vd,SC,-4.47,1.28);add(k,box(SW+.46,.24,1.5,.04),vn,SC,FLOOR+.12,.72)}
// ---------- sàn nhà: đất nện, xi măng, gạch bông
const floors={};{const lay=(k,t,s,o)=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(48/s,24/s);const m=add(S,new T.PlaneGeometry(48,24),M({map:t,...o}),4,FLOOR,10,{r:[-Math.PI/2,0,0],c:false});floors[k]=m};
const mott=(g,w,h,n,cs,a)=>{for(let i=0;i<n;i++){const x=rr(0,w),y=rr(0,h),a1=rr(8,70),b1=rr(6,40);g.fillStyle=cs[i%cs.length];g.globalAlpha=rr(.03,a);for(const ox of[-w,0,w])for(const oy of[-h,0,h]){if(x+ox<-80||x+ox>w+80||y+oy<-80||y+oy>h+80)continue;g.beginPath();g.ellipse(x+ox,y+oy,a1,b1,0,0,7);g.fill()}}g.globalAlpha=1};
const dat=tex(1024,1024,(g,w,h)=>{g.fillStyle='#a47c52';g.fillRect(0,0,w,h);mott(g,w,h,700,['#8a6440','#bd9468','#96704a','#c49d72'],.16);for(let i=0;i<900;i++){g.fillStyle=rnd()>.5?'#7d5a3888':'#cdaa8088';g.beginPath();g.arc(rr(0,w),rr(0,h),rr(1,3.4),0,7);g.fill()}g.strokeStyle='#6d4c2e66';g.lineWidth=2;for(let i=0;i<14;i++){let x=rr(80,w-80),y=rr(80,h-80);g.beginPath();g.moveTo(x,y);for(let q=0;q<5;q++){x+=rr(-34,34);y+=rr(-26,26);g.lineTo(x,y)}g.stroke()}});lay('la',dat,7,{bumpMap:dat,bumpScale:1.6,roughness:1});
const xm=tex(1024,1024,(g,w,h)=>{g.fillStyle='#84827c';g.fillRect(0,0,w,h);mott(g,w,h,620,['#6f6d68','#96938b','#7a756b','#8d8a83'],.17);g.fillStyle='#6f716e';g.fillRect(0,0,w,5);g.fillRect(0,0,5,h);g.fillStyle='#b7b9b4';g.fillRect(0,5,w,3);g.fillRect(5,0,3,h)});lay('ton',xm,6,{roughness:.7});
const gb=tex(1024,1024,(g,w,h)=>{const q=w/4;for(let a=0;a<4;a++)for(let c=0;c<4;c++){g.save();g.translate(a*q+q/2,c*q+q/2);const R=q/2;g.fillStyle='#eee9da';g.fillRect(-R,-R,q,q);g.fillStyle='#2d5c94';for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2);g.beginPath();g.moveTo(-R,-R);g.arc(-R,-R,R*.62,0,Math.PI/2);g.fill();g.fillStyle='#eee9da';g.beginPath();g.moveTo(-R,-R);g.arc(-R,-R,R*.44,0,Math.PI/2);g.fill();g.fillStyle='#6f9cc2';g.beginPath();g.moveTo(-R,-R);g.arc(-R,-R,R*.27,0,Math.PI/2);g.fill();g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(R*.3,-R*.35,0,-R*.86);g.quadraticCurveTo(-R*.3,-R*.35,0,0);g.fill();g.fillStyle='#2d5c94';g.restore()}g.fillStyle='#d9a441';g.beginPath();g.arc(0,0,R*.15,0,7);g.fill();g.strokeStyle='#a89c80';g.lineWidth=3;g.strokeRect(-R,-R,q,q);g.restore()}});const gd=tex(1024,1024,(g,w,h)=>{const q=w/4;for(let a=0;a<4;a++)for(let c=0;c<4;c++){g.fillStyle=['#a9583a','#b4633f','#9d5035','#ae6146','#a4553c'][(a*3+c*7)%5];g.fillRect(a*q,c*q,q,q);for(let i=0;i<60;i++){g.fillStyle=rnd()>.5?'#7f3e28':'#c67d58';g.globalAlpha=rr(.05,.2);g.beginPath();g.ellipse(a*q+rr(10,q-10),c*q+rr(10,q-10),rr(3,34),rr(2,20),0,0,7);g.fill()}g.globalAlpha=1;g.strokeStyle='#5b3324';g.lineWidth=7;g.strokeRect(a*q,c*q,q,q)}});lay('go',gd,6.4,{roughness:.75});lay('tuong',gb,6,{roughness:.45})}
// ---------- NHÀ GỖ: cột tròn kê đá, vách ván đố, chấn song tiện
{const lim=M({map:woodV,color:'#a5613f',roughness:.42,envMapIntensity:.5}),limH=M({map:woodT,color:'#a5613f',roughness:.42,envMapIntensity:.5}),van=tex(1024,1024,(g,w,h)=>{g.save();g.translate(w,0);g.rotate(Math.PI/2);woodDraw('#8a5230','#341a0b')(g,h,w);g.restore();for(let x=0;x<w;x+=128){g.fillStyle='#2a140a';g.fillRect(x,0,4,h);g.fillStyle='#b9764a55';g.fillRect(x+4,0,3,h)}},[1,1]),vm=M({map:van,bumpMap:van,bumpScale:1,roughness:.55}),da=M({color:'#8f8d86',roughness:.95});
const tien=(h,r)=>{const u=[[.5,0],[.95,.03],[.95,.06],[.55,.085],[.8,.12],[1,.2],[.86,.29],[.5,.36],[.72,.39],[.5,.42],[.56,.5]],a=[...u,...u.slice(0,-1).reverse().map(([x,y])=>[x,1-y])];return new T.LatheGeometry(a.map(([x,y])=>new T.Vector2(x*r,(y-.5)*h)),16)};
const cham=(w0,h0)=>tex(w0,h0,(g,w,h)=>{g.fillStyle='#4b2a1a';g.fillRect(0,0,w,h);const n=Math.round(w/h/1.6);for(let i=0;i<n;i++){const cx=(i+.5)*w/n,cy=h/2,R=h*.3;for(const[c,o]of[['#1f0f07',3],['#9a6440',0]]){g.strokeStyle=c;g.lineWidth=h*.055;g.lineCap='round';for(const e of[-1,1]){g.beginPath();for(let t=0;t<9;t+=.25){const q=R*(1-t/10);g.lineTo(cx+e*(R*1.25+Math.cos(t)*q*.62)+o,cy+Math.sin(t)*q*.8+o)}g.stroke()}for(let q=-2;q<3;q++){g.beginPath();g.ellipse(cx+q*R*.2+o,cy-Math.abs(q)*-3+o,R*.13,R*.55,q*.42,0,7);g.stroke()}}}g.strokeStyle='#86552f';g.lineWidth=5;g.strokeRect(6,6,w-12,h-12)});
house('go',flat(vm,4.6),(a,b)=>{for(const y of[3.75,1.15,-1.9,-4.72])add(a,box(22,y>3?.34:.24,.16,.03),limH,5.9,y,.2);for(const x of[5.55,7.35])add(a,box(.2,9,.14,.03),lim,x,-.5,.2);for(const x of[-5.02,3.72,9.1]){add(a,cyl(.29,.33,16,28),lim,x,3.2,.02);add(a,cyl(.4,.5,.3,28),da,x,-4.86,.02)}
frame(b,lim,.2,.42);for(const y of[OP.y0-.6,OP.y1+.5])add(b,box(15,.24,.14,.03),limH,7.5,y,-.06);const ph=.95,sh=HH-ph-.16;add(b,box(W,ph,.1),limH,UC,OP.y0+ph/2,.02);for(const e of[-1,1])add(b,box(W/2-.3,ph-.3,.08,.03),limH,UC+e*W/4,OP.y0+ph/2,-.03);add(b,box(W,.16,.26,.03),limH,UC,OP.y0+ph+.08,.03);const tg=tien(sh,.105);for(let q=0;q<8;q++)add(b,tg,lim,OP.u0+W*(q+.5)/8,OP.y0+ph+.16+sh/2,.03);

{const pm1=M({map:woodV,color:'#c98a5c',roughness:.45,envMapIntensity:.5}),pm2=M({map:woodT,color:'#dba06e',roughness:.5}),g=new T.Group(),w=W+.3,h=HH+.24,z=-.3;b.add(g);add(g,box(w,h,.06,.01),pm1,0,0,0);for(const x of[-w/2+.09,0,w/2-.09])add(g,box(.17,h,.11,.02),pm1,x,0,0);for(const y of[-h/2+.1,-.75,.95,h/2-.1])add(g,box(w,.19,.105,.02),pm2,0,y,0);for(const e of[-1,1])for(const[y,q]of[[-1.62,1.1],[.1,1.1],[1.68,.92]])add(g,box(w/2-.42,q,.09,.03),pm2,e*w/4,y,-.01);add(g,new T.TorusGeometry(.11,.022,8,24),brass,-w/2+.3,.1,-.1);
for(const y of[OP.y0-.2,OP.y1+.2])add(b,box(W*2+.7,.13,.24,.02),limH,UC+W/2+.05,y,z+.02);WIN.go=t=>g.position.set(UC+W*.94*seg01(t,0,1),YC,z)}});
// gỗ gụ gần đen: án thư chân quỳ và giá sách con tiện
const gu=M({map:woodT,color:'#6b4131',roughness:.27,envMapIntensity:.75}),guV=M({map:woodV,color:'#6b4131',roughness:.27,envMapIntensity:.75}),d=newDesk('go'),c1=M({map:cham(2048,150),roughness:.4});
add(d,box(9.1,.16,4.3,.05),gu,7.1,-.08,2.1);add(d,box(8.8,.14,4.05,.04),gu,7.1,-.23,2.1);add(d,box(8.5,.62,.12,.02),gu,7.1,-.58,3.86);const cp=add(d,new T.PlaneGeometry(8.3,.56),c1,7.1,-.58,3.93,{c:false});add(d,box(.12,.62,3.6,.02),gu,2.95,-.58,2.1);
for(const x of[2.98,7.1,11.2])for(const z of[.35,3.75]){const e=x<4?-1:x>10?1:0,c=new T.CatmullRomCurve3([[0,-.3,0],[e*.1,-.95,.09],[e*.05,-1.6,.02],[e*-.02,-2.1,-.02],[e*.2,-2.5,.16]].map(v=>V(v[0],v[1],z>1?v[2]:-v[2])));add(d,new T.TubeGeometry(c,24,.21,10),guV,x,0,z);const f=add(d,new T.SphereGeometry(.25,16,12),guV,x+e*.2,-2.44,z+(z>1?.16:-.16));f.scale.set(1.15,.62,1.15)}
const k=newShelf('go');for(let q=0;q<5;q++)add(k,box(SW/5+.004,6.95,.07,.01),M({map:woodV,color:['#5d3a2c','#67412f'][q%2],roughness:.5}),SX0+SW/5*(q+.5),-.475,.16);
for(const x of[SX0,SX1]){add(k,box(.2,8.05,.2,.03),guV,x,-.975,.2);for(const[y0,y1]of[[2.86,.55],[.36,-2.15],[-2.34,-3.85],[-4.04,-5]])add(k,tien(y0-y1,.17),guV,x,(y0+y1)/2,1.24)}
add(k,box(SW+.6,.13,1.62,.05),gu,SC,3.015,.74);add(k,box(SW+.4,.12,1.5,.04),gu,SC,2.9,.72);for(const y of[...ROWS,-3.85])add(k,box(SW+.24,.19,1.34,.03),gu,SC,y-.095,.7);add(k,new T.PlaneGeometry(SW-.2,.36),M({map:cham(2048,110),roughness:.4}),SC,2.66,1.33);add(k,box(SW-.2,.36,.05,.01),gu,SC,2.66,1.3);add(k,new T.PlaneGeometry(SW-.2,.44),M({map:cham(2048,130),roughness:.4}),SC,-4.25,1.35);add(k,box(SW-.2,.44,.05,.01),gu,SC,-4.25,1.32)}
// ---------- ánh sáng
const sun=new T.DirectionalLight();sun.castShadow=true;sun.shadow.mapSize.set(mem?1024:2048,mem?1024:2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:11,bottom:-11,near:1,far:48});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=5;const hemi=new T.HemisphereLight(),fill=new T.DirectionalLight('#fff4e2');fill.position.set(3,7,16);const fire=new T.PointLight('#ff9d45',0,60,.95);fire.castShadow=true;fire.shadow.mapSize.set(1024,1024);fire.shadow.bias=-.004;fire.shadow.normalBias=.04;fire.shadow.radius=6;fire.shadow.camera.near=.3;const bounce=new T.PointLight('#ffd9a0',0,60,.9);
const spot=new T.SpotLight('#ffcf85',0,40,1.1,.8,1);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.001;S.add(sun,sun.target,hemi,fill,fire,bounce,spot,spot.target);
const chan={};for(const k in houses){const g=new T.Group(),m=M({color:'#3a2a1c'});houses[k][1].add(g);add(g,new T.BoxGeometry(4.6,7,.08),m,8.9,6.7,.5);add(g,new T.BoxGeometry(18,60,.08),m,28.4,10,.5);chan[k]=g}
const TIME={sang:{d:[10,-4.4,-5],sc:'#ffd9a4',s:3.7,h:['#eef3ff','#b08f68',.8],f:.5,e:.2,r:0,l:0,sky:'#ffffff',x:1},trua:{d:[9.4,-5.4,-5],sc:'#fff3dc',s:3.1,h:['#ffffff','#bfa27a',.85],f:.55,e:.24,r:0,l:0,sky:'#ffffff',x:1},toi:{d:[10,-5,-5],sc:'#8fb0f2',s:.7,h:['#7f93c8','#40344a',.5],f:.16,e:.09,r:0,l:1,sky:'#1c2b4d',x:1.08}};
const FIRE=()=>hk=='go'?30:18;let hk='la',tk='sang',port=null;
let flashPower=0,nextBoltAt=performance.now()+6500,boltLeft=0;
const tmpColA=new T.Color(),tmpColB=new T.Color();
const night=()=>TIME[tk].l>0;
const lampLevel=()=>{
  if(night())return 1;
  if(activeWx.storm)return .72;
  if(activeWx.sunMul<=.36&&WT[hk]<.38)return .52;
  return 0;
};

function applyAtmosphere(){
  const t=TIME[tk],wx=activeWx,o=WT[hk],isN=night(),lampK=lampLevel();
  const sunScale=isN?(wx.cloudCover>.75?.45:1):Math.max(.14,wx.sunMul);
  const fl=flashPower;

  // Màu & cường độ ánh sáng mặt trời / trăng theo thời tiết thực tế
  tmpColA.set(t.sc);
  if(!isN&&wx.indoorTint)tmpColA.lerp(tmpColB.set(wx.indoorTint),.42);
  if(fl>.01)tmpColA.lerp(tmpColB.set('#c8e4ff'),Math.min(1,fl*.85));
  sun.color.copy(tmpColA);
  sun.intensity=t.s*sunScale*(.06+.94*o)+fl*(isN?3.4:4.2)*(.15+.85*o);

  tmpColA.set(t.h[0]);
  if(!isN&&wx.indoorTint)tmpColA.lerp(tmpColB.set(wx.indoorTint),.38);
  if(fl>.01)tmpColA.lerp(tmpColB.set('#b8dbff'),Math.min(1,fl*.7));
  hemi.color.copy(tmpColA);
  hemi.groundColor.set(t.h[1]);
  const overcastLift=isN?1:(wx.sunMul<.55?.84+wx.sunMul*.24:1);
  hemi.intensity=t.h[2]*(isN?1:(.62+.38*o)*overcastLift)+fl*.75;

  fill.intensity=t.f*(isN?1:(.7+.3*o)*overcastLift)+fl*.35;
  S.environmentIntensity=t.e*1.6*(isN?1:(.75+.25*o)*overcastLift);
  R.toneMappingExposure=t.x*(isN?1:wx.storm?.94:wx.sunMul>1.15?1.04:1);

  // Đèn dầu / đèn bàn: tự sáng ấm áp khi tối hoặc khi trời mưa bão âm u ngoài cửa
  const showLamp=lampK>.01;
  bulb.visible=inner.visible=flame.visible=flame2.visible=showLamp;
  glows.forEach(g=>{g.visible=showLamp;g.material.opacity=g.userData.o*(isN?1:.72)});
  shade.emissiveIntensity=showLamp?.55*lampK:0;
  glass.emissive.set('#ff9a3c');
  glass.emissiveIntensity=showLamp?.4*lampK:0;

  // Bầu trời & khung cảnh cây cối / nhà hàng xóm bên ngoài cửa sổ
  drawSkyBackdrop(tk,wx);
  const pal=(SKY_PAL[tk]&&SKY_PAL[tk][wx.skyTone])||SKY_PAL[tk].clear;
  skyTopMat.color.set(pal[1]);
  skyMainMat.color.set('#ffffff');
  if(fl>.01){
    tmpColA.set('#ffffff').lerp(tmpColB.set('#d2ebff'),fl*.6);
    skyMainMat.color.copy(tmpColA);
  }

  // Nhuộm ánh sáng tự nhiên lên lớp cây/nhà ngoài cửa sổ theo buổi & thời tiết
  const viewHex=isN
    ?(wx.storm?'#26344a':'#344769')
    :wx.storm?'#6d7b8c'
    :wx.rain>.6?'#8796a4'
    :wx.fog>.6?'#c4cfd4'
    :wx.skyTone==='foehn'?'#f7dfc0'
    :wx.skyTone==='autumn'?'#f7ead3'
    :wx.sunMul<.5?'#aebbc7'
    :'#ffffff';
  tmpColA.set(viewHex);
  if(fl>.01)tmpColA.lerp(tmpColB.set('#dceeff'),fl*.75);
  viewMats.forEach(m=>m.color.copy(tmpColA));

  // Đèn cửa sổ nhà hàng xóm (Nhà tôn) sáng ấm khi tối hoặc trời mưa bão mù mịt
  const nbGlow=isN?.92:(wx.storm?.58:wx.sunMul<.3?.28:0);
  tonWinGlows.forEach(m=>m.opacity=nbGlow);

  // Mây trôi
  const cc=wx.cloudCover||0;
  cMat1.opacity=Math.min(.92,cc*(isN?.58:.86));
  cMat2.opacity=Math.min(.82,cc*(isN?.46:.72));
  const cHex=isN
    ?(wx.cloudDark>.5?'#141e2e':'#2d4261')
    :wx.cloudDark>.7?'#4f5e6e'
    :wx.cloudDark>.45?'#7f8f9e'
    :wx.skyTone==='foehn'?'#f5dfc2'
    :wx.skyTone==='autumn'?'#fff4e0'
    :'#ffffff';
  tmpColA.set(cHex);
  if(fl>.01)tmpColA.lerp(tmpColB.set('#d8ecff'),fl*.8);
  cMat1.color.copy(tmpColA);cMat2.color.copy(tmpColA);

  // Sương mù / nồm ẩm
  const fg=wx.fog||0;
  fogLayers.forEach((f,i)=>{
    f.e.visible=fg>.04;
    f.m.opacity=fg*(.22+i*.11)*(isN?.55:1);
    f.m.color.set(isN?'#3b4f66':wx.skyTone==='humid'?'#dfe8e6':'#edf3f5');
  });

  // Mưa rào / mưa phùn / bắn bậu cửa
  const rn=wx.rain||0,dr=wx.drizzle||0;
  rainLines.visible=rn>.05;
  rainGeo.setDrawRange(0,Math.floor(RAIN_N*Math.min(1,rn))*2);
  rainMat.opacity=(isN?.32:.48)*(.55+.45*rn);
  rainMat.color.set(isN?'#8fb4db':'#e2eef7');

  drizLines.visible=dr>.05;
  drizGeo.setDrawRange(0,Math.floor(DRIZ_N*Math.min(1,dr))*2);
  drizMat.opacity=(isN?.24:.38)*(.5+.5*dr);
  drizMat.color.set(isN?'#85a2bf':'#dde7ef');

  sillSpray.visible=rn>.32&&o>.15;
  sillMat.opacity=(isN?.32:.55)*rn*o;

  // Lá vàng bay / cánh hoa xuân
  const lAmt=wx.leaves||0,pAmt=wx.petals||0;
  const dAmt=Math.max(lAmt,pAmt);
  driftMesh.visible=dAmt>.05;
  if(dAmt>.05){
    driftMesh.count=Math.max(6,Math.floor(DRIFT_N*Math.min(1,dAmt)));
    tintDrift(pAmt>lAmt?'petals':'leaves');
    driftMat.color.set(isN?'#667896':'#ffffff');
  }

  // Luồng nắng xiên & hạt bụi nắng bên trong phòng
  const sh=(!isN&&(wx.shaft||0)>0)?(wx.shaft||0)*o:0;
  sunShaft.visible=sh>.03;
  shaftMat.opacity=sh*(wx.skyTone==='hot'||wx.skyTone==='foehn'?.26:.19);
  shaftMat.color.set(wx.skyTone==='foehn'?'#ffd48a':wx.skyTone==='hot'?'#ffdf96':wx.skyTone==='autumn'?'#ffe5b0':'#fff2cc');

  const du=(!isN&&(wx.dust||0)>0&&o>.2)?(wx.dust||0)*o:0;
  dustPoints.visible=du>.05;
  dustMat.opacity=Math.min(.75,du*.72);

  if(!wx.storm){boltMat.opacity=0;boltLeft=0}
  aim();
}

function setTime(k){
  tk=k;const t=TIME[k];
  const d=new T.Vector3(...t.d).normalize(),c=new T.Vector3(port?4:0,-.5,1);
  sun.target.position.copy(c);sun.position.copy(c).addScaledVector(d,-24);
  for(const h in WIN)winApply(h);
  applyAtmosphere();
  press('#time',k);
  R.shadowMap.needsUpdate=true;
  wake(.5);
}

function setWeather(wx){
  if(!wx)return;
  const w=wx.weather?wx.weather:wx;
  activeWx={...DEFAULT_WX,...w,landscape:wx.landscape||w.landscape||activeWx.landscape||'village'};
  applyAtmosphere();
  R.shadowMap.needsUpdate=true;
  wake(.6);
}

function winApply(k){
  WIN[k](WT[k]);
  chan[k].position.y=60*WT[k];
  if(k==hk)applyAtmosphere();
}
gsap.ticker.lagSmoothing(0);
const winLabel=()=>{$('#win').setAttribute('aria-label',winOpen[hk]?'Đóng cửa sổ':'Mở cửa sổ')},winOpen={la:true,ton:true,tuong:true,go:true};
function winToggle(){const k=hk,v=winOpen[k]=!winOpen[k];winLabel();if(ctx.onWindow)ctx.onWindow(v);gsap.killTweensOf(WT,k);let fr=0;const step=()=>{winApply(k);fr++;fire.shadow.autoUpdate=fr%6==1;if(fr%2)R.shadowMap.needsUpdate=true;wake()},end=()=>{winApply(k);fire.shadow.autoUpdate=true;R.shadowMap.needsUpdate=true;wake()};if(calm){WT[k]=+v;return end()}gsap.to(WT,{[k]:+v,duration:{la:1.5,ton:1.15,tuong:1.3,go:1.1}[k],ease:k=='go'?'power2.inOut':v?'power1.inOut':'power2.in',onUpdate:step,onComplete:end,onInterrupt:end})}
function aim(){desk.updateMatrixWorld(true);const o=hk=='la'||hk=='go',lk=lampLevel(),on=lk>.01;if(port){cup.position.set(o?5.42:5.52,DY,o?1.88:2.32);cup.scale.setScalar(1.06)}else{cup.position.set(3.75,DY,.95);cup.scale.setScalar(1.25)}fire.visible=on&&o;fire.intensity=fire.visible?FIRE()*lk:0;fire.position.copy(hk=='go'?bao.localToWorld(V(0,.85,0)):oil.localToWorld(V(0,1.3,0)));
spot.visible=on&&!o;spot.intensity=spot.visible?30*lk:0;const a=head.localToWorld(V(0,-.1,0)),b=head.localToWorld(V(0,-3,0));spot.position.copy(a);spot.target.position.copy(b);spot.angle=1.3;spot.penumbra=.55;spot.color.set(hk=='ton'?'#fff0d2':'#ffd591');
bounce.visible=spot.visible;bounce.intensity=bounce.visible?9*lk:0;bounce.color.set(hk=='ton'?'#dcebdc':'#ffb27a');bounce.position.copy(a).setY(DY+1.5).add(V(-.4,0,1.2))}
function setHouse(k){hk=k;for(const h in houses)houses[h].forEach(g=>g.visible=h==k);for(const h in desks)desks[h].visible=h==k;for(const h in radios)radios[h].visible=h==k;for(const h in shelves){shelves[h].visible=h==k;floors[h].visible=h==k}oil.visible=k=='la';bao.visible=k=='go';lamp.visible=k!='la'&&k!='go';pile.visible=k!='ton';winApply(k);winLabel();press('#house',k);if(ctx.onWindow)ctx.onWindow(winOpen[k]);R.shadowMap.needsUpdate=true;wake()}
const press=(s,k)=>$$(s+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==k));
// ---------- sách
const coBia=[],duBia=Promise.all(BOOKS.map((_,i)=>new Promise(k=>coBia[i]=k)));const BG=new T.BoxGeometry(1.39,1.8,.17),ld=new T.TextureLoader(),items=BOOKS.map((b,i)=>{const t=ld.load(b.cover,()=>{coBia[i]();wake()},undefined,()=>coBia[i]());t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const c=M({color:b.bg,roughness:.5}),m=new T.Mesh(BG,[paper,c,paper,paper,M({map:t,roughness:.42}),c]);m.castShadow=m.receiveShadow=true;S.add(m);const col=i%5,row=i<5?0:1,p=new T.Vector3(SX0+.83+col*PITCH,ROWS[row]+.905,.62);return{b,m,p,row,dim:false}});
let cur=-1;const homeQ=new T.Quaternion().setFromEuler(new T.Euler(-.06,0,0));
function target(i){const o=items[i];if(i!=cur){const p=o.p.clone();if(o.dim)p.z-=.3;return{p,q:homeQ,s:1}}desk.updateMatrixWorld(true);return{p:slot.getWorldPosition(new T.Vector3()),q:slot.getWorldQuaternion(new T.Quaternion()),s:1.58}}
// h: mức nhô ra khi rê chuột, 0 là nằm yên
function rest(i,h=0){const o=items[i],t=target(i);o.h=h;o.m.position.copy(t.p);o.m.quaternion.copy(t.q);o.m.scale.setScalar(t.s);if(h){o.m.position.y+=.07*h;o.m.position.z+=(i==cur?.26:.43)*h;o.m.rotateX(-.07*h);if(i!=cur)o.m.rotateY(.14*h)}R.shadowMap.needsUpdate=true;wake()}
const nudge=(i,h,d=.22)=>{const o=items[i];if(!o||(o.k!==undefined&&o.k<1)||(o.h||0)==h)return;gsap.killTweensOf(o);if(calm)return rest(i,0);gsap.to(o,{h,duration:d,ease:'power2.out',onUpdate:()=>rest(i,o.h)})};
// sách rút thẳng khỏi kệ, bay một đường cong rồi đặt xuống giá, chạm giá thì lắc nhẹ
const bz=(a,b,c,d,k)=>{const u=1-k;return a*u*u*u+3*b*u*u*k+3*c*u*k*k+d*k*k*k},tq=new T.Quaternion(),te=new T.Euler();
function fly(i,dur,from,delay=0){const o=items[i],t=target(i);gsap.killTweensOf(o);if(from)o.m.position.copy(from);const p0=o.m.position.clone(),q0=o.m.quaternion.clone(),s0=o.m.scale.x,far=p0.distanceTo(t.p)>1,lay=i==cur;if(calm||!dur){o.k=1;return rest(i)}
const out=V(0,.12,2.3),up=V(0,.95,lay?1.9:3),a=p0.clone().add(from?V(0,.3,.6):lay?out:up),b=t.p.clone().add(lay?up:out),yaw=(t.p.x>p0.x?1:-1)*.55;o.k=0;o.h=0;
const put=()=>{const k=o.k;for(const c of['x','y','z'])o.m.position[c]=far?bz(p0[c],a[c],b[c],t.p[c],k):p0[c]+(t.p[c]-p0[c])*k;o.m.quaternion.slerpQuaternions(q0,t.q,k);if(far){const w=Math.sin(k*Math.PI);o.m.quaternion.multiply(tq.setFromEuler(te.set(-.16*w,yaw*w,-yaw*.22*w)))}o.m.scale.setScalar(s0+(t.s-s0)*k);R.shadowMap.needsUpdate=true;wake()};
const rock=()=>{if(!far||!lay)return rest(i);o.k=1;gsap.to(o,{duration:.42,ease:'none',onUpdate(){const v=this.progress();rest(i);o.m.rotateX(.05*Math.sin(v*Math.PI*3)*(1-v)*(1-v))},onComplete:()=>rest(i)})};
gsap.to(o,{k:1,delay,duration:far?dur:.25,ease:far?'power2.inOut':'power2.out',onUpdate:put,onComplete:rock})}
// màn dọc không có kệ: cuốn cũ trượt ra một bên, cuốn mới vào từ bên kia
function slide(i){if(i==cur)return;const old=cur,d=i>old?1:-1;items.forEach((x,j)=>{if(j!=old&&j!=i){gsap.killTweensOf(x);x.k=1;x.m.visible=false}});cur=i;const o=items[old],n=items[i],t=target(i);n.m.visible=true;n.m.quaternion.copy(t.q);n.m.scale.setScalar(t.s);$$('[data-i]').forEach(e=>e.setAttribute('aria-current',+e.dataset.i==i));
if(calm){o.m.visible=false;return fly(i,0)}fly(i,.62,t.p.clone().add(V(d*5.6,.2,1.4)));gsap.killTweensOf(o);const x0=o.m.position.x,z0=o.m.position.z,r0=o.m.quaternion.clone();o.k=0;gsap.to(o,{k:1,duration:.42,ease:'power2.in',onUpdate(){o.m.position.x=x0-d*5.6*o.k;o.m.position.z=z0+o.k;o.m.quaternion.copy(r0);o.m.rotateY(-d*.5*o.k);R.shadowMap.needsUpdate=true;wake()},onComplete(){o.m.visible=false;R.shadowMap.needsUpdate=true;wake()}})}
function pick(i,dur=.95){if(i==cur)return;const old=cur;cur=i;if(old>=0)fly(old,dur*.92);fly(i,dur,null,old>=0&&dur?.07:0);$$('[data-i]').forEach(e=>e.setAttribute('aria-current',+e.dataset.i==i));wake(1)}
// ---------- nút HTML gắn vào vị trí 3D
$('#pins').innerHTML='<button class="pin" id="win"></button>'+BOOKS.map((b,i)=>`<button class="pin bk" data-i="${i}" aria-label="${b.name}, ${b.vol}${b.teacher?', sách giáo viên':''}"><span>Lớp ${b.grade}<i>, </i><br>${b.vol}</span></button>`).join('')+'<button class="pin hit" id="cas" aria-label="Mở bảng âm thanh"></button>';
$('#strip').innerHTML=BOOKS.map((b,i)=>`<button data-i="${i}" aria-label="${b.name}, ${b.vol}"><img src="${b.cover}" alt="">Lớp ${b.grade}<br>${b.vol}</button>`).join('');
let vw=1,vh=1;const px=v=>{const p=v.clone().project(cam);return[(p.x+1)*vw/2,(1-p.y)*vh/2]};
const rect=(e,a,b)=>{const[p,q]=[px(a),px(b)],x=Math.min(p[0],q[0]),y=Math.min(p[1],q[1]);e.style.cssText+=`;transform:translate(${x}px,${y}px);width:${Math.abs(p[0]-q[0])}px;height:${Math.abs(p[1]-q[1])}px`};
function pins(){cam.updateMatrixWorld();S.updateMatrixWorld(true);$('#pins').classList.toggle('nar',px(V(PITCH,0,1.3))[0]-px(V(0,0,1.3))[0]<124);$('#library-view').classList.toggle('chat',px(V(PITCH,0,1.3))[0]-px(V(0,0,1.3))[0]<76);items.forEach((o,i)=>rect($$('.bk')[i],V(o.p.x-.7,ROWS[o.row]+1.82,.75),V(o.p.x+.7,ROWS[o.row]-.08,1.3)));
{const q=[];for(const u of[OP.u0,OP.u1])for(const y of[OP.y0,OP.y1])q.push(px(side.localToWorld(V(u,y,0))));const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]),x0=Math.max(0,Math.min(...xs)),y0=Math.max(0,Math.min(...ys)),x1=Math.min(vw,Math.max(...xs)),y1=Math.min(vh,Math.max(...ys));$('#win').style.cssText=`transform:translate(${x0}px,${y0}px);width:${Math.max(0,x1-x0)}px;height:${Math.max(0,y1-y0)}px`}
rect($('#cas'),cas.localToWorld(V(-1.3,1.65,.9)),cas.localToWorld(V(1.3,.02,.9)));
rect($('#up'),slot.localToWorld(V(-1.09,1.42,.14)),slot.localToWorld(V(1.09,-1.42,.14)));}
function size(){if(!stage.clientWidth)return;const p=innerWidth/innerHeight<.95||innerWidth<800;$('#library-view').classList.toggle('pt',p);vw=stage.clientWidth;vh=stage.clientHeight;if(p!==port){port=p;shelf.visible=!p;items.forEach((o,i)=>o.m.visible=!p||i==cur);side.position.set(p?4.7:-5.1,0,p?-.2:0);back.position.x=p?9.8:0;side.rotation.y=p?-2.62:-2.2;cas.position.set(p?5.55:6.5,p?1.8:1.42,0);cas.scale.setScalar(p?.58:.92);desk.position.x=p?-.2:0;for(const h in desks)desks[h].position.set(p?0:.75,DY,.42);stand.position.x=p?3.92:5.3;aim();items.forEach((_,i)=>fly(i,0));setTime(tk)}
const a=vw/vh,far=Math.min(1,Math.max(0,(a-1.1)/.35));lamp.position.x=p?6.15:7.3+far*.45;lamp.rotation.y=p?.25:0;lamp.scale.setScalar(p?.85:1);oil.position.x=bao.position.x=p?5.95:6.95+far*.5;aim();R.shadowMap.needsUpdate=true;const w=p?Math.max(4.7,6.6*a):Math.max(17.2,10.8*a),c=p?V(4.15,-.35,0):V(-.05,-.68,0);cam.aspect=a;cam.position.set(c.x+.15,c.y+3.4,22);cam.lookAt(c);cam.fov=2*Math.atan(w/a/2/22.3)*180/Math.PI;cam.updateProjectionMatrix();R.setSize(vw,vh,false);pins();wake()}
// ---------- tương tác
// đổi nhà hay đổi buổi là đổi bộ đèn, card đồ họa phải biên dịch lại. Chờ biên dịch xong mới vẽ, để trang không đứng
let cho=0;const dich=()=>Promise.race([R.compileAsync(S,cam),new Promise(k=>setTimeout(k,8000))]).catch(()=>{});
const sw=f=>{cv.classList.add('sw');const n=++cho;setTimeout(async()=>{f();await dich();if(n!=cho)return;cho=0;R.shadowMap.needsUpdate=true;R.render(S,cam);wake(.3);cv.classList.remove('sw')},calm?0:230)};
// lúc rảnh thì biên dịch sẵn hai bộ đèn tối (đèn dầu, đèn bàn) để lần đổi đầu tiên cũng nhanh
const soan=()=>{const L=[sun,hemi,fill,fire,bounce,spot],old=L.map(l=>l.visible);for(const on of[[1,1,1,1,0,0],[1,1,1,0,1,1],[1,1,1,0,0,0]]){L.forEach((l,i)=>l.visible=!!on[i]);R.compile(S,cam)}L.forEach((l,i)=>l.visible=old[i])};
$('#house').onclick=e=>{const v=e.target.dataset.v;if(v&&v!=hk)sw(()=>{setHouse(v);ctx.onHouse(v)})};$('#time').onclick=e=>{const v=e.target.dataset.v;if(v&&v!=tk)sw(()=>{setTime(v);ctx.onTime(v)})};
const choose=e=>{const b=e.target.closest('[data-i]');if(b){const i=+b.dataset.i;port?slide(i):pick(i)}};$('#pins').addEventListener('click',choose);$('#strip').onclick=choose;
$('#pins').addEventListener('pointerover',e=>{if(e.pointerType=='touch')return;const b=e.target.closest('.bk[data-i]');items.forEach((o,i)=>{if(i!=cur)nudge(i,b&&+b.dataset.i==i?1:0)})});$('#pins').addEventListener('pointerleave',()=>items.forEach((o,i)=>{if(i!=cur)nudge(i,0)}));
// bấm vào đồ vật nào thì đồ vật đó nhún xuống rồi bật lên
const dip=(el,go)=>{const q=$(el);q.addEventListener('pointerdown',()=>go(1));for(const t of['pointerup','pointerleave','pointercancel'])q.addEventListener(t,()=>go(0))};
$('#up').addEventListener('pointerenter',e=>{if(e.pointerType!='touch')nudge(cur,1)});dip('#up',v=>nudge(cur,v?-.35:$('#up').matches(':hover')&&matchMedia('(hover:hover)').matches?1:0,.14));$('#up').addEventListener('pointerleave',()=>nudge(cur,0));
{const p={v:0};let was=0;dip('#cas',v=>{if(calm||v==was)return;was=v;gsap.to(p,{v,duration:v?.1:.34,ease:v?'power2.out':'back.out(3)',overwrite:true,onUpdate(){const s=port?.58:.92;cas.scale.set(s*(1+.012*p.v),s*(1-.05*p.v),s*(1-.03*p.v));R.shadowMap.needsUpdate=true;wake()}})})}
$('#win').onclick=winToggle;const setMusic=on=>{if(on==playing)return;playing=on;eye.material.color.set(on?'#7dff9a':'#2b4a36');wake()};
$('#cas').onclick=ctx.onRadio;$('#up').onclick=ctx.onUp;

addEventListener('resize',size);
// khởi động
if(ctx.weather)setWeather(ctx.weather);
setHouse(ctx.house);tk=ctx.time;pick(ctx.start,0);size();items.forEach((o,i)=>fly(i,0));
// hệ điều hành có thể thu hồi card đồ họa khi app nằm nền lâu. Lấy lại được thì dựng lại ánh sáng, chờ 4 giây (lúc app đang mở) không được thì dùng kệ sách thường
let mat=0;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();const het=()=>{mat=setTimeout(()=>document.hidden?het():ctx.onLost&&ctx.onLost(),4000)};clearTimeout(mat);het()});cv.addEventListener('webglcontextrestored',()=>{clearTimeout(mat);env();R.shadowMap.needsUpdate=true;size();wake(1)});
// biên dịch hiệu ứng ánh sáng song song trước khi vẽ hình đầu, để trang không đứng
await Promise.all([dich(),anhBia&&Promise.race([Promise.all([anhBia,duBia]),new Promise(k=>setTimeout(k,6000))])]);wake(1);setTimeout(()=>(window.requestIdleCallback||setTimeout)(soan),1200);
function stepWeather(n,dt){
  const wx=activeWx,tSec=n*.001,wSpd=wx.wind||.25;
  // Mây trôi ngang
  cTex1.offset.x=(cTex1.offset.x+dt*(.006+wSpd*.028))%1;
  cTex2.offset.x=(cTex2.offset.x+dt*(.012+wSpd*.048))%1;
  // Cây cối, dây điện, hoa lá ngoài cửa sổ đung đưa tự nhiên theo gió
  const gust=.65+.35*Math.sin(tSec*(1.1+wSpd*1.8));
  for(let i=0;i<swayLayers.length;i++){
    const s=swayLayers[i],w=Math.sin(tSec*s.spd*(.7+wSpd*1.6)+s.ph)*gust;
    s.m.position.x=s.x0+w*s.amp*(.4+wSpd*1.4);
    s.m.rotation.z=w*s.rot*(.35+wSpd*1.5);
  }
  // Rèm vải hoa của nhà tôn rung rinh nhẹ khi mở cửa sổ đón gió
  if(tonCurtain){
    const cw=hk==='ton'?WT.ton*(.15+wSpd):0;
    tonCurtain.rotation.x=cw>0?(Math.sin(tSec*(1.8+wSpd*2.4))*.065+.05)*cw:0;
  }
  // Mưa rào / mưa lớn / mưa bão
  if(rainLines.visible){
    const count=Math.floor(RAIN_N*Math.min(1,wx.rain)),slant=(.35+wSpd*1.55);
    for(let i=0;i<count;i++){
      const k=i*6,sp=rainSpd[i]*(.85+wx.rain*.35),len=rainLen[i];
      let x=rainPos[k]-slant*sp*dt*.32,y=rainPos[k+1]-sp*dt;
      if(y<-1.9||x<-.6){x=rr(-.1,4.4);y=rr(3.5,4.2)}
      rainPos[k]=x;rainPos[k+1]=y;
      rainPos[k+3]=x-slant*len*.28;rainPos[k+4]=y-len;
    }
    rainGeo.attributes.position.needsUpdate=true;
  }
  // Mưa phùn / mưa bụi li ti
  if(drizLines.visible){
    const count=Math.floor(DRIZ_N*Math.min(1,wx.drizzle)),slant=(.25+wSpd*.9);
    for(let i=0;i<count;i++){
      const k=i*6,sp=drizSpd[i];
      let x=drizPos[k]-slant*sp*dt*.35,y=drizPos[k+1]-sp*dt;
      if(y<-1.7||x<-.4){x=rr(-.1,4.1);y=rr(3.4,3.95)}
      drizPos[k]=x;drizPos[k+1]=y;
      drizPos[k+3]=x-slant*.07;drizPos[k+4]=y-.16;
    }
    drizGeo.attributes.position.needsUpdate=true;
  }
  // Hạt mưa bắn nhẹ nơi bậu cửa
  if(sillSpray.visible){
    for(let i=0;i<SILL_N;i++){
      sillPh[i]=(sillPh[i]+dt*(2.6+(i%5)*.45))%1;
      const p=sillPh[i];
      sillPos[i*3+1]=OP.y0+.06+Math.sin(p*Math.PI)*.24;
    }
    sillGeo.attributes.position.needsUpdate=true;
  }
  // Sương mù / nồm ẩm trôi bảng lảng
  if(wx.fog>.04){
    for(let i=0;i<fogLayers.length;i++){
      fogLayers[i].t.offset.x=(fogLayers[i].t.offset.x+dt*fogLayers[i].spd*(.6+wSpd))%1;
    }
  }
  // Lá vàng / cánh hoa bay lượn ngoài cửa sổ
  if(driftMesh.visible){
    const cnt=driftMesh.count;
    for(let i=0;i<cnt;i++){
      const d=driftData[i];
      d.x-=dt*(d.vx*(.55+wSpd*1.4));
      d.y-=dt*(d.vy*(wx.petals>wx.leaves?.68:1));
      if(d.y<-1.75||d.x<-.5){d.x=rr(2.2,4.4);d.y=rr(2.2,4.1)}
      driftObj.position.set(d.x,d.y+Math.sin(tSec*d.sp+d.ph)*.12,d.z);
      driftObj.rotation.set(d.rx+tSec*d.sp*.7,d.ry+tSec*d.sp,d.rz+Math.sin(tSec*d.sp)*.8);
      driftObj.scale.setScalar(d.s);
      driftObj.updateMatrix();
      driftMesh.setMatrixAt(i,driftObj.matrix);
    }
    driftMesh.instanceMatrix.needsUpdate=true;
  }
  // Hạt bụi nắng bay lững lờ trong luồng nắng xiên trong phòng
  if(dustPoints.visible){
    for(let i=0;i<DUST_N;i++){
      const k=i*3,ph=dustSeed[k+2];
      dustPos[k]=dustSeed[k]+Math.sin(tSec*.45+ph)*.16;
      dustPos[k+1]=dustSeed[k+1]+Math.cos(tSec*.38+ph*1.3)*.18;
    }
    dustGeo.attributes.position.needsUpdate=true;
  }
  // Chớp bão ngoài cửa sổ + hắt sáng vào phòng + kích tiếng sấm trễ tự nhiên
  if(wx.storm){
    if(n>nextBoltAt){
      nextBoltAt=n+5500+Math.random()*7500;
      boltLeft=.24;
      flashPower=1;
      const bx=rr(.8,3.2),pts=[];
      for(let i=0;i<6;i++)pts.push(V(bx+(i%2?-.28:.28)*rr(.4,1.2),5.1-i*1.35,6.3));
      boltGeo.setFromPoints(pts);
      if(ctx.onThunder){const delay=550+Math.random()*950;setTimeout(()=>{if(!nghi&&activeWx.storm)ctx.onThunder(.8+Math.random()*.4)},delay)}
    }
    if(boltLeft>0){
      boltLeft-=dt;
      boltMat.opacity=boltLeft>.12?1:(boltLeft>.05?.35:.9)*(boltLeft>0?1:0);
    }else boltMat.opacity=0;
  }
  if(flashPower>0){
    flashPower=Math.max(0,flashPower-dt*3.8);
    applyAtmosphere();
  }
}

let last=0,fl=0;R.setAnimationLoop(n=>{if(nghi||cho||document.hidden)return;if(fire.visible&&!calm&&n-fl>85){fl=n;const k=Math.sin(n/170)*.5+Math.sin(n/63+1)*.3+Math.sin(n/410)*.6;fire.intensity=FIRE()*lampLevel()*(1+k*.045);flame.scale.set(1.35-k*.07,1.35+k*.13,1.35-k*.07);glows[0].material.opacity=glows[1].material.opacity=Math.min(1,.88+k*.08);flame2.scale.copy(flame.scale)}const dt=Math.min(.05,(n-last)/1000);last=n;if(!calm){stepWeather(n,dt);if(playing){reels.forEach(r=>r.rotation.z-=dt*1.8);needle.position.x=.56+Math.sin(n/2600)*.26}}else if(performance.now()>until)return;R.render(S,cam)});
const show=i=>{if(port)items.forEach((x,j)=>x.m.visible=j==i);pick(i,0)};
return{show,wake,setMusic,setTime:k=>{if(k!=tk)setTime(k)},setWeather,current:()=>cur,anchor:()=>$('#up').getBoundingClientRect(),focus:()=>$('#up').focus({preventScroll:true}),
pause(){nghi=true},resume(){nghi=false;size()},info:()=>({calls:R.info.render.calls,tris:R.info.render.triangles,house:hk,time:tk,windowOpen:winOpen[hk],weather:activeWx.id})}
}
