export function rng(...seeds: string[]) {
  let state = 2166136261;
  for (const c of seeds.join(':')) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  const random = () => { state = Math.imul(state ^ (state >>> 15), 1 | state); state ^= state + Math.imul(state ^ (state >>> 7), 61 | state); return ((state ^ (state >>> 14)) >>> 0) / 4294967296; };
  return Object.assign(random, { range: (a: number, b: number) => a + random() * (b - a), chance: (p: number) => random() < p, pick: <T>(a: T[]) => a[Math.floor(random() * a.length)]! });
}
