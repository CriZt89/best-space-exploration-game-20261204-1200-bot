// Rendering: parallax starfield, nebula washes, shaded planets with
// rings, a distinct ship silhouette, and a dense survey HUD with
// resources, discovery log, minimap and nav computer.

import { WORLD, HAZARD_ZONES, createStarfield } from "./world.js";
import { shipSpeed } from "./ship.js";

const farStars = createStarfield(7101, 260, { width: 1600, height: 1000 });
const nearStars = createStarfield(9202, 170, { width: 2200, height: 1400 });
const FONT = "'Segoe UI', system-ui, sans-serif";

function worldToScreen(state, canvas, x, y) {
  return {
    x: canvas.width / 2 + (x - state.camera.x) * state.camera.zoom,
    y: canvas.height / 2 + (y - state.camera.y) * state.camera.zoom,
  };
}

function panel(ctx, x, y, width, height, fill = "rgba(6, 18, 38, 0.94)") {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, value, x, y, size, color, weight = 600, align = "left") {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(value, x, y);
  ctx.restore();
}

function wrapLines(ctx, value, maxWidth, size, weight = 500) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = value.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines.slice(0, 2);
}

function drawStarfield(ctx, canvas, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#030712");
  gradient.addColorStop(0.55, "#071426");
  gradient.addColorStop(1, "#0b1026");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const nebulas = [
    { x: 1050, y: 760, r: 430, color: "rgba(76, 29, 149, 0.34)" },
    { x: 2150, y: 620, r: 520, color: "rgba(8, 145, 178, 0.26)" },
    { x: 3050, y: 1550, r: 560, color: "rgba(190, 24, 93, 0.22)" },
    { x: 1650, y: 1900, r: 460, color: "rgba(21, 128, 61, 0.20)" },
  ];
  for (const nebula of nebulas) {
    const pos = worldToScreen(state, canvas, nebula.x, nebula.y);
    const radius = nebula.r * state.camera.zoom;
    const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius);
    glow.addColorStop(0, nebula.color);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const layers = [
    { stars: farStars, parallax: 0.22, color: "rgba(191,219,254,0.75)" },
    { stars: nearStars, parallax: 0.45, color: "rgba(255,255,255,0.95)" },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    for (const star of layer.stars) {
      const x = ((star.x - state.camera.x * layer.parallax) % canvas.width + canvas.width) % canvas.width;
      const y = ((star.y - state.camera.y * layer.parallax) % canvas.height + canvas.height) % canvas.height;
      const twinkle = 0.65 + 0.35 * Math.sin(state.time * 2 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawHazardZones(ctx, canvas, state) {
  for (const zone of HAZARD_ZONES) {
    const pos = worldToScreen(state, canvas, zone.x, zone.y);
    const radius = zone.r * state.camera.zoom;
    if (pos.x < -radius || pos.x > canvas.width + radius) continue;
    ctx.save();
    ctx.strokeStyle = "rgba(248, 113, 113, 0.55)";
    ctx.fillStyle = "rgba(220, 38, 38, 0.07)";
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, zone.label, pos.x, pos.y - radius + 24, 15, "#fca5a5", 800, "center");
    ctx.restore();
  }
}

function drawPlanetBody(ctx, site, pos, radius, dim) {
  ctx.save();
  if (dim) ctx.globalAlpha = 0.42;
  if (site.ring) {
    ctx.strokeStyle = site.colors[1];
    ctx.globalAlpha *= 0.75;
    ctx.lineWidth = radius * 0.16;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + radius * 0.12, radius * 1.55, radius * 0.42, -0.18, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = dim ? 0.42 : 1;
  }
  const body = ctx.createRadialGradient(
    pos.x - radius * 0.45, pos.y - radius * 0.5, radius * 0.1,
    pos.x, pos.y, radius * 1.15,
  );
  body.addColorStop(0, site.colors[2]);
  body.addColorStop(0.38, site.colors[1]);
  body.addColorStop(1, site.colors[0]);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  ctx.globalAlpha *= 0.28;
  ctx.fillStyle = site.colors[0];
  for (let band = -2; band <= 2; band += 1) {
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + band * radius * 0.34, radius * 1.05, radius * 0.13, 0.08 * band, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = dim ? 0.3 : 0.5;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  const seed = site.id.split("").reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  for (let i = 0; i < 7; i += 1) {
    const angle = seed + i * 2.4;
    const dist = radius * (0.25 + ((seed * (i + 3)) % 55) / 100);
    ctx.beginPath();
    ctx.arc(pos.x + Math.cos(angle) * dist, pos.y + Math.sin(angle) * dist * 0.8, radius * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (site.ring) {
    ctx.save();
    if (dim) ctx.globalAlpha = 0.42;
    ctx.strokeStyle = site.colors[2];
    ctx.lineWidth = radius * 0.13;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + radius * 0.12, radius * 1.55, radius * 0.42, -0.18, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }
}

function drawStation(ctx, site, pos, radius, time) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(Math.sin(time * 0.25) * 0.08);
  ctx.strokeStyle = "#bae6fd";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * radius * 0.25, Math.sin(angle) * radius * 0.25);
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    ctx.stroke();
  }
  ctx.fillStyle = "#e0f2fe";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f59e0b";
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4 + time * 0.6;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDepot(ctx, site, pos, radius) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.fillStyle = "#854d0e";
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fef08a";
  for (const offset of [-0.42, 0, 0.42]) {
    ctx.beginPath();
    ctx.roundRect(offset * radius - 8, -radius * 0.48, 16, radius * 0.96, 7);
    ctx.fill();
  }
  text(ctx, "FUEL", 0, radius + 22, 15, "#fde047", 900, "center");
  ctx.restore();
}

function drawDerelict(ctx, site, pos, radius, time) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(-0.45 + Math.sin(time * 0.4) * 0.05);
  ctx.fillStyle = site.colors[0];
  ctx.strokeStyle = site.colors[1];
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-radius * 1.25, radius * 0.35);
  ctx.lineTo(-radius * 0.3, -radius * 0.55);
  ctx.lineTo(radius * 0.85, -radius * 0.25);
  ctx.lineTo(radius * 1.3, radius * 0.3);
  ctx.lineTo(radius * 0.25, radius * 0.65);
  ctx.lineTo(-radius * 0.65, radius * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = site.colors[1];
  ctx.fillRect(-radius * 0.15, -radius * 0.95, radius * 0.28, radius * 0.7);
  ctx.fillStyle = "#fbbf24";
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(-radius * 0.55 + i * radius * 0.38, radius * 0.08, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawNebulaSite(ctx, site, pos, radius, time) {
  ctx.save();
  for (let i = 0; i < 6; i += 1) {
    const angle = i * 1.05 + time * 0.12;
    const x = pos.x + Math.cos(angle) * radius * 0.42;
    const y = pos.y + Math.sin(angle) * radius * 0.3;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.75);
    glow.addColorStop(0, site.colors[1]);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShardSite(ctx, site, pos, radius, time) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  for (let i = 0; i < 9; i += 1) {
    const angle = i * 0.72 + Math.sin(time + i) * 0.05;
    const dist = radius * (0.35 + (i % 3) * 0.3);
    ctx.save();
    ctx.translate(Math.cos(angle) * dist, Math.sin(angle) * dist * 0.75);
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 ? "#cbd5e1" : "#64748b";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-16, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSite(ctx, canvas, state, site) {
  const pos = worldToScreen(state, canvas, site.x, site.y);
  const radius = site.r * state.camera.zoom;
  if (pos.x < -220 || pos.x > canvas.width + 220 || pos.y < -220 || pos.y > canvas.height + 220) return;
  const dim = !site.known;
  if (site.kind === "station") drawStation(ctx, site, pos, radius, state.time);
  else if (site.kind === "depot") drawDepot(ctx, site, pos, radius);
  else if (site.kind === "derelict") drawDerelict(ctx, site, pos, radius, state.time);
  else if (site.kind === "nebula") drawNebulaSite(ctx, site, pos, radius, state.time);
  else if (site.kind === "shards") drawShardSite(ctx, site, pos, radius, state.time);
  else drawPlanetBody(ctx, site, pos, radius, dim);

  if (site.charted) {
    ctx.save();
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const labelY = pos.y - radius - 18;
  if (site.known) {
    text(ctx, site.name.toUpperCase(), pos.x, labelY, 20, "#ffffff", 900, "center");
    const detail = site.kind === "depot" ? "FUEL +48 · press F"
      : site.kind === "station" ? "HOME · deliver samples"
      : `${site.kindLabel} · ${site.sample} samples${site.charted ? " · CHARTED" : ""}`;
    text(ctx, detail, pos.x, labelY + 21, 14.5, site.charted ? "#86efac" : "#bae6fd", 700, "center");
  } else {
    text(ctx, "UNSCANNED", pos.x, labelY, 16, "rgba(203,213,225,0.8)", 800, "center");
    text(ctx, "scan with SPACE", pos.x, labelY + 19, 13, "rgba(148,163,184,0.85)", 600, "center");
  }
}

function drawAsteroids(ctx, canvas, state) {
  for (const rock of state.asteroids) {
    const pos = worldToScreen(state, canvas, rock.x, rock.y);
    const radius = rock.r * state.camera.zoom;
    if (pos.x < -60 || pos.x > canvas.width + 60 || pos.y < -60 || pos.y > canvas.height + 60) continue;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;
      const wobble = 0.72 + ((rock.seed + i * 17) % 40) / 100;
      const x = Math.cos(angle) * radius * wobble;
      const y = Math.sin(angle) * radius * wobble;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, canvas, state) {
  const pos = worldToScreen(state, canvas, state.ship.x, state.ship.y);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(state.ship.angle);
  if (state.ship.thrusting && state.mode === "playing") {
    const flicker = 34 + Math.sin(state.time * 42) * 10 + Math.random() * 8;
    const flame = ctx.createLinearGradient(-24, 0, -24 - flicker, 0);
    flame.addColorStop(0, "#ffffff");
    flame.addColorStop(0.3, "#fbbf24");
    flame.addColorStop(1, "rgba(239,68,68,0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-22, -9);
    ctx.lineTo(-24 - flicker, 0);
    ctx.lineTo(-22, 9);
    ctx.closePath();
    ctx.fill();
  }
  if (state.ship.braking) {
    ctx.strokeStyle = "rgba(125,211,252,0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 42, -0.8, 0.8);
    ctx.stroke();
  }
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-30, -30);
  ctx.lineTo(-34, -8);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-34, 8);
  ctx.lineTo(-30, 30);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  const hull = ctx.createLinearGradient(-26, -16, 38, 16);
  hull.addColorStop(0, "#cbd5e1");
  hull.addColorStop(0.5, "#ffffff");
  hull.addColorStop(1, "#7dd3fc");
  ctx.fillStyle = hull;
  ctx.strokeStyle = "#0c4a6e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.lineTo(12, -15);
  ctx.lineTo(-24, -11);
  ctx.lineTo(-30, 0);
  ctx.lineTo(-24, 11);
  ctx.lineTo(12, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.ellipse(14, 0, 13, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(-18, -3, 18, 6);
  ctx.restore();
  text(ctx, "SSV KITE-9", pos.x, pos.y + 52, 14, "#e0f2fe", 800, "center");
}

function drawRouteAndScan(ctx, canvas, state, input) {
  const shipPos = worldToScreen(state, canvas, state.ship.x, state.ship.y);
  if (state.scanRadius > 0) {
    ctx.save();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(shipPos.x, shipPos.y, state.scanRadius * state.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.35)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(shipPos.x, shipPos.y, state.scanRadius * state.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (state.mode !== "playing") return;
  ctx.save();
  ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(shipPos.x, shipPos.y);
  ctx.lineTo(input.mouse.x, input.mouse.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#fde047";
  ctx.beginPath();
  ctx.arc(input.mouse.x, input.mouse.y, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(input.mouse.x - 20, input.mouse.y);
  ctx.lineTo(input.mouse.x + 20, input.mouse.y);
  ctx.moveTo(input.mouse.x, input.mouse.y - 20);
  ctx.lineTo(input.mouse.x, input.mouse.y + 20);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, canvas, state) {
  for (const particle of state.particles) {
    const pos = worldToScreen(state, canvas, particle.x, particle.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function resourceBar(ctx, label, value, max, x, y, width, color) {
  text(ctx, label, x, y, 15, "#bae6fd", 800);
  text(ctx, `${Math.ceil(value)}`, x + width, y, 24, "#ffffff", 900, "right");
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.beginPath();
  ctx.roundRect(x, y + 7, width, 13, 6);
  ctx.fill();
  ctx.fillStyle = value / max < 0.25 ? "#ef4444" : color;
  ctx.beginPath();
  ctx.roundRect(x, y + 7, Math.max(8, width * Math.min(1, value / max)), 13, 6);
  ctx.fill();
  ctx.restore();
}

function drawResourcePanel(ctx, state) {
  panel(ctx, 18, 18, 312, 214);
  text(ctx, "THE QUIET REACH", 36, 50, 25, "#ffffff", 900);
  text(ctx, "Survey ship SSV Kite-9", 36, 72, 14.5, "#93c5fd", 600);
  resourceBar(ctx, "FUEL", state.fuel, state.fuelMax, 36, 102, 276, "#f59e0b");
  resourceBar(ctx, "OXYGEN", state.oxygen, 100, 36, 142, 276, "#38bdf8");
  resourceBar(ctx, "HULL", state.hull, 100, 36, 182, 276, "#4ade80");
  text(ctx, `SAMPLES ${state.samples}`, 36, 222, 18, "#fde68a", 900);
  text(ctx, `SCORE ${state.score}`, 312, 222, 18, "#ffffff", 900, "right");
}

function drawObjectiveBar(ctx, state) {
  panel(ctx, 348, 18, 584, 62, "rgba(6, 18, 38, 0.82)");
  const goal = state.chartedCount >= 8
    ? "RETURN SAMPLES TO KITE STATION"
    : `CHART ${state.chartedCount}/8 SITES · THEN RETURN HOME`;
  text(ctx, goal, 640, 46, 21, "#ffffff", 900, "center");
  const nearest = state.nearest;
  const detail = nearest
    ? `Nearest: ${nearest.known ? nearest.name : "unscanned site"} · ${Math.round(nearest.distance)}m · speed ${shipSpeed(state.ship)} m/s`
    : "";
  text(ctx, detail, 640, 69, 14.5, "#bae6fd", 650, "center");
}

const TONE_COLORS = {
  found: "#4ade80", scan: "#67e8f9", home: "#7dd3fc",
  depot: "#fde047", upgrade: "#f0abfc", warn: "#fca5a5",
};

function drawDiscoveryLogPanel(ctx, state) {
  panel(ctx, 950, 18, 312, 452);
  text(ctx, "DISCOVERY LOG", 968, 50, 21, "#ffffff", 900);
  text(ctx, `${state.log.size} entries`, 1244, 50, 14, "#93c5fd", 700, "right");
  let y = 82;
  for (const entry of state.log.latest(7)) {
    ctx.save();
    ctx.fillStyle = TONE_COLORS[entry.tone] || "#e2e8f0";
    ctx.beginPath();
    ctx.arc(976, y - 5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, entry.title, 990, y, 15.5, TONE_COLORS[entry.tone] || "#ffffff", 850);
    y += 20;
    for (const line of wrapLines(ctx, entry.detail, 258, 14)) {
      text(ctx, line, 990, y, 14, "#dbeafe", 550);
      y += 18;
    }
    y += 9;
    if (y > 440) break;
  }
}

function drawMinimap(ctx, state) {
  panel(ctx, 18, 584, 312, 198);
  text(ctx, "STAR CHART", 36, 612, 17, "#ffffff", 900);
  text(ctx, "far east = richer", 312, 612, 13.5, "#93c5fd", 650, "right");
  const mapX = 36;
  const mapY = 626;
  const mapW = 276;
  const mapH = 132;
  ctx.save();
  ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
  ctx.strokeStyle = "rgba(125,211,252,0.4)";
  ctx.beginPath();
  ctx.roundRect(mapX, mapY, mapW, mapH, 10);
  ctx.fill();
  ctx.stroke();
  for (const site of state.sites) {
    const x = mapX + (site.x / WORLD.width) * mapW;
    const y = mapY + (site.y / WORLD.height) * mapH;
    ctx.fillStyle = site.charted ? "#4ade80" : site.known ? site.colors[1] : "rgba(148,163,184,0.55)";
    ctx.beginPath();
    ctx.arc(x, y, site.kind === "station" ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const shipX = mapX + (state.ship.x / WORLD.width) * mapW;
  const shipY = mapY + (state.ship.y / WORLD.height) * mapH;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(shipX, shipY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  text(ctx, "● charted   ● known   ● unscanned", 36, 776, 13, "#bae6fd", 600);
}

function drawNavPanel(ctx, state) {
  panel(ctx, 950, 486, 312, 296);
  text(ctx, "NAV COMPUTER", 968, 518, 19, "#ffffff", 900);
  const nearest = state.nearest;
  const depots = state.sites.filter((site) => site.kind === "depot" || site.kind === "station");
  let depot = null;
  for (const site of depots) {
    const distance = Math.hypot(state.ship.x - site.x, state.ship.y - site.y);
    if (!depot || distance < depot.distance) depot = { name: site.name, distance };
  }
  const lines = [
    ["Nearest site", nearest ? `${nearest.known ? nearest.name : "Unscanned"} · ${Math.round(nearest.distance)}m` : "—"],
    ["Dock window", nearest && nearest.distance <= nearest.r + 92 ? "IN RANGE — press F" : "fly closer, slow down"],
    ["Fuel reserve", `${Math.ceil(state.fuel)} / ${state.fuelMax}`],
    ["Nearest fuel", depot ? `${depot.name} · ${Math.round(depot.distance)}m` : "—"],
    ["Charted", `${state.chartedCount} of 8 needed`],
    ["Samples aboard", `${state.samples}`],
  ];
  let y = 550;
  for (const [label, value] of lines) {
    text(ctx, label, 968, y, 14, "#93c5fd", 700);
    text(ctx, value, 1244, y, 15, "#ffffff", 800, "right");
    y += 30;
  }
  text(ctx, "UPGRADES", 968, y + 6, 14, "#f0abfc", 850);
  const upgradeText = state.upgrades.length ? state.upgrades.join(" · ") : "none yet — wrecks hide them";
  const wrapped = wrapLines(ctx, upgradeText, 276, 14.5, 650);
  wrapped.forEach((line, index) => text(ctx, line, 968, y + 30 + index * 19, 14.5, "#fae8ff", 650));
}

function drawControlsBar(ctx, state) {
  panel(ctx, 348, 704, 584, 78, "rgba(6, 18, 38, 0.82)");
  text(ctx, "WASD / hold mouse: thrust    SHIFT: brake    SPACE: scan", 640, 734, 17, "#ffffff", 800, "center");
  text(ctx, "F: dock & collect    R: restart    Yellow line = your route", 640, 762, 15.5, "#bae6fd", 650, "center");
  if (state.hazardWarning) {
    text(ctx, `⚠ ${state.hazardWarning} — HULL DRAINING`, 640, 122, 20, "#fca5a5", 900, "center");
  }
}

function drawToast(ctx, state) {
  if (!state.toast || state.toastTimer <= 0) return;
  const alpha = Math.min(1, state.toastTimer / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, 360, 92, 560, 76, "rgba(8, 47, 73, 0.92)");
  const color = TONE_COLORS[state.toast.tone] || "#ffffff";
  text(ctx, state.toast.title, 640, 126, 23, color, 900, "center");
  const lines = wrapLines(ctx, state.toast.detail, 520, 15.5, 650);
  lines.forEach((line, index) => text(ctx, line, 640, 150 + index * 19, 15.5, "#e0f2fe", 650, "center"));
  ctx.restore();
}

function drawMenuOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = "rgba(2, 6, 23, 0.42)";
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 330, 168, 620, 452, "rgba(6, 18, 38, 0.94)");
  text(ctx, "THE QUIET REACH", 640, 238, 46, "#ffffff", 900, "center");
  text(ctx, "Chart the far sites. Bring the samples home.", 640, 272, 19, "#bae6fd", 650, "center");
  const lines = [
    "You fly the survey ship SSV Kite-9 from Kite Station.",
    "Scan with SPACE to reveal planets, wrecks and depots.",
    "Dock slow with F to collect samples and upgrades.",
    "Far eastern sites pay far more — but fuel is finite,",
    "depots are few, and radiation and shards bite.",
    "Chart 8 sites, then return home before fuel,",
    "oxygen or hull runs out.",
  ];
  lines.forEach((line, index) => text(ctx, line, 640, 318 + index * 27, 17.5, "#dbeafe", 600, "center"));
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.roundRect(500, 524, 280, 58, 14);
  ctx.fill();
  text(ctx, "▶  LAUNCH SURVEY", 640, 562, 22, "#1c1005", 900, "center");
  text(ctx, "ENTER or click · WASD + mouse · SPACE scan · F dock", 640, 606, 14.5, "#93c5fd", 650, "center");
  ctx.restore();
}

function drawEndOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = "rgba(2, 6, 23, 0.5)";
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 330, 196, 620, 400, "rgba(6, 18, 38, 0.95)");
  const won = state.mode === "won";
  text(ctx, won ? "CHART COMPLETE" : "SURVEY LOST", 640, 268, 42, won ? "#4ade80" : "#f87171", 900, "center");
  wrapLines(ctx, state.endReason, 520, 18, 600)
    .forEach((line, index) => text(ctx, line, 640, 308 + index * 25, 18, "#dbeafe", 600, "center"));
  text(ctx, `Sites charted  ${state.chartedCount}`, 640, 386, 20, "#ffffff", 800, "center");
  text(ctx, `Samples aboard  ${state.samples}`, 640, 420, 20, "#fde68a", 800, "center");
  text(ctx, `Final score  ${state.score}`, 640, 454, 24, "#ffffff", 900, "center");
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.roundRect(500, 492, 280, 56, 14);
  ctx.fill();
  text(ctx, "↻  FLY AGAIN", 640, 529, 21, "#1c1005", 900, "center");
  ctx.restore();
}

export function drawScene(ctx, canvas, state, input) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
  }
  drawStarfield(ctx, canvas, state);
  drawHazardZones(ctx, canvas, state);
  for (const site of state.sites) drawSite(ctx, canvas, state, site);
  drawAsteroids(ctx, canvas, state);
  drawParticles(ctx, canvas, state);
  drawRouteAndScan(ctx, canvas, state, input);
  drawShip(ctx, canvas, state);
  ctx.restore();

  drawResourcePanel(ctx, state);
  drawObjectiveBar(ctx, state);
  drawDiscoveryLogPanel(ctx, state);
  drawMinimap(ctx, state);
  drawNavPanel(ctx, state);
  drawControlsBar(ctx, state);
  drawToast(ctx, state);
  if (state.mode === "menu") drawMenuOverlay(ctx, state);
  if (state.mode === "won" || state.mode === "lost") drawEndOverlay(ctx, state);
}
