// Sproutfall Tactics — board rendering, forecast-KO panel, input, sound,
// particles, mission select / victory screens, and a greedy auto-player
// used to playtest every mission headlessly.
"use strict";
const $ = id => document.getElementById(id);
const TILE_W = 92, TILE_H = 640 / 7;
let soundOn = true, audioCtx = null;
function sfx(kind){
  if (!soundOn) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = {step:[330,.06], hit:[160,.12], ko:[520,.25], round:[660,.18],
      win:[784,.4], lose:[196,.5], water:[440,.2], skill:[880,.22], select:[550,.05]};
    const [freq, dur] = notes[kind] || notes.select;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = kind === "hit" ? "sawtooth" : "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
    if (kind === "win") setTimeout(() => sfx("round"), 180);
  }catch(e){}
}
const logLines = [];
function log(html){ logLines.unshift(html); if (logLines.length > 9) logLines.pop();
  const el = $("logLines"); if (el) el.innerHTML = logLines.join("<br>"); }
let toastTimer = null;
function toast(text){
  const t = $("toast"); t.textContent = text; t.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add("hidden"), 1100);
}
function fxDamage(x, y, text, cls){
  const d = document.createElement("div");
  d.className = "dmg " + cls; d.textContent = text;
  d.style.left = (x*TILE_W + 18) + "px"; d.style.top = (y*TILE_H + 6) + "px";
  $("board").appendChild(d); setTimeout(() => d.remove(), 1050);
}
function fxLeaves(x, y){
  for (let i = 0; i < 12; i++){
    const l = document.createElement("div"); l.className = "leaf";
    l.style.left = (x*TILE_W + 40) + "px"; l.style.top = (y*TILE_H + 40) + "px";
    l.style.setProperty("--dx", (Math.random()*130-65) + "px");
    l.style.setProperty("--dy", (Math.random()*-90-10) + "px");
    l.style.background = ["#22c55e","#a3e635","#f59e0b"][i % 3];
    $("board").appendChild(l); setTimeout(() => l.remove(), 950);
  }
}
function fxHit(unit){
  const el = document.querySelector(`[data-unit="${unit.name}-${unit.x}-${unit.y}"]`);
  if (el){ el.classList.add("hit"); setTimeout(() => el.classList.remove("hit"), 380); }
}
const TERRAIN_CLASS = {".":"soil", "P":"pot", "T":"thorn", "~":"water", "B":"soil", "s":"sprout", "V":"vine"};
const TERRAIN_DECO = {"P":"🪴", "T":"🌵", "~":"〰", "s":"🌱", "V":"🌿"};
function attackTiles(unit){
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (Math.abs(x-unit.x) + Math.abs(y-unit.y) <= unit.range && (x !== unit.x || y !== unit.y))
      out.push({x,y});
  return out;
}
function render(){
  if (!S) return;
  const board = $("board"); board.innerHTML = "";
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
    const t = document.createElement("div");
    const terr = terrainAt(x,y);
    t.className = "tile " + TERRAIN_CLASS[terr] + ((x+y) % 2 ? " alt" : "");
    t.style.left = x*TILE_W + "px"; t.style.top = y*TILE_H + "px";
    if (TERRAIN_DECO[terr]) t.innerHTML = `<div class="deco">${TERRAIN_DECO[terr]}</div>`;
    t.onclick = () => clickTile(x,y);
    t.onmouseenter = () => hoverTile(x,y);
    board.appendChild(t);
  }
  const sun = document.createElement("div"); sun.id = "sunbeam";
  sun.style.left = S.sun*TILE_W + "px"; board.appendChild(sun);
  const arrow = document.createElement("div"); arrow.id = "sunArrow";
  arrow.textContent = "☀ SUN " + (S.sunDir > 0 ? "→" : "←");
  arrow.style.left = (S.sun*TILE_W + 48) + "px"; board.appendChild(arrow);
  // highlights
  const sel = S.sel;
  if (sel && S.phase === "player" && !S.over){
    if (S.mode === "move" && !sel.moved){
      for (const n of reachable(sel).values()) addHL(n.x, n.y, "move");
      // Strike-from-here ring on top of the blue walk zone: both ranges
      // readable at a glance before the hero commits to a move.
      for (const t of attackTiles(sel)) addHL(t.x, t.y, "atk");
    }
    if (S.mode === "atk" || S.mode === "skill")
      for (const t of attackTiles({...sel, range: S.mode === "skill" ? 3 : sel.range}))
        addHL(t.x, t.y, "atk");
    if (S.mode === "water")
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const x = sel.x+dx, y = sel.y+dy;
        if (inB(x,y) && terrainAt(x,y) === "." && !unitAt(x,y) && !isBloom(x,y)) addHL(x,y,"waterT");
      }
  }
  addHL(S.cursor.x, S.cursor.y, "cursor");
  // Mother Bloom
  const bloom = document.createElement("div"); bloom.id = "bloom";
  bloom.style.left = S.bloom.x*TILE_W + "px"; bloom.style.top = S.bloom.y*TILE_H + "px";
  bloom.innerHTML = bloomSVG() + hpBar(S.bloom.hp, S.bloom.maxHp, "BLOOM " + Math.max(0,S.bloom.hp));
  board.appendChild(bloom);
  // intent target markers
  for (const u of S.units){
    if (u.kind !== "pest" || u.hp <= 0 || !u.intent) continue;
    const m = document.createElement("div"); m.className = "hl";
    m.style.left = u.intent.x*TILE_W + "px"; m.style.top = u.intent.y*TILE_H + "px";
    m.style.boxShadow = "inset 0 0 0 3px #dc2626"; m.style.background = "#dc262622";
    board.appendChild(m);
  }
  for (const u of S.units){
    if (u.hp <= 0) continue;
    const el = document.createElement("div");
    el.className = "unit " + u.kind + (u.acted ? " done" : "") + (u === sel ? " sel" : "");
    el.dataset.unit = `${u.name}-${u.x}-${u.y}`;
    el.style.left = u.x*TILE_W + "px"; el.style.top = u.y*TILE_H + "px";
    el.innerHTML = (u.kind === "hero" ? heroSVG(u) : pestSVG(u.type)) + hpBar(u.hp, u.maxHp, u.hp)
      + (u.kind === "hero" ? `<div class="charge">SUN ${u.charge}</div>` : `<div class="intent">! ${u.dmg}</div>`);
    board.appendChild(el);
  }
  const m = MISSIONS[S.mission];
  $("roundBanner").textContent = "ROUND " + S.round + (m.obj === "protect" ? " / " + m.rounds : "");
  $("objective").textContent = m.brief + "  ·  Bloom " + Math.max(0,S.bloom.hp) + " HP · Pests left: "
    + S.units.filter(u => u.kind === "pest" && u.hp > 0).length;
  $("counts").textContent = `${COUNTS.missions} missions · ${COUNTS.heroes} heroes · ${COUNTS.pests} pest types · ${COUNTS.skills} signature skills · ${COUNTS.objectives} objective types`;
  updatePanel();
}
function hpBar(hp, max, label){
  return `<div class="hp"><i style="width:${Math.max(0, hp/max*100)}%"></i><b>${label}</b></div>`;
}
function addHL(x,y,cls){
  const d = document.createElement("div"); d.className = "hl " + cls;
  d.style.left = x*TILE_W + "px"; d.style.top = y*TILE_H + "px";
  d.onclick = () => clickTile(x,y); d.onmouseenter = () => hoverTile(x,y);
  d.style.pointerEvents = "auto";
  $("board").appendChild(d);
}
function updatePanel(){
  const sel = S.sel;
  if (!sel){
    $("selName").textContent = S.phase === "enemy" ? "Pests are moving…" : "Pick a gardener";
    $("selInfo").textContent = "Blue = walk · Red = strike range · Golden band = sunbeam (charge + heal, pests scorch) · Red ! = pest intent and its damage.";
  } else {
    $("selName").textContent = sel.name + (sel.acted ? " — done" : "");
    $("selInfo").innerHTML = `${sel.role} · HP ${sel.hp}/${sel.maxHp} · Move ${sel.move} · Range ${sel.range} · Damage ${sel.dmg} · ☀ Charge ${sel.charge}`
      + `<br><b>${sel.skill}</b> (1 ☀): ${sel.skillDesc}`
      + (sel.pollinated ? "<br>🌸 Pollinated: +1 damage." : "") + (sel.wet ? "<br>💧 Wet: next hit +1." : "");
  }
  const pestsAlive = S.units.filter(u=>u.kind==="pest"&&u.hp>0);
  const totalPests = Math.max(1, MISSIONS[S.mission].pests.length);
  const done = MISSIONS[S.mission].obj==="protect" ? Math.min(1,(S.round-1)/MISSIONS[S.mission].rounds) : 1-pestsAlive.length/totalPests;
  $("objectiveLabel").textContent = MISSIONS[S.mission].obj==="protect" ? `OBJECTIVE · HOLD ${Math.min(S.round,MISSIONS[S.mission].rounds)}/${MISSIONS[S.mission].rounds} ROUNDS · BLOOM ${Math.max(0,S.bloom.hp)} HP` : `OBJECTIVE · PESTS DOWN ${totalPests-pestsAlive.length}/${totalPests} · BLOOM ${Math.max(0,S.bloom.hp)} HP`;
  document.querySelector("#objectiveBar i").style.width = Math.round(done*100)+"%";
  $("turnOrder").innerHTML = S.units.filter(u=>u.hp>0).map(u=>u.kind==="hero"
    ? `<span class="chip ${u===sel?"sel":""} ${u.acted?"done":""}">${u.name.split(" ").pop()} ${u.hp}HP ☀${u.charge}</span>`
    : `<span class="chip pest">${u.name} ${u.hp}HP !${u.dmg}→${u.intent?u.intent.name.split(" ").pop():"?"}</span>`).join("");
  const canAct = sel && !sel.acted && S.phase === "player" && !S.over;
  $("btnAtk").disabled = !canAct;
  $("btnSkill").disabled = !canAct || sel.charge < 1;
  $("btnSkill").textContent = sel ? `✦ ${sel.skill} (1☀)` : "✦ Skill";
  $("btnWater").disabled = !canAct;
  $("btnWait").disabled = !canAct;
  $("btnUndo").disabled = !(canAct && S.undo && S.undo.unit === sel && !sel.acted);
  $("endTurn").disabled = S.phase !== "player" || S.over;
}
function setForecast(html){ $("forecast").innerHTML = html; }
function hoverTile(x,y){
  S.cursor = {x,y};
  const sel = S.sel, u = unitAt(x,y);
  if (sel && u && u.kind === "pest" && dist(sel,u) <= Math.max(sel.range, S.mode === "skill" ? 3 : 0)){
    const base = S.mode === "skill" ? (sel.id === "slinger" ? 4 : sel.id === "sprinkler" ? 2 : sel.dmg) : sel.dmg;
    const d = forecastDamage(sel, u, base);
    const counter = dist(sel,u) <= u.range && d < u.hp ? forecastDamage(u, sel) : 0;
    const lethal = d >= u.hp;
    setForecast(`${lethal?'<span class="lethal">LETHAL</span> ':''}${S.mode === "skill" ? sel.skill : "Attack"} ${d} dmg · ${u.name} ${u.hp}→${Math.max(0,u.hp-d)} HP${lethal?" KO!":""}`
      + `<small>${u.armor ? "armor −1 · " : ""}${terrainAt(x,y) === "T" ? "thorn cover −1 · " : ""}`
      + `${counter ? `counter ${counter} dmg · ` : "no counter · "}${inSun(sel.x)?`☀ ${sel.name.split(" ").pop()} charges +1 next round · `:""}${inSun(u.x)?"☀ pest scorches −1 if it stays · ":""}100% hit</small>`);
  } else if (u && u.kind === "pest"){
    setForecast(`! ${u.name} plans to hit ${u.intent ? u.intent.name : "?"} for ${u.dmg}`
      + `<small>HP ${u.hp}/${u.maxHp} · Move ${u.move}${u.flying ? " · flies over vine walls" : ""}${u.armor ? " · armor −1" : ""}</small>`);
  } else if (isBloom(x,y)){
    setForecast(`Mother Bloom ${Math.max(0,S.bloom.hp)} HP<small>If she falls, the mission fails. Pests hunger for her.</small>`);
  }
}
function selectHero(u){
  S.sel = u; S.mode = "move"; setForecast(""); sfx("select"); render();
}
function finishUnit(u){
  u.acted = true; S.undo = null;
  const next = S.units.find(h => h.kind === "hero" && h.hp > 0 && !h.acted);
  S.sel = next || null; S.mode = "move"; setForecast("");
  if (!next) log("All gardeners acted — <b>END TURN</b> when ready.");
  render(); checkEnd();
}
function clickTile(x,y){
  if (!S || S.over || S.phase !== "player") return;
  S.cursor = {x,y};
  const u = unitAt(x,y), sel = S.sel;
  if (u && u.kind === "hero" && S.mode !== "skill"){ selectHero(u); return; }
  if (!sel || sel.acted){ if (u && u.kind === "hero") selectHero(u); return; }
  if (S.mode === "water"){
    if (Math.abs(x-sel.x) + Math.abs(y-sel.y) === 1 && terrainAt(x,y) === "." && !u && !isBloom(x,y)){
      S.terrain[y][x] = "s"; S.sprouts.push({x,y}); sfx("water"); fxLeaves(x,y);
      log(`💧 ${sel.name} waters the soil — a <b>vine wall</b> grows next round.`);
      finishUnit(sel);
    }
    return;
  }
  if (S.mode === "skill"){ useSkill(sel, x, y); return; }
  if (u && u.kind === "pest" && dist(sel,u) <= sel.range){
    dealDamage(u, forecastDamage(sel,u), sel.name);
    if (u.hp > 0 && dist(sel,u) <= u.range)
      dealDamage(sel, forecastDamage(u,sel), u.name + " counter");
    finishUnit(sel); return;
  }
  if (S.mode === "move" && !sel.moved && !u && !isBloom(x,y)){
    const reach = reachable(sel);
    if (reach.has(key(x,y)) && (x !== sel.x || y !== sel.y)){
      S.undo = {unit: sel, x: sel.x, y: sel.y};
      sel.x = x; sel.y = y; sel.moved = true; sfx("step");
      log(`${sel.name} moves${inSun(x) ? " into the <b>sunbeam</b> ☀" : ""}. Now attack, skill, water — or undo.`);
      render();
    }
  }
}
function useSkill(sel, x, y){
  if (sel.charge < 1) return;
  const target = unitAt(x,y);
  if (sel.id === "pruner"){
    const around = S.units.filter(u => u.kind === "pest" && u.hp > 0 && dist(sel,u) <= 1);
    if (!around.length){ log("Shear Arc needs a pest beside Pip."); return; }
    sel.charge--; sfx("skill");
    around.forEach(u => dealDamage(u, forecastDamage(sel,u,4), "Shear Arc"));
  } else if (sel.id === "sprinkler"){
    if (dist(sel,{x,y}) > 3) return;
    sel.charge--; sfx("water");
    S.units.filter(u => u.kind === "pest" && u.hp > 0 && Math.abs(u.x-x) <= 1 && Math.abs(u.y-y) <= 1)
      .forEach(u => { u.wet = true; dealDamage(u, forecastDamage(sel,u,2), "Rain Arc"); });
    log("☂ Rain Arc soaks the splash zone — Wet pests take +1 next hit.");
  } else if (sel.id === "bard"){
    if (!target || target.kind !== "hero" || dist(sel,target) > 3) return;
    sel.charge--; sfx("skill");
    target.hp = Math.min(target.maxHp, target.hp + 4); target.pollinated = true;
    fxDamage(target.x, target.y, "+4 ♪", "heal");
    log(`♪ Bloom Song heals ${target.name} and Pollinates (+1 damage).`);
  } else if (sel.id === "slinger"){
    if (!target || target.kind !== "pest" || dist(sel,target) > 3) return;
    sel.charge--; sfx("skill");
    dealDamage(target, forecastDamage(sel,target,4), "Seed Bomb");
    if (target.hp > 0){
      const dx = Math.sign(target.x - sel.x), dy = Math.sign(target.y - sel.y);
      const nx = target.x + dx, ny = target.y + dy;
      if (passable(nx,ny,target)){ target.x = nx; target.y = ny; log("Seed Bomb knocks it back!"); }
    }
  }
  finishUnit(sel);
}
function showOverlay(html){ const o = $("overlay"); o.innerHTML = html; o.classList.remove("hidden"); }
function hideOverlay(){ $("overlay").classList.add("hidden"); }
function showMissions(){
  const stars = loadStars();
  showOverlay(`<div class="panel"><h2>☀ Sproutfall Tactics 🌸</h2>
  <p>Stand in the sun to charge, or shade your bloom and starve.<br>
  ${COUNTS.missions} missions · ${COUNTS.heroes} heroes · ${COUNTS.pests} pest types · ${COUNTS.skills} signature skills · moving sunbeam · grow-your-own vine walls · telegraphed pest intent</p>
  <div class="missions">${MISSIONS.map((m,i) => `<div class="mission" onclick="hideOverlay();startMission(${i})">
    <div class="stars">${"★".repeat(stars[i]||0)}${"☆".repeat(3-(stars[i]||0))}</div>
    <b>${m.name}</b><span>${m.brief}</span></div>`).join("")}</div>
  <div class="roster">${HEROES.map(h => `<div class="heroCard">${heroSVG(h)}<b>${h.name}</b><br>${h.role} · HP ${h.hp} · Move ${h.move} · Range ${h.range} · Dmg ${h.dmg}<br><b>${h.skill}</b>: ${h.skillDesc}</div>`).join("")}</div>
  <p style="margin-top:14px"><button onclick="setDifficulty('cozy')">🌱 Cozy</button>
  <button onclick="setDifficulty('thorny')">🌵 Thorny (+1 pest HP, +1 aphid)</button>
  <button onclick="hideOverlay()">Back to battle</button></p></div>`);
}
function setDifficulty(d){ if (S) S.difficulty = d; log("Difficulty: <b>" + d + "</b> (applies on mission start)."); hideOverlay(); }
function showVictory(stars, standing){
  showOverlay(`<div class="panel"><h2>🌸 Mission Complete!</h2>
  <div class="bigStars">${"★".repeat(stars)}${"☆".repeat(3-stars)}</div>
  <div class="statGrid"><div><b>${S.round}</b>rounds</div><div><b>${Math.max(0,S.bloom.hp)}</b>Bloom HP</div><div><b>${standing}/4</b>gardeners up</div><div><b>${S.units.filter(u=>u.kind==="pest"&&u.hp<=0).length}</b>pests composted</div></div>
  ${S.mission+1<MISSIONS.length?`<p><b>Next: ${MISSIONS[S.mission+1].name}</b> — ${MISSIONS[S.mission+1].brief}</p><div class="miniMap">${MISSIONS[S.mission+1].map.join("").split("").map(c=>`<i class="${c==="~"?"w":c}"></i>`).join("")}</div>`:""}
  <p>${S.mission + 1 < MISSIONS.length
    ? `<button onclick="hideOverlay();startMission(${S.mission+1})">Next mission ▶</button>`
    : `<b>You saved the whole greenhouse. The Queen's court is compost.</b>`}
  <button onclick="showMissions()">Mission select</button>
  <button onclick="hideOverlay();startMission(${S.mission})">Replay</button></p></div>`);
}
function showDefeat(why){
  showOverlay(`<div class="panel"><h2>🥀 Mission Failed</h2><p>${why}</p>
  <p>Tip: chase the sunbeam for charge, water soil into vine walls, and read the red ! intent before you end the turn.</p>
  <p><button onclick="hideOverlay();startMission(${S.mission})">Try again</button>
  <button onclick="showMissions()">Mission select</button></p></div>`);
}
// Greedy auto-player: proves each mission is winnable end to end.
async function autoPlayMission(idx){
  window.__fast = true; hideOverlay(); startMission(idx, "cozy");
  for (let guard = 0; guard < 40 && !S.over; guard++){
    for (const hero of S.units.filter(u => u.kind === "hero")){
      if (hero.hp <= 0 || S.over) continue;
      S.sel = hero;
      const pests = S.units.filter(u => u.kind === "pest" && u.hp > 0)
        .sort((a,b) => (dist(a,S.bloom) + (a.type==="queen"?-3:0)) - (dist(b,S.bloom) + (b.type==="queen"?-3:0)));
      if (!pests.length) break;
      let target = pests[0];
      if (dist(hero,target) > hero.range){
        const reach = reachable(hero); let best = null;
        for (const n of reach.values()){
          const d = Math.abs(n.x-target.x) + Math.abs(n.y-target.y);
          if (!best || d < best.d) best = {...n, d};
        }
        if (best){ hero.x = best.x; hero.y = best.y; hero.moved = true; }
        target = S.units.filter(u => u.kind === "pest" && u.hp > 0)
          .sort((a,b) => dist(hero,a) - dist(hero,b))[0];
      }
      if (target && hero.charge >= 1 && hero.id !== "bard" && dist(hero,target) <= 3
          && (hero.id !== "pruner" || dist(hero,target) <= 1)){
        S.mode = "skill"; useSkill(hero, target.x, target.y); continue;
      }
      if (target && dist(hero,target) <= hero.range){
        dealDamage(target, forecastDamage(hero,target), hero.name);
        if (target.hp > 0 && dist(hero,target) <= target.range)
          dealDamage(hero, forecastDamage(target,hero), target.name + " counter");
      } else if (hero.id === "bard"){
        const hurt = S.units.filter(u => u.kind === "hero" && u.hp > 0 && u.hp < u.maxHp)
          .sort((a,b) => a.hp - b.hp)[0];
        if (hurt && hero.charge >= 1){ S.mode = "skill"; useSkill(hero, hurt.x, hurt.y); continue; }
      }
      if (!hero.acted) finishUnit(hero);
      if (checkEnd()) break;
    }
    if (S.over) break;
    await enemyPhase();
  }
  window.__fast = false;
  return {mission: idx, over: S.over, round: S.round, bloomHp: S.bloom.hp,
    pestsLeft: S.units.filter(u => u.kind === "pest" && u.hp > 0).length,
    heroesUp: S.units.filter(u => u.kind === "hero" && u.hp > 0).length};
}
window.autoPlayMission = autoPlayMission;
window.__state = () => S;
// Screenshot staging: ?shot=1..4 renders a real, staged moment of the game.
function stageShot(n){
  if (n === 4){ startMission(3); S.round=6; S.bloom.hp=11; S.units.filter(u=>u.kind==="pest").slice(0,3).forEach(u=>u.hp=0); log("🌸 The Bloom holds — vine walls, sun scorch and body-blocks did it."); render(); showVictory(3,4); return; }
  if (n === 1){
    startMission(2); S.round = 3; S.sun = 3; S.sunDir = 1;
    S.terrain[3][5] = "V"; S.vineHp[key(5,3)] = 3; S.terrain[2][5] = "s"; S.sprouts.push({x:5,y:2});
    const heroes = S.units.filter(u => u.kind === "hero");
    heroes[0].x = 3; heroes[0].y = 3; heroes[0].charge = 3;
    heroes[3].x = 4; heroes[3].y = 2;
    const moth=S.units.find(u=>u.type==="moth"); moth.x=7; moth.y=2; moth.hp=3;
    heroes[3].charge=3; computeIntents(); S.sel = heroes[3]; heroes[3].moved=false; S.mode="move";
    log("☀ Pip charges in the sunbeam — blue = walk, red = strike range.");
    log("🎯 Sam has a <b>lethal forecast</b> on the moth: 3 dmg, no counter.");
    log("🌿 Vine wall blocks the slug; red ! shows every pest intent.");
    render(); hoverTile(7,2); return;
  }
  if (n === 2){
    startMission(0); const pip = S.units[0]; pip.x = 6; pip.y = 3; pip.charge = 2;
    selectHero(pip); S.mode = "atk"; render(); hoverTile(7,3); return;
  }
  if (n === 3){
    startMission(1); S.round = 2; S.sun = 2;
    S.terrain[3][5] = "V"; S.vineHp[key(5,3)] = 3;
    S.terrain[2][5] = "V"; S.vineHp[key(5,2)] = 2;
    S.terrain[4][5] = "s"; S.sprouts.push({x:5,y:4});
    const sue = S.units[1]; sue.x = 4; sue.y = 4;
    computeIntents(); selectHero(sue); S.mode = "water";
    log("💧 Water soil → sprout → <b>vine wall</b>. Beetles must chew through or walk around.");
    render(); return;
  }
}
$("endTurn").onclick = () => enemyPhase();
$("btnMissions").onclick = showMissions;
$("btnSound").onclick = e => { soundOn = !soundOn; e.target.textContent = "Sound: " + (soundOn ? "On" : "Off"); };
$("btnAtk").onclick = () => { S.mode = "atk"; render(); };
$("btnSkill").onclick = () => {
  if (!S.sel) return;
  if (S.sel.id === "pruner"){ useSkill(S.sel, S.sel.x, S.sel.y); return; }
  S.mode = "skill"; log(`✦ ${S.sel.skill}: click a target in the red zone.`); render();
};
$("btnWater").onclick = () => { S.mode = "water"; log("💧 Click glowing soil beside you to plant a sprout."); render(); };
$("btnWait").onclick = () => { if (S.sel) finishUnit(S.sel); };
$("btnUndo").onclick = () => {
  if (S.undo){ S.undo.unit.x = S.undo.x; S.undo.unit.y = S.undo.y; S.undo.unit.moved = false; S.undo = null; render(); }
};
$("btnRestart").onclick = () => { hideOverlay(); startMission(S.mission); };
document.addEventListener("keydown", e => {
  if (!S) return;
  const moves = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
  if (moves[e.key]){ S.cursor.x = Math.max(0, Math.min(W-1, S.cursor.x + moves[e.key][0]));
    S.cursor.y = Math.max(0, Math.min(H-1, S.cursor.y + moves[e.key][1])); render(); hoverTile(S.cursor.x, S.cursor.y); }
  else if (e.key === "Enter") clickTile(S.cursor.x, S.cursor.y);
  else if (e.key === "e" || e.key === "E") enemyPhase();
  else if (e.key === "Escape"){ S.sel = null; render(); }
  else if (["1","2","3","4"].includes(e.key)){
    const h = S.units.filter(u => u.kind === "hero")[+e.key - 1];
    if (h && h.hp > 0) selectHero(h);
  }
});
const params = new URLSearchParams(location.search);
startMission(0);
if (params.get("autoplay") !== null){
  (async () => {
    const results = [];
    for (let i = 0; i < MISSIONS.length; i++) results.push(await autoPlayMission(i));
    document.title = "AUTOPLAY " + JSON.stringify(results);
    const d = document.createElement("div"); d.id = "autoplay-result";
    d.textContent = JSON.stringify(results); document.body.appendChild(d);
  })();
}
if (params.get("shot")) stageShot(+params.get("shot"));
else if (!params.get("nointro")) showMissions();
