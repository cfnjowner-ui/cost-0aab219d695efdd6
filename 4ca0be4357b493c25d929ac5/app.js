/* CF NJ Ops Cost Focus Board v2 (Live + Big Rocks in v2.js). Data: data.js (built by pipeline/build_data.py) or, when hosted, data.enc.json (AES-GCM, access code). */
'use strict';
var D=null, VIEW='live', SEL=null;
var LS={w:'ccb_weights_v1',a:'ccb_attain_v1',p:'ccb_projects_v1',m:'ccb_sizemode_v1',k:'ccb_code_v1'};
var KEYS=[['control','Controllability','How much Cliff and his team decide this cost (5 = fully)'],['lead_time','Lead time','How fast a change shows up in the numbers (5 = next month)'],['effort','Effort','How little work it takes (5 = a phone call)'],['known_fix','Known fix','Is there a specific, already-identified fix? (5 = yes, sized)']];
var STATUSES=['Idea','Planned','In progress','Done','Parked'];
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function usd(x){if(x==null||isNaN(x))return '—';var a=Math.abs(x),s=x<0?'-':'';return s+'$'+(a>=1e6?(a/1e6).toFixed(2)+'M':a>=1e4?Math.round(a/1e3)+'K':a>=1e3?(a/1e3).toFixed(1)+'K':Math.round(a))}
function usdF(x){return x==null?'—':(x<0?'-':'')+'$'+Math.round(Math.abs(x)).toLocaleString()}
function pc(x,d){return x==null?'—':x.toFixed(d==null?1:d)+'%'}
function EST(){return '<span class="est">EST</span>'}
function load(k,def){try{var v=localStorage.getItem(k);return v?JSON.parse(v):def}catch(e){return def}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
/* ---------- optional encrypted mode (same scheme as the Ops/Sales boards) ---------- */
function b64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
async function decrypt(blob,code){var base=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
 var k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(blob.salt),iterations:blob.iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
 var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(blob.iv)},k,b64(blob.ct));return JSON.parse(new TextDecoder().decode(pt))}
async function boot(){
 if(window.BOARD_DATA){D=window.BOARD_DATA;return start()}
 var blob; try{blob=await (await fetch('data.enc.json',{cache:'no-store'})).json()}catch(e){$('#sub').textContent='No data found';return}
 var code=(location.hash.match(/k=([^&]+)/)||[])[1]||sessionStorage.getItem(LS.k);
 if(code){try{D=await decrypt(blob,decodeURIComponent(code));sessionStorage.setItem(LS.k,decodeURIComponent(code));history.replaceState(null,'',location.pathname+location.search);return start()}catch(e){sessionStorage.removeItem(LS.k)}}
 $('#lock').classList.remove('hidden');
 $('#lockform').onsubmit=async function(ev){ev.preventDefault();try{D=await decrypt(blob,$('#code').value);sessionStorage.setItem(LS.k,$('#code').value);$('#lock').classList.add('hidden');start()}catch(e){$('#lockerr').textContent='Wrong access code'}}
}
/* ---------- scoring ---------- */
function W(){return Object.assign({},D.weights,load(LS.w,{}))}
function attainOf(l){var o=load(LS.a,{})[l.id];return Object.assign({},l.attain,o||{})}
function score(l){var w=W(),a=attainOf(l),s=0,t=0;KEYS.forEach(function(k){var x=+a[k[0]]||1;s+=(+w[k[0]]||0)*(x-1)/4;t+=(+w[k[0]]||0)});return t?Math.round(s/t*100):0}
function sizeMode(){return load(LS.m,'best')}
function size(l){if(l.hidden_amount)return null;var b=Math.max(0,l.gap_vs_best||0),p=Math.max(0,l.gap_vs_prior_year||0),m=sizeMode();return m==='prior'?p:m==='max'?Math.max(b,p):b}
function ranked(){return D.lines.filter(function(l){return !l.hidden_amount}).map(function(l){var s=size(l),a=score(l);return {l:l,size:s,att:a,prize:s*a/100}}).sort(function(x,y){return y.prize-x.prize})}
function modeLabel(){return {best:'gap to own best-quartile months',prior:'gap to last year\'s run rate',max:'higher of best-quartile and last-year gap'}[sizeMode()]}
/* ---------- shell ---------- */
function start(){
 $('#sub').innerHTML='Trailing 12 closed months: '+esc(D.window.months[0])+' – '+esc(D.window.months[11])+' · built '+esc(D.built)+' · cost lines in the ops allowance only';
 document.querySelectorAll('#tabs button').forEach(function(b){b.onclick=function(){go(b.dataset.t)}});
 var q=new URLSearchParams(location.search); if(q.get('view'))VIEW=q.get('view'); if(q.get('line'))SEL=q.get('line');
 go(VIEW);
}
function go(t){if(t==='proj')t='rocks';VIEW=t;document.querySelectorAll('#tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.t===t)});
 if(!D.live&&(t==='live'||t==='rocks'))t=VIEW='heat'; var f={live:vLive,rocks:vRocks,heat:vHeat,rank:vRank,drill:vDrill,proj:vProj,score:vScore,src:vSrc}[t]||vHeat; $('#main').innerHTML=f(); bind(t); if(typeof bindV2==='function')bindV2(t); window.scrollTo(0,0)}
function openLine(id){SEL=id;go('drill')}
function tiles(){var r=ranked(),tot=r.reduce(function(s,x){return s+x.size},0),pz=r.reduce(function(s,x){return s+x.prize},0);
 var gap=D.allowance.ttm-D.actual_ttm;
 return '<section class="panel wide"><div class="tiles">'+
 '<div class="tile"><div class="lab">Ops allowance, last 12 months</div><div class="big">'+usd(D.allowance.ttm)+'</div><div class="row"><span>Actual ops costs</span><b>'+usd(D.actual_ttm)+'</b></div><div class="row"><span>'+(gap>=0?'Under':'Over')+' allowance</span><b>'+usdF(Math.abs(gap))+'</b></div><div class="note">The allowance was set from these same 12 months (with the Dec 2025 shop equipment purchase spread over 5 years), so you start even. Every $ saved from here moves you under it.</div></div>'+
 '<div class="tile"><div class="lab">Size of opportunity '+EST()+'</div><div class="big">'+usd(tot)+'<small>/yr</small></div><div class="note">Sum over lines of the '+modeLabel()+'. Not a savings promise: a variance from each line\'s own better months.</div></div>'+
 '<div class="tile"><div class="lab">Attainable $ '+EST()+'</div><div class="big">'+usd(pz)+'<small>/yr</small></div><div class="note">Size × attainability score. Used only to rank where to look first.</div></div>'+
 '<div class="tile"><div class="lab">Projects</div><div class="big">'+projects().length+'</div><div class="row"><span>Bot-suggested (need your OK)</span><b>'+projects().filter(function(p){return p.review_state!=='cliff-confirmed'}).length+'</b></div><div class="row"><span>Cliff-confirmed</span><b>'+projects().filter(function(p){return p.review_state==='cliff-confirmed'}).length+'</b></div></div>'+
 '</div></section>'}
/* ---------- heat map ---------- */
function vHeat(){var r=ranked();
 var sb=[[50000,1e12,'$50K+'],[25000,50000,'$25K–50K'],[10000,25000,'$10K–25K'],[0,10000,'under $10K']], ab=[[0,25,'0–25'],[25,50,'25–50'],[50,75,'50–75'],[75,101,'75–100']];
 var maxp=Math.max.apply(null,r.map(function(x){return x.prize}).concat([1]));
 var g='<div class="grid4"><div></div>'+ab.map(function(a){return '<div class="hd">Attainability '+a[2]+'</div>'}).join('');
 sb.forEach(function(s){g+='<div class="rh">Size<br>'+s[2]+'</div>';ab.forEach(function(a){var c=r.filter(function(x){return x.size>=s[0]&&x.size<s[1]&&x.att>=a[0]&&x.att<a[1]});var p=c.reduce(function(t,x){return t+x.prize},0);
   var heat=Math.min(1,Math.sqrt(p/maxp)); var bg='rgba(217,58,58,'+(0.06+heat*0.55).toFixed(2)+')';
   g+='<div class="cell" style="background:'+bg+'"><div class="cl">Size '+s[2]+' · Attainability '+a[2]+'</div>'+(c.length?'<div class="tot">'+usd(p)+' attainable</div>':'')+c.map(function(x){return '<span class="lchip" data-line="'+x.l.id+'" title="'+esc(x.l.name)+': size '+usd(x.size)+', score '+x.att+'">'+esc(short(x.l.name))+'</span>'}).join('')+'</div>'})});
 g+='</div>';
 return tiles()+'<section class="panel wide"><h2>Where to focus: size × attainability <span class="lockbadge">top-right = attack first</span></h2><div class="tw sc-wrap">'+scatter(r)+'</div><p class="note po">Swipe sideways to see the whole chart.</p><p class="note">Bubble size = the line\'s 12-month cost. Height = size of opportunity '+EST()+' ('+modeLabel()+'). Across = attainability score (0–100) from the weights on the Scoring tab. Numbers match the Attack first ranking. Unlabeled bubbles are small or crowded; hover or tap them, or use the grid below. Click a bubble for the drill-down.</p></section>'+
 '<section class="panel wide"><h2>Heat map grid <span class="lockbadge">red = more attainable $</span></h2>'+g+'<p class="note">Ops management salaries are counted in the allowance but their amount is hidden on this board, so they are not placed here.</p></section>'+flagPanel()}
function flagPanel(){var F=D.flagged_items||[],S=D.spread_purchases||[];
 return '<section class="panel"><h2>Owner-flagged items <span class="lockbadge">not counted against you</span></h2>'+(F.length?'<table class="t"><thead><tr><th>Line</th><th>Month</th><th class="n">Amount</th><th>Reason</th><th>Flagged</th></tr></thead><tbody>'+F.map(function(f){var l=D.lines.find(function(x){return x.id===f.line});return '<tr><td>'+esc(l?l.name:f.line)+'</td><td>'+esc(f.month)+'</td><td class="n">'+usdF(f.amount)+'</td><td>'+esc(f.reason)+'</td><td>'+esc(f.flagged_by||'')+' '+esc(f.flagged_on||'')+'</td></tr>'}).join('')+'</tbody></table>':'<p class="note">None. All costs in the allowance count. Andrew can flag specific items later (for example at year end); each one will show here with its reason and come out of your numbers.</p>')+'</section>'+
 '<section class="panel"><h2>Spread purchases</h2>'+(S.length?'<ul class="tight">'+S.map(function(p){var l=D.lines.find(function(x){return x.id===p.line});return '<li><b>'+esc(l?l.name:p.line)+'</b>: '+esc(p.month)+' '+usdF(p.amount)+' over '+p.life_months+' months = '+usdF(p.amount/p.life_months)+'/mo. '+esc(p.reason)+'.</li>'}).join('')+'</ul>':'<p class="note">None.</p>')+'</section>'}
function short(n){return n.replace(/ \(.*\)/,'').replace('Sales-side items counted in the pool','Sales-side pool items')}
function scatter(r){var Wd=1100,Hh=460,L=70,R=20,T=34,B=40,max=Math.max.apply(null,r.map(function(x){return x.size}).concat([1000]))*1.08;
 var PX=28,PY=16,ys=function(v){return T+(Hh-T-B-PY)*(1-Math.sqrt(v/max))}, xs=function(a){return L+PX+(Wd-L-R-2*PX)*a/100};
 var maxT=Math.max.apply(null,r.map(function(x){return Math.abs(x.l.ttm)}));
 var s='<svg viewBox="0 0 '+Wd+' '+Hh+'" width="100%" style="max-height:480px">';
 s+='<defs><linearGradient id="hg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#1f9d63" stop-opacity=".05"/><stop offset=".6" stop-color="#e0a100" stop-opacity=".12"/><stop offset="1" stop-color="#d93a3a" stop-opacity=".28"/></linearGradient></defs>';
 s+='<rect x="'+L+'" y="'+T+'" width="'+(Wd-L-R)+'" height="'+(Hh-T-B)+'" fill="url(#hg)" stroke="#e3e8ef"/>';
 [0,25,50,75,100].forEach(function(a){s+='<line x1="'+xs(a)+'" x2="'+xs(a)+'" y1="'+T+'" y2="'+(Hh-B)+'" stroke="#cfd6e0" stroke-dasharray="3 4"/><text x="'+xs(a)+'" y="'+(Hh-B+16)+'" font-size="11" text-anchor="middle">'+a+'</text>'});
 [0,10000,25000,50000,100000,150000].filter(function(v){return v<=max*1.02}).forEach(function(v){s+='<line x1="'+L+'" x2="'+(Wd-R)+'" y1="'+ys(v)+'" y2="'+ys(v)+'" stroke="#cfd6e0" stroke-dasharray="3 4"/><text x="'+(L-6)+'" y="'+(ys(v)+4)+'" font-size="11" text-anchor="end">'+usd(v)+'</text>'});
 s+='<text x="'+((Wd+L)/2)+'" y="'+(Hh-6)+'" font-size="12" text-anchor="middle" font-weight="700">Attainability score →</text><text transform="translate(14,'+((Hh)/2)+') rotate(-90)" font-size="12" text-anchor="middle" font-weight="700">Size of opportunity $/yr (est.) →</text>';
 var boxes=[],labels='',FS=13,CW=6.7,rk={};r.forEach(function(x,i){rk[x.l.id]=i+1});
 function hit(b){return boxes.some(function(o){return b.x<o.x+o.w&&b.x+b.w>o.x&&b.y<o.y+o.h&&b.y+b.h>o.y})}
 var bub=r.map(function(x){return {x:x,rad:5+22*Math.sqrt(Math.abs(x.l.ttm)/maxT),cx:xs(x.att),cy:ys(x.size)}});
 bub.forEach(function(b){boxes.push({x:b.cx-b.rad,y:b.cy-b.rad,w:2*b.rad,h:2*b.rad})});
 bub.slice().sort(function(a,b){return b.x.prize-a.x.prize}).forEach(function(b){if(b.x.size<5000&&b.x.prize<3000)return;var t=rk[b.x.l.id]+'. '+short(b.x.l.name),w=t.length*CW,h=FS+2;
  var cand=[[b.cx+b.rad+4,b.cy-h/2],[b.cx-b.rad-4-w,b.cy-h/2],[b.cx-w/2,b.cy-b.rad-h-2],[b.cx-w/2,b.cy+b.rad+2]];
  for(var k=0;k<cand.length;k++){var bx={x:cand[k][0],y:cand[k][1],w:w,h:h};if(bx.x<L||bx.x+bx.w>Wd-R||bx.y<T-6||bx.y+bx.h>Hh-B)continue;if(!hit(bx)){boxes.push(bx);labels+='<text x="'+bx.x.toFixed(1)+'" y="'+(bx.y+FS-2).toFixed(1)+'" font-size="'+FS+'" class="slab">'+esc(t)+'</text>';return}}});
 bub.slice().sort(function(a,b){return b.rad-a.rad}).forEach(function(b){var x=b.x;s+='<g class="bub" data-line="'+x.l.id+'" style="cursor:pointer"><circle cx="'+b.cx+'" cy="'+b.cy+'" r="'+b.rad.toFixed(1)+'" fill="#0e7c86" fill-opacity=".35" stroke="#0e7c86"/>'+(b.rad>=9?'<text x="'+b.cx+'" y="'+(b.cy+3.5)+'" font-size="10" font-weight="700" text-anchor="middle">'+rk[x.l.id]+'</text>':'')+'<title>#'+rk[x.l.id]+' '+esc(x.l.name)+' · size '+usd(x.size)+' · score '+x.att+'</title></g>'});
 s+=labels;
 return s+'</svg>'}
/* ---------- attack first ---------- */
function vRank(){var r=ranked();var mx=Math.max.apply(null,r.map(function(x){return x.prize}).concat([1]));
 var rows=r.map(function(x,i){var l=x.l,fl=(l.flagged&&l.flagged.length?' <span class="pill flag">owner-flagged</span>':'')+(l.spread_purchases&&l.spread_purchases.length?' <span class="pill">spread purchase</span>':'');
  return '<tr class="click" data-line="'+l.id+'"><td class="n">'+(i+1)+'</td><td><b>'+esc(l.name)+'</b>'+fl+'<div class="note">'+esc(l.known_fixes[0]||l.attain_why)+'</div></td><td class="n">'+usd(l.ttm)+'</td><td class="n hp">'+pc(l.share_allowance_pct)+'</td><td class="n hp">'+trend(l)+'</td><td class="n hs">'+usd(x.size)+'</td><td class="n">'+x.att+'</td><td class="n"><b>'+usd(x.prize)+'</b>'+(x.prize>0?'<div class="bar" style="width:'+(x.prize/mx*100).toFixed(0)+'%"></div>':'')+'</td><td class="note hp hr">'+esc(cad(l))+'</td></tr>'}).join('');
 return '<section class="panel wide"><h2>Attack first: ranked by attainable $ '+EST()+'</h2><div class="toolbar"><label class="note">Size basis <select id="smode"><option value="best">Gap to own best-quartile months (default)</option><option value="prior">Gap to last year\'s run rate</option><option value="max">Higher of the two</option></select></label><span class="note">Weights and scores are editable on the Scoring tab.</span></div>'+
 '<div class="tw"><table class="t fixed rank"><colgroup><col class="c-n"><col class="c-name"><col class="c-m"><col class="c-m hp"><col class="c-m hp"><col class="c-m hs"><col class="c-s"><col class="c-bar"><col class="c-ref hp hr"></colgroup><thead><tr><th class="n">#</th><th>Cost line · first known fix</th><th class="n"><span class="hd-d">Last 12 mo</span><span class="hd-m">12 mo</span></th><th class="n hp">Share of allow.</th><th class="n hp">Trend</th><th class="n hs">Size/yr '+EST()+'</th><th class="n"><span class="hd-d">Score</span><span class="hd-m">Score</span></th><th class="n"><span class="hd-d">Attainable/yr</span><span class="hd-m">Attain./yr</span> '+EST()+'</th><th class="hp hr">Refresh</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
 '<p class="note">Trend = last 3 months (Aug–Oct) vs prior 3 (May–Jul), in $. "spread purchase" = an outright purchase counted as an even monthly charge over its life. "owner-flagged" = Andrew took a specific item out of your numbers (listed on the Heat map tab).</p></section>'}
function cut(t,n){t=String(t);return t.length>n?t.slice(0,n-1)+'…':t}
function cad(l){return /Weekly/.test(l.refresh)?'Weekly indicators + monthly $':'Monthly (after close)'}
function trend(l){if(l.ttm===0&&l.prior_ttm===0)return '—';var t=l.trend_3v3_pct;return t==null?'—':arrow(t,pc(t,0))}
function arrow(d,txt){return '<span class="delta '+(d>0.0001?'dn':'up')+'">'+(d>0?'▲ +':'▼ ')+txt.replace('-','')+'</span>'}
/* ---------- drill-down ---------- */
function vDrill(){var r=ranked();if(!SEL)SEL=r[0].l.id;var l=D.lines.find(function(x){return x.id===SEL})||r[0].l;
 var opts=D.lines.slice().sort(function(a,b){return a.name<b.name?-1:1}).map(function(x){return '<option value="'+x.id+'"'+(x.id===l.id?' selected':'')+'>'+esc(x.name)+'</option>'}).join('');
 var head='<section class="panel wide"><h2>Drill-down</h2><div class="toolbar"><select id="lsel">'+opts+'</select><span class="note">'+esc(l.kind==='variable'?'Volume-driven line (target scales with business volume)':'Fixed line')+' · Refresh: '+esc(l.refresh)+'</span></div>';
 if(l.hidden_amount)return head+'<p>'+esc(l.note)+'</p><p class="note">Accounts: '+esc(l.accounts.join(', '))+'</p></section>';
 var x=r.find(function(y){return y.l.id===l.id})||{size:0,att:score(l),prize:0};
 var a=attainOf(l);
 var kv='<div class="kv"><div><span>Last 12 months</span><b>'+usdF(l.ttm)+'</b></div><div><span>Prior 12 months</span><b>'+usdF(l.prior_ttm)+'</b><span>'+(l.yoy_pct==null?'':(l.yoy_pct>0?'+':'')+l.yoy_pct+'% vs prior')+'</span></div><div><span>Share of allowance</span><b>'+pc(l.share_allowance_pct,2)+'</b></div><div><span>Last 3 vs prior 3 months</span><b>'+usdF(l.last3)+'</b><span>vs '+usdF(l.prev3)+' ('+(l.trend_3v3_pct==null?'—':(l.trend_3v3_pct>0?'+':'')+l.trend_3v3_pct+'%')+')</span></div>'+
  '<div><span>Volatility (month to month)</span><b>'+(l.cv==null?'—':(l.cv*100).toFixed(0)+'%')+'</b><span>'+(l.lumpy?'lumpy: median month used as target':'steady enough for best-quartile target')+'</span></div><div><span>Target '+EST()+'</span><b>'+usdF(l.target)+'</b><span>'+esc(l.target_basis)+'</span></div>'+
  '<div><span>Gap vs best months '+EST()+'</span><b>'+usdF(l.gap_vs_best)+'</b><span>best: '+esc(l.best_months.join(', '))+'</span></div><div><span>Gap vs last-year rate '+EST()+'</span><b>'+usdF(l.gap_vs_prior_year)+'</b></div><div><span>Attainability score</span><b>'+x.att+' / 100</b><span>C'+a.control+' · L'+a.lead_time+' · E'+a.effort+' · F'+a.known_fix+'</span></div></div>';
 var sp=l.spikes.length?'<p class="note"><b>One-off months</b> (left out of the target and the gap, shown in red): '+l.spikes.map(function(s){return esc(s.month)+' '+usdF(s.amount)}).join(', ')+'. Ask whether these are purchases to spread over their life or owner-flagged items.</p>':'';
 if(l.spread_purchases&&l.spread_purchases.length)sp+='<p class="note"><span class="pill">spread purchase</span> '+l.spread_purchases.map(function(p){return esc(p.month)+' purchase '+usdF(p.amount)+' spread over '+p.life_months+' months = '+usdF(p.monthly_charge)+'/mo ('+p.months_in_window+' of those months fall in this 12-month window). As booked, this line was '+usdF(l.ttm_as_booked)+'. Decided by '+esc(p.decided_by)+', '+esc(p.decided_on)+'.'}).join(' ')+'</p>';
 if(l.flagged&&l.flagged.length)sp+='<p class="note"><span class="pill flag">owner-flagged</span> '+l.flagged.map(function(f){return esc(f.month)+' '+usdF(f.amount)+': '+esc(f.reason)}).join('; ')+' (removed from your numbers)</p>';
 var pj=projects().filter(function(p){return p.line===l.id});
 return head+kv+'<div class="tw sc-wrap">'+chart(l)+'</div>'+sp+(l.note?'<p class="note"><b>Note:</b> '+esc(l.note)+'</p>':'')+'</section>'+
 '<section class="panel"><h2>Why this score</h2><p class="note">'+esc(l.attain_why)+'</p><h3>Known fixes</h3><ul class="tight">'+(l.known_fixes.length?l.known_fixes.map(function(k){return '<li>'+esc(k)+'</li>'}).join(''):'<li>None identified yet</li>')+'</ul>'+(l.evidence.length?'<h3>Evidence</h3><ul class="tight">'+l.evidence.map(function(k){return '<li>'+esc(k)+'</li>'}).join('')+'</ul>':'')+'</section>'+
 '<section class="panel"><h2>Projects on this line</h2>'+(pj.length?'<ul class="tight">'+pj.map(function(p){return '<li><b>'+esc(p.idea)+'</b> · '+esc(p.status)+' · '+pillState(p)+(p.est_savings?' · '+usd(p.est_savings)+'/yr '+EST():'')+'</li>'}).join('')+'</ul>':'<p class="note">None yet. Add one on the Projects tab.</p>')+'<h3>Accounts in this line</h3><p class="note">'+esc(l.accounts.join(' · '))+'</p></section>'}
function chart(l){var Wd=1100,Hh=260,L=60,R=20,T=14,B=30,n=12,m=l.monthly;
 var mx=Math.max.apply(null,m.concat([1]))*1.1,mn=Math.min(0,Math.min.apply(null,m));
 
 var bw=(Wd-L-R)/n, y=function(v){return T+(Hh-T-B)*(mx-v)/(mx-mn)};
 var spm=l.spikes.map(function(s){return s.month}), bm=l.best_months;
 var s='<svg viewBox="0 0 '+Wd+' '+Hh+'" width="100%">';
 [0,.25,.5,.75,1].forEach(function(f){var v=mn+(mx-mn)*f;s+='<line x1="'+L+'" x2="'+(Wd-R)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#e3e8ef"/><text x="'+(L-6)+'" y="'+(y(v)+4)+'" font-size="10" text-anchor="end">'+usd(v)+'</text>'});
 m.forEach(function(v,i){var x=L+i*bw+bw*.15,c=spm.indexOf(D.window.months[i])>=0?'#d93a3a':bm.indexOf(D.window.months[i])>=0?'#1f9d63':'#0e7c86';s+='<rect x="'+x+'" y="'+Math.min(y(v),y(0))+'" width="'+(bw*.7)+'" height="'+Math.abs(y(v)-y(0))+'" fill="'+c+'" fill-opacity=".75"><title>'+D.window.months[i]+': '+usdF(v)+'</title></rect><text x="'+(x+bw*.35)+'" y="'+(Hh-10)+'" font-size="10" text-anchor="middle">'+D.window.months[i].replace(' 20',' ’')+'</text>'});
 var tg=m.map(function(){return l.target/12});
 s+='<polyline fill="none" stroke="#e0a100" stroke-width="2" stroke-dasharray="6 4" points="'+tg.map(function(v,i){return (L+i*bw+bw/2)+','+y(v)}).join(' ')+'"/>';
 s+='</svg><p class="note">Bars = monthly $ (green = best months, red = one-off). Dashed gold = average target month '+EST()+'.</p>';return s}
/* ---------- projects ---------- */
var REMOVED=['P01','P08'];
var EDIT_ALL=['status','owner','next_step','review_state','confirmed_by','confirmed_on','updated'],EDIT_OPEN=['idea','line','est_savings','est_basis'];
function projects(){var base=D.projects,loc=load(LS.p,null);if(!loc)return base.filter(function(x){return REMOVED.indexOf(x.id)<0}).map(function(x){return Object.assign({},x)});
 var lm={};loc.forEach(function(p){lm[p.id]=p});
 var out=base.map(function(b){var l=lm[b.id],o=Object.assign({},b);if(l){EDIT_ALL.forEach(function(k){if(l[k]!==undefined)o[k]=l[k]});if(!b.bounty_project)EDIT_OPEN.forEach(function(k){if(l[k]!==undefined)o[k]=l[k]})}return o});
 loc.forEach(function(p){if(!base.some(function(b){return b.id===p.id}))out.push(p)});
 return out.filter(function(x){return REMOVED.indexOf(x.id)<0})}
function setProjects(p){save(LS.p,p)}
function pillState(p){return p.review_state==='cliff-confirmed'?'<span class="pill ok">Cliff-confirmed</span>':'<span class="pill bot">Bot-suggested</span>'}
function vProj(){var P=projects();
 var lineOpts=function(v){return D.lines.map(function(l){return '<option value="'+l.id+'"'+(l.id===v?' selected':'')+'>'+esc(l.name)+'</option>'}).join('')};
 var cards=P.map(function(p,i){var confirmed=p.review_state==='cliff-confirmed';
  return '<div class="pcard" data-i="'+i+'"><div class="phead"><span class="pid">'+esc(p.id)+'</span>'+pillState(p)+(confirmed?'<span class="note">confirmed '+esc(p.confirmed_on)+'</span>':'<button data-act="confirm">Confirm</button>')+'</div>'+
  '<label class="fl">Idea<textarea data-f="idea" rows="2">'+esc(p.idea)+'</textarea></label>'+
  '<label class="fl">Cost line<select data-f="line">'+lineOpts(p.line)+'</select></label>'+
  '<div class="frow"><label class="fl">Status<select data-f="status">'+STATUSES.map(function(s){return '<option'+(s===p.status?' selected':'')+'>'+s+'</option>'}).join('')+'</select></label><label class="fl">Owner<input class="txt" data-f="owner" value="'+esc(p.owner)+'"></label></div>'+
  '<label class="fl"><span>Est. $/yr '+EST()+'</span><input class="txt" data-f="est_savings" inputmode="numeric" placeholder="— (not sized)" value="'+(p.est_savings==null?'':p.est_savings)+'"></label>'+
  '<label class="fl">Basis / source<textarea data-f="est_basis" rows="2">'+esc(p.est_basis)+'</textarea></label>'+
  '<label class="fl">Next step<textarea data-f="next_step" rows="1" placeholder="Add the next step">'+esc(p.next_step)+'</textarea></label></div>'}).join('');
 var conf=P.filter(function(p){return p.review_state==='cliff-confirmed'&&p.est_savings}).reduce(function(s,p){return s+(+p.est_savings||0)},0);
 return '<section class="panel wide"><h2>Cost-savings projects</h2><p class="note">A bot drafts new projects and updates as <span class="pill bot">Bot-suggested</span>. Cliff checks each one and presses Confirm to make it <span class="pill ok">Cliff-confirmed</span>. Only confirmed projects count in the confirmed-savings total. Cliff\'s own edits keep a row confirmed; a bot refresh only adds new suggestions and never overwrites a confirmed row.</p>'+
 '<div class="toolbar"><button id="padd">+ Add project</button><button id="pjson">Download JSON</button><button id="pcsv">Download CSV</button><button id="preset">Reset to file</button></div><p class="note">Confirmed est. savings: <b>'+usd(conf)+'/yr</b> '+EST()+'. Edits save in this browser until the hosted version has a write-back.</p>'+
 '<div class="pgrid">'+cards+'</div></section>'}
function dl(name,text,type){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;a.click()}
function csv(P){var f=['id','line','idea','owner','status','est_savings','est_basis','source','next_step','review_state','suggested_by','confirmed_by','confirmed_on','updated'];return f.join(',')+'\n'+P.map(function(p){return f.map(function(k){var v=p[k]==null?'':String(p[k]);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')}).join('\n')}
/* ---------- scoring ---------- */
function vScore(){var w=W();
 var ws=KEYS.map(function(k){return '<div class="wrow"><b title="'+esc(k[2])+'">'+k[1]+'</b><input type="range" min="0" max="100" value="'+w[k[0]]+'" data-w="'+k[0]+'"><span>'+w[k[0]]+'</span></div>'}).join('');
 var rows=D.lines.filter(function(l){return !l.hidden_amount}).map(function(l){var a=attainOf(l);return '<tr><td><a href="#" data-line="'+l.id+'">'+esc(l.name)+'</a><div class="note">'+esc(l.attain_why)+'</div></td>'+KEYS.map(function(k){return '<td class="n"><input class="sc" type="number" min="1" max="5" value="'+a[k[0]]+'" data-l="'+l.id+'" data-k="'+k[0]+'"></td>'}).join('')+'<td class="n"><b>'+score(l)+'</b></td></tr>'}).join('');
 return '<section class="panel"><h2>Scoring weights</h2><p class="note">Attainability = weighted average of the four inputs below, each scored 1–5 (5 = most attainable), scaled to 0–100. Weights are relative; they do not need to add to 100.</p>'+ws+'<p class="note">Formula: score = Σ weight × (input − 1) / 4 ÷ Σ weight × 100. Attainable $ = size of opportunity × score / 100.</p><div class="toolbar"><button id="wreset">Reset weights and scores</button><button id="wjson">Download scores JSON</button></div></section>'+
 '<section class="panel"><h2>What the inputs mean</h2><ul class="tight">'+KEYS.map(function(k){return '<li><b>'+k[1]+'</b>: '+esc(k[2])+'</li>'}).join('')+'</ul><p class="note">Starting scores are v1 judgment calls from the bot, based on the evidence on each drill-down. Change any of them; your changes save in this browser.</p></section>'+
 '<section class="panel wide"><h2>Line scores (editable)</h2><div class="tw"><table class="t fixed score"><colgroup><col class="c-name"><col class="c-in"><col class="c-in"><col class="c-in"><col class="c-in"><col class="c-s"></colgroup><thead><tr><th>Cost line</th>'+KEYS.map(function(k){return '<th class="n"><span class="hd-d">'+k[1].replace('Controllability','Control')+'</span><span class="hd-m">'+k[1].charAt(0)+'</span></th>'}).join('')+'<th class="n">Score</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="note po">Columns: C = controllability, L = lead time, E = effort, K = known fix.</p></section>'}
/* ---------- sources ---------- */
function vSrc(){var s=D.sources;return '<section class="panel wide"><h2>Sources and method</h2><ul class="tight">'+Object.keys(s.workbooks).map(function(y){return '<li><b>'+y+':</b> '+esc(s.workbooks[y])+'</li>'}).join('')+'<li>'+esc(s.rows)+'</li><li>'+esc(s.pool)+'. The lines on this board add up exactly to the actual ops costs in the allowance pool ('+usdF(D.actual_ttm)+').</li>'+
 '<li><b>Target</b> (estimate): the line\'s best-quartile month × 12 (volume-driven lines are first scaled to the 12-month business volume). Lumpy lines (3+ zero months or month-to-month swing above 60%) use the median month. One-off months (above 3× the median and $10K over it) are left out and shown in red on the drill-down.</li>'+
 '<li><b>Service trips</b>: 52 open/recent trips × ~$410 each ≈ $21,300 is an estimate from the Teams Analysis owner alerts (Nov 30, 5:30 AM ET); $410 = $150 trip charge + 2 installers × 2 h × $65.</li>'+
 '<li><b>Overtime premium</b>: department-level estimates from the time clock (read-only), Jan–Oct 2026, incl. payroll tax. No names.</li>'+
 '<li><b>Known fixes</b>: Big Rocks inventory (CEO Coach, Nov 16, 2026). All $ there are estimates.</li>'+
 '<li><b>Spread purchases</b>: outright purchases are counted as an even monthly charge over their life (Dec 2025 shop equipment: 60 months).</li><li><b>Owner-flagged items</b>: none yet; any Andrew flags are removed from your numbers and listed on the Heat map tab.</li><li><b>Refresh</b>: $ lines refresh monthly after the books close; labor lines also get weekly leading indicators once wired in (see each line).</li></ul></section>'}
/* ---------- events ---------- */
function bind(t){
 document.querySelectorAll('[data-line]').forEach(function(e){if(e.tagName!=='TR'||t==='rank')e.addEventListener('click',function(ev){ev.preventDefault();openLine(e.dataset.line)})});
 var sm=$('#smode');if(sm){sm.value=sizeMode();sm.onchange=function(){save(LS.m,sm.value);go('rank')}}
 var ls=$('#lsel');if(ls)ls.onchange=function(){SEL=ls.value;go('drill')};
 if(t==='score'){document.querySelectorAll('[data-w]').forEach(function(e){e.oninput=function(){var w=load(LS.w,{});w[e.dataset.w]=+e.value;save(LS.w,w);e.nextElementSibling.textContent=e.value};e.onchange=function(){go('score')}});
  document.querySelectorAll('input.sc').forEach(function(e){e.onchange=function(){var v=Math.max(1,Math.min(5,Math.round(+e.value||1)));var a=load(LS.a,{});a[e.dataset.l]=a[e.dataset.l]||{};a[e.dataset.l][e.dataset.k]=v;save(LS.a,a);go('score')}});
  $('#wreset').onclick=function(){localStorage.removeItem(LS.w);localStorage.removeItem(LS.a);go('score')};
  $('#wjson').onclick=function(){dl('cost-board-scores.json',JSON.stringify({weights:W(),scores:D.lines.reduce(function(o,l){o[l.id]=attainOf(l);return o},{})},null,1),'application/json')}}
 if(t==='proj'){var P=projects();
  document.querySelectorAll('.pcard textarea').forEach(function(ta){var fit=function(){ta.style.height='auto';ta.style.height=(ta.scrollHeight+2)+'px'};fit();ta.addEventListener('input',fit)});
  document.querySelectorAll('.pcard[data-i]').forEach(function(tr){var i=+tr.dataset.i;
   tr.querySelectorAll('[data-f]').forEach(function(c){var h=function(){var v=c.value.trim();if(c.dataset.f==='est_savings')v=v===''?null:(+v.replace(/[$,]/g,'')||null);P[i][c.dataset.f]=v;P[i].updated=new Date().toISOString().slice(0,10);setProjects(P)};c.addEventListener('change',h)});
   var b=tr.querySelector('[data-act=confirm]');if(b)b.onclick=function(){P[i].review_state='cliff-confirmed';P[i].confirmed_by='Cliff';P[i].confirmed_on=new Date().toISOString().slice(0,10);setProjects(P);go('proj')}});
  $('#padd').onclick=function(){var n=P.length+1;P.push({id:'P'+String(n).padStart(2,'0'),line:ranked()[0].l.id,idea:'New idea',owner:'Cliff',status:'Idea',est_savings:null,est_basis:'',source:'Cliff',next_step:'',review_state:'cliff-confirmed',suggested_by:'Cliff',confirmed_by:'Cliff',confirmed_on:new Date().toISOString().slice(0,10),updated:new Date().toISOString().slice(0,10)});setProjects(P);go('proj')};
  $('#pjson').onclick=function(){dl('projects.json',JSON.stringify(P,null,1),'application/json')};
  $('#pcsv').onclick=function(){dl('projects.csv',csv(P),'text/csv')};
  $('#preset').onclick=function(){if(confirm('Discard browser edits and reload the project file?')){localStorage.removeItem(LS.p);go('proj')}}}
}
boot();
