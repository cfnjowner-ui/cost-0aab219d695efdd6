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
function accCell(x){if(!x||(x.accrued==null&&x.accrued_kind==='none'&&!x.accrued_basis))return '—';
 var est=(x.accrued_kind==='model'||x.accrued_kind==='accrual estimate')?(' '+EST()):'';
 var stale=x.accrued_stale?' <span class="fchip stale">stale</span>':'';
 var body=(x.accrued==null?'—':usd(x.accrued))+est+stale;
 return body+'<div class="note">'+esc(x.accrued_basis||'')+'</div>'}
function truckLabel(t){return String(t)==='SVC'?'Service truck':('Truck '+t)}
function vShortfall(){var s=LV().shortfall;if(!s)return '';
 var nov=s.nov||{},m=s.this_month||{},dec=s.dec||{};
 var tr=(s.trend||[]).map(function(r){return esc(r.label)+': '+usdF(r.shortfall_usd)+' ('+Math.round((r.shortfall_share||0)*100)+'% of '+r.installer_jobs+' jobs)'}).join(' · ');
 var rows=(s.by_truck_nov||[]).filter(function(t){return (t.shortfall_usd||0)>0.5||(t.shortfall_jobs||0)>0}).map(function(t){
  return '<tr><td>'+esc(truckLabel(t.truck))+'</td><td class="n">'+usdF(t.shortfall_usd)+'</td><td class="n">'+t.shortfall_jobs+' of '+t.installer_jobs+'</td><td class="n">'+Math.round((t.shortfall_share||0)*100)+'%</td></tr>'}).join('');
 if(!rows)rows='<tr><td colspan="4">No truck had a pool shortfall in November.</td></tr>';
 return '<section class="panel wide"><h2>Installer pay-plan shortfall</h2>'+
  '<p class="note">'+esc(s.note||'Hourly is always paid. If hours cost more than the pay-plan pool, the extra is a pool shortfall and is still paid. Frequent shortfall on a truck is a signal that crew is not keeping pace.')+' Shown by truck number, not by person.</p>'+
  '<div class="kv">'+
  '<div><span>November shortfall</span><b>'+usdF(nov.shortfall_usd)+'</b><div class="note">'+((nov.shortfall_jobs||0)+' of '+(nov.installer_jobs||0)+' installer-jobs ('+Math.round((nov.shortfall_share||0)*100)+'%)')+'</div></div>'+
  '<div><span>December projected</span><b>'+usdF(dec.shortfall_usd)+'</b><div class="note">'+(dec.hours_source?esc(dec.hours_source):'hours estimated')+'</div></div>'+
  '<div><span>Accrued this month</span><b>'+usdF(m.shortfall_usd)+'</b><div class="note">Through '+(s.as_of||'')+(s.clock_stale?' · clock stale':'')+'</div></div>'+
  '</div>'+
  '<p class="note">Trend: '+tr+'</p>'+
  '<div class="tw"><table class="t"><thead><tr><th>Truck</th><th class="n">November shortfall</th><th class="n">Jobs over the pool</th><th class="n">Share</th></tr></thead><tbody>'+rows+'</tbody></table></div></section>'}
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
 out+=vShortfall();
 /* comparison table */
 var lmap={};h.forEach(function(r,i){});var Lh={};D.lines.forEach(function(l){Lh[l.id]=l});
 var acc=v.accrued||{};
 var rows=cur.lines.filter(function(x){return !x.hidden}).map(function(x){var l=Lh[x.id]||{},m=l.monthly||[],l3=m.length?(m[9]+m[10]+m[11])/3:null,lyv=m.length?m[1]:null;
  var sug=x.suggest||'';
  var hist='<div class="note hist-m">Avg Aug–Oct '+usd(l3)+' · '+(ly?esc(ly.label):'Last year')+' '+usd(lyv)+'</div>';
  return '<tr><td>'+esc(x.name)+'<div class="note">'+esc(x.basis)+'</div>'+(sug?'<div class="suggest"><b>What you can do:</b> '+esc(sug)+'</div>':'')+'</td><td class="n">'+usd(x.est)+hist+'</td><td class="n">'+accCell(x)+'</td><td class="n hist">'+usd(l3)+'</td><td class="n hist">'+usd(lyv)+'</td></tr>'}).join('');
 out+='<section class="panel wide"><h2>'+esc(cur.label)+' projection vs past months</h2><div class="tw"><table class="t t-proj"><colgroup><col class="c-line"><col class="c-amt"><col class="c-amt"><col class="c-amt hist"><col class="c-amt hist"></colgroup><thead><tr><th>Cost line</th><th class="n">'+esc(cur.label)+' proj. '+EST()+'</th><th class="n">Accrued this month</th><th class="n hist">Avg Aug–Oct 2026</th><th class="n hist">'+(ly?esc(ly.label):'Last year')+'</th></tr></thead><tbody>'+rows+
 '<tr><td><b>All ops lines</b></td><td class="n"><b>'+usd(cur.actual)+'</b><div class="note hist-m">Avg Aug–Oct '+usd(last3)+' · '+(ly?esc(ly.label):'Last year')+' '+usd(ly?ly.actual:null)+'</div></td><td class="n"><b>'+usd(acc.total)+'</b><div class="note">'+esc(acc.as_of?('As of '+acc.as_of):'')+(acc.clock_stale?' · clock stale':'')+(acc.invoice_stale?' · invoice feed stale':'')+'</div></td><td class="n hist"><b>'+usd(last3)+'</b></td><td class="n hist"><b>'+usd(ly?ly.actual:null)+'</b></td></tr><tr><td>Allowance</td><td class="n">'+usd(cur.allowance)+' '+EST()+'<div class="note hist-m">Pro-rated to day '+mtd.day+' of '+mtd.days+': '+usd(mtd.allowance_prorated)+'</div></td><td class="n">'+usd(mtd.allowance_prorated)+' '+EST()+'<div class="note">Pro-rated to day '+mtd.day+' of '+mtd.days+'</div></td><td class="n hist">'+usd(h.slice(-3).reduce(function(s,r){return s+r.allowance},0)/3)+'</td><td class="n hist">'+usd(ly?ly.allowance:null)+'</td></tr></tbody></table></div><p class="note">Totals include every line in your allowance; one management line is counted but not itemized here. Accrued this month is what has landed so far (invoices received, clock hours, and jobs already on the schedule through today), as of '+(acc.as_of||'')+'. Stale sources are marked. '+esc(acc.note||'')+'</p></section>';
 /* bonus calculator */
 var srows=sch.map(function(r){return '<tr><td>'+esc(r.label)+'</td><td class="n">'+usdF(r.S)+'</td><td class="n">'+usdF(r.earned)+'</td><td class="n"><b>'+usdF(r.pay)+'</b></td><td class="n">'+usdF(r.paid)+'</td></tr>'}).join('');
 out+='<section class="panel wide"><h2>Bonus calculator</h2><div class="toolbar"><label class="fl bfl">Plan-year savings (under allowance)<input id="bsave" class="txt" inputmode="numeric" value="'+Math.round(assume)+'"></label><button id="bzero">Hold steady ($0)</button><button id="bproj">Use '+esc(cur.label)+' pace ('+usd(pace)+')</button></div>'+
 '<ul class="tight"><li><b>Hold steady:</b> '+usdF(v.plan.hold_steady_annual)+' a year for holding costs at the allowance, paid monthly.</li><li><b>Savings:</b> '+Math.round(v.plan.tier1_cents_per_dollar*100)+'¢ per $1 saved up to '+usdF(v.plan.tier1_savings_limit)+', then '+Math.round(v.plan.tier2_cents_per_dollar*100)+'¢ per $1, no cap. Being over the allowance reduces the bonus the same way; it never goes below $0.</li><li><b>Paid monthly</b> on plan year-to-date results, in $'+v.plan.payment_step.toLocaleString()+' steps. Nothing is ever taken back: a bad month only lowers later payments.</li><li><b>Quality gate:</b> first-time install success must stay at '+v.plan.quality_gate_pct+'% or better for the savings part (now '+v.plan.quality_now_pct+'%, '+esc(v.plan.quality_now_asof)+').</li><li><b>Install overtime</b> is deducted from the pay-plan pool. It only adds install cost when hours cost more than the pool (a pool shortfall).</li><li><b>Big Rocks bounties</b> are separate and paid after each project\'s 90-day proof (see Big Rocks).</li></ul>'+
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
/* ---------- Big Rocks & Projects (one tab) + planning Gantt ---------- */
var LSG='ccb_gantt_v1', GPX=3;
function BR(){return LV().bounty}
function approvedOf(p){var a=(BR().approved||{})[p.id];return a||null}
function bountyLabel(a){return a&&a.bounty_label?a.bounty_label:(a?usdF(a.bounty):usdF(0))}
function diffOf(a,p){var d=(a&&a.difficulty!=null)?a.difficulty:(p&&p.difficulty!=null)?p.difficulty:null;if(d==null){var e=(a&&a.ease!=null)?a.ease:(p&&p.ease);if(e!=null)d=6-e}return d}
function diffLabel(d){if(!d)return '—';var B=BR(),lab=(B.difficulty_labels||{})[d]||'',fac=(B.difficulty_factor||{})[d];return d+' · '+lab+(fac!=null?' ×'+Number(fac).toFixed(2):'')}
function gstate(){var s=load(LSG,null);if(!s)s={order:[],rows:{}};var P=projects();
 P.forEach(function(p){if(s.order.indexOf(p.id)<0)s.order.push(p.id);if(!s.rows[p.id]&&p.plan_start)s.rows[p.id]={start:p.plan_start,days:p.plan_days||30,on:true}});
 s.order=s.order.filter(function(id){return P.some(function(p){return p.id===id})});
 /* owner order override: adopt the file order (= owner order) once per revision, even if this browser saved its own order */
 var rev=D.project_order_rev;if(rev&&s.owner_rev!==rev){var want=P.map(function(p){return p.id});s.order=want.concat(s.order.filter(function(id){return want.indexOf(id)<0}));s.owner_rev=rev;gsave(s)}
 /* owner timing waterfall: adopt the owner start dates once per plan revision, even if this browser saved its own dates */
 var prev=D.project_plan_rev;if(prev&&s.plan_rev!==prev){var ps=D.project_plan_starts||{};Object.keys(ps).forEach(function(id){var r=s.rows[id]||(s.rows[id]={days:30});r.start=ps[id];r.on=true});s.plan_rev=prev;gsave(s)}
 return s}
function gsave(s){save(LSG,s)}
function addDays(s,n){var d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function dDiff(a,b){return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5)}
function fmtD(s){return s?new Date(s+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—'}
function monthKey(s){return s.slice(0,7)}
function nextMonth(k){var y=+k.slice(0,4),m=+k.slice(5,7)+1;if(m>12){m=1;y++}return y+'-'+String(m).padStart(2,'0')}
function mLabel(k){return new Date(k+'-15T12:00:00').toLocaleString('en-US',{month:'short',year:'2-digit'})}
function todayS(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function planYear(k){var st=LV().plan.plan_year_start.slice(0,7),y0=+st.slice(0,4),m0=+st.slice(5,7),y=+k.slice(0,4),m=+k.slice(5,7);return Math.floor(((y-y0)*12+(m-m0))/12)}
/* one row of the plan: dates and bounty */
function planRows(){var s=gstate(),P=projects(),B=BR();
 var rows=s.order.map(function(id){var p=P.find(function(x){return x.id===id}),r=s.rows[id];if(!p)return null;var a=approvedOf(p);
  var on=!!(r&&r.on&&r.start),done=!!(r&&r.done),live=on?(done&&r.done_on?r.done_on:addDays(r.start,+r.days||0)):'',proof=live?addDays(live,B.proof_days):'',pay=proof?nextMonth(monthKey(proof)):'';
  return {p:p,r:r||{},on:on,done:done,live:live,proof:proof,pay:pay,a:a,bounty:a?a.bounty:0,paid:0}}).filter(Boolean);
 /* yearly cap by plan year: scale every bounty in that year by the same factor (do not clip one project) */
 var byPY={};rows.filter(function(x){return x.a&&x.on}).sort(function(x,y){return x.proof<y.proof?-1:1}).forEach(function(x){var py=planYear(x.pay);(byPY[py]=byPY[py]||[]).push(x)});
 Object.keys(byPY).forEach(function(py){var list=byPY[py],sum=list.reduce(function(t,x){return t+x.bounty},0),cap=B.max_per_year==null?1e12:B.max_per_year,scale=sum>cap?cap/sum:1,left=Math.min(sum,cap);
  list.forEach(function(x){var maxP=x.a&&x.a.payoff!=null?Math.floor(x.a.payoff*(B.max_pct_of_payoff||0.2)):x.bounty;x.paid=Math.min(maxP,Math.floor(x.bounty*scale))});
  var used=list.reduce(function(t,x){return t+x.paid},0),i=0;while(used<left&&i<list.length*20){var x=list[i%list.length],maxP=x.a&&x.a.payoff!=null?Math.floor(x.a.payoff*(B.max_pct_of_payoff||0.2)):x.bounty;if(x.paid<maxP&&x.paid<x.bounty){x.paid++;used++}i++}});
 return rows}
function openOverlap(rows){var b=rows.filter(function(x){return x.on}),mx=0,when='';b.forEach(function(x){var d=x.r.start,n=b.filter(function(y){return y.r.start<=d&&y.live>d}).length;if(n>mx){mx=n;when=d}});return {max:mx,when:when}}
function gantt(rows){var B=BR(),t=todayS(),on=rows.filter(function(x){return x.on});
 var first=on.reduce(function(m,x){return x.r.start<m?x.r.start:m},t);first=first<t?first:t;var m0=monthKey(first),last=on.reduce(function(m,x){return x.pay>m?x.pay:m},m0);
 var months=[m0];while(months.length<15||months[months.length-1]<last)months.push(nextMonth(months[months.length-1]));
 var d0=m0+'-01',dEnd=nextMonth(months[months.length-1])+'-01',W=dDiff(d0,dEnd)*GPX,x=function(s){return dDiff(d0,s)*GPX};
 /* cumulative payout by month */
 var byM={};rows.forEach(function(r){if(r.paid)byM[r.pay]=(byM[r.pay]||0)+r.paid});var cum=0,tot=rows.reduce(function(s,r){return s+r.paid},0),Hc=96;
 var cs='<svg class="gcum" width="'+W+'" height="'+Hc+'" viewBox="0 0 '+W+' '+Hc+'">';
 months.forEach(function(k){cum+=byM[k]||0;var xa=x(k+'-01'),w=x(nextMonth(k)+'-01')-xa,h=tot?Math.round(cum/tot*(Hc-34)):0;
  cs+='<rect x="'+(xa+3)+'" y="'+(Hc-16-h)+'" width="'+(w-6)+'" height="'+h+'" fill="#0e7c86" opacity="'+(byM[k]?1:.35)+'"><title>'+mLabel(k)+': '+usdF(cum)+' paid so far'+(byM[k]?' (+'+usdF(byM[k])+' this month)':'')+'</title></rect>';
  if(byM[k])cs+='<text x="'+(xa+w/2)+'" y="'+(Hc-20-h)+'" font-size="10" text-anchor="middle" class="slab">'+usd(cum)+'</text>';
  cs+='<text x="'+(xa+w/2)+'" y="'+(Hc-4)+'" font-size="10" text-anchor="middle">'+mLabel(k)+'</text>'});
 cs+='</svg>';
 var head='<div class="gmonths" style="width:'+W+'px">'+months.map(function(k){var xa=x(k+'-01');return '<div class="gm" style="left:'+xa+'px;width:'+(x(nextMonth(k)+'-01')-xa)+'px">'+mLabel(k)+'</div>'}).join('')+'</div>';
 var tl=(t>=d0&&t<dEnd)?'<div class="gtoday" style="left:'+x(t)+'px"><span>today</span></div>':'';
 var body=rows.map(function(r,i){var p=r.p,lab='<div class="glab"><span class="gord"><button data-mv="-1" data-id="'+esc(p.id)+'" aria-label="Move up"'+(i?'':' disabled')+'>▲</button><button data-mv="1" data-id="'+esc(p.id)+'" aria-label="Move down"'+(i<rows.length-1?'':' disabled')+'>▼</button></span><span class="gname"><b>'+esc(p.id)+'</b> '+esc(shortIdea(p.idea))+'<em>'+(r.a?(r.a.bounty_label||('Bounty '+usdF(r.bounty))):'Pending approval')+'</em></span></div>';
  if(!r.on)return '<div class="grow">'+lab+'<div class="gtrack" style="width:'+W+'px"><button class="gadd" data-add="'+esc(p.id)+'">+ Add to plan</button></div></div>';
  var xs=x(r.r.start),xl=x(r.live),xp=x(r.proof);
  return '<div class="grow">'+lab+'<div class="gtrack" style="width:'+W+'px">'+
   '<div class="gbar'+(r.done?' done':'')+'" data-g="'+esc(p.id)+'" style="left:'+xs+'px;width:'+Math.max(GPX,xl-xs)+'px" title="Build '+fmtD(r.r.start)+' → '+fmtD(r.live)+'">'+(r.done?'✓':'')+'<span class="ghandle" data-h="1"></span></div>'+
   '<div class="gproof" style="left:'+xl+'px;width:'+(xp-xl)+'px" title="'+B.proof_days+'-day proving window '+fmtD(r.live)+' → '+fmtD(r.proof)+'"></div>'+
   '<div class="gmark '+(r.a?'ok':'pend')+'" style="left:'+xp+'px" title="Proven '+fmtD(r.proof)+(r.a?'; paid with the '+mLabel(r.pay)+' payment':'')+'">◆ '+(r.a?usd(r.paid)+(r.paid<r.bounty?' (scaled)':''):'pending')+'</div>'+
   '<div class="glive" style="left:'+xl+'px" title="'+(r.done?'Completed ':'Go-live ')+fmtD(r.live)+'"></div></div></div>'}).join('');
 return '<div class="gcumhead"><b>Projected bounty paid, cumulative by month:</b> '+usdF(tot)+' total'+'</div>'+
  '<div class="gwrap" id="gwrap"><div class="ginner" style="width:'+(W+230)+'px"><div class="grow gcumrow"><div class="glab"></div><div class="gtrack nob" style="width:'+W+'px">'+cs+'</div></div>'+
  '<div class="grow ghead"><div class="glab"><b>Project</b></div><div class="gtrack nob" style="width:'+W+'px">'+head+'</div></div><div class="gbody">'+body+'<div class="gtodaywrap">'+tl+'</div></div></div></div>'+
  '<div class="note glegend"><span class="sw b"></span> build (drag to move, drag the right edge to change length) <span class="sw p"></span> '+B.proof_days+'-day proving window <span class="gmk">◆</span> bounty, paid with the next monthly payment <span class="sw t"></span> today</div>'}
function shortIdea(s){s=String(s||'');var i=s.indexOf(':');return i>0&&i<34?s.slice(0,i):(s.length>46?s.slice(0,44)+'…':s)}
function vRocks(){var B=BR(),rows=planRows(),P=projects(),nA=Object.keys(B.approved||{}).length,ov=openOverlap(rows);
 var aTot=rows.reduce(function(s,r){return s+(r.a?r.bounty:0)},0),pTot=rows.reduce(function(s,r){return s+r.paid},0),payoffA=rows.reduce(function(s,r){return s+(r.a?r.a.payoff:0)},0);
 var out='<section class="panel wide"><h2>Big Rocks &amp; Projects</h2>'+
 (nA?'<div class="banner ok">'+nA+' approved bounty projects. Other projects stay <b>pending Andrew approval</b> ($0 bounty) until he approves them.</div>':'<div class="banner">Bounty projects pending Andrew approval. Bounty $ show as $0 until Andrew approves a project.</div>')+
 '<div class="kv"><div><span>Approved bounties</span><b>'+usdF(aTot)+'</b></div><div><span>Their expected payoff '+EST()+'</span><b>'+usdF(payoffA)+'/yr</b></div><div><span>Projected paid on this plan</span><b>'+usdF(pTot)+'</b></div><div><span>Most builds open at once</span><b class="'+(ov.max>B.max_open?'bad':'')+'">'+ov.max+' of '+B.max_open+' max</b></div></div>'+
 (ov.max>B.max_open?'<p class="note bad">More than '+B.max_open+' builds overlap around '+fmtD(ov.when)+'. Keep '+B.max_open+' or fewer open at once.</p>':'')+
 (pTot<aTot&&rows.some(function(r){return r.a&&r.on})?'<p class="note">The yearly bounty limit ('+usdF(B.max_per_year)+' per plan year) scales every bounty in that year by the same factor so the year stays within the limit (trimmed '+usdF(aTot-pTot)+' on this plan).</p>':'')+
 '<ul class="tight"><li>A bounty is never more than '+Math.round(B.max_pct_of_payoff*100)+'% of the project\'s expected yearly payoff. Difficulty 1 (easiest) to 5 (hardest) changes the share: harder projects keep closer to the full '+Math.round(B.max_pct_of_payoff*100)+'%; easier ones earn a smaller share.</li><li>If approved bounties in a plan year would go over '+usdF(B.max_per_year)+', every bounty in that year is scaled down by the same factor.</li><li>Paid once the project has been proven working for '+B.proof_days+' days after completion, in the next monthly payment.</li><li>Only Andrew approves a bounty project. The board can\'t.</li></ul></section>';
 out+='<section class="panel wide"><h2>Plan</h2><p class="note">Drag a build bar to change its start, drag its right edge to change how long it takes, or use the fields on each project below. ▲▼ reorders. Mark a project complete when it\'s done: its '+B.proof_days+'-day proving window starts that day.</p>'+gantt(rows)+
 '<div class="toolbar"><button id="padd">+ Add project</button><button id="rjson">Export plan (JSON)</button><button id="rcsv">Export CSV</button><label class="btn">Import JSON<input id="rimp" type="file" accept=".json,application/json" hidden></label><button id="rreset">Reset my edits</button></div><p class="note">Edits save in this browser. Export to keep a copy or send it to Andrew.</p></section>';
 var lineOpts=function(v){return '<option value="">Business-wide</option>'+D.lines.filter(function(l){return !l.hidden_amount}).map(function(l){return '<option value="'+l.id+'"'+(l.id===v?' selected':'')+'>'+esc(l.name)+'</option>'}).join('')};
 out+='<section class="panel wide"><h2>Projects</h2><div class="pgrid">'+rows.map(function(x){var p=x.p,r=x.r,a=x.a,bp=!!p.bounty_project||!!a,confirmed=p.review_state==='cliff-confirmed';
  return '<div class="pcard rock'+(a?' on':'')+'" data-id="'+esc(p.id)+'"><div class="phead"><span class="pid">'+esc(p.id)+'</span>'+(a?'<span class="pill ok">Bounty approved</span>':'<span class="pill bot">Pending Andrew approval</span>')+(confirmed?'':'<button data-act="confirm">Confirm</button>')+'</div>'+
  (bp?'<div class="ptitle">'+esc(p.idea)+'</div>':'<label class="fl">Project<textarea data-f="idea" rows="2">'+esc(p.idea)+'</textarea></label>')+
  (p.outcome?'<div class="note">'+esc(p.outcome)+'</div>':'')+
  '<div class="kv sm"><div><span>Expected payoff '+EST()+'</span><b>'+(a?usdF(a.payoff)+'/yr':(p.est_savings?usdF(p.est_savings)+'/yr':'not sized'))+'</b></div><div><span>Difficulty</span><b>'+diffLabel(diffOf(a,p))+'</b></div><div><span>Bounty</span><b>'+bountyLabel(a)+'</b>'+(a&&!a.bounty_label?'<em class="note">'+Math.round(a.bounty/a.payoff*1000)/10+'% of payoff</em>':'')+'</div></div>'+
  (a&&a.measure_line?'<div class="note">'+esc(a.measure_line)+'</div>':'')+
  (p.est_basis?'<div class="note">'+esc(p.est_basis)+'</div>':'')+
  '<div class="frow"><label class="fl">Status<select data-f="status">'+STATUSES.map(function(s){return '<option'+(s===p.status?' selected':'')+'>'+s+'</option>'}).join('')+'</select></label><label class="fl">Owner<input class="txt" data-f="owner" value="'+esc(p.owner)+'"></label></div>'+
  (bp?'':'<div class="frow"><label class="fl">Cost line<select data-f="line">'+lineOpts(p.line)+'</select></label><label class="fl"><span>Est. $/yr '+EST()+'</span><input class="txt" data-f="est_savings" inputmode="numeric" placeholder="— (not sized)" value="'+(p.est_savings==null?'':p.est_savings)+'"></label></div>')+
  '<div class="frow"><label class="fl">Start<input type="date" data-g="start" value="'+esc(r.start||'')+'"></label><label class="fl">Build days<input type="number" min="1" data-g="days" value="'+esc(r.days||30)+'"></label></div>'+
  '<div class="frow"><label class="fl">Complete<select data-g="done"><option value="0">Not yet</option><option value="1"'+(x.done?' selected':'')+'>Yes</option></select></label><label class="fl">Completed on<input type="date" data-g="done_on" value="'+esc(r.done_on||'')+'"'+(x.done?'':' disabled')+'></label></div>'+
  '<div class="kv sm"><div><span>'+(x.done?'Completed':'Go-live')+'</span><b>'+fmtD(x.live)+'</b></div><div><span>Proven ('+BR().proof_days+' days)</span><b>'+fmtD(x.proof)+'</b></div><div><span>Paid with</span><b>'+(x.pay&&a?mLabel(x.pay)+' payment':'—')+'</b></div></div>'+
  '<label class="fl">Next step<textarea data-f="next_step" rows="1" placeholder="Add the next step">'+esc(p.next_step||'')+'</textarea></label>'+
  (x.on?'<button class="lnk" data-off="'+esc(p.id)+'">Remove from plan</button>':'<button class="lnk" data-add="'+esc(p.id)+'">+ Add to plan</button>')+'</div>'}).join('')+'</div></section>';
 return out}
function rockCsv(){var f=['id','idea','status','owner','approved','expected_payoff','difficulty','bounty','start','build_days','complete','completed_on','go_live','proven','paid_with'];
 return f.join(',')+'\n'+planRows().map(function(x){var p=x.p,a=x.a,v=[p.id,p.idea,p.status,p.owner,!!a,a?a.payoff:(p.est_savings||''),diffOf(a,p)||'',a?a.bounty:0,x.r.start||'',x.r.days||'',x.done,x.r.done_on||'',x.live,x.proof,a&&x.pay?x.pay:''];return v.map(function(z){z=z==null?'':String(z);return /[",\n]/.test(z)?'"'+z.replace(/"/g,'""')+'"':z}).join(',')}).join('\n')}
function setProj(id,k,v){var P=projects(),i=P.findIndex(function(p){return p.id===id});if(i<0)return;P[i][k]=v;P[i].updated=todayS();setProjects(P)}
function bindRocks(){
 document.querySelectorAll('.pcard.rock').forEach(function(card){var id=card.dataset.id;
  card.querySelectorAll('[data-f]').forEach(function(c){c.addEventListener('change',function(){var v=c.value.trim();if(c.dataset.f==='est_savings')v=v===''?null:(+v.replace(/[$,]/g,'')||null);if(c.dataset.f==='line'&&v==='')v=null;setProj(id,c.dataset.f,v);if(c.tagName!=='TEXTAREA')go('rocks')})});
  card.querySelectorAll('[data-g]').forEach(function(c){c.addEventListener('change',function(){var s=gstate(),r=s.rows[id]||(s.rows[id]={days:30});var k=c.dataset.g,v=c.value;
   if(k==='days')v=Math.max(1,parseInt(v||1,10));if(k==='done'){v=v==='1';if(v&&!r.done_on)r.done_on=todayS()}if(k==='start'&&v)r.on=true;r[k]=v;gsave(s);go('rocks')})});
  var cb=card.querySelector('[data-act=confirm]');if(cb)cb.onclick=function(){setProj(id,'review_state','cliff-confirmed');setProj(id,'confirmed_by','Cliff');setProj(id,'confirmed_on',todayS());go('rocks')}});
 document.querySelectorAll('[data-add]').forEach(function(b){b.onclick=function(){var s=gstate(),id=b.dataset.add,r=s.rows[id]||{days:30};r.on=true;if(!r.start)r.start=todayS();s.rows[id]=r;gsave(s);go('rocks')}});
 document.querySelectorAll('[data-off]').forEach(function(b){b.onclick=function(){var s=gstate(),r=s.rows[b.dataset.off];if(r)r.on=false;gsave(s);go('rocks')}});
 document.querySelectorAll('[data-mv]').forEach(function(b){b.onclick=function(){var s=gstate(),i=s.order.indexOf(b.dataset.id),j=i+(+b.dataset.mv);if(j<0||j>=s.order.length)return;var t=s.order[i];s.order[i]=s.order[j];s.order[j]=t;gsave(s);go('rocks')}});
 /* drag build bars (pointer events: mouse, pen and touch) */
 document.querySelectorAll('.gbar[data-g]').forEach(function(bar){bar.addEventListener('pointerdown',function(ev){ev.preventDefault();var id=bar.dataset.g,s=gstate(),r=s.rows[id];if(!r)return;
  var resize=!!ev.target.dataset.h,x0=ev.clientX,L0=parseFloat(bar.style.left),W0=parseFloat(bar.style.width),dd=0;bar.setPointerCapture(ev.pointerId);bar.classList.add('drag');
  var mv=function(e){dd=Math.round((e.clientX-x0)/GPX);if(resize)bar.style.width=Math.max(GPX,W0+dd*GPX)+'px';else bar.style.left=(L0+dd*GPX)+'px'};
  var up=function(){bar.removeEventListener('pointermove',mv);bar.removeEventListener('pointerup',up);bar.removeEventListener('pointercancel',up);bar.classList.remove('drag');
   if(dd){if(resize)r.days=Math.max(1,(+r.days||1)+dd);else{r.start=addDays(r.start,dd);if(r.done&&r.done_on)r.done_on=addDays(r.done_on,dd)}gsave(s);var sc=$('#gwrap').scrollLeft;go('rocks');var g=$('#gwrap');if(g)g.scrollLeft=sc;window.scrollTo(0,window._gy||0)}};
  window._gy=window.scrollY;bar.addEventListener('pointermove',mv);bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up)})});
 $('#padd').onclick=function(){var P=projects(),n=P.reduce(function(m,p){return Math.max(m,+p.id.slice(1)||0)},0)+1;P.push({id:'P'+String(n).padStart(2,'0'),line:null,idea:'New project',owner:'Cliff',status:'Idea',est_savings:null,est_basis:'',source:'Cliff',next_step:'',review_state:'cliff-confirmed',suggested_by:'Cliff',confirmed_by:'Cliff',confirmed_on:todayS(),updated:todayS()});setProjects(P);go('rocks')};
 $('#rjson').onclick=function(){dl('big-rocks-plan.json',JSON.stringify({exported:new Date().toISOString(),plan:gstate(),projects:projects()},null,1),'application/json')};
 $('#rcsv').onclick=function(){dl('big-rocks-plan.csv',rockCsv(),'text/csv')};
 $('#rimp').onchange=function(ev){var f=ev.target.files[0];if(!f)return;f.text().then(function(s){try{var j=JSON.parse(s);if(j.plan&&j.plan.rows)gsave(j.plan);if(Array.isArray(j.projects))setProjects(j.projects);go('rocks')}catch(e){alert('Not a Big Rocks export file')}})};
 $('#rreset').onclick=function(){if(confirm('Discard your plan and project edits in this browser?')){localStorage.removeItem(LSG);localStorage.removeItem(LS.p);go('rocks')}}
}
function bindV2(t){
 if(t==='live'){var b=$('#bsave');if(b)b.onchange=function(){var n=+b.value.replace(/[$,\s]/g,'');save(LS2.s,isNaN(n)?null:n);go('live')};var bp=$('#bproj');if(bp)bp.onclick=function(){var c=LV().estimates[LV().estimates.length-1];save(LS2.s,Math.round(c.under*12/1000)*1000);go('live')};var bz=$('#bzero');if(bz)bz.onclick=function(){localStorage.removeItem(LS2.s);go('live')}}
 if(t==='rocks')bindRocks()
}
