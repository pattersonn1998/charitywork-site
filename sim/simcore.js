/* Builds a MythicSim Forever engine request from the guide's sim data. */
(function(G){
function clone(o){return JSON.parse(JSON.stringify(o))}
function buildRequest(D,slug,o){
 var b=D.builds[slug],T=D.tpls[b.t];o=o||{};
 var gear=o.gear||b[o.phase||'raid']||b.pre;
 var p=clone(T.player);
 p.name=slug;p.race=o.race||b.race;p.talentsString=o.talents!=null?o.talents:b.tal;
 p.equipment={items:gear.map(function(g){if(!g||!g[0])return {};var x={id:g[0]};if(g[1])x.enchant=g[1];if(g[2])x.randomSuffix=g[2];return x})};
 p.rotation=o.rotation?clone(o.rotation):clone(D.rots[o.rot||b.rot]);
 p.enableItemSwap=false;
 if(b.pp)for(var k in b.pp)p[k]=clone(b.pp[k]);
 if(o.player)for(var k2 in o.player){if(o.player[k2]==null)delete p[k2];else p[k2]=clone(o.player[k2])}
 if(o.pet&&p.hunter&&p.hunter.options&&p.hunter.options.classOptions)p.hunter.options.classOptions.petType=o.pet;
 if(b.sch&&p.consumables&&p.consumables.schoolElixirId)p.consumables.schoolElixirId=b.sch;
 if(o.consumes===false)p.consumables={};
 if(o.buffs===false)p.buffs={};
 var n=Math.max(1,Math.min(10,o.targets||1)),tg=[];
 for(var i=0;i<n;i++)tg.push(clone(T.target));
 var enc=clone(T.enc);enc.duration=o.duration||240;enc.targets=tg;if(o.variation!=null)enc.durationVariation=o.variation;
 var raid=clone(T.raid);if(o.buffs===false){raid.buffs={};raid.debuffs={}}
 raid.parties=[{buffs:o.buffs===false?{}:clone(T.party),players:[p]}];
 return {encounter:enc,raid:raid,simOptions:{iterations:o.iterations||1000,randomSeed:String(o.seed||Math.floor(Math.random()*2e9))}};
}
G.SimCore={buildRequest:buildRequest};
})(typeof window!=='undefined'?window:globalThis);
