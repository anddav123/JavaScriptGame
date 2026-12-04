export const newTownShop = {
    name: "New Town Shop",
    mapType: "interior",
    palette: { top: "#000000", bottom: "#020202" },
    encounterRate: -1,
    crafting: { station: "shop" },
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
      { x: 5, y: 1, text: "Today's stock: tonics, capture orbs, and warm field rations." }
    ],
    furniture: [
      {
        x: 1,
        y: 1,
        width: 2,
        height: 1,
        type: "shelf",
        name: "Tonic Shelf",
        text: "Bright tonic bottles are arranged from mild to extra-zingy."
      },
      {
        x: 7,
        y: 1,
        width: 2,
        height: 1,
        type: "shelf",
        name: "Orb Shelf",
        text: "Polished capture orbs sit in little straw nests."
      },
      {
        x: 2,
        y: 3,
        width: 6,
        height: 1,
        type: "table",
        name: "Shop Counter",
        text: "The counter smells faintly of cedar polish and berry sweets."
      },
      {
        x: 1,
        y: 5,
        width: 1,
        height: 1,
        type: "crateStack",
        name: "Delivery Crate",
        text: "A fresh delivery label reads: New Town Shop."
      },
      {
        x: 8,
        y: 5,
        width: 1,
        height: 1,
        type: "cabinet",
        name: "Locked Cabinet",
        text: "Rare supplies are tucked safely behind the little brass latch."
      }
    ],
    npcs: [
      {
        x: 5,
        y: 2,
        name: "Shopkeeper Lily",
        spritePath: "assets/npc/shopkeeper-sprite.png",
        opensCraftingStation: true,
        dialogue: "Bring me the right resources and I'll help you craft supplies.",
        introDialogue: {
          id: "lilyCraftingIntroSeen",
          speaker: "Shopkeeper Lily",
          title: "Shopkeeper",
          portraitPath: "assets/dialogue/shopkeeper-lily-portrait.jpg",
          spritePath: "assets/npc/shopkeeper-sprite.png",
          lines: [
            "Ah, a new gatherer! See those sparkling spots out in the grass?",
            "Herbs, mushrooms, and gems can all be used to craft supplies.",
            "Bring resources to me and I'll help turn them into tonics and capture orbs.",
            "Special items need careful hands — that's what shopkeepers are for."
          ]
        }
      }
    ],
    triggers: [
      {
        x: 5,
        y: 7,
        kind: "door-exit",
        targetMap: "sunmeadowEast",
        targetX: 31,
        targetY: 29,
        message: "You step back into New Town."
      }
    ]
  };
