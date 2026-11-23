import { STARTING_WEAPONS } from '../../../tmp/stellar-data.mjs';
import { initBattle, updateBattle, switchWeapon, createInput } from '../../../tmp/stellar-engine.mjs';

const bar = [...STARTING_WEAPONS.map(w => ({ ...w })), null, null, null, null, null];
const input = createInput();
const b = initBattle(2, bar);
switchWeapon(b, 1);
b.lastHitWeaponId = 'w_pulse';
const dasher = b.enemies.find(e => e.defId === 'dasher');
console.log('weaponInBar1:', b.weaponsInBar[1]?.id, 'currentIdx:', b.currentWeaponIndex);
console.log('flowSource:', b.flowSourceWeaponId, 'window:', b.flowSwitchWindow);
updateBattle(b, input, 0.016); // let enemies settle
const d2 = b.enemies.find(e => e.defId === 'dasher');
b.projectiles.push({ x: d2.x, y: d2.y, vx: 0, vy: 0, damage: { b: 1, e: 0 }, pierceLeft: 1, fromWeaponId: 'w_blaze', color: '#', alive: true });
const p = b.projectiles[0];
console.log('proj alive:', p.alive, 'dasher invuln:', d2.invulnTimer, 'alive:', d2.alive, 'dist check radius:', 10 + 6);
updateBattle(b, input, 0.016);
console.log('after update: proj alive:', p.alive, 'dasher hp:', d2.hp.b, d2.hp.e, 'flow:', b.flow, 'lastHit:', b.lastHitWeaponId);
