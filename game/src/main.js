import { WORLD, SITES, HAZARD_ZONES, createAsteroids, distanceBetween } from "./world.js";
import { createShip, updateShipPhysics, applyGravityWells } from "./ship.js";
import { InputTracker } from "./input.js";
import { DiscoveryLog } from "./discovery-log.js";
import { SoundBank } from "./audio.js";
import { drawScene } from "./render.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const input = new InputTracker(canvas);
const sound = new SoundBank();

const CHART_GOAL = 8;
const SCAN_RANGE = 760;
const DOCK_SPEED_LIMIT = 215;

function freshSites() {
  return SITES.map((site) => ({
    ...site,
    known: site.kind === "station",
    charted: false,
    collected: false,
    pulse: Math.random() * Math.PI * 2,
  }));
}

function createGameState() {
  const log = new DiscoveryLog();
  log.add("HOME STATION KITE", "Chart 8 sites, then bring samples home.", "home");
  log.add("LONG-RANGE ARRAY", "Press SPACE to scan. Far sites pay more.", "scan");
  return {
    mode: "menu",
    time: 0,
    elapsed: 0,
    ship: createShip(),
    sites: freshSites(),
    asteroids: createAsteroids(20261204),
    particles: [],
    log,
    fuel: 100,
    fuelMax: 100,
    oxygen: 100,
    hull: 100,
    samples: 0,
    score: 0,
    chartedCount: 0,
    scanRadius: 0,
    scanCooldown: 0,
    toast: null,
    toastTimer: 0,
    message: "Press ENTER or click LAUNCH to begin the survey.",
    nearest: null,
    hazardWarning: "",
    upgrades: [],
    endReason: "",
    camera: { x: 640, y: 1250, zoom: 0.7 },
    shake: 0,
    dockCooldown: 0,
    hurtCooldown: 0,
    fuelWarningsGiven: new Set(),
  };
}

let state = createGameState();
window.__quietReach = state;

function showToast(title, detail, tone = "found") {
  state.toast = { title, detail, tone };
  state.toastTimer = 3.4;
}

function addParticles(x, y, count, color, speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = (0.25 + Math.random()) * speed;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.6 + Math.random() * 0.9,
      maxLife: 1.5,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

function startSurvey() {
  const keepMode = "playing";
  state = createGameState();
  state.mode = keepMode;
  state.message = "Thrust with WASD or hold mouse. SPACE scans. F docks.";
  window.__quietReach = state;
  sound.ensure();
  sound.launch();
  showToast("SURVEY LAUNCHED", "Chart 8 sites. Watch fuel — depots refill you.", "home");
}

function endSurvey(won, reason) {
  state.mode = won ? "won" : "lost";
  state.endReason = reason;
  state.score += won ? Math.round(state.fuel + state.oxygen + state.hull) : 0;
  if (won) sound.win(); else sound.lose();
}

function thrustVectorFromInput() {
  let x = 0;
  let y = 0;
  if (input.isDown("KeyA") || input.isDown("ArrowLeft")) x -= 1;
  if (input.isDown("KeyD") || input.isDown("ArrowRight")) x += 1;
  if (input.isDown("KeyW") || input.isDown("ArrowUp")) y -= 1;
  if (input.isDown("KeyS") || input.isDown("ArrowDown")) y += 1;
  if (input.mouse.down && state.mode === "playing") {
    const shipScreenX = canvas.width / 2 + (state.ship.x - state.camera.x) * state.camera.zoom;
    const shipScreenY = canvas.height / 2 + (state.ship.y - state.camera.y) * state.camera.zoom;
    const dx = input.mouse.x - shipScreenX;
    const dy = input.mouse.y - shipScreenY;
    const length = Math.hypot(dx, dy);
    if (length > 24) {
      x += dx / length;
      y += dy / length;
    }
  }
  const length = Math.hypot(x, y);
  if (length > 1) {
    x /= length;
    y /= length;
  }
  return { x, y };
}

function fireScanPulse() {
  if (state.scanCooldown > 0 || state.fuel < 1) return;
  state.scanCooldown = 2.2;
  state.scanRadius = 24;
  state.fuel = Math.max(0, state.fuel - 1);
  sound.scan();
  let found = 0;
  for (const site of state.sites) {
    const distance = distanceBetween(state.ship, site);
    if (!site.known && distance <= SCAN_RANGE) {
      site.known = true;
      found += 1;
      state.log.add(`SCAN: ${site.name.toUpperCase()}`, `${site.kindLabel} · samples ${site.sample} · ${Math.round(distance)}m`, "scan");
      state.score += 25;
    }
  }
  if (found > 0) {
    showToast(`SCAN FOUND ${found} SITE${found > 1 ? "S" : ""}`, "New markers added to the chart. Farther pays richer.", "scan");
  } else {
    showToast("SCAN PULSE SENT", "No new sites in range. Push farther from home.", "scan");
    state.log.add("SCAN PULSE", "No new sites in range.", "scan");
  }
}

function applyUpgrade(site) {
  if (!site.upgrade || state.upgrades.includes(site.upgrade)) return;
  state.upgrades.push(site.upgrade);
  if (site.upgrade === "Aegis Plating") state.hull = Math.min(100, state.hull + 35);
  if (site.upgrade === "Long Tank") {
    state.fuelMax += 35;
    state.fuel += 35;
  }
  if (site.upgrade === "Ion Sails") state.ship.thrustPower += 70;
  state.log.add(`UPGRADE: ${site.upgrade.toUpperCase()}`, site.upgradeDetail, "upgrade");
}

function dockAtNearestSite() {
  if (state.dockCooldown > 0) return;
  const site = state.nearest;
  if (!site || site.distance > site.r + 92) {
    showToast("NOTHING TO DOCK WITH", "Slow down beside a named site, then press F.", "warn");
    return;
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > DOCK_SPEED_LIMIT) {
    showToast("TOO FAST TO DOCK", `Brake with SHIFT. Approach under ${DOCK_SPEED_LIMIT} m/s.`, "warn");
    sound.alarm();
    return;
  }
  state.dockCooldown = 0.8;
  site.known = true;
  if (site.kind === "station") {
    state.fuel = state.fuelMax;
    state.oxygen = 100;
    state.hull = Math.min(100, state.hull + 20);
    if (state.chartedCount >= CHART_GOAL) {
      state.log.add("RETURNED HOME", `${state.samples} samples delivered to Kite Station.`, "home");
      endSurvey(true, `You charted ${state.chartedCount} sites and delivered ${state.samples} samples.`);
    } else {
      showToast("KITE STATION", `Refuelled. Chart ${CHART_GOAL - state.chartedCount} more site(s), then return.`, "home");
      state.log.add("DOCKED: KITE STATION", "Fuel and oxygen restored.", "home");
      sound.dock();
    }
    return;
  }
  if (site.kind === "depot") {
    const before = state.fuel;
    state.fuel = Math.min(state.fuelMax, state.fuel + 48);
    state.oxygen = Math.min(100, state.oxygen + 18);
    if (!site.charted) {
      site.charted = true;
      state.chartedCount += 1;
      state.score += 60;
    }
    showToast(site.name.toUpperCase(), `Fuel +${Math.round(state.fuel - before)}. Oxygen topped up.`, "depot");
    state.log.add(`DEPOT: ${site.name.toUpperCase()}`, `Fuel +${Math.round(state.fuel - before)} · charted ${state.chartedCount}/${CHART_GOAL}`, "depot");
    sound.dock();
    addParticles(site.x, site.y, 26, "#ffd166", 120);
    return;
  }
  if (!site.collected) {
    site.collected = true;
    site.charted = true;
    state.chartedCount += 1;
    state.samples += site.sample;
    state.score += site.sample * 40 + 80;
    applyUpgrade(site);
    showToast(`DISCOVERED ${site.name.toUpperCase()}`, `+${site.sample} samples · charted ${state.chartedCount}/${CHART_GOAL} · ${site.blurb}`, "found");
    state.log.add(`FOUND: ${site.name.toUpperCase()}`, `+${site.sample} samples · ${site.blurb}`, "found");
    sound.discovery();
    addParticles(site.x, site.y, 42, site.colors[1], 150);
  } else {
    showToast(site.name.toUpperCase(), "Already charted. Its samples are aboard.", "scan");
    sound.dock();
  }
}

function updateNearestSite() {
  let best = null;
  for (const site of state.sites) {
    const distance = distanceBetween(state.ship, site);
    if (!best || distance < best.distance) best = { ...site, distance, ref: site };
  }
  state.nearest = best ? { ...best.ref, distance: best.distance } : null;
}

function updateHazards(dt) {
  state.hazardWarning = "";
  for (const zone of HAZARD_ZONES) {
    if (distanceBetween(state.ship, zone) < zone.r) {
      state.hazardWarning = zone.label;
      state.hull -= zone.damage * dt;
      state.oxygen -= zone.oxygenDrain * dt;
      if (state.hurtCooldown <= 0) {
        state.log.add(`HAZARD: ${zone.label}`, "Hull and oxygen draining — leave the zone.", "warn");
        sound.alarm();
        state.hurtCooldown = 4;
      }
    }
  }
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < -80) rock.x = WORLD.width + 80;
    if (rock.x > WORLD.width + 80) rock.x = -80;
    if (rock.y < -80) rock.y = WORLD.height + 80;
    if (rock.y > WORLD.height + 80) rock.y = -80;
    const distance = distanceBetween(state.ship, rock);
    if (distance < rock.r + 24 && state.hurtCooldown <= 0) {
      state.hull -= 9;
      state.shake = 0.35;
      state.hurtCooldown = 1.2;
      const pushX = (state.ship.x - rock.x) / Math.max(distance, 1);
      const pushY = (state.ship.y - rock.y) / Math.max(distance, 1);
      state.ship.vx += pushX * 150;
      state.ship.vy += pushY * 150;
      state.log.add("ASTEROID IMPACT", "Hull -9. Brake before crossing shard fields.", "warn");
      showToast("ASTEROID IMPACT", "Hull -9. Steer clear of the shard fields.", "warn");
      sound.alarm();
      addParticles(state.ship.x, state.ship.y, 24, "#ffb703", 130);
    }
  }
}

function updateParticles(dt) {
  state.particles = state.particles.filter((particle) => {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= dt;
    return particle.life > 0;
  });
  if (state.ship.thrusting && state.mode === "playing") {
    const backX = state.ship.x - Math.cos(state.ship.angle) * 30;
    const backY = state.ship.y - Math.sin(state.ship.angle) * 30;
    addParticles(backX, backY, 2, "#ffb703", 55);
  }
}

function warnOnLowFuel() {
  for (const threshold of [45, 25, 12]) {
    if (state.fuel <= threshold && !state.fuelWarningsGiven.has(threshold)) {
      state.fuelWarningsGiven.add(threshold);
      const depots = state.sites.filter((site) => site.kind === "depot" || site.kind === "station");
      let nearestFuel = null;
      for (const site of depots) {
        const distance = distanceBetween(state.ship, site);
        if (!nearestFuel || distance < nearestFuel.distance) nearestFuel = { site, distance };
      }
      const advice = nearestFuel
        ? `Nearest fuel: ${nearestFuel.site.name}, ${Math.round(nearestFuel.distance)}m.`
        : "No fuel source on the chart.";
      showToast(`FUEL AT ${threshold}`, advice, "warn");
      state.log.add(`LOW FUEL ${threshold}`, advice, "warn");
      sound.alarm();
    }
  }
  if (state.fuel > 50) state.fuelWarningsGiven.clear();
}

function updateGame(dt) {
  state.time += dt;
  if (state.toastTimer > 0) state.toastTimer -= dt;
  if (state.scanCooldown > 0) state.scanCooldown -= dt;
  if (state.dockCooldown > 0) state.dockCooldown -= dt;
  if (state.hurtCooldown > 0) state.hurtCooldown -= dt;
  if (state.shake > 0) state.shake -= dt;
  if (state.scanRadius > 0) {
    state.scanRadius += 620 * dt;
    if (state.scanRadius > SCAN_RANGE) state.scanRadius = 0;
  }
  updateParticles(dt);
  updateNearestSite();

  if (state.mode === "menu" || state.mode === "won" || state.mode === "lost") {
    if (input.consume("Enter") || input.consume("Space") || input.mouse.clicked) startSurvey();
    input.mouse.clicked = false;
    return;
  }

  if (input.consume("KeyR")) {
    startSurvey();
    return;
  }
  if (input.consume("Space") || input.consume("KeyE")) fireScanPulse();
  if (input.consume("KeyF")) dockAtNearestSite();
  input.mouse.clicked = false;

  const thrust = thrustVectorFromInput();
  const braking = input.isDown("ShiftLeft") || input.isDown("ShiftRight");
  const canThrust = state.fuel > 0;
  updateShipPhysics(state.ship, canThrust ? thrust : { x: 0, y: 0 }, braking, dt);
  applyGravityWells(state.ship, state.sites, dt);
  if (state.ship.thrusting && canThrust) state.fuel = Math.max(0, state.fuel - 2.35 * dt);
  state.elapsed += dt;
  state.oxygen = Math.max(0, state.oxygen - dt * 0.32);
  updateHazards(dt);
  updateNearestSite();
  warnOnLowFuel();

  state.camera.x += (state.ship.x - state.camera.x) * Math.min(1, dt * 4.5);
  state.camera.y += (state.ship.y - state.camera.y) * Math.min(1, dt * 4.5);
  state.camera.x = Math.max(620, Math.min(WORLD.width - 620, state.camera.x));
  state.camera.y = Math.max(430, Math.min(WORLD.height - 430, state.camera.y));

  if (state.hull <= 0) endSurvey(false, "The hull gave out among the shards. The chart was lost.");
  else if (state.oxygen <= 0) endSurvey(false, "Oxygen ran dry before the samples came home.");
  else if (state.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 18) {
    endSurvey(false, "Out of fuel and drifting. Depots would have saved the route.");
  }
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  updateGame(dt);
  drawScene(ctx, canvas, state, input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
