// Shared Sunmeadow revision migration. Missing revision means original 72x20 map.
function migrateToRevision2(save, maps) {
  const world = save.world;
  const revision = world.sunmeadowRevision ?? 1;
  if (revision !== 1 && revision !== 2) throw new Error('Unsupported Sunmeadow map revision.');
  if (revision === 2) return;
  // Early expansion builds exported saves before the revision marker existed.
  const expandedPoint = p => Number.isInteger(p?.x) && Number.isInteger(p?.y) && p.x >= 0 && p.y >= 0 && p.x < 96 && p.y < 48 && (p.x >= 72 || p.y >= 20);
  if (world.sunmeadowRevision == null && (
    (world.currentMapId === 'sunmeadow' && expandedPoint(save.player)) ||
    (world.camp?.mapId === 'sunmeadow' && expandedPoint(world.camp)) ||
    (Array.isArray(world.gathering?.sunmeadow?.spots) && world.gathering.sunmeadow.spots.some(expandedPoint))
  )) {
    world.sunmeadowRevision = 2;
    return;
  }
  const map = maps.sunmeadow;
  function relocate(point, camp = false) {
    const {x,y} = point;
    if (!Number.isInteger(x) || !Number.isInteger(y) || x<0 || x>=72 || y<0 || y>=20)
      throw new Error('Invalid original Sunmeadow coordinates.');
    let target;
    if (x===1 && y===1) target=[5,5];
    else if (x<31) {
      if (x>=24 && y<=7) target=[39,13];
      else if (x>=22 && y<=13) target=[25,19];
      else target=[Math.round(5+x*1.1),Math.round(5+y*1.9)];
    } else if (x>=66 && y<=4) target=[51,10];
    else if (y>=14) target=x>=67?[94,37]:[Math.round(64+(x-31)*.65),33];
    else target=[Math.round(53+(x-31)*.85),Math.round(6+y*1.4)];
    const west=x<31;
    let best=null, distance=Infinity;
    for(let yy=0;yy<map.terrain.length;yy++) for(let xx=0;xx<map.terrain[yy].length;xx++){
      if(west ? xx>=41 : xx<50) continue;
      const tile=map.terrain[yy][xx];
      if(camp ? tile!=='G' : !['G','R','T'].includes(tile)) continue;
      if((map.buildings??[]).some(b=>xx>=b.x&&xx<b.x+b.width&&yy>=b.y&&yy<b.y+b.height))continue;
      if([...(map.triggers??[]),...(map.signs??[]),...(map.npcs??[])].some(p=>p.x===xx&&p.y===yy))continue;
      if(camp && (map.reservedLandmarks??[]).some(b=>xx>=b.x&&xx<b.x+b.width&&yy>=b.y&&yy<b.y+b.height))continue;
      if(!camp && world.camp?.mapId==='sunmeadow' && world.camp.x===xx && world.camp.y===yy)continue;
      const d=(xx-target[0])**2+(yy-target[1])**2;
      if(d<distance){best={x:xx,y:yy};distance=d;}
    }
    if(!best)throw new Error('No safe Sunmeadow migration position.');
    Object.assign(point,best);
  }
  if(world.camp?.mapId==='sunmeadow')relocate(world.camp,true);
  if(world.currentMapId==='sunmeadow'){relocate(save.player);delete save.player.position3D;}
  // Old resource coordinates are obsolete; inventory is untouched.
  if(world.gathering)delete world.gathering.sunmeadow;
  world.sunmeadowRevision=2;
}

// Revision 3 separates the two sides of the continuous ridge.
export function migrateSunmeadowSave(save, maps) {
  const world = save.world;
  if (world.sunmeadowRevision === 3) return;
  migrateToRevision2(save, maps);
  const original = maps.sunmeadow;
  function convert(point) {
    const {x,y} = point;
    const row = original.terrain[y];
    if (!Number.isInteger(x) || !Number.isInteger(y) || !row || x < 0 || x >= row.length)
      throw new Error('Invalid expanded Sunmeadow coordinates.');
    const west = x < row.indexOf('C');
    if (!west && x <= row.lastIndexOf('C')) throw new Error('Save position is inside Ember Ridge.');
    point.x = x - (west ? 0 : 40);
    return west ? 'sunmeadowWest' : 'sunmeadowEast';
  }
  if (world.camp?.mapId === 'sunmeadow') world.camp.mapId = convert(world.camp);
  if (world.currentMapId === 'sunmeadow') {
    world.currentMapId = convert(save.player);
    delete save.player.position3D;
  }
  const old = world.gathering?.sunmeadow;
  if (old) {
    const pending = Array.isArray(old.pending) ? old.pending.filter(Number.isFinite).sort((a,b)=>a-b) : [];
    for (const id of ['sunmeadowWest','sunmeadowEast']) {
      const config = maps[id].gathering;
      const offset = id === 'sunmeadowEast' ? 40 : 0;
      const spots = (Array.isArray(old.spots) ? old.spots : []).filter(s => config.points.some(p=>p.x+offset===s?.x && p.y===s?.y) && config.resources.some(r=>r.id===s.id)).map(s=>({...s,x:s.x-offset})).slice(0,config.maxActive);
      const timers = pending.splice(0,config.maxActive-spots.length);
      while (timers.length+spots.length < config.maxActive) timers.push(0);
      world.gathering[id] = {spots,pending:timers.sort((a,b)=>a-b)};
    }
    delete world.gathering.sunmeadow;
  }
  world.sunmeadowRevision = 3;
}
