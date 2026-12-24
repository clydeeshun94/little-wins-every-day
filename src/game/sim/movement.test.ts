import {describe,it,expect} from 'vitest';
import {initialPlayer,stepPlayer,controlsFromKeys,FEEL} from './movement';
describe('playable city rules',()=>{
 it('W accelerates forward and never exceeds the scooter speed limit',()=>{const p=initialPlayer();for(let i=0;i<300;i++)stepPlayer(p,{throttle:1,steer:0,brake:false},1/60,'drive');expect(p.speed).toBeGreaterThan(0);expect(p.speed).toBeLessThanOrEqual(FEEL.topSpeed);expect(p.z).toBeLessThan(30);});
 it('braking stops without reversing',()=>{const p=initialPlayer();p.speed=5;for(let i=0;i<60;i++)stepPlayer(p,{throttle:0,steer:0,brake:true},1/60,'drive');expect(p.speed).toBe(0);});
 it('map and pause do not move the player',()=>{for(const mode of ['drive','map'] as const){const p=initialPlayer();stepPlayer(p,{throttle:1,steer:1,brake:false},.05,mode,mode==='drive');expect(p).toEqual(initialPlayer());}});
 it('buildings block movement',()=>{const p={...initialPlayer(),x:-16,z:23,heading:Math.PI,speed:12};for(let i=0;i<40;i++)stepPlayer(p,{throttle:1,steer:0,brake:false},.05,'drive');expect(p.z).toBeGreaterThanOrEqual(20.2);expect(p.speed).toBe(0);});
 it('keyboard directions share the correct steering convention',()=>{expect(controlsFromKeys(new Set(['KeyW','KeyA']))).toEqual({throttle:1,steer:1,brake:false});expect(controlsFromKeys(new Set(['ArrowDown','ArrowRight','Space']))).toEqual({throttle:-1,steer:-1,brake:true});});
});
