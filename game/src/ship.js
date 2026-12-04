// Ship physics: thrust, drift, braking and gravity wells.
// The ship keeps its momentum, so every route is a decision about
// when to burn, when to coast and when to brake for a docking.

import { WORLD, distanceBetween } from "./world.js";

export function createShip() {
  return {
    x: 650,
    y: 1250,
    vx: 0,
    vy: 0,
    angle: 0,
    thrusting: false,
    braking: false,
    thrustPower: 285,
    maxSpeed: 360,
  };
}

export function updateShipPhysics(ship, thrust, braking, dt) {
  ship.thrusting = Math.hypot(thrust.x, thrust.y) > 0.05;
  ship.braking = braking;
  if (ship.thrusting) {
    ship.vx += thrust.x * ship.thrustPower * dt;
    ship.vy += thrust.y * ship.thrustPower * dt;
    ship.angle = Math.atan2(thrust.y, thrust.x);
  } else if (Math.hypot(ship.vx, ship.vy) > 12) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  // Gentle drag keeps drift readable without killing momentum.
  const drag = braking ? 2.6 : 0.16;
  const keep = Math.max(0, 1 - drag * dt);
  ship.vx *= keep;
  ship.vy *= keep;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > ship.maxSpeed) {
    ship.vx = (ship.vx / speed) * ship.maxSpeed;
    ship.vy = (ship.vy / speed) * ship.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(WORLD.width - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD.height - 40, ship.y));
}

export function applyGravityWells(ship, sites, dt) {
  for (const site of sites) {
    if (!site.gravity) continue;
    const distance = Math.max(distanceBetween(ship, site), site.r + 30);
    if (distance > 560) continue;
    const pull = site.gravity / (distance * distance);
    ship.vx += ((site.x - ship.x) / distance) * pull * dt * 60;
    ship.vy += ((site.y - ship.y) / distance) * pull * dt * 60;
  }
}

export function shipSpeed(ship) {
  return Math.round(Math.hypot(ship.vx, ship.vy));
}
