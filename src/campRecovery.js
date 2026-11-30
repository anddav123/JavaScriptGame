// Shared deterministic campsite recovery for both game versions.
// Reserve fence tiles in both versions so recovered saves travel safely.
export function recoverCampsite(camp, maps, player = null) {
  if (camp == null) return null;
  if (typeof camp !== 'object' || Array.isArray(camp) ||
      !Object.hasOwn(maps, camp.mapId) ||
      !Number.isInteger(camp.x) || !Number.isInteger(camp.y))
    throw new Error('Invalid campsite data.');
  const map = maps[camp.mapId], rows = map.terrain;
  if (camp.y < 0 || camp.y >= rows.length || camp.x < 0 || camp.x >= rows[camp.y].length)
    throw new Error('Invalid campsite coordinates.');
  const at = (p,x,y) => p.x === x && p.y === y;
  const covers = (p,x,y) => x >= p.x && y >= p.y &&
    x < p.x + (p.width || 1) && y < p.y + (p.height || 1);
  const clear = (x,y) => rows[y]?.[x] === 'G' &&
    ![...(map.buildings ?? []), ...(map.furniture ?? []), ...(map.reservedLandmarks ?? [])].some(p => covers(p,x,y)) &&
    ![...(map.npcs ?? []), ...(map.signs ?? []), ...(map.triggers ?? []), ...(map.gathering?.points ?? [])].some(p => at(p,x,y)) &&
    !(map.decorations ?? []).some(p => p.type === 'gardenEdging' && at(p,x,y)) &&
    !(camp.mapId === 'sunmeadowEast' && y === 32 && x >= 20 && x <= 28);
  if (clear(camp.x,camp.y)) return { ...camp };
  let best = null, distance = Infinity;
  for (let y=0; y<rows.length; y++) for (let x=0; x<rows[y].length; x++) {
    if (!clear(x,y) || (player?.mapId === camp.mapId && at(player,x,y))) continue;
    // Leave at least one adjacent open approach to the tent.
    if (![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => clear(x+dx,y+dy))) continue;
    const d = (x-camp.x)**2 + (y-camp.y)**2;
    if (d < distance) { distance=d; best={...camp,x,y}; }
  }
  if (!best) throw new Error('No suitable campsite found on the saved map.');
  return best;
}
