export type Category = 'Food & drink' | 'Shopping' | 'Culture';
export interface Place { id: string; name: string; category: Category; description: string; color: string; x: number; z: number; number: string; note: string }
export const PLACES: Place[] = [
 {id:'buka',name:'The Buka',category:'Food & drink',description:'A little taste of West Africa.',color:'#bb5d38',x:-15,z:10,number:'01',note:'A warm welcome, a generous plate, and the best kind of slow afternoon.'},
 {id:'kofi',name:'Kofi’s Coffee',category:'Food & drink',description:'Good coffee. Even better company.',color:'#7b8d5b',x:14,z:-12,number:'02',note:'Pull up a chair for a fresh brew in this neighborhood coffee stop.'},
 {id:'studio',name:'Studio 189',category:'Shopping',description:'Made with care. Made in Ghana.',color:'#ab8167',x:-15,z:-15,number:'03',note:'Discover a little studio filled with color, craft, and local creativity.'},
 {id:'gallery',name:'Nubuke Gallery',category:'Culture',description:'A space for stories and new ideas.',color:'#937a9b',x:16,z:18,number:'04',note:'Take a moment to explore the city’s creative side.'},
 {id:'market',name:'The Corner Market',category:'Shopping',description:'Everyday finds, extraordinary people.',color:'#bf9848',x:39,z:8,number:'05',note:'Browse bright stalls and meet the people who make this corner special.'},
 {id:'garden',name:'Palm House',category:'Food & drink',description:'Your shady afternoon hideaway.',color:'#538c83',x:-38,z:10,number:'06',note:'A quiet little courtyard beneath the palms. Stay a while.'},
];
export interface Building {x:number;z:number;w:number;d:number;h:number;color:string;place?:string}
export const BUILDINGS: Building[] = [];
const palette=['#e6c8a4','#e2b593','#dec8ae','#eacfb3','#dca79a','#bac3a3'];
for(const x of [-41,-16,16,41])for(const z of [-39,-15,12,39]){
 const p=PLACES.find(p=>Math.abs(p.x-x)<5&&Math.abs(p.z-z)<7);const i=BUILDINGS.length;
 BUILDINGS.push({x,z,w:14+(i%3),d:15,h:5.2+(i%4)*2,color:palette[i%palette.length]!,...(p?{place:p.id}:{})});
}
export function makeRoute(x:number,z:number,place:Place):[number,number][] { const endX=place.x<0?place.x+10:place.x-10;return [[x,z],[0,z],[0,place.z],[endX,place.z]]; }
