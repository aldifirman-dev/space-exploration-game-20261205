// Physics step: thrust, inverse-square gravity, star and asteroid impacts, drift, and system boundaries.
import {
  BRAKE_ACCEL, BOUNDARY_RADIUS, GRAVITY_STRENGTH, MAX_SPEED, SITES, STAR, THRUST_ACCEL, TURN_RATE,
} from "./config.js";
import { advanceAsteroids, flareZone } from "./world.js";
import { missionFailed } from "./state.js";

function gravityFrom(body, ship, dt) {
  // Gravity is inverse-square: distance is squared while acceleration is softened near surfaces.
  // GRAVITY_STRENGTH tunes the visible pull; the radius clamp avoids an unbounded singularity.
  const dx = body.x - ship.x;
  const dy = body.y - ship.y;
  const distanceSq = dx * dx + dy * dy;
  const safeDistanceSq = Math.max(distanceSq, (body.radius + 22) ** 2);
  const acceleration = (body.mass * GRAVITY_STRENGTH) / safeDistanceSq;
  const distance = Math.sqrt(distanceSq) || 1;
  ship.vx += (dx / distance) * acceleration * dt;
  ship.vy += (dy / distance) * acceleration * dt;
}

function collideAsteroids(ship, world, mission) {
  // Rock impacts deflect the drift and damage the hull, rewarding wide turns through the belt.
  for (const rock of world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const distance = Math.hypot(dx, dy);
    const minimum = rock.radius + 13;
    if (distance >= minimum || distance === 0) continue;
    const nx = dx / distance;
    const ny = dy / distance;
    const closing = ship.vx * nx + ship.vy * ny;
    ship.x = rock.x + nx * minimum;
    ship.y = rock.y + ny * minimum;
    if (closing < 0) {
      ship.vx -= 1.65 * closing * nx;
      ship.vy -= 1.65 * closing * ny;
    }
    mission.hull = Math.max(0, mission.hull - 15);
    mission.shake = 0.65;
    rock.vx -= nx * 16;
    rock.vy -= ny * 16;
  }
}

function collideStar(ship, mission) {
  // A close slingshot can still strike the surface: surface crossing moves the ship out, reflects
  // inward drift, costs 15 hull, and shakes the camera.
  const dx = ship.x - STAR.x;
  const dy = ship.y - STAR.y;
  const distance = Math.hypot(dx, dy);
  const minimum = STAR.radius + 22;
  if (distance >= minimum) return;
  const nx = distance > 0 ? dx / distance : 1;
  const ny = distance > 0 ? dy / distance : 0;
  const closing = ship.vx * nx + ship.vy * ny;
  ship.x = STAR.x + nx * minimum;
  ship.y = STAR.y + ny * minimum;
  if (closing < 0) {
    ship.vx -= 1.65 * closing * nx;
    ship.vy -= 1.65 * closing * ny;
  }
  mission.hull = Math.max(0, mission.hull - 15);
  mission.shake = 0.65;
}

// Newtonian drift and inverse-square pulls make a close pass around a body change the ship's path.
export function stepPhysics(ship, world, mission, input, dt, audio) {
  // Thrust is the only forward acceleration and burns fuel; velocity persists between steps.
  if (input.left) ship.angle -= TURN_RATE * dt;
  if (input.right) ship.angle += TURN_RATE * dt;
  if (input.thrust && mission.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST_ACCEL * dt;
    ship.vy += Math.sin(ship.angle) * THRUST_ACCEL * dt;
    mission.fuel = Math.max(0, mission.fuel - 2.65 * dt);
    audio?.engine(0.65);
  } else if (input.brake && mission.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const factor = Math.min(1, BRAKE_ACCEL * dt / speed);
      ship.vx *= 1 - factor;
      ship.vy *= 1 - factor;
      mission.fuel = Math.max(0, mission.fuel - 1.4 * dt);
    }
    audio?.engine(0.28);
  } else {
    audio?.engine(0);
  }

  gravityFrom(STAR, ship, dt);
  for (const site of SITES) gravityFrom(site, ship, dt);
  // Gravity visibly bends a close-pass path; speed remains capped and star bodies are not attractors
  // that override the explicit star-surface collision, so a pass is not an inescapable spiral.
  ship.vx *= 0.9997;
  ship.vy *= 0.9997;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const radius = Math.hypot(ship.x, ship.y);
  if (radius > BOUNDARY_RADIUS) {
    const nx = ship.x / radius;
    const ny = ship.y / radius;
    const push = Math.min(90, (radius - BOUNDARY_RADIUS) * 1.7);
    ship.vx -= nx * push * dt;
    ship.vy -= ny * push * dt;
    ship.x -= nx * (radius - BOUNDARY_RADIUS) * 0.06;
    ship.y -= ny * (radius - BOUNDARY_RADIUS) * 0.06;
  }

  collideStar(ship, mission);
  advanceAsteroids(world, dt);
  collideAsteroids(ship, world, mission);
  if (mission.flareActive > 0 && flareZone(world, ship)) {
    mission.hull = Math.max(0, mission.hull - 24 * dt);
  }
  if (mission.fuel <= 0) missionFailed(mission, "Fuel reserves exhausted. The Reach has gone quiet.");
  if (mission.hull <= 0) missionFailed(mission, "Hull integrity lost in the Hushed Reach.");
}
