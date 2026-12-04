// Deterministic screenshot staging: seed the real state, rules, ship, and advance function for fixed scenes.
import { SITES } from "./config.js";
import { startMission, startSurvey } from "./state.js";
import { makeRandom, randomBetween } from "./random.js";
import { createWorld } from "./world.js";

function resetStage(seed, world, mission, ship) {
  // Every shot starts from fresh world and mission objects, with the seeded RNG controlling the title.
  const freshWorld = createWorld(seed);
  Object.assign(world, freshWorld);
  const freshMission = createMissionForStage();
  for (const key of Object.keys(mission)) delete mission[key];
  Object.assign(mission, freshMission);
  Object.assign(ship, { x: 180, y: 0, vx: 0, vy: 0, angle: -0.5, thrusting: false });
  return makeRandom(seed);
}

function createMissionForStage() {
  return {
    screen: "title", paused: false, elapsed: 0, fuel: 100, hull: 100,
    resources: { helium: 0, crystal: 0, spore: 0 },
    revealed: new Set(), surveyed: new Set(), log: [], survey: null, failReason: "",
    startedAt: 0, flareWarning: 0, flareActive: 0, flareClock: 35, sonarPulse: null,
    revealFlash: 0, shake: 0, muted: true, bestTime: 0, lastPingAt: -10,
  };
}

function seedTitleScene(world, ship, random) {
  ship.x = randomBetween(random, 145, 210);
  ship.y = randomBetween(random, -25, 30);
  ship.angle = randomBetween(random, -0.7, 0.3);
}

function runSteps(advance, count, input = {}) {
  for (let i = 0; i < count; i += 1) {
    advance({ left: false, right: false, thrust: false, brake: false, listen: false, ...input }, 1 / 60);
  }
}

function seedFlightScene(mission, ship, world, advance, fireSonarPing) {
  // Play stages a real ping and completed Veyl channel, then resumes physics briefly for a live HUD frame.
  startMission(mission);
  fireSonarPing();
  const site = world.sites.find((candidate) => candidate.id === "veyl");
  ship.x = site.x - 36;
  ship.y = site.y;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = 0;
  startSurvey(mission, site);
  runSteps(advance, 181);
  ship.x = 185;
  ship.y = -110;
  ship.vx = 35;
  ship.vy = 7;
  ship.angle = -0.06;
  runSteps(advance, 18, { thrust: true });
}

function seedListenScene(mission, ship, advance, fireSonarPing) {
  // Listen stages one real ping, then advances the exact same world loop so the ring and reveal stay real.
  startMission(mission);
  ship.x = 0;
  ship.y = -450;
  ship.vx = 67;
  ship.vy = 0;
  ship.angle = -0.12;
  fireSonarPing();
  runSteps(advance, 64);
}

function seedEndScene(mission, ship, world, advance, fireSonarPing) {
  // End teleports only for deterministic staging, but every site still uses reveal, channel, and survey rules.
  startMission(mission);
  ship.x = 180;
  ship.y = 0;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = 0;
  for (const definition of SITES) {
    const site = world.sites.find((candidate) => candidate.id === definition.id);
    const wait = Math.max(0, 3.1 - (mission.elapsed - mission.lastPingAt));
    runSteps(advance, Math.ceil(wait * 60));
    ship.x = site.x - 36;
    ship.y = site.y;
    ship.vx = 0;
    ship.vy = 0;
    fireSonarPing();
    if (!mission.revealed.has(site.id) || !startSurvey(mission, site)) {
      throw new Error(`Screenshot staging could not begin ${site.name}'s survey.`);
    }
    runSteps(advance, 181);
    if (mission.screen === "failed") {
      throw new Error(`Screenshot staging failed before surveying ${site.name}.`);
    }
  }
  if (mission.screen !== "complete") {
    throw new Error("Screenshot staging did not complete all five surveys.");
  }
}

export function stageShot(name, seed, world, mission, ship, advance, fireSonarPing) {
  const random = resetStage(seed, world, mission, ship);
  seedTitleScene(world, ship, random);
  if (name === "play") seedFlightScene(mission, ship, world, advance, fireSonarPing);
  else if (name === "listen") seedListenScene(mission, ship, advance, fireSonarPing);
  else if (name === "end") seedEndScene(mission, ship, world, advance, fireSonarPing);
}
