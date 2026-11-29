// Shared deterministic, walkable scenery placement. Coordinates are map-local.
export const decorationTypes = Object.freeze({
  shortGrass: Object.freeze({ blocking: false, variants: 4 }),
  wildflowers: Object.freeze({ blocking: false, variants: 4 }),
  smallStone: Object.freeze({ blocking: false, variants: 3 }),
  lowShrub: Object.freeze({ blocking: false, variants: 3 }),
  flowerBed: Object.freeze({ blocking: false, variants: 3 }),
  gardenEdging: Object.freeze({ blocking: false, variants: 2 })
});

const profiles = Object.freeze({
  sunmeadowWest: { seed: 101, density: 0.24 },
  sunmeadowEast: { seed: 202, density: 0.13 }
});

function randomAt(x, y, seed) {
  let n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed, 1597334677);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function isDecorationProtected(map, x, y) {
  const near = (p, radius = 1) => p && Math.abs(x - p.x) <= radius && Math.abs(y - p.y) <= radius;
  const inside = (p, margin = 0) => x >= p.x - margin && y >= p.y - margin &&
    x < p.x + p.width + margin && y < p.y + p.height + margin;
  return (map.furniture ?? []).some(p => inside({...p,width:p.width??1,height:p.height??1})) || (map.reservedLandmarks ?? []).some(p => inside(p)) ||
    (map.buildings ?? []).some(p => inside(p, 1) || near(p.door)) ||
    [ ...(map.npcs ?? []), ...(map.signs ?? []), ...(map.triggers ?? []),
      ...(map.gathering?.points ?? []), ...(map.nature ?? []) ].some(p => near(p));
}

// Western meadow zones are deliberately broad and overlap softly.
function westernHabitat(map, x, y) {
  let woodland = false, roadside = false, ridge = false;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const tile = map.terrain[y + dy]?.[x + dx];
      woodland ||= tile === "F";
      ridge ||= tile === "C";
      roadside ||= tile === "R" && Math.abs(dx) + Math.abs(dy) === 1;
    }
  }
  const flowerPatch = [[13,19,5],[30,10,5],[12,38,5],[32,31,4]]
    .some(([cx,cy,r]) => (x-cx)**2 + (y-cy)**2 <= r*r);
  const clearing = ((x-18)/7)**2 + ((y-30)/4)**2 <= 1;
  if (roadside) return { density: 0.16, weights: [0.76,0.94,1] };
  if (clearing) return { density: 0.055, weights: [0.85,0.95,1] };
  if (woodland) return { density: 0.38, weights: [0.49,0.65,0.76] };
  if (ridge) return { density: 0.25, weights: [0.43,0.53,0.94] };
  if (flowerPatch) return { density: 0.40, weights: [0.25,0.88,0.97] };
  return { density: 0.17, weights: [0.68,0.83,0.96] };
}

// New Town: maintained settlement core, planted margins and wild outskirts.
function easternHabitat(map, x, y) {
  let woodland = false, ridge = false, hedge = false, roadside = false;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const distance = Math.abs(dx) + Math.abs(dy);
      if (distance > 2) continue;
      const tile = map.terrain[y + dy]?.[x + dx];
      woodland ||= tile === "F";
      ridge ||= tile === "C";
      hedge ||= tile === "H";
      roadside ||= tile === "R" && distance === 1;
    }
  }
  const core = x >= 22 && x <= 52 && y >= 26 && y <= 42;
  const plantedMargin = core && (map.buildings ?? []).some(b =>
    x >= b.x - 3 && x < b.x + b.width + 3 &&
    y >= b.y - 3 && y < b.y + b.height + 3);
  if (core && roadside) return { density: 0.07, weights: [0.65,0.95,1] };
  if (plantedMargin) return { density: 0.32, weights: [0.25,0.78,0.82] };
  if (core) return { density: 0.045, weights: [0.78,0.94,1] };
  if (roadside) return { density: 0.12, weights: [0.76,0.94,1] };
  if (hedge) return { density: 0.26, weights: [0.45,0.72,0.78] };
  if (woodland) return { density: 0.28, weights: [0.52,0.72,0.83] };
  if (ridge) return { density: 0.20, weights: [0.48,0.58,0.95] };
  return { density: 0.13, weights: [0.65,0.83,0.96] };
}

export function createDecorations(mapId, map) {
  if (!Object.hasOwn(profiles, mapId)) return [];
  const { seed, density } = profiles[mapId];
  const result = [];
  for (let y = 0; y < map.terrain.length; y++) {
    for (let x = 0; x < map.terrain[y].length; x++) {
      if (map.terrain[y][x] !== "G" || isDecorationProtected(map, x, y)) continue;
      // Broad patches leave open spaces; smaller patches cluster flowers.
      const patch = randomAt(Math.floor(x / 5), Math.floor(y / 5), seed + 1);
      const habitat = mapId === "sunmeadowWest" ? westernHabitat(map, x, y) : easternHabitat(map, x, y);
      if (randomAt(x, y, seed) >= (habitat?.density ?? density) * (0.35 + patch * 1.3)) continue;
      const choice = randomAt(x, y, seed + 2);
      const flowers = randomAt(Math.floor(x / 3), Math.floor(y / 3), seed + 3) > 0.65;
      const type = habitat ? (choice < habitat.weights[0] ? "shortGrass" :
        choice < habitat.weights[1] ? "wildflowers" :
        choice < habitat.weights[2] ? "smallStone" : "lowShrub") : choice < 0.55 ? "shortGrass" : choice < (flowers ? 0.88 : 0.70) ?
        "wildflowers" : choice < 0.94 ? "smallStone" : "lowShrub";
      result.push({ x, y, type, variant: Math.floor(randomAt(x, y, seed + 4) * decorationTypes[type].variants) });
    }
  }
  if (mapId === "sunmeadowEast") {
    // Low walkable garden edging, not a full-height collision fence.
    const beds = [
      [30,24,0],[31,24,0],[32,24,0],
      [40,24,1],[41,24,1],[42,24,1],
      [21,33,2],[21,34,2],[21,35,2],
      [27,33,0],[27,34,0],[27,35,0],
      [44,40,1],[44,41,1]
    ];
    const edging = [[30,23,0],[31,23,0],[32,23,0],[40,23,0],[41,23,0],[42,23,0],
      [20,33,1],[20,34,1],[20,35,1],[28,33,1],[28,34,1],[28,35,1]];
    for (const [type,points] of [["flowerBed",beds],["gardenEdging",edging]]) {
      for (const [x,y,variant] of points) {
        if (map.terrain[y]?.[x] !== "G" || isDecorationProtected(map,x,y)) continue;
        const index=result.findIndex(p=>p.x===x&&p.y===y);
        if(index!==-1)result.splice(index,1);
        result.push({x,y,type,variant});
      }
    }
  }
  return result;
}
