// Sproutfall Tactics — content tables. Every count quoted in the UI and
// README is computed from these tables (COUNTS), never typed twice.
"use strict";
const W = 9, H = 7;
const HEROES = [
 {id:"pruner", name:"Pruner Pip", role:"Melee shear", hp:11, move:3, range:1, dmg:4,
  skill:"Shear Arc", skillDesc:"4 dmg to every pest beside Pip", color:"#16a34a", hat:"#14532d", tool:"✂"},
 {id:"sprinkler", name:"Sprinkler Sue", role:"Ranged splash", hp:9, move:3, range:2, dmg:3,
  skill:"Rain Arc", skillDesc:"2 dmg + Wet to a 3x3 splash", color:"#0284c7", hat:"#075985", tool:"☂"},
 {id:"bard", name:"Pollen Bard Bea", role:"Support song", hp:9, move:3, range:2, dmg:2,
  skill:"Bloom Song", skillDesc:"Heal an ally 4 and Pollinate (+1 dmg)", color:"#db2777", hat:"#9d174d", tool:"♪"},
 {id:"slinger", name:"Seed Slinger Sam", role:"Long range", hp:8, move:4, range:3, dmg:3,
  skill:"Seed Bomb", skillDesc:"4 dmg, knocks the pest 1 tile back", color:"#d97706", hat:"#92400e", tool:"●"},
];
const PESTS = {
 aphid:{name:"Aphid", hp:5, move:3, range:1, dmg:2, color:"#65a30d", glyph:"●"},
 beetle:{name:"Beetle", hp:9, move:2, range:1, dmg:3, armor:1, color:"#7c2d12", glyph:"⬟"},
 moth:{name:"Moth", hp:6, move:4, range:1, dmg:2, flying:true, color:"#a855f7", glyph:"🦋"},
 slug:{name:"Slug", hp:8, move:2, range:1, dmg:2, slime:true, color:"#0d9488", glyph:"〰"},
 queen:{name:"Queen Aphid", hp:14, move:2, range:1, dmg:4, boss:true, color:"#be123c", glyph:"♛"},
};
// Terrain legend in map strings: . soil  P pot(blocks)  T thorn(cover)
// ~ water channel(slow)  B Mother Bloom tile
const MISSIONS = [
 {name:"1 · First Sunbeam", obj:"defeat", brief:"Defeat every pest. Chase the sun!",
  teach:"Move Pip into the golden sunbeam, then shear the aphid. Sun charges skills and scorches pests.",
  map:[".........","..P...P..","....T....",".T..B..T.","....T....","..P...P..","........."],
  heroes:[[1,3],[2,5],[2,1],[0,3]], pests:[["aphid",6,2],["aphid",6,4],["aphid",7,3]],
  bloom:[4,3], bloomHp:12, sun:2},
 {name:"2 · Grow Your Walls", obj:"defeat", brief:"Defeat every pest. Water soil, grow vine walls!",
  teach:"Water an empty soil tile: tomorrow it is a vine wall that blocks pests. Funnel the beetles.",
  map:["....~....",".P..~..P.","....~....",".T..B..T.","....~....",".P..~..P.","....~...."],
  heroes:[[1,2],[1,4],[2,3],[0,3]], pests:[["beetle",7,2],["beetle",7,4],["aphid",8,3],["aphid",7,1]],
  bloom:[4,3], bloomHp:12, sun:1},
 {name:"3 · Moths Over the Glass", obj:"defeat", brief:"Defeat every pest. Moths fly over vine walls!",
  teach:"Moths ignore walls — shoot them down with Sam and Sue before they reach the Bloom.",
  map:["..T...T..",".P.....P.","...TTT...","....B....","...TTT...",".P.....P.","..T...T.."],
  heroes:[[2,3],[2,2],[2,4],[1,3]], pests:[["moth",7,1],["moth",7,5],["aphid",8,3],["slug",7,3],["aphid",8,2]],
  bloom:[4,3], bloomHp:12, sun:3},
 {name:"4 · Hold the Bloom", obj:"protect", rounds:6, brief:"Protect the Mother Bloom for 6 rounds!",
  teach:"Pests hunt the Bloom first. Body-block, grow walls, and let the sunbeam scorch them.",
  map:["....P....",".T.....T.","..P.T.P..","....B....","..P.T.P..",".T.....T.","....P...."],
  heroes:[[3,2],[3,4],[2,3],[5,3]], pests:[["aphid",8,1],["aphid",8,5],["beetle",8,3],["slug",7,2],["moth",8,0]],
  bloom:[4,3], bloomHp:14, sun:0},
 {name:"5 · The Queen Arrives", obj:"defeat", brief:"Defeat the Queen Aphid and her court!",
  teach:"The Queen spawns an aphid each round she lives. Focus fire — and keep someone in the sun.",
  map:[".P..T..P.","....~....",".T..~..T.","....B....",".T..~..T.","....~....",".P..T..P."],
  heroes:[[3,2],[3,4],[2,3],[1,3]], pests:[["queen",8,3],["beetle",7,1],["beetle",7,5],["moth",8,2],["aphid",8,4]],
  bloom:[4,3], bloomHp:18, sun:4},
];
const COUNTS = {missions: MISSIONS.length, heroes: HEROES.length,
  pests: Object.keys(PESTS).length, skills: HEROES.length,
  objectives: [...new Set(MISSIONS.map(m => m.obj))].length};
function heroSVG(h){
 return `<svg class="body" viewBox="0 0 80 76"><ellipse cx="40" cy="70" rx="24" ry="5" fill="#0003"/>
 <path d="M22 70 Q24 40 40 38 Q56 40 58 70 Z" fill="${h.color}" stroke="#17351f" stroke-width="3"/>
 <circle cx="40" cy="28" r="16" fill="#ffe4c4" stroke="#17351f" stroke-width="3"/>
 <path d="M22 24 Q40 2 58 24 L52 26 Q40 14 28 26Z" fill="${h.hat}"/>
 <path d="M40 12 Q44 2 54 2 Q52 12 42 14Z" fill="#22c55e" stroke="#14532d" stroke-width="2"/>
 <circle cx="34" cy="28" r="2.4" fill="#17351f"/><circle cx="46" cy="28" r="2.4" fill="#17351f"/>
 <path d="M34 36 Q40 40 46 36" stroke="#17351f" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <circle cx="62" cy="52" r="13" fill="#fffbeb" stroke="#17351f" stroke-width="3"/>
 <text x="62" y="59" font-size="16" text-anchor="middle" fill="${h.hat}" font-weight="bold">${h.tool}</text></svg>`;
}
function pestSVG(type){
 const p = PESTS[type], big = p.boss ? 1.18 : 1;
 const wings = p.flying ? `<ellipse cx="16" cy="26" rx="16" ry="9" fill="#e9d5ff" stroke="#6b21a8" stroke-width="3" transform="rotate(-28 16 26)"/><ellipse cx="64" cy="26" rx="16" ry="9" fill="#e9d5ff" stroke="#6b21a8" stroke-width="3" transform="rotate(28 64 26)"/>` : "";
 const crown = p.boss ? `<path d="M26 14 L32 2 L40 12 L48 2 L54 14Z" fill="#facc15" stroke="#92400e" stroke-width="2.5"/>` : "";
 const shell = type==="beetle" ? `<path d="M40 22 L40 66 M24 34 Q40 44 56 34 M23 50 Q40 60 57 50" stroke="#451a03" stroke-width="3" fill="none"/>` : "";
 return `<svg class="body" viewBox="0 0 80 76" style="transform:scale(${big})"><ellipse cx="40" cy="70" rx="25" ry="5" fill="#0003"/>${wings}
 <ellipse cx="40" cy="46" rx="24" ry="25" fill="${p.color}" stroke="#1c1917" stroke-width="3"/>${shell}
 <path d="M30 24 Q24 10 14 8 M50 24 Q56 10 66 8" stroke="#1c1917" stroke-width="3" fill="none" stroke-linecap="round"/>
 <circle cx="14" cy="8" r="4" fill="${p.color}" stroke="#1c1917" stroke-width="2"/><circle cx="66" cy="8" r="4" fill="${p.color}" stroke="#1c1917" stroke-width="2"/>
 <circle cx="31" cy="40" r="4" fill="#fff"/><circle cx="49" cy="40" r="4" fill="#fff"/>
 <circle cx="31" cy="41" r="2" fill="#b91c1c"/><circle cx="49" cy="41" r="2" fill="#b91c1c"/>
 <path d="M30 56 L36 51 L42 56 L48 51" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/>${crown}</svg>`;
}
function bloomSVG(){
 return `<svg class="body" viewBox="0 0 88 84"><ellipse cx="44" cy="79" rx="27" ry="5" fill="#0003"/>
 <path d="M44 80 Q42 56 44 42" stroke="#15803d" stroke-width="7" fill="none"/>
 <path d="M44 64 Q24 66 16 50 Q34 46 44 60Z" fill="#22c55e" stroke="#14532d" stroke-width="3"/>
 <path d="M44 58 Q64 60 72 44 Q54 40 44 54Z" fill="#4ade80" stroke="#14532d" stroke-width="3"/>
 ${[0,60,120,180,240,300].map(a=>`<ellipse cx="44" cy="16" rx="11" ry="17" fill="#f472b6" stroke="#9d174d" stroke-width="3" transform="rotate(${a} 44 34)"/>`).join("")}
 <circle cx="44" cy="34" r="13" fill="#fde047" stroke="#b45309" stroke-width="3"/>
 <circle cx="39" cy="32" r="2.2" fill="#713f12"/><circle cx="49" cy="32" r="2.2" fill="#713f12"/>
 <path d="M38 39 Q44 43 50 39" stroke="#713f12" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
}
