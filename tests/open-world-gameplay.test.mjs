import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ENTITIES, ENTITY_BY_ID, TOTAL_ENTITIES, ZONES } from '../src/game/openWorld/atlas.ts';
import { ACHIEVEMENTS, achievementRatio, newlyUnlocked } from '../src/game/openWorld/achievements.ts';
import { PLATFORMS, SHARDS, SHARD_BY_ID, TOTAL_SHARDS } from '../src/game/openWorld/collectibles.ts';
import { PHYSICS_CONFIG, PLAY_CONFIG, WORLD_CONFIG } from '../src/game/openWorld/config.ts';
import { FLOW_DECAY, FLOW_GAIN, FLOW_GRACE, FLOW_MAX, flowAfterAction, flowAfterIdle, flowMultiplier, flowTier } from '../src/game/openWorld/flow.ts';
import { DIFFICULTIES, UPGRADES, UPGRADE_BY_ID, upgradeBlocker } from '../src/game/openWorld/progression.ts';
import { COMMISSION_POOL_SIZE, categoryOfPanel, drawCommission, isWrongAnswer } from '../src/game/openWorld/quests.ts';
import { defaultSave, validateSave } from '../src/game/openWorld/storage.ts';
import { TRIAL_BY_ID, TRIAL_COURSES, gateReached, medalForTime, medalRank, trialBlocker } from '../src/game/openWorld/trials.ts';

const singleJump = (PHYSICS_CONFIG.jumpSpeed ** 2) / (2 * PHYSICS_CONFIG.gravity);
const doubleJump = singleJump + (PHYSICS_CONFIG.doubleJumpSpeed ** 2) / (2 * PHYSICS_CONFIG.gravity);

test('世界实体仍然完整：九个区域、每个实体都能查到', () => {
  assert.equal(ZONES.length, 9);
  assert.ok(TOTAL_ENTITIES > 120, `实体数 ${TOTAL_ENTITIES}`);
  for (const entity of ENTITIES) {
    assert.ok(ENTITY_BY_ID[entity.id], `缺少 ${entity.id}`);
    assert.ok(Math.hypot(entity.x, entity.z) < WORLD_CONFIG.worldRadius, `${entity.id} 超出世界`);
  }
});

test('平台不与任何实体或地标重叠，且都在世界范围内', () => {
  assert.ok(PLATFORMS.length >= 20, `平台数 ${PLATFORMS.length}`);
  for (const platform of PLATFORMS) {
    assert.ok(Math.hypot(platform.x, platform.z) < WORLD_CONFIG.worldRadius - 4, `${platform.id} 太靠边`);
    for (const entity of ENTITIES) {
      const gap = Math.hypot(entity.x - platform.x, entity.z - platform.z);
      assert.ok(gap > entity.radius + platform.radius - 0.01, `${platform.id} 与 ${entity.id} 重叠`);
    }
  }
});

test('每块平台都够得着：从地面起跳，或从更低的平台跳过来', () => {
  // A hop is only possible when the rise fits a double jump and the gap is
  // short enough to cross in the air.
  const MAX_GAP = 8;
  const reachable = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const platform of PLATFORMS) {
      if (reachable.has(platform.id)) continue;
      const fromGround = platform.height <= doubleJump + 0.01;
      const fromStep = PLATFORMS.some((other) => (
        reachable.has(other.id)
        && other.height < platform.height
        && platform.height - other.height <= doubleJump + 0.01
        && Math.hypot(other.x - platform.x, other.z - platform.z) <= MAX_GAP
      ));
      if (fromGround || fromStep) {
        reachable.add(platform.id);
        changed = true;
      }
    }
  }
  const unreachable = PLATFORMS.filter((platform) => !reachable.has(platform.id)).map((platform) => platform.id);
  assert.deepEqual(unreachable, []);
});

test('跳跃高度与配置一致：单跳够不到二段跳平台', () => {
  assert.ok(singleJump > 2, `单跳 ${singleJump.toFixed(2)}`);
  assert.ok(doubleJump > singleJump + 1.5, `二段跳 ${doubleJump.toFixed(2)}`);
  assert.ok(PHYSICS_CONFIG.glideFall < PHYSICS_CONFIG.gravity, '滑翔下落速度应远小于重力');
});

test('星屑不与实体重叠、都在世界内，且布局是确定性的', () => {
  assert.ok(TOTAL_SHARDS >= 50, `星屑数 ${TOTAL_SHARDS}`);
  for (const shard of SHARDS) {
    assert.ok(Math.hypot(shard.x, shard.z) < WORLD_CONFIG.worldRadius - 4, `${shard.id} 超出世界`);
    assert.ok(shard.y > PHYSICS_CONFIG.groundY, `${shard.id} 埋进地面`);
    for (const entity of ENTITIES) {
      const gap = Math.hypot(entity.x - shard.x, entity.z - shard.z);
      assert.ok(gap > entity.radius + 0.5, `${shard.id} 与 ${entity.id} 重叠`);
    }
  }
  assert.equal(new Set(SHARDS.map((shard) => shard.id)).size, TOTAL_SHARDS);
  assert.equal(SHARD_BY_ID[SHARDS[0].id], SHARDS[0]);
});

test('委托池：每个答案都是真实实体，线索里不泄露答案名字', () => {
  assert.ok(COMMISSION_POOL_SIZE >= 60, `委托池 ${COMMISSION_POOL_SIZE}`);
  const visited = new Set();
  const seen = new Set();
  for (let index = 0; index < 200; index += 1) {
    const commission = drawCommission(visited, new Set(), () => (index % 7) / 7);
    assert.ok(commission, '应能抽到委托');
    assert.ok(ENTITY_BY_ID[commission.targetId], `答案不存在：${commission.targetId}`);
    assert.ok(commission.clue.zh.length > 8 && commission.clue.en.length > 8, '线索不应为空');
    assert.ok(commission.reward > 0);
    seen.add(commission.targetId);
    visited.add(commission.targetId);
  }
  assert.ok(seen.size > 20, `抽样覆盖 ${seen.size}`);
});

test('委托优先指向未点亮的实体，并且不会重复刚换掉的目标', () => {
  const visited = new Set(ENTITIES.map((entity) => entity.id));
  const first = drawCommission(visited, new Set(), () => 0);
  assert.ok(first);
  const excluded = new Set([first.targetId]);
  for (let index = 0; index < 40; index += 1) {
    const next = drawCommission(visited, excluded, () => index / 40);
    assert.ok(next);
    assert.ok(!excluded.has(next.targetId), '不应抽到已排除的目标');
  }
});

test('线索会遮住答案本身的名字', () => {
  const commission = drawCommission(new Set(), new Set(), () => 0.31);
  assert.ok(commission);
  const entity = ENTITY_BY_ID[commission.targetId];
  const plainName = entity.label.zh;
  // 名字超过两个字才会被遮蔽（单字名保留原样，避免线索失去意义）。
  if (plainName.length > 1) {
    assert.ok(!commission.clue.zh.includes(plainName), `线索泄露了「${plainName}」`);
  }
});

test('认错判定：只有同类别的错误实体才算答错', () => {
  const commission = drawCommission(new Set(), new Set(), () => 0.5);
  assert.ok(commission);
  const answer = ENTITY_BY_ID[commission.targetId];
  assert.equal(isWrongAnswer(commission, answer), false);
  const sameCategory = ENTITIES.find((entity) => entity.id !== answer.id && categoryOfPanel(entity.panel)?.zh === commission.category.zh);
  const otherCategory = ENTITIES.find((entity) => categoryOfPanel(entity.panel)?.zh !== commission.category.zh);
  if (sameCategory) assert.equal(isWrongAnswer(commission, sameCategory), true);
  if (otherCategory) assert.equal(isWrongAnswer(commission, otherCategory), false);
});

test('升级表：价格递增、依赖存在、不可购买时给出理由', () => {
  assert.equal(UPGRADES.length, 6);
  for (const upgrade of UPGRADES) {
    assert.ok(upgrade.cost > 0);
    if (upgrade.requires) assert.ok(UPGRADE_BY_ID[upgrade.requires], `${upgrade.id} 依赖不存在`);
  }
  const owned = new Set();
  assert.equal(upgradeBlocker(owned, 0, UPGRADE_BY_ID.dash)?.zh.includes('还差'), true);
  assert.equal(upgradeBlocker(owned, 999, UPGRADE_BY_ID.glide)?.zh.includes('二段跳'), true);
  owned.add('doubleJump');
  assert.equal(upgradeBlocker(owned, 999, UPGRADE_BY_ID.glide), null);
  owned.add('glide');
  assert.equal(upgradeBlocker(owned, 999, UPGRADE_BY_ID.glide)?.zh, '已拥有');
});

test('难度：休闲不扣星尘，标准与硬核的流星时限更短', () => {
  assert.deepEqual(DIFFICULTIES.map((item) => item.id), ['relaxed', 'standard', 'hard']);
  assert.ok(PLAY_CONFIG.difficultyScale.relaxed > PLAY_CONFIG.difficultyScale.standard);
  assert.ok(PLAY_CONFIG.difficultyScale.standard > PLAY_CONFIG.difficultyScale.hard);
  assert.ok(PLAY_CONFIG.meteorLifetime.relaxed > PLAY_CONFIG.meteorLifetime.standard);
  assert.ok(PLAY_CONFIG.meteorLifetime.standard > PLAY_CONFIG.meteorLifetime.hard);
  assert.ok(PLAY_CONFIG.hardPenalty > 0);
});

test('存档：v3/v4 存档可以升级，非法版本被拒绝，数值被夹紧', () => {
  const legacy = validateSave({
    version: 3, playerX: 12, playerZ: -8, yaw: 1, visited: [ENTITIES[0].id, 'nope'], favorites: [], elapsed: 42,
  });
  assert.ok(legacy);
  assert.equal(legacy.version, 5);
  assert.deepEqual(legacy.visited, [ENTITIES[0].id]);
  assert.equal(legacy.stardust, 0);
  assert.equal(legacy.difficulty, 'standard');
  assert.deepEqual(legacy.trialRecords, {});
  assert.deepEqual(legacy.achievements, []);

  const v4 = validateSave({ version: 4, visited: [], favorites: [], elapsed: 5 });
  assert.ok(v4);
  assert.equal(v4.version, 5);

  assert.equal(validateSave({ version: 2 }), null);
  assert.equal(validateSave(null), null);

  const rich = validateSave({ ...defaultSave(), stardust: -5, shards: [SHARDS[0].id, 'ghost'], upgrades: ['glide', 'dash'] });
  assert.ok(rich);
  assert.equal(rich.stardust, 0);
  assert.deepEqual(rich.shards, [SHARDS[0].id]);
  // glide 依赖 doubleJump，缺依赖时必须被丢掉，否则工坊会卡死。
  assert.deepEqual(rich.upgrades, ['dash']);

  const bounded = validateSave({ ...defaultSave(), playerX: 9999, elapsed: -3 });
  assert.ok(bounded);
  assert.ok(bounded.playerX <= WORLD_CONFIG.worldRadius);
  assert.equal(bounded.elapsed, 0);
});

test('存档：赛道成绩与成就只保留真实条目，奖牌与时间一致', () => {
  const course = TRIAL_COURSES[0];
  const saved = validateSave({
    ...defaultSave(),
    trialRecords: {
      [course.id]: { time: course.par.gold - 1, medal: 'bronze' },
      'not-a-course': { time: 10, medal: 'gold' },
      [TRIAL_COURSES[1].id]: { time: -4, medal: 'gold' },
    },
    achievements: ['first-light', 'not-real', 'flow'],
  });
  assert.ok(saved);
  assert.deepEqual(Object.keys(saved.trialRecords), [course.id]);
  // 存档里写错的奖牌会被重新按时间算出来。
  assert.equal(saved.trialRecords[course.id].medal, 'gold');
  assert.deepEqual(saved.achievements, ['first-light', 'flow']);
});

test('心流：行动加值、倍率随流量上升、空闲超过宽限才衰减', () => {
  assert.equal(flowAfterAction(0, 'visit'), FLOW_GAIN.visit);
  assert.equal(flowAfterAction(FLOW_MAX, 'meteor'), FLOW_MAX);
  assert.equal(flowAfterAction(0, 'shard'), FLOW_GAIN.shard);
  assert.equal(flowMultiplier(0), 1);
  assert.equal(flowMultiplier(FLOW_MAX), 1.5);
  assert.equal(flowMultiplier(-20), 1);
  assert.equal(flowMultiplier(FLOW_MAX * 3), 1.5);
  assert.ok(flowMultiplier(50) > flowMultiplier(10));

  // 宽限期内不掉，超过宽限才开始掉。
  assert.equal(flowAfterIdle(80, FLOW_GRACE.standard - 1, 1, 'standard'), 80);
  const after = flowAfterIdle(80, FLOW_GRACE.standard + 2, 1, 'standard');
  assert.ok(after < 80 && after >= 80 - FLOW_DECAY.standard * 3);
  assert.equal(flowAfterIdle(0, 999, 1, 'hard'), 0);
  // 低难度衰减更慢。
  assert.ok(flowAfterIdle(80, 12, 1, 'relaxed') >= flowAfterIdle(80, 12, 1, 'hard'));
  assert.equal(flowTier(0), 0);
  assert.equal(flowTier(FLOW_MAX), 3);
});

test('赛道：检查点避开实体与平台，三条赛道都有可拿的奖牌线', () => {
  assert.equal(TRIAL_COURSES.length, 3);
  for (const course of TRIAL_COURSES) {
    assert.ok(course.gates.length >= 6, `${course.id} 光门太少`);
    assert.ok(TRIAL_BY_ID[course.id] === course);
    assert.ok(course.par.gold < course.par.silver && course.par.silver < course.par.bronze);
    assert.ok(course.length > 60, `${course.id} 长度 ${course.length}`);
    for (const gate of course.gates) {
      assert.ok(Math.hypot(gate.x, gate.z) < WORLD_CONFIG.worldRadius - 4, `${course.id} 光门越界`);
      for (const entity of ENTITIES) {
        assert.ok(Math.hypot(entity.x - gate.x, entity.z - gate.z) > entity.radius + 1, `${course.id} 光门压在 ${entity.id} 上`);
      }
      if (!gate.air && !gate.platform) {
        for (const platform of PLATFORMS) {
          const gap = Math.hypot(platform.x - gate.x, platform.z - gate.z);
          assert.ok(gap > platform.radius, `${course.id} 地面光门与平台 ${platform.id} 重叠`);
        }
      } else if (gate.platform) {
        const platform = PLATFORMS.find((item) => item.id === gate.platform);
        assert.ok(platform, `${course.id} 光门指向不存在的平台`);
        assert.equal(gate.y, PHYSICS_CONFIG.groundY + platform.height);
      }
    }
    // 站在光门正中一定算通过，差得远一定不算。
    const first = course.gates[0];
    assert.equal(gateReached(first, first.x, first.y, first.z), true);
    assert.equal(gateReached(first, first.x + first.radius + 2, first.y, first.z), false);
  }
});

test('赛道：奖牌按时间判定，升级不足时给出原因', () => {
  const course = TRIAL_COURSES[0];
  assert.equal(medalForTime(course, course.par.gold), 'gold');
  assert.equal(medalForTime(course, course.par.silver), 'silver');
  assert.equal(medalForTime(course, course.par.bronze), 'bronze');
  assert.equal(medalForTime(course, course.par.bronze + 5), 'none');
  assert.ok(medalRank('gold') > medalRank('silver'));
  assert.ok(medalRank('bronze') > medalRank('none'));

  const summit = TRIAL_BY_ID['summit-glide'];
  assert.ok(trialBlocker(summit, new Set())?.zh.includes('二段跳'));
  assert.equal(trialBlocker(summit, new Set(['doubleJump', 'glide'])), null);
  assert.equal(trialBlocker(course, new Set()), null);
});

test('成就：定义完整、进度可算、达成后才解锁', () => {
  assert.ok(ACHIEVEMENTS.length >= 20, `成就数 ${ACHIEVEMENTS.length}`);
  assert.equal(new Set(ACHIEVEMENTS.map((item) => item.id)).size, ACHIEVEMENTS.length);
  const empty = {
    visited: 0, shards: 0, solved: 0, bestStreak: 0, meteors: 0, zonesCompleted: 0, upgrades: 0, elapsed: 0,
    peakHeight: 0, glideSeconds: 0, peakFlow: 0, medals: {}, favorites: 0, airSeconds: 0,
  };
  assert.deepEqual(newlyUnlocked(empty, new Set()), []);
  for (const item of ACHIEVEMENTS) {
    assert.ok(item.reward > 0, `${item.id} 没有奖励`);
    assert.ok(item.target > 0, `${item.id} 目标无效`);
    assert.equal(item.progress(empty), 0, `${item.id} 空进度应为 0`);
    assert.equal(achievementRatio(item, empty), 0);
  }

  const rich = { ...empty, visited: TOTAL_ENTITIES, shards: TOTAL_SHARDS, solved: 40, bestStreak: 9, meteors: 12, zonesCompleted: 8, upgrades: UPGRADES.length, elapsed: 4000, peakHeight: 14, glideSeconds: 200, peakFlow: FLOW_MAX, medals: { 'rim-run': 'gold', 'star-cross': 'gold', 'summit-glide': 'gold' }, favorites: 9, airSeconds: 30 };
  const unlocked = newlyUnlocked(rich, new Set());
  assert.equal(unlocked.length, ACHIEVEMENTS.length);
  for (const item of ACHIEVEMENTS) assert.equal(achievementRatio(item, rich), 1);
  // 已解锁的不会重复发放。
  assert.deepEqual(newlyUnlocked(rich, new Set(unlocked.map((item) => item.id))), []);

  const partial = { ...empty, visited: 25 };
  const first = newlyUnlocked(partial, new Set()).map((item) => item.id);
  assert.ok(first.includes('first-light') && first.includes('wanderer'));
  assert.ok(!first.includes('whole-site'));
});

test('每个开放世界独立管理精灵几何体，释放时不影响其他实例或 Three 默认几何体', async () => {
  const { OpenWorldScene } = await import('../src/game/openWorld/world.ts');
  const THREE = await import('three');
  const makeWorld = () => Object.assign(Object.create(OpenWorldScene.prototype), { geometries: new Set() });
  const a = makeWorld(), b = makeWorld();
  const mat = new THREE.SpriteMaterial();
  const quad = a.makeSprite(mat).geometry;
  assert.equal(quad, a.makeSprite(mat).geometry);
  assert.notEqual(quad, new THREE.Sprite(mat).geometry);
  assert.notEqual(quad, b.makeSprite(mat).geometry);
  assert.equal(a.geometries.size, 1);
  let releases = 0;
  quad.addEventListener('dispose', () => releases++);
  for (const geometry of b.geometries) geometry.dispose();
  assert.equal(releases, 0);
  for (const geometry of a.geometries) geometry.dispose();
  assert.equal(releases, 1);
  mat.dispose();
});
