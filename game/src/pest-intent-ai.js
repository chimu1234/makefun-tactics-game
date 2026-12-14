// Sproutfall Tactics — pest intent AI. Every pest telegraphs its plan with
// a red ! before it acts: score = kill > Mother Bloom > lowest HP > nearest.
// BFS pathing respects vine walls (moths fly over), pots and the Bloom.
"use strict";
function pestTargets(pest){
  const heroes = S.units.filter(u => u.kind === "hero" && u.hp > 0);
  const scored = heroes.map(h => ({unit:h, x:h.x, y:h.y, name:h.name,
    score: (forecastDamage(pest,h) >= h.hp ? 100 : 0) + (20 - h.hp) - dist(pest,h)}));
  scored.push({unit:null, x:S.bloom.x, y:S.bloom.y, name:"Mother Bloom",
    score: 55 - dist(pest, S.bloom)}); // pests hunger for the Bloom
  return scored.sort((a,b) => b.score - a.score);
}
function computeIntents(){
  for (const u of S.units){
    if (u.kind !== "pest" || u.hp <= 0) continue;
    const t = pestTargets(u)[0];
    u.intent = t; // {x,y,name} shown as red ! on the pest + marker on target
  }
}
const sleep = ms => new Promise(r => setTimeout(r, window.__fast ? 0 : ms));
async function enemyPhase(){
  if (S.over || S.phase !== "player") return;
  S.phase = "enemy"; S.sel = null; render(); toast("PEST TURN");
  await sleep(650);
  for (const pest of S.units.filter(u => u.kind === "pest")){
    if (pest.hp <= 0 || S.over) continue;
    computeIntents();
    const target = pest.intent;
    // Walk toward the telegraphed target: best reachable tile by distance,
    // preferring shade (the sunbeam scorches) when distances tie.
    const reach = reachable(pest);
    let best = null;
    for (const node of reach.values()){
      const d = Math.abs(node.x-target.x) + Math.abs(node.y-target.y);
      const score = d * 10 + (inSun(node.x) ? 3 : 0) + node.cost * 0.1;
      if (!best || score < best.score) best = {...node, score};
    }
    if (best && (best.x !== pest.x || best.y !== pest.y)){
      pest.x = best.x; pest.y = best.y; sfx("step"); render(); await sleep(420);
    }
    // Attack: telegraphed target if in range, else any hero / the Bloom in range,
    // else chew through a vine wall blocking the way.
    const inRange = (x,y) => Math.abs(pest.x-x) + Math.abs(pest.y-y) <= pest.range;
    let victim = null;
    if (target.unit && target.unit.hp > 0 && inRange(target.x,target.y)) victim = target.unit;
    else victim = S.units.find(u => u.kind === "hero" && u.hp > 0 && inRange(u.x,u.y)) || null;
    if (victim){
      dealDamage(victim, forecastDamage(pest, victim), pest.name);
      if (pest.slime) victim.wet = true;
      render(); await sleep(480);
    } else if (inRange(S.bloom.x, S.bloom.y)){
      const d = pest.dmg; S.bloom.hp -= d;
      fxDamage(S.bloom.x, S.bloom.y, "-" + d, ""); sfx("hit");
      log(`<b>${pest.name}</b> bites the Mother Bloom for ${d} (Bloom ${Math.max(0,S.bloom.hp)} HP).`);
      render(); await sleep(480);
    } else {
      const wall = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => [pest.x+dx, pest.y+dy])
        .find(([x,y]) => inB(x,y) && terrainAt(x,y) === "V");
      if (wall && !pest.flying){
        const k = key(wall[0], wall[1]);
        S.vineHp[k] = (S.vineHp[k] || 3) - pest.dmg;
        fxDamage(wall[0], wall[1], "-" + pest.dmg, ""); sfx("hit");
        log(`<b>${pest.name}</b> chews a vine wall (${Math.max(0,S.vineHp[k])} HP left).`);
        if (S.vineHp[k] <= 0){ S.terrain[wall[1]][wall[0]] = "."; log("The vine wall falls!"); }
        render(); await sleep(420);
      }
    }
    if (checkEnd()) return;
  }
  beginRound();
}
