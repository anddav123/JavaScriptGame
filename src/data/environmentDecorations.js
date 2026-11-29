// Shared deterministic, walkable scenery placement. Coordinates are map-local.
export const decorationTypes = Object.freeze({
  shortGrass: Object.freeze({ blocking: false, variants: 4 }),
  wildflowers: Object.freeze({ blocking: false, variants: 4 }),
  smallStone: Object.freeze({ blocking: false, variants: 3 }),
  lowShrub: Object.freeze({ blocking: false, variants: 3 })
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
  return (map.reservedLandmarks ?? []).some(p => inside(p)) ||
    (map.buildings ?? []).some(p => inside(p, 1) || near(p.door)) ||
    [ ...(map.npcs ?? []), ...(map.signs ?? []), ...(map.triggers ?? []),
      ...(map.gathering?.points ?? []), ...(map.nature ?? []) ].some(p => near(p));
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
      if (randomAt(x, y, seed) >= density * (0.35 + patch * 1.3)) continue;
      const choice = randomAt(x, y, seed + 2);
      const flowers = randomAt(Math.floor(x / 3), Math.floor(y / 3), seed + 3) > 0.65;
      const type = choice < 0.55 ? "shortGrass" : choice < (flowers ? 0.88 : 0.70) ?
        "wildflowers" : choice < 0.94 ? "smallStone" : "lowShrub";
      result.push({ x, y, type, variant: Math.floor(randomAt(x, y, seed + 4) * decorationTypes[type].variants) });
    }
  }
  return result;
}
