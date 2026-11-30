import {
  CREATURE_HP_PER_LEVEL,
  CREATURE_MAX_LEVEL,
  CREATURE_MIN_LEVEL,
  INITIAL_PLAYER_MAX_MP,
  PLAYER_PARTY_MAX_SIZE,
  PLAYER_MP_RECHARGE_AMOUNT,
  PLAYER_MP_RECHARGE_STEP_INTERVAL,
  TILE_SIZE
} from "./constants.js";
import { createAscensionCutsceneController } from "./ascensionCutscene.js";
import { createAudioController } from "./audio.js";
import { createBattleController } from "./battle.js";
import { createCampMenuController } from "./campMenu.js";
import { createCanvasUi } from "./canvasUi.js";
import { cutscenes } from "./cutscenes.js";
import { creatureTemplates, defaultMovesForLevel, MAX_CREATURE_MOVES } from "./creatures.js";
import {
  levelForTotalXp,
  maxCreatureXp,
  migrateCreatureXp,
  totalXpForLevel
} from "./creatureXp.js";
import { createDialogueSceneController } from "./dialogueScene.js";
import { createInitialInventory, createInitialLearnedRecipes } from "./inventory.js";
import { createMenuController } from "./menu.js";
import { moveCatalog } from "./moves.js";
import { createNonPlayerCharacterController } from "./nonPlayerCharacter.js";
import { createSaveController } from "./save.js";
import { createSpriteController } from "./sprites.js";
import { createStartMenuController } from "./startMenu.js";
import { createStoryController } from "./story.js";
import { createDecorationRenderer } from "./environmentArtwork.js";
import { createTileRenderer } from "./tiles.js";
import { createWorldController } from "./world.js";
import { createWorldObjectRenderer } from "./worldObjects.js";
import { getTypeColor } from "./types.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const drawDecoration = createDecorationRenderer(ctx);
const canvasFrame = document.getElementById("canvas-frame");
const fullscreenToggle = document.getElementById("fullscreen-toggle");

const VIEW_COLS = Math.floor(canvas.width / TILE_SIZE);
const VIEW_ROWS = Math.floor(canvas.height / TILE_SIZE);

const keys = new Set();
let mouse = { x: 0, y: 0 };
const scheduleAudioSync = typeof queueMicrotask === "function"
  ? queueMicrotask
  : (callback) => setTimeout(callback, 0);

const {
  drawCoverImage,
  drawHpBar,
  drawRoundedRect,
  drawText,
  traceRoundedRectPath,
  wrapText
} = createCanvasUi({ canvas, ctx });

const gameState = {
  scene: "start",
  message: "Walk through tall grass to find a battle.",
  messageShownAt: performance.now(),
  encounterTransition: {
    active: false,
    startedAt: 0,
    duration: 1200,
    switchAt: 540,
    enemyName: ""
  },
  camera: { x: 0, y: 0 },
  startMenu: {
    index: 0
  },
  menu: {
    mode: "main",
    mainIndex: 0,
    partyIndex: 0,
    recipeIndex: 0,
    craftFeedback: "",
    craftFeedbackShownAt: 0,
    bagTabIndex: 0,
    bagItemIndex: 0
  },
  campMenu: {
    mode: "main",
    mainIndex: 0,
    storedIndex: 0,
    partyIndex: 0,
    selectedStoredIndex: null,
    pendingCreature: null
  },
  world: {
    currentMapId: "sunmeadowWest",
    camp: null,
    start: { mapId: "sunmeadowWest", x: 5, y: 5 }
  },
  swimPrompt: null,
  player: {
    x: 5,
    y: 5,
    facing: "down",
    isSwimming: false,
    walkFrame: 0,
    lastMovedAt: 0,
    inventory: createInitialInventory(),
    learnedRecipes: createInitialLearnedRecipes(),
    skills: { swim: false },
    wins: 0,
    maxMp: INITIAL_PLAYER_MAX_MP,
    mp: INITIAL_PLAYER_MAX_MP,
    mpRechargeStepProgress: 0,
    tutorials: {},
    battles: {},
    activeIndex: 0,
    campCreatures: [],
    party: [
      createCreatureInstance("Cubling", { nickname: "Rory", role: "Starter", captured: true })
    ]
  },
  battle: null,
  cutscene: null,
  ascensionSequence: null,
  moveLearning: null,
  pointerHotspot: null
};

const audioController = createAudioController({ gameState });
let openShopCraftMenuFromWorld = () => {};
let startNpcDialogueFromWorld = () => {};

const worldController = createWorldController({
  canvas,
  gameState,
  setMessage,
  clamp,
  onPlayerStep: rechargePlayerMp,
  onEncounter: () => {
    audioController.playSoundEffect("encounter");
    battleController.beginEncounter();
  },
  onCampInteract: () => openCampMenu(),
  onShopCraft: (npc) => startNpcDialogueFromWorld(npc, { onComplete: () => openShopCraftMenuFromWorld() }),
  onNpcDialogue: (npc) => startNpcDialogueFromWorld(npc),
  onNpcBattle: (npc) => startTrainerChallengeDialogue(npc),
  onSwimPrompt: (prompt) => openSwimPrompt(prompt)
});

const {
  currentMap,
  currentMapCols,
  currentMapRows,
  currentGatheringSpots,
  ensureGatheringSpots,
  interactFacing,
  isTrainerChaseLockActive,
  isWalkable,
  movePlayer,
  tileAt,
  updateCamera,
  updateNpcChases,
  worldToScreenX,
  worldToScreenY
} = worldController;

const spriteController = createSpriteController({
  ctx,
  getActiveCreature,
  drawRoundedRect,
  traceRoundedRectPath
});

const {
  drawCreatureSprite,
  drawPlayer,
  preloadCreatureSprite
} = spriteController;

const {
  drawCampMenuOverlay,
  handleCampMenuNavigation,
  openCampMenu,
  openCampStorageFullMenu
} = createCampMenuController({
  canvas,
  ctx,
  gameState,
  setMessage,
  clamp,
  drawCreatureSprite,
  drawRoundedRect,
  drawText,
  wrapText
});

const {
  drawMapTile
} = createTileRenderer({ ctx });

const {
  drawWorldObjects
} = createWorldObjectRenderer({
  canvas,
  ctx,
  worldToScreenX,
  worldToScreenY,
  clamp,
  drawRoundedRect,
  drawText
});

const {
  drawNpcs
} = createNonPlayerCharacterController({
  canvas,
  ctx,
  gameState,
  worldToScreenX,
  worldToScreenY,
  drawRoundedRect,
  drawText
});

const ascensionCutsceneController = createAscensionCutsceneController({
  canvas,
  ctx,
  gameState,
  clearKeys: () => keys.clear(),
  setMessage,
  clamp,
  drawRoundedRect,
  drawText,
  wrapText,
  drawCreatureSprite,
  preloadCreatureSprite
});

const {
  advanceAscensionScene,
  drawAscensionScene,
  startAscensionSequence
} = ascensionCutsceneController;

const battleController = createBattleController({
  canvas,
  ctx,
  gameState,
  getMouse: () => mouse,
  getActiveCreature,
  createCreatureInstance,
  currentMap,
  setMessage,
  clamp,
  clearKeys: () => keys.clear(),
  drawRoundedRect,
  drawText,
  drawHpBar,
  drawCreatureSprite,
  startAscensionSequence,
  startMoveLearningSequence: (learnMoves, outcomeMessage, ascensionScenes = []) => {
    gameState.moveLearning = {
      queue: learnMoves,
      outcomeMessage,
      ascensionScenes,
      selectionIndex: 0
    };
    gameState.scene = "moveLearning";
  },
  onCampStorageFull: openCampStorageFullMenu,
  onPartyFainted: startPartyFaintedCutscene
});

const saveController = createSaveController({
  gameState,
  createCreatureInstance,
  currentMap,
  isWalkable,
  updateCamera,
  setMessage,
  resetEncounterTransition,
  clamp
});

const storyController = createStoryController({
  canvas,
  ctx,
  gameState,
  cutscenes,
  drawRoundedRect,
  drawText,
  wrapText,
  onComplete: beginNewGame
});

const dialogueSceneController = createDialogueSceneController({
  canvas,
  ctx,
  gameState,
  drawRoundedRect,
  drawText,
  wrapText
});

function startTrainerChallengeDialogue(npc) {
  const challengeLine = npc?.battle?.challengeLine || `${npc.name} challenges you to a battle!`;
  dialogueSceneController.startDialogueScene({
    speaker: npc.name,
    title: "Trainer",
    portraitPath: npc.introDialogue?.portraitPath || null,
    spritePath: npc.spritePath || null,
    lines: [challengeLine]
  }, {
    onComplete: () => battleController.beginTrainerBattle(npc)
  });
}

const {
  drawMenuOverlay,
  handleMenuNavigation,
  openMenu,
  openShopCraftMenu
} = createMenuController({
  canvas,
  ctx,
  gameState,
  saveController,
  tileAt,
  currentMap,
  getActiveCreature,
  setMessage,
  drawCreatureSprite,
  drawRoundedRect,
  drawText,
  wrapText
});

openShopCraftMenuFromWorld = openShopCraftMenu;

function showNpcMessage(npc) {
  setMessage(`${npc.name}: ${npc.dialogue}`);
}

function applyNpcRewards(npc) {
  if (npc?.grantsFlag && !gameState.player.tutorials?.[npc.grantsFlag]) {
    gameState.player.tutorials = {
      ...(gameState.player.tutorials || {}),
      [npc.grantsFlag]: true
    };
    setMessage(`${npc.name}: ${npc.rewardMessage || npc.dialogue}`);
    return true;
  }

  if (npc?.grantsSkill === "swim" && !gameState.player.skills?.swim) {
    gameState.player.skills = {
      ...(gameState.player.skills || {}),
      swim: true
    };
    setMessage(`${npc.name}: ${npc.rewardMessage || "You learned to swim."}`);
    return true;
  }

  return false;
}

startNpcDialogueFromWorld = (npc, options = {}) => {
  const introDialogue = npc?.introDialogue;
  const tutorialId = introDialogue?.id;
  const requiredFlag = npc?.requiresFlag;

  if (requiredFlag && !gameState.player.tutorials?.[requiredFlag]) {
    setMessage(`${npc.name}: ${npc.blockedDialogue || npc.dialogue}`);
    return;
  }

  if (introDialogue && tutorialId && !gameState.player.tutorials?.[tutorialId]) {
    gameState.player.tutorials = {
      ...(gameState.player.tutorials || {}),
      [tutorialId]: true
    };
    dialogueSceneController.startDialogueScene(introDialogue, {
      onComplete: () => {
        if (typeof options.onComplete === "function") {
          options.onComplete();
        } else if (!applyNpcRewards(npc)) {
          showNpcMessage(npc);
        } else {
          return;
        }
      }
    });
    return;
  }

  if (typeof options.onComplete === "function") {
    options.onComplete();
  } else if (!applyNpcRewards(npc)) {
    showNpcMessage(npc);
  } else {
    return;
  }
};

const {
  drawStartMenu,
  handleStartMenuNavigation,
  selectStartMenuOption,
  startMenuOptionAtPoint
} = createStartMenuController({
  canvas,
  ctx,
  gameState,
  saveController,
  beginIntroCutscene: () => storyController.startCutscene("intro"),
  drawCoverImage,
  drawRoundedRect,
  drawText
});

storyController.schedulePreloadCutsceneImages();

function createCreatureInstance(species, overrides = {}) {
  const template = creatureTemplates[species];
  const requestedLevel = Number.isFinite(overrides.level)
    ? clamp(Math.round(overrides.level), CREATURE_MIN_LEVEL, CREATURE_MAX_LEVEL)
    : CREATURE_MIN_LEVEL;

  let xp;
  let level;
  if (Number.isFinite(overrides.xp) && Number.isFinite(overrides.level)) {
    xp = migrateCreatureXp(requestedLevel, overrides.xp);
    level = levelForTotalXp(xp);
  } else if (Number.isFinite(overrides.xp)) {
    xp = clamp(Math.round(overrides.xp), 0, maxCreatureXp());
    level = levelForTotalXp(xp);
  } else {
    level = requestedLevel;
    xp = totalXpForLevel(level);
  }

  const leveledMaxHp = template.maxHp + (level - CREATURE_MIN_LEVEL) * CREATURE_HP_PER_LEVEL;
  const maxHp = Number.isFinite(overrides.maxHp) ? Math.max(1, Math.round(overrides.maxHp)) : leveledMaxHp;
  const moves = Array.isArray(overrides.moves)
    ? [...new Set(overrides.moves)].filter((moveId) => moveCatalog[moveId]).slice(0, MAX_CREATURE_MOVES)
    : defaultMovesForLevel(species, level);
  return {
    species: template.species,
    nickname: overrides.nickname || template.nickname,
    color: template.color ?? getTypeColor(template.type),
    type: template.type,
    spritePath: template.spritePath,
    fallbackSpritePath: template.fallbackSpritePath,
    role: overrides.role || template.role,
    level,
    xp,
    maxHp,
    hp: Number.isFinite(overrides.hp) ? clamp(Math.round(overrides.hp), 0, maxHp) : maxHp,
    attackBoost: 0,
    moves: moves.length > 0 ? moves : [...template.moves].slice(0, MAX_CREATURE_MOVES),
    description: template.description,
    captured: overrides.captured ?? false
  };
}

function getActiveCreature() {
  return gameState.player.party[gameState.player.activeIndex];
}

function setMessage(text) {
  gameState.message = text;
  gameState.messageShownAt = performance.now();
}

function resetEncounterTransition() {
  gameState.encounterTransition.active = false;
  gameState.encounterTransition.startedAt = 0;
  gameState.encounterTransition.enemyName = "";
}

function rechargePlayerMp() {
  if (gameState.player.mp >= gameState.player.maxMp) {
    gameState.player.mpRechargeStepProgress = 0;
    return;
  }

  const currentStepProgress = Number.isFinite(gameState.player.mpRechargeStepProgress)
    ? gameState.player.mpRechargeStepProgress
    : 0;
  gameState.player.mpRechargeStepProgress = currentStepProgress + 1;

  if (gameState.player.mpRechargeStepProgress < PLAYER_MP_RECHARGE_STEP_INTERVAL) {
    return;
  }

  const rechargeCount = Math.floor(gameState.player.mpRechargeStepProgress / PLAYER_MP_RECHARGE_STEP_INTERVAL);
  gameState.player.mp = clamp(
    gameState.player.mp + rechargeCount * PLAYER_MP_RECHARGE_AMOUNT,
    0,
    gameState.player.maxMp
  );
  gameState.player.mpRechargeStepProgress %= PLAYER_MP_RECHARGE_STEP_INTERVAL;

  if (gameState.player.mp >= gameState.player.maxMp) {
    gameState.player.mpRechargeStepProgress = 0;
  }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await canvasFrame.requestFullscreen();
    }
  } catch {
    setMessage("Fullscreen is unavailable in this browser.");
  }
}

function unlockAudioFromUserGesture() {
  audioController.unlockAudio();
  scheduleAudioSync(() => audioController.sync());
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function beginNewGame() {
  gameState.scene = "world";
  setMessage(`Welcome to ${currentMap().name}.`);
  updateCamera();
}

function recoverPartyAfterFainting({ recoveryPoint, outcomeMessage }) {
  for (const creature of gameState.player.party) {
    creature.hp = creature.maxHp;
  }
  gameState.player.mp = gameState.player.maxMp;
  gameState.player.mpRechargeStepProgress = 0;

  gameState.world.currentMapId = recoveryPoint.mapId;
  gameState.player.x = recoveryPoint.x;
  gameState.player.y = recoveryPoint.y;
  gameState.player.facing = "down";
  gameState.player.walkFrame = 0;
  gameState.player.lastMovedAt = 0;
  gameState.scene = "world";
  gameState.battle = null;
  gameState.pointerHotspot = null;
  resetEncounterTransition();
  updateCamera();

  if (outcomeMessage) {
    setMessage(outcomeMessage);
  }
}

function startPartyFaintedCutscene({ recoveryPoint, outcomeMessage }) {
  keys.clear();
  storyController.startCutscene("partyFainted", {
    onComplete: () => recoverPartyAfterFainting({ recoveryPoint, outcomeMessage })
  });
}

function handleWorldInput() {
  if (gameState.scene !== "world") {
    keys.clear();
    return;
  }

  if (isTrainerChaseLockActive()) {
    keys.clear();
    return;
  }

  if (keys.has("ArrowUp") || keys.has("w")) {
    movePlayer(0, -1);
  } else if (keys.has("ArrowDown") || keys.has("s")) {
    movePlayer(0, 1);
  } else if (keys.has("ArrowLeft") || keys.has("a")) {
    movePlayer(-1, 0);
  } else if (keys.has("ArrowRight") || keys.has("d")) {
    movePlayer(1, 0);
  }

  keys.clear();
}

function openSwimPrompt({ dx, dy }) {
  keys.clear();
  gameState.swimPrompt = {
    dx,
    dy,
    selectionIndex: 0
  };
  gameState.scene = "swimPrompt";
}

function closeSwimPrompt() {
  gameState.swimPrompt = null;
  gameState.scene = "world";
}

function handleSwimPromptNavigation(key) {
  const prompt = gameState.swimPrompt;
  if (!prompt) {
    closeSwimPrompt();
    return;
  }

  if (key === "ArrowUp" || key === "ArrowDown" || key === "w" || key === "s") {
    prompt.selectionIndex = prompt.selectionIndex === 0 ? 1 : 0;
    return;
  }

  if (key === "Backspace" || key === "Escape") {
    setMessage("You stay on dry land.");
    closeSwimPrompt();
    return;
  }

  if (key === "Enter" || key === " " || key === "Spacebar") {
    const shouldSwim = prompt.selectionIndex === 0;
    const { dx, dy } = prompt;
    closeSwimPrompt();
    if (shouldSwim) {
      movePlayer(dx, dy, { skipSwimPrompt: true });
    } else {
      setMessage("You stay on dry land.");
    }
  }
}

function drawSwimPromptOverlay() {
  const prompt = gameState.swimPrompt;
  if (!prompt) return;

  const panelWidth = 420;
  const panelHeight = 190;
  const panelX = (canvas.width - panelWidth) / 2;
  const panelY = canvas.height - panelHeight - 36;
  const options = ["Swim", "Stay"];

  ctx.save();
  ctx.fillStyle = "rgba(12, 32, 45, 0.28)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(panelX, panelY, panelWidth, panelHeight, 20, "rgba(255, 248, 238, 0.96)", "#3d271d");
  drawText("The water is deep here.", panelX + 28, panelY + 42, {
    font: "18px 'Press Start 2P'",
    color: "#b93c2f"
  });
  drawText("Do you want to swim?", panelX + 28, panelY + 78, {
    font: "22px Outfit",
    color: "#4a2c21"
  });

  options.forEach((label, index) => {
    const selected = prompt.selectionIndex === index;
    const y = panelY + 108 + index * 34;
    drawRoundedRect(panelX + 28, y, panelWidth - 56, 28, 10, selected ? "#2a9d8f" : "rgba(125, 108, 92, 0.14)", selected ? "#1f5f58" : null);
    drawText(label, panelX + 48, y + 20, {
      font: "16px 'Press Start 2P'",
      color: selected ? "#fff8f0" : "#694435"
    });
  });
  ctx.restore();
}

function drawCamp(camp) {
  if (!camp || camp.mapId !== gameState.world.currentMapId) return;

  const px = worldToScreenX(camp.x);
  const py = worldToScreenY(camp.y);
  if (px + TILE_SIZE < 0 || py + TILE_SIZE < 0 || px > canvas.width || py > canvas.height) return;

  ctx.fillStyle = "rgba(45, 27, 20, 0.25)";
  ctx.beginPath();
  ctx.ellipse(px + 24, py + 40, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#6d4b2f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 8, py + 40);
  ctx.lineTo(px + 24, py + 10);
  ctx.lineTo(px + 40, py + 40);
  ctx.moveTo(px + 24, py + 10);
  ctx.lineTo(px + 24, py + 42);
  ctx.stroke();

  ctx.fillStyle = "#d96459";
  ctx.beginPath();
  ctx.moveTo(px + 7, py + 39);
  ctx.quadraticCurveTo(px + 14, py + 24, px + 24, py + 11);
  ctx.lineTo(px + 24, py + 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#6d2d24";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#f3a65a";
  ctx.beginPath();
  ctx.moveTo(px + 24, py + 11);
  ctx.quadraticCurveTo(px + 35, py + 24, px + 41, py + 39);
  ctx.lineTo(px + 24, py + 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#8f332b";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#4e2d1f";
  ctx.beginPath();
  ctx.moveTo(px + 21, py + 40);
  ctx.lineTo(px + 24, py + 25);
  ctx.lineTo(px + 30, py + 40);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 241, 205, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 13, py + 35);
  ctx.quadraticCurveTo(px + 17, py + 25, px + 23, py + 16);
  ctx.moveTo(px + 31, py + 25);
  ctx.quadraticCurveTo(px + 35, py + 31, px + 38, py + 37);
  ctx.stroke();

  drawRoundedRect(px + 5, py + 39, 38, 4, 0, "#6d4b2f");
  drawRoundedRect(px + 9, py + 42, 5, 3, 0, "#c8553d");
  drawRoundedRect(px + 34, py + 42, 5, 3, 0, "#c8553d");
}

function drawLeafShape(cx, cy, width, height, rotation, fill, stroke) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -height / 2);
  ctx.bezierCurveTo(width / 2, -height / 4, width / 2, height / 4, 0, height / 2);
  ctx.bezierCurveTo(-width / 2, height / 4, -width / 2, -height / 4, 0, -height / 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 220, 0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -height / 3);
  ctx.lineTo(0, height / 3);
  ctx.stroke();
  ctx.restore();
}

function drawCrystalShape(cx, cy, width, height, fill, stroke, glow) {
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(cx, cy + height * 0.32, width * 0.7, height * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - height / 2);
  ctx.lineTo(cx + width / 2, cy - height * 0.05);
  ctx.lineTo(cx + width * 0.28, cy + height / 2);
  ctx.lineTo(cx - width * 0.28, cy + height / 2);
  ctx.lineTo(cx - width / 2, cy - height * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.moveTo(cx - width * 0.12, cy - height * 0.32);
  ctx.lineTo(cx + width * 0.14, cy - height * 0.06);
  ctx.lineTo(cx - width * 0.02, cy + height * 0.22);
  ctx.closePath();
  ctx.fill();
}

function drawMeadowHerbSpot(px, py, pulse) {
  ctx.strokeStyle = "#2f6d3f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + 24, py + 40);
  ctx.quadraticCurveTo(px + 22, py + 28, px + 24, py + 18 - pulse * 2);
  ctx.stroke();
  drawLeafShape(px + 17, py + 31, 13, 25, -0.65, "#63c96b", "#2f6d3f");
  drawLeafShape(px + 30, py + 28, 13, 25, 0.65, "#77dd77", "#2f6d3f");
  drawLeafShape(px + 24, py + 22 - pulse * 2, 12, 24, 0, "#98e879", "#2f6d3f");
}

function drawGlowMushroomSpot(px, py, pulse) {
  ctx.fillStyle = "#e8d8ff";
  ctx.strokeStyle = "#6f4c8b";
  ctx.lineWidth = 2;
  drawRoundedRect(px + 20, py + 27, 8, 14, 4, "#f3eaff", "#6f4c8b");
  ctx.beginPath();
  ctx.ellipse(px + 24, py + 24, 15, 9 + pulse * 2, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff8c7";
  for (const [dx, dy] of [[-6, -2], [0, -5], [7, -1]]) {
    ctx.beginPath();
    ctx.arc(px + 24 + dx, py + 24 + dy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCaveMossSpot(px, py, pulse) {
  ctx.fillStyle = "#426b3a";
  ctx.strokeStyle = "#223c24";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px + 24, py + 34, 18, 8 + pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#79b75a";
  for (const [dx, dy, radius] of [[-10, -2, 4], [-3, -5, 5], [6, -3, 4], [12, 1, 3]]) {
    ctx.beginPath();
    ctx.arc(px + 24 + dx, py + 34 + dy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawResourceSpotMarker(spot, px, py, pulse) {
  const bob = pulse * 3;
  ctx.save();
  ctx.translate(px + TILE_SIZE / 2, py + TILE_SIZE / 2);
  ctx.scale(0.5, 0.5);
  ctx.translate(-(px + TILE_SIZE / 2), -(py + TILE_SIZE / 2));
  switch (spot.resourceId) {
    case "meadowHerb":
      drawMeadowHerbSpot(px, py, pulse);
      break;
    case "glowMushroom":
      drawGlowMushroomSpot(px, py, pulse);
      break;
    case "shardGem":
      drawCrystalShape(px + 24, py + 27 - bob, 22, 32, "#7fd8ff", "#1f5f89", "rgba(127, 216, 255, 0.25)");
      break;
    case "emberGem":
      drawCrystalShape(px + 24, py + 27 - bob, 22, 32, "#ff8a3d", "#8f332b", "rgba(255, 138, 61, 0.28)");
      break;
    case "caveMoss":
      drawCaveMossSpot(px, py, pulse);
      break;
    default:
      drawCrystalShape(px + 24, py + 27 - bob, 22, 32, "#f4d35e", "#7a5434", "rgba(255, 244, 174, 0.3)");
      break;
  }
  ctx.restore();
}

function drawGatheringSpots() {
  ensureGatheringSpots();

  for (const spot of currentGatheringSpots()) {
    const px = worldToScreenX(spot.x);
    const py = worldToScreenY(spot.y);
    if (px + TILE_SIZE < 0 || py + TILE_SIZE < 0 || px > canvas.width || py > canvas.height) continue;

    const pulse = (Math.sin(performance.now() / 260 + spot.x + spot.y) + 1) / 2;
    ctx.save();
    ctx.globalAlpha = 0.86 + pulse * 0.14;
    ctx.fillStyle = "rgba(255, 244, 174, 0.22)";
    ctx.beginPath();
    ctx.ellipse(px + 24, py + 38, 8 + pulse * 1.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawResourceSpotMarker(spot, px, py, pulse);
    ctx.restore();
  }
}

function drawWorld() {
  updateCamera();

  const map = currentMap();
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, map.palette.top);
  gradient.addColorStop(1, map.palette.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const startCol = Math.floor(gameState.camera.x / TILE_SIZE);
  const endCol = Math.min(currentMapCols(), startCol + VIEW_COLS + 2);
  const startRow = Math.floor(gameState.camera.y / TILE_SIZE);
  const endRow = Math.min(currentMapRows(), startRow + VIEW_ROWS + 2);

  for (let y = startRow; y < endRow; y += 1) {
    for (let x = startCol; x < endCol; x += 1) {
      drawMapTile(
        tileAt(x, y),
        worldToScreenX(x),
        worldToScreenY(y),
        x,
        y,
        map.mapType,
        {
          up: tileAt(x, y - 1),
          down: tileAt(x, y + 1),
          left: tileAt(x - 1, y),
          right: tileAt(x + 1, y)
        },
        ["sunmeadowWest", "sunmeadowEast", "brookbend"].includes(gameState.world.currentMapId),
        ["sunmeadowWest", "sunmeadowEast"].includes(gameState.world.currentMapId)
      );
    }
  }

  // Paving is a visual overlay on the existing walkable road tiles.
  const square = map.villageSquare;
  if (square || map.plazaRows) {
    const rows = map.plazaRows ?? Array.from({length:square.height},(_,i)=>[square.y+i,square.x,square.x+square.width-1]);
    const paved = (x,y) => map.terrain[y]?.[x] === "R" && rows.some(([row,a,b])=>row===y && x>=a && x<=b);
    ctx.save();
    for (const [y,first,last] of rows) {
      if (y<startRow || y>=endRow) continue;
      for (let x=Math.max(startCol,first);x<Math.min(endCol,last+1);x++) {
        if (!paved(x,y)) continue;
        const px=worldToScreenX(x),py=worldToScreenY(y),s=TILE_SIZE;
        const edge=[!paved(x-1,y),!paved(x,y-1),!paved(x+1,y),!paved(x,y+1)];
        const l=edge[0]?3:0,t=edge[1]?3:0,r=edge[2]?3:0,b=edge[3]?3:0;
        ctx.fillStyle="#b5a58b";ctx.fillRect(px+l,py+t,s-l-r,s-t-b);
        for(let row=0;row<2;row++){
          const yy=row*s/2, split=s*(.40+((x*3+y+row)%4)*.06);
          for(const [a,z] of [[0,split],[split,s]]){
            const left=Math.max(a+1,l),right=Math.min(z-1,s-r),top=Math.max(yy+1,t),bottom=Math.min(yy+s/2-1,s-b);
            ctx.fillStyle=["#c9bda4","#d3c7ae","#c4b79e","#cfc2a8"][(x*7+y*11+row+(a?2:0))%4];
            ctx.beginPath();ctx.moveTo(px+left+2,py+top);ctx.lineTo(px+right-2,py+top);
            ctx.lineTo(px+right,py+top+2);ctx.lineTo(px+right,py+bottom-2);ctx.lineTo(px+right-2,py+bottom);
            ctx.lineTo(px+left+2,py+bottom);ctx.lineTo(px+left,py+bottom-2);ctx.lineTo(px+left,py+top+2);ctx.closePath();ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }

  // Ground decorations sit below objects, resources and characters.
  for (const decoration of map.decorations ?? []) {
    if (decoration.x < startCol || decoration.x >= endCol ||
        decoration.y < startRow || decoration.y >= endRow) continue;
    drawDecoration(decoration, worldToScreenX(decoration.x), worldToScreenY(decoration.y));
  }

  drawWorldObjects(map);

  drawGatheringSpots();

  drawCamp(gameState.world.camp);

  drawNpcs(map.npcs);

  const playerX = worldToScreenX(gameState.player.x);
  const playerY = worldToScreenY(gameState.player.y);
  if (gameState.player.isSwimming) {
    const ripple = (Math.sin(performance.now() / 180) + 1) / 2;
    drawPlayer(gameState.player, playerX, playerY, { visibleHeight: 33 });
    ctx.save();
    ctx.fillStyle = `rgba(34, 139, 196, ${0.18 + ripple * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(playerX + TILE_SIZE / 2, playerY + 35, 19 + ripple * 4, 7 + ripple * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(232, 250, 255, ${0.45 + ripple * 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(playerX + TILE_SIZE / 2, playerY + 35, 17 + ripple * 4, 5 + ripple * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    drawPlayer(gameState.player, playerX, playerY);
  }

  const elapsed = performance.now() - gameState.messageShownAt;
  let messageOpacity = 1;
  if (elapsed > 2000) {
    messageOpacity = Math.max(0, 1 - (elapsed - 2000) / 1000);
  }

  if (messageOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = messageOpacity;
    drawRoundedRect(16, canvas.height - 116, canvas.width - 32, 100, 18, "rgba(255, 248, 238, 0.92)", "#3d271d");
    drawText(currentMap().name, 38, canvas.height - 82, { font: "14px 'Press Start 2P'", color: "#b93c2f" });
    ctx.font = "18px Outfit";
    ctx.fillStyle = "#694435";
    wrapText(gameState.message, 38, canvas.height - 50, canvas.width - 76, 24);
    ctx.restore();
  }

  drawRoundedRect(canvas.width - 280, 18, 262, 106, 18, "rgba(255, 248, 238, 0.45)", "#3d271d");
  drawText(getActiveCreature().nickname, canvas.width - 258, 44, { font: "14px 'Press Start 2P'" });
  drawText(`HP ${getActiveCreature().hp}/${getActiveCreature().maxHp}`, canvas.width - 258, 68, { font: "17px Outfit", color: "#2a7f62" });
  drawText(`MP ${gameState.player.mp}/${gameState.player.maxMp}`, canvas.width - 150, 68, { font: "17px Outfit", color: "#3d5afe" });
  drawText(`Party ${gameState.player.party.length}/${PLAYER_PARTY_MAX_SIZE}`, canvas.width - 258, 90, { font: "17px Outfit" });
  drawText("Enter: Menu", canvas.width - 258, 112, { font: "15px Outfit", color: "#b93c2f" });
}

function easeOutCubic(value) {
  return 1 - (1 - value) ** 3;
}

function easeInCubic(value) {
  return value ** 3;
}

function drawEncounterTransition() {
  const transition = gameState.encounterTransition;
  if (!transition.active) {
    gameState.scene = "battle";
    battleController.drawBattle();
    return;
  }

  const elapsed = performance.now() - transition.startedAt;
  const progress = clamp(elapsed / transition.duration, 0, 1);
  const switchProgress = clamp(elapsed / transition.switchAt, 0, 1);
  const showBattleScene = elapsed >= transition.switchAt;

  if (showBattleScene) {
    battleController.drawBattle();
  } else {
    drawWorld();
  }

  const flashOpacity = Math.max(0, 0.95 - switchProgress * 1.25);
  if (flashOpacity > 0) {
    ctx.fillStyle = `rgba(255, 250, 240, ${flashOpacity})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const coverProgress = progress < 0.5
    ? easeOutCubic(progress / 0.5)
    : 1 - easeInCubic((progress - 0.5) / 0.5);
  const bandCount = 10;
  const bandHeight = Math.ceil(canvas.height / bandCount);

  for (let index = 0; index < bandCount; index += 1) {
    const width = canvas.width * coverProgress;
    const x = index % 2 === 0 ? 0 : canvas.width - width;
    const y = index * bandHeight;
    const fill = index % 2 === 0 ? "#20110d" : "#5c2f1d";
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, bandHeight + 2);
  }

  if (coverProgress > 0.2) {
    const labelOpacity = clamp((coverProgress - 0.2) / 0.25, 0, 1) * (showBattleScene ? 1 - (progress - 0.5) / 0.5 : 1);
    const labelScale = 0.92 + coverProgress * 0.1;

    ctx.save();
    ctx.globalAlpha = labelOpacity;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(labelScale, labelScale);
    drawRoundedRect(-190, -40, 380, 80, 24, "rgba(255, 245, 233, 0.95)", "#3d271d");
    drawText("Battle!", 0, -2, { align: "center", font: "18px 'Press Start 2P'", color: "#b93c2f" });
    drawText(transition.enemyName, 0, 26, { align: "center", font: "20px Outfit", color: "#694435" });
    ctx.restore();
  }

  if (progress >= 1) {
    resetEncounterTransition();
    gameState.scene = "battle";
    battleController.beginPlayerTurn();
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  audioController.sync();

  if (gameState.scene === "world") {
    updateNpcChases();
  }

  if (gameState.scene === "start") {
    drawStartMenu();
  } else if (gameState.scene === "cutscene") {
    storyController.drawCutscene();
  } else if (gameState.scene === "dialogue") {
    drawWorld();
    dialogueSceneController.drawDialogueScene();
  } else if (gameState.scene === "ascension") {
    drawAscensionScene();
  } else if (gameState.scene === "moveLearning") {
    battleController.drawMoveLearning();
  } else if (gameState.scene === "encounter") {
    drawEncounterTransition();
  } else if (gameState.scene === "battle") {
    battleController.drawBattle();
  } else {
    drawWorld();
    if (gameState.scene === "menu") {
      drawMenuOverlay();
    } else if (gameState.scene === "campMenu") {
      drawCampMenuOverlay();
    } else if (gameState.scene === "swimPrompt") {
      drawSwimPromptOverlay();
    }
  }

  requestAnimationFrame(render);
}

window.addEventListener("keydown", (event) => {
  unlockAudioFromUserGesture();

  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const movementKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"];
  const confirmKeys = ["Enter", " ", "Spacebar"];
  const interactionKeys = [" ", "Spacebar"];

  if (key === "f") {
    toggleFullscreen();
    event.preventDefault();
    return;
  }

  if (gameState.scene === "start") {
    if (["ArrowUp", "ArrowDown", "w", "s"].includes(key) || confirmKeys.includes(key)) {
      handleStartMenuNavigation(key);
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "cutscene") {
    if (confirmKeys.includes(key)) {
      storyController.advanceCutscene();
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "dialogue") {
    if (confirmKeys.includes(key)) {
      dialogueSceneController.advanceDialogueScene();
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "ascension") {
    if (confirmKeys.includes(key)) {
      advanceAscensionScene();
    }
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace") {
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "moveLearning") {
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace") {
      battleController.handleMoveLearningNavigation(key);
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "swimPrompt") {
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace" || key === "Escape") {
      handleSwimPromptNavigation(key);
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "world" && isTrainerChaseLockActive()) {
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace" || key === "Escape") {
      event.preventDefault();
    }
    return;
  }

  if (key === "Enter" && gameState.scene === "world") {
    openMenu();
    event.preventDefault();
    return;
  }

  if (interactionKeys.includes(event.key) && gameState.scene === "world") {
    interactFacing();
    event.preventDefault();
    return;
  }

  if (gameState.scene === "menu") {
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace") {
      handleMenuNavigation(key);
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "campMenu") {
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace") {
      handleCampMenuNavigation(key);
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "encounter") {
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace") {
      event.preventDefault();
    }
    return;
  }

  if (gameState.scene === "battle") {
    if (movementKeys.includes(key) || confirmKeys.includes(key) || key === "Backspace") {
      battleController.handleBattleNavigation(key);
      event.preventDefault();
    }
    return;
  }

  if (movementKeys.includes(key)) {
    keys.add(key);
    event.preventDefault();
  }
});

function canvasPointFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height
  };
}

window.addEventListener("mousemove", (event) => {
  mouse = canvasPointFromEvent(event);

  if (gameState.scene === "start") {
    const hoveredStartMenuOption = startMenuOptionAtPoint(mouse.x, mouse.y);
    if (hoveredStartMenuOption >= 0) {
      gameState.startMenu.index = hoveredStartMenuOption;
    }
    return;
  }

  if (gameState.scene !== "battle" || !gameState.battle) return;

  const hoveredIndex = gameState.battle.buttons.findIndex((button) =>
    mouse.x >= button.x
    && mouse.x <= button.x + button.width
    && mouse.y >= button.y
    && mouse.y <= button.y + button.height
  );

  if (hoveredIndex >= 0) {
    gameState.battle.selectionIndex = hoveredIndex;
  }
});

canvas.addEventListener("click", (event) => {
  unlockAudioFromUserGesture();
  mouse = canvasPointFromEvent(event);

  if (gameState.scene === "start") {
    const clickedStartMenuOption = startMenuOptionAtPoint(mouse.x, mouse.y);
    if (clickedStartMenuOption >= 0) {
      gameState.startMenu.index = clickedStartMenuOption;
      selectStartMenuOption(clickedStartMenuOption);
    }
    return;
  }

  if (gameState.scene !== "battle" || !gameState.pointerHotspot || gameState.battle.turn !== "player") {
    return;
  }

  battleController.playerAction(gameState.pointerHotspot);
});

fullscreenToggle.addEventListener("click", () => {
  unlockAudioFromUserGesture();
  toggleFullscreen();
});

document.addEventListener("fullscreenchange", () => {
  fullscreenToggle.textContent = document.fullscreenElement ? "X" : "Fullscreen";
});

updateCamera();
saveController.canUseDatabaseSaves().then((available) => {
  setMessage(available
    ? "Database saves available. Start or load your adventure."
    : "Static mode: use local adventure and JSON save import/export.");
});
setInterval(handleWorldInput, 250);
render();
