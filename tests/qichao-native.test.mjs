import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guard } from '../scripts/qichao/guard.mjs';
import { editions } from '../public/qichao/editions.js';
import { volumes, focus, table } from '../public/qichao/placements.js';
import { match } from '../public/qichao/chess-logic.js';

test('world assets are self-contained and each commissioned book has a local body', () => {
  guard('public/qichao');
  const placed = new Set(volumes.map(book => book.id));
  assert.equal(placed.size, volumes.length);
  for (const [id, meta] of Object.entries(editions)) {
    assert(placed.has(id));
    const body = JSON.parse(readFileSync('public/qichao/' + meta.file, 'utf8'));
    assert(body.zh.length > 0);
    assert(body.zh.every(ch => ch.title && ch.content));
  }
});

test('a closed frontage and a missing volume cannot become an interaction', () => {
  for (const z of [-6.1, 0, 6.1]) {
    assert.equal(focus(editions, { x: -58.9, z, y: 1.6, yaw: 0 }), undefined);
  }
  const reader = { x: -58.9, z: -7.74, y: 1.6, yaw: -Math.PI / 2 };
  assert.equal(focus({}, reader), undefined);
  assert.equal(focus(editions, { ...reader, z: 7.8, yaw: Math.PI }), table);
});

test('the shipped chess engine can play and undo a turn without a page', () => {
  const state = () => match.getState();
  state().startGame();
  const start = structuredClone(state().gameState.board);
  state().selectCell({ row: 8, col: 1 });
  state().selectCell({ row: 7, col: 1 });
  assert.equal(state().gameState.currentPlayer, 'black');
  assert.equal(state().gameState.board[7][1].type, 'P');
  state().undoLastMove();
  assert.deepEqual(state().gameState.board, start);
});

test('pavilion: physical scale, civic furniture and the clear radius around the poster', async () => {
  const { human, chess } = await import('../public/qichao/dimensions.js');
  const { body, stair, seats, windowPoint, floorAreas } = await import('../public/qichao/pavilion-plan.js');
  const { free } = await import('../public/qichao/routes.js');
  const { batches } = await import('../public/qichao/world.js');
  const { total } = floorAreas();
  assert(total > 14500 && total < 15500);
  assert(Math.abs(human.desk - human.seat - .30) < .02);
  assert(chess.depth - chess.frameCells * chess.cell >= .16);
  assert(chess.width > chess.depth && chess.seatDistance > chess.depth / 2);
  assert(Math.abs(body.rise / stair.steps - .17) < .01);
  assert(stair.run / stair.steps > .3);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.equal(dist(seats.screen, seats.bean), 2.5);
  assert(dist(seats.screen, seats.album) < 5);
  const { x, z } = volumes.find(a => a.id === 'mia-world');
  assert.deepEqual(windowPoint(seats.shelf), [x, z]);
  for (let i = 0; i <= 12; i++) {
    for (let j = 0; j < 24; j++) {
      const ang = j * Math.PI / 12;
      assert(free(body.east + .25 * i * Math.sin(ang), .25 * i * Math.cos(ang)));
    }
  }
  let bytes = 0;
  for (const b of batches) {
    assert.equal(b.p.length, b.n.length, b.name);
    assert.equal(b.c.length * 3, b.p.length * 4, b.name);
    if (b.name.startsWith('Pavilion /')) {
      assert(b.p.every(Number.isFinite) && b.n.every(Number.isFinite), b.name);
      assert(b.i.every(i => i * 3 < b.p.length), b.name);
    }
    bytes += b.c.length;
  }
  assert.equal(readFileSync('public/qichao/lit.bin').length, bytes);
});

test('pavilion: approach, landings, both stairs, balconies and the headroom below', async () => {
  const { body, stair, flights, floorAt } = await import('../public/qichao/pavilion-plan.js');
  const { free, stops, nearest } = await import('../public/qichao/routes.js');
  const walk = (x, z, foot = 0) => (tx, tz) => {
    const steps = Math.ceil(Math.hypot(tx - x, tz - z) / .092);
    const dx = (tx - x) / steps, dz = (tz - z) / steps;
    for (let i = 0; i < steps; i++) {
      x += dx;
      z += dz;
      assert(free(x, z, false, foot), 'blocked at ' + [x, z, foot]);
      const next = floorAt(x, z, foot);
      assert(next !== null && Math.abs(foot - next) < .09, 'jump at ' + [x, z]);
      foot = next;
    }
    return foot;
  };
  const cross = walk(4.5, 0);
  assert.equal(cross(body.east + 8, 0), 0);
  assert.equal(cross(4.5, 0), 0);
  for (let i of [1, 5, 7, 8, 9]) {
    const [, x, z, yaw] = stops[i];
    assert(free(x, z));
    if (i === 9) assert.equal(focus(editions, { x, z, yaw, y: 1.6 })?.id, 'mia-world');
    else assert.equal(nearest(x, z, false), i);
    assert.equal(nearest(x, z, false, body.rise), -1);
  }
  for (const { start, dir, side } of flights) {
    const z = side * stair.offset, first = start + dir * 13, last = start + dir * 28;
    const climb = walk(start - dir, z);
    for (const [x, n] of [[first, 1], [last, 2], [first, 1]]) {
      assert.equal(climb(x, z), n * body.rise);
      assert.equal(climb(x, side * 10.4), n * body.rise);
      assert.equal(climb(x, z), n * body.rise);
      assert(!free(x, side * 4, false, n * body.rise));
    }
    assert.equal(climb(start - dir, z), 0);
    assert.equal(walk(last, 0)(last, z), 0);
    assert(!free(start + 6 * dir, z));
  }
  assert(!free(122, 0, false, body.rise));
  assert(!free(132, 10));
  assert(!free(93, 22, false, 22));
  assert(!free(32, 3));
  for (const [x,z] of [[0,-28],[0,23.99],[11.76,24],[11.76,76],[-58.9,7.78],[-58.9,-7.84]]) {
    assert(free(x, z), 'existing approach ' + [x, z]);
  }
});

test('Huilan Bay: footprint contracts, historic entrances and through walking lines', async () => {
  const { walk, parcels, inland, nodes } = await import('../public/qichao/bay-plan.js');
  const { free } = await import('../public/qichao/routes.js');
  const area = p => p.buildings.reduce((n, [, , , w, d, levels]) => n + w * d * levels, 0);
  assert.equal(area(parcels.school), 8640);
  assert.equal(area(parcels.office) + area(parcels.wharf), 15504);
  assert.equal(walk.length, 80);
  for (const { a, b, points } of walk) {
    assert.deepEqual(nodes[a], points[0]);
    assert.deepEqual(nodes[b], points.at(-1));
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [X, Z] = points[i];
      const steps = Math.ceil(Math.hypot(X - x, Z - z) / 0.052);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const u = x + t * (X - x), v = z + t * (Z - z);
        assert(free(u, v), a + ' to ' + b + ' blocked at ' + [u, v]);
      }
    }
  }
  assert.equal(inland(-246, 388), '德澜思拓 · 联合阅图室');
  assert(!free(-158, 482), 'working yard');
  assert(free(22.65,423), 'public viewing platform');
  assert(!free(22.65,431), 'water between pier and freight apron');
  assert(!free(-91,419), 'north of the pier');
  assert(!free(-140.79, 20), 'rail fence');
  assert(!free(-36, 312), 'water');
  assert(!free(-427, -366), 'tree trunk');
  assert(!free(-243, 392.5), 'relief table');
  assert(free(-650, -139), 'apartment entrance');
  assert(free(-653, -143), 'study');
});

test('Huilan Bay: run real route segments, guidance starts at feet, no jumping or detours via a portal', async () => {
  const { nodes } = await import('../public/qichao/bay-plan.js');
  const { fromHere, targets, advance, distanceLeft } = await import('../public/qichao/promenade.js');
  for (const [a, b] of [['home','paperwork'], ['school','data'], ['data','home'], ['glass','command'], ['command','lookout'], ['paperwork','glass'], ['elevator','home'], ['west','glass'], ['small','north'], ['lookout','relief'], ['living','orrery'], ['orrery','elevator']]) {
    const [x,z] = nodes[a], state = {x,z,yaw:0,pitch:0};
    const itinerary = fromHere(x,z,b);
    assert.deepEqual(itinerary[0],[x,z]);
    assert.deepEqual(itinerary.at(-1),nodes[b]);
    const trip=itinerary.slice(1);
    const n=distanceLeft(state,trip);
    let steps=0;
    while (trip.length) {
      const {x:u,z:v}=state;
      assert(advance(state,trip,.085), a+' → '+b);
      assert(Math.hypot(state.x-u,state.z-v)<.392);
      assert(++steps<10000);
    }
    assert(Math.abs(n-steps*4.6*.085)<.4);
    assert(Math.hypot(state.x-nodes[b][0],state.z-nodes[b][1])<.001);
  }
  const {apparatus}=await import('../public/qichao/promenade.js');
  for (const [,to] of targets) {
    assert(fromHere(-420.65,-323,to)?.length);
    const expected={orrery:'dial',relief:'contour',lookout:'scope',elevator:'lift'}[to];
    if(expected){
      const [x,z]=nodes[to];
      assert.equal(apparatus({x,z})?.[0],expected);
    }
  }
});

test('Huilan Bay: resident travel, physical controls, observation lift and sixth-floor bounds', async () => {
  const { free } = await import('../public/qichao/routes.js');
  const { residents } = await import('../public/qichao/residents.js');
  const { apparatus, operate, motors, officeRide, skyOffice } = await import('../public/qichao/promenade.js');
  const { liftX, liftZ, upper } = await import('../public/qichao/dockyard.js');
  assert.equal(residents.length, 8);
  for (const { at, meta } of residents) {
    let a=at(0), travelled=0;
    for(let i=1;i<5000;i++){
      const b=at(i*.43);
      const d=Math.hypot(b.x-a.x,b.z-a.z);
      assert(d<=meta[6]*.43+.0001, meta[0]);
      assert(free(b.x,b.z),meta[0]+' at '+[b.x,b.z]);
      travelled+=d;a=b;
    }
    assert(travelled>50);
  }
  const s={x:liftX,z:liftZ};
  assert(free(s.x,s.z));
  for(const stop of [upper,0]){
    assert.equal(apparatus(s)[0],'lift');
    const ride=operate(s,'lift');
    for(let i=0;i<60;i++)officeRide(s,ride,.1);
    assert(Math.abs(stop-s.officeLift)<.00001);
  }
  assert(skyOffice(liftX,liftZ));
  assert(skyOffice(-304,349));
  assert(!skyOffice(-306,344));
  assert(!skyOffice(-292,354));
  assert(!skyOffice(-300,366));
  for(const [x,z,id] of [[-243,390,'contour'],[-647,-140,'globe'],[-411,-361,'dial']]){
    assert(free(x,z));Object.assign(s,{x,z});
    assert.equal(apparatus(s)[0],id);
    operate(s,id);motors(s,.09);
  }
  assert(s.soundings>0&&s.globe>0&&s.dial>0);
});

test('Huilan Bay: names follow the registry, identities and authored routes survive a rename', async () => {
  const { residentNames } = await import('../public/qichao/resident-names.js');
  const { activityAreas } = await import('../public/qichao/placements.js');
  const { residents, stageResidents } = await import('../public/qichao/residents.js');
  const actors = residents.filter(r => r.id.startsWith('character:'));
  assert.deepEqual(actors.map(r => r.id).sort(), Object.keys(activityAreas).sort());
  for (const actor of actors) assert.equal(actor.meta[0], residentNames[actor.id]);
  const updated = { ...residentNames, 'character:mia':'改名测试', 'character:unknown':'待建设' };
  delete updated['character:mowen'];
  const cast = stageResidents(updated);
  const person = cast.find(r => r.id === 'character:mia');
  assert.equal(person.meta[0], '改名测试');
  assert.deepEqual(person.at(52.1), actors.find(r => r.id === person.id).at(52.1));
  assert(!cast.some(r => ['character:mowen','character:unknown'].includes(r.id)));
});


test('the physical folio uses the complete current original and the actual separately supplied English translation', async () => {
  const { parseTextStory } = await import('../src/content/textStory.ts');
  const { stories } = await import('../src/data/stories.ts');
  const { storiesEn } = await import('../src/data/stories.en.ts');
  const id='little-girl-in-giant-country', zh=stories.find(s=>s.id===id), en=storiesEn.find(s=>s.id===id);
  const entries=(path)=>parseTextStory(readFileSync('public'+path,'utf8')).flatMap(p=>p.chapters.map(ch=>({...ch,part:p.title})));
  const body=JSON.parse(readFileSync('public/qichao/'+editions[id].file,'utf8'));
  assert.deepEqual(body.zh,entries(zh.contentSource));
  assert.deepEqual(body.en,entries(en.contentSource.replace(/(?<!\.en)\.txt$/,'.en.txt')));
  assert.equal(body.zh.length,zh.chapterCount);assert.equal(body.en.length,en.chapterCount);
  assert(body.zh.some(ch=>ch.part.startsWith('第二卷')&&ch.title.startsWith('第一章')));
  assert(body.zh.some(ch=>ch.part.startsWith('第三卷')&&ch.title.startsWith('第一章')));
  const view=readFileSync('public/qichao/bindery.js','utf8');
  assert.match(view,/folioDirectory/);assert.match(view,/optgroup/);assert.match(view,/data\[lang\]\.entries/);
  const reader=readFileSync('src/components/TextStoryReader.tsx','utf8');
  assert.match(reader,/data-translation-coverage/);assert.match(reader,/openChineseOriginal\(true\)/);
});
