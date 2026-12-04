export const rangerFieldStation = {
    name: "Ranger Field Station",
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
      "WWWWWRWWWW"
    ],
    signs: [
      { x: 5, y: 2, text: "Ranger log: creature activity around Sunmeadow is increasing." }
    ],
    furniture: [
      {
        x: 1,
        y: 1,
        width: 2,
        height: 1,
        type: "shelf",
        name: "Field Guide Shelf",
        text: "Field guides, twine, and spare notebooks are stacked in careful rows."
      },
      {
        x: 7,
        y: 1,
        width: 2,
        height: 1,
        type: "cabinet",
        name: "Supply Cabinet",
        text: "The cabinet is packed with bandages, sample jars, and trail markers."
      },
      {
        x: 2,
        y: 3,
        width: 2,
        height: 1,
        type: "mapTable",
        name: "Survey Table",
        text: "A Sunmeadow survey map is pinned beneath smooth river stones."
      },
      {
        x: 7,
        y: 4,
        width: 1,
        height: 2,
        type: "crateStack",
        name: "Supply Crates",
        text: "Sturdy crates hold field rations and spare ranger tools."
      }
    ],
    triggers: [
      {
        x: 5,
        y: 7,
        kind: "door-exit",
        targetMap: "sunmeadowEast",
        targetX: 41,
        targetY: 29,
        message: "You step back into Sunmeadow."
      }
    ]
  };
