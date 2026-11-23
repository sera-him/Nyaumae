import { STARTING_WEAPONS, generateConditions } from '../../../tmp/stellar-data.mjs';
import { initBattle, updateBattle, switchWeapon, createInput } from '../../../tmp/stellar-engine.mjs';

const bar = [...STARTING_WEAPONS.map(w => ({ ...w })), null, null, null, null, null];
const input = createInput();

// Force flow to 19, then one qualifying swap-weakness hit should ignite Stellar (>=20)
let b = initBattle(2, bar);
b.flow = 19;
b.lastHitWeaponId = 'w_pulse';
switchWeapon(b, 1); // pulse -> blaze
b.swapTimer = 0;
updateBattle(b, input, 0.016); // settle enemies
b.flow = 19; b.flowTimer = 2.5; // restore flow after settle tick
const dasher = b.enemies.find(e => e.defId === 'dasher' && e.alive);
// Inject a blaze projectile directly onto the dasher to exercise the collision/flow path deterministically
b.projectiles.push({ x: dasher.x, y: dasher.y, vx: 0, vy: 0, damage: { b: 1, e: 0 }, pierceLeft: 1, fromWeaponId: 'w_blaze', color: '#', alive: true });
updateBattle(b, input, 0.016);
console.log(`after 19 + weakness hit: flow=${b.flow} stellarTimer=${b.stellarFlowTimer} (expect flow=20, stellarTimer=5), dasherAlive=${dasher.alive}`);

// Decay: set flow=5, flowTimer=2.5, advance past expiry
b = initBattle(2, bar);
b.flow = 5; b.flowTimer = 2.5;
for (let i = 0; i < 200; i++) updateBattle(b, input, 0.016);
console.log(`after 3.2s no hit: flow=${b.flow} flowTimer=${b.flowTimer} (expect flow=0)`);

// Stellar expiry resets flow to 10
b = initBattle(2, bar);
b.stellarFlowTimer = 1.0; b.flow = 20;
for (let i = 0; i < 100; i++) updateBattle(b, input, 0.016);
console.log(`after stellar expiry: flow=${b.flow} stellarTimer=${b.stellarFlowTimer} (expect flow=10)`);

// Damage multipliers at flow thresholds (fireWeapon internal; check via calcWeaponDamage? flow mult is in fireWeapon only)
// Verify swap cooldown: flow>=8 -> 0; else 0.3; during stellar x0.3
b = initBattle(2, bar);
b.flow = 0; switchWeapon(b, 1);
console.log(`swapTimer flow0=${b.swapTimer.toFixed(2)} (expect 0.30)`);
b = initBattle(2, bar); b.flow = 8; switchWeapon(b, 1);
console.log(`swapTimer flow8=${b.swapTimer.toFixed(2)} (expect 0)`);
b = initBattle(2, bar); b.stellarFlowTimer = 3; switchWeapon(b, 1);
console.log(`swapTimer stellar=${b.swapTimer.toFixed(2)} (expect 0.09)`);
