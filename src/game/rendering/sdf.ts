import * as THREE from 'three';
export type V3 = [number, number, number];
export type Field = (x: number, y: number, z: number) => number;
export interface Part { f: Field; c: string; min: V3; max: V3; cell?: number }
export const ball = (p: V3, r: number, s: V3 = [1, 1, 1]): Field => (x, y, z) => (Math.hypot((x-p[0])/s[0], (y-p[1])/s[1], (z-p[2])/s[2]) - r) * Math.min(...s);
export const box = (p: V3, b: V3, r = 0): Field => (x, y, z) => { const q = [Math.abs(x-p[0])-b[0]+r, Math.abs(y-p[1])-b[1]+r, Math.abs(z-p[2])-b[2]+r]; return Math.hypot(...q.map(v => Math.max(v,0))) + Math.min(Math.max(...q),0)-r; };
export const limb = (a: V3, b: V3, r: number, end = r): Field => (x,y,z) => { const v = [b[0]-a[0],b[1]-a[1],b[2]-a[2]], q = [x-a[0],y-a[1],z-a[2]]; const t = Math.max(0,Math.min(1,((q[0]??0)*(v[0]??0)+(q[1]??0)*(v[1]??0)+(q[2]??0)*(v[2]??0))/(v.reduce((s,n)=>s+n*n,0)||1))); return Math.hypot((q[0]??0)-(v[0]??0)*t,(q[1]??0)-(v[1]??0)*t,(q[2]??0)-(v[2]??0)*t)-r-(end-r)*t; };
const smooth = (a: number,b: number,k: number) => { if (!k) return Math.min(a,b); const h = Math.max(k-Math.abs(a-b),0)/k; return Math.min(a,b)-h*h*k*.25; };
export const join = (k: number,...fs: Field[]): Field => (x,y,z) => fs.reduce((a,f)=>smooth(a,f(x,y,z),k),Infinity);
export const cut = (a: Field,b: Field,k=0): Field => (x,y,z) => -smooth(-a(x,y,z),b(x,y,z),k);
export const both = (...fs: Field[]): Field => (x,y,z) => Math.max(...fs.map(f=>f(x,y,z)));
export const mirror = (f: Field): Field => (x,y,z) => f(Math.abs(x),y,z);
export const tilt = (f: Field,a: number,p: V3=[0,0,0]): Field => (x,y,z) => f(x,p[1]+(y-p[1])*Math.cos(a)-(z-p[2])*Math.sin(a),p[2]+(y-p[1])*Math.sin(a)+(z-p[2])*Math.cos(a));
export const fold = (f: Field,a: number,n: number): Field => (x,y,z) => f(x,y,z)+Math.sin(y*n+z*8)*Math.sin(x*n)*a;
export const disc = (p: V3,r: number,h: number,k=0): Field => (x,y,z) => Math.max(Math.hypot(y-p[1],z-p[2])-r,Math.abs(x-p[0])-h)-k;
export const ring = (p: V3,r: number,h: number): Field => (x,y,z) => Math.hypot(Math.hypot(y-p[1],z-p[2])-r,x-p[0])-h;
const corners: V3[] = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const tets = [[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
/** Marching tetrahedra rebuilds the uploaded signed-distance sculptures without external dependencies. */
export function build(parts: Part[],cell: number) {
  const pos: number[] = [], colors: number[] = [], ids: number[] = [];
  parts.forEach((part,pi) => {
    const step = Math.max(part.cell??cell,.052), n = part.min.map((v,i)=>Math.ceil(((part.max[i]??0)-v)/step));
    const nx=n[0]??1,ny=n[1]??1,nz=n[2]??1, stride=(nx+1)*(ny+1), values=new Float32Array(stride*(nz+1));
    const coord=(x:number,y:number,z:number):V3=>[part.min[0]+x*step,part.min[1]+y*step,part.min[2]+z*step];
    const index=(x:number,y:number,z:number)=>x+(nx+1)*y+stride*z;
    for(let z=0;z<=nz;z++)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++) values[index(x,y,z)]=part.f(...coord(x,y,z));
    const color=new THREE.Color(part.c);
    const triangle=(a:V3,b:V3,c:V3)=> { const u=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)),v=new THREE.Vector3().subVectors(new THREE.Vector3(...c),new THREE.Vector3(...a)),normal=u.cross(v); const center:V3=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3], e=.002; const gradient=new THREE.Vector3(part.f(center[0]+e,center[1],center[2])-part.f(center[0]-e,center[1],center[2]),part.f(center[0],center[1]+e,center[2])-part.f(center[0],center[1]-e,center[2]),part.f(center[0],center[1],center[2]+e)-part.f(center[0],center[1],center[2]-e)); for(const p of normal.dot(gradient)<0?[a,c,b]:[a,b,c]){pos.push(...p);colors.push(color.r,color.g,color.b);ids.push(.1+pi*.007);} };
    for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++) {
      const points=corners.map(c=>coord(x+c[0],y+c[1],z+c[2])), ds=corners.map(c=>values[index(x+c[0],y+c[1],z+c[2])]??1);
      if(ds.every(d=>d>=0)||ds.every(d=>d<0))continue;
      for(const tet of tets){const inside=tet.filter(i=>(ds[i]??1)<0),outside=tet.filter(i=>(ds[i]??1)>=0);if(!inside.length||!outside.length)continue;
        const edge=(i:number,j:number):V3=>{const a=points[i]!,b=points[j]!,d=ds[i]??0,t=d/(d-(ds[j]??0));return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];};
        if(inside.length===1)triangle(edge(inside[0]!,outside[0]!),edge(inside[0]!,outside[1]!),edge(inside[0]!,outside[2]!));
        else if(inside.length===3)triangle(edge(outside[0]!,inside[0]!),edge(outside[0]!,inside[1]!),edge(outside[0]!,inside[2]!));
        else{const a=edge(inside[0]!,outside[0]!),b=edge(inside[0]!,outside[1]!),c=edge(inside[1]!,outside[0]!),d=edge(inside[1]!,outside[1]!);triangle(a,b,c);triangle(b,d,c);}
      }
    }
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('aId',new THREE.Float32BufferAttribute(ids,1));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g;
}
