// World construction: star, five survey sites, starfield, drifting asteroid belt, and flare helpers.
import { ASTEROID_BELT, FLARE, SITES, STAR } from "./config.js";
import { makeRandom, randomBetween } from "./random.js";

export function createWorld(seed = 1) {
  const random = makeRandom(seed);
  const stars = Array.from({ length: 240 }, () => ({
    x: randomBetween(random, -2200, 2200),
    y: randomBetween(random, -1800, 1800),
    size: randomBetween(random, 0.4, 2.1),
    alpha: randomBetween(random, 0.22, 0.85),
    twinkle: randomBetween(random, 0, Math.PI * 2),
  }));
  const asteroids = Array.from({ length: ASTEROID_BELT.count }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const distance = randomBetween(random, ASTEROID_BELT.inner, ASTEROID_BELT.outer);
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      radius: randomBetween(random, 5, 15),
      vx: -Math.sin(angle) * randomBetween(random, 9, 21),
      vy: Math.cos(angle) * randomBetween(random, 9, 21),
      angle: random() * Math.PI * 2,
      spin: randomBetween(random, -0.8, 0.8),
      seed: index,
    };
  });
  return { stars, asteroids, star: { ...STAR }, sites: SITES.map((site) => ({ ...site })) };
}

export function advanceAsteroids(world, dt) {
  // Seeded rocks drift around the star so each chart begins with a repeatable hazard field.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
  }
}

export function flareZone(world, ship) {
  return Math.hypot(ship.x - world.star.x, ship.y - world.star.y) < FLARE.radius;
}
