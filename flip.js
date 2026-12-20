/* Gold flipping page for charitywork-wow.com
   Self-contained: data + styles + renderer. Loaded by index.html (defer).
   Snapshot: US PvP Horde auction house, 19 Dec 2026 evening ET. Source: wowauctions.net.
   Not part of the 6-hour price refresh. */
(function(){
var SNAP='19 Dec 2026';
/* Average price of an item by hour of day (Eastern), relative to its own 24-hour average, x1000.
   43 items, 9 days of hourly prices. Index 0 = 12 AM. */
var HR=[1004,994,982,976,981,983,983,983,978,978,987,978,983,987,1002,983,980,989,1020,1030,1053,1060,1029,1010].map(function(v){return v/1000});
/* i=id n=name ic=icon g=group(s steady,m margin,v volume) b=buy s=sell p=profit each d=sold/day t=sell-through% w=7-day change% h=hourly shape x1000 */
var D=[
{i:279264,n:"Heavy Thorium Gauntlets",ic:"inv_gauntlets_28",g:"s",b:220,s:300.22,p:65.2,d:6,t:63,w:-19},
{i:274273,n:"Flask of Natural Accuracy",ic:"inv_potionc_5",g:"s",b:28.98,s:36.8,p:5.98,d:286,t:41,w:8},
{i:274276,n:"Flask of Natural Swiftness",ic:"inv_potionc_4",g:"s",b:31.8,s:41.43,p:7.56,d:185,t:57,w:27},
{i:287020,n:"Defias Enforcer's Chest",ic:"inv_chest_leather_08",g:"s",b:40.96,s:50.72,p:7.22,d:29,t:57,w:1},
{i:273120,n:"Blueprint: Seed Hybridizer",ic:"inv_garrison_blueprints3",g:"s",b:16,s:21.65,p:4.57,d:18,t:42,w:-6},
{i:287040,n:"Dinosaur Hide Belt",ic:"inv_belt_09",g:"m",b:100.12,s:190.35,p:80.71,d:13,t:46,w:null},
{i:279248,n:"Libram of Infusion",ic:"inv_misc_book_13",g:"m",b:169.99,s:248.63,p:66.21,d:26,t:62,w:-42},
{i:279251,n:"Idol of the Ursine Twins",ic:"inv_misc_idol_04",g:"m",b:175,s:256.34,p:68.52,d:18,t:60,w:-51},
{i:14554,n:"Cloudkeeper Legplates",ic:"inv_pants_04",g:"m",b:110.59,s:168.48,p:49.47,d:13,t:45,w:-20},
{i:18518,n:"Pattern: Hide of the Wild",ic:"inv_scroll_04",g:"m",b:140.9,s:195.85,p:45.16,d:13,t:66,w:-32},
{i:287033,n:"Furbolg Berserker's Boots",ic:"inv_boots_chain_08",g:"m",b:160.01,s:205.2,p:34.93,d:21,t:57,w:-43},
{i:13512,n:"Flask of Supreme Power",ic:"inv_potion_41",g:"v",b:18.2,s:28.95,p:9.31,d:1552,t:53,w:-37,h:[995,969,972,968,975,972,964,975,971,970,975,992,988,993,985,1014,991,999,1017,1077,1105,1056,1033,996]},
{i:13511,n:"Flask of Distilled Wisdom",ic:"inv_potion_97",g:"v",b:19.35,s:29.75,p:8.91,d:944,t:48,w:-37,h:[984,971,960,956,958,958,954,985,974,981,980,986,994,979,986,993,1002,998,1032,1084,1130,1072,1050,1004]},
{i:13510,n:"Flask of the Titans",ic:"inv_potion_62",g:"v",b:17.62,s:27.56,p:8.56,d:940,t:43,w:-39,h:[1007,989,979,976,968,964,964,966,969,973,970,979,982,990,991,996,979,986,1011,1077,1097,1079,1057,1020]},
{i:13468,n:"Black Lotus",ic:"inv_misc_herb_blacklotus",g:"v",b:7.76,s:12.47,p:4.09,d:3415,t:68,w:-29,h:[974,955,954,948,964,965,970,980,991,1003,998,1000,1017,1026,1024,1011,1006,1059,1031,1057,1001,1018,1019,975]},
{i:250337,n:"Elixir of the Owl",ic:"inv_potion_164",g:"v",b:1.55,s:2.52,p:0.84,d:2675,t:50,w:-44,h:[1043,958,947,959,963,968,968,962,962,970,964,932,956,963,962,1014,992,948,1024,1078,1141,1147,1081,1062]},
{i:13444,n:"Major Mana Potion",ic:"inv_potion_76",g:"v",b:1.12,s:1.63,p:0.43,d:9315,t:57,w:-40,h:[978,963,941,955,973,970,953,959,964,964,957,971,980,981,979,988,966,982,1028,1112,1136,1140,1070,1029]}
];
var GN={s:'Steady picks',m:'Big margin',v:'High volume'};
var GD={s:'Prices hold within a few percent of normal. Safest.',m:'Gear and patterns. Few sales a day, but each flip pays 35 to 80 gold.',v:'Flasks, elixirs and herbs. Small profit each, thousands sold a day.'};
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function hh(i){var h=i%12||12;return h+(i<12?' AM':' PM')}
function gold(v){
 if(v<1)return Math.round(v*100)+'<i class="fl-c s"></i>';
 var g=Math.floor(v+1e-9),s=Math.round((v-g)*100);if(s>=100){g++;s=0}
 if(v>=100||s===0)return g+'<i class="fl-c g"></i>';
 return g+'<i class="fl-c g"></i>'+(s<10?'0':'')+s+'<i class="fl-c s"></i>'}
function roi(o){return o.p/o.b*100}
function nowHour(){try{var p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hour12:false}).format(new Date());return (+p)%24}catch(e){return -1}}
var CSS='.fl{--buy:#6cc57a;--buyd:#244a2b;--sell:#f0c35a;--selld:#5a431a;--warn:#e0602a}'+
'.fl h2.sec{margin-top:34px}'+
'.fl-c{display:inline-block;width:.62em;height:.62em;border-radius:50%;margin:0 .32em 0 .12em;vertical-align:.02em;box-shadow:inset 0 -1px 0 rgba(0,0,0,.35)}'+
'.fl-c.g{background:radial-gradient(circle at 35% 30%,#fff3b0,#e5b73a 55%,#9a6f12)}.fl-c.s{background:radial-gradient(circle at 35% 30%,#fff,#c3cad2 55%,#79828c)}'+
'.fl-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:6px 0 4px}'+
'.fl-step{background:var(--iron);border:1px solid var(--line);border-top:5px solid var(--c);padding:14px 16px 16px;position:relative}'+
'.fl-step .n{font:700 13px "Barlow Condensed",sans-serif;letter-spacing:.14em;color:var(--c);text-transform:uppercase}'+
'.fl-step b{display:block;font:400 34px/1.05 "Pirata One",serif;margin:4px 0 6px;color:var(--bone)}'+
'.fl-step p{margin:0;color:var(--mute);font-size:15px}'+
'.fl-step .big{color:var(--c);font:600 22px "Barlow Condensed",sans-serif;letter-spacing:.03em}'+
'@media(max-width:760px){.fl-steps{grid-template-columns:1fr}}'+
/* clock */
'.fl-chart{background:linear-gradient(180deg,#1d1511,#171210);border:1px solid var(--line);padding:16px 14px 12px}'+
'.fl-say{display:flex;flex-wrap:wrap;gap:10px 22px;margin:0 0 14px;align-items:center}'+
'.fl-say .stat{font:600 15px "Barlow Condensed",sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--mute)}'+
'.fl-say .stat b{display:block;font:400 30px/1 "Pirata One",serif;letter-spacing:.01em;text-transform:none}'+
'.fl-say .stat.buy b{color:var(--buy)}.fl-say .stat.sell b{color:var(--sell)}.fl-say .stat.gap b{color:var(--bone)}'+
'.fl-bars{position:relative;display:grid;grid-template-columns:repeat(24,1fr);gap:3px;height:210px}'+
'.fl-bars:before{content:"";position:absolute;left:0;right:0;top:50%;border-top:2px dashed #6b5a49}'+
'.fl-col{position:relative;display:flex;flex-direction:column}.fl-col .up,.fl-col .dn{flex:1;display:flex}'+
'.fl-col .up{align-items:flex-end}.fl-col .dn{align-items:flex-start}'+
'.fl-col i{display:block;width:100%;border-radius:3px 3px 0 0;min-height:2px}'+
'.fl-col .dn i{border-radius:0 0 3px 3px}'+
'.fl-col.buy i{background:linear-gradient(0deg,#3d8b4a,var(--buy))}.fl-col.sell i{background:linear-gradient(0deg,#c78d1c,var(--sell))}.fl-col.mid i{background:#6e6354}'+
'.fl-col.now:after{content:"NOW";position:absolute;top:-2px;left:50%;transform:translateX(-50%);font:700 11px "Barlow Condensed",sans-serif;letter-spacing:.08em;background:var(--bone);color:#150f0c;padding:0 5px;border-radius:2px;z-index:2}'+
'.fl-col.now{outline:2px solid var(--bone);outline-offset:1px;border-radius:3px}'+
'.fl-zones{display:grid;grid-template-columns:repeat(24,1fr);gap:3px;margin-top:6px}'+
'.fl-zones span{height:22px;font:700 12px/22px "Barlow Condensed",sans-serif;letter-spacing:.06em;text-align:center;color:#101;white-space:nowrap;overflow:hidden;border-radius:2px}'+
'.fl-zones .b{background:var(--buy);grid-column:2 / 18}.fl-zones .s{background:var(--sell);grid-column:19 / 24}'+
'.fl-hrs{display:grid;grid-template-columns:repeat(24,1fr);gap:3px;margin-top:6px;color:var(--mute);font:600 12px "Barlow Condensed",sans-serif}'+
'.fl-hrs span{text-align:left;white-space:nowrap}.fl-axis{display:flex;justify-content:space-between;color:var(--mute);font-size:13px;margin:0 0 4px}'+
'.fl-now{margin:12px 0 0;padding:10px 14px;border-left:4px solid var(--c,#8a7a66);background:#1f1713;font-size:17px}'+
'.fl-now b{color:var(--c)}'+
/* filter */
'.fl-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 6px}.fl-tabs .chip{cursor:pointer;font-size:16px;padding:6px 14px}'+
'.fl-gd{color:var(--mute);margin:0 0 12px;min-height:24px}'+
/* cards */
'.fl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}'+
'.fl-card{background:var(--iron);border:1px solid var(--line);padding:14px;display:flex;flex-direction:column;gap:12px;position:relative}'+
'.fl-card:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--gc)}'+
'.fl-card.g-s{--gc:#6cc57a}.fl-card.g-m{--gc:#e8c677}.fl-card.g-v{--gc:#5aa9e6}'+
'.fl-top{display:flex;gap:12px;align-items:center}'+
'.fl-ic{width:52px;height:52px;flex:none;border:2px solid #7a5f2a;border-radius:6px;background:#0d0a09 center/cover;overflow:hidden;box-shadow:0 0 0 1px #000,0 2px 8px #000a}'+
'.fl-ic img{display:block;width:100%;height:100%}'+
'.fl-top h3{font:400 24px/1.1 "Pirata One",serif;letter-spacing:.01em}.fl-top h3 a{color:var(--bone);text-decoration:none}.fl-top h3 a:hover{color:#fff;text-decoration:underline}'+
'.fl-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}'+
'.fl-tag{font:700 12px "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:1px 8px;border-radius:2px;background:#2b211b;color:var(--mute)}'+
'.fl-tag.ok{background:#1f3a25;color:#a9e3b3}.fl-tag.am{background:#4a3513;color:#ffd58a}.fl-tag.rd{background:#4d1d14;color:#ffb199}.fl-tag.bl{background:#16344d;color:#a9d6f5}'+
'.fl-pr{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:stretch}'+
'.fl-pb{padding:8px 10px;border-radius:4px}.fl-pb small{display:block;font:700 12px "Barlow Condensed",sans-serif;letter-spacing:.1em;text-transform:uppercase}'+
'.fl-pb b{display:block;font:600 27px/1.15 "Barlow Condensed",sans-serif;white-space:nowrap}'+
'.fl-pb.buy{background:var(--buyd);color:#c9f0cf}.fl-pb.buy small{color:var(--buy)}'+
'.fl-pb.sell{background:var(--selld);color:#ffe7ae}.fl-pb.sell small{color:var(--sell)}'+
'.fl-ar{align-self:center;color:var(--mute);font-size:22px}'+
'.fl-win{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.fl-win .big{font:600 30px/1 "Barlow Condensed",sans-serif;color:var(--sell);white-space:nowrap}.fl-win .big:before{content:"+"}.fl-win span{color:var(--mute);font-size:14px}'+
'.fl-meter{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--mute)}'+
'.fl-pips{display:inline-flex;gap:3px}.fl-pips i{width:14px;height:8px;border-radius:2px;background:#3a2e26}.fl-pips i.on{background:var(--brass2)}'+
'.fl-meter b{color:var(--bone);font-weight:600}'+
'.fl-spark{margin-top:-2px}.fl-spark svg{display:block;width:100%;height:46px}.fl-spark p{margin:2px 0 0;font-size:13px;color:var(--mute)}.fl-spark p b{color:var(--bone)}'+
'.fl-gear{margin:0;font-size:13px;color:var(--mute);border-top:1px dashed var(--line);padding-top:8px}'+
/* roi */
'.fl-roi{display:grid;gap:7px}.fl-row{display:grid;grid-template-columns:30px minmax(100px,230px) 1fr;gap:10px;align-items:center}'+
'.fl-row .ic{width:30px;height:30px;border:1px solid #7a5f2a;border-radius:4px;overflow:hidden;background:#0d0a09}.fl-row .ic img{display:block;width:100%;height:100%}'+
'.fl-row .nm{font-size:15px;line-height:1.15}.fl-row .tr{height:26px;background:#1a1411;border-radius:3px;position:relative}'+
'.fl-row .tr i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,var(--gc2),var(--gc))}'+
'.fl-row .tr em{position:absolute;left:8px;top:0;line-height:26px;font:700 14px "Barlow Condensed",sans-serif;font-style:normal;color:#120d0b;letter-spacing:.03em;white-space:nowrap}'+
'.fl-row .tr em.out{color:var(--bone);left:auto}'+
'.fl-row.g-s{--gc:#6cc57a;--gc2:#3d8b4a}.fl-row.g-m{--gc:#f0c35a;--gc2:#c78d1c}.fl-row.g-v{--gc:#6bb4ee;--gc2:#2f78b3}'+
'.fl-key{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;color:var(--mute);margin:0 0 10px}.fl-key span:before{content:"";display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--k);margin-right:6px;vertical-align:-1px}'+
'@media(max-width:560px){.fl-row{grid-template-columns:30px 1fr}.fl-row .tr{grid-column:1 / -1}}'+
/* warns */
'.fl-warn{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.fl-w{background:#1f1713;border:1px solid var(--line);border-top:4px solid var(--warn);padding:12px 14px}.fl-w b{display:block;font:400 22px "Pirata One",serif;margin-bottom:4px}.fl-w p{margin:0;font-size:15px;color:var(--mute)}'+
'@media(max-width:760px){.fl-warn{grid-template-columns:1fr}}'+
'.fl-foot{margin-top:22px;color:var(--mute);font-size:14px;max-width:80ch}';
function ensureCss(){if(document.getElementById('fl-css'))return;var s=document.createElement('style');s.id='fl-css';s.textContent=CSS;document.head.appendChild(s)}
function icon(o,cls){
 var src='https://wow.zamimg.com/images/wow/icons/large/'+o.ic+'.jpg';
 return '<span class="'+cls+'"><img src="'+src+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=\'icons/i'+o.i+'.jpg\';this.onerror=function(){this.style.display=\'none\'}"></span>'}
function pips(d){var n=d<10?1:d<50?2:d<300?3:d<2000?4:5;var h='<span class="fl-pips">';for(var i=1;i<=5;i++)h+='<i'+(i<=n?' class="on"':'')+'></i>';return h+'</span>'}
function pace(d){return d<15?'Slow seller':d<300?'Steady seller':'Fast seller'}
function trend(w){
 if(w==null)return '<span class="fl-tag bl">New this week</span>';
 if(w<=-30)return '<span class="fl-tag rd">&#9660; '+Math.abs(w)+'% this week: buy small</span>';
 if(w<=-10)return '<span class="fl-tag am">&#9660; '+Math.abs(w)+'% this week</span>';
 if(w>=10)return '<span class="fl-tag ok">&#9650; '+w+'% this week</span>';
 return '<span class="fl-tag ok">Steady this week</span>'}
function spark(h){
 var W=240,H=46,mn=Math.min.apply(0,h),mx=Math.max.apply(0,h),pad=5,pts=[],lo=0,hi=0;
 h.forEach(function(v,i){var x=pad+i*(W-2*pad)/23,y=H-pad-(v-mn)/(mx-mn||1)*(H-2*pad);pts.push([x,y]);if(v<h[lo])lo=i;if(v>h[hi])hi=i});
 var line=pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ');
 var area='M'+pts[0][0]+','+H+' L'+line.replace(/ /g,' L')+' L'+pts[23][0]+','+H+' Z';
 var s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Price by hour of day"><path d="'+area+'" fill="rgba(232,198,119,.14)"/><polyline points="'+line+'" fill="none" stroke="#e8c677" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'+
 '<circle cx="'+pts[lo][0]+'" cy="'+pts[lo][1]+'" r="5" fill="#6cc57a" stroke="#0d0a09" stroke-width="2"/><circle cx="'+pts[hi][0]+'" cy="'+pts[hi][1]+'" r="5" fill="#f0c35a" stroke="#0d0a09" stroke-width="2"/></svg>';
 return '<div class="fl-spark">'+s+'<p>Price through the day. <b style="color:#6cc57a">Cheapest about '+hh(lo)+'</b> &middot; <b style="color:#f0c35a">dearest about '+hh(hi)+'</b></p></div>'}
function card(o){
 var h='<div class="fl-card g-'+o.g+'" data-g="'+o.g+'"><div class="fl-top">'+icon(o,'fl-ic')+'<div><h3><a href="https://www.wowhead.com/forever/item='+o.i+'" target="_blank" rel="noopener">'+esc(o.n)+'</a></h3><div class="fl-tags">'+trend(o.w)+'</div></div></div>';
 h+='<div class="fl-pr"><div class="fl-pb buy"><small>Buy at or under</small><b>'+gold(o.b)+'</b></div><span class="fl-ar" aria-hidden="true">&#10140;</span><div class="fl-pb sell"><small>Sell at</small><b>'+gold(o.s)+'</b></div></div>';
 h+='<div class="fl-win"><span class="big">'+gold(o.p)+'</span><span>profit each, after the 5% AH cut</span></div>';
 h+='<div class="fl-meter">'+pips(o.d)+'<span><b>'+pace(o.d)+'</b> &middot; about '+o.d.toLocaleString('en-US')+' a day</span></div>';
 if(o.h)h+=spark(o.h.map(function(v){return v/1000}));
 else h+='<p class="fl-gear">Only a few are listed at a time, so buy it whenever one shows up under the buy price, then list it for the evening.</p>';
 return h+'</div>'}
function clock(){
 var dev=HR.map(function(v){return (v-1)*100}),lo=0,hi=0;dev.forEach(function(v,i){if(v<dev[lo])lo=i;if(v>dev[hi])hi=i});
 var gap=(HR[hi]/HR[lo]-1)*100,MAX=6.5,now=nowHour();
 var cols='';
 dev.forEach(function(v,i){
  var z=v>=1.5?'sell':v<=-1?'buy':'mid',pct=Math.min(100,Math.abs(v)/MAX*100).toFixed(1);
  var bar='<i style="height:'+pct+'%"></i>';
  cols+='<div class="fl-col '+z+(i===now?' now':'')+'" title="'+hh(i)+': '+(v>0?'+':'')+v.toFixed(1)+'% vs the day\'s average"><div class="up">'+(v>0?bar:'')+'</div><div class="dn">'+(v<0?bar:'')+'</div></div>'});
 var hrs='';for(var i=0;i<24;i++)hrs+='<span>'+(i%3===0?(i%12||12)+(i<12?'a':'p'):'')+'</span>';
 var zones='<div class="fl-zones"><span class="b">BUY ZONE</span><span class="s">SELL</span></div>';
 var msg='';
 if(now>=0){var v=dev[now],c,t;
  if(v>=1.5){c='var(--sell)';t='It is <b>'+hh(now)+'</b> Eastern: prices are high. <b>Sell now</b>: list what you bought earlier.'}
  else if(v<=-1){c='var(--buy)';t='It is <b>'+hh(now)+'</b> Eastern: prices are low. <b>Buy now</b>, then hold for tonight.'}
  else{c='#b9a98f';t='It is <b>'+hh(now)+'</b> Eastern: prices are in between. Buy only real bargains, or wait for 6 PM to sell.'}
  msg='<div class="fl-now" style="--c:'+c+'">'+t+'</div>'}
 return '<div class="fl-chart"><div class="fl-say"><div class="stat buy"><b>'+hh(lo)+'</b>cheapest hour ('+dev[lo].toFixed(1)+'%)</div><div class="stat sell"><b>'+hh(hi)+'</b>dearest hour (+'+dev[hi].toFixed(1)+'%)</div><div class="stat gap"><b>about '+Math.round(gap)+'%</b>cheapest to dearest, on average</div></div>'+
 '<div class="fl-axis"><span>&#9650; Above the line = pricier than the day\'s average</span><span>&#9660; Below = cheaper</span></div>'+
 '<div class="fl-bars">'+cols+'</div>'+zones+'<div class="fl-hrs">'+hrs+'</div>'+msg+'</div>'}
function roiChart(){
 var L=D.slice().sort(function(a,b){return roi(b)-roi(a)}),mx=roi(L[0]);
 var h='<div class="fl-key"><span style="--k:#6cc57a">Steady</span><span style="--k:#f0c35a">Big margin</span><span style="--k:#6bb4ee">High volume</span></div><div class="fl-roi">';
 L.forEach(function(o){var r=roi(o),w=Math.max(8,r/mx*100),inside=w>34;
  h+='<div class="fl-row g-'+o.g+'">'+icon(o,'ic')+'<div class="nm">'+esc(o.n)+'</div><div class="tr"><i style="width:'+w.toFixed(1)+'%"></i><em'+(inside?'':' class="out" style="left:calc('+w.toFixed(1)+'% + 8px)"')+'>+'+Math.round(r)+' gold per 100 spent</em></div></div>'});
 return h+'</div>'}
window.flipPage=function(){
 ensureCss();
 var h='<div class="fl" style="--cc:#e8c677"><div class="page-h"><div class="k">Auction house &middot; Gold making</div><h1>Gold flipping</h1><div class="r">Buy low, sell high. US PvP Horde auction house, snapshot '+SNAP+'</div></div>';
 h+='<p class="lead">Flipping means buying an item cheap and relisting it dearer. These are the items that moved best in the last 7 days, and the times of day when they are cheapest and priciest. All profits already include the 5% auction house cut.</p>';
 h+='<div class="fl-steps"><div class="fl-step" style="--c:#6cc57a"><div class="n">Step 1</div><b>Buy by day</b><p>Anything listed <span class="big">under its buy price</span> before about 5 PM Eastern.</p></div>'+
 '<div class="fl-step" style="--c:#c9a24a"><div class="n">Step 2</div><b>Hold it</b><p>Do not list at the daytime price. Wait for the evening raid-prep rush.</p></div>'+
 '<div class="fl-step" style="--c:#f0c35a"><div class="n">Step 3</div><b>Sell at night</b><p>List between <span class="big">6 and 10 PM</span> Eastern, at the sell price shown on each card.</p></div></div>';
 h+='<h2 class="sec">The best time of day</h2><p class="lead">Each bar is how much dearer or cheaper an average item is at that hour, compared with its own price that day. 43 items, 9 days of hourly prices.</p>'+clock();
 h+='<h2 class="sec">What to flip</h2><p class="lead">Tap an item name to open it on Wowhead. Items that fell hard this week are marked: buy a few at a time, because a falling price can erase the margin.</p>';
 h+='<div class="fl-tabs" id="fl-tabs"><a class="chip on" href="#gold-flipping" data-g="">All '+D.length+'</a>'+['s','m','v'].map(function(k){return '<a class="chip" href="#gold-flipping" data-g="'+k+'">'+GN[k]+'</a>'}).join('')+'</div><p class="fl-gd" id="fl-gd">Every pick, sorted by group.</p>';
 h+='<div class="fl-grid" id="fl-grid">'+['s','m','v'].map(function(k){return D.filter(function(o){return o.g===k}).map(card).join('')}).join('')+'</div>';
 h+='<h2 class="sec">Best return for your gold</h2><p class="lead">How much profit you make for every 100 gold you spend on buying. Gear and patterns pay the most per gold, but sell slowly. Flasks and herbs pay less per gold but move all day.</p>'+roiChart();
 h+='<h2 class="sec">Before you spend</h2><div class="fl-warn"><div class="fl-w"><b>Prices are falling</b><p>Herb and potion prices dropped after the 14 and 17 to 18 Dec hotfixes that cut recipe reagent counts. Do not stockpile more than a day or two.</p></div>'+
 '<div class="fl-w"><b>Thin markets</b><p>Gear often has only 3 to 10 listed. Sales per day are the site\'s estimate, and we only see the lowest listing, not how many are behind it.</p></div>'+
 '<div class="fl-w"><b>Short history</b><p>Forever launched on 4 Nov and only about 9 days of hourly prices exist. The evening peak showed up on every flask and potion tested, but treat the exact hours as a guide.</p></div></div>';
 h+='<p class="fl-foot">Snapshot taken '+SNAP+' in the evening, Eastern time, from WoWAuctions (US PvP Horde, 7,118 items scanned, 43 checked hour by hour). Unlike the other pages, these figures are not refreshed every 6 hours, so check the live price in the auction house before you buy. Buy at or under = the cheapest listing when scanned. Sell at = the lower of the current market value and the 30-day median.</p></div>';
 return h};
window.flipInit=function(){
 var t=document.getElementById('fl-tabs');if(!t)return;
 t.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;e.preventDefault();
  var k=a.getAttribute('data-g'),cs=t.querySelectorAll('a');for(var i=0;i<cs.length;i++)cs[i].classList.toggle('on',cs[i]===a);
  var cards=document.querySelectorAll('#fl-grid .fl-card');for(var j=0;j<cards.length;j++)cards[j].style.display=(!k||cards[j].getAttribute('data-g')===k)?'':'none';
  document.getElementById('fl-gd').textContent=k?GD[k]:'Every pick, sorted by group.'})};
if(location.hash==='#gold-flipping'&&typeof route==='function')route();
})();
