// Shared terrain behaviour contract for Orb Bound 2D and 3D.
// Rendering and object collision remain independent of these definitions.
export const TILE_DEFINITIONS = Object.freeze(Object.fromEntries(
  Object.entries({
    G: { name: 'Grass', movement: 'land' },
    R: { name: 'Road', movement: 'land' },
    T: { name: 'Tall grass', movement: 'land' },
    '~': { name: 'Water', movement: 'swim' },
    W: { name: 'Stone wall', movement: 'blocked' },
    F: { name: 'Dense woodland', movement: 'blocked' },
    C: { name: 'Rocky cliff', movement: 'blocked' },
    H: { name: 'Hedgerow', movement: 'blocked' }
  }).map(([tile, definition]) => [tile, Object.freeze(definition)])
));

export function isBlockingTile(tile) {
  return !Object.hasOwn(TILE_DEFINITIONS, tile) ||
    TILE_DEFINITIONS[tile].movement === 'blocked';
}
