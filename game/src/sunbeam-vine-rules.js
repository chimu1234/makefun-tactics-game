// Sproutfall Tactics — core rules: the moving sunbeam, grow-your-own
// vine walls, BFS movement, deterministic damage. No hidden RNG anywhere:
// the forecast panel and the resolved hit always agree.
"use strict";
let S = null; // game state
const key = (x,y) => x + "," + y;
const inB = (x,y) => x >= 0 && y >= 0 && x < W && y < H;
const dist = (a,b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y);
function terrainAt(x,y){ return S.terrain[y][x]; }
function unitAt(x,y){ return S.units.find(u => u.hp > 0 && u.x === x && u.y === y); }
function isBloom(x,y){ return S.bloom.x === x && S.bloom.y === y; }
function passable(x,y,unit){
  if (!inB(x,y) || isBloom(x,y)) return false;
  const t = terrainAt(x,y);
  if (t === "P") return false;
  if (t === "V" && !(unit && unit.flying)) return false;
  const u = unitAt(x,y);
  return !u || u === unit;
}
function moveCost(x,y,unit){
  if (unit && unit.flying) return 1;
  return terrainAt(x,y) === "~" ? 2 : 1; // water channel slows
}
// BFS reachable tiles with remaining move points, plus a path map.
function reachable(unit){
  const seen = new Map([[key(unit.x,unit.y), {x:unit.x, y:unit.y, cost:0, prev:null}]]);
  const q = [seen.get(key(unit.x,unit.y))];
  while (q.length){
    const cur = q.shift();
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx = cur.x+dx, ny = cur.y+dy, c = cur.cost + (inB(nx,ny) ? moveCost(nx,ny,unit) : 99);
      if (c > unit.move || seen.has(key(nx,ny)) || !passable(nx,ny,unit)) continue;
      const node = {x:nx, y:ny, cost:c, prev:cur};
      seen.set(key(nx,ny), node); q.push(node);
    }
  }
  return seen;
}
function pathTo(unit, tx, ty){
  const seen = reachable(unit); let n = seen.get(key(tx,ty));
  if (!n) return null;
  const path = [];
  while (n){ path.unshift({x:n.x, y:n.y}); n = n.prev; }
  return path;
}
function inSun(x){ return x === S.sun || x === S.sun + 1; }
// Deterministic damage: base + Pollinated + Wet, minus armor and thorn cover.
function forecastDamage(attacker, target, base){
  let d = base ?? attacker.dmg;
  if (attacker.pollinated) d += 1;
  if (target.wet) d += 1;
  if (target.armor) d -= target.armor;
  if (terrainAt(target.x, target.y) === "T") d -= 1;
  return Math.max(1, d);
}
function dealDamage(target, amount, source){
  target.hp -= amount;
  fxDamage(target.x, target.y, "-" + amount, "");
  fxHit(target); sfx("hit");
  log(`<b>${source}</b> hits ${target.name} for ${amount}${target.hp <= 0 ? " — KO!" : ""}.`);
  if (target.hp <= 0){ fxLeaves(target.x, target.y); sfx("ko"); }
}
function startMission(idx, difficulty){
  const m = MISSIONS[idx];
  S = {mission: idx, difficulty: difficulty || (S && S.difficulty) || "cozy",
    round: 1, phase: "player", sun: m.sun, sunDir: 1, sel: null, mode: "move",
    terrain: m.map.map(r => r.split("")), vineHp: {}, sprouts: [],
    bloom: {x: m.bloom[0], y: m.bloom[1], hp: m.bloomHp, maxHp: m.bloomHp, name: "Mother Bloom"},
    units: [], over: false, undo: null, cursor: {x:1, y:3}};
  HEROES.forEach((h,i) => S.units.push({...h, kind:"hero", x:m.heroes[i][0], y:m.heroes[i][1],
    maxHp:h.hp, charge:1, moved:false, acted:false, wet:false, pollinated:false}));
  m.pests.forEach(([type,x,y]) => {
    const p = PESTS[type], bonus = S.difficulty === "thorny" ? 1 : 0;
    S.units.push({...p, type, kind:"pest", x, y, hp:p.hp+bonus, maxHp:p.hp+bonus,
      moved:false, acted:false, wet:false, pollinated:false});
  });
  if (S.difficulty === "thorny"){
    const p = PESTS.aphid;
    S.units.push({...p, type:"aphid", kind:"pest", x:8, y:6, hp:p.hp+1, maxHp:p.hp+1,
      moved:false, acted:false, wet:false, pollinated:false});
  }
  computeIntents(); logLines.length = 0;
  log(`<b>${m.name}</b> — ${m.teach}`);
  render(); toast("ROUND 1");
}
// Round start: sunbeam shifts, sprouts become vine walls, sun effects land.
function beginRound(){
  S.round++;
  S.sun += S.sunDir;
  if (S.sun > W-2){ S.sun = W-2; S.sunDir = -1; }
  if (S.sun < 0){ S.sun = 0; S.sunDir = 1; }
  // A sprout under a standing unit waits a round instead of growing a
  // vine wall around (and trapping) whoever is on the tile.
  const waiting = [];
  for (const s of S.sprouts){
    if (unitAt(s.x, s.y)) waiting.push(s);
    else { S.terrain[s.y][s.x] = "V"; S.vineHp[key(s.x,s.y)] = 3; }
  }
  if (waiting.length < S.sprouts.length) log("Sprouts grew into <b>vine walls</b>.");
  S.sprouts = waiting;
  for (const u of S.units){
    if (u.hp <= 0) continue;
    u.moved = u.acted = false; u.wet = false;
    if (inSun(u.x)){
      if (u.kind === "hero"){
        u.charge = Math.min(3, u.charge + 1);
        if (u.hp < u.maxHp){ u.hp++; fxDamage(u.x,u.y,"+1 ☀","sun"); }
        log(`☀ ${u.name} charges in the sunbeam (charge ${u.charge}).`);
      } else {
        u.hp -= 1; fxDamage(u.x,u.y,"-1 ☀","sun");
        log(`☀ ${u.name} scorches in the sunbeam.`);
        if (u.hp <= 0) fxLeaves(u.x,u.y);
      }
    }
  }
  const queen = S.units.find(u => u.type === "queen" && u.hp > 0);
  if (queen){
    const spot = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => [queen.x+dx, queen.y+dy])
      .find(([x,y]) => passable(x,y,null));
    if (spot){ const p = PESTS.aphid;
      S.units.push({...p, type:"aphid", kind:"pest", x:spot[0], y:spot[1], hp:p.hp, maxHp:p.hp,
        moved:false, acted:false, wet:false, pollinated:false});
      log("♛ The Queen spawns an aphid!"); }
  }
  S.phase = "player"; S.sel = null; S.mode = "move"; S.undo = null;
  computeIntents(); render(); toast("ROUND " + S.round); sfx("round");
  checkEnd();
}
function checkEnd(){
  if (S.over) return true;
  const pests = S.units.filter(u => u.kind === "pest" && u.hp > 0);
  const heroes = S.units.filter(u => u.kind === "hero" && u.hp > 0);
  const m = MISSIONS[S.mission];
  let result = null;
  if (S.bloom.hp <= 0) result = "The Mother Bloom was eaten…";
  else if (!heroes.length) result = "Every gardener is down…";
  else if (!pests.length) result = "win";
  else if (m.obj === "protect" && S.round > m.rounds) result = "win";
  if (!result) return false;
  S.over = true;
  if (result === "win"){
    const stars = 1 + (heroes.length >= 3 ? 1 : 0) + (S.bloom.hp >= S.bloom.maxHp - 3 ? 1 : 0);
    saveStars(S.mission, stars); sfx("win"); showVictory(stars, heroes.length);
  } else { sfx("lose"); showDefeat(result); }
  render();
  return true;
}
function saveStars(idx, stars){
  try{
    const all = JSON.parse(localStorage.getItem("sproutfall-stars") || "{}");
    all[idx] = Math.max(all[idx] || 0, stars);
    localStorage.setItem("sproutfall-stars", JSON.stringify(all));
  }catch(e){}
}
function loadStars(){
  try{ return JSON.parse(localStorage.getItem("sproutfall-stars") || "{}"); }catch(e){ return {}; }
}
