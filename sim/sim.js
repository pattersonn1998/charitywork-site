/* Quick Sim page for the Horde Raid Prep Guide.
   Runs the MythicSim Forever engine (MIT, github.com/sage3648/mythicsim-forever-engine)
   compiled to WebAssembly, in Web Workers, in the visitor's browser. */
(function(){
var BASE=(function(){var s=document.currentScript&&document.currentScript.src;return s?s.replace(/[^\/]*$/,''):'sim/'})();
var SD=null,IT=null,NM=null,MOD=null,ITM=null,loading=null;
var CLS={ClassDruid:'Druid',ClassHunter:'Hunter',ClassMage:'Mage',ClassPaladin:'Paladin',ClassPriest:'Priest',ClassRogue:'Rogue',ClassShaman:'Shaman',ClassWarlock:'Warlock',ClassWarrior:'Warrior'};
var RACE={RaceOrc:'Orc',RaceUndead:'Undead',RaceTauren:'Tauren',RaceTroll:'Troll',RaceWindshaperSkyborne:'Skyborne (Windshaper)'};
var SLOT=['Head','Neck','Shoulders','Back','Chest','Wrists','Hands','Waist','Legs','Feet','Ring 1','Ring 2','Trinket 1','Trinket 2','Main hand','Off hand','Ranged'];
var SLOTC=['h','n','s','b','c','w','g','z','l','f','r','r','t','t','M','O','a'];
var ENCC=['h','','s','b','c','w','g','','l','f','','','','','x','x','a'];
var ST=['Strength','Agility','Stamina','Intellect','Healing power','Spell damage','Arcane damage','Fire damage','Frost damage','Holy damage','Nature damage','Shadow damage','Spell hit','Spell crit','Spell haste','Spell penetration','Spirit','Attack power','Ranged attack power','Feral attack power','Melee hit','Melee crit','Melee haste','Armor penetration','Expertise','Defense','Block','Block value','Dodge','Parry','Armor','Bonus armor','Health','Mana','MP5'];
var STD={0:50,1:50,2:50,3:50,4:60,5:50,6:50,7:50,8:50,9:50,10:50,11:50,12:10,13:10,14:10,15:10,16:50,17:100,18:100,19:100,20:10,21:10,22:10,23:10,24:10,34:10};
var st=null,busy=false,last=null,pick=-1,weights=null,abort=false;
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function esc2(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fmt(n,d){return n==null||isNaN(n)?'—':Number(n).toLocaleString(undefined,{minimumFractionDigits:d||0,maximumFractionDigits:d||0})}
function $(i){return document.getElementById(i)}
function getJSON(f){return fetch(BASE+f).then(function(r){if(!r.ok)throw new Error(f+' '+r.status);return r.json()})}
function load(){if(loading)return loading;
 var msg=function(t){var e=$('simload');if(e)e.textContent=t};
 loading=Promise.all([getJSON('simdata.json'),getJSON('items.json'),getJSON('names.json')]).then(function(a){SD=a[0];IT=a[1];NM=a[2];ITM={};IT.forEach(function(x){ITM[x[0]]=x});msg('Loading the sim engine (about 6 MB, once)…');
  var u=BASE+'engine.wasm';
  return (WebAssembly.compileStreaming?WebAssembly.compileStreaming(fetch(u)).catch(function(){return fetch(u).then(function(r){return r.arrayBuffer()}).then(function(b){return WebAssembly.compile(b)})}):fetch(u).then(function(r){return r.arrayBuffer()}).then(function(b){return WebAssembly.compile(b)})).then(function(m){MOD=m})});
 loading.catch(function(e){loading=null;msg('The sim could not load: '+e.message+'. Reload the page to try again.')});
 return loading}
/* worker pool */
var WSRC="var E=null;onmessage=function(e){var d=e.data;if(d.mod){WebAssembly.instantiate(d.mod,{}).then(function(i){E=i.exports;postMessage({ready:1})});return}var b=new TextEncoder().encode(d.req),p=E.alloc(b.length);new Uint8Array(E.memory.buffer,p,b.length).set(b);E.sim(p,b.length,0);E.dealloc(p,b.length);var o=new TextDecoder().decode(new Uint8Array(E.memory.buffer,E.out_ptr(),E.out_len()));var r=JSON.parse(o);if(r.ok){var R=r.report.result,P=R.raidMetrics.parties[0].players[0];r={ok:true,dur:R.avgIterationDuration,n:R.iterationsDone,dps:P.dps,hps:P.hps,actions:P.actions,oom:P.secondsOomAvg,eng:r.report.identity}}postMessage({id:d.id,r:r})}";
var pool=[];
function local(){var w={onmessage:null},self={postMessage:function(m){setTimeout(function(){w.onmessage&&w.onmessage({data:m})},0)}};var f=new Function('self','postMessage','var onmessage;'+WSRC+';return onmessage');var h=f(self,self.postMessage);w.postMessage=function(m){setTimeout(function(){h({data:m})},0)};return w}
function workers(){if(pool.length)return Promise.resolve(pool);var n=Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)),ps=[],url;
 try{url=URL.createObjectURL(new Blob([WSRC],{type:'text/javascript'}))}catch(e){url=null}
 for(var i=0;i<n;i++){(function(){var w;try{if(!url)throw 0;w=new Worker(url)}catch(e){w=null}
  if(!w){if(i===0)w=local();else return}
  ps.push(new Promise(function(res){var t=setTimeout(function(){res(null)},20000);w.onerror=function(){clearTimeout(t);res(null)};w.onmessage=function(e){if(e.data.ready){clearTimeout(t);w.onmessage=null;res(w)}};w.postMessage({mod:MOD})}))})()}
 return Promise.all(ps).then(function(ws){ws=ws.filter(Boolean);if(!ws.length){var w=local();return new Promise(function(res){w.onmessage=function(e){if(e.data.ready){w.onmessage=null;pool=[w];res(pool)}};w.postMessage({mod:MOD})})}pool=ws;return ws})}
function runChunks(req,total,onprog){var CH=Math.max(100,Math.min(500,Math.ceil(total/8))),jobs=[],seed=Number(req.simOptions.randomSeed);
 for(var left=total,i=0;left>0;i++){var n=Math.min(CH,left);left-=n;var q=JSON.parse(JSON.stringify(req));q.simOptions.iterations=n;q.simOptions.randomSeed=String(seed+i*7919);jobs.push(JSON.stringify(q))}
 return workers().then(function(ws){return new Promise(function(res,rej){var out=[],next=0,done=0,fail=null;
  function feed(w){if(fail||abort){if(done+ws.length>=jobs.length||true){}return}if(next>=jobs.length)return;var id=next++;w.onmessage=function(e){var r=e.data.r;if(!r.ok){fail=r;return rej(r)}out[e.data.id]=r;done++;onprog&&onprog(done/jobs.length);if(done===jobs.length)return res(out);if(abort)return rej({ok:false,reason:'Stopped.'});feed(w)};w.postMessage({id:id,req:jobs[id]})}
  ws.forEach(feed)})})}
function merge(rs){var N=0,sum=0,ss=0,mn=Infinity,mx=-Infinity,hist={},hN=0,hs=0,hss=0,dur=0,acts={},oom=0;
 rs.forEach(function(r){var m=r.hps&&r.hps.avg>(r.dps.avg||0)?'hps':'dps',a=r[m],n=r.n;N+=n;sum+=a.avg*n;ss+=a.aggregatorData?a.aggregatorData.sumSq:(a.stdev*a.stdev+a.avg*a.avg)*n;mn=Math.min(mn,a.min);mx=Math.max(mx,a.max);dur+=r.dur*n;oom+=(r.oom||0)*n;
  for(var k in a.hist||{})hist[k]=(hist[k]||0)+a.hist[k];
  (r.actions||[]).forEach(function(x){var key=JSON.stringify(x.id),o=acts[key]||(acts[key]={id:x.id,dmg:0,heal:0,casts:0,hits:0,crits:0,miss:0,thr:0});(x.targets||[]).forEach(function(t){o.dmg+=t.damage||0;o.heal+=(t.healing||0)+(t.shielding||0);o.casts+=t.casts||0;o.hits+=t.hits||0;o.crits+=(t.crits||0)+(t.critTicks||0);o.miss+=(t.misses||0)+(t.dodges||0)+(t.parries||0);o.thr+=t.threat||0})});
  r.metric=m});
 var mean=sum/N,sd=Math.sqrt(Math.max(0,ss/N-mean*mean));
 return {metric:rs[0].metric,N:N,mean:mean,sd:sd,ci:1.96*sd/Math.sqrt(N),min:mn,max:mx,hist:hist,dur:dur/N,acts:acts,oom:oom/N,eng:rs[0].eng}}
/* state */
function builds(cls){return Object.keys(SD.builds).filter(function(s){return SD.builds[s].cls===cls})}
function setBuild(slug,keep){var b=SD.builds[slug];st.build=slug;st.cls=b.cls;st.phase=b.raid?(keep&&st.phase==='pre'?'pre':'raid'):'pre';st.race=b.race;st.talents=b.tal;st.rot=b.rot;st.gear=JSON.parse(JSON.stringify(b[st.phase]));last=null;weights=null;pick=-1;store('simBuild',slug)}
function initState(){st={duration:240,targets:1,iterations:3000,consumes:true,buffs:true,variation:15};var s=store('simBuild');setBuild(SD.builds[s]?s:'retribution-paladin')}
function specName(b){var c=CLS[b.cls];var n=b.n.replace(' '+c,'');return n===c?'All specs':n}
/* items */
function iq(id){var b=D.bis&&D.bis.it[id];if(b)return b[2];var x=ITM[id];return x&&x[4]||1}
function iname(id){var b=D.bis&&D.bis.it[id];if(b)return b[0];var x=ITM[id];return x?x[1]:'Item '+id}
function iicon(id){var b=D.bis&&D.bis.it[id];if(b&&typeof bsp==='function')return bsp(b[1],'m',b[2]);return typeof ic==='function'?ic('i'+id):''}
function fits(sl,x){var c=SLOTC[sl],k=x[2];if(c==='M')return k==='xm'||k==='x1'||k==='x2';if(c==='O')return k==='xo'||k==='x1';return k===c}
function enchOpts(sl,cur){var c=ENCC[sl];if(!c)return '';var L=SD.ench.filter(function(e){return e[2].indexOf(c)>=0});if(!L.length)return '';
 return '<select class="sm-en" data-sl="'+sl+'" aria-label="Enchant for '+SLOT[sl]+'"><option value="0">No enchant</option>'+L.map(function(e){return '<option value="'+e[0]+'"'+(e[0]===cur?' selected':'')+'>'+esc2(e[1].replace(/^Enchant [^-]+ - /,''))+'</option>'}).join('')+(cur&&!L.some(function(e){return e[0]===cur})?'<option value="'+cur+'" selected>Enchant '+cur+'</option>':'')+'</select>'}
function gearHTML(){var two=st.gear[14]&&ITM[st.gear[14][0]]&&ITM[st.gear[14][0]][2]==='x2';
 return '<ul class="sm-gear">'+SLOT.map(function(n,i){var g=st.gear[i]||[0,0],id=g[0];if(i===15&&two)return '';
  var it=id?'<span class="sm-it">'+iicon(id)+'<a class="q'+iq(id)+'" href="https://www.wowhead.com/forever/item='+id+'" target="_blank" rel="noopener" data-wowhead="item='+id+'&domain=forever">'+esc2(iname(id))+'</a></span>':'<span class="sm-it sm-empty">Empty</span>';
  return '<li><span class="sm-sl">'+n+'</span>'+it+(id?enchOpts(i,g[1]):'')+'<button type="button" class="sm-btn sm-chg" data-sl="'+i+'" aria-expanded="'+(pick===i)+'">'+(pick===i?'Close':'Change')+'</button>'+(pick===i?pickHTML(i):'')+'</li>'}).join('')+'</ul>'}
function pickHTML(i){return '<div class="sm-pick"><input id="smq" type="search" placeholder="Search '+SLOT[i].toLowerCase()+' items by name or ID" aria-label="Search items" autocomplete="off"><div id="smr">'+pickRows(i,'')+'</div></div>'}
function pickRows(i,q){q=(q||'').trim().toLowerCase();var L=IT.filter(function(x){return fits(i,x)&&(!q||x[1].toLowerCase().indexOf(q)>=0||String(x[0])===q)});L.sort(function(a,b){return b[3]-a[3]});
 return '<button type="button" class="sm-row" data-pick="0">Empty slot</button>'+L.slice(0,40).map(function(x){return '<button type="button" class="sm-row" data-pick="'+x[0]+'">'+iicon(x[0])+'<span class="q'+iq(x[0])+'">'+esc2(x[1])+'</span><small>ilvl '+x[3]+'</small></button>'}).join('')+(L.length>40?'<p class="small">'+(L.length-40)+' more. Type more of the name to narrow it down.</p>':'')+(!L.length?'<p class="small">No '+SLOT[i].toLowerCase()+' item matches.</p>':'')}
/* page */
function seg(name,opts,cur,dis){return '<div class="bis-ph sm-seg" role="group" aria-label="'+name+'">'+opts.map(function(o){return '<button type="button" data-seg="'+name+'" data-v="'+o[0]+'" aria-pressed="'+(String(cur)===String(o[0]))+'"'+(dis&&dis(o[0])?' disabled':'')+'>'+o[1]+'</button>'}).join('')+'</div>'}
function view(){var b=SD.builds[st.build],cls=Object.keys(CLS);
 var h='<section class="sm-card"><header class="sm-h"><h2>Load your character</h2></header><div class="sm-b">';
 h+='<div class="sm-grid"><label>Class<select id="smc">'+cls.map(function(c){return '<option value="'+c+'"'+(c===st.cls?' selected':'')+'>'+CLS[c]+'</option>'}).join('')+'</select></label>';
 h+='<label>Spec<select id="sms">'+builds(st.cls).map(function(s){return '<option value="'+s+'"'+(s===st.build?' selected':'')+'>'+esc2(specName(SD.builds[s]))+'</option>'}).join('')+'</select></label>';
 h+='<label>Race<select id="smrace">'+b.hr.map(function(r){return '<option value="'+r+'"'+(r===st.race?' selected':'')+'>'+RACE[r]+'</option>'}).join('')+'</select></label></div>';
 h+='<div class="sm-line"><span class="sm-lab">Start from</span>'+seg('phase',[['raid','Raid BiS'],['pre','Pre-raid BiS']],st.phase,function(v){return !b[v]})+'<span class="small">The best in slot set from this guide, which you can then change slot by slot.</span></div>';
 h+='<label class="sm-tal">Talents <input id="smt" value="'+esc2(st.talents)+'" spellcheck="false" autocomplete="off" aria-describedby="smth"></label><p class="small" id="smth">Talent string in the 3-tree format, for example 050050002-503-05233301001301351.</p>';
 h+='<details class="sm-imp"><summary>Paste a WoWSims export instead</summary><p class="small">Paste the JSON from a WoWSims export of your character. Its gear, race and talents replace the ones above. Pick the right class and spec first. The /msim text from the MythicSim addon is not read here yet.</p><textarea id="smpaste" rows="4" spellcheck="false" aria-label="WoWSims JSON"></textarea><button type="button" class="sm-btn" id="smpgo">Use this export</button> <span id="smpmsg" class="small" role="status"></span></details>';
 h+='<h3 class="sm-sub">Gear</h3>'+gearHTML()+'</div></section>';
 h+='<section class="sm-card"><header class="sm-h"><h2>Fight</h2></header><div class="sm-b"><div class="sm-grid">';
 h+='<label>Fight length<select id="smdur">'+[[60,'1 minute'],[120,'2 minutes'],[180,'3 minutes'],[240,'4 minutes (default)'],[300,'5 minutes'],[420,'7 minutes'],[600,'10 minutes']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===st.duration?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>';
 h+='<label>Targets<select id="smtg">'+[1,2,3,4,5].map(function(n){return '<option'+(n===st.targets?' selected':'')+'>'+n+'</option>'}).join('')+'</select></label>';
 h+='<label>Iterations<select id="smit">'+[[1000,'1,000 (quick)'],[3000,'3,000'],[10000,'10,000 (precise)']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===st.iterations?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label></div>';
 h+='<details class="sm-adv"><summary>Advanced settings</summary><div class="sm-grid"><label>Rotation<select id="smrot">'+b.ch.map(function(c){return '<option value="'+c[0]+'"'+(c[0]===st.rot?' selected':'')+'>'+esc2(c[1])+(c[0]===b.rot?' (default)':'')+'</option>'}).join('')+'</select></label>';
 h+='<label>Fight length varies by<select id="smvar">'+[[0,'0 seconds'],[15,'15 seconds'],[30,'30 seconds']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===st.variation?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label></div>';
 h+='<label class="sm-ck"><input type="checkbox" id="smcon"'+(st.consumes?' checked':'')+'> Consumables (flask, elixirs, food, potions as the spec\'s default)</label><label class="sm-ck"><input type="checkbox" id="smbuf"'+(st.buffs?' checked':'')+'> Raid buffs and boss debuffs</label></details>';
 h+='<div class="sm-run"><button type="button" class="sm-go" id="smgo"'+(busy?' disabled':'')+'>'+(busy?'Simming…':'Run Quick Sim')+'</button><span id="smprog" class="small" role="status" aria-live="polite"></span></div></div></section>';
 h+='<div id="smres">'+(last?resHTML(last):'')+'</div>';
 return h}
function aname(id){if(id.spellId)return (NM.s[id.spellId]||'Spell '+id.spellId)+(id.tag>0?' ('+id.tag+')':'');if(id.itemId)return NM.i[id.itemId]||iname(id.itemId);var o={OtherActionAttack:'Melee',OtherActionShoot:'Auto Shot',OtherActionManaGain:'Mana gained',OtherActionRageGain:'Rage gained',OtherActionMove:'Movement'};if(id.otherId==='OtherActionAttack'&&id.tag>2)return 'Extra attacks'+(NM.s[id.tag]?' ('+NM.s[id.tag]+')':'');return (o[id.otherId]||id.otherId)+(id.otherId==='OtherActionAttack'&&id.tag===2?' (off hand)':'')}
function fillNames(R){var miss=[];for(var k in R.acts){var id=R.acts[k].id;if(id.spellId&&!NM.s[id.spellId])miss.push(id.spellId)}if(!miss.length)return;
 Promise.all(miss.slice(0,30).map(function(i){return fetch('https://nether.wowhead.com/forever/tooltip/spell/'+i).then(function(r){return r.json()}).then(function(j){if(j&&j.name)NM.s[i]=j.name}).catch(function(){})})).then(function(){if(last===R)rerender()})}
function alink(id){var t=esc2(aname(id));if(id.spellId)return '<a href="https://www.wowhead.com/forever/spell='+id.spellId+'" target="_blank" rel="noopener" data-wowhead="spell='+id.spellId+'&domain=forever">'+t+'</a>';if(id.itemId)return '<a href="https://www.wowhead.com/forever/item='+id.itemId+'" target="_blank" rel="noopener" data-wowhead="item='+id.itemId+'&domain=forever">'+t+'</a>';return t}
function resHTML(R){var m=R.metric==='hps'?'HPS':'DPS',b=SD.builds[R.build];
 var h='<section class="sm-card sm-out"><header class="sm-h"><h2>Result</h2><span class="small">'+esc2(b.n)+', '+(R.phase==='raid'?'Raid BiS start':'Pre-raid BiS start')+(R.edited?', edited gear':'')+'</span></header><div class="sm-b">';
 h+='<div class="sm-big"><b>'+fmt(R.mean)+'</b> '+m+'<span>± '+fmt(R.ci,1)+'</span></div>';
 h+='<dl class="bis-st sm-st"><div><dt>Range</dt><dd>'+fmt(R.min)+' to '+fmt(R.max)+'</dd></div><div><dt>Spread (1 SD)</dt><dd>'+fmt(R.sd)+'</dd></div><div><dt>Fight length</dt><dd>'+fmt(R.dur,0)+' s</dd></div><div><dt>Targets</dt><dd>'+R.targets+'</dd></div><div><dt>Iterations</dt><dd>'+fmt(R.N)+'</dd></div>'+(R.oom>0.5?'<div><dt>Out of mana</dt><dd>'+fmt(R.oom,0)+' s a fight</dd></div>':'')+'</dl>';
 h+=histSVG(R)+'<h3 class="sm-sub">Where the '+(m==='HPS'?'healing':'damage')+' comes from</h3>'+abilTable(R);
 h+='<div class="sm-sw">'+(weights&&weights.key===R.key?swHTML(weights):'<button type="button" class="sm-btn" id="smsw"'+(busy||!b.sw?' disabled':'')+'>Calculate stat weights</button><span class="small"> Runs one extra sim per stat, about '+((b.sw?b.sw.stats.length:0)+1)+' sims in all.</span>')+'</div>';
 h+='<p class="small">'+(R.ci/R.mean<0.005?'':'The ± is the 95% margin on the average; run more iterations to narrow it. ')+'Engine '+esc2(R.eng&&R.eng.package_version||'')+', client '+esc2(R.eng&&R.eng.client_build||'')+'.</p></div></section>';
 return h}
function histSVG(R){var ks=Object.keys(R.hist).map(Number).sort(function(a,b){return a-b});if(ks.length<2)return '';var mx=0;ks.forEach(function(k){mx=Math.max(mx,R.hist[k])});var W=600,H=110,bw=W/ks.length;
 return '<svg class="sm-hist" viewBox="0 0 '+W+' '+(H+18)+'" role="img" aria-label="Spread of results across iterations, from '+fmt(ks[0])+' to '+fmt(ks[ks.length-1])+'">'+ks.map(function(k,i){var v=R.hist[k],hh=Math.max(1,v/mx*H);return '<rect x="'+(i*bw+1).toFixed(1)+'" y="'+(H-hh).toFixed(1)+'" width="'+Math.max(1,bw-2).toFixed(1)+'" height="'+hh.toFixed(1)+'" fill="'+(Math.abs(k-R.mean)<=bw?'#e8c677':'#c9a24a')+'" opacity=".9"><title>'+fmt(k)+': '+v+' fights</title></rect>'}).join('')+'<text x="0" y="'+(H+15)+'" fill="#ab9c84" font-size="12">'+fmt(ks[0])+'</text><text x="'+W+'" y="'+(H+15)+'" fill="#ab9c84" font-size="12" text-anchor="end">'+fmt(ks[ks.length-1])+'</text></svg>'}
function abilTable(R){var heal=R.metric==='hps',tot=0,rows=[];for(var k in R.acts){var a=R.acts[k],v=heal?a.heal:a.dmg;if(v>0){rows.push(a);tot+=v}}
 rows.sort(function(a,b){return (heal?b.heal-a.heal:b.dmg-a.dmg)});if(!rows.length)return '<p class="small">No damage was recorded.</p>';
 var per=R.N*R.dur;
 return '<div class="tw"><table class="sm-ab"><thead><tr><th>Ability</th><th>'+(heal?'HPS':'DPS')+'</th><th>Share</th><th>Casts a fight</th><th>Average hit</th><th>Crit</th><th>Miss</th></tr></thead><tbody>'+rows.map(function(a){var v=heal?a.heal:a.dmg,pc=v/tot*100,land=a.hits+a.crits;
  return '<tr><td data-l="Ability">'+alink(a.id)+'</td><td data-l="'+(heal?'HPS':'DPS')+'">'+fmt(v/per,1)+'</td><td data-l="Share"><span class="sm-bar"><i style="width:'+pc.toFixed(1)+'%"></i></span>'+pc.toFixed(1)+'%</td><td data-l="Casts a fight">'+fmt(a.casts/R.N,1)+'</td><td data-l="Average hit">'+(land?fmt(v/land):'—')+'</td><td data-l="Crit">'+(land?(a.crits/land*100).toFixed(1)+'%':'—')+'</td><td data-l="Miss">'+(land+a.miss?(a.miss/(land+a.miss)*100).toFixed(1)+'%':'—')+'</td></tr>'}).join('')+'</tbody></table></div>'}
function swHTML(W){var rows=W.rows.slice().sort(function(a,b){return b.w-a.w});
 return '<h3 class="sm-sub">Stat weights</h3><p class="small">How much '+W.metric+' one point of each stat adds, scaled so '+esc2(W.refName)+' = 1.00. Each stat was tested with +'+'its test amount on the same fights, so the differences are not just noise.</p><div class="tw"><table class="sm-ab"><thead><tr><th>Stat</th><th>Weight</th><th>'+W.metric+' per point</th><th>Tested with</th></tr></thead><tbody>'+rows.map(function(r){return '<tr><td data-l="Stat">'+esc2(r.name)+'</td><td data-l="Weight"><span class="sm-bar"><i style="width:'+Math.max(0,Math.min(100,r.w/Math.max.apply(null,rows.map(function(x){return x.w}))*100)).toFixed(0)+'%"></i></span>'+r.w.toFixed(2)+'</td><td data-l="'+W.metric+' per point">'+r.per.toFixed(3)+'</td><td data-l="Tested with">+'+r.amt+'</td></tr>'}).join('')+'</tbody></table></div>'}
/* request */
function req(seed,bonus){var o={phase:st.phase,gear:st.gear,race:st.race,talents:st.talents.trim(),rot:st.rot,duration:st.duration,targets:st.targets,iterations:st.iterations,consumes:st.consumes,buffs:st.buffs,variation:st.variation,seed:seed};
 var q=SimCore.buildRequest(SD,st.build,o);if(bonus){var p=q.raid.parties[0].players[0],s=(p.bonusStats&&p.bonusStats.stats)||[];for(var i=0;i<41;i++)s[i]=s[i]||0;s[bonus[0]]+=bonus[1];p.bonusStats={stats:s}}return q}
function key(){return JSON.stringify([st.build,st.phase,st.gear,st.race,st.talents,st.rot,st.duration,st.targets,st.consumes,st.buffs,st.variation])}
function prog(t){var e=$('smprog');if(e)e.textContent=t}
function errText(r){if(!r)return 'The sim stopped.';if(r.stage==='gate'&&r.refusals)return 'The engine cannot sim part of this setup yet: '+r.refusals.map(function(x){return x.reason||x.code}).slice(0,3).join('; ');return (r.reason||'The sim stopped.')+(r.code&&r.code!=='request'?' ('+r.code+')':'')}
function run(){if(busy)return;busy=true;abort=false;rerender();var seed=Math.floor(Math.random()*1e9),k=key();
 var b=SD.builds[st.build],edited=JSON.stringify(st.gear)!==JSON.stringify(b[st.phase]);
 prog('Starting…');
 runChunks(req(seed),st.iterations,function(f){prog('Simming… '+Math.round(f*100)+'%')}).then(function(rs){var R=merge(rs);R.build=st.build;R.phase=st.phase;R.targets=st.targets;R.key=k;R.edited=edited;R.seed=seed;last=R;busy=false;rerender();fillNames(R);prog('');var e=$('smres');if(e&&e.scrollIntoView)e.scrollIntoView({behavior:'smooth',block:'start'})},function(r){busy=false;rerender();prog(errText(r))})}
function runWeights(){var b=SD.builds[st.build];if(busy||!last||!b.sw)return;busy=true;rerender();
 var names=['Strength','Agility','Stamina','Intellect','HealingPower','SpellDamage','ArcaneDamage','FireDamage','FrostDamage','HolyDamage','NatureDamage','ShadowDamage','SpellHitRating','SpellCritRating','SpellHasteRating','SpellPiercing','Spirit','AttackPower','RangedAttackPower','FeralAttackPower','MeleeHitRating','MeleeCritRating','MeleeHasteRating','ArmorPenetration','ExpertiseRating','DefenseRating','BlockRating','BlockValue','DodgeRating','ParryRating','Armor','BonusArmor','Health','Mana','MP5'];
 var stats=b.sw.stats.map(function(s){return names.indexOf(s.replace(/^Stat/,''))}).filter(function(i){return i>=0}),ref=names.indexOf(b.sw.reference.replace(/^Stat/,''));
 var it=Math.max(2000,Math.min(st.iterations,5000)),seed=last.seed||7,base=null,rows=[],i=0,saveIt=st.iterations;st.iterations=it;
 function nx(){if(i>stats.length){fin();return}var bonus=i===0?null:[stats[i-1],STD[stats[i-1]]||10];prog('Stat weights: sim '+(i+1)+' of '+(stats.length+1)+'…');
  runChunks(req(seed,bonus),it).then(function(rs){var R=merge(rs);if(i===0)base=R;else rows.push({idx:bonus[0],name:ST[bonus[0]],amt:bonus[1],per:(R.mean-base.mean)/bonus[1]});i++;nx()},function(r){st.iterations=saveIt;busy=false;rerender();prog(errText(r))})}
 function fin(){st.iterations=saveIt;var rr=rows.filter(function(r){return r.idx===ref})[0]||rows[0];var d=rr&&rr.per>0?rr.per:1;rows.forEach(function(r){r.w=r.per/d});weights={key:last.key,rows:rows,refName:ST[rr?rr.idx:ref],metric:last.metric==='hps'?'HPS':'DPS'};busy=false;rerender();prog('')}
 nx()}
function importWS(txt){var j;try{j=JSON.parse(txt)}catch(e){return 'That is not valid JSON.'}
 var p=j.player||(j.raid&&j.raid.parties&&j.raid.parties[0].players[0])||(j.raidSimRequest&&j.raidSimRequest.raid.parties[0].players[0])||(j.equipment?j:null);if(!p)return 'No player found in that export.';
 if(p.class&&p.class!==st.cls){var cand=builds(p.class);if(cand.length)setBuild(cand[0])}
 var items=(p.equipment&&p.equipment.items)||[];if(!items.length)return 'The export has no gear.';
 st.gear=SLOT.map(function(_,i){var x=items[i]||{};return [x.id||0,x.enchant||0]});if(p.race&&SD.builds[st.build].hr.indexOf(p.race)>=0)st.race=p.race;if(p.talentsString)st.talents=p.talentsString;last=null;weights=null;
 var unk=st.gear.filter(function(g){return g[0]&&!ITM[g[0]]}).length;return 'Loaded '+items.filter(function(x){return x&&x.id}).length+' items.'+(unk?' '+unk+' of them are not in the sim\'s item list, so the sim may refuse them.':'')}
function rerender(){var r=$('simroot');if(!r)return;var y=window.scrollY,a=document.activeElement&&document.activeElement.id;r.innerHTML=view();if(a&&$(a))try{$(a).focus({preventScroll:true})}catch(e){}window.scrollTo(0,y)}
function bind(){var r=$('simroot');if(!r||r.dataset.b)return;r.dataset.b='1';
 r.addEventListener('change',function(e){var t=e.target;
  if(t.id==='smc'){setBuild(builds(t.value)[0]);rerender()}
  else if(t.id==='sms'){setBuild(t.value,true);rerender()}
  else if(t.id==='smrace'){st.race=t.value}
  else if(t.id==='smdur'){st.duration=+t.value}else if(t.id==='smtg'){st.targets=+t.value}else if(t.id==='smit'){st.iterations=+t.value}
  else if(t.id==='smrot'){st.rot=t.value}else if(t.id==='smvar'){st.variation=+t.value}
  else if(t.id==='smcon'){st.consumes=t.checked}else if(t.id==='smbuf'){st.buffs=t.checked}
  else if(t.classList.contains('sm-en')){var sl=+t.getAttribute('data-sl');st.gear[sl]=[st.gear[sl][0],+t.value]}});
 r.addEventListener('input',function(e){if(e.target.id==='smt')st.talents=e.target.value;if(e.target.id==='smq'){$('smr').innerHTML=pickRows(pick,e.target.value)}});
 r.addEventListener('click',function(e){var t=e.target.closest('button');if(!t||t.disabled)return;
  if(t.getAttribute('data-seg')==='phase'){var v=t.getAttribute('data-v');if(SD.builds[st.build][v]){st.phase=v;st.gear=JSON.parse(JSON.stringify(SD.builds[st.build][v]));last=null;weights=null;pick=-1;rerender()}}
  else if(t.classList.contains('sm-chg')){var sl=+t.getAttribute('data-sl');pick=pick===sl?-1:sl;rerender();var q=$('smq');if(q)q.focus()}
  else if(t.hasAttribute('data-pick')){var id=+t.getAttribute('data-pick'),old=st.gear[pick]||[0,0],en=old[1];
   if(!id)st.gear[pick]=[0,0];else st.gear[pick]=[id,en];if(pick===14&&id&&ITM[id]&&ITM[id][2]==='x2')st.gear[15]=[0,0];pick=-1;rerender()}
  else if(t.id==='smgo')run();else if(t.id==='smsw')runWeights();
  else if(t.id==='smpgo'){var m=importWS($('smpaste').value);rerender();var d=r.querySelector('.sm-imp');if(d)d.open=true;$('smpmsg').textContent=m}})}
window.simPage=function(){return '<div class="page-h"><div class="k">Sim</div><h1>Quick Sim</h1><div class="r">DPS and HPS for your gear, in your browser</div></div><p class="lead">Pick your class and spec, start from this guide\'s best in slot gear, then change any slot to match what you wear. The sim fights a level 63 raid boss thousands of times and averages the result. It runs on MythicSim\'s open-source Forever engine, here in your browser, so nothing is uploaded. Starting setups, rotations and consumables are this guide\'s defaults, so numbers can differ a little from MythicSim\'s own site.</p><div id="simroot"><p class="lead" id="simload" role="status">Loading the sim…</p></div>'};
window.simInit=function(){load().then(function(){if(!st)initState();bind();rerender()})};
})();
