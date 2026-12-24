import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BUILDINGS,PLACES,makeRoute,type Place} from './sim/city';
import {controlsFromKeys,initialPlayer,stepPlayer,type Mode,type Player} from './sim/movement';
import {scooterBody,scooterFront,scooterWheel,person,RIDER} from './rendering/figures';
export interface GameSnapshot {speed:number;distance:number;x:number;z:number;arrived:string|null;routeLeft:number}
export class CityEngine {
 readonly player:Player=initialPlayer();mode:Mode='drive';playing=false;paused=false;destination:Place|null=null;
 private renderer:THREE.WebGLRenderer;private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera(42,1,.5,350);private sun=new THREE.DirectionalLight('#fff1d5',2.7);private bike=new THREE.Group();private rider=new THREE.Group();private keys=new Set<string>();private raf=0;private last=0;private clock=0;private emitted=0;private mapTarget=new THREE.Vector3();private zoom=1;private orbit=0;private routeLine:THREE.Mesh|null=null;private routePoints:[number,number][]=[];private auto=false;private cars:THREE.Group[]=[];private disposers:(()=>void)[]=[];private materials=new Map<string,THREE.Material>();private batches=new Map<string,THREE.BufferGeometry[]>();private limbs:THREE.Group[]=[];private wheels:THREE.Mesh[]=[];
 constructor(private canvas:HTMLCanvasElement,private onSnapshot:(s:GameSnapshot)=>void){
 this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
 this.scene.background=new THREE.Color('#e9e8d9');this.scene.fog=new THREE.Fog('#e9e8d9',120,300);
 this.scene.add(new THREE.HemisphereLight('#fff4da','#8e85ac',2));this.sun.position.set(-45,80,30);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.normalBias=.07;this.sun.shadow.bias=-.0002;Object.assign(this.sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:220});this.scene.add(this.sun,this.sun.target);
 this.city();this.models();this.flush();this.camera.position.set(82,78,99);this.camera.lookAt(0,0,0);this.bind();this.resize();this.last=performance.now();this.raf=requestAnimationFrame(this.loop);
 if(import.meta.env.DEV)Object.assign(window,{__three:{gl:this.renderer,scene:this.scene,camera:this.camera}});
 }
 private material(color:string){let m=this.materials.get(color);if(!m){m=new THREE.MeshToonMaterial({color});this.materials.set(color,m);}return m;}
 private box(x:number,y:number,z:number,w:number,h:number,d:number,color:string){const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);this.batch(g,color);}
 private batch(g:THREE.BufferGeometry,color:string){const a=this.batches.get(color)??[];a.push(g);this.batches.set(color,a);}
 private flush(){for(const [c,gs]of this.batches){const g=mergeGeometries(gs);if(g){const m=new THREE.Mesh(g,this.material(c));m.castShadow=true;m.receiveShadow=true;this.scene.add(m);}gs.forEach(g=>g.dispose());}this.batches.clear();}
 private text(text:string,x:number,y:number,z:number,color:string,width=8,rot=0){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,512,128);ctx.fillStyle='#fff5df';ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.toUpperCase(),256,64);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(width,width/4),new THREE.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);m.rotation.y=rot;this.scene.add(m);}
 private city(){
 this.box(0,-.55,0,126,1,126,'#cfbda0');this.box(0,-1.6,0,127,1.2,127,'#b4a189');
 this.box(0,.025,0,10,.12,126,'#959b92');this.box(0,.027,0,126,.12,10,'#959b92');
 for(const p of [-28,28]){this.box(p,.02,0,7,.1,126,'#959b92');this.box(0,.024,p,126,.1,7,'#959b92');}
 for(let p=-58;p<=58;p+=7){if(Math.abs(p)>6){this.box(0,.105,p,.2,.025,2.8,'#e8e3cf');this.box(p,.11,0,2.8,.025,.2,'#e8e3cf');}}
 for(const z of [-6.5,6.5])for(let i=-4;i<=4;i++)this.box(i,.12,z,.6,.04,2,'#f6edd7');
 BUILDINGS.forEach((b,i)=>{
 const p=PLACES.find(p=>p.id===b.place),color=p?'#ebceb0':b.color,face=b.x<0?1:-1;
 this.box(b.x,.17,b.z,b.w+1,.3,b.d+1,'#ddcfb6');this.box(b.x,b.h/2+.3,b.z,b.w,b.h,b.d,color);
 this.box(b.x,b.h+.42,b.z,b.w+.45,.35,b.d+.45,'#f1ddc0');this.box(b.x,b.h+.65,b.z,b.w-.6,.18,b.d-.6,'#b8a58f');
 // Raised roof parapets and small water tanks give each block a readable silhouette.
 for(const side of [-1,1]){this.box(b.x+side*b.w/2,b.h+.85,b.z,.23,.7,b.d,'#eddbbf');this.box(b.x,b.h+.85,b.z+side*b.d/2,b.w,.7,.23,'#eddbbf');}
 if(i%3===0){this.box(b.x-2,b.h+1.25,b.z+2,2.5,1.4,2.5,'#a4aaa0');this.box(b.x-2,b.h+2,b.z+2,2.7,.14,2.7,'#687b75');}
 for(let y=2.8;y<b.h;y+=3.3)for(let z=-4.4;z<=4.4;z+=4.4){this.box(b.x+face*(b.w/2+.03),y,b.z+z,.13,1.6,2,'#718a86');this.box(b.x+face*(b.w/2+.12),y,b.z+z,.16,.12,2.25,'#f9ead0');this.box(b.x+face*(b.w/2+.1),y+.87,b.z+z,.16,.17,2.3,'#f9ead0');}
 for(const x of [-4,0,4])this.box(b.x+x,3,b.z+b.d/2+.06,1.6,1.8,.15,'#7d9690');
 const fx=b.x+face*b.w/2;
 this.box(fx+face*.15,1.65,b.z,.2,2.7,2,'#596d62');
 if(p){this.box(fx+face*1.2,3.5,b.z,2.6,.18,9,p.color);for(let j=-4;j<=4;j+=1.1)this.box(fx+face*1.2,3.59,b.z+j,2.65,.04,.5,'#f5e3c6');this.text(p.name,fx+face*.23,4.6,b.z,p.color,9,face*Math.PI/2);this.box(fx+face*1.7,.9,b.z+4.5,.6,1.8,.8,p.color);}
 else if(i%2===0)this.box(fx+face*.8,3.4,b.z,1.8,.22,6,'#ad7c63');
 });
 for(const x of [-7.8,7.8,-34,34,-52,52])for(const z of [-48,-21,21,48])this.tree(x,z,Math.abs(x)>40?5:4);
 for(const x of [-7.3,7.3])for(const z of [-46,-18,18,46]){this.box(x,2.8,z,.13,5.6,.13,'#64766b');this.box(x,5.6,z,.8,.16,.8,'#4e655d');}
 for(const x of [-8,8])for(const z of [-54,54]){this.box(x,.4,z,1,.8,1,'#b89576');this.box(x,.88,z,1.15,.15,1.15,'#798c60');}
 this.text('OXFORD STREET',0,.15,18,'#959b92',8,-Math.PI/2); // painted street tile, safely above road
 }
 private tree(x:number,z:number,h:number){const trunk=new THREE.CylinderGeometry(.2,.3,h,7);trunk.translate(x,h/2,z);this.batch(trunk,'#90775a');for(let i=0;i<7;i++){const a=i/7*Math.PI*2;const leaf=new THREE.SphereGeometry(1,7,4);leaf.scale(2.1,.55,.8);leaf.rotateY(a);leaf.rotateZ(.18);leaf.translate(x+Math.cos(a)*1.25,h,z+Math.sin(a)*1.25);this.batch(leaf,i%2?'#8eaa69':'#6a965f');}}
 private models(){
 const m=new THREE.MeshToonMaterial({vertexColors:true});this.materials.set('figures',m);
 const add=(g:THREE.BufferGeometry,parent:THREE.Group)=>{const mesh=new THREE.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
 add(scooterBody(),this.bike);add(scooterFront(),this.bike);const wheel=scooterWheel();for(const z of [.66,-.54]){const mesh=add(wheel,this.bike);mesh.position.set(0,.25,z);this.wheels.push(mesh);}
 const rig=person(RIDER,.065);add(rig.torso,this.rider).position.y=1;add(rig.head,this.rider).position.y=1.62;
 for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.24,1.43,0);arm.rotation.x=-.85;add(rig.armU,arm);const lower=add(rig.armL,arm);lower.position.y=-.25;lower.rotation.x=-1.15;this.rider.add(arm);const leg=new THREE.Group();leg.position.set(side*.14,1,0);leg.rotation.x=-1.25;add(rig.thigh,leg);const shin=add(rig.shin,leg);shin.position.set(0,-.38,0);shin.rotation.x=1.3;this.rider.add(leg);this.limbs.push(leg,arm);}
 this.rider.position.set(0,-.05,-.34);this.bike.add(this.rider);this.bike.scale.setScalar(1.5);this.scene.add(this.bike);
 // Distant traffic is deliberately lightweight and merged by car.
 for(let i=0;i<5;i++){const car=new THREE.Group(),geos:THREE.BufferGeometry[]=[];const hull=new THREE.BoxGeometry(1.7,.7,3.3);hull.translate(0,.65,0);geos.push(hull);const roof=new THREE.BoxGeometry(1.45,.6,1.9);roof.translate(0,1.2,-.1);geos.push(roof);const mesh=new THREE.Mesh(mergeGeometries(geos)!,this.material(i%2?'#e6b955':'#eae5d3'));mesh.castShadow=true;car.add(mesh);const glass=new THREE.Mesh(new THREE.BoxGeometry(1.48,.38,1.5),this.material('#698b88'));glass.position.set(0,1.2,-.1);car.add(glass);for(const x of [-.82,.82])for(const z of [-1.05,1.05]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.16,8),this.material('#48554e'));w.rotation.z=Math.PI/2;w.position.set(x,.32,z);car.add(w);}this.cars.push(car);this.scene.add(car);}
 }
 setMode(mode:Mode){this.mode=mode;this.player.speed=0;this.auto=false;this.keys.clear();if(mode==='map'){this.mapTarget.set(0,0,0);this.zoom=1;}}
 start(){this.playing=true;this.paused=false;}
 routeTo(p:Place|null){this.destination=p;this.auto=false;this.routePoints=p?makeRoute(this.player.x,this.player.z,p):[];this.drawRoute();}
 setAuto(value:boolean){if(this.destination){this.auto=value;this.playing=true;this.mode='drive';this.paused=false;}}
 travel(p:Place){const x=p.x<0?p.x+10:p.x-10;this.player.x=x;this.player.z=p.z;this.player.speed=0;this.destination=p;this.routePoints=[];this.auto=false;this.playing=true;this.mode='drive';this.drawRoute();}
 reset(){Object.assign(this.player,initialPlayer());this.playing=false;this.paused=false;this.destination=null;this.auto=false;this.routePoints=[];this.zoom=1;this.orbit=0;this.drawRoute();}
 hold(code:string,value:boolean){if(value)this.keys.add(code);else this.keys.delete(code);}
 changeZoom(factor:number){this.zoom=THREE.MathUtils.clamp(this.zoom*factor,.55,2);}
 private drawRoute(){if(this.routeLine){this.scene.remove(this.routeLine);this.routeLine.geometry.dispose();(this.routeLine.material as THREE.Material).dispose();this.routeLine=null;}if(this.routePoints.length<2)return;const pts=this.routePoints.map(p=>new THREE.Vector3(p[0],.24,p[1]));const curve=new THREE.CurvePath<THREE.Vector3>();for(let i=1;i<pts.length;i++)curve.add(new THREE.LineCurve3(pts[i-1]!,pts[i]!));this.routeLine=new THREE.Mesh(new THREE.TubeGeometry(curve,40,.16,5,false),new THREE.MeshBasicMaterial({color:'#d47442'}));this.scene.add(this.routeLine);}
 private bind(){const down=(e:KeyboardEvent)=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();this.keys.add(e.code);};const up=(e:KeyboardEvent)=>this.keys.delete(e.code);const blur=()=>this.keys.clear();window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);this.disposers.push(()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);});
 const wheel=(e:WheelEvent)=>{e.preventDefault();const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?100:1);const old=this.zoom;this.changeZoom(Math.exp(dy*.001));if(this.mode==='map'){const rect=this.canvas.getBoundingClientRect(),px=(e.clientX-rect.left)/rect.width-.5,pz=(e.clientY-rect.top)/rect.height-.5;this.mapTarget.x+=px*110*(old-this.zoom);this.mapTarget.z+=pz*110*(old-this.zoom);}};this.canvas.addEventListener('wheel',wheel,{passive:false});this.disposers.push(()=>this.canvas.removeEventListener('wheel',wheel));
 const pointers=new Map<number,{x:number;y:number}>();let pinch=0;const pd=(e:PointerEvent)=>{this.canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});};const pm=(e:PointerEvent)=>{const prev=pointers.get(e.pointerId);if(!prev)return;const dx=e.clientX-prev.x,dy=e.clientY-prev.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=[...pointers.values()];if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)this.changeZoom(pinch/d);pinch=d;}return;}if(this.mode==='map'){this.mapTarget.x-=dx*this.zoom*.1;this.mapTarget.z-=dy*this.zoom*.1;}else this.orbit+=dx*.004;};const pu=(e:PointerEvent)=>{pointers.delete(e.pointerId);pinch=0;};this.canvas.addEventListener('pointerdown',pd);this.canvas.addEventListener('pointermove',pm);this.canvas.addEventListener('pointerup',pu);this.canvas.addEventListener('pointercancel',pu);this.disposers.push(()=>{this.canvas.removeEventListener('pointerdown',pd);this.canvas.removeEventListener('pointermove',pm);this.canvas.removeEventListener('pointerup',pu);this.canvas.removeEventListener('pointercancel',pu);});const observer=new ResizeObserver(()=>this.resize());observer.observe(this.canvas);this.disposers.push(()=>observer.disconnect());}
 private resize(){const w=this.canvas.clientWidth||1,h=this.canvas.clientHeight||1;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 private loop=(now:number)=>{this.raf=requestAnimationFrame(this.loop);const dt=Math.min((now-this.last)/1000,.05);this.last=now;if(!this.paused)this.clock+=dt;let input=controlsFromKeys(this.keys);if(input.throttle||input.steer||input.brake){this.auto=false;this.playing=true;}
 if(this.auto&&this.routePoints.length){const target=this.routePoints[0]!;const d=Math.hypot(this.player.x-target[0],this.player.z-target[1]);if(d<1.3){this.routePoints.shift();if(!this.routePoints.length){this.auto=false;this.player.speed=0;}}else{const angle=Math.atan2(target[0]-this.player.x,target[1]-this.player.z),diff=Math.atan2(Math.sin(angle-this.player.heading),Math.cos(angle-this.player.heading));input={throttle:Math.abs(diff)>1? .25:.7,steer:THREE.MathUtils.clamp(diff*2,-1,1),brake:this.player.speed>6};if(Math.abs(diff)>1.4)this.player.heading+=diff*dt*1.6;}}
 stepPlayer(this.player,input,dt,this.mode,!this.playing||this.paused);
 const p=this.player;this.bike.position.set(p.x,.12,p.z);this.bike.rotation.set(0,p.heading,-input.steer*.15*Math.min(Math.abs(p.speed)/8,1),'YXZ');this.bike.visible=this.mode!=='walk';
 if(this.mode==='walk'){if(this.rider.parent!==this.scene)this.scene.add(this.rider);this.rider.position.set(p.x,.12,p.z);this.rider.rotation.y=p.heading;for(let i=0;i<this.limbs.length;i++)this.limbs[i]!.rotation.x=Math.sin(this.clock*8+(i%2)*Math.PI)*.45*Math.min(Math.abs(p.speed),1);}
 else{if(this.rider.parent!==this.bike)this.bike.add(this.rider);this.rider.position.set(0,-.05,-.34);this.rider.rotation.set(0,0,0);this.limbs.forEach((l,i)=>l.rotation.x=i%2?-.85:-1.25);}
 this.wheels.forEach(w=>w.rotation.x+=p.speed*dt/.25);
 this.cars.forEach((c,i)=>{const d=((this.clock*(2+i*.3)+i*23)%116)-58;c.position.set(i%2?d:2,0,i%2?-2:d);c.rotation.y=i%2?Math.PI/2:0;});
 const overview=this.mode==='map'||!this.playing;const desired=new THREE.Vector3();const look=new THREE.Vector3();if(overview){const center=this.mode==='map'?this.mapTarget:new THREE.Vector3();desired.set(center.x+82*this.zoom,78*this.zoom,center.z+99*this.zoom);look.copy(center);}else{const heading=p.heading+this.orbit;desired.set(p.x-Math.sin(heading)*17*this.zoom,12*this.zoom,p.z-Math.cos(heading)*17*this.zoom);look.set(p.x+Math.sin(p.heading)*3,1.5,p.z+Math.cos(p.heading)*3);}
 const k=window.matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-dt*3);this.camera.position.lerp(desired,k);this.camera.lookAt(look);this.renderer.render(this.scene,this.camera);this.canvas.parentElement?.setAttribute('data-scene-ready','1');
 if(now>this.emitted){this.emitted=now+150;const end=this.destination?{x:this.destination.x<0?this.destination.x+10:this.destination.x-10,z:this.destination.z}:null;const left=end?Math.hypot(end.x-p.x,end.z-p.z):0;this.onSnapshot({speed:Math.round(Math.abs(p.speed)*3.6),distance:p.distance,x:p.x,z:p.z,arrived:end&&left<3?this.destination!.id:null,routeLeft:Math.round(left)});}
 };
 dispose(){cancelAnimationFrame(this.raf);this.disposers.forEach(f=>f());const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();this.scene.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);const map=(m as THREE.MeshBasicMaterial).map;if(map)textures.add(map);}}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());this.sun.shadow.map?.dispose();this.renderer.dispose();}
}
