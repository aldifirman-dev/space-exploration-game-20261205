// Canvas renderer: starfield and bodies, ship and sonar art, HUD, log, minimap, and title/results screens.
import {
  COLORS, FLARE, HEIGHT, RESOURCE_INFO, SITES, SONAR_RANGE, STAR, SURVEY_RANGE, TAU, WIDTH,
} from "./config.js";
import { formatTime } from "./state.js";

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function roundedRect(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

function text(ctx, value, x, y, size, color = COLORS.text, weight = 500, align = "left") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawStars(ctx, world, elapsed, camera, scale) {
  for (const star of world.stars) {
    const parallax = 0.16;
    const x = WIDTH / 2 + (star.x - camera.x * parallax) * scale;
    const y = HEIGHT / 2 + (star.y - camera.y * parallax) * scale;
    if (x < -5 || x > WIDTH + 5 || y < -5 || y > HEIGHT + 5) continue;
    const alpha = star.alpha * (0.76 + Math.sin(elapsed * 1.8 + star.twinkle) * 0.24);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.size > 1.5 ? "#bbd7ff" : "#7489ca";
    ctx.fillRect(x, y, star.size * scale + 0.5, star.size * scale + 0.5);
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, x, y, scale, elapsed) {
  const radius = STAR.radius * scale;
  const glow = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 3.8);
  glow.addColorStop(0, "rgba(255,156,77,.36)");
  glow.addColorStop(0.35, "rgba(255,103,71,.12)");
  glow.addColorStop(1, "rgba(255,103,71,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3.8, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(elapsed * 0.12);
  ctx.strokeStyle = "rgba(255,188,115,.22)";
  ctx.lineWidth = Math.max(1, scale * 2);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.58, radius * 0.65, -0.3, 0, TAU);
  ctx.stroke();
  const surface = ctx.createRadialGradient(-radius * .25, -radius * .3, radius * .1, 0, 0, radius);
  surface.addColorStop(0, "#ffe4a0");
  surface.addColorStop(.42, "#ffae5d");
  surface.addColorStop(1, "#d85443");
  ctx.fillStyle = surface;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx, site, x, y, scale, elapsed, revealed, surveyed, title = false) {
  const r = Math.max(site.radius * scale, site.id === "beacon" ? 7 : 8);
  ctx.save();
  ctx.translate(x, y);
  if (site.id === "veyl") {
    ctx.strokeStyle = site.ring;
    ctx.lineWidth = Math.max(2, 5 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * .55, -.22, 0, TAU);
    ctx.stroke();
  }
  const halo = ctx.createRadialGradient(-r * .35, -r * .45, 1, 0, 0, r * 1.2);
  halo.addColorStop(0, "#ffffff");
  halo.addColorStop(.12, site.color);
  halo.addColorStop(1, site.id === "ostram" ? "#762a48" : "#202746");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.clip();
  ctx.globalAlpha = .35;
  ctx.fillStyle = site.id === "ostram" ? "#ffb17a" : "#ffffff";
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-r * .25 + i * r * .17, r * .2, r * .9, r * .12, -.3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  if (site.id === "nym") {
    ctx.strokeStyle = "#ffe4ab";
    ctx.globalAlpha = .76;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(0, -r * .38 + i * r * .23, r * .82, r * .1, 0, 0, TAU);
      ctx.stroke();
    }
  } else if (site.id === "beacon") {
    ctx.strokeStyle = "#f3dcff";
    ctx.lineWidth = Math.max(1, scale * 3);
    ctx.beginPath();
    ctx.rect(-r * .55, -r * .48, r * 1.1, r * .96);
    ctx.moveTo(-r * .9, -r * .7); ctx.lineTo(-r * .3, -r * .48);
    ctx.moveTo(r * .9, r * .65); ctx.lineTo(r * .42, r * .48);
    ctx.stroke();
    ctx.fillStyle = "#ffc777";
    ctx.fillRect(-r * .1, -r * .1, r * .2, r * .2);
  }
  if (revealed || title) {
    ctx.save();
    ctx.globalAlpha = surveyed ? .55 : 1;
    ctx.textAlign = "center";
    ctx.font = `600 ${Math.max(11, 13 * scale)}px ${FONT}`;
    ctx.textBaseline = "top";
    ctx.fillStyle = surveyed ? "#a5b8c8" : "#e4f6ff";
    ctx.shadowColor = site.signature;
    ctx.shadowBlur = 12;
    ctx.fillText(site.name, 0, r + 7);
    ctx.restore();
  }
  if (revealed && !surveyed) {
    drawWaveGlyph(ctx, site, r, elapsed);
  }
  ctx.restore();
}

function drawWaveGlyph(ctx, site, radius, elapsed) {
  const pulse = Math.sin(elapsed * 2) * 1.5;
  ctx.save();
  ctx.strokeStyle = site.signature;
  ctx.fillStyle = site.signature;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = .58 + Math.sin(elapsed * 2) * .12;
  if (site.wave === "rings") {
    for (const offset of [7, 13, 19]) {
      ctx.beginPath(); ctx.arc(0, 0, radius + offset + pulse, 0, TAU); ctx.stroke();
    }
  } else if (site.wave === "dashes") {
    ctx.setLineDash([5, 4]);
    for (const offset of [9, 17]) {
      ctx.beginPath(); ctx.arc(0, 0, radius + offset + pulse, 0, TAU); ctx.stroke();
    }
    ctx.setLineDash([]);
  } else if (site.wave === "dots") {
    for (let i = 0; i < 10; i += 1) {
      const angle = i * TAU / 10 + elapsed * .08;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * (radius + 14 + pulse), Math.sin(angle) * (radius + 14 + pulse), 1.7, 0, TAU);
      ctx.fill();
    }
  } else if (site.wave === "arcs") {
    for (let i = 0; i < 4; i += 1) {
      const start = i * TAU / 4 + .22;
      ctx.beginPath(); ctx.arc(0, 0, radius + 12 + pulse, start, start + .82); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.arc(0, 0, radius + 8 + pulse, 0, TAU); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-radius - 15, 0); ctx.lineTo(-radius - 7, 0);
    ctx.moveTo(radius + 7, 0); ctx.lineTo(radius + 15, 0);
    ctx.moveTo(0, -radius - 15); ctx.lineTo(0, -radius - 7);
    ctx.moveTo(0, radius + 7); ctx.lineTo(0, radius + 15);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAsteroids(ctx, world, convert) {
  for (const rock of world.asteroids) {
    const point = convert(rock.x, rock.y);
    if (point.x < -24 || point.x > WIDTH + 24 || point.y < -24 || point.y > HEIGHT + 24) continue;
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = rock.seed % 3 === 0 ? "#766b86" : "#4d536e";
    ctx.strokeStyle = "rgba(197,196,219,.48)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const sides = 6;
    for (let i = 0; i < sides; i += 1) {
      const angle = (i / sides) * TAU;
      const radius = rock.radius * (i % 2 ? .78 : 1);
      if (i === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, x, y, angle, elapsed, thrusting, scale = 1, dish = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (thrusting) {
    const flame = 24 + Math.sin(elapsed * 32) * 6;
    ctx.fillStyle = "rgba(255,135,68,.9)";
    ctx.beginPath();
    ctx.moveTo(-10, -5); ctx.lineTo(-10 - flame * scale, 0); ctx.lineTo(-10, 5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff0a1";
    ctx.beginPath();
    ctx.moveTo(-10, -2.4); ctx.lineTo(-10 - flame * .58 * scale, 0); ctx.lineTo(-10, 2.4);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#f5b75f";
  ctx.strokeStyle = "#ffe4a6";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(15, 0); ctx.lineTo(-10, -8); ctx.lineTo(-6, 0); ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffda8a";
  ctx.beginPath(); ctx.arc(-4, 0, 4.2, 0, TAU); ctx.fill();
  if (dish) {
    ctx.strokeStyle = "#8ff9e7";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(-3, 0, 8, -.95, .95);
    ctx.stroke();
    ctx.fillStyle = "#67ead9";
    ctx.beginPath(); ctx.arc(-3, 0, 1.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawSonar(ctx, mission, ship, convert) {
  const pulse = mission.sonarPulse;
  if (!pulse) return;
  const age = mission.elapsed - pulse.started;
  const progress = Math.min(1, age / 2.4);
  const center = convert(ship.x, ship.y);
  const radius = progress * 930 * convert.scale;
  ctx.save();
  ctx.globalAlpha = 1 - progress;
  ctx.strokeStyle = "#55f5df";
  ctx.lineWidth = 3.2;
  ctx.shadowColor = "#33e9d8";
  ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(center.x, center.y, radius, 0, TAU); ctx.stroke();
  ctx.globalAlpha = (.22 * (1 - progress));
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.arc(center.x, center.y, radius, 0, TAU); ctx.stroke();
  ctx.restore();
}

function drawSystem(ctx, world, mission, ship, camera, scale, elapsed, title = false) {
  const convert = (x, y) => ({
    x: WIDTH / 2 + (x - camera.x) * scale,
    y: HEIGHT / 2 + (y - camera.y) * scale,
  });
  convert.scale = scale;
  drawStars(ctx, world, elapsed, camera, scale);
  const starPoint = convert(world.star.x, world.star.y);
  drawStar(ctx, starPoint.x, starPoint.y, scale, elapsed);
  drawAsteroids(ctx, world, convert);
  world.sites.forEach((site) => {
    const point = convert(site.x, site.y);
    const revealed = mission.revealed.has(site.id);
    if (revealed || title && site.id === "veyl") {
      drawPlanet(ctx, site, point.x, point.y, scale, elapsed, revealed, mission.surveyed.has(site.id), title);
    }
  });
  if (!title) {
    drawSonar(ctx, mission, ship, convert);
    const shipPoint = convert(ship.x, ship.y);
    drawShip(ctx, shipPoint.x, shipPoint.y, ship.angle, elapsed, ship.thrusting, scale);
    if (mission.survey) {
      const target = world.sites.find((site) => site.id === mission.survey.siteId);
      if (target) {
        const point = convert(target.x, target.y);
        const radius = Math.max(target.radius * scale, 10) + 13;
        ctx.strokeStyle = COLORS.amber;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, -Math.PI / 2, -Math.PI / 2 + TAU * mission.survey.progress / 3);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,.2)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, TAU); ctx.stroke();
      }
    }
  } else {
    const point = convert(ship.x, ship.y);
    drawShip(ctx, point.x, point.y, ship.angle, elapsed, false, scale);
  }
  return convert;
}

function drawBar(ctx, x, y, label, value, color) {
  text(ctx, label, x, y, 11, COLORS.muted, 700);
  text(ctx, `${Math.ceil(value)}`, x + 204, y, 13, color, 700, "right");
  roundedRect(ctx, x, y + 13, 204, 7, 4, "rgba(255,255,255,.1)");
  roundedRect(ctx, x, y + 13, 204 * Math.max(0, Math.min(1, value / 100)), 7, 4, color);
}

function drawHud(ctx, world, mission, ship, state) {
  roundedRect(ctx, 22, 20, 244, 83, 12, COLORS.panel, "rgba(127,211,228,.26)");
  drawBar(ctx, 38, 42, "FUEL", mission.fuel, "#65dbd3");
  drawBar(ctx, 38, 76, "HULL", mission.hull, mission.hull < 30 ? COLORS.red : COLORS.amber);

  roundedRect(ctx, 437, 18, 406, 83, 13, COLORS.panel, "rgba(127,211,228,.26)");
  text(ctx, `SURVEY ${Math.round(mission.surveyed.size / SITES.length * 100)}%`, 640, 45, 23, "#e4fbff", 800, "center");
  text(ctx, "SYSTEM CHART", 640, 69, 9, COLORS.muted, 700, "center");
  SITES.forEach((site, index) => {
    const x = 564 + index * 38;
    ctx.fillStyle = mission.surveyed.has(site.id) ? site.color
      : mission.revealed.has(site.id) ? site.signature : "rgba(156,174,205,.27)";
    ctx.beginPath(); ctx.arc(x, 87, 4.5, 0, TAU); ctx.fill();
  });

  roundedRect(ctx, 1071, 20, 186, 72, 12, COLORS.panel, "rgba(127,211,228,.26)");
  text(ctx, "MISSION TIME", 1090, 42, 10, COLORS.muted, 700);
  text(ctx, formatTime(mission.elapsed), 1090, 68, 24, COLORS.text, 700);
  text(ctx, mission.muted ? "◌ MUTED" : "◖◗ LIVE", 1237, 69, 9, mission.muted ? COLORS.muted : COLORS.teal, 700, "right");

  drawLog(ctx, mission);
  drawResources(ctx, mission);
  drawMinimap(ctx, world, mission, ship);
  drawHelp(ctx, mission, state);

  if (mission.flareWarning > 0) {
    const blink = Math.sin(mission.elapsed * 9) > -.15;
    if (blink) {
      roundedRect(ctx, 466, 115, 348, 43, 10, "rgba(108,34,48,.94)", "rgba(255,107,117,.75)");
      text(ctx, "⚠  FLARE WARNING", 640, 129, 13, "#ffd2a6", 800, "center");
      text(ctx, `CLEAR THE INNER ${FLARE.radius} km`, 640, 145, 9, "#ffb0ac", 700, "center");
    }
  } else if (mission.flareActive > 0) {
    roundedRect(ctx, 504, 115, 272, 38, 9, "rgba(111,39,49,.86)", "rgba(255,111,113,.65)");
    text(ctx, "SOLAR FLARE IN PROGRESS", 640, 134, 11, "#ffb5a2", 800, "center");
  }

  if (mission.revealFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, mission.revealFlash) * (0.82 + Math.sin(mission.elapsed * 15) * .12);
    roundedRect(ctx, 457, 174, 366, 47, 11, "rgba(11,75,77,.92)", "rgba(85,245,223,.78)");
    text(ctx, "✦  SITE REVEALED", 640, 197, 15, "#9dfff0", 800, "center");
    ctx.restore();
  }
}

function drawLog(ctx, mission) {
  const x = 944, y = 116, width = 313, height = 206;
  roundedRect(ctx, x, y, width, height, 12, COLORS.panel, "rgba(127,211,228,.25)");
  text(ctx, "SURVEY LOG", x + 17, y + 20, 11, "#a9c7dc", 800);
  ctx.strokeStyle = "rgba(145,188,216,.14)";
  ctx.beginPath(); ctx.moveTo(x + 15, y + 39); ctx.lineTo(x + width - 15, y + 39); ctx.stroke();
  if (mission.log.length === 0) {
    text(ctx, "No signals charted.", x + 18, y + 68, 12, COLORS.muted);
    text(ctx, "Hold E to listen.", x + 18, y + 91, 12, COLORS.teal);
    return;
  }
  mission.log.slice(0, 6).forEach((entry, index) => {
    const color = entry.tone === "reveal" ? COLORS.teal : entry.tone === "survey" ? COLORS.amber :
      entry.tone === "warning" ? COLORS.red : "#bdc8db";
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + 19, y + 57 + index * 24, 2.5, 0, TAU); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 29, y + 45 + index * 24, width - 44, 21); ctx.clip();
    text(ctx, entry.message, x + 34, y + 57 + index * 24, 10.5, color, 500);
    ctx.restore();
  });
}

function drawResources(ctx, mission) {
  roundedRect(ctx, 22, 557, 388, 123, 13, COLORS.panel, "rgba(127,211,228,.25)");
  text(ctx, "RECOVERED MATERIAL", 39, 579, 10, COLORS.muted, 800);
  Object.entries(RESOURCE_INFO).forEach(([key, info], index) => {
    const x = 40 + index * 120;
    text(ctx, info.icon, x + 3, 615, 18, info.color, 700);
    text(ctx, String(mission.resources[key]).padStart(2, "0"), x + 25, 613, 20, info.color, 800);
    text(ctx, info.name, x + 1, 646, 9, "#95a5c1", 700);
  });
}

function drawMinimap(ctx, world, mission, ship) {
  const x = 1028, y = 473, width = 229, height = 207;
  roundedRect(ctx, x, y, width, height, 12, COLORS.panel, "rgba(127,211,228,.25)");
  text(ctx, "THE HUSHED REACH", x + 15, y + 19, 9, COLORS.muted, 800);
  const centerX = x + width / 2, centerY = y + 113, radius = 77;
  ctx.strokeStyle = "rgba(131,159,209,.17)";
  ctx.lineWidth = 1;
  for (const r of [25, 50, 77]) {
    ctx.beginPath(); ctx.arc(centerX, centerY, r, 0, TAU); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,170,102,.14)";
  ctx.beginPath(); ctx.arc(centerX, centerY, radius * .36, 0, TAU); ctx.stroke();
  const map = (px, py) => ({
    x: centerX + (px / 1500) * radius,
    y: centerY + (py / 1500) * radius,
  });
  const star = map(0, 0);
  ctx.fillStyle = "#ffac63";
  ctx.beginPath(); ctx.arc(star.x, star.y, 3.5, 0, TAU); ctx.fill();
  world.sites.forEach((site) => {
    if (!mission.revealed.has(site.id)) return;
    const point = map(site.x, site.y);
    ctx.fillStyle = mission.surveyed.has(site.id) ? "#c9e8dd" : site.signature;
    ctx.beginPath(); ctx.arc(point.x, point.y, mission.surveyed.has(site.id) ? 2.5 : 3.2, 0, TAU); ctx.fill();
  });
  const shipPoint = map(ship.x, ship.y);
  ctx.strokeStyle = "rgba(82,245,222,.24)";
  ctx.setLineDash([2, 4]);
  ctx.beginPath(); ctx.arc(shipPoint.x, shipPoint.y, SONAR_RANGE / 1500 * radius, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#fff3ad";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(shipPoint.x, shipPoint.y, 4.2, 0, TAU); ctx.stroke();
  ctx.fillStyle = "#ffe59b";
  ctx.beginPath(); ctx.arc(shipPoint.x, shipPoint.y, 1.7, 0, TAU); ctx.fill();
  if (mission.sonarPulse) {
    const progress = Math.min(1, (mission.elapsed - mission.sonarPulse.started) / 2.4);
    ctx.strokeStyle = "rgba(82,245,222,.55)";
    ctx.beginPath(); ctx.arc(shipPoint.x, shipPoint.y, progress * radius * .62, 0, TAU); ctx.stroke();
  }
  text(ctx, "◎ STAR   ● SITE   ◇ SHIP", x + 15, y + 191, 8, "#7788a7", 600);
}

function drawHelp(ctx, mission, state) {
  roundedRect(ctx, 438, 643, 573, 42, 10, "rgba(10,12,32,.84)", "rgba(127,211,228,.17)");
  const message = mission.survey
    ? `CHANNELING ${Math.ceil((3 - mission.survey.progress) * 10) / 10}s — hold position`
    : state.nearbySite && !mission.surveyed.has(state.nearbySite.id)
      ? `F  SURVEY ${state.nearbySite.name}     ·     E  LISTEN`
      : "W/↑ THRUST   S/↓ BRAKE   A/D ROTATE   E LISTEN   F SURVEY   P PAUSE   M MUTE   R RETRY";
  text(ctx, message, 724, 664, 10, mission.survey ? COLORS.amber : "#b9cadc", 700, "center");
}

function drawTitle(ctx, world, mission, ship, elapsed) {
  drawSystem(ctx, world, mission, ship, { x: 0, y: 80 }, .39, elapsed, true);
  const veil = ctx.createLinearGradient(0, 0, 720, 0);
  veil.addColorStop(0, "rgba(7,8,25,.96)");
  veil.addColorStop(.62, "rgba(7,8,25,.72)");
  veil.addColorStop(1, "rgba(7,8,25,0)");
  ctx.fillStyle = veil; ctx.fillRect(0, 0, 890, HEIGHT);
  ctx.fillStyle = "#55e9d8";
  ctx.fillRect(58, 93, 34, 3);
  text(ctx, "SONARIS", 58, 145, 60, "#edfaff", 850);
  text(ctx, "THE LISTENING SURVEY", 62, 190, 15, "#73f3e0", 800);
  text(ctx, "Chart The Hushed Reach", 62, 226, 20, "#b8c5e1", 500);
  ctx.strokeStyle = "rgba(104,227,220,.25)";
  ctx.beginPath(); ctx.moveTo(61, 260); ctx.lineTo(425, 260); ctx.stroke();
  text(ctx, "A dead star system. Five quiet signals.", 62, 291, 14, "#dce9f5", 500);
  text(ctx, "Listen first. Let gravity carry you.", 62, 316, 14, "#dce9f5", 500);
  text(ctx, "FLIGHT DECK", 62, 367, 10, COLORS.muted, 800);
  text(ctx, "W / ↑     THRUST      S / ↓     RETRO BRAKE", 62, 394, 11, "#cedced", 600);
  text(ctx, "A / D     ROTATE      E          HOLD TO LISTEN", 62, 420, 11, "#cedced", 600);
  text(ctx, "F            SURVEY       P          PAUSE       M  MUTE", 62, 446, 11, "#cedced", 600);
  text(ctx, "SPACE or click to launch · hold mouse to listen", 62, 485, 11, "#8f9db8", 500);
  roundedRect(ctx, 58, 541, 367, 69, 12, "rgba(20,25,53,.86)", "rgba(103,231,222,.36)");
  text(ctx, "LISTEN FOR THE HIDDEN SYSTEM", 78, 561, 10, "#8ba6bf", 800);
  text(ctx, "Hold E to reveal what cannot be seen.", 78, 585, 13, "#aaffef", 600);
  const best = mission.bestTime ? formatTime(mission.bestTime) : "--:--";
  text(ctx, `BEST SURVEY  ${best}`, 62, 647, 12, "#abb8d0", 700);
  roundedRect(ctx, 62, 666, 193, 38, 10, "#45d8c8", "rgba(178,255,241,.8)");
  text(ctx, "BEGIN SURVEY", 158, 685, 12, "#091928", 850, "center");
  text(ctx, "VEYL  /  FIRST ECHO", 1024, 644, 10, "#8af7e7", 800, "center");
}

function drawResult(ctx, mission, elapsed, completed) {
  ctx.fillStyle = "rgba(7,8,25,.72)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const x = 358, y = 105, width = 564, height = 518;
  roundedRect(ctx, x, y, width, height, 20, "rgba(13,17,43,.96)", "rgba(94,235,219,.47)");
  ctx.fillStyle = completed ? "#65ecd8" : COLORS.red;
  ctx.fillRect(x + 31, y + 34, 39, 3);
  text(ctx, completed ? "SURVEY COMPLETE" : "SIGNAL LOST", x + 34, y + 84, 31, completed ? "#e5fff7" : "#ffd8d9", 850);
  text(ctx, completed ? "The Hushed Reach is no longer silent." : mission.failReason, x + 36, y + 125, 13, "#aabbd2", 500);
  ctx.strokeStyle = "rgba(129,191,218,.2)";
  ctx.beginPath(); ctx.moveTo(x + 35, y + 159); ctx.lineTo(x + width - 35, y + 159); ctx.stroke();
  const rows = [
    ["ELAPSED", formatTime(elapsed)],
    ["SITES CHARTED", `${mission.surveyed.size} / ${SITES.length}`],
    ["HELIUM-3", String(mission.resources.helium)],
    ["XENOCRYSTAL", String(mission.resources.crystal)],
    ["SPORE SAMPLE", String(mission.resources.spore)],
    ["LOG ENTRIES", String(mission.log.length)],
  ];
  rows.forEach(([label, value], index) => {
    const rowY = y + 198 + index * 39;
    text(ctx, label, x + 40, rowY, 10, "#8193b1", 800);
    text(ctx, value, x + width - 40, rowY, 14, "#e5f3ff", 700, "right");
  });
  roundedRect(ctx, x + 36, y + 447, 208, 43, 10, "#43dcca", "rgba(183,255,244,.8)");
  text(ctx, "SPACE / R / RETRY", x + 140, y + 469, 12, "#071822", 850, "center");
  text(ctx, "or click to return to launch", x + 278, y + 469, 11, "#9cb2c9", 500);
}

export function renderGame(ctx, world, mission, ship, elapsed, state = {}) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (mission.screen === "title") {
    drawTitle(ctx, world, mission, ship, elapsed);
    return;
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  const zoom = Math.max(.54, .72 - speed / 1500);
  const camera = { x: ship.x + ship.vx * .16, y: ship.y + ship.vy * .16 };
  if (mission.shake > 0) {
    camera.x += Math.sin(elapsed * 70) * mission.shake * 8;
    camera.y += Math.cos(elapsed * 63) * mission.shake * 6;
  }
  drawSystem(ctx, world, mission, ship, camera, zoom, elapsed, false);
  const vignette = ctx.createRadialGradient(640, 360, 180, 640, 360, 780);
  vignette.addColorStop(0, "rgba(7,8,25,0)");
  vignette.addColorStop(1, "rgba(5,6,20,.48)");
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawHud(ctx, world, mission, ship, state);
  if (mission.paused) {
    ctx.fillStyle = "rgba(5,7,24,.7)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    text(ctx, "PAUSED", WIDTH / 2, HEIGHT / 2 - 12, 34, "#e5f8ff", 800, "center");
    text(ctx, "P TO RESUME", WIDTH / 2, HEIGHT / 2 + 28, 12, "#81dccc", 700, "center");
  }
  if (mission.screen === "complete" || mission.screen === "failed") {
    drawResult(ctx, mission, mission.elapsed, mission.screen === "complete");
  }
}

export function renderShotScene(ctx, world, mission, ship, elapsed, state) {
  renderGame(ctx, world, mission, ship, elapsed, state);
}
