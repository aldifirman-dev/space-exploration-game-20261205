// Mission model: fuel, hull, resources, reveal/survey state, log entries, timers, and win/fail outcomes.
import {
  SITES, STARTING_FUEL, STARTING_HULL, STARTING_RESOURCES, SURVEY_SECONDS,
} from "./config.js";

export function createMission(now = 0) {
  return {
    screen: "title",
    paused: false,
    elapsed: 0,
    fuel: STARTING_FUEL,
    hull: STARTING_HULL,
    resources: { ...STARTING_RESOURCES },
    revealed: new Set(),
    surveyed: new Set(),
    log: [],
    survey: null,
    failReason: "",
    startedAt: now,
    flareWarning: 0,
    flareActive: 0,
    flareClock: 35,
    sonarPulse: null,
    revealFlash: 0,
    shake: 0,
    muted: false,
    bestTime: Number(localStorage.getItem("sonaris-best") || 0),
    lastPingAt: -10,
  };
}

export function updateLog(mission, message, tone = "info") {
  mission.log.unshift({ message, tone, time: mission.elapsed });
  mission.log.length = Math.min(mission.log.length, 7);
}

export function startMission(mission) {
  // Starting stores no borrowed resources or prior survey state; createMission supplies the full fresh reserves.
  mission.screen = "play";
  mission.paused = false;
  mission.startedAt = performance.now() / 1000;
  updateLog(mission, "Survey launch: The Hushed Reach", "system");
}

export function revealSite(mission, site, audio) {
  // Revealing is one-way: a ping adds the body to the chart and creates its log/signature event.
  if (mission.revealed.has(site.id)) return false;
  mission.revealed.add(site.id);
  mission.revealFlash = 2.5;
  updateLog(mission, `Ping answered: ${site.name} — ${site.kind}, ${site.wave} signature`, "reveal");
  audio?.signature(site.tone);
  return true;
}

// A channel only begins for a sonar-confirmed body; progress is cancelled if the ship drifts away.
export function startSurvey(mission, site) {
  if (mission.screen !== "play" || !mission.revealed.has(site.id) || mission.surveyed.has(site.id)) return false;
  mission.survey = { siteId: site.id, progress: 0 };
  updateLog(mission, `Survey channel open: ${site.name}`, "system");
  return true;
}

// Each charted body contributes a fixed cache to its material's independent inventory.
export function collectResource(mission, site) {
  // Each surveyed site grants a fixed sensible cache while fuel and hull remain independent reserves.
  mission.resources[site.resource] += site.amount;
  const labels = { helium: "Helium-3", crystal: "Xenocrystal", spore: "Spore Sample" };
  updateLog(mission, `Surveyed ${site.name} — +${site.amount} ${labels[site.resource]}`, "survey");
}

export function completeSurvey(mission, site) {
  // Surveying spends no separate fuel or hull reserve, but completion grants a fixed resource cache.
  if (!site || mission.surveyed.has(site.id)) return;
  mission.surveyed.add(site.id);
  mission.survey = null;
  collectResource(mission, site);
  if (mission.surveyed.size === SITES.length) missionComplete(mission);
}

export function missionComplete(mission) {
  // The only win rule is that all five revealed-and-surveyed site ids are charted.
  mission.screen = "complete";
  mission.survey = null;
  const time = Math.floor(mission.elapsed);
  if (!mission.bestTime || time < mission.bestTime) {
    mission.bestTime = time;
    localStorage.setItem("sonaris-best", String(time));
  }
}

export function missionFailed(mission, reason) {
  // Physics and flare checks fail the mission at fuel or hull zero; they set the visible reason.
  mission.screen = "failed";
  mission.failReason = reason;
  mission.survey = null;
}

export function triggerFlare(mission) {
  // The six-second warning gives the pilot time to leave the star's hot inner zone.
  mission.flareWarning = 6;
  updateLog(mission, "Solar flare detected — clear the inner system", "warning");
}

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
}
