// Boot and fixed-step loop: joins input, physics, state, staged scenes, WebAudio, and canvas rendering.
import {
  FIXED_STEP, HEIGHT, SONAR_RANGE, SITES, SURVEY_RANGE, SURVEY_SECONDS, WIDTH,
} from "./config.js";
import { Soundscape } from "./audio.js";
import { createInput } from "./input.js";
import { renderGame } from "./render.js";
import { createMission, completeSurvey, missionFailed, revealSite, startMission, startSurvey, triggerFlare, updateLog } from "./state.js";
import { stageShot } from "./shots.js";
import { createWorld } from "./world.js";
import { stepPhysics } from "./physics.js";

const canvas = document.querySelector("#game");
const status = document.querySelector("#status");
const ctx = canvas.getContext("2d", { alpha: false });
if (!ctx) throw new Error("SONARIS requires a 2D canvas context.");

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const seed = Number(params.get("seed") || 1);
let world = createWorld(seed);
let mission = createMission();
let ship = { x: 180, y: 0, vx: 0, vy: 0, angle: -0.4, thrusting: false };
const audio = new Soundscape();
const input = createInput(canvas, () => audio.unlock());

function findNearbySite() {
  let nearest = null;
  let distance = SURVEY_RANGE;
  for (const site of world.sites) {
    if (!mission.revealed.has(site.id) || mission.surveyed.has(site.id)) continue;
    const gap = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (gap < distance) { nearest = site; distance = gap; }
  }
  return nearest;
}

// Listening spends a trace of fuel. A site is hidden until this pulse answers within SONAR_RANGE,
// and only revealed sites are then eligible to receive a 3-second survey channel.
export function fireSonarPing() {
  mission.sonarPulse = { started: mission.elapsed };
  mission.fuel = Math.max(0, mission.fuel - 1.2);
  mission.lastPingAt = mission.elapsed;
  audio.ping();
  let answered = false;
  for (const site of world.sites) {
    if (mission.revealed.has(site.id)) continue;
    if (Math.hypot(site.x - ship.x, site.y - ship.y) <= SONAR_RANGE) {
      revealSite(mission, site, audio);
      answered = true;
    }
  }
  if (!answered) updateLog(mission, "Sonar return: no signal in range", "system");
}

function beginOrRestart() {
  world = createWorld(seed);
  mission = createMission();
  ship = { x: 180, y: 0, vx: 0, vy: 0, angle: -0.4, thrusting: false };
  startMission(mission);
  status.textContent = "Survey underway. Listen for hidden sites.";
}

function processActions(currentInput) {
  if (input.consume("mutePressed")) {
    mission.muted = !mission.muted;
    audio.setMuted(mission.muted);
  }
  if (mission.screen === "title") {
    if (input.consume("startPressed")) beginOrRestart();
    return;
  }
  if (mission.screen === "complete" || mission.screen === "failed") {
    if (input.consume("restartPressed") || input.consume("startPressed")) beginOrRestart();
    return;
  }
  input.consume("startPressed");
  if (input.consume("pausePressed")) mission.paused = !mission.paused;
  if (input.consume("restartPressed")) { beginOrRestart(); return; }
  if (!mission.paused && input.consume("surveyPressed")) {
    const nearby = findNearbySite();
    if (nearby && startSurvey(mission, nearby)) audio.channel(0.7);
    else if (!mission.survey) updateLog(mission, "No revealed site within survey range", "system");
  }
  void currentInput;
}

// This fixed-step update is shared by live play and deterministic screenshot staging.
function advance(currentInput, dt = FIXED_STEP) {
  if (mission.screen !== "play" || mission.paused) return;
  mission.elapsed += dt;
  mission.revealFlash = Math.max(0, mission.revealFlash - dt);
  mission.shake = Math.max(0, mission.shake - dt);
  ship.thrusting = currentInput.thrust && mission.fuel > 0;
  stepPhysics(ship, world, mission, currentInput, dt, audio);
  if (mission.screen !== "play") return;

  if (currentInput.listen && mission.elapsed - mission.lastPingAt >= 3.1) fireSonarPing();
  if (mission.sonarPulse && mission.elapsed - mission.sonarPulse.started > 2.4) mission.sonarPulse = null;

  if (mission.flareActive > 0) {
    mission.flareActive = Math.max(0, mission.flareActive - dt);
    if (mission.flareActive === 0) mission.flareClock = 58;
  } else if (mission.flareWarning > 0) {
    mission.flareWarning = Math.max(0, mission.flareWarning - dt);
    if (mission.flareWarning === 0) mission.flareActive = 4;
  } else {
    mission.flareClock -= dt;
    if (mission.flareClock <= 6) {
      // Asteroid impacts and flares are separate hazards: a flare gets six seconds of warning,
      // then hull drains only while the ship is inside the star's 390-unit active zone.
      mission.flareWarning = 6;
      triggerFlare(mission);
      audio.flare();
    }
  }

  if (mission.survey) {
    // The channel lasts three seconds; leave SURVEY_RANGE and the real-time channel is cancelled.
    const target = world.sites.find((site) => site.id === mission.survey.siteId);
    if (!target || Math.hypot(target.x - ship.x, target.y - ship.y) > SURVEY_RANGE) {
      mission.survey = null;
      audio.channel(0);
      updateLog(mission, `Survey channel lost: ${target?.name ?? "signal"} moved out of range`, "warning");
    } else {
      mission.survey.progress += dt;
      audio.channel(0.6 + Math.sin(mission.elapsed * 2) * 0.15);
      if (mission.survey.progress >= SURVEY_SECONDS) {
        completeSurvey(mission, target);
        audio.channel(0);
        audio.survey();
        status.textContent = `${target.name} surveyed. ${mission.surveyed.size} of ${SITES.length} sites charted.`;
      }
    }
  } else {
    audio.channel(0);
  }
}

function sceneState() {
  const nearbySite = findNearbySite();
  return { nearbySite };
}

if (["start", "play", "listen", "end"].includes(shot)) {
  stageShot(shot, seed, world, mission, ship, advance, fireSonarPing);
}

let previous = performance.now();
let accumulator = 0;
function frame(now) {
  const frameSeconds = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  if (!shot && mission.screen === "play" && !mission.paused) {
    accumulator += frameSeconds;
    while (accumulator >= FIXED_STEP) {
      const currentInput = input.read();
      processActions(currentInput);
      advance(currentInput, FIXED_STEP);
      accumulator -= FIXED_STEP;
    }
  } else if (!shot) {
    const currentInput = input.read();
    processActions(currentInput);
  }
  renderGame(ctx, world, mission, ship, mission.elapsed, sceneState());
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
