// Direct engine/data tests for stellar (read-only audit).
import {
  STARTING_WEAPONS, ENEMY_DEFS, generateConditions, getEnemyCount,
} from '../../../tmp/stellar-data.mjs';
import {
  initBattle, switchWeapon, updateBattle, createInput, calcWeaponDamage,
} from '../../../tmp/stellar-engine.mjs';

const out = [];
const log = (m) => out.push(m);

// 1. Weapon inventory count & weakness mult
log(`== Weapons ==`);
log(`starting weapon count: ${STARTING_WEAPONS.length}`);
for (const w of STARTING_WEAPONS) {
  log(`  ${w.id} | ${w.name} | target=[${w.targetTypes.join(',')}] | weaknessMult=${w.weaknessMult} | fireRate=${w.fireRate}`);
}

// 2. Condition checks against crafted stats
log(`\n== Stage conditions ==`);
const baseStats = {
  clearTime: 30, hitsTaken: 0, weaponSwitchCount: 3,
  lowestHpWeaponLevel: 1, allWeakness: true, killLog: [],
};
for (const stage of [1, 2, 3, 4, 5, 6]) {
  const conds = generateConditions(stage);
  log(`stage ${stage}: ${conds.map(c => c.id).join(',')}`);
  for (const c of conds) {
    const pass = c.check({ ...baseStats });
    log(`  [${c.id}] "${c.text}" default-pass=${pass}`);
  }
}
log(`\n-- condition boundary cases --`);
const condAll = generateConditions(1).concat(generateConditions(2), generateConditions(3), generateConditions(4), generateConditions(5));
const uniq = new Map(condAll.map(c => [c.id, c]));
const mk = (over) => ({ ...baseStats, ...over });
const cases = [
  ['speed', mk({ clearTime: 59.9 }), true],
  ['speed', mk({ clearTime: 60.1 }), false],
  ['speed', mk({ clearTime: 60 }), true],
  ['no_hit', mk({ hitsTaken: 0 }), true],
  ['no_hit', mk({ hitsTaken: 1 }), false],
  ['switch_10', mk({ weaponSwitchCount: 10 }), true],
  ['switch_10', mk({ weaponSwitchCount: 11 }), false],
  ['weak_all', mk({ allWeakness: true }), true],
  ['weak_all', mk({ allWeakness: false }), false],
  ['new_weapon', mk({ lowestHpWeaponLevel: 4 }), true],
  ['new_weapon', mk({ lowestHpWeaponLevel: 5 }), false],
];
for (const [id, stats, expect] of cases) {
  const cond = uniq.get(id);
  if (!cond) { log(`  !! condition ${id} missing`); continue; }
  const got = cond.check(stats);
  log(`  ${id}: expect=${expect} got=${got} ${got === expect ? 'OK' : 'MISMATCH'}`);
}

// 3. Battle lifecycle
log(`\n== Battle lifecycle (stage 1) ==`);
const weapons = STARTING_WEAPONS.map(w => ({ ...w }));
const bar = [...weapons, null, null, null, null, null];
let battle = initBattle(1, bar);
log(`enemies spawned: ${battle.enemies.length} (getEnemyCount(1)=${getEnemyCount(1)})`);
log(`enemy types: ${battle.enemies.map(e => e.defId).join(',')}`);
log(`player hp: ${battle.player.hp}/${battle.player.maxHp}, speed: ${battle.player.speed}`);

// Victory: mark all enemies dead the way bullet kills do, then tick update
for (const e of battle.enemies) { e.hp = { b: 0, e: 0 }; e.alive = false; }
const input = createInput();
updateBattle(battle, input, 0.016);
log(`after clearing: completed=${battle.completed} failed=${battle.failed} clearTime=${battle.stats.clearTime.toFixed(2)}`);

// Defeat path: fresh battle, drop hp to 1 and put an enemy on top of player
battle = initBattle(1, bar);
battle.player.hp = 1;
const enemy = battle.enemies[0];
enemy.x = battle.player.x; enemy.y = battle.player.y;
updateBattle(battle, input, 0.016);
log(`defeat test: failed=${battle.failed} hp=${battle.player.hp} hitsTaken=${battle.stats.hitsTaken}`);

// 4. Weakness damage
log(`\n== Weakness damage ==`);
const pulse = STARTING_WEAPONS[0];
const dPrimary = calcWeaponDamage(pulse, 'grunter');
const dOther = calcWeaponDamage(pulse, 'dasher');
const fmt = (v) => `${v.b}e${v.e}`;
log(`pulse vs grunter(primary): ${fmt(dPrimary)}; vs dasher(non-target): ${fmt(dOther)}`);

// 5. Switch weapon guards
log(`\n== Switch guards ==`);
battle = initBattle(1, bar);
const before = battle.stats.weaponSwitchCount;
switchWeapon(battle, 0); // same slot
log(`same slot switch count stays: ${battle.stats.weaponSwitchCount === before}`);
switchWeapon(battle, 9); // empty slot
log(`empty slot blocked, current=${battle.currentWeaponIndex}`);
switchWeapon(battle, 1);
log(`switch to 1: count=${battle.stats.weaponSwitchCount} index=${battle.currentWeaponIndex} swapTimer=${battle.swapTimer.toFixed(2)}`);

// 6. Enemy declared damage vs engine flat damage
log(`\n== Enemy declared damage (data.ts) ==`);
for (const def of Object.values(ENEMY_DEFS)) {
  log(`  ${def.id}: behavior=${def.behavior} speed=${def.speed} hpMult=${def.hpMult} declaredDamage=${def.damage.b}e${def.damage.e}`);
}

// 7. Flow accumulation: weapon A hit, swap to B, weakness hit within window
log(`\n== Flow mechanics (stage 2, has dasher) ==`);
battle = initBattle(2, bar);
log(`stage2 enemy types: ${battle.enemies.map(e => e.defId).join(',')}`);
// simulate: lastHitWeaponId set by prior hit
battle.lastHitWeaponId = 'w_pulse';
switchWeapon(battle, 1); // pulse -> blaze
log(`after swap: flowSwitchWindow=${battle.flowSwitchWindow} flowSource=${battle.flowSourceWeaponId} swapTimer=${battle.swapTimer.toFixed(2)}`);
// fire weakness hit with blaze on dasher
const dasher = battle.enemies.find(e => e.defId === 'dasher');
input.mouseDown = true;
if (dasher) { input.mouseX = dasher.x; input.mouseY = dasher.y; }
for (let i = 0; i < 10; i++) updateBattle(battle, input, 0.016);
log(`flow=${battle.flow} stellarTimer=${battle.stellarFlowTimer} flowTimer=${battle.flowTimer} lastHit=${battle.lastHitWeaponId}`);
// repeat weakness swaps to reach stellar (flow 20)
for (let round = 0; round < 25; round++) {
  battle.lastHitWeaponId = 'w_pulse';
  switchWeapon(battle, 1);
  const d2 = battle.enemies.find(e => e.defId === 'dasher' && e.alive);
  if (d2) { input.mouseX = d2.x; input.mouseY = d2.y; }
  for (let i = 0; i < 3; i++) updateBattle(battle, input, 0.016);
}
log(`after repeated swap-weakness: flow=${battle.flow} stellarTimer=${battle.stellarFlowTimer}`);

console.log(out.join('\n'));
