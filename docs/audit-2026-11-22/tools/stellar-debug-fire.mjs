import { STARTING_WEAPONS } from '../../../tmp/stellar-data.mjs';
import { initBattle, updateBattle, switchWeapon, createInput } from '../../../tmp/stellar-engine.mjs';

const bar = [...STARTING_WEAPONS.map(w => ({ ...w })), null, null, null, null, null];
const input = createInput();
const b = initBattle(2, bar);
switchWeapon(b, 1);
b.swapTimer = 0;
const dasher = b.enemies.find(e => e.defId === 'dasher');
console.log('player', b.player.x, b.player.y, 'dasher', dasher.x, dasher.y, 'hp', dasher.hp.b, dasher.hp.e);
input.mouseDown = true;
for (let i = 0; i < 30; i++) {
  input.mouseX = dasher.x; input.mouseY = dasher.y;
  updateBattle(b, input, 0.016);
  if (i % 5 === 0) {
    console.log(`t=${(i+1)*0.016.toFixed(2)} proj=${b.projectiles.length} dasherHp=${dasher.hp.b}e${dasher.hp.e} alive=${dasher.alive} flow=${b.flow}`);
  }
}
console.log('final proj', b.projectiles.length, 'enemies alive', b.enemies.filter(e=>e.alive).length);
