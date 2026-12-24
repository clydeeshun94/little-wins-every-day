import { BUILDINGS } from './city';
export type Mode='drive'|'walk'|'map';
export interface Player {x:number;z:number;heading:number;speed:number;distance:number}
export interface Controls {throttle:number;steer:number;brake:boolean}
export const FEEL={topSpeed:14,acceleration:8,brake:20,drag:.9,turn:1.7,walkSpeed:4.5};
export const initialPlayer=():Player=>({x:0,z:30,heading:Math.PI,speed:0,distance:0});
export function stepPlayer(p:Player,input:Controls,dt:number,mode:Mode,paused=false):void{
 if(paused||mode==='map')return;dt=Math.min(.05,Math.max(0,dt));
 if(mode==='walk'){p.speed=input.throttle*FEEL.walkSpeed;p.heading+=input.steer*2.2*dt;}
 else{if(input.brake)p.speed-=Math.sign(p.speed)*Math.min(Math.abs(p.speed),FEEL.brake*dt);else p.speed+=input.throttle*FEEL.acceleration*dt;p.speed*=Math.exp(-FEEL.drag*dt*(input.throttle? .22:1));p.speed=Math.max(-4,Math.min(FEEL.topSpeed,p.speed));p.heading+=input.steer*FEEL.turn*Math.min(Math.abs(p.speed)/4,1)*Math.sign(p.speed||1)*dt;}
 const x=p.x+Math.sin(p.heading)*p.speed*dt,z=p.z+Math.cos(p.heading)*p.speed*dt,r=mode==='walk'?.4:.7;
 const collision=BUILDINGS.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
 if(collision){p.speed=0;return;}p.x=Math.max(-58,Math.min(58,x));p.z=Math.max(-58,Math.min(58,z));p.distance+=Math.abs(p.speed)*dt;
}
export function controlsFromKeys(keys:Set<string>):Controls{return {throttle:Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),steer:Number(keys.has('KeyA')||keys.has('ArrowLeft'))-Number(keys.has('KeyD')||keys.has('ArrowRight')),brake:keys.has('Space')};}
