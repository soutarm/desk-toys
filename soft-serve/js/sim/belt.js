// The belt that brings the cones. Push it either way: the cone leaves on that side, and a fresh one comes from the other.
import {clamp} from '../config.js';
import {spring} from './ease.js';
import {note} from './events.js';
import {fresh} from './swirl.js';

export const belt = {at: 0, speed: 0, to: 0, dragging: false, far: 4, swirl: fresh(), next: fresh(), ran: 0};      // at: how far the cone has been moved. far: how far apart cones are, always more than can be seen. ran: how far it has gone in all
let shift = 0;
export const ready = () => !belt.dragging && Math.abs(belt.at) < .05 && !belt.to;
export const incoming = () => belt.at ? belt.at - Math.sign(belt.at) * belt.far : null;      // where the next cone is

export function grab() { if (belt.to) arrive(); belt.dragging = true; shift = belt.at; }
export function drag(x) { if (belt.dragging) { const to = clamp(shift + x, -belt.far * .9, belt.far * .9); belt.ran += to - belt.at; belt.at = to; } }
export function drop(speed) { if (!belt.dragging) return; belt.dragging = false; belt.speed = clamp(speed, -14, 14); const going = belt.at + belt.speed * .12; if (Math.abs(going) > .7) push(Math.sign(going)); }
export function push(way) { if (belt.to) arrive(); if (!belt.at) belt.at = way * .001; if (Math.sign(belt.at) !== way) belt.at = way * .001; belt.to = way * belt.far; note('roll', 1, 0); }
function arrive() { const {swirl} = belt; belt.swirl = belt.next; belt.next = Object.assign(fresh(), {corners: swirl.corners}); belt.at -= belt.to; belt.to = 0; }

export function step(dt) {
  if (belt.dragging) return true;
  const was = belt.at, moving = spring(belt, belt.to, dt, belt.to ? 70 : 150, belt.to ? 15 : 20); belt.ran += belt.at - was;
  if (belt.to && Math.abs(belt.at - belt.to) < .02 && Math.abs(belt.speed) < .6) { arrive(); note('dock', 1, 0); belt.at = 0; belt.speed = 0; }
  return moving || !!belt.to;
}
