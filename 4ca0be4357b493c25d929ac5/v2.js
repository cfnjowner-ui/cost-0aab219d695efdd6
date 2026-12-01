/* CF NJ Cost Focus Board v2: Live costs + Big Rocks tabs. Uses helpers from app.js ($, esc, usd, usdF, EST, load, save, dl, projects, setProjects). */
'use strict';
var LS2={r:'ccb_rocks_v2',s:'ccb_savings_assume_v2'};
function LV(){return D.live}
function chip(label,val,state){return '<span class="fchip '+state+'"><b>'+esc(label)+'</b> '+esc(val)+'</span>'}
function freshness(){var v=LV(),f=v.feed,c=v.clock;
 return '<div class="fresh">'+chip('Books (closed):','through '+v.books_through,'ok')+chip('Install schedule:','copy pulled '+v.schedule.file_saved,'ok')+
  chip('Invoice feed:','last upload '+f.latest_upload+(f.age_days>3?' · '+f.age_days+' days old':''),f.age_days>3?'stale':'ok')+
  chip('Time clock:','last pull '+c.last_pull+(c.stale?' · STALE, reconnect pending':''),c.stale?'stale':'ok')+
  chip('Built:',v.built,'ok')+'</div>'}
/* ---------- the plan's money rules ---------- */
function ladder(S){var r=LV().plan,lim=r.tier1_savings_limit;if(S<=0)return r.tier1_cents_per_dollar*S;return r.tier1_cents_per_dollar*Math.min(S,lim)+r.tier2_cents_per_dollar*Math.max(0,S-lim)}
function earnedYTD(months,S,qOK){var r=LV().plan,h=r.hold_steady_annual*months/12,l=ladder(S);if(!qOK&&l>0)l=0;return Math.max(r.floor||0,h+l)}
function schedule(annualS,qOK){var r=LV().plan,paid=0,rows=[],start=new Date(r.plan_year_start+'T12:00:00');
 for(var m=1;m<=12;m++){var S=annualS*m/12,e=earnedYTD(m,S,qOK),step=Math.floor(e/r.payment_step)*r.payment_step,pay=Math.max(0,step-paid);paid+=pay;
  var d=new Date(start);d.setMonth(start.getMonth()+m-1);rows.push({label:d.toLocaleString('en-US',{month:'short',year:'numeric'}),S:S,earned:e,pay:pay,paid:paid})}
 return rows}
function qOK(){var r=LV().plan;return r.quality_now_pct>=r.quality_gate_pct}
/* ---------- Live tab ---------- */
function svgTrend(rows){var W=760,Hh=230,pl=56,pr=10,pt=14,pb=42,n=rows.length,bw=(W-pl-pr)/n;
 var mx=Math.max.apply(null,rows.map(function(r){return Math.abs(r.under)}).concat([10000]));mx=Math.ceil(mx/10000)*10000;
 var y=function(v){return pt+(Hh-pt-pb)/2-(v/mx)*(Hh-pt-pb)/2},s='<svg viewBox="0 0 '+W+' '+Hh+'" class="trend" role="img" aria-label="Under or over allowance by month">';
 [mx,mx/2,0,-mx/2,-mx].forEach(function(v){s+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(v===0?'#888':'#ddd')+'" stroke-width="1"/><text x="'+(pl-6)+'" y="'+(y(v)+4)+'" font-size="11" text-anchor="end">'+(v>0?'+':'')+usd(v)+'</text>'});
 rows.forEach(function(r,i){var x=pl+i*bw+bw*.15,w=bw*.7,v=r.under,y0=y(0),y1=y(v),col=v>=0?'#1f9d63':'#d93a3a',op=r.kind==='books'?1:.45;
  s+='<rect x="'+x+'" y="'+Math.min(y0,y1)+'" width="'+w+'" height="'+Math.max(1,Math.abs(y1-y0))+'" fill="'+col+'" opacity="'+op+'"'+(r.kind!=='books'?' stroke="'+col+'" stroke-dasharray="3 2"':'')+'><title>'+esc(r.label)+': '+(v>=0?'under':'over')+' by '+usdF(Math.abs(v))+(r.kind!=='books'?' ('+r.kind+')':'')+'</title></rect>';
  s+='<text x="'+(x+w/2)+'" y="'+(Hh-pb+14)+'" font-size="10" text-anchor="middle">'+esc(r.label.replace(/ 20(\d\d)/," '$1"))+'</text>';
  if(r.kind!=='books')s+='<text x="'+(x+w/2)+'" y="'+(Hh-pb+27)+'" font-size="9" text-anchor="middle" fill="#8a5a00">'+(r.kind==='estimate'?'est.':'proj.')+'</text>'});
 return s+'</svg>'}
function vLive(){var v=LV(),h=v.history,e=v.estimates,cur=e[e.length-1],prev=e[0],mtd=v.mtd,ly=v.same_month_last_year,all=h.concat(e);
 var base=h.reduce(function(s,r){return s+r.under},0)/h.length,last3=h.slice(-3).reduce(function(s,r){return s+r.actual},0)/3;
 var per1kBase=h.reduce(function(s,r){return s+r.actual},0)/h.reduce(function(s,r){return s+r.job_usd},0)*1000;
 var assume=load(LS2.s,null);if(assume==null)assume=0;var pace=Math.round(cur.under*12/1000)*1000,schP=schedule(pace,qOK())[11].paid;
 var sch=schedule(assume,qOK()),yr=sch[11].paid, ytdE=earnedYTD(mtd.day/mtd.days,mtd.under,qOK());
 var out='<section class="panel wide"><h2>Live costs: '+esc(mtd.label)+'</h2>'+freshness()+
 '<div class="tiles">'+
 '<div class="tile"><div class="lab">'+esc(mtd.label)+' to date (day '+mtd.day+' of '+mtd.days+') '+EST()+'</div><div class="big">'+usd(mtd.spend)+'</div><div class="row"><span>Allowance, pro-rated</span><b>'+usd(mtd.allowance_prorated)+'</b></div><div class="row"><span>'+(mtd.under>=0?'Under':'Over')+'</span><b class="'+(mtd.under>=0?'good':'bad')+'">'+usdF(Math.abs(mtd.under))+'</b></div><div class="note">Install labor and materials follow the jobs on the schedule through today ('+usd(mtd.job_usd_to_date)+' installed); other lines run at their recent monthly pace.</div></div>'+
 '<div class="tile"><div class="lab">'+esc(cur.label)+' projected '+EST()+'</div><div class="big">'+usd(cur.actual)+'</div><div class="row"><span>Allowance (est.)</span><b>'+usd(cur.allowance)+'</b></div><div class="row"><span>'+(cur.under>=0?'Under':'Over')+'</span><b class="'+(cur.under>=0?'good':'bad')+'">'+usdF(Math.abs(cur.under))+'</b></div><div class="note">Uses the '+cur.jobs+' install jobs already booked ('+usd(cur.job_usd)+'). Allowance is an estimate (12-month average) until the month\'s books close. Past accuracy of this method: off by about '+usd(v.backtest.avg_abs_miss)+' a month on average (May–Oct 2026 check).</div></div>'+
 '<div class="tile"><div class="lab">'+esc(prev.label)+' (books not closed) '+EST()+'</div><div class="big">'+usd(prev.actual)+'</div><div class="row"><span>Allowance (est.)</span><b>'+usd(prev.allowance)+'</b></div><div class="row"><span>'+(prev.under>=0?'Under':'Over')+'</span><b class="'+(prev.under>=0?'good':'bad')+'">'+usdF(Math.abs(prev.under))+'</b></div><div class="note">Before the plan year. Replaced by the books after month close.</div></div>'+
 '<div class="tile"><div class="lab">Your bonus '+EST()+'</div><div class="big">'+usd(yr)+'<small>/plan yr</small></div><div class="row"><span>Earned so far (plan year to date)</span><b>'+usdF(ytdE)+'</b></div><div class="row"><span>Quality gate (first-time install)</span><b class="'+(qOK()?'good':'bad')+'">'+v.plan.quality_now_pct+'% vs '+v.plan.quality_gate_pct+'%</b></div><div class="row"><span>At '+esc(cur.label)+' projected pace</span><b>'+usdF(schP)+'</b></div><div class="note">Top number assumes '+(assume?usdF(assume)+' saved for the year':'you hold steady at the allowance')+'; change it in the calculator below.</div></div>'+
 '</div></section>';
 out+='<section class="panel wide"><h2>Is the work showing up?</h2><p class="note">Green = under the allowance, red = over. Solid bars are closed books; faded bars are estimates and projections. The plan year starts '+esc(new Date(v.plan.plan_year_start+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}))+': the first closed month on the new plan is Dec 2026.</p><div class="tw">'+svgTrend(all)+'</div>'+
 '<div class="kv"><div><span>12-month baseline, avg/month</span><b>'+(base>=0?'+':'')+usd(base)+'</b></div><div><span>'+esc(cur.label)+' projected vs baseline</span><b class="'+(cur.under-base>=0?'good':'bad')+'">'+(cur.under-base>=0?'+':'')+usd(cur.under-base)+'</b></div><div><span>Ops cost per $1K installed, 12-mo</span><b>'+usdF(per1kBase)+'</b></div><div><span>'+esc(cur.label)+' projected per $1K installed</span><b class="'+(cur.per_1k<=per1kBase?'good':'bad')+'">'+usdF(cur.per_1k)+'</b></div></div>'+
 '<p class="note">Two ways to read impact: (1) $ under the allowance each month, and (2) ops cost per $1,000 of work installed, which takes out the effect of busy and slow months. Both should move the right way for 2–3 closed months before calling it a trend.</p></section>';
 /* comparison table */
 var lmap={};h.forEach(function(r,i){});var Lh={};D.lines.forEach(function(l){Lh[l.id]=l});
 var rows=cur.lines.filter(function(x){return !x.hidden}).map(function(x){var l=Lh[x.id]||{},m=l.monthly||[],l3=m.length?(m[9]+m[10]+m[11])/3:null,lyv=m.length?m[1]:null;
  return '<tr><td>'+esc(x.name)+'<div class="note">'+esc(x.basis)+'</div></td><td class="n">'+usd(x.est)+'</td><td class="n">'+usd(l3)+'</td><td class="n">'+usd(lyv)+'</td></tr>'}).join('');
 out+='<section class="panel wide"><h2>'+esc(cur.label)+' projection vs past months</h2><div class="tw"><table class="t"><thead><tr><th>Cost line</th><th class="n">'+esc(cur.label)+' proj. '+EST()+'</th><th class="n">Avg Aug–Oct 2026</th><th class="n">'+(ly?esc(ly.label):'Last year')+'</th></tr></thead><tbody>'+rows+
 '<tr><td><b>All ops lines</b></td><td class="n"><b>'+usd(cur.actual)+'</b></td><td class="n"><b>'+usd(last3)+'</b></td><td class="n"><b>'+usd(ly?ly.actual:null)+'</b></td></tr><tr><td>Allowance</td><td class="n">'+usd(cur.allowance)+' '+EST()+'</td><td class="n">'+usd(h.slice(-3).reduce(function(s,r){return s+r.allowance},0)/3)+'</td><td class="n">'+usd(ly?ly.allowance:null)+'</td></tr></tbody></table></div><p class="note">Totals include every line in your allowance; one management line is counted but not itemized here.</p></section>';
 /* bonus calculator */
 var srows=sch.map(function(r){return '<tr><td>'+esc(r.label)+'</td><td class="n">'+usdF(r.S)+'</td><td class="n">'+usdF(r.earned)+'</td><td class="n"><b>'+usdF(r.pay)+'</b></td><td class="n">'+usdF(r.paid)+'</td></tr>'}).join('');
 out+='<section class="panel wide"><h2>Bonus calculator</h2><div class="toolbar"><label class="fl bfl">Plan-year savings (under allowance)<input id="bsave" class="txt" inputmode="numeric" value="'+Math.round(assume)+'"></label><button id="bzero">Hold steady ($0)</button><button id="bproj">Use '+esc(cur.label)+' pace ('+usd(pace)+')</button></div>'+
 '<ul class="tight"><li><b>Hold steady:</b> '+usdF(v.plan.hold_steady_annual)+' a year for holding costs at the allowance, paid monthly.</li><li><b>Savings:</b> '+Math.round(v.plan.tier1_cents_per_dollar*100)+'¢ per $1 saved up to '+usdF(v.plan.tier1_savings_limit)+', then '+Math.round(v.plan.tier2_cents_per_dollar*100)+'¢ per $1, no cap. Being over the allowance reduces the bonus the same way; it never goes below $0.</li><li><b>Paid monthly</b> on plan year-to-date results, in $'+v.plan.payment_step.toLocaleString()+' steps. Nothing is ever taken back: a bad month only lowers later payments.</li><li><b>Quality gate:</b> first-time install success must stay at '+v.plan.quality_gate_pct+'% or better for the savings part (now '+v.plan.quality_now_pct+'%, '+esc(v.plan.quality_now_asof)+').</li><li><b>Install overtime</b> is already inside the installer pay plan, so it doesn\'t add install cost.</li><li><b>Big Rocks bounties</b> are separate and paid after each project\'s 90-day proof (see Big Rocks).</li></ul>'+
 '<div class="tw"><table class="t"><thead><tr><th>Month</th><th class="n">Savings, year to date</th><th class="n">Earned, year to date</th><th class="n">Paid this month</th><th class="n">Paid so far</th></tr></thead><tbody>'+srows+'</tbody></table></div><p class="note">Assumes savings build evenly through the year. Estimate only; the plan document governs.</p></section>';
 /* invoice feed + clock */
 var f=v.feed,ms=Object.keys(f.by_month_line).slice(-3),lines=['materials','factory_equip','disposal','shop_supplies','office_supplies','it_phone_subs'];
 var nm=function(id){return (Lh[id]||{}).name||id};
 var frows=lines.filter(function(id){return ms.some(function(m){return f.by_month_line[m][id]})}).map(function(id){return '<tr><td>'+esc(nm(id))+'</td>'+ms.map(function(m){return '<td class="n">'+usd(f.by_month_line[m][id]||0)+'</td>'}).join('')+'</tr>'}).join('');
 out+='<section class="panel"><h2>Invoice feed</h2><p class="note">Last upload: <b>'+esc(f.latest_upload)+'</b>'+(f.age_days>3?' <span class="pill flag">'+f.age_days+' days old</span>':'')+'. '+f.invoices+' invoices read since Oct 1 (copies and statements skipped; scanned bills read by OCR).</p><div class="tw"><table class="t"><thead><tr><th>Line</th>'+ms.map(function(m){return '<th class="n">'+esc(m)+'</th>'}).join('')+'</tr></thead><tbody>'+frows+'</tbody></table></div><p class="note">The folder doesn\'t hold every bill yet (Oct invoices cover about '+f.coverage_oct_materials_pct+'% of booked materials), so the live estimate uses job $ on the schedule and the feed is a cross-check. Upload new invoices to the shared invoices folder to keep it current.</p></section>';
 var c=v.clock,wk=Array.from(new Set(c.weeks.map(function(x){return x.week}))).sort();
 var crow=function(dep){return '<tr><td>'+dep+'</td>'+wk.map(function(w){var x=c.weeks.find(function(y){return y.week===w&&y.dept===dep});return '<td class="n">'+(x?x.ot_pct.toFixed(1)+'%':'—')+'</td>'}).join('')+'</tr>'};
 out+='<section class="panel"><h2>Overtime watch (department level)</h2><p class="note">Time clock last pull: <b>'+esc(c.last_pull)+'</b>'+(c.stale?' <span class="pill flag">STALE</span> reconnect pending':'')+'. OT hours as a share of hours worked, by week. '+esc(c.note)+'</p><div class="tw"><table class="t"><thead><tr><th>Week of</th>'+wk.map(function(w){return '<th class="n">'+w.slice(5)+'</th>'}).join('')+'</tr></thead><tbody>'+crow('Factory')+crow('Installer')+'</tbody></table></div></section>';
 return out}
/* ---------- Big Rocks tab ---------- */
function rocks(){return load(LS2.r,{})}
function rockOf(p){var r=rocks()[p.id]||{};return {picked:!!r.picked,start:r.start||'',days:r.days==null?30:r.days,payoff:r.payoff==null?(p.est_savings||0):r.payoff,kind:r.kind||'measurable',under_day:!!r.under_day}}
function addDays(s,n){var d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function fmtD(s){return s?new Date(s+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—'}
function bountyCalc(p,r){var B=LV().bounty,pay=+r.payoff||0;if(pay<B.min_savings_to_qualify)return 0;var b=pay*(r.kind==='bet'?B.bet_pct:B.measurable_pct);if(r.under_day)b*=B.under_one_day_build_factor;b=Math.min(b,B.max_per_project);return Math.floor(b/B.round_down_to)*B.round_down_to}
function approved(p){var a=LV().bounty.approved||{};return !!a[p.id]}
function vRocks(){var B=LV().bounty,P=projects(),anyA=Object.keys(B.approved||{}).length>0;
 var items=P.map(function(p,i){var r=rockOf(p),live=r.start?addDays(r.start,+r.days||0):'',proof=live?addDays(live,B.proof_days):'',pot=bountyCalc(p,r),ok=approved(p);return {p:p,i:i,r:r,live:live,proof:proof,pot:pot,ok:ok,amt:ok?pot:0}});
 var picked=items.filter(function(x){return x.r.picked}),open=picked.filter(function(x){return x.p.status==='In progress'||x.p.status==='Planned'});
 var apprTot=Math.min(B.max_per_year,items.reduce(function(s,x){return s+x.amt},0));
 var out='<section class="panel wide"><h2>Big Rocks</h2>'+
 (anyA?'':'<div class="banner">Bounty projects pending Andrew approval. Bounty $ show as $0 until Andrew approves a project. You can still pick, plan and start projects here.</div>')+
 '<div class="kv"><div><span>On your list</span><b>'+picked.length+'</b></div><div><span>Open now (planned / in progress)</span><b class="'+(open.length>B.max_open?'bad':'')+'">'+open.length+' of '+B.max_open+' max</b></div><div><span>Approved bounties this plan year</span><b>'+usdF(apprTot)+'</b></div><div><span>Yearly bounty cap</span><b>'+usdF(B.max_per_year)+'</b></div></div>'+
 (open.length>B.max_open?'<p class="note bad">More than '+B.max_open+' projects are open at once; only '+B.max_open+' can earn a bounty at a time.</p>':'')+
 '<ul class="tight"><li>Bounty = '+Math.round(B.measurable_pct*100)+'% of a year\'s measured savings ('+Math.round(B.bet_pct*100)+'% for a bet that can\'t be measured directly), only on projects saving '+usdF(B.min_savings_to_qualify)+'+ a year.</li><li>Max '+usdF(B.max_per_project)+' per project and '+usdF(B.max_per_year)+' a year; '+B.max_open+' open at once. Builds that take under a day earn half. Rounded down to $'+B.round_down_to+'.</li><li>Paid after a '+B.proof_days+'-day proof period from go-live.</li><li>Only Andrew approves a bounty project. The board can\'t.</li></ul>'+
 '<div class="toolbar"><button id="rjson">Export plan (JSON)</button><button id="rcsv">Export CSV</button><label class="btn">Import JSON<input id="rimp" type="file" accept=".json,application/json" hidden></label><button id="rreset">Reset my edits</button></div><p class="note">Edits save in this browser. Export to keep a copy or send it to Andrew.</p></section>';
 /* timeline */
 var tl=picked.filter(function(x){return x.r.start});
 if(tl.length){var t0=tl.reduce(function(m,x){return x.r.start<m?x.r.start:m},tl[0].r.start),t1=tl.reduce(function(m,x){return x.proof>m?x.proof:m},tl[0].proof);
  var span=Math.max(1,(new Date(t1)-new Date(t0))/864e5),pos=function(s){return ((new Date(s)-new Date(t0))/864e5/span*100).toFixed(2)};
  var today=new Date().toISOString().slice(0,10);
  out+='<section class="panel wide"><h2>Bounty timeline</h2><p class="note">Build → go-live → '+B.proof_days+'-day proof → bounty. Bounties only; the monthly bonus isn\'t shown here.</p><div class="tl">'+
  (today>=t0&&today<=t1?'<div class="tl-today" style="left:'+pos(today)+'%"><span>today</span></div>':'')+
  tl.map(function(x){var a=pos(x.r.start),b=pos(x.live),c=pos(x.proof);return '<div class="tl-row"><div class="tl-lab"><b>'+esc(x.p.id)+'</b> '+esc(x.p.idea)+'</div><div class="tl-track"><div class="tl-build" style="left:'+a+'%;width:'+Math.max(.5,b-a)+'%" title="Build '+fmtD(x.r.start)+' – '+fmtD(x.live)+'"></div><div class="tl-proof" style="left:'+b+'%;width:'+Math.max(.5,c-b)+'%" title="Proof '+fmtD(x.live)+' – '+fmtD(x.proof)+'"></div><div class="tl-pay '+(x.ok?'ok':'pend')+'" style="left:'+c+'%;transform:translateX('+(c>88?'-100%':'-50%')+')" title="Bounty date '+fmtD(x.proof)+'">'+(x.ok?usd(x.amt):'pending')+'</div></div></div>'}).join('')+
  '<div class="tl-axis"><span>'+fmtD(t0)+'</span><span>'+fmtD(t1)+'</span></div></div><div class="note"><span class="sw b"></span> build &nbsp; <span class="sw p"></span> '+B.proof_days+'-day proof &nbsp; ◆ bounty date</div></section>'}
 else out+='<section class="panel wide"><h2>Bounty timeline</h2><p class="note">Tick “On my list” and set a start date on a project below to see it here.</p></section>';
 /* cards */
 out+='<section class="panel wide"><h2>Projects</h2><div class="pgrid">'+items.map(function(x){var p=x.p,r=x.r;
  return '<div class="pcard rock'+(r.picked?' on':'')+'" data-id="'+esc(p.id)+'"><div class="phead"><span class="pid">'+esc(p.id)+'</span><label class="pick"><input type="checkbox" data-r="picked"'+(r.picked?' checked':'')+'> On my list</label>'+(x.ok?'<span class="pill ok">Bounty approved</span>':'<span class="pill bot">Pending Andrew approval</span>')+'</div>'+
  '<div class="ptitle">'+esc(p.idea)+'</div>'+
  '<div class="frow"><label class="fl">Status<select data-p="status">'+STATUSES.map(function(s){return '<option'+(s===p.status?' selected':'')+'>'+s+'</option>'}).join('')+'</select></label><label class="fl">Kind<select data-r="kind"><option value="measurable"'+(r.kind==='measurable'?' selected':'')+'>Measurable</option><option value="bet"'+(r.kind==='bet'?' selected':'')+'>Bet</option></select></label></div>'+
  '<div class="frow"><label class="fl">Start<input type="date" data-r="start" value="'+esc(r.start)+'"></label><label class="fl">Build days<input type="number" min="0" data-r="days" value="'+esc(r.days)+'"></label></div>'+
  '<div class="frow"><label class="fl">Payoff $/yr '+EST()+'<input class="txt" inputmode="numeric" data-r="payoff" value="'+(r.payoff||'')+'"></label><label class="fl">Build under a day<select data-r="under_day"><option value="0">No</option><option value="1"'+(r.under_day?' selected':'')+'>Yes</option></select></label></div>'+
  '<div class="kv sm"><div><span>Go-live</span><b>'+fmtD(x.live)+'</b></div><div><span>Bounty date</span><b>'+fmtD(x.proof)+'</b></div><div><span>Bounty</span><b>'+usdF(x.amt)+'</b>'+(x.ok?'':'<em class="note">'+usdF(x.pot)+' if approved</em>')+'</div></div></div>'}).join('')+'</div></section>';
 return out}
function setRock(id,k,v){var R=rocks();R[id]=R[id]||{};R[id][k]=v;save(LS2.r,R)}
function rockCsv(){var P=projects(),f=['id','idea','status','picked','kind','start','build_days','go_live','bounty_date','payoff','bounty_if_approved','approved'],B=LV().bounty;
 return f.join(',')+'\n'+P.map(function(p){var r=rockOf(p),live=r.start?addDays(r.start,+r.days||0):'',pr=live?addDays(live,B.proof_days):'';var v=[p.id,p.idea,p.status,r.picked,r.kind,r.start,r.days,live,pr,r.payoff,bountyCalc(p,r),approved(p)];return v.map(function(x){x=x==null?'':String(x);return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x}).join(',')}).join('\n')}
function bindV2(t){
 if(t==='live'){var b=$('#bsave');if(b)b.onchange=function(){var n=+b.value.replace(/[$,\s]/g,'');save(LS2.s,isNaN(n)?null:n);go('live')};var bp=$('#bproj');if(bp)bp.onclick=function(){var c=LV().estimates[LV().estimates.length-1];save(LS2.s,Math.round(c.under*12/1000)*1000);go('live')};var bz=$('#bzero');if(bz)bz.onclick=function(){localStorage.removeItem(LS2.s);go('live')}}
 if(t==='rocks'){
  document.querySelectorAll('.pcard.rock').forEach(function(card){var id=card.dataset.id;
   card.querySelectorAll('[data-r]').forEach(function(c){c.addEventListener('change',function(){var k=c.dataset.r,v=c.type==='checkbox'?c.checked:c.value;if(k==='days')v=Math.max(0,parseInt(v||0,10));if(k==='payoff')v=+String(v).replace(/[$,\s]/g,'')||0;if(k==='under_day')v=v==='1';setRock(id,k,v);go('rocks')})});
   card.querySelectorAll('[data-p]').forEach(function(c){c.addEventListener('change',function(){var P=projects(),i=P.findIndex(function(p){return p.id===id});if(i>=0){P[i][c.dataset.p]=c.value;P[i].updated=new Date().toISOString().slice(0,10);setProjects(P)}go('rocks')})})});
  $('#rjson').onclick=function(){dl('big-rocks-plan.json',JSON.stringify({exported:new Date().toISOString(),rocks:rocks(),statuses:projects().map(function(p){return {id:p.id,status:p.status}})},null,1),'application/json')};
  $('#rcsv').onclick=function(){dl('big-rocks-plan.csv',rockCsv(),'text/csv')};
  $('#rimp').onchange=function(ev){var f=ev.target.files[0];if(!f)return;f.text().then(function(s){try{var j=JSON.parse(s);if(j.rocks)save(LS2.r,j.rocks);if(j.statuses){var P=projects();j.statuses.forEach(function(x){var p=P.find(function(q){return q.id===x.id});if(p&&STATUSES.indexOf(x.status)>=0)p.status=x.status});setProjects(P)}go('rocks')}catch(e){alert('Not a Big Rocks export file')}})};
  $('#rreset').onclick=function(){if(confirm('Discard your Big Rocks edits in this browser?')){localStorage.removeItem(LS2.r);go('rocks')}}}
}
