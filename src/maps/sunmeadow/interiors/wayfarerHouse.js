export const wayfarerHouse = {
    name: "Wayfarer Cottage",
    mapType: "interior",
    palette: { top: "#000000", bottom: "#020202" },
    encounterRate: -1,
    wildCreatures: [],
    terrain: [
      "WWWWWWWWWW",
      "WRRRRRRRRW",
      "WRRRRRRRRW",
      "WRRRRRRRRW",
      "WRRRRRRRRW",
      "WRRRRRRRRW",
      "WRRRRRRRRW",
      "WWWWRWWWWW"
    ],
    signs: [
      { x: 5, y: 2, text: "A note reads: rest, explore, and return stronger." }
    ],
    furniture: [
      {
        x: 1,
        y: 1,
        width: 2,
        height: 2,
        type: "bed",
        name: "Traveler's Bed",
        text: "A neatly made bed waits for tired travelers."
      },
      {
        x: 6,
        y: 1,
        width: 2,
        height: 1,
        type: "shelf",
        name: "Keepsake Shelf",
        text: "The shelf holds old route charms and a few well-loved books."
      },
      {
        x: 2,
        y: 4,
        width: 2,
        height: 1,
        type: "table",
        name: "Wooden Table",
        text: "A small wooden table has a chipped mug and folded cloth on it."
      },
      {
        x: 7,
        y: 4,
        width: 1,
        height: 2,
        type: "stove",
        name: "Iron Stove",
        text: "The little iron stove still holds a comfortable warmth."
      }
    ],
    triggers: [
      {
        x: 4,
        y: 7,
        kind: "door-exit",
        targetMap: "sunmeadowWest",
        targetX: 25,
        targetY: 19,
        message: "You step back outside."
      }
    ]
  };
