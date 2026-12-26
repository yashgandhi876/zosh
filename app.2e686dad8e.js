try{sessionStorage.removeItem('zosh_rl')}catch(e){}   // loaded fine: a later missing file may reload once again
const $=s=>document.querySelector(s);
// TOOLPAGE-BEGIN  also runs on the search pages of the calculators (toolcalc.py)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(v,d=1,sign=true)=>v==null?'–':(sign&&v>0?'+':'')+(v*100).toFixed(d)+'%';
const cls=v=>v==null?'':v>0?'up':v<0?'down':'';
const num=(v,d=2)=>v==null?'–':Number(v).toLocaleString('en-IN',{maximumFractionDigits:d,minimumFractionDigits:d});
// TOOLPAGE-END
// a price: two decimals (or d), but enough to show three digits of a coin priced far below 1
const pnum=(v,d=2)=>{const a=Math.abs(v);return v==null||!(a>0&&a<.1)?num(v,d):num(v,Math.min(14,2-Math.floor(Math.log10(a))))};
const GNAME={Strong:'Strong evidence',Moderate:'Some evidence',Weak:'Weak evidence','No edge':'No clear effect','Too few':'Too few cases'};
const gchip=g=>`<span class="chip g-${esc((g||'').split(/[ -]/)[0])}">${esc(GNAME[g]||g)}</span>`;
const arrow=b=>b==='bullish'?'<span class="up">▲</span>':b==='bearish'?'<span class="down">▼</span>':'·';
const mk=m=>m&&m!=='INDEX'?`<span class="mk"${m==='CA'?' title="Toronto Stock Exchange"':''}>${m==='IN'?'NSE':m==='CRYPTO'?'CRYPTO':m==='MF'?'FUND':m==='CA'?'TSX':'US'}</span>`:'';
const mktOf=t=>/\.MF$/.test(t)?'MF':/\.(NS|BO)$/.test(t)?'IN':/\.TO$/.test(t)?'CA':/-USD$/.test(t)?'CRYPTO':t.startsWith('^')?'INDEX':'US';
let DPM=21;   // bars per month: 21 trading days for stocks, 30 for crypto (trades every day)
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const ago=iso=>{const m=(Date.now()-new Date(iso))/6e4;return m<60?Math.round(m)+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const link=t=>`go('s/${encodeURIComponent(t)}')`;
const rrChip=x=>x?`<span class="rr" title="Compared with other stocks in the same market: risk from volatility, worst fall and beta; past return from typical 3-month returns over 5 years"><span class="r-${x.risk}">${x.risk} risk</span><span>${x.reward} past return</span></span>`:'';
// The public website is a learning tool: it describes what followed a pattern in the past (prices up to
// 30 days ago), never which patterns show now, and never tells anyone to buy or sell. See public.py.
// The desktop app keeps the trading wording.
const isUp=a=>a==='BUY'||a==='UP';
const dirTxt=a=>STATIC?(isUp(a)?'Up':a==='SELL'||a==='DOWN'?'Down':a):a;
const actChip=a=>a?`<span class="act ${isUp(a)?'BUY':'SELL'}">${dirTxt(a)}</span>`:'';
function planText(p,withExit){if(!p)return '';const buy=isUp(p.action);
  if(STATIC)return `In past cases, measured from the close of the day the pattern appeared over about <b>${p.hold_days} ${DPM===30?'days':'trading days'} (~${Math.round(p.hold_days/DPM*10)/10} months)</b>, the price <b>${buy?'rose':'fell'}</b> in ${pct(p.win,0,false)} of ${p.n} cases: median <b class="${buy?'up':'down'}">${pct(p.median)}</b> vs ${pct(p.normal_median)} for an ordinary day. Typical move the other way first: ${pct(p.typical_dip)}; 1 in 5 cases saw worse than ${pct(p.bad_dip)}.`;
  return `<b>${buy?'Buy':'Sell (or avoid buying)'}</b> at the close of the trigger day, hold about <b>${p.hold_days} ${DPM===30?'days':'trading days'} (~${Math.round(p.hold_days/DPM*10)/10} months)</b>${withExit&&p.exit_by?` (exit around <b>${p.exit_by}</b>)`:''}. Past result: median <b class="${buy?'up':'down'}">${pct(p.median)}</b> vs ${pct(p.normal_median)} for an ordinary day; worked in <b>${pct(p.win,0,false)}</b> of ${p.n} cases. Typical move against you on the way: ${pct(p.typical_dip)}; 1 in 5 cases saw worse than ${pct(p.bad_dip)}.`}
const months=d=>Math.round(d/DPM);
function longText(p){if(!p)return '';const buy=isUp(p.action);return `<b>Long-term view (${months(p.hold_days)} months):</b> after this pattern the stock ${buy?'rose':'fell'} — median ${pct(p.median)} vs ${pct(p.normal_median)} for an ordinary ${months(p.hold_days)}-month stretch, ${pct(p.win,0,false)} of ${p.n} cases (p ${num(p.p,2)}).`}
function planShort(p){if(!p)return '';return `${actChip(p.action)} ${STATIC?'over':'hold'} ~${p.hold_days}d · median ${pct(p.median)} <span class="sub">(normal ${pct(p.normal_median)})</span> · ${pct(p.win,0,false)} ${STATIC?'went that way':'worked'} · dip ${pct(p.typical_dip)}`}
const lchip=l=>l&&!STATIC?`<span class="ls ls-${l.status}" title="${esc((l.notes||[]).join(' '))}">${l.status==='Unchanged'?'learned: no change':l.status}</span>`:'';
function learnBox(l){if(!l||STATIC)return '';return `<div class="learn"><div>${lchip(l)} Expected to work ${pct(l.expected,0,false)} of the time → after learning <b>${pct(l.adjusted,0,false)}</b></div>${(l.notes||[]).map(n=>`<div>· ${esc(n)}</div>`).join('')}</div>`}
const REASONS={market:'Market moved against it',against_trend:'Traded against the market trend',shock:'One-day shock',high_vol:'High volatility at entry',results:'Results inside the hold',news:'News during the hold',noise:'No clear cause (normal swings)'};
let SET={capital:1000000,risk_pct:1,max_position_pct:20,target_hit:0.65,high_conf_only:false};
async function loadSettings(){try{SET=await api('/api/settings')}catch(e){}}
async function saveSettings(p){SET=await api('/api/settings',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(p)})}
const confChip=(c,th)=>c==null||STATIC?'':`<span class="conf ${th!=null&&c>=th?'hi':''}" title="Confidence model score">conf ${Math.round(c*100)}%</span>`;
function sizeBox(p,entry,C,conf){if(STATIC||!p||!entry)return '';const stop=entry*(1+p.bad_dip),per=Math.abs(entry-stop);if(!per)return '';
  let q=Math.floor(SET.capital*SET.risk_pct/100/per);q=Math.min(q,Math.floor(SET.capital*SET.max_position_pct/100/entry));const tgt=entry*(1+p.median);
  return `<div class="size"><div><span class="sub">Quantity</span><b>${q.toLocaleString('en-IN')}</b></div><div><span class="sub">Position</span><b>${C}${num(q*entry,0)}</b></div><div><span class="sub">Stop-loss</span><b class="down">${C}${num(stop)}</b></div><div><span class="sub">Target (past median)</span><b class="up">${C}${num(tgt)}</b></div><div><span class="sub">Money at risk</span><b>${C}${num(q*per,0)}</b></div><div><span class="sub">Reward : risk</span><b>${num(Math.abs(tgt-entry)/per,1)}</b></div></div><div class="note">Stop = the level only 1 in 5 past cases went beyond. Size keeps a stop-out to ${SET.risk_pct}% of your ${C!=='₹'?'':'₹'}${num(SET.capital,0)} capital (max ${SET.max_position_pct}% in one stock). Change these in the Portfolio tab.${C!=='₹'?' Capital is treated in the same units as the share price.':''}</div>${kellyNote(p,conf,Math.abs(tgt-entry)/per)}`}
// Kelly ceiling for a stop-or-target trade, from the out-of-sample confidence (not the in-sample win rate)
function kellyNote(p,conf,rr){if(!p||p.action!=='BUY')return '';
  if(conf==null||!(rr>0))return '<div class="note">Kelly sizing needs a confidence score from unseen years; this signal has none, so no Kelly figure is shown.</div>';
  const f=QM.kelly(conf,rr),half=f/2,mine=SET.risk_pct/100;
  if(f<=0)return `<div class="note"><b>Kelly: no trade.</b> At a ${pct(conf,0,false)} chance and ${num(rr,1)} reward : risk, the odds do not cover the losses, so Kelly says risk nothing.</div>`;
  return `<div class="note"><b>Kelly ceiling:</b> risk at most ${pct(f,1,false)} of capital on this trade; half-Kelly is ${pct(half,1,false)}. Your rule risks ${pct(mine,1,false)}${mine>half?', <span class="down">more than half-Kelly</span>':''}. It treats the trade as either hitting the stop or the target, using the ${pct(conf,0,false)} chance from unseen years. Kelly is a ceiling, not a target; going over it lowers long-run growth. The chance itself is an estimate with error, and a small error in it moves Kelly a lot, so the true ceiling is likely lower.</div>`}
let charts=[],liveT=null;const kill=()=>{if(liveT){clearInterval(liveT);liveT=null}charts.forEach(c=>c.destroy());charts=[];if(typeof LWC!=='undefined'&&LWC){try{LWC.remove()}catch(e){}LWC=null}};
let ST={universes:[],job:{}};

const SKEY=s=>String(s).replace(/\^/g,'IDX_').replace(/&/g,'_and_').replace(/[^A-Za-z0-9._-]/g,'_');
const LIVE_ONLY='This needs the desktop app. The online demo is read-only and refreshes itself after each market close.';
const LIVE_TAB_LIVE_ONLY=true;
function staticUrl(path){const u=new URL(path,'http://x'),ep=u.pathname.replace(/^\/api\//,''),q=u.searchParams;
  if(ep==='funds/extra')return 'api/funds_extra.json';
  if(ep==='premarket')return `api/premarket_${/^US$/.test(q.get('market')||'')?'US':'IN'}.json`;
  if(ep==='penny')return 'api/penny.json';
  if(ep==='weekly')return /^\d{4}-\d\d-\d\d$/.test(q.get('week')||'')?`api/weekly/${q.get('week')}.json`:'api/weekly.json';
  if(ep==='weekly_index')return 'api/weekly/index.json';
  if(ep==='reactions')return 'api/reactions.json';
  if(ep==='dates')return 'api/dates.json';
  if((ep==='research'||ep==='policy')&&/^(IN|US|CA|CRYPTO|MF)$/.test(q.get('market')||''))return `api/${ep}_${q.get('market')}.json`;
  if(['whereto','flows','status','settings','matches','learning','track','names','experiments','ipo','rates','assets','fx','isin','metals','realestate','world','research','policy','llm','funds','screener','health','record','official','fund_holdings','pairs','quantmath'].includes(ep))return `api/${ep}.json`;
  if(ep==='confidence')return `api/confidence/${(Math.round((+q.get('target')||0.65)*20)/20).toFixed(2)}.json`;
  if(ep==='scan')return `api/scan/${SKEY(q.get('u'))}.json`;
  if(ep==='breadth')return `api/breadth/${SKEY(q.get('u'))}.json`;
  if(['analyze','chart','results'].includes(ep))return `api/${ep}/${SKEY(q.get('symbol'))}.json`;
  if(ep==='compare')return `api/compare/${SKEY(q.get('tickers'))}_${q.get('period')}.json`;
  return null}
// ---------- income tax engine (tax year 2026-27) ----------
// Line-for-line port of stockpatterns/incometax.py; tests/test_tax.py checks both.
// TAX-BEGIN
const TAX=(()=>{
const YEAR='2026-27',METRO_50=['Delhi','Mumbai','Kolkata','Chennai','Bengaluru','Hyderabad','Pune','Ahmedabad'];
const INF=Infinity,NEW=[[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[INF,.30]];
const oldSlabs=age=>{const first=age==='80+'?500000:age==='60-80'?300000:250000;const o=[[first,0]];if(first<500000)o.push([500000,.05]);return o.concat([[1000000,.20],[INF,.30]])};
const slabTax=(inc,S)=>{let t=0,lo=0;for(const [hi,r] of S){if(inc>lo)t+=(Math.min(inc,hi)-lo)*r;lo=hi}return t};
const round10=x=>x>=0?Math.floor(x/10+0.5)*10:-round10(-x);
function surcharge(inc,tax,S,regime){let steps=[[50000000,.37],[20000000,.25],[10000000,.15],[5000000,.10]];if(regime==='new')steps=steps.slice(1);
  for(const [th,r] of steps)if(inc>th){const sc=tax*r;let below=slabTax(th,S);below+=surcharge(th,below,S,regime);return Math.max(0,Math.min(sc,below+(inc-th)-tax))}
  return 0}
const n=(d,k)=>{const v=+d[k];return isFinite(v)&&v>0?v:0};
function compute(inp,regime){const age=inp.age||'<60',senior=age==='60-80'||age==='80+',old=regime==='old',lines=[];
  const salBase=n(inp,'basic')+n(inp,'da'),hra=n(inp,'hra_received'),empNps=n(inp,'employer_nps');
  const gross=salBase+hra+n(inp,'other_allowances')+n(inp,'bonus')+empNps;
  let hraEx=0;if(old&&hra){const pct=METRO_50.includes(inp.city)?.5:.4;hraEx=Math.max(0,Math.min(hra,n(inp,'rent_paid')-.1*salBase,pct*salBase))}
  const oldEx=old?Math.min(n(inp,'old_exempt'),Math.max(0,gross-hraEx)):0;
  const std=gross?Math.min(gross,old?50000:75000):0,ptax=old?Math.min(n(inp,'professional_tax'),2500):0;
  const salary=Math.max(0,gross-hraEx-oldEx-std-ptax);
  lines.push(['Gross salary',gross],['HRA exemption',-hraEx],['Other exempt allowances',-oldEx],['Standard deduction',-std],['Professional tax',-ptax],['Income from salary',salary]);
  const nav=Math.max(0,n(inp,'rent_received')-n(inp,'municipal_tax')),letOut=.7*nav-n(inp,'letout_interest');
  const selfInt=old?Math.min(n(inp,'home_loan_interest'),200000):0;let hp=letOut-selfInt;if(hp<0)hp=old?Math.max(hp,-200000):0;
  lines.push(['Income from house property',hp]);
  const fam=n(inp,'family_pension'),famDed=Math.min(fam/3,old?15000:25000);
  const other=n(inp,'savings_interest')+n(inp,'deposit_interest')+n(inp,'other_income')+fam-famDed;
  lines.push(['Income from other sources',other]);
  const gti=Math.max(0,salary+hp+other);lines.push(['Gross total income',gti]);
  const ded={};const npsCap=((!old||inp.govt_employee)?.14:.10)*salBase;ded['Employer NPS (80CCD(2))']=Math.min(empNps,npsCap);
  if(old){ded['Section 123 (80C, PPF, ELSS, EPF, LIC...)']=Math.min(n(inp,'sec123'),150000);ded['Extra NPS (80CCD(1B))']=Math.min(n(inp,'nps_self_extra'),50000);
    const hs=(senior||inp.self_senior_spouse)?50000:25000,hpar=inp.parents_senior?50000:25000;
    ded['Health insurance (80D)']=Math.min(n(inp,'health_self'),hs)+Math.min(n(inp,'health_parents'),hpar);
    if(senior)ded['Deposit interest (80TTB)']=Math.min(n(inp,'savings_interest')+n(inp,'deposit_interest'),50000);
    else ded['Savings interest (80TTA)']=Math.min(n(inp,'savings_interest'),10000);
    ded['Education loan interest (80E)']=n(inp,'education_loan_interest');ded['Donations (80G)']=n(inp,'donation_100')+.5*n(inp,'donation_50');
    const dis={'40':75000,'80':125000};ded['Disability (80U)']=dis[String(inp.disability_self||'')]||0;ded['Dependent with disability (80DD)']=dis[String(inp.disability_dependent||'')]||0;
    ded['Medical treatment (80DDB)']=Math.min(n(inp,'medical_80ddb'),senior?100000:40000);
    if(!hra&&n(inp,'rent_paid')){const adj=Math.max(0,gti-Object.values(ded).reduce((a,b)=>a+b,0));ded['Rent paid, no HRA (80GG)']=Math.max(0,Math.min(60000,.25*adj,n(inp,'rent_paid')-.1*adj))}}
  const totDed=Math.min(gti,Object.values(ded).reduce((a,b)=>a+b,0));for(const [k,v] of Object.entries(ded))if(v)lines.push([k,-v]);
  const income=round10(gti-totDed),S=old?oldSlabs(age):NEW,tax=slabTax(income,S);let rebate=0;
  if(old&&income<=500000)rebate=Math.min(tax,12500);else if(!old)rebate=income<=1200000?Math.min(tax,60000):Math.max(0,tax-(income-1200000));
  const after=tax-rebate,sc=after?surcharge(income,after,S,regime):0,cess=.04*(after+sc),total=round10(after+sc+cess);
  return {regime,total_income:income,slab_tax:tax,rebate,surcharge:sc,cess,tax:total,lines,deductions:totDed,hra_exempt:hraEx,marginal_rate:marginal(income,S)}}
function marginal(inc,S){for(const [hi,r] of S)if(inc<=hi)return r;return S[S.length-1][1]}
function compare(inp){const nw=compute(inp,'new'),od=compute(inp,'old');return {new:nw,old:od,better:nw.tax<=od.tax?'new':'old',saving:Math.abs(nw.tax-od.tax),tax_year:YEAR}}
return {compute,compare,YEAR,METRO_50};
})();
// TAX-END
// ---------- calculators in the browser (website) ----------
// Line-for-line ports of metals.landed_cost and private.py, so the website can run
// them without the desktop app. tests/test_calc_parity.py checks them against Python.
// CALC-BEGIN
const CALC=(()=>{
const r=(x,d)=>{if(x==null||!isFinite(x))return x;const f=10**d;return Math.round(x*f)/f};
const INDIA_COSTS={customs_duty_pct:6.0,gst_pct:3.0,making_charge_pct:8.0,etf_expense_pct:0.5,sgb_interest_pct:2.5,physical_buyback_discount_pct:3.0};
function landedCost(spot,mode='physical',costs=null){
  const c={...INDIA_COSTS,...(costs||{})};if(!(spot>0))return {error:'spot price must be positive'};
  let entry,exit,recurring;
  if(mode==='physical'){entry=spot*(1+c.customs_duty_pct/100)*(1+c.gst_pct/100);entry*=1+c.making_charge_pct/100;exit=spot*(1-c.physical_buyback_discount_pct/100);recurring=0}
  else if(mode==='etf'){entry=spot*(1+c.gst_pct/100);exit=spot*(1-0.1/100);recurring=c.etf_expense_pct/100}
  else if(mode==='sgb'){entry=spot;exit=spot;recurring=-c.sgb_interest_pct/100}
  else return {error:`unknown mode '${mode}'`};
  const be=exit?entry/exit-1:NaN;
  return {mode,spot:r(spot,4),entry:r(entry,4),exit:r(exit,4),entry_premium_pct:r((entry/spot-1)*100,3),exit_discount_pct:r((1-exit/spot)*100,3),
    annual_drag_pct:r(recurring*100,3),breakeven_move_pct:r(be*100,3),
    note:mode==='physical'?'Physical bullion has the highest round trip; an ETF is cheapest for trading; an SGB pays a coupon but is illiquid and has a long lock-in.':'Charges are indicative - check your own jeweller, broker or the RBI issue.'}}
function dilution(own,rounds,start=1e6){
  if(!(own>0&&own<=100))return {error:'ownership_pct must be between 0 and 100'};
  let total=start;const mine=start*own/100;const path=[{round:'start',pre_money:null,raise:null,new_investor_pct:null,your_pct:r(own,4)}];
  for(const x of rounds){if(x.pre_money<=0||x.raise_amount<0)return {error:`round '${x.name}' has a non-positive pre-money valuation`};
    if(x.option_pool_pct){let tp=total*x.option_pool_pct/100;tp/=Math.max(1e-9,1-x.option_pool_pct/100);total+=Math.max(0,tp)}
    const price=x.pre_money/total,ns=price>0?x.raise_amount/price:0,inv=ns/(total+ns)*100;total+=ns;
    path.push({round:x.name,pre_money:r(x.pre_money,2),raise:r(x.raise_amount,2),price_per_share:r(price,6),new_investor_pct:r(inv,4),your_pct:r(mine/total*100,4)})}
  const fin=mine/total*100;
  return {path,final_pct:r(fin,4),dilution_x:fin?r(own/fin,3):null,note:'Shares set aside for staff usually come out of your share, not the new investor\'s. It is the line people most often miss in an offer.'}}
function safe(amount,cap,kind='post',disc=0,next=null,other=0){
  if(!(amount>0&&cap>0))return {error:'amount and cap must be positive'};if(kind!=='post'&&kind!=='pre')return {error:"kind must be 'post' or 'pre'"};
  const capPct=amount/cap*100,lines={cap:r(capPct,4)};let dOut=null;
  if(disc&&next){dOut=amount/(next*(1-disc/100))*100;lines.discount=r(dOut,4)}
  let own,formula;if(kind==='post'){own=capPct;formula='amount / post-money cap'}
  else{own=amount/(cap+amount+Math.max(0,other))*100;formula='amount / (cap + all pre-money SAFE money)';lines.pre_money_safe=r(own,4)}
  if(dOut!=null){own=Math.max(own,dOut);formula+='; takes the discount when it is cheaper'}
  return {kind,amount:r(amount,2),cap:r(cap,2),ownership_pct:r(own,4),by:lines,effective_valuation:own?r(amount/(own/100),2):null,formula,
    note:kind==='post'?'A post-money SAFE fixes your ownership, so later SAFEs dilute the founders rather than you. Pre-money SAFEs dilute each other.':'Pre-money SAFEs dilute each other; the earlier ones do better.'}}
function prefsOf(H){const p={};for(const h of H)if(h.is_preferred)p[h.name]=h.pref_multiple*h.invested;return p}
function allocate(proceeds,H,conv){const prefs=prefsOf(H),paid={};for(const h of H)if(h.is_preferred&&!conv.has(h.name))paid[h.name]=prefs[h.name];
  const res=Math.max(0,proceeds-Object.values(paid).reduce((a,b)=>a+b,0)),grp=H.filter(h=>!h.is_preferred||conv.has(h.name)||h.participating);
  const gs=grp.reduce((a,h)=>a+h.shares,0),price=gs>0?res/gs:0,pay={};for(const h of H)pay[h.name]=0;
  for(const k in paid)pay[k]+=paid[k];for(const h of grp)pay[h.name]+=h.shares*price;return [pay,price]}
function wfResult(proceeds,H,pay,status,tp){const ts=H.reduce((a,h)=>a+h.shares,0);
  const rows=H.map(h=>{const p=pay[h.name]||0;return {name:h.name,shares:h.shares,share_pct:ts?r(h.shares/ts*100,4):null,invested:h.invested,payout:r(p,2),
    multiple:h.invested?r(p/h.invested,3):null,preferred:h.is_preferred,participating:h.participating,pct_of_proceeds:proceeds?r(p/proceeds*100,4):null}});
  rows.sort((a,b)=>b.payout-a.payout);
  return {proceeds:r(proceeds,2),total_preference:r(tp,2),status,holders:rows,note:'Non-participating preferred convert only when their shares are worth more than their preference; participating preferred take both, which is why the same exit can pay common stock nothing.'}}
function waterfall(proceeds,H){
  if(proceeds<0)return {error:'proceeds cannot be negative'};if(!H.length)return {error:'no holders'};
  if(!(H.reduce((a,h)=>a+h.shares,0)>0))return {error:'total shares must be positive'};
  const prefs=prefsOf(H),tp=Object.values(prefs).reduce((a,b)=>a+b,0);
  if(proceeds<=tp){const pay={};for(const h of H)pay[h.name]=h.is_preferred?proceeds*(tp?prefs[h.name]/tp:0):0;return wfResult(proceeds,H,pay,'preferences not fully covered',tp)}
  const np=H.filter(h=>h.is_preferred&&!h.participating);let conv=new Set(np.map(h=>h.name));
  for(let i=0;i<100;i++){const [,price]=allocate(proceeds,H,conv);const want=new Set(np.filter(h=>h.shares*price>=prefs[h.name]).map(h=>h.name));
    if(want.size===conv.size&&[...want].every(x=>conv.has(x)))break;conv=want}
  const [pay]=allocate(proceeds,H,conv);let over=0;
  for(const h of H)if(h.is_preferred&&h.participating&&h.participation_cap){const cap=h.participation_cap*h.invested;if(pay[h.name]>cap){over+=pay[h.name]-cap;pay[h.name]=cap}}
  if(over>0){const capped=new Set(H.filter(h=>h.is_preferred&&h.participating&&h.participation_cap).map(h=>h.name));
    const el=H.filter(h=>!capped.has(h.name)&&pay[h.name]>0),w=el.reduce((a,h)=>a+h.shares,0);if(w>0)for(const h of el)pay[h.name]+=over*h.shares/w}
  return wfResult(proceeds,H,pay,'solved',tp)}
const DEFAULT_OUTCOMES=[[0,.5],[1.5,.2],[3,.15],[10,.1],[30,.04],[100,.01]];
function erf(x){// Abramowitz-Stegun 7.1.26 is too coarse for parity; use a series/continued fraction
  const s=Math.sign(x);x=Math.abs(x);if(x<3){let sum=x,term=x,n=0;while(Math.abs(term)>1e-17*Math.abs(sum)&&n<200){n++;term*=-x*x/n;sum+=term/(2*n+1)}return s*2/Math.sqrt(Math.PI)*sum}
  let f=0;for(let k=60;k>=1;k--)f=k/2/(x+f);return s*(1-Math.exp(-x*x)/Math.sqrt(Math.PI)/(x+f))}
function powerLaw(outcomes=DEFAULT_OUTCOMES,dpy=10,years=5,target=3){
  const tpz=outcomes.reduce((a,o)=>a+o[1],0);if(Math.abs(tpz-1)>1e-6)return {error:`outcome probabilities must sum to 1 (got ${tpz.toFixed(4)})`};
  if(dpy<=0||years<=0)return {error:'deals_per_year and years must be positive'};
  const exp=outcomes.reduce((a,[m,p])=>a+m*p,0),n=dpy*years,v=outcomes.reduce((a,[m,p])=>a+p*(m-exp)**2,0),sd=n?Math.sqrt(v/n):NaN;
  let pc;if(sd&&sd>0){const z=(target-exp)/sd;pc=0.5*(1-erf(z/Math.SQRT2))}else pc=exp>=target?1:0;
  const pz=outcomes[0][0]===0?outcomes[0][1]:0;
  return {n_deals:n,expected_multiple:r(exp,3),sd_of_portfolio_multiple:sd===sd?r(sd,3):null,target_multiple:target,prob_clearing_target:r(pc,4),
    outcomes:outcomes.map(([m,p])=>({multiple:m,probability:p})),loss_rate:pz,prob_every_deal_fails:r(pz**n,6),
    reading:`With ${n} equal cheques the average multiple is expected to be ${exp.toFixed(2)}x, and there is roughly a ${(pc*100).toFixed(0)}% chance of clearing ${target.toFixed(1)}x. The typical result is far worse than the average, because a few big winners pull the average up.`,
    caveat:'The outcome mix is an assumption you supply, not a measurement. Change it and every number moves.'}}
function indiaTax(buy,sell,shares,months,slab=30){if(!(shares>0))return {error:'shares must be positive'};
  const gain=(sell-buy)*shares,lt=months>24,rate=lt?12.5:+slab,tax=Math.max(0,gain)*rate/100;
  return {gain:r(gain,2),long_term:lt,rate_pct:rate,tax:r(tax,2),net:r(gain-tax,2),note:'Long-term: 12.5% without indexation (unlisted, >24 months). Short-term: slab rate. Losses on unlisted shares can only be set off against capital gains, not salary.'}}
const F=v=>+v||0;
// request bodies are read exactly as wealth_api.py reads them
function run(ep,b){b=b||{};
  if(ep==='metals/cost')return landedCost(F(b.spot),b.mode||'physical',b.costs||null);
  if(ep==='private/dilution')return dilution(F(b.ownership_pct)||100,(b.rounds||[]).map((x,i)=>({name:String(x.name||`Round ${i+1}`),pre_money:F(x.pre_money),raise_amount:F(x.raise_amount),option_pool_pct:F(x.option_pool_pct)})));
  if(ep==='private/safe')return safe(F(b.amount),F(b.cap),b.kind||'post',F(b.discount_pct),b.next_round_pre_money?F(b.next_round_pre_money):null,F(b.other_safe_amount));
  if(ep==='private/waterfall')return waterfall(F(b.proceeds),(b.holders||[]).map((h,i)=>({name:String(h.name||`Holder ${i+1}`),shares:F(h.shares),invested:F(h.invested),
    pref_multiple:F(h.pref_multiple)||1,participating:!!h.participating,participation_cap:h.participation_cap?F(h.participation_cap):null,is_preferred:!!h.is_preferred})));
  if(ep==='private/powerlaw'){const o=(b.outcomes||[]).map(([m,p])=>[F(m),F(p)]);return powerLaw(o.length?o:DEFAULT_OUTCOMES,Math.trunc(F(b.deals_per_year))||10,Math.trunc(F(b.years))||5,F(b.target_multiple)||3)}
  if(ep==='private/tax')return indiaTax(F(b.buy_price),F(b.sell_price),F(b.shares),Math.trunc(F(b.holding_months)),F(b.slab_pct)||30);
  return null}
return {run};
})();
// CALC-END
// ---------- portfolio risk in the browser (website) ----------
// A port of portfolio.analyse() that works from the small api/px/<ticker>.json files.
// tests/test_pf_parity.py checks it against the Python on the same prices.
// FIND-BEGIN  search over every stock, fund and index name; tests/test_search_names.py runs this block in node
// what people call a company when neither its ticker nor its listed name says so (old names, brands, short names)
const FIND_AKA={zomato:'ETERNAL.NS',blinkit:'ETERNAL.NS',google:'GOOGL GOOG',youtube:'GOOGL GOOG',facebook:'META',instagram:'META',whatsapp:'META',
  airtel:'BHARTIARTL.NS',jio:'JIOFIN.NS RELIANCE.NS',ril:'RELIANCE.NS','l&t':'LT.NS',hul:'HINDUNILVR.NS',vi:'IDEA.NS',sbi:'SBIN.NS',lic:'LICI.NS',bob:'BANKBARODA.NS',
  policybazaar:'POLICYBZR.NS',ltimindtree:'LTM.NS',ltim:'LTM.NS',mindtree:'LTM.NS',mcdowell:'UNITDSPR.NS',tatamotors:'TMPV.NS TMCV.NS','tata motors':'TMPV.NS TMCV.NS',
  nifty:'^NSEI',nifty50:'^NSEI',banknifty:'^NSEBANK','bank nifty':'^NSEBANK',sensex:'^BSESN'};
const FIND_SKIP=/^(shares?|stocks?|price|funds?|mutual|ltd|limited|inc|the|of)$/,FIND_KIND={INDEX:0,IN:1,US:2,CA:3,CRYPTO:4,MF:5};
const findNorm=s=>String(s||'').toLowerCase().replace(/ & | and /g,' ').replace(/[^a-z0-9&]+/g,' ').trim(),findTight=s=>s.replace(/ /g,'');
// letters to add, drop, change or swap to turn one word into the other; stops counting past max
function findDist(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p2=[],p=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],p2[j-2]+1)}
    if(Math.min(...c)>max)return max+1;p2=p;p=c}
  return p[b.length]}
// Best first: the exact name, then names that start with it, then a word inside, then all the words in any order.
// Equal matches: Indian companies before funds, so "hdfc" shows HDFC Bank and not twelve HDFC funds.
// near=true also offers close spellings, marked near, when nothing matches as typed.
function findNames(names,q,near){const v=findNorm(q),t=findTight(v);if(!t)return [];
  const own=k=>Object.prototype.hasOwnProperty.call(FIND_AKA,k)?FIND_AKA[k].split(' '):[],aka=[...own(v),...own(t)];
  const words=v.split(' ').filter(w=>!FIND_SKIP.test(w)),core=words.join(' ')||v,ct=findTight(core);
  const list=names.map(x=>{const d=findNorm(x.display),n=findNorm(x.name);return {x,d,n,dt:findTight(d),nt:findTight(n),y:String(x.symbol).toLowerCase()}});
  const tier=({x,d,n,dt,nt,y})=>{if(aka.includes(x.symbol))return 0;if([dt,nt].includes(t)||y===String(q).trim().toLowerCase())return 0;
    if(dt.startsWith(ct))return 1;if((n+' ').startsWith(core+' '))return 1.5;if(n.startsWith(core)||(ct.length>3&&nt.startsWith(ct)))return 2;if((' '+n).includes(' '+core))return 3;
    const all=(' '+n+' '+d);if(words.length>1&&words.every(w=>all.includes(' '+w)))return 4;
    return ct.length>3&&(dt.includes(ct)||nt.includes(ct))?5:9};
  const order=(a,b)=>a[0]-b[0]||(FIND_KIND[a[1].market]??9)-(FIND_KIND[b[1].market]??9)||a[1].display.localeCompare(b[1].display);
  const hit=list.map(o=>[tier(o),o.x]).filter(a=>a[0]<9).sort(order);
  if(hit.length||!near||ct.length<5)return hit.slice(0,12).map(a=>a[0]?a[1]:{...a[1],exact:true});
  const max=ct.length<6?1:2,far=o=>{const w=o.n.split(' ');return Math.min(...[o.dt,...w.filter(z=>z.length>3),w.slice(0,2).join(''),w.slice(0,3).join('')].filter(z=>z[0]===ct[0]).map(z=>findDist(ct,z,max)),max+1)};
  return list.map(o=>[far(o),o.x]).filter(a=>a[0]<=max).sort(order).slice(0,5).map(a=>({...a[1],near:true}))}
// FIND-END
// SLUG-BEGIN  the address of a stock's search page (seo.slug_of); tests/test_sharecard.py checks they agree
const SLUG_MK={IN:'nse',US:'us',CA:'tsx',CRYPTO:'crypto',MF:'fund',INDEX:'index'};
const seoSlug=r=>{const mk=Object.prototype.hasOwnProperty.call(SLUG_MK,r.market)?SLUG_MK[r.market]:'x';
  const base=r.market==='MF'&&r.name?r.name:(r.display||r.symbol||'');
  return (base+'-'+mk).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')};
// SLUG-END
// TICK-BEGIN  row -> Yahoo ticker for imports; tests/test_import_tickers.py runs this block in node
const toTSX=s=>s.endsWith('.TO')?s:s.replace(/\./g,'-')+'.TO';     // BIP.UN -> BIP-UN.TO, Yahoo's spelling
function csvTicker(s,cur){const c=String(cur??'').toUpperCase();     // same rule as personal.parse_csv
  if(c==='CAD')return toTSX(s);return (s.includes('.')||s.startsWith('^')||s.endsWith('-USD'))?s:c==='INR'?s+'.NS':s}
function brokerTicker(s,ex,cur,isin,fallback=x=>x){ex=String(ex||'');cur=String(cur||'');isin=String(isin||'');
  if(/^\d{6}$/.test(s))return s+'.BO';
  if(/TSXV|VENTURE|CSE/.test(ex))return null;                          // not on the main Toronto board: ask for the symbol
  if(/TSX|TORONTO/.test(ex)||cur==='CAD')return toTSX(s);
  if(/NASDAQ|NYSE|US|AMEX/.test(ex)||cur==='USD'||/^US\d/.test(isin))return s.replace('.','-');   // a New York listing, even of a Canadian company
  if(s.endsWith('.TO'))return s;
  if(/^CA\d/.test(isin))return toTSX(s);                              // Canadian ISIN and no exchange or currency: Toronto
  if(s.endsWith('-USD')||s.includes('.'))return s;
  return fallback(s)}
// TICK-END
// PF-BEGIN
// Quant maths for the browser: a port of the vendored qtmath functions the site needs.
// tests/test_quant.py checks every function here against the Python on the same inputs.
// QM-BEGIN
const QM=(()=>{
// standard normal CDF to double precision (Hart 1968, as given by West 2005)
const ncdf=x=>{const a=Math.abs(x);let c=0;if(a<=37){const e=Math.exp(-a*a/2);
  if(a<7.07106781186547){let b=3.52624965998911e-2*a+0.700383064443688;b=b*a+6.37396220353165;b=b*a+33.912866078383;b=b*a+112.079291497871;b=b*a+221.213596169931;b=b*a+220.206867912376;c=e*b;
    b=8.83883476483184e-2*a+1.75566716318264;b=b*a+16.064177579207;b=b*a+86.7807322029461;b=b*a+296.564248779674;b=b*a+637.333633378831;b=b*a+793.826512519948;b=b*a+440.413735824752;c/=b}
  else{let b=a+0.65;b=a+4/b;b=a+3/b;b=a+2/b;b=a+1/b;c=e/b/2.506628274631}}return x>0?1-c:c};
const npdf=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
const chk=(S,K,s,T)=>{if(!(S>0&&K>0))throw new Error('Spot and strike must be above zero.');if(!(T>0))throw new Error('Time to expiry must be above zero.');if(!(s>0))throw new Error('Volatility must be above zero.')};
const d12=(S,K,r,s,T)=>{chk(S,K,s,T);const d1=(Math.log(S/K)+(r+s*s/2)*T)/(s*Math.sqrt(T));return [d1,d1-s*Math.sqrt(T)]};
const call=(S,K,r,s,T)=>{const [d1,d2]=d12(S,K,r,s,T);return S*ncdf(d1)-K*Math.exp(-r*T)*ncdf(d2)};
const put=(S,K,r,s,T)=>{const [d1,d2]=d12(S,K,r,s,T);return K*Math.exp(-r*T)*ncdf(-d2)-S*ncdf(-d1)};
// Greeks in qtmath's units: theta per year, vega and rho per 1.00 of vol or rate
function greeks(S,K,r,s,T,kind){const [d1,d2]=d12(S,K,r,s,T),c=kind==='call',disc=K*Math.exp(-r*T),decay=-S*npdf(d1)*s/(2*Math.sqrt(T));
  return {price:c?call(S,K,r,s,T):put(S,K,r,s,T),delta:c?ncdf(d1):ncdf(d1)-1,gamma:npdf(d1)/(S*s*Math.sqrt(T)),vega:S*npdf(d1)*Math.sqrt(T),
    theta:c?decay-r*disc*ncdf(d2):decay+r*disc*ncdf(-d2),rho:c?disc*T*ncdf(d2):-disc*T*ncdf(-d2)}}
function iv(price,S,K,r,T,kind){if(!(S>0&&K>0&&T>0))throw new Error('Spot, strike and time must be above zero.');
  const f=kind==='call'?call:put,disc=K*Math.exp(-r*T),lo0=kind==='call'?Math.max(S-disc,0):Math.max(disc-S,0),hi0=kind==='call'?S:disc;
  if(!(lo0<price&&price<hi0))throw new Error(`A ${kind} with these terms must be priced between ${lo0.toFixed(2)} and ${hi0.toFixed(2)}. This premium is outside that range, so no volatility fits it.`);
  let lo=1e-6,hi=5;const g=x=>f(S,K,r,x,T)-price;if(g(lo)>0||g(hi)<0)throw new Error('No volatility between 0% and 500% gives this premium.');
  for(let i=0;i<200&&hi-lo>1e-13;i++){const m=(lo+hi)/2;if(g(m)>0)hi=m;else lo=m}return (lo+hi)/2}
const kelly=(p,b)=>{if(!(p>=0&&p<=1))throw new Error('p must be between 0 and 1');if(!(b>0))throw new Error('b must be positive');return (b*p-(1-p))/b};
// Ledoit-Wolf (2004) covariance toward the scaled identity, from return columns R[asset][day]
function lw(R){const n=R.length,t=R[0].length,X=R.map(c=>{const m=c.reduce((a,v)=>a+v,0)/t;return c.map(v=>v-m)});
  const S=X.map(a=>X.map(b=>{let s=0;for(let k=0;k<t;k++)s+=a[k]*b[k];return s/t}));
  let mu=0;for(let i=0;i<n;i++)mu+=S[i][i];mu/=n;
  let d2=0,ss=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=S[i][j]-(i===j?mu:0);d2+=v*v;ss+=S[i][j]*S[i][j]}d2/=n;
  let x4=0;for(let k=0;k<t;k++){let q=0;for(let i=0;i<n;i++)q+=X[i][k]*X[i][k];x4+=q*q}
  const b2=Math.min((x4/t-ss)/(n*t),d2),delta=d2<=0?1:Math.min(1,Math.max(0,b2/d2));
  return {S:S.map((row,i)=>row.map((v,j)=>delta*(i===j?mu:0)+(1-delta)*v)),delta}}
function solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];
    for(let r=c+1;r<n;r++){const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}
  const x=Array(n).fill(0);for(let r=n-1;r>=0;r--){let s=M[r][n];for(let k=r+1;k<n;k++)s-=M[r][k]*x[k];x[r]=s/M[r][r]}return x}
function minVar(S){const n=S.length;let act=[...Array(n).keys()];
  for(;;){const x=solve(act.map(i=>act.map(j=>S[i][j])),act.map(()=>1)),sum=x.reduce((a,v)=>a+v,0),w=x.map(v=>v/sum);
    if(w.every(v=>v>=-1e-12)){const out=Array(n).fill(0);act.forEach((i,k)=>out[i]=Math.max(0,w[k]));const s=out.reduce((a,v)=>a+v,0);return out.map(v=>v/s)}
    let m=0;for(let k=1;k<w.length;k++)if(w[k]<w[m])m=k;act.splice(m,1)}}
// eigenvalues of a symmetric matrix (cyclic Jacobi)
function eig(A){const n=A.length,M=A.map(r=>[...r]);
  for(let sweep=0;sweep<100;sweep++){let off=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)off+=M[i][j]*M[i][j];if(off<1e-30)break;
    for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){if(Math.abs(M[p][q])<1e-300)continue;
      const th=(M[q][q]-M[p][p])/(2*M[p][q]),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<n;k++){const a=M[k][p],b=M[k][q];M[k][p]=c*a-s*b;M[k][q]=s*a+c*b}
      for(let k=0;k<n;k++){const a=M[p][k],b=M[q][k];M[p][k]=c*a-s*b;M[q][k]=s*a+c*b}}}
  return M.map((r,i)=>r[i])}
function optimize(R,w,names){if(R.length<2||R[0].length<=60)return null;
  const {S,delta}=lw(R),n=S.length,wm=minVar(S),q=x=>{let s=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++)s+=x[i]*S[i][j]*x[j];return s};
  const vol=x=>Math.sqrt(Math.max(q(x),0)*252),pv=q(w),Sw=S.map(r=>r.reduce((a,v,j)=>a+v*w[j],0));
  const d=S.map((r,i)=>Math.sqrt(r[i])),lam=eig(S.map((r,i)=>r.map((v,j)=>v/(d[i]*d[j])))).map(v=>Math.max(v,0)),tot=lam.reduce((a,v)=>a+v,0);
  return {shrinkage:delta,vol_now:vol(w),vol_minvar:vol(wm),pc1_share:Math.max(...lam)/tot,effective_n_minvar:1/wm.reduce((a,v)=>a+v*v,0),
    weights:names.map((nm,i)=>({display:nm,now:w[i],minvar:wm[i],risk_share:pv?w[i]*Sw[i]/pv:w[i]}))}}
return {ncdf,d12,call,put,greeks,iv,kelly,lw,minVar,eig,optimize};
})();
// QM-END
const PF=(()=>{
const SCEN=[['gfc','2008 global financial crisis','2008-01-08','2009-03-09'],['taper','2013 taper tantrum (India)','2013-05-22','2013-08-28'],
  ['china','2015–16 China and oil sell-off','2015-08-10','2016-02-11'],['demon','2016 demonetisation','2016-11-08','2016-12-26'],
  ['covid','2020 COVID crash','2020-02-19','2020-03-23'],['rates','2022 rate-hike sell-off','2022-01-03','2022-06-16'],
  ['hindenburg','2023 Hindenburg report on Adani','2023-01-24','2023-02-28'],['election','2024 India election-result day','2024-06-03','2024-06-04']]
  .map(([id,name,start,end])=>({id,name,start,end}));
const SHOCKS=[-0.10,-0.20,-0.30],FX='INR=X',FX_OF={US:FX,CRYPTO:FX,CA:'CADINR=X'},CUR_OF={US:'$',CRYPTO:'$',CA:'C$'};
const mk=t=>t.startsWith('^')?'INDEX':/\.MF$/.test(t)?'MF':/\.(NS|BO)$/.test(t)?'IN':/\.TO$/.test(t)?'CA':/-USD$/.test(t)?'CRYPTO':'US';
const disp=t=>/\.(NS|BO|MF|TO)$/.test(t)?t.slice(0,-3):/-USD$/.test(t)?t.slice(0,-4).replace(/(?<=[A-Z])\d{3,}$/,''):t;
const bench=t=>{const m=mk(t);return m==='CRYPTO'?'BTC-USD':m==='US'?'^GSPC':m==='CA'?'^GSPTSE':'^NSEI'};
const DAY=864e5,ts=d=>Date.parse(d+'T00:00:00Z');
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const varp=a=>{const m=mean(a);return a.reduce((x,y)=>x+(y-m)**2,0)/a.length};
const cov1=(a,b)=>{const ma=mean(a),mb=mean(b);let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-ma)*(b[i]-mb);return s/(a.length-1)};
const pctl=(a,q)=>{const s=[...a].sort((x,y)=>x-y),h=(s.length-1)*q/100,lo=Math.floor(h);return s[lo]+(h-lo)*((s[Math.min(lo+1,s.length-1)])-s[lo])};
const pearson=(a,b)=>{const ma=mean(a),mb=mean(b);let n=0,da=0,db=0;for(let i=0;i<a.length;i++){const x=a[i]-ma,y=b[i]-mb;n+=x*y;da+=x*x;db+=y*y}return da>0&&db>0?n/Math.sqrt(da*db):NaN};
const r2=x=>Math.round(x*100)/100;
function analyse(hold,P){
  if(!hold.length)return {holdings:[]};
  const fx=P[FX],usd=fx&&fx.c.length?fx.c[fx.c.length-1]:null,rows=[],missing=[];
  const lastRate=m=>{const f=P[FX_OF[m]];return f&&f.c.length?f.c[f.c.length-1]:null};
  for(const h of hold){const t=h.ticker,p=P[t];if(!p||!p.c.length){missing.push(t);continue}
    const last=p.c[p.c.length-1],m=mk(t),rate=FX_OF[m]?lastRate(m):1;if(rate==null){missing.push(t);continue}
    const value=last*h.qty*rate,cost=(h.avg_price||last)*h.qty*rate;
    rows.push({ticker:t,display:disp(t),market:m,qty:h.qty,avg_price:h.avg_price??null,last,currency:CUR_OF[m]||'₹',value,pnl:value-cost,
      pnl_pct:cost?value/cost-1:null,last_date:p.d[p.d.length-1]})}
  if(!rows.length)return {holdings:[],missing};
  const total=rows.reduce((a,r)=>a+r.value,0);for(const r of rows)r.weight=r.value/total;
  // daily returns in rupees on each series' own calendar, then aligned on the union of dates
  const fxAtOf=f=>{if(!f)return null;const D=f.d.map(ts);return d=>{let lo=0,hi=D.length-1,k=-1;const x=ts(d);while(lo<=hi){const mid=(lo+hi)>>1;if(D[mid]<=x){k=mid;lo=mid+1}else hi=mid-1}return k<0?NaN:f.c[k]}};
  const rets=rows.map(r=>{const p=P[r.ticker];let c=p.c;const fxAt=FX_OF[r.market]?fxAtOf(P[FX_OF[r.market]]):null;if(fxAt)c=c.map((v,i)=>v*fxAt(p.d[i]));
    const m=new Map();for(let i=1;i<c.length;i++){const v=c[i]/c[i-1]-1;m.set(p.d[i],isFinite(v)?v:NaN)}return m});
  let dates=[...new Set(rows.flatMap(r=>P[r.ticker].d))].sort();
  dates=dates.filter(d=>rets.some(m=>Number.isFinite(m.get(d))));
  if(!dates.length)return {holdings:rows,missing,total,usd_inr:usd,cad_inr:lastRate('CA'),days:0};
  const cut=ts(dates[dates.length-1])-3*365*DAY;dates=dates.filter(d=>ts(d)>=cut);
  const R=rets.map(m=>dates.map(d=>{const v=m.get(d);return Number.isFinite(v)?v:0}));
  const w=rows.map(r=>r.weight),port=dates.map((_,i)=>R.reduce((a,col,j)=>a+col[i]*w[j],0));
  const out={holdings:rows,missing,total,usd_inr:usd,cad_inr:lastRate('CA'),days:dates.length};
  if(dates.length>60){
    const q95=pctl(port,5),q99=pctl(port,1),worst=Math.min(...port),wi=port.indexOf(worst);
    let cp=1,peak=1,mdd=0;for(const x of port){cp*=1+x;peak=Math.max(peak,cp);mdd=Math.min(mdd,cp/peak-1)}
    const tail=port.filter(x=>x<=q95);
    out.risk={vol_annual:Math.sqrt(varp(port))*Math.sqrt(252),var95_1d:-q95*total,var99_1d:-q99*total,cvar95_1d:-mean(tail)*total,
      var95_10d:-q95*Math.sqrt(10)*total,worst_day:worst,worst_day_date:dates[wi],max_drawdown:mdd};
    const n=R.length,C=n>1?R.map(a=>R.map(b=>cov1(a,b))):[[varp(R[0])]];
    const Cw=C.map(row=>row.reduce((a,v,j)=>a+v*w[j],0)),pv=w.reduce((a,v,i)=>a+v*Cw[i],0);
    out.optimizer=QM.optimize(R,w,rows.map(r=>r.display));
    rows.forEach((r,i)=>{r.risk_share=pv?w[i]*Cw[i]/pv:w[i]});
    out.correlation={tickers:rows.map(r=>r.display),matrix:R.map(a=>R.map(b=>{const v=pearson(a,b);return Number.isFinite(v)?r2(v):0}))};
    for(const [name,b] of [['beta_nifty','^NSEI'],['beta_sp500','^GSPC']]){const p=P[b];if(!p)continue;
      const m=new Map();for(let i=1;i<p.c.length;i++)m.set(p.d[i],p.c[i]/p.c[i-1]-1);
      const br=dates.map(d=>{const v=m.get(d);return Number.isFinite(v)?v:0});if(varp(br)>0)out.risk[name]=cov1(port,br)/varp(br)}}
  const hhi=rows.reduce((a,r)=>a+r.weight**2,0),top=rows.reduce((a,r)=>r.weight>a.weight?r:a,rows[0]);
  const ws=m=>rows.filter(r=>r.market===m).reduce((a,r)=>a+r.weight,0);
  out.concentration={top:top.display,top_weight:top.weight,effective_n:hhi?1/hhi:null,india:ws('IN'),us:ws('US'),canada:ws('CA'),crypto:ws('CRYPTO')};
  out.stress=stress(rows,P,fx,total);
  return out}
function stress(rows,P,fx,total){const out=[];
  for(const sc of SCEN){let loss=0;const parts=[],est=[];
    for(const r of rows){const [a,b]=(P[r.ticker].sc||{})[sc.id]||[];let ret,how;
      if(a&&b){ret=b/a-1;how='actual'}
      else{const bp=P[bench(r.ticker)],[ba,bb]=bp?(bp.sc||{})[sc.id]||[]:[];if(!(ba&&bb)){parts.push({display:r.display,ret:null,how:'no data'});continue}
        ret=P[r.ticker].beta*(bb/ba-1);how='estimated';est.push(r.display)}
      const rf=FX_OF[r.market]?P[FX_OF[r.market]]:null;if(rf){const [fa,fb]=(rf.sc||{})[sc.id]||[];if(fa&&fb)ret=(1+ret)*(fb/fa)-1}
      loss+=r.value*ret;parts.push({display:r.display,ret,how})}
    const np=P['^NSEI'],[na,nb]=np?(np.sc||{})[sc.id]||[]:[],nRet=na&&nb?nb/na-1:null;
    if(!parts.some(p=>p.ret!=null)){out.push({...sc,pnl:null,pnl_pct:null,nifty:nRet,parts:[],estimated:[],note:'no price data for this period'});continue}
    const sorted=parts.map((p,i)=>[p,i]).sort((x,y)=>((x[0].ret==null)-(y[0].ret==null))||((x[0].ret||0)-(y[0].ret||0))||(x[1]-y[1])).map(x=>x[0]);
    out.push({...sc,pnl:loss,pnl_pct:total?loss/total:null,nifty:nRet,parts:sorted.slice(0,6),estimated:est})}
  for(const sh of SHOCKS){const loss=rows.reduce((a,r)=>a+r.value*P[r.ticker].beta*sh,0);
    out.push({id:`shock${Math.trunc(sh*100)}`,name:`Markets fall ${Math.abs(Math.trunc(sh*100))}% (beta-based)`,start:null,end:null,pnl:loss,
      pnl_pct:total?loss/total:null,nifty:sh,parts:[],estimated:[]})}
  return out}
return {analyse,need:hold=>[...new Set([...hold.map(h=>h.ticker),'^NSEI','^GSPC',...(hold.some(h=>mk(h.ticker)==='CRYPTO')?['BTC-USD']:[]),
  ...(hold.some(h=>mk(h.ticker)==='CA')?['^GSPTSE']:[]),...hold.map(h=>FX_OF[mk(h.ticker)]).filter(Boolean)])]};
})();
// PF-END
async function staticPortfolio(){
  const hold=(meLoad().holdings||[]).filter(h=>+h.qty>0).map(h=>({ticker:h.ticker,qty:+h.qty,avg_price:h.avg_price!=null?+h.avg_price:null}));
  const P={};await Promise.all(PF.need(hold).map(t=>fetch(`api/px/${SKEY(t)}.json`).then(r=>r.ok?r.json():null).then(j=>{if(j)P[t]=j}).catch(()=>{})));
  const out=PF.analyse(hold,P);
  // funds show as scheme codes in the maths; give customers their names instead
  const nm={};for(const h of meLoad().holdings||[])if(/\.MF$/.test(h.ticker)&&h.name)nm[h.ticker.slice(0,-3)]=sn(h.name).slice(0,28);
  const fix=d=>nm[d]||d;(out.holdings||[]).forEach(r=>r.display=fix(r.display));if(out.correlation)out.correlation.tickers=out.correlation.tickers.map(fix);
  if(out.concentration)out.concentration.top=fix(out.concentration.top);(out.stress||[]).forEach(x=>{(x.parts||[]).forEach(q=>q.display=fix(q.display));x.estimated=(x.estimated||[]).map(fix)});
  return out}
// the visitor's own watchlist on the website: kept in this browser only
const WKEY='zosh_watch',myWatch=()=>{const w=LS.get(WKEY,null);return Array.isArray(w)?w:[]};
async function staticWatchScan(){
  const W=myWatch(),keys=(ST.universes||[]).map(u=>u.key).filter(k=>k!=='watchlist');
  const scans=(await Promise.all(keys.map(k=>fetch(`api/scan/${k}.json`).then(r=>r.ok?r.json():null).catch(()=>null)))).filter(Boolean);
  const pick=(f)=>{const seen=new Set(),out=[];for(const sc of scans)for(const x of (sc[f]||[]))if(W.includes(x.symbol)&&!seen.has(x.symbol+(x.pattern||x.name||''))){seen.add(x.symbol+(x.pattern||x.name||''));out.push(x)}return out};
  const stocks=[],seen=new Set();for(const sc of scans)for(const x of (sc.stocks||[]))if(W.includes(x.symbol)&&!seen.has(x.symbol)){seen.add(x.symbol);stocks.push(x)}
  const n=stocks.length,share=f=>n?Math.round(stocks.filter(f).length/n*100):null;
  return {universe:'watchlist',name:'Watchlist',market:'MIXED',generated:scans.map(x=>x.generated).sort().pop()||'',index:null,stocks,
    signals:pick('signals'),watch:pick('watch'),events:pick('events'),failed:W.filter(t=>!seen.has(t)),
    breadth:{n,above200:share(x=>x.dist200>0),above50:share(x=>x.above50),advancers:share(x=>x.day_ret>0)}}}
async function staticApi(path,opt){const ep=path.replace(/^\/api\//,'').split('?')[0];
  if(ep==='settings'){let d={};try{d=JSON.parse(localStorage.getItem('pd_settings')||'{}')}catch(e){}
    const base=await fetch('api/settings.json').then(r=>r.json()).catch(()=>({}));
    if(opt&&opt.method==='POST'){d={...d,...JSON.parse(opt.body)};try{localStorage.setItem('pd_settings',JSON.stringify(d))}catch(e){}}
    return {...base,...d}}
  if(ep==='search'){if(!window._names)window._names=await fetch('api/names.json').then(r=>r.json()).catch(()=>[]);
    const p=new URL(path,'http://x').searchParams;return findNames(window._names,p.get('q')||'',p.get('near')==='1')}
  if(ep==='news'){const sym=new URL(path,'http://x').searchParams.get('symbol')||'';const r=await fetch(`api/news/${SKEY(sym)}.json`);
    if(!r.ok)throw new Error('News is saved each day for some stocks only, and this is not one of them today.');return r.json()}
  if(ep==='live'||ep==='live/quote')throw new Error(LIVE_ONLY);
  if(ep.startsWith('me/'))return meApi(ep,path,opt);
  if(ep==='portfolio'){if(!(opt&&opt.method==='POST'))return staticPortfolio();
    const b=JSON.parse(opt.body||'{}');if(b.action==='remove'){const d=meLoad();d.holdings=d.holdings.filter(h=>h.ticker!==b.ticker);meSave(d);return {ok:true}}
    return meApi('me/holding','/api/me/holding',{method:'POST',body:JSON.stringify(b)})}
  if(ep==='watchlist'&&opt&&opt.method==='POST'){const b=JSON.parse(opt.body||'{}');const w=myWatch().filter(x=>x!==b.symbol);if(b.action!=='remove'&&b.symbol)w.push(b.symbol);LS.set(WKEY,w);return {ok:true,watchlist:w}}
  if(ep==='scan'&&new URL(path,'http://x').searchParams.get('u')==='watchlist')return staticWatchScan();
  if(ep==='metals/cost'||ep.startsWith('private/')){const c=CALC.run(ep,opt&&opt.body?JSON.parse(opt.body):{});if(c){if(c.error)throw new Error(c.error);return c}}
  if(opt&&opt.method&&opt.method!=='GET')throw new Error(LIVE_ONLY);
  const url=staticUrl(path);if(!url)throw new Error(LIVE_ONLY);
  const pre=_pre[url];delete _pre[url];
  const r=await (pre||fetch(url));
  if(!r.ok){if(ep==='analyze'){const sym=new URL(path,'http://x').searchParams.get('symbol');throw new Error(`ZOSH does not have a page for ${sym.replace(/\.NS$/,'')} yet. It covers the largest Indian, US and Canadian companies; try the search box.`)}
    throw new Error('Not in this snapshot yet.')}
  const j=await r.json();if(ep==='analyze'&&j&&j.symbol)j.in_watchlist=myWatch().includes(j.symbol);return j}
async function api(path,opt){if(STATIC)return staticApi(path,opt);const r=await fetch(path,opt);const j=await r.json().catch(()=>({error:'Bad response from the app.'}));if(!r.ok)throw new Error(j.error||r.statusText);return j}

// ---------- status / tabs ----------
async function refreshStatus(){try{ST=await api('/api/status')}catch(e){return}
  const j=ST.job||{};$('#status').textContent=j.running?`${j.label}: ${j.message}`:(ST.last_refresh&&ST.last_refresh.at?`Last full refresh ${ST.last_refresh.at.slice(5)}`:'');
  const rb=$('#refAll');if(rb){const all=j.running&&j.label==='Refresh all';rb.disabled=!!j.running;rb.classList.toggle('busy',all);rb.querySelector('.lbl').textContent=all?'Refreshing…':'Refresh all';
    let pb=$('#progbar');const m=all&&/^(\d+)\/(\d+)/.exec(j.message||'');if(m){if(!pb){pb=document.createElement('div');pb.id='progbar';pb.className='progbar';document.body.appendChild(pb)}pb.style.width=Math.round(100*(+m[1]-0.5)/+m[2])+'%'}else if(pb)pb.remove()}
  const u=ST.claude_usage||{};$('#foot').textContent=ST.claude?`Ask Claude: ${u.calls||0} calls, ${(u.input_tokens||0).toLocaleString()} input + ${(u.output_tokens||0).toLocaleString()} output tokens so far, ${u.cache_hits||0} answers reused from cache.`:'';
  drawTabs()}
const IC={
 world:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',
 tax:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
 salary:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
 calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h4"/>',
 retire:'<circle cx="12" cy="9" r="4"/><path d="M12 1v2M4.2 4.2l1.4 1.4M1 12h2M21 12h2M18.4 5.6l1.4-1.4M3 21h18M6 17h12"/>',
 loan:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 14l4 4M14 14h.01M10 18h.01"/>',
 matches:'<path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"/><path d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z"/><circle cx="12" cy="12" r="2"/>',
 index:'<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
 crypto:'<circle cx="12" cy="12" r="9"/><path d="M9 8h4.5a2 2 0 0 1 0 4H9h5a2 2 0 0 1 0 4H9V8Zm2-2v2m0 8v2"/>',
 funds:'<path d="M21 12A9 9 0 1 1 12 3v9h9Z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15V3.5Z"/>',
 watch:'<path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1 6.1L12 17.1 6.6 20l1-6.1L3.1 9.5l6.2-.9L12 3Z"/>',
 money:'<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Z"/><circle cx="16" cy="14.5" r="1.2"/>',
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2Z"/><path d="M10 21h4"/>',
 compare:'<path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0L7 7Zm10 0-3 7a3 3 0 0 0 6 0l-3-7Z"/>',
 home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
 bonds:'<path d="M3 10h18L12 4 3 10Z"/><path d="M5 10v8m4-8v8m6-8v8m4-8v8M3 20h18"/>',
 ipo:'<path d="M4 21V4l8 3 8-3v11l-8 3-8-3"/>',
 live:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="9"/>',
 metals:'<path d="M4 8h16v8H4z"/><path d="M7 8V5h10v3"/><path d="M7 16v3h10v-3"/>',
 private:'<path d="M5 15c0-5 3-9 7-12 4 3 7 7 7 12l-7 4-7-4Z"/><circle cx="12" cy="10" r="2"/>',
 research:'<path d="M9 3v6l-5 9a2 2 0 0 0 1.8 3h12.4A2 2 0 0 0 20 18l-5-9V3"/><path d="M8 3h8"/><path d="M7 15h10"/>',
 risk:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/>',
 screener:'<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
 learn:'<path d="M2 9l10-5 10 5-10 5L2 9Z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
 guide:'<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4V4Z"/><path d="M8 8h6M8 12h6"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 week:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h3M14 14h3M7 17h3"/>',
 results:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'};
const svg=k=>`<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||IC.index}</svg>`;
const uIcon=u=>u.market==='CRYPTO'?'crypto':u.market==='MF'?'funds':u.key==='watchlist'?'watch':'index';
// The website shows history and money tools only; predictions live in the desktop app.
const PRED_ONLY=['matches','live','learning'];
const HOME=()=>'today';
function navGroups(){
  const U=ST.universes||[];
  return [['',[['today','Today','matches'],['premarket','Before the open','live'],['weekly','Week in review','week'],['flows','Investor money','money'],['reactions','After results','results'],...(STATIC?[]:[['matches','Matches','matches'],['live','Live','live']])]],
    ['Markets',[['world','World markets','world'],...U.map(u=>['u/'+u.key,u.name,uIcon(u)])]],
    ['My money',[['money','My money','money'],['alerts','Price alerts','bell'],['dates','Results & dividend dates','results']]],
    ['Plan & tax',[['wealth','My wealth in N years','calc'],['tax','Income tax','tax'],['salary','Salary & HRA','salary'],['taxtools','Capital gains & more','tax'],['corp','Split, bonus & demerger','tax'],['plan','Investing calculators','calc'],['retire','Retirement & savings','retire'],['loans','Loans & EMI','loan']]],
    ['Tools',[['screener','Find stocks','screener'],['penny','Penny stocks','ipo'],['sectors','Sectors','index'],['dividends','Dividends','money'],['compare','Compare','compare'],['realestate','Real estate','home'],['metals','Metals','metals'],['private','Startup investing','private'],['safe','Bonds & FDs','bonds'],['ipo','IPOs','ipo']]],
    ['Trading tools',[   // one page to a line
      ['charts','Side-by-side charts','index'],
      ['test','Strategy tester','research'],
      ['replay','Chart replay','index'],
      ['costs','Trading charges','calc'],
      ['sizing','Position size & MTF','calc'],
      ['options','Options calculator','calc'],
      ['payoff','Option payoff builder','calc'],
      ['pairs','Stocks that move together','compare'],
    ]],
    ['Check & learn',[['portfolio','Portfolio risk','risk'],...(STATIC?[]:[['learning','Learning','learn']]),['research','Do patterns work?','research'],['record','Track record','learn'],['health','Is the data fresh?','risk'],['glossary','Learn the terms','guide'],['quant','Trading maths','learn'],['guide','How to use ZOSH','guide']]]];
}
try{document.getElementById('cyr').textContent=new Date().getFullYear()}catch(e){}
try{if(STATIC){const t=document.getElementById('trustlinks');t.hidden=false;if(STATIC.main)t.querySelectorAll('a').forEach(a=>a.href=STATIC.main.replace(/\/?$/,'/')+a.getAttribute('href'))}}catch(e){}   // the trust pages exist only on the website
function navTog(g){const o=LS.get('zosh_navshut',{});o[g]=!o[g];LS.set('zosh_navshut',o);drawTabs()}
function drawTabs(){const h=location.hash.replace(/^#\/?/,'').split('?')[0]||HOME();
  const isOn=k=>h===k||(k==='money'&&h.startsWith('money'));
  const sub=h.startsWith('money')&&typeof MSUB!=='undefined'?MSUB.map(([k,l])=>`<button class="tab subtab ${('money/'+k===h||(k==='overview'&&h==='money'))?'on':''}" data-k="money/${k}" onclick="go('money/${k}')">${esc(l)}</button>`).join(''):'';
  const shut=LS.get('zosh_navshut',{});
  $('#tabs').innerHTML=navGroups().map(([g,items])=>{const closed=g&&shut[g]&&!items.some(([k])=>isOn(k)||(k.startsWith('u/')&&h===k));
    return (g?`<button type="button" class="navh navb" aria-expanded="${!closed}" data-g="${esc(g)}" onclick="navTog(this.dataset.g)"><span>${esc(g)}</span>${closed?`<span class="navc">${items.length}</span>`:''}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" style="transform:rotate(${closed?-90:0}deg)"><path d="M6 9l6 6 6-6"/></svg></button>`:'')+(closed?'':items.map(([k,n,ic])=>`<button class="tab ${isOn(k)?'on':''}" data-k="${k}" onclick="go('${k}')">${svg(ic)}<span>${esc(n)}</span></button>${k==='money'?sub:''}`).join(''))}).join('');
  const B=[['today','Today','matches'],['u/nifty50','Markets','index'],['compare','Compare','compare'],['money','My money','money']];
  const onB=k=>isOn(k)||(k==='u/nifty50'&&h.startsWith('u/'));
  $('#bnav').innerHTML=B.map(([k,n,ic])=>`<button class="${onB(k)?'on':''}" onclick="go('${k}')">${svg(ic)}<span>${esc(n)}</span></button>`).join('')+`<button onclick="toggleSide(true)">${svg('menu')}<span>More</span></button>`;
  toggleSide(false)}
function toggleSide(open){document.body.classList.toggle('side-open',!!open)}
function setTheme(t){try{localStorage.setItem('pd_theme',t)}catch(e){}
  if(t==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t);
  document.querySelectorAll('.theme button').forEach(b=>b.classList.toggle('on',b.dataset.th===t));
  if(window.Chart&&charts.length)route()}
(()=>{let t='light';try{t=localStorage.getItem('pd_theme')||'light'}catch(e){}
  if(t==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t);
  document.querySelectorAll('.theme button').forEach(b=>{b.classList.toggle('on',b.dataset.th===t);b.onclick=()=>setTheme(b.dataset.th)})})();
let poll=null;
async function refreshAll(){const r=await api('/api/refresh-all',{method:'POST'}).catch(e=>({started:false,message:e.message}));
  if(!r.started){$('#status').textContent=r.message;return}
  await refreshStatus();watchJob(()=>{route();alertsRun();$('#status').textContent=ST.job.message==='finished'?'Everything is up to date.':ST.job.message})}
function watchJob(after){clearInterval(poll);poll=setInterval(async()=>{await refreshStatus();if(!ST.job.running){clearInterval(poll);$('#status').textContent=ST.job.message==='finished'?'Done.':ST.job.message;after&&after()}},3000)}

// "2026-11-20 03:35 UTC" -> "20 Nov, 9:05 am" in the visitor's own time zone
function whenLocal(s){if(!s)return '';const d=new Date(String(s).replace(' UTC','Z').replace(' ','T')+(/UTC|Z$/.test(s)?'':'Z'));if(isNaN(d))return s;
  const today=new Date().toDateString()===d.toDateString();
  return (today?'today':d.toLocaleDateString('en-IN',{day:'numeric',month:'short'}))+', '+d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}).replace(/\s?([ap])\.?m\.?/i,(m,x)=>' '+x.toLowerCase()+'m')}
// jump links: built from the sections marked data-jump, scroll within the page and mark the one in view
function jumpNav(navSel,scope){const nv=$(navSel);if(!nv)return;const secs=[...document.querySelectorAll(scope+' [data-jump]')];
  nv.hidden=secs.length<3;if(nv.hidden)return;
  nv.innerHTML=secs.map(x=>`<a href="#${x.id}" data-j="${x.id}">${esc(x.dataset.jump)}</a>`).join('');
  nv.querySelectorAll('a').forEach(a=>a.onclick=ev=>{ev.preventDefault();const t=document.getElementById(a.dataset.j);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})});
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;nv.querySelectorAll('a').forEach(a=>{const on=a.dataset.j===e.target.id;a.classList.toggle('on',on);if(on)nv.scrollTo({left:a.offsetLeft-nv.offsetLeft-16,behavior:'smooth'})})}),{rootMargin:'-130px 0px -60% 0px'});
    secs.forEach(x=>io.observe(x))}}

// ---------- search ----------
// pages and calculators, found by what people call them, listed above stocks in the search box
const FINDX={dates:'results dividend dates calendar ex-dividend board meeting earnings upcoming ics',alerts:'price alert notify target reach',today:'market today summary 52 week highs lows movers gainers losers bulk block deals',world:'global markets dollar rupee usd inr currency forex exchange rate','u/mf':'mutual fund nav sip direct plan','u/crypto':'cryptocurrency coins','u/etf_in':'etf exchange traded funds','u/etf_us':'etf exchange traded funds','u/midcap150':'mid cap midcap',premarket:'briefing morning pre-open gift nifty futures overnight',weekly:'week weekly summary',flows:'fii dii fpi foreign domestic institutions investors money flow net buying selling',
  reactions:'results earnings quarterly reaction',money:'my money portfolio holdings investments net worth dividends received income tds xirr',tax:'income tax itr slab regime 80c old new',
  salary:'salary hra in-hand ctc take home',taxtools:'capital gains ltcg stcg advance tax gratuity',corp:'stock split bonus shares demerger consolidation corporate action cost of acquisition holding period',plan:'calculator sip lumpsum returns goal inflation fd rd',
  retire:'retirement pension corpus nps ppf epf sukanya ssy swp',loans:'loan emi home car prepayment interest',wealth:'wealth future net worth years',
  screener:'screener filter scan find stocks pe ratio p/e roe market cap',penny:'penny cheap small stocks',sectors:'sector industry rotation leading lagging',dividends:'dividend yield payout',
  test:'backtest back test strategy tester rule moving average crossover rsi stop loss target algo',compare:'compare vs versus',charts:'compare charts side by side multi chart rsi macd bollinger candles weekly monthly',realestate:'real estate property house home rent buy',metals:'gold silver copper metals bullion sgb etf',research:'accuracy test backtest patterns evidence',private:'startups unlisted pre-ipo',
  safe:'bonds fd fixed deposit gsec t-bill debt safe',ipo:'ipo new issue listing gmp',portfolio:'risk diversification portfolio',
  record:'track record past calls',health:'data health freshness status stale',glossary:'glossary meaning terms definition what is',costs:'trading charges brokerage stt stamp duty gst dp break even cost calculator intraday delivery',payoff:'option strategy builder f&o fno payoff straddle strangle spread iron condor butterfly covered call hedge max loss breakeven margin',sizing:'position size how many shares risk per trade stop loss mtf margin trading facility leverage interest borrowed pledge margin call',options:'options f&o fno call put greeks delta theta black scholes premium nifty banknifty',pairs:'pairs trading cointegration spread mean reversion',quant:'quant maths formulas statistics sharpe kelly interview',guide:'guide help how to use'};
const CALCS=[['taxtools','cg','Capital gains tax calculator','ltcg stcg shares property'],['taxtools','adv','Advance tax calculator','due dates'],['taxtools','grat','Gratuity calculator',''],['corp','bonus','Bonus share calculator','cost of acquisition tax holding period'],['corp','split','Stock split calculator','face value consolidation reverse split'],['corp','demerger','Demerger cost calculator','cost of acquisition apportionment resulting company'],['corp','many','Several splits and bonuses in a row','corporate actions history'],
  ['plan','sip','SIP calculator','monthly mutual fund'],['plan','step','Step-up SIP calculator','increase yearly'],['plan','lump','Lump sum calculator','one time'],
  ['plan','goal','Goal planner','sip needed target'],['plan','whatif','What if I had invested','past returns cagr'],['plan','infl','Inflation calculator','price rise'],
  ['plan','fd','FD calculator','fixed deposit interest'],['plan','rd','RD calculator','recurring deposit'],['retire','corpus','Retirement calculator','corpus pension'],
  ['retire','epf','EPF calculator','pf provident fund'],['retire','ppf','PPF calculator','public provident fund'],['retire','ssy','Sukanya Samriddhi calculator','ssy girl child'],
  ['retire','nps','NPS calculator','pension'],['retire','swp','SWP calculator','withdrawal how long money last'],['loans','emi','EMI calculator','loan monthly payment'],
  ['loans','prepay','Loan prepayment calculator','prepay or invest home loan'],['money/journal','','Trade journal','trading diary log tradebook profit loss p&l f&o turnover itr'],['costs','one','Brokerage and STT calculator','trading charges break even stamp duty gst dp intraday delivery futures options'],['costs','year','Yearly trading cost calculator','brokerage stt overtrading'],['sizing','size','Position size calculator','how many shares quantity risk per trade stop loss'],['sizing','mtf','MTF interest calculator','margin trading facility cost pledge leverage loan'],['sizing','fall','Margin call price calculator','mtf leverage maintenance margin'],['options','price','Option price and Greeks','black scholes call put delta theta'],['options','iv','Implied volatility calculator','iv option premium vix']];
function findPages(q){q=q.trim().toLowerCase();if(q.length<2)return [];const W=q.split(/\s+/),out=[];
  const score=(name,words)=>{const n=name.toLowerCase(),all=n+' '+words;if(!W.every(w=>(' '+all).replace(/[^a-z0-9&%]+/g,' ').includes(' '+w)))return 0;     // from the start of a word: "emi" is not in "premium"
    return (n.startsWith(q)?3:0)+(n.includes(q)?2:0)+1};
  const mx=score('Target mix','my money drift asset allocation rebalance split');if(mx)out.push({page:'money/mix',name:'Target mix',where:'My money',sc:mx+1});
  for(const [g,items] of navGroups())for(const [k,n] of items){if(k==='u/watchlist')continue;const sc=score(n,FINDX[k]||'');if(sc)out.push({page:k,name:n,where:/^u\/(etf_|mf|crypto)/.test(k)?'Markets':k.startsWith('u/')?'All its stocks':g||'Daily',sc})}
  for(const [v,t,n,w] of CALCS){const sc=score(n,w+' calculator');if(sc)out.push({page:t?v+'?t='+t:v,name:n,where:t?'Calculator':'My money',sc:sc+1})}
  const seen=new Set();return out.sort((a,b)=>b.sc-a.sc).filter(r=>!seen.has(r.name)&&seen.add(r.name)).slice(0,4)}
let sel=-1,results=[],t0,findSeq=0,findFor='';
// fills the list for what is typed now; false when something newer was typed (or picked) while it was looking
async function runSearch(v){const my=++findSeq,pg=findPages(v),st=await api('/api/search?near=1&q='+encodeURIComponent(v)).catch(()=>[])||[];if(my!==findSeq)return false;
  const top=st.filter(x=>x.exact&&/^(IN|INDEX)$/.test(x.market)),rest=st.filter(x=>!top.includes(x)&&!(x.near&&pg.length));     // TCS typed in full goes above any page
  results=[...top,...pg,...rest.slice(0,Math.max(0,(pg.length?6:10)-top.length))];findFor=v;sel=-1;drawDD();return true}
$('#q').addEventListener('input',e=>{clearTimeout(t0);const v=e.target.value.trim();if(!v){findSeq++;findFor='';$('#dd').hidden=true;return}
  t0=setTimeout(()=>runSearch(v),200)});
$('#q').addEventListener('keydown',async e=>{
  if(e.key==='ArrowDown'){sel=Math.min(sel+1,results.length-1);drawDD();e.preventDefault()}
  else if(e.key==='ArrowUp'){sel=Math.max(sel-1,0);drawDD();e.preventDefault()}
  else if(e.key==='Enter'){clearTimeout(t0);const v=e.target.value.trim();if(!v)return;if(v!==findFor&&!await runSearch(v))return;     // Enter can come before the list has caught up
    const r=results[sel>=0?sel:0];if(r&&r.page)pickPage(r.page);else if(r&&!(r.near&&sel<0))pick(r.symbol);else if(!r&&!STATIC)pick(v.toUpperCase());else $('#dd').hidden=false}
  else if(e.key==='Escape'){$('#dd').hidden=true}});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))$('#dd').hidden=true});
function drawDD(){const d=$('#dd');if(!results.length){d.innerHTML=`<div class="sub">${STATIC?'Nothing found. ZOSH covers the larger Indian, US and Canadian companies, about 120 mutual funds and the main coins. Try the company name or its ticker.':'No match. Press Enter to try it as a ticker (TCS.NS, AAPL).'}</div>`;d.hidden=false;return}
  d.innerHTML=(results[0].near?'<div class="sub">Nothing spelled exactly like that. Did you mean:</div>':'')+results.map((r,i)=>r.page?`<div class="${i===sel?'on':''} ddp" data-p="${esc(r.page)}">${svg('guide')}<b>${esc(r.name)}</b><span>${esc(r.where)}</span><em class="ddgo">Open</em></div>`
    :`<div class="${i===sel?'on':''}" data-s="${esc(r.symbol)}"><b>${esc(r.market==='INDEX'&&r.name?r.name:r.display)}${mk(r.market)}</b><span>${r.market==='INDEX'?'Index chart':r.name&&r.name!==r.display?esc(r.name):''}</span>${rrChip(r.rr)}</div>`).join('');
  d.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>pick(x.dataset.s));d.querySelectorAll('[data-p]').forEach(x=>x.onclick=()=>pickPage(x.dataset.p));d.hidden=false}
function pick(sym){if(!sym)return;findSeq++;findFor='';$('#dd').hidden=true;$('#q').value='';go('s/'+encodeURIComponent(sym))}
function pickPage(p){findSeq++;findFor='';$('#dd').hidden=true;$('#q').value='';$('#q').blur();go(p)}

// ---------- routing ----------
function go(h){location.hash='#/'+h}
window.addEventListener('hashchange',route);
// chart libraries load only when a page needs them (Today has no charts), and in idle time after the first page
const LIBS=['https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js','https://unpkg.com/lightweight-charts@4.1.3/dist/lightweight-charts.standalone.production.js'];
let LIBS_DONE=!!(window.Chart&&window.LightweightCharts),_libsP=null;
function loadLibs(){if(LIBS_DONE)return Promise.resolve();if(_libsP)return _libsP;
  _libsP=Promise.all(LIBS.map(u=>new Promise(r=>{const s=document.createElement('script');s.src=u;s.onload=s.onerror=()=>r();document.head.appendChild(s);setTimeout(r,15000)})))
    .then(()=>{LIBS_DONE=true});return _libsP}
['pointerdown','keydown'].forEach(t=>window.addEventListener(t,()=>loadLibs(),{once:true,passive:true}));
// warm them up once the first page has drawn (so they never compete with its data), then in idle time
window.addEventListener('load',()=>{const t0=Date.now(),warm=()=>loadLibs();
  (function chk(){if(LIBS_DONE)return;const m=$('#main');if((m&&m.children.length&&!m.querySelector(':scope>.loading'))||Date.now()-t0>8000)
    return setTimeout(()=>{if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:4000});else warm()},1000);requestAnimationFrame(chk)})()},{once:true});
const NO_LIBS=h=>/^(today|world)?$/.test(h);   // views drawn without Chart.js / lightweight-charts
let routeQueued=false;
// every page gets its own #main, so one left before its data arrived cannot draw over the page opened after it
function freshMain(){const old=$('#main');if(!old||!old.replaceWith||!old.cloneNode)return;const m=old.cloneNode(false);m.innerHTML='<div class="loading"><div class="spin"></div>Loading…</div>';old.replaceWith(m);watchMoneyTab()}
function route(){mmClose(true);alertBar();if(!LIBS_DONE&&!NO_LIBS(location.hash.replace(/^#\/?/,'').split('?')[0])){kill();drawTabs();const mm=$('#main');if(mm&&!mm.querySelector(':scope>.loading'))mm.innerHTML='<div class="loading"><div class="spin"></div>Loading…</div>';
  if(!routeQueued){routeQueued=true;loadLibs().then(()=>{routeQueued=false;if(!NO_LIBS(location.hash.replace(/^#\/?/,'').split('?')[0]))route()})}return}if(STATIC&&PRED_ONLY.includes(location.hash.replace(/^#\/?/,''))){go(HOME());return}kill();freshMain();drawTabs();window.scrollTo(0,0);const h=location.hash.replace(/^#\/?/,'').split('?')[0];
  if(h.startsWith('s/'))stockView(decodeURIComponent(h.slice(2)));else if(h.startsWith('u/'))universeView(h.slice(2));else if(h.startsWith('money'))moneyView(h.split('/')[1]);else if(h==='learning')learningView();else if(h==='ipo')ipoView();else if(h==='safe')safeView();else if(h==='compare')compareView();else if(h==='charts')chartsView();else if(h==='test')testView();else if(h==='replay')replayView();else if(h==='realestate')realEstateView();else if(h==='live')liveView();else if(h==='metals')metalsView();else if(h==='world')worldView();else if(h==='private')privateView();else if(h==='research')researchView();else if(h==='screener')screenerView();else if(h==='glossary')glossaryView();else if(h==='dividends')dividendsView();else if(h==='health')healthView();else if(h==='sectors')sectorsView();else if(h==='alerts')alertsView();else if(h==='dates')datesView();else if(h==='today')todayView();else if(h==='premarket')premarketView();else if(h==='weekly'||h.startsWith('weekly/'))weeklyView(h.split('/')[1]);else if(h==='reactions')reactionsView();else if(h==='flows')flowsView();else if(h==='penny')pennyView();else if(h==='record')recordView();else if(h==='portfolio')portfolioView();else if(h==='guide')guideView();else if(h==='tax')taxView();else if(h==='salary')salaryView();else if(h==='plan')planView();else if(h==='retire')retireView();else if(h==='loans')loansView();else if(h==='costs')costsView();else if(h==='sizing')sizingView();else if(h==='options')optionsView();else if(h==='payoff')payoffView();else if(h==='pairs')pairsView();else if(h==='quant')quantView();else if(h==='taxtools')taxtoolsView();else if(h==='corp')corpView();else if(h==='wealth')wealthView();else if(h==='matches')matchesView();else todayView()}


// ---------- filters (relative strength, regime, exits) ----------
const FNAME={rs_ok:'weak relative strength',regime_ok:'market regime against it',no_edge:'SELL signals showed no edge on unseen years, so treat this as a caution, not a short'};
function fbox(f){if(!f)return '';const L=[];
  const fl=(f.failed||[]).filter(x=>x!=='no_edge');if((f.failed||[]).includes('no_edge'))L.push(STATIC?`<span class="ff">Falls after this kind of pattern showed no reliable edge on years the study had not seen.</span>`:`<span class="ff">Caution only: SELL signals showed no edge on unseen years, so this isn't a short or a sell call.</span>`);
  if(fl.length)L.push(`<span class="ff">Skipped by tested filter: ${fl.map(x=>FNAME[x]||x).join(' and ')}.</span>`);
  (f.notes||[]).forEach((n,i)=>{const key=i===0?'rs_ok':'regime_ok',ok=(f.active||[]).includes(key)?f[key]:null;L.push(`<span>${ok===true?'<b class="okc">✓</b>':ok===false?'<b class="noc">✗</b>':'·'} ${esc(n)}</span>`)});
  if(f.exit_text&&!STATIC)L.push(`<span class="fx"><b>Exit plan:</b> ${esc(f.exit_text)}</span>`);
  return L.length?`<div class="fnote">${L.join('')}</div>`:''}


// ---------- IPOs ----------
const lakh=v=>v==null?'–':v>=1e7?'₹'+num(v/1e7,2)+' Cr':v>=1e5?'₹'+num(v/1e5,2)+' lakh':'₹'+num(v,0);
const fdate=d=>d?new Date(d+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'}):'–';
function ipoCard(r,today){
  const call=r.call||'Too early',cc=call.split(' ')[0];
  const stage=[['Opens',r.open],['Closes',r.close],['Allotment',r.allotment],['Lists',r.listing]];
  const cur=stage.findIndex(([k,d])=>d&&d>=today);
  const est=k=>r.dates_expected&&(k==='Allotment'||k==='Lists');
  const tl=(r.status==='open'&&r.close===today?'<span class="on">Closes today</span>':'')+stage.map(([k,d],i)=>est(k)?`<span title="Estimate: SEBI's T+3 timeline, NSE holidays skipped">${k} ~${fdate(d)} (est.)</span>`:`<span class="${i===cur?'on':d&&d<today?'done':''}">${k} ${fdate(d)}</span>`).join('');
  const sub=r.subscription||{};const cats=['QIB','NII','Retail','Employees','Total'].filter(k=>sub[k]!=null);
  const bar=v=>Math.min(100,Math.round(Math.log10(1+v)/Math.log10(201)*100));
  const subs=cats.length?`<div class="subbars">${cats.map(k=>`<span class="sub">${k==='NII'?'HNI (NII)':k}</span><div class="trk"><div class="fill" style="width:${bar(sub[k])}%;${k==='Total'?'background:var(--fg)':''}"></div></div><span class="val">${num(sub[k],2)}x</span>`).join('')}</div><div class="note" style="margin:0">From NSE${r.updated&&r.updated!=='null'?' · '+esc(r.updated):''}. Bar scale: 1x to 200x.</div>`:r.sub!=null?`<div class="sub">Subscribed <b>${num(r.sub,2)}x</b> overall${STATIC?' (NSE; NSE does not split SME bids by investor type here)':''}</div>`:r.status==='open'||r.sub_pending?'<div class="sub">Bidding is open. NSE subscription figures usually appear after the first few hours.</div>':r.status==='closed'?'<div class="sub">Final subscription not available from NSE.</div>':'<div class="sub">Subscription starts when bidding opens.</div>';
  const S=r.similar||{};
  const ex=(r.similar_examples||[]).length?`<div class="tw"><table><thead><tr><th class="l">Similar past IPO</th><th>Listed</th><th>GMP</th><th>Subscribed</th><th>Listing-day close</th><th>3 months later</th></tr></thead><tbody>${r.similar_examples.map(h=>`<tr><td class="l">${esc(sn(h.name))}</td><td>${esc(h.listing)}</td><td>${pct(h.gmp_pct,0)}</td><td>${h.sub!=null?num(h.sub,1)+'x':'–'}</td><td class="${cls(h.close_gain)}">${pct(h.close_gain,1)}</td><td class="${cls(h.after_3m)}">${h.after_3m!=null?pct(h.after_3m,1):'–'}</td></tr>`).join('')}</tbody></table></div>`:'';
  const news=(r.news||[]).slice(0,4);
  return `<div class="mc ipo ${cc}"><div class="mc-h"><span class="mc-t">${esc(r.name)}</span><span class="segchip ${r.segment}">${esc(r.segment==='SME'?r.exchange||'SME':'Mainboard')}</span><span class="mc-n">${esc(r.industry||'')}</span>${STATIC?'':`<span class="vpill ${call==='Neutral'||call==='Too early'?'watch':''}">${esc(STATIC?({Apply:'History favourable',Avoid:'History weak',Neutral:'History mixed'}[call]||'Too early'):(call==='Apply'?'Apply (history favours)':call==='Avoid'?'Avoid':call==='Neutral'?'Neutral':'Too early'))}</span>`}</div>
    <div class="tl">${tl}</div>
    <div class="pstats${STATIC?' three':''}">
      <div class="ps"><span>${STATIC&&r.status!=='listed'?'Price (upper band)':'Price'}</span><b>${r.price!=null?'₹'+num(r.price,0):'–'}</b><i>${(()=>{const n=(r.price_band||r.price_range||'').match(/\d+(\.\d+)?/g)||[];return n.length>1&&n[0]!==n[1]?'band ₹'+n[0]+'–'+n[1]:''})()}</i></div>
      <div class="ps"><span>1 lot</span><b>${r.lot!=null?num(r.lot,0):'–'}</b><i>${r.min_invest?lakh(r.min_invest)+(STATIC?' at upper band':''):''}</i></div>
      <div class="ps"><span>Issue size</span><b>${r.size_cr!=null?'₹'+num(r.size_cr,r.size_cr<100?1:0)+' Cr':'–'}</b>${r.size_cr==null&&STATIC?'<i>see offer document</i>':r.size_at_band?'<i>shares at upper band</i>':''}</div>
      ${STATIC?'':`<div class="ps"><span>GMP</span><b class="${cls(r.gmp_pct)}">${r.gmp!=null?'₹'+num(r.gmp,1):'–'}</b><i>${r.gmp_pct!=null?pct(r.gmp_pct,1):''}${r.gmp_low!=null&&r.gmp_high!=null&&(r.gmp_low||r.gmp_high)?` · range ${num(r.gmp_low,0)}–${num(r.gmp_high,0)}`:''}</i></div>
      <div class="ps"><span>Est. listing</span><b>${r.est_listing?'₹'+num(r.est_listing,1):'–'}</b><i>price + GMP</i></div>`}
    </div>
    ${subs}
    ${STATIC?'':`<div class="sig"><div class="sig-h"><b>Why this call</b>${!STATIC&&r.p_up!=null?`<span class="sub" style="margin-left:auto">${cmeter(r.p_up,0.75)}</span>`:''}</div><ul class="why">${(r.reasons||[]).filter(x=>!STATIC||!/^model/i.test(x)).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${S.n?`<div class="sig-f"><span>Similar past IPOs: <b style="color:var(--fg)">${S.n}</b></span><span>·</span><span>closed listing day up <b style="color:var(--fg)">${pct(S.up,0,false)}</b></span><span>·</span><span>median <b class="${cls(S.median)}">${pct(S.median,0)}</b></span>${S.big_loss!=null?`<span>·</span><span>fell over 10%: ${pct(S.big_loss,0,false)}</span>`:''}</div>`:''}</div>
    ${ex}`}
    ${news.length&&STATIC?'<div class="note" style="margin:0">Headlines from other publishers, shown as written; not checked by ZOSH.</div>':''}
    ${news.length?`<div class="news">${news.map(n=>`<a class="item" href="${esc(n.link)}" target="_blank" rel="noopener"><span class="when">${ago(n.published)}</span><span>${!STATIC&&n.impact&&n.impact!=='low'?`<span class="chip i-${esc(n.impact)}">${esc(n.impact)}</span> `:''}<div class="t">${STATIC?'':n.direction==='positive'?'<span class="up">▲</span> ':n.direction==='negative'?'<span class="down">▼</span> ':''}${esc(n.title)}</div><div class="src">${esc(n.source)}</div></span></a>`).join('')}</div>`:'<div class="sub" style="font-size:.8rem">No news in the last 10 days.</div>'}
    <div class="note" style="margin:0">${r.dates_expected?'Allotment and listing dates are ZOSH estimates: 1 and 3 working days after the close (SEBI\'s T+3 rule). Check the registrar or NSE for the confirmed date. ':''}${STATIC&&r.segment==='SME'?'SME: the minimum application can be more than one lot; see the offer document. ':''}${r.lead_managers?'Lead managers: '+esc((()=>{const L=String(r.lead_managers).split(/,\s*|\s+and\s+/).filter(Boolean);return L.length>3?L.slice(0,2).join(', ')+' and '+(L.length-2)+' more':r.lead_managers})())+'. ':''}${r.registrar?'Registrar (allotment status): '+esc(r.registrar)+'. ':''}${r.rhp&&/^https:\/\/[a-z]+\.nseindia\.com\//.test(r.rhp)?`<a href="${esc(r.rhp)}" target="_blank" rel="noopener">Offer document (RHP)</a> `:''}${!STATIC&&r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">GMP source</a>`:''}</div></div>`}
async function ipoView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading IPOs…</div>';
  let d;try{d=await api('/api/ipo')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  if(!d||d.loading||!d.active){m.innerHTML=`<section class="panel"><h1>IPOs</h1><p class="sub">${STATIC?'IPO data is not available right now. Please check again later.':'Collecting current IPOs, grey market premiums and past IPO results (the first time takes a few minutes).'}</p></section>`;if(!STATIC){await refreshStatus();watchJob(ipoView)}return}
  const M=d.model||{},C=M.calls||{},G=M.gmp_check||{};
  const sec=(title,list,empty)=>`<section class="panel"><h2>${title} <span class="mcount">${list.length}</span></h2>${list.length?`<div class="ipogrid">${list.map(r=>ipoCard(r,d.today)).join('')}</div>`:`<div class="empty">${empty}</div>`}</section>`;
  const open=d.active.filter(r=>r.status==='open'),closed=d.active.filter(r=>r.status==='closed'),up=d.active.filter(r=>r.status==='upcoming');
  const bt=seg=>{const B=(M.by_bucket||{})[seg]||{};return `<tr><th class="l" colspan="7">${seg}</th></tr>`+Object.entries(B).map(([b,x])=>`<tr><td class="l">GMP ${esc(b)}</td><td>${x.n||0}</td><td>${x.n?pct(x.up,0,false):'–'}</td><td class="${cls(x.median)}">${x.n?pct(x.median,1):'–'}</td><td class="${cls(x.p10)}">${x.p10!=null?pct(x.p10,0):'–'}</td><td>${x.big_loss!=null?pct(x.big_loss,0,false):'–'}</td><td class="${cls(x.after_3m)}">${x.n3>=5?pct(x.after_3m,0):'–'}</td></tr>`).join('')};
  const callRow=k=>{const x=C[k]||{};return x.n?`<div><span class="sub">When ${STATIC?'history was':'the call was'} <span style="color:var(--fg);font-weight:600">${STATIC?({Apply:'favourable',Avoid:'weak',Neutral:'mixed'}[k]||k):k}</span></span><b class="${k==='Apply'?'up':k==='Avoid'?'down':''}">${pct(x.up,0,false)}</b><span class="sub">closed listing day up · ${x.n} IPOs · median ${pct(x.median,0)}</span></div>`:''};
  m.innerHTML=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">IPOs · India mainboard + SME</div><h1>${STATIC?'What\'s open and what\'s coming':'What\'s open, what\'s coming, and what history says'}</h1>
    <p class="sub" style="max-width:85ch">${STATIC?(d.source==='exchanges'?'IPOs on NSE, mainboard and NSE Emerge (SME), with dates, price, lot, issue size, subscription by investor type and the offer document from NSE; first-day prices of recent listings from Yahoo Finance; plus recent news. SME issues that list only on BSE are not shown. No grey market premium and no apply or avoid call.':'Every IPO shows its dates, price, lot, issue size, subscription and recent news. Subscription by investor type is from NSE; dates, price and lot are collected from public IPO listings and can be wrong, so check the exchange or the offer document. No grey market premium and no apply or avoid call.'):'Every IPO shows its price, lot, grey market premium (GMP), subscription by investor type and recent news, with a call based on how similar past IPOs listed. GMP is an unofficial grey-market quote and can be pushed around, so the app first measures how well it worked in the past.'}</p>
    <div class="row">${STATIC?'':`<button class="primary" onclick="api('/api/ipo/run',{method:'POST'}).then(()=>{refreshStatus();watchJob(ipoView)})">Refresh now</button>`}<span class="sub">Updated ${esc(d.generated)} · ${STATIC?'updated a few times a day':'refreshes every 2 hours during the day'}</span></div></header>
  ${sec(STATIC?'Open now for applications':'Open for bidding',open,'No IPO is open right now.')}
  ${STATIC?sec('Coming up',up,'No upcoming IPOs announced yet.'):''}
  ${sec('Closed, waiting to list',closed,'None.')}
  ${STATIC?'':sec('Coming up',up,'No upcoming IPOs announced yet.')}
  ${STATIC?`<section class="panel"><h2>Recently listed</h2>${d.recent.length?`<div class="tw"><table><thead><tr><th class="l">IPO</th><th class="l">Segment</th><th>Listed</th><th>Issue price</th><th>First-day open vs issue price</th></tr></thead><tbody>${d.recent.map(r=>`<tr><td class="l"><b>${esc(r.name)}</b></td><td class="l"><span class="segchip ${esc(r.segment)}">${esc(r.segment)}</span></td><td>${fdate(r.listing)}</td><td>${r.price!=null?'₹'+num(r.price,0):'–'}</td><td>${pct(r.listing_gain,1)}</td></tr>`).join('')}</tbody></table></div><p class="note">– means the first-day price is not available from the source (most SME issues). Past listing-day moves do not predict future ones.</p>`:'<div class="empty">No recent listings.</div>'}</section>
  <section class="panel"><h2>About this page</h2>
    <p class="note">Why there is no grey market premium here: SEBI's press release of 23 Nov 2026 calls GMP unofficial, unverified and unregulated, and asks that it not be spread on any platform. This page shows dates, price, lot, subscription and news, with no view on whether to apply. If an issue gets more retail bids than shares, retail allotment is decided by lottery, one lot per winner.</p></section>`:`<section class="panel"><h2>Recently listed: GMP vs actual</h2>${d.recent.length?`<div class="tw"><table><thead><tr><th class="l">IPO</th><th class="l">Segment</th><th>Listed</th><th>Price</th><th>GMP said</th><th>Listing open</th><th>Gap</th></tr></thead><tbody>${d.recent.map(r=>`<tr><td class="l"><b>${esc(r.name)}</b></td><td class="l"><span class="segchip ${r.segment}">${esc(r.segment)}</span></td><td>${fdate(r.listing)}</td><td>₹${num(r.price,0)}</td><td>${pct(r.gmp_pct,1)}</td><td class="${cls(r.listing_gain)}">${pct(r.listing_gain,1)}</td><td class="${cls(r.gmp_gap)}">${r.gmp_gap!=null?pct(r.gmp_gap,1):'–'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No recent listings.</div>'}</section>
  <section class="panel"><h2>${STATIC?'How much to trust GMP':'How much to trust GMP and the call'}</h2>
    ${M.error?`<div class="empty">${esc(M.error)}</div>`:`<div class="ipotiles">
      <div><span class="sub">Past IPOs studied</span><b>${(M.n||0).toLocaleString()}</b><span class="sub">${(M.years||[])[0]||''}–${(M.years||[]).slice(-1)[0]||''}, with GMP and subscription</span></div>
      <div><span class="sub">Closed listing day above issue price</span><b>${pct(M.base_up,0,false)}</b><span class="sub">all of them</span></div>
      ${STATIC?'':callRow('Apply')+callRow('Neutral')+callRow('Avoid')}
      <div><span class="sub">GMP vs actual listing-day close</span><b>${G.abs_gap!=null?pct(G.abs_gap,0,false):'–'}</b><span class="sub">typical miss (median ${pct(G.median_gap,0)}); correlation ${num(G.corr,2)}</span></div>
      <div><span class="sub">Positive GMP that closed listing day up</span><b>${pct(G.pos_gmp_listed_up,0,false)}</b><span class="sub">of ${(G.pos_gmp_n||0).toLocaleString()} IPOs</span></div>
    </div>
    <p class="note">Call results are from unseen-year testing: each year's IPOs were scored by a model trained only on the other years. ${STATIC?'"Favourable"':'"Apply"'} needs a model score of at least 75% and similar past IPOs with a median listing gain of 10% or more; ${STATIC?'"Weak"':'"Avoid"'} means a score under 55%, a non-positive history, or under 1x subscription.</p>
    <div class="tw"><table><thead><tr><th class="l">Final GMP</th><th>IPOs</th><th>Closed listing day up</th><th>Median listing-day close</th><th>Worst 1 in 10</th><th>Fell over 10%</th><th>3 months after listing</th></tr></thead><tbody>${bt('Mainboard')}${bt('SME')}</tbody></table></div>`}
    <p class="note">Listing results compare the listing-day close with the issue price. "3 months after listing" is measured from the listing-day close (mainboard only). Not investment advice: IPO allotment is a lottery, and GMP can change quickly before listing.</p></section>`}`;
  if(ST.job.running&&/IPO/.test(ST.job.label||''))watchJob(ipoView);
}

// ---------- Matches cards ----------
const KIND={trigger:'Today',forming:'Forming',analog:'Look-alike'};
function wbar(label,me,base,color){return `<div class="wbar" style="--lc2:${color}"><span class="lbl">${label}</span><div class="trk"><div class="fill me" style="width:${Math.round((me||0)*100)}%"></div></div><span class="val">${pct(me,0,false)}</span><span class="lbl">Normal day</span><div class="trk"><div class="fill base" style="width:${Math.round((base||0)*100)}%"></div></div><span class="val" style="color:var(--muted);font-weight:400">${pct(base,0,false)}</span></div>`}
function cmeter(c,th){if(c==null||STATIC)return '';const hi=th!=null&&c>=th;return `<span class="cmeter ${hi?'hi':''}" title="Confidence model score${th!=null?' (target threshold '+Math.round(th*100)+'%)':''}">conf <span class="trk"><span class="fill" style="display:block;width:${Math.round(c*100)}%"></span></span>${Math.round(c*100)}%</span>`}
function sigBlock(i,th){const kind=i.kind==='trigger'?'trigger':i.kind==='forming'?'forming':'analog';const p=i.plan;
  const col=i.bias==='bearish'?'var(--down)':'var(--up)';
  const upTxt=i.bias==='bearish'?`Fell after ${i.horizon}d`:`Rose after ${i.horizon}d`;
  const me=i.bias==='bearish'&&i.win!=null?1-i.win:i.win,base=i.bias==='bearish'&&i.base_win!=null?1-i.base_win:i.base_win;
  const stats=p?`<div class="pstats">
      <div class="ps"><span>${STATIC?(kind==='trigger'?'Past direction':'If it fires, past'):(kind==='trigger'?'Action':'If it fires')}</span><b class="${p.action==='BUY'?'up':'down'}">${dirTxt(p.action)}</b></div>
      <div class="ps"><span>${STATIC?'Window':'Hold'}</span><b>${p.hold_days}d</b><i>~${Math.round(p.hold_days/DPM*10)/10} months</i></div>
      <div class="ps"><span>Median</span><b class="${cls(p.median)}">${pct(p.median)}</b><i>normal ${pct(p.normal_median)}</i></div>
      <div class="ps"><span>${STATIC?'Went that way':'Worked'}</span><b>${pct(p.win,0,false)}</b><i>of ${p.n} cases</i></div>
      <div class="ps"><span>Usual dip</span><b class="down">${pct(p.typical_dip)}</b><i>1 in 5: ${pct(p.bad_dip)}</i></div>
    </div>`:'';
  const lt=i.learning;const learn=lt?`${lchip(lt)}${lt.status!=='Unchanged'?` <span>→ ${pct(lt.adjusted,0,false)} after learning</span>`:''}`:'';
  const foot=[cmeter(i.confidence,th),learn,!STATIC&&p&&p.exit_by&&kind==='trigger'?`<span>exit around <b style="color:var(--fg)">${esc(p.exit_by)}</b></span>`:''].filter(Boolean).join('<span>·</span>');
  return `<div class="sig ${kind}"><div class="sig-h"><span class="kind ${kind}">${KIND[kind]}</span>${arrow(i.bias)} <b>${esc(i.pattern_name)}</b> ${gchip(i.grade)}<span class="sub" style="margin-left:auto;font-size:.76rem">${i.n} past cases</span></div>
    ${i.forming_text?`<div class="sub" style="font-size:.8rem">${esc(i.forming_text)}</div>`:''}
    ${wbar(upTxt,me,base,col)}${stats}${foot?`<div class="sig-f">${foot}</div>`:''}${fbox(i.filters)}</div>`}
function matchCard(e,th){DPM=mktOf(e.symbol)==='CRYPTO'?30:21;const v=e.verdict||e.lean;const watch=/watch/i.test(v);
  return `<div class="mc ${esc(e.lean)}" onclick="${link(e.symbol)}"><div class="mc-h"><span class="mc-t">${esc(e.display)}</span><span class="mc-n">${e.name&&e.name!==e.display?esc(e.name):''}</span>${rrChip(e.rr)}<span class="vpill ${watch?'watch':''}">${esc(v)}</span><span class="mc-p">${e.currency}${num(e.close)}</span></div>
    ${e.items.map(i=>sigBlock(i,th)).join('')}</div>`}

// ---------- Matches ----------
async function matchesView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading matches…</div>';
  let d,cf;try{[d,cf]=await Promise.all([api('/api/matches'),api('/api/confidence?target='+SET.target_hit)])}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const th=cf.threshold&&cf.threshold.reachable?cf.threshold.threshold:null;
  const passes=e=>e.items.some(i=>i.kind==='trigger'&&i.confidence!=null&&th!=null&&i.confidence>=th&&(i.learning||{}).status!=='Suppressed'&&(i.filters||{}).passes!==false);
  if(SET.high_conf_only){for(const k of ['India','US','Canada','Crypto','Funds'])if(d[k])d[k].items=d[k].items.filter(passes)}
  const nToday=['India','US','Canada','Crypto','Funds'].reduce((s,k)=>s+((d[k]&&d[k].items.filter(passes).length)||0),0);
  const cText=cf.error?esc(cf.error):!cf.threshold?'Confidence model not trained yet.':cf.threshold.reachable?`Signals scoring ≥ ${Math.round(th*100)}% were right <b>${pct(cf.threshold.precision,0,false)}</b> of the time on years the model hadn't seen (${cf.threshold.n.toLocaleString()} cases, ${pct(cf.threshold.coverage,1,false)} of all signals; the average signal was right ${pct(cf.base_rate,0,false)}). <b>${nToday}</b> stock${nToday===1?'':'s'} qualify today.`:`No setting reached ${Math.round(cf.target*100)}% on unseen years.${cf.threshold.best?` The best was <b>${pct(cf.threshold.best.precision,0,false)}</b> on ${cf.threshold.best.n} cases (score ≥ ${Math.round(cf.threshold.best.threshold*100)}%).`:''} Pick a lower target to see what is achievable.`;
  const col=(label,g)=>`<section class="panel"><div class="row" style="justify-content:space-between"><h2>${label==='India'?'India · NIFTY 50 + watchlist':label==='US'?'US · S&P 500 + watchlist':label==='Canada'?'Canada · S&P/TSX 60 + watchlist':label==='Funds'?'Mutual funds · top direct-growth funds':'Crypto · top coins + watchlist'} <span class="mcount">${g?.items?.length||0} setups</span></h2><span class="sub">${g?.generated?'scanned '+esc(g.generated):'not scanned yet'}</span></div>
    ${g&&g.items.length?`<div class="mlist">${g.items.map(e=>matchCard(e,th)).join('')}</div>`:'<div class="empty">No stock has a pattern that passed the honest test today. That is the usual case: once each pattern is checked against random days and trading costs, most show no real edge. <a href="#/record">See the track record</a> or <a href="#/research">how patterns are tested</a>.</div>'}</section>`;
  m.innerHTML=`<header style="display:flex;flex-direction:column;gap:8px">
    <div class="eyebrow">Matches · swing trading, 1–3 month holds</div><h1>Stocks whose setup matches their own history</h1>
    <p class="sub" style="max-width:80ch">Each stock is checked against patterns that have a Moderate or Strong record in <i>that</i> stock: triggered on the latest close, one step from triggering, or a recent price path that closely matches past ones. Ranked by how strong and how well-tested the edge is.</p>
    <div class="row"><button class="primary" id="mbtn" onclick="runMatches()">Find matches now</button><span class="sub" id="mmsg">Updates India, US and crypto prices (new days only) and re-checks everything.</span></div></header>
  <section class="panel"><div class="cbar"><b>High-confidence mode</b><label>Target hit rate <select id="tgt">${[0.55,0.6,0.65,0.7,0.75,0.8,0.85,0.9].map(v=>`<option value="${v}" ${Math.abs(v-SET.target_hit)<1e-9?'selected':''}>${Math.round(v*100)}%</option>`).join('')}</select></label><label><input type="checkbox" id="hco" ${SET.high_conf_only?'checked':''}> Show only stocks that meet it</label></div><p class="sub" style="margin:0">${cText}</p></section>
  <div class="mlegend"><span><i style="background:var(--up)"></i>Buy side</span><span><i style="background:var(--down)"></i>Sell side</span><span><i style="background:var(--warn)"></i>Mixed / watch</span><span><span class="kind trigger">Today</span> triggered on the latest close</span><span><span class="kind forming">Forming</span> one step away</span><span><span class="kind analog">Look-alike</span> recent price path matches the past</span></div>
  <div class="mcols">${col('India',d.India)}${col('US',d.US)}${d.Canada?col('Canada',d.Canada):''}${d.Crypto?col('Crypto',d.Crypto):''}${d.Funds?col('Funds',d.Funds):''}</div>
  <p class="note">"Today" = triggered on the latest close. "Forming" = one step away. "Shape" = the last 20 sessions closely resemble at least 8 past moments whose 20-day outcome differs from normal by 20 points or more. History is not a guarantee. Not investment advice.</p>`;
  $('#tgt').onchange=async e=>{await saveSettings({target_hit:+e.target.value});matchesView()};
  $('#hco').onchange=async e=>{await saveSettings({high_conf_only:e.target.checked});matchesView()};
  if(ST.job.running){$('#mbtn').disabled=true;watchJob(matchesView)}
}
async function runMatches(){const r=await api('/api/matches/run',{method:'POST'});if(!r.started){$('#mmsg').textContent=r.message;return}
  $('#mbtn').disabled=true;$('#mmsg').textContent='Scanning… the first S&P 500 run downloads full history once (several minutes); later runs only add new days.';await refreshStatus();watchJob(matchesView)}

// ---------- Universe ----------
async function universeView(key){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading…</div>';
  let s;try{s=await api('/api/scan?u='+key)}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const meta=ST.universes.find(u=>u.key===key)||{name:key};
  if(!s.stocks){m.innerHTML=`<section class="panel"><h1>${esc(meta.name)}</h1><p class="sub">Not scanned yet. The first scan downloads each stock's full history once and saves it; later scans only add new days.</p><div><button class="primary" onclick="runUni('${key}')">Scan ${esc(meta.name)} now</button></div>${key==='watchlist'?'<p class="sub">Add stocks from any stock page with "Add to watchlist".</p>':''}</section>`;return}
  if(STATIC&&key==='watchlist'&&!s.stocks.length){m.innerHTML=`<header><div class="eyebrow">Watchlist · saved only in this browser</div><h1>Your stocks</h1>
    <p class="sub">Your watchlist is empty. Open any stock (search at the top) and press <b>Add to watchlist</b>. It is kept only in this browser, with no account.</p></header>`;return}
  const ix=s.index,b=s.breadth||{},sig=s.signals||[],w=s.watch||[],ev=s.events||[];
  m.innerHTML=`
  ${ix?`<h1 class="vh">${esc(meta.name)}${s.market==='MF'?'':': stocks, trend and patterns'}</h1><section class="panel"><div class="idx"><div><div class="eyebrow">${s.market==="MF"?"NIFTY 50 (benchmark)":esc(meta.name)} · ${esc(ix.date)}</div><div class="lvl">${num(ix.close)}</div><div class="big ${cls(ix.day_ret)}">${pct(ix.day_ret,2)}</div>
    <div class="sub">${pct(Math.abs(ix.drawdown),1,false)} below its highest close (${num(ix.ath,0)}) · ${pct(Math.abs(ix.dist200),1,false)} ${ix.dist200>=0?'above':'below'} its 200-day average, so its long-term trend is ${ix.dist200>=0?'up':'down'}</div>
    <div class="sub" style="margin-top:6px">${ix.today.length||ix.forming.length?[...ix.today.map(x=>`${arrow(x.bias)} ${esc(x.name)} ${gchip(x.grade)}`),...ix.forming.map(x=>`Forming: ${esc(x.name)} ${gchip(x.grade)}`)].join('<br>'):'No pattern on the index itself today.'}</div></div>
    <div class="chart sm" style="height:170px"><canvas id="cI"></canvas></div></div></section>`:`<header><div class="eyebrow">Watchlist</div><h1>Your stocks</h1></header>`}
  ${STATIC&&ST.public_alerts&&key==='nifty50'?`<section class="panel alerts"><div class="row" style="justify-content:space-between;gap:16px;flex-wrap:wrap"><div><h2>Get the daily market summary on your phone</h2>
    <p class="sub" style="margin:4px 0 0">Free, no sign-up. Install the <b>ntfy</b> app (<a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noopener">Android</a> · <a href="https://apps.apple.com/app/ntfy/id1625396347" target="_blank" rel="noopener">iPhone</a>), tap <b>+</b> and subscribe to <b class="mono">${esc(ST.public_alerts)}</b>. A short factual summary after each Indian and US close (how the market moved, how many stocks rose, results dates), a short note before each open, and IPO openings.</p></div>
    <a class="btnlike primary" href="https://ntfy.sh/${encodeURIComponent(ST.public_alerts)}" target="_blank" rel="noopener">Open the channel</a></div></section>`:''}
  <div class="tiles">
    <div class="tile"><b>${b.above200??'–'}%</b><span>in a long-term uptrend (above 200-day average)</span></div>
    <div class="tile"><b>${b.above50??'–'}%</b><span>in a shorter uptrend (above 50-day average)</span></div>
    <div class="tile"><b>${b.advancers??'–'}%</b><span>rose on the last trading day</span></div>
    ${STATIC?'':`<div class="tile"><b>${sig.length}</b><span>price patterns today</span></div>
    <div class="tile"><b>${w.length}</b><span>patterns about to appear</span></div>`}
    <div class="tile"><b>${b.n??0}</b><span>${s.market==="MF"?"funds":s.market==="CRYPTO"?"coins":"stocks"} · scanned ${esc(s.generated)}</span></div>
  </div>
  <div class="row"><button onclick="runUni('${key}')" id="ubtn">Refresh ${esc(meta.name)}</button><span class="sub">${s.downloads&&s.downloads.new+s.downloads.appended+s.downloads.fresh+s.downloads.unchanged?`Prices loaded for ${s.downloads.new+s.downloads.appended+s.downloads.fresh+s.downloads.unchanged}`:''}</span></div>
  ${key==='mf'?'<section class="panel" id="fundsP"><div class="loading"><div class="spin"></div>Loading fund comparison…</div></section><section class="panel" id="fundOv"></section><section class="panel" id="fundSip"></section><section class="panel" id="fundAny"></section>':''}
  ${hasBreadth(key,s)?'<section class="panel" id="brP"><div class="loading"><div class="spin"></div>Loading history…</div></section>':''}
  ${key!=='watchlist'?`<section class="panel"><div class="row" style="justify-content:space-between"><h2>${key==='mf'?'Growth of five funds against NIFTY 50':'Compare'}</h2><div class="seg" id="cmpP">${['1y','3y','5y','10y'].map(x=>`<button data-p="${x}" class="${x==='3y'?'on':''}">${x.toUpperCase()}</button>`).join('')}</div></div><div class="chart" style="height:300px"><canvas id="cCmp"></canvas></div><div class="tw" id="cmpT"></div></section>`:''}
  ${STATIC?'':`<section class="panel"><h2>Triggered on the latest close</h2>${sigTable(sig)}</section>`}
  <div class="grid">
    ${STATIC?'':`<section class="panel"><h2>Forming</h2>`}${STATIC?'':w.length?`<div class="tw"><table><thead><tr><th>Stock</th><th class="l">Pattern</th><th class="l">Setup</th><th>Grade</th><th>Past win</th></tr></thead><tbody>${w.map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td><b>${esc(x.display)}</b></td><td class="l">${arrow(x.bias)} ${esc(x.pattern_name)}</td><td class="l sub">${esc(x.forming_text)}</td><td>${gchip(x.grade)}</td><td>${pct(x.win,0,false)} <span class="sub">vs ${pct(x.base_win,0,false)}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Nothing graded is close to triggering.</div>'}${STATIC?'':'</section>'}
    ${STATIC&&!ev.length?'':`<section class="panel"><h2>Coming up</h2>`}${STATIC&&!ev.length?'':ev.length?`<div class="tw"><table><thead><tr><th class="l">Date</th><th class="l">Stock</th><th class="l">Event</th></tr></thead><tbody>${ev.map(e=>`<tr><td class="l">${esc(e.date)}</td><td class="l"><b>${esc(e.symbol)}</b></td><td class="l">${esc(e.purpose)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${s.market==='US'?'Earnings dates show on each stock page.':s.market==='CRYPTO'?'Coins have no scheduled results.':s.market==='MF'?'Funds have no results dates; they publish one NAV a day.':'No board meetings or results in the next 7 days.'}</div>`}${STATIC&&!ev.length?'':'</section>'}
  </div>
  ${STATIC&&!(s.news?.items||[]).length?'':`<section class="panel"><div class="row"><h2>News</h2><span class="sub">updated ${esc(s.news?.updated||'never')}</span></div>${newsList(s.news?.items,true)}</section>`}
  <section class="panel"><div class="row" style="justify-content:space-between"><h2>Which are steady, which swing a lot</h2><span class="sub">${s.market==='MF'?'each dot is a fund · risk and past return are ranked inside its own category':'each dot is a stock · compared with the rest of its market'}</span></div>
    <div class="chart" style="height:340px"><canvas id="cRR"></canvas></div>
    <p class="note">Further right means the price swings more. Higher up means it usually grew more in 3 months, over the last 5 years. Click a dot to open it.</p></section>
  <section class="panel"><div class="row" style="justify-content:space-between"><h2>${s.market==='MF'?(STATIC?'All funds: trend and risk':'All funds: price patterns'):'All stocks'}</h2><div class="seg" id="rrf">${[['all','All'],['Low','Low risk'],['Medium','Medium risk'],['High','High risk']].map(([k,l])=>`<button data-k="${k}" class="${k==='all'?'on':''}">${l}</button>`).join('')}</div></div><div class="tw" id="stTab">${stockTable(s.stocks)}</div></section>
  ${s.stocks.some(x=>x.young)?`<p class="note">Marked <b>new</b>: listed recently, so there is a chart and the basic numbers but too little history to grade patterns yet.</p>`:''}
  ${s.failed?.length?`<p class="note">Skipped (no price data yet): ${s.failed.map(esc).join(', ')}</p>`:''}`;
  if(key==='mf'){fundsPanel();fundTools()}
  if(hasBreadth(key,s))breadthPanel(key);
  if(ix&&window.Chart){const ln=css('--line'),ac=css('--accent'),fg=css('--fg');Chart.defaults.color=css('--muted');
    charts.push(new Chart($('#cI'),{type:'line',data:{labels:ix.chart.d,datasets:[{data:ix.chart.c,borderColor:fg,borderWidth:1.4,pointRadius:0},{data:ix.chart.ma,borderColor:ac,borderWidth:1,borderDash:[4,3],pointRadius:0}]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{display:false}},scales:{x:{ticks:{maxTicksLimit:6},grid:{display:false}},y:{grid:{color:ln},ticks:{maxTicksLimit:4}}}}}))}
  document.querySelectorAll('#rrf button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#rrf button').forEach(x=>x.classList.toggle('on',x===b));const k=b.dataset.k;
    const f=k==='all'?s.stocks:s.stocks.filter(x=>x.rr&&x.rr.risk===k);$('#stTab').innerHTML=f.length?stockTable(f):'<div class="empty">No stocks in this group.</div>'});
  if(window.Chart){const pts=s.stocks.filter(x=>x.rr&&x.rr.vol!=null&&x.rr.ret_median!=null);const col={Low:css('--up'),Medium:css('--warn'),High:css('--down')};
    const ds=['Low','Medium','High'].map(t=>({label:t+' risk',data:pts.filter(x=>x.rr.risk===t).map(x=>({x:x.rr.vol*100,y:x.rr.ret_median*100,t:x.symbol,n:x.display,rr:x.rr})),backgroundColor:col[t],pointRadius:pts.length>150?3:5,pointHoverRadius:7}));
    charts.push(new Chart($('#cRR'),{type:'scatter',data:{datasets:ds},options:{responsive:true,maintainAspectRatio:false,animation:false,
      onClick:(e,els)=>{if(els.length){const p=ds[els[0].datasetIndex].data[els[0].index];go('s/'+encodeURIComponent(p.t))}},
      plugins:{legend:{labels:{boxWidth:10}},tooltip:{callbacks:{label:c=>`${c.raw.n}: ${c.raw.rr.risk} risk · ${c.raw.rr.reward} past return (vol ${c.raw.x.toFixed(0)}%, typical 3-month ${c.raw.y>0?'+':''}${c.raw.y.toFixed(1)}%)`}}},
      scales:{x:{title:{display:true,text:'1-year volatility (%)'},grid:{color:css('--line')}},y:{title:{display:true,text:'typical 3-month return (%)'},grid:{color:css('--line')}}}}}))}
  if(key!=='watchlist')loadCompare(s.market==='MF'?(ST.mf_compare||'^NSEI,^NSEBANK'):s.market==='CRYPTO'?'BTC-USD,ETH-USD,SOL-USD,BNB-USD,XRP-USD,^GSPC':s.market==='US'?'^GSPC,^NSEI,AAPL,MSFT,NVDA,JPM':s.market==='CA'?'^GSPTSE,^GSPC,RY.TO,TD.TO,SHOP.TO,ENB.TO':key==='banknifty'?'^NSEBANK,^NSEI,SBIN.NS,HDFCBANK.NS,ICICIBANK.NS,KOTAKBANK.NS,AXISBANK.NS':'^NSEI,^BSESN,^NSEBANK,SBIN.NS,HDFCBANK.NS,ICICIBANK.NS','3y');
  if(ST.job.running){$('#ubtn').disabled=true;watchJob(()=>universeView(key))}
}
// ---------- breadth over the years: the index above, the share of its stocks above their 200-day average below ----------
const hasBreadth=(key,s)=>['IN','US','CA'].includes(s.market)&&!/^etf_|^watchlist$/.test(key);
// BREADTH-BEGIN
const BR={
  // the weeks of the last `years` years (0 = all of them)
  cut(d,years){if(!years)return 0;const z=d.d[d.d.length-1],from=(+z.slice(0,4)-years)+z.slice(4),i=d.d.findIndex(x=>x>=from);return i<0?0:i},
  share:(d,i)=>d.up[i]/d.n[i]*100,
  mid(a){const s=[...a].sort((x,y)=>x-y),h=s.length>>1;return s.length%2?s[h]:(s[h-1]+s[h])/2},
  stats(d,from=0,to=d.d.length){let lo=from,hi=from;const v=[];for(let i=from;i<to;i++){const x=BR.share(d,i);v.push(x);if(x<=BR.share(d,lo))lo=i;if(x>=BR.share(d,hi))hi=i}
    return {lo:BR.share(d,lo),loAt:d.d[lo],hi:BR.share(d,hi),hiAt:d.d[hi],mid:BR.mid(v)}},
  years(d){const out=[];for(let i=0;i<d.d.length;){const y=d.d[i].slice(0,4);let j=i;while(j<d.d.length&&d.d[j].slice(0,4)===y)j++;const n=d.n.slice(i,j);
    out.push({y,...BR.stats(d,i,j),n0:Math.min(...n),n1:Math.max(...n)});i=j}return out.reverse()}};
// BREADTH-END
async function breadthPanel(key){
  let d=null;try{d=await api('/api/breadth?u='+key)}catch(e){}
  const box=$('#brP');if(!box||location.hash.replace(/^#\/?/,'').split('?')[0]!=='u/'+key)return;      // the visitor has moved to another page
  if(!d||!d.d||d.d.length<2){box.remove();return}
  const day=x=>new Date(x+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}),p0=v=>(v<100?Math.min(99,Math.round(v)):100)+'%',z=d.d.length-1,Y={'1Y':1,'3Y':3,'5Y':5,'10Y':10,All:0};
  box.innerHTML=`<div class="row" style="justify-content:space-between"><h2>Stocks above their 200-day average, over the years</h2>${pxSeg('brR',Object.keys(Y).map(k=>[k,k]),'10Y','Period')}</div>
    <p class="sub" style="margin:0">Top: ${esc(d.name)}. Bottom: the share of its stocks whose price was above their own 200-day average, at the end of each week.</p>
    <div class="chart" style="height:380px"><canvas id="cBr" role="img" aria-label="${esc(d.name)} and the share of its stocks above their 200-day average, week by week"></canvas></div>
    <p class="sub" id="brS" style="margin:0"></p>
    <p class="note"><b>The past looks better here than it was.</b> Every week uses today's ${d.members} members, not the members of that time. Companies that did badly have since left the index, and the further back you look, the more this matters. Early weeks also count fewer stocks: the full history starts on ${day(d.d[0])} with ${d.n[0]} of the ${d.members}. A company that split off a business can count as below its average for some months. This shows what happened. It does not say what comes next, and it is not a reason to buy or sell.</p>
    <details><summary>Year by year</summary><div class="tw"><table><thead><tr><th class="l">Year</th><th>Lowest week</th><th>Middle week</th><th>Highest week</th><th>Stocks counted</th></tr></thead><tbody>${BR.years(d).map(r=>`<tr><td class="l">${r.y}</td><td>${p0(r.lo)}</td><td>${p0(r.mid)}</td><td>${p0(r.hi)}</td><td>${r.n0===r.n1?r.n0:r.n0+' to '+r.n1}</td></tr>`).join('')}</tbody></table></div></details>`;
  const draw=k=>{pxMark('brR',k);const a=BR.cut(d,Y[k]),S=BR.stats(d,a);
    $('#brS').innerHTML=`<b>${day(d.d[z])}: ${p0(BR.share(d,z))}</b> (${d.up[z]} of ${d.n[z]} stocks). Since ${day(d.d[a])}, the lowest week was ${p0(S.lo)} (${day(S.loAt)}), the highest was ${p0(S.hi)} (${day(S.hiAt)}) and the middle one ${p0(S.mid)}.`;
    if(!window.Chart)return;
    const old=charts.find(x=>x.canvas&&x.canvas.id==='cBr');if(old){old.destroy();charts.splice(charts.indexOf(old),1)}
    const L=d.d.slice(a),ln=css('--line'),c=css('--c1'),line={pointRadius:0,pointHoverRadius:4,borderWidth:2};
    charts.push(new Chart($('#cBr'),{type:'line',data:{labels:L,datasets:[{label:d.name,data:d.ix.slice(a),yAxisID:'y',borderColor:css('--fg'),...line},
      {label:'above their 200-day average',data:L.map((_,i)=>BR.share(d,a+i)),yAxisID:'b',borderColor:c,backgroundColor:c+'22',fill:'origin',...line,borderWidth:1.5}]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},
        plugins:{legend:{display:false},tooltip:{callbacks:{title:t=>t.length?day(t[0].label):'',label:t=>t.datasetIndex?`${p0(t.raw)} of stocks above (${d.up[a+t.dataIndex]} of ${d.n[a+t.dataIndex]})`:`${d.name}: ${num(t.raw,0)}`}}},
        scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8,maxRotation:0,callback:(v,i)=>new Date(L[i]+'T00:00').toLocaleDateString('en-IN',{month:'short',year:'numeric'})}},
          b:{stack:'br',stackWeight:2,min:0,max:100,grid:{color:ln},ticks:{stepSize:50,callback:v=>v+'%'},title:{display:true,text:'Stocks above'}},
          y:{stack:'br',stackWeight:3,offset:true,grid:{color:ln},ticks:{maxTicksLimit:5,callback:v=>num(v,0)},title:{display:true,text:d.name}}}}}))};
  document.querySelectorAll('#brR button').forEach(b=>b.onclick=()=>draw(b.dataset.r));draw('10Y')}
async function loadCompare(tick,period){
  document.querySelectorAll('#cmpP button').forEach(b=>{b.classList.toggle('on',b.dataset.p===period);b.onclick=()=>loadCompare(tick,b.dataset.p)});
  let d;try{d=await api(`/api/compare?tickers=${encodeURIComponent(tick)}&period=${period}`)}catch(e){if($('#cmpT'))$('#cmpT').innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  if(!$('#cmpT')||!$('#cCmp'))return;      // the visitor has moved to another page
  const old=charts.find(x=>x.canvas&&x.canvas.id==='cCmp');if(old){old.destroy();charts.splice(charts.indexOf(old),1)}
  const pal=['--c1','--c2','--c3','--c4','--c5','--c6','--c7','--c8'].map(css);const ln=css('--line');
  const labels=d.series[0]?.dates||[];
  charts.push(new Chart($('#cCmp'),{type:'line',data:{labels,datasets:d.series.map((s,i)=>{const m=new Map(s.dates.map((x,j)=>[x,s.values[j]]));return{label:s.name,data:labels.map(x=>m.get(x)??null),borderColor:pal[i%pal.length],borderWidth:i<3?2:1.3,borderDash:i>=3?[4,3]:[],pointRadius:0,spanGaps:true}})},
    options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{labels:{boxWidth:12}}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8}},y:{grid:{color:ln},title:{display:true,text:'growth of 100'}}}}}));
  $('#cmpT').innerHTML=`<table><thead><tr><th class="l">Name</th><th>Total return</th><th>Volatility</th><th>Worst fall</th><th class="l">Risk / past return</th></tr></thead><tbody>${[...d.series].sort((a,b)=>b.total-a.total).map(s=>`<tr class="click" onclick="${link(s.ticker)}"><td class="l"><b>${esc(s.name)}</b></td><td class="${cls(s.total)}">${pct(s.total)}</td><td>${pct(s.vol,0,false)}</td><td class="down">${pct(s.max_dd,0)}</td><td class="l">${rrChip(s.rr)||'<span class="sub">index</span>'}</td></tr>`).join('')}</tbody></table><p class="note">All lines start at 100 on ${esc(d.start)}. Click a row to open it.</p>`;
}
async function runUni(key){const r=await api('/api/scan/run?u='+key,{method:'POST'});if(!r.started){$('#status').textContent=r.message;return}await refreshStatus();watchJob(()=>universeView(key));const b=$('#ubtn');if(b)b.disabled=true}
function sigTable(sig){if(!sig.length)return '<div class="empty">No graded patterns triggered on the latest close.</div>';
  return `<div class="tw"><table><thead><tr><th>Stock</th><th class="l">Pattern</th><th>Signal</th><th>Grade</th><th>Cases</th><th>Win 20d</th><th>Normal</th><th>Best hold</th><th>Median then</th><th>Learning</th><th>Close</th></tr></thead><tbody>${sig.map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td><b>${esc(x.display)}</b><div class="sub">${esc(x.name)}</div></td><td class="l">${arrow(x.bias)} ${esc(x.pattern_name)}</td><td>${actChip(x.plan?.action)||'–'}</td><td>${gchip(x.grade)}</td><td>${x.n}</td><td><b>${pct(x.win,0,false)}</b></td><td class="sub">${pct(x.base_win,0,false)}</td><td>${x.plan?x.plan.hold_days+'d':'–'}</td><td class="${cls(x.plan?.median)}">${x.plan?pct(x.plan.median):'–'}</td><td>${x.learning?lchip(x.learning)+' '+pct(x.learning.adjusted,0,false):'–'}</td><td>${x.currency}${pnum(x.close)}</td></tr>`).join('')}</tbody></table></div>`}
// ---------- mutual funds: each fund against its category and its index fund ----------
let FUNDS=null,fundsUI={group:'Equity',cat:'',sort:'r5',dir:-1};
async function fundsPanel(){const el=$('#fundsP');if(!el)return;
  try{FUNDS=FUNDS||await api('/api/funds')}catch(e){el.innerHTML=`<h2>Compare funds</h2><div class="empty">The fund comparison is not ready yet. It is built with the next refresh.</div>`;return}
  if(!(FUNDS.funds||[]).length){el.innerHTML=`<h2>Compare funds</h2><div class="empty">No fund NAVs saved yet. Refresh Mutual funds first.</div>`;return}
  if(!FUNDS.groups.includes(fundsUI.group))fundsUI.group='all';
  drawFunds()}
function drawFunds(){const el=$('#fundsP');if(!el||!FUNDS)return;const U=fundsUI,D=FUNDS;
  const cats=D.categories.filter(c=>U.group==='all'||c.group===U.group);
  if(U.cat&&!cats.some(c=>c.category===U.cat))U.cat='';
  const val=(f,k)=>k==='gap'?(f.r5!=null&&f.y5!=null?f.r5-f.y5:f.r3!=null&&f.y3!=null?f.r3-f.y3:null):k==='beat'?(f.rolling?f.rolling.beat_share:null):k==='fall'?(f.fall?f.fall.fall:null):k==='sip'?(f.sip5?f.sip5.xirr:null):k==='reg'?(f.regular?f.regular.gap:null):k==='exp'?f.expense:k==='rank'?(f.rank3!=null?-f.rank3/f.of3:null):k==='name'?f.name:f[k];
  const rows=D.funds.filter(f=>(U.group==='all'||f.group===U.group)&&(!U.cat||f.category===U.cat)).sort((a,b)=>{const x=val(a,U.sort),y=val(b,U.sort);
    if(x==null&&y==null)return a.name.localeCompare(b.name);if(x==null)return 1;if(y==null)return -1;return U.sort==='name'?U.dir*-1*x.localeCompare(y):U.dir*(x-y)});
  const th=(k,l,t,c)=>`<th class="${c||''} sortable" data-k="${k}" title="${esc(t||'')}">${l}${U.sort===k?(U.dir<0?' ▾':' ▴'):''}</th>`;
  const ret=(f,p)=>{const v=f['r'+p],m=f['med'+p];return `<td class="${v!=null&&m!=null?cls(v-m):''}">${v!=null?pct(v):'–'}${v!=null&&m!=null?`<div class="sub">median ${pct(m)}</div>`:''}</td>`};
  const mo=d=>d==null?'':d<45?d+' days':d<700?Math.round(d/30.4)+' months':(d/365).toFixed(1)+' years';
  const tr=f=>{const g=val(f,'gap'),gp=f.r5!=null&&f.y5!=null?5:3,fl=f.fall,sp=f.sip5||f.sip3,sy=f.sip5?5:3;
    return `<tr class="click" onclick="${link(f.ticker)}"><td class="l"><b>${esc(f.name)}</b><div class="sub">${esc(f.category)} · NAV since ${esc(f.since.slice(0,4))}</div></td>
    ${ret(f,1)}${ret(f,3)}${ret(f,5)}${ret(f,10)}
    <td>${f.rank3!=null?`<b>${f.rank3}</b> <span class="sub">of ${f.of3}</span>`:'–'}</td>
    <td class="${cls(g)}">${g!=null?pct(g)+`<div class="sub">a year, ${gp} yrs</div>`:'–'}</td>
    <td>${f.rolling?`<b class="${f.rolling.beat_share>=0.5?'up':'down'}">${pct(f.rolling.beat_share,0,false)}</b><div class="sub">of ${f.rolling.windows} periods</div>`:'–'}</td>
    <td class="down">${fl&&fl.fall<0?pct(fl.fall,0)+`<div class="sub">${esc((fl.trough||'').slice(0,4))} · ${fl.recovery_days!=null?'back in '+mo(fl.recovery_days):'not recovered yet'}</div>`:'–'}</td>
    <td>${sp?`<b>${LAKH(sp.value)}</b><div class="sub">from ${LAKH(sp.invested)} in ${sy} yrs${sp.xirr!=null?' · '+pct(sp.xirr)+' a year':''}</div>`:'–'}</td>
    <td>${f.expense!=null?`<b>${pct(f.expense,2,false)}</b><div class="sub">${f.aum_cr?'size ₹'+Math.round(f.aum_cr).toLocaleString('en-IN')+' Cr':''}</div>`:'–'}</td>
    <td>${f.regular?`<b class="down">${pct(-f.regular.gap,2)}</b><div class="sub">a year · ${INR(Math.round(f.regular.cost_10y_per_lakh/100)*100)} less on ₹1 L in 10 yrs</div>`:'–'}</td></tr>`};
  const yard=[...new Set(rows.map(f=>f.yardstick).filter(Boolean))];
  el.innerHTML=`<div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h2>Compare funds</h2><span class="sub">${rows.length} of ${D.funds.length} funds · Direct plans, Growth option · NAVs to ${esc(D.as_of||'')}</span></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><div class="seg" id="fgrp">${[['all','All'],...D.groups.map(g=>[g,g])].map(([k,l])=>`<button data-g="${esc(k)}" class="${U.group===k?'on':''}">${esc(l)}</button>`).join('')}</div>
    <select id="fcat"><option value="">Every category</option>${cats.map(c=>`<option value="${esc(c.category)}" ${U.cat===c.category?'selected':''}>${esc(c.category)} (${c.n})</option>`).join('')}</select></div></div>
  <div class="tw"><table class="ftab"><thead><tr>${th('name','Fund','','l')}${th('r1','1 yr','Return over the last year')}${th('r3','3 yrs / yr','Yearly return over 3 years')}${th('r5','5 yrs / yr','Yearly return over 5 years')}${th('r10','10 yrs / yr','Yearly return over 10 years')}
    ${th('rank','Rank in category','Place among the funds of its own category here, by 3-year return')}${th('gap','vs index fund','Yearly return minus a plain index fund for the same part of the market')}
    ${th('beat','Beat index fund','Of every 3-year stretch in its history, how often it did better than the index fund')}${th('fall','Worst fall','Biggest fall from a high in its history, and how long it took to get back')}
    ${th('sip','₹'+(D.sip_monthly/1000)+'k a month','What a monthly SIP became, and its yearly return (XIRR)')}
    ${th('exp','Expense ratio','What the fund charges a year, already taken out of the returns shown. Below it: the fund size')}
    ${th('reg','Regular plan','How much less a year the Regular plan of the same fund returned: the distributor commission, measured from the two plans\' NAVs')}</tr></thead><tbody>${rows.map(tr).join('')||'<tr><td colspan="12" class="sub">No funds in this group.</td></tr>'}</tbody></table></div>
  <p class="note">Returns come from each fund's own NAV history, so they are after the fund's costs and include dividends. Green or red on a return means above or below the median of its category here. ${yard.length?`The index fund used as the yardstick: ${yard.map(esc).join(', ')}. `:''}Index, hybrid, debt and gold funds have no index-fund yardstick. "Regular plan" is how much less the same fund's Regular plan returned each year, measured from the two plans' NAVs: that gap is the distributor's commission. The rupee figure is what that gap costs on ₹1 lakh left for 10 years growing at 12% a year. The table itself shows Direct plans. Past returns are history, not a forecast, and this is not a recommendation.</p>`;
  el.querySelectorAll('#fgrp button').forEach(b=>b.onclick=()=>{U.group=b.dataset.g;U.cat='';drawFunds()});
  $('#fcat').onchange=e=>{U.cat=e.target.value;drawFunds()};
  el.querySelectorAll('th.sortable').forEach(h=>h.onclick=()=>{const k=h.dataset.k;if(U.sort===k)U.dir=-U.dir;else{U.sort=k;U.dir=k==='name'?1:-1}drawFunds()})}
function stockTable(st){const act=x=>STATIC?0:x.graded_today*2+x.n_forming,rows=[...st].sort((a,b)=>act(b)-act(a)||a.display.localeCompare(b.display));
  return `<table><thead><tr><th>Stock</th><th>Close</th><th>Day</th><th>vs 200-day average</th><th>From highest close</th><th>RSI</th>${STATIC?'':'<th>Patterns today</th><th>About to appear</th><th>Next 20 days after similar times (count)</th>'}<th class="l">Risk / past return</th></tr></thead><tbody>${rows.map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td><b>${esc(x.display)}</b>${mk(mktOf(x.symbol))}${x.name&&x.name!==x.display&&/ETF|SPDR|iShares|Vanguard|BeES|Trust|Invesco|Schwab/i.test(x.name)?`<div class="sub">${esc(x.name)}</div>`:''}${x.young?' <span class="chip" title="Listed recently: too little history to grade patterns yet">new</span>':''}</td><td>${x.currency}${pnum(x.close)}</td><td class="${cls(x.day_ret)}">${pct(x.day_ret)}</td><td class="${cls(x.dist200)}">${pct(x.dist200)}</td><td class="down">${pct(x.drawdown,0)}</td><td>${num(x.rsi,0)}</td>${STATIC?'':`<td>${x.graded_today||''}</td><td>${x.n_forming||''}</td><td class="${cls(x.analog_median)}">${x.analog_n?pct(x.analog_median)+' <span class="sub">('+x.analog_n+')</span>':'–'}</td>`}<td class="l">${rrChip(x.rr)}</td></tr>`).join('')}</tbody></table>`}
function newsList(items,showSym){if(!items||!items.length)return '<div class="empty">No recent news for these stocks.</div>';
  return `<div class="news">${items.map(n=>`<a class="item" href="${esc(n.link)}" target="_blank" rel="noopener"><span class="when">${ago(n.published)}</span><span><span class="chip i-${esc(n.impact)}">${esc(n.impact)}</span> <span class="sub">${esc(n.category)}</span>${showSym?` · <b>${esc((n.symbol||'').replace(/\.NS$/,''))}</b>`:''}<div class="t">${STATIC?'':n.direction==='positive'?'<span class="up">▲</span> ':n.direction==='negative'?'<span class="down">▼</span> ':''}${esc(n.title)}</div><div class="src">${esc(n.source)}${n.move?' · '+esc(n.move):''}</div></span></a>`).join('')}</div>`}

// ---------- Guide & tour ----------
// The website's guide lists every page in the menu with that page's own "New here?" text, so it cannot fall behind the menu.
function guideWeb(){const page=([k,n])=>`<dt><a href="#/${k}">${esc(n)}</a></dt><dd>${k==='alerts'?'Set a price for a stock, fund or index from its page. '+AL_HOW:esc(helpFor(k)||'')}</dd>`;
  $('#main').innerHTML=`<div class="guide">
  <header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Guide</div><h1>How to use ZOSH</h1>
    <p class="sub">ZOSH shows what has happened in markets, how stocks and funds have done, and what your own money decisions cost. It is free and needs no sign-up. It describes the past and works out sums; it never says what to buy or sell.</p>
    <div><button class="primary" onclick="startTour()">Start the walkthrough</button> <span class="sub">It takes about a minute. The <b>Walkthrough</b> button in the menu starts it any time.</span></div></header>
  <section class="panel"><h2>Finding things</h2><ul>
    <li><b>Search box.</b> Type a company, a fund or what you want to work out: Reliance, HDFC, Apple, SIP, income tax. It covers the larger Indian, US and Canadian companies, ETFs, mutual funds and the main coins.</li>
    <li><b>Menu.</b> On a phone, press <b>More</b> at the bottom right.</li>
    <li><b>The small i.</b> Tap it next to any heading for a plain explanation. <a href="#/glossary">Learn the terms</a> lists them all.</li></ul></section>
  ${navGroups().map(([g,items])=>{const own=items.filter(([k])=>k!=='guide'&&k!=='glossary'&&!k.startsWith('u/'));
    return `<section class="panel"><h2>${esc(g||'Day by day')}</h2><dl class="glos">${own.map(page).join('')}${g==='Markets'?`<dt>Indices, ETFs, crypto and mutual funds</dt><dd>Each has a page with its level, how many of its stocks rose, and a table of everything in it. The <a href="#/u/mf">Mutual funds</a> page sets each fund beside its category and a plain index fund.</dd><dt><a href="#/u/watchlist">Watchlist</a></dt><dd>The stocks and funds you chose to follow. Press <b>Add to watchlist</b> on any stock's page.</dd>`:''}</dl></section>`}).join('')}
  <section class="panel"><h2>On a stock's page</h2><ul>
    <li><b>Price chart.</b> By day, week or month, with optional lines such as Bollinger Bands, RSI and MACD. They describe what the price has done.</li>
    <li><b>Company figures.</b> P/E, return on equity, debt, growth and dividends, each explained by its small i.</li>
    <li><b>How holding it for years turned out.</b> Every past 1, 3 and 5-year holding period: how often it ended in a loss, and the worst, middle and best result.</li>
    <li><b>Buttons at the top.</b> <b>Set price alert</b> shows on your next visit whether a price was reached. <b>Share</b> sends a link with the stock's own preview.</li>
    <li>All of this is history. The past does not have to repeat.</li></ul></section>
  <section class="panel"><h2>Your data and the prices</h2><ul>
    <li><b>What you type stays with you.</b> Holdings, trades, alerts and calculator entries are kept only in this browser. To move it to another device, or keep it safe, download a backup file under <a href="#/money/import">My money, Import &amp; accounts</a>.</li>
    <li><b>Prices</b> are refreshed after each market close, not live. The time of the last update is at the top of every page, and <a href="#/health">Is the data fresh?</a> lists anything late or missing.</li></ul></section>
  <section class="panel"><h2>Install ZOSH as an app</h2>${INSTALL_HELP}</section></div>`}
const INSTALL_HELP=`<ul class="sub" style="line-height:1.7">
    <li><b>Android (Chrome):</b> press <b>Install app</b> at the bottom of the menu, or the browser menu (⋮) → <b>Install app</b>.</li>
    <li><b>iPhone and iPad (Safari):</b> tap Share → <b>Add to Home Screen</b>.</li>
    <li><b>Computer (Chrome or Edge):</b> the install icon at the right of the address bar.</li>
    <li>It opens like an app, works offline with the last saved data, and still keeps your money data only on your device.</li></ul>`;
function guideView(){if(STATIC)return guideWeb();
  $('#main').innerHTML=`<div class="guide">
  <header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Guide</div><h1>How to use ZOSH</h1>
    <p class="sub">ZOSH finds price patterns that have repeated in each stock's own history and tells you what usually followed. It is built for swing trades held 1–3 months, with a long-term view (6–12 months) alongside. Everything is calculated on your Mac from saved price history, with no AI tokens.</p>
    <div><button class="primary" onclick="startTour()">Start the walkthrough</button> <span class="sub">You can also start it any time from the <b>Walkthrough</b> button at the top right.</span></div></header>

  <section class="panel"><h2>A typical day</h2>
    <div class="step"><span class="num">1</span><div><b>Evening (India) or morning (US):</b> the scan runs by itself after the market closes and sends a pop-up to your Mac and phone with that day's signals.</div></div>
    <div class="step"><span class="num">2</span><div><b>Open Matches.</b> It lists the stocks whose setup today matches a pattern with a proven record in that stock. Turn on <i>High-confidence mode</i> and pick a target hit rate to see only the strongest ones.</div></div>
    <div class="step"><span class="num">3</span><div><b>Click a stock.</b> The top box gives the swing signal (Buy setup, Sell setup, Watch or No signal) with the plan: buy or sell at the close, how long to hold, the past median result, the typical dip, a stop-loss and a position size.</div></div>
    <div class="step"><span class="num">4</span><div><b>Check the context:</b> news, upcoming results, the learning notes ("Confirmed", "Downgraded", "Set aside") and how the pattern did in similar market conditions.</div></div>
    <div class="step"><span class="num">5</span><div><b>Check your portfolio risk</b> before adding a position: how much you could lose on a bad day and how your holdings would have done in past crashes.</div></div>
    <div class="step"><span class="num">6</span><div><b>Weeks later,</b> the Learning tab shows whether each prediction came true and why the misses missed. Future signals adjust automatically.</div></div>
  </section>

  <section class="panel"><h2>The tabs</h2>
    <dl class="glos">
      <dt>Refresh all (top right)</dt><dd>One click gets fresh data for everything: prices and signals for every index and your watchlist, checks on past predictions, news and filings, and IPOs. A bar at the top shows progress; the page you're on reloads when it's done.</dd>
      <dt>Matches</dt><dd>Best current setups in India (NIFTY 50 + watchlist) and the US (S&P 500 + watchlist). "Find matches now" updates prices (new days only) and re-checks every stock.</dd>
      <dt>NIFTY 50 · SENSEX · S&P 500 · S&P/TSX 60</dt><dd>The index itself (level, chart, its own patterns), how many stocks rose, today's patterns, forming setups, results dates, news, and every member stock.</dd>
      <dt>Mutual funds</dt><dd>About 30 popular direct-growth funds (index, flexi-cap, mid and small cap, balanced, gold), tested like stocks on their daily NAV. Funds have no volume or results dates, so only price-based patterns apply, and NIFTY 50 is the benchmark. NAVs move more gently than single stocks.</dd>
      <dt>Crypto</dt><dd>The largest coins (Bitcoin, Ether, Solana and more), tested the same way as stocks: each coin's own patterns, Bitcoin as its "index", risk and past return versus other coins. Coins trade every day, so a 60-day hold is about 2 months, and swings are far bigger than for stocks.</dd>
      <dt>Watchlist</dt><dd>Your own Indian, US and Canadian stocks. Add any stock from its page.</dd>
      <dt>Price alerts</dt><dd>Set a price for any stock, fund or index from its page. When you next open ZOSH, it tells you which prices were reached and on which day. It does not send phone notifications.</dd>
      <dt>IPOs</dt><dd>Indian mainboard and SME IPOs that are open, closed or coming: price, lot cost, grey market premium (GMP), subscription by investor type, news, and an Apply / Neutral / Avoid call. The call comes from a model trained on 1,000+ past IPOs and tested on years it hadn't seen; it updates every 2 hours while bidding is open.</dd>
      <dt>Plan &amp; tax</dt><dd>Income tax for tax year 2026-27 (new vs old regime, legal ways to pay less, payslip reader), capital gains, splits, bonus shares and demergers, advance tax, gratuity, salary and HRA, SIP, goal, what-if, FD, RD, PPF, EPF, NPS, Sukanya, retirement, EMI, prepayment, loan APR, credit cards, life cover and rent receipts. All run on your device.</dd>
      <dt>Portfolio risk</dt><dd>Enter what you own to see how much you could lose on a bad day, how much depends on one stock, and how it would have done in past crashes. Also where you set capital and risk per trade for position sizing.</dd>
      <dt>Learning</dt><dd>The app's report card: predictions checked, how many came true, why misses happened, lessons learned, and the confidence model's honest accuracy on unseen years.</dd>
      <dt>Risk / past return</dt><dd>A tag like <i>Low risk · High past return</i> on every stock, comparing it with the other stocks in its market: risk from how much it swings, its worst fall and beta; past return from its typical 3-month return over 5 years. Filter an index's stock list by risk, or see all of them on the map.</dd>
      <dt>Search box</dt><dd>Type any company or ticker (Reliance, TCS, Apple, NVDA, Shopify). Indian stocks use NSE; US stocks use their ticker; Canadian stocks end in .TO (RY.TO).</dd>
    </dl></section>

  <section class="panel"><h2>Reading a signal</h2>
    <ul>
      <li><b>Triggered</b> means the pattern happened on the latest close. <b>Forming</b> means it's one step away; the plan only applies once it triggers.</li>
      <li><b>Grade.</b> Strong: happened at least 15 times, pointed the same way in earlier and later years, and is unlikely to be luck. Moderate: weaker but consistent. Weak or No clear effect: it told you little or nothing.</li>
      <li><b>Win rate vs normal.</b> "68% vs 52%" means the stock was higher after the pattern 68% of the time, while on an ordinary day it was higher 52% of the time. The gap between the two is what the pattern added.</li>
      <li><b>Plan.</b> Enter at the trigger-day close. Best hold is the swing period (20–63 trading days) with the biggest edge. "Typical dip" is how far it usually went against you before the exit.</li>
      <li><b>Stop-loss and size.</b> The stop is the level only 1 in 5 past cases went beyond. The quantity keeps a stop-out to your chosen % of capital.</li>
      <li><b>Learning status.</b> Confirmed: real predictions did at least as well as expected. Downgraded: worse. Set aside / Suppressed: no edge left, so no alert.</li>
      <li><b>Confidence.</b> The model's estimate that this call is right, based on how similar signals did on years it hadn't seen.</li>
    </ul></section>

  <section class="panel"><h2>What to expect from accuracy</h2>
    <p>Past patterns are a tilt in the odds, not a certainty. In the 2-year test on unseen data, ordinary signals came true about half the time. The confidence filter does better on a smaller set. The Learning tab always shows the real numbers. No setting reliably reaches 90%, and the app will say so rather than pretend. Use stops, keep position sizes small, and treat every signal as one input. This is analysis, not investment advice.</p></section>

  <section class="panel"><h2>Install ZOSH as an app</h2>${INSTALL_HELP}</section>
  <section class="panel"><h2>Glossary</h2>
    <dl class="glos">
      <dt>200-day average</dt><dd>Average closing price of the last 200 sessions; above it = uptrend, below = downtrend.</dd>
      <dt>Golden / death cross</dt><dd>50-day average crossing above / below the 200-day average.</dd>
      <dt>RSI</dt><dd>0–100 gauge of recent up vs down moves; below 30 = oversold, above 70 = overbought.</dd>
      <dt>Look-alikes</dt><dd>Past moments whose recent price path closely matches today's, and what followed them.</dd>
      <dt>Swing (boom-bust) cycle</dt><dd>Alternating rallies and falls bigger than a set size that scales with the stock's volatility.</dd>
      <dt>Turn of month</dt><dd>The last 2 and first 3 trading days of a month; some stocks earn most of their gains in this window.</dd>
      <dt>p-value</dt><dd>Chance the edge is luck. Lower is better; 0.05 = 1 in 20.</dd>
      <dt>VaR 95%</dt><dd>A one-day loss your portfolio exceeded on only 1 day in 20 over the last 3 years.</dd>
      <dt>Beta</dt><dd>How much the stock or portfolio moves for a 1% index move.</dd>
      <dt>Stress test</dt><dd>Today's holdings replayed through a past crisis.</dd>
      <dt>Out-of-sample / replay</dt><dd>Testing on years the method had not seen, the honest way to measure accuracy.</dd>
    </dl></section>

  <section class="panel"><h2>Behind the scenes</h2>
    <ul>
      <li>Prices are downloaded once per stock and saved; later only new days are added. Data: Yahoo Finance, Google News, NSE.</li>
      <li>Scans run Mon–Fri 6:40 pm (India) and Tue–Sat 7:10 am (US); news is checked every 15 minutes. Times can be changed in config.yaml (run setup again afterwards).</li>
      <li>Phone alerts come through the free ntfy app${ST.ntfy_topic?` (your topic: <b>${esc(ST.ntfy_topic)}</b>)`:''}.</li>
      <li>"Ask Claude" is optional and off until you add an Anthropic API key. It reuses saved summaries to keep token use minimal.</li>
    </ul></section>
  </div>`;
}
// first visit to the website: a short card with ways in, on the page itself (the walkthrough is one of them), until it is used or closed
const START=[['find','Look up a stock or fund'],['u/nifty50','NIFTY 50 stocks'],['screener','Find stocks'],['tax','Income tax'],['plan?t=sip','SIP calculator'],['costs','Trading charges'],['test','Test a trading rule'],['payoff','Option payoff'],['menu','See everything'],['tour','1-minute tour']];
const startSeen=()=>{try{return localStorage.getItem('pd_tour_done')==='1'}catch(e){return true}};
const startCard=()=>!STATIC||startSeen()?'':`<section class="panel start noprint" id="startc"><h2>Welcome to ZOSH</h2><p class="sub">Market facts, price history and money calculators in plain words. Free, no sign-up, never tips. What you type stays on this device.</p><div class="stg">${START.map(([k,l])=>`<button type="button" onclick="startGo('${k}')">${l}</button>`).join('')}</div><button type="button" class="stx" aria-label="Close this welcome" onclick="startGo('')">✕</button></section>`;
function startGo(k){try{localStorage.setItem('pd_tour_done','1')}catch(e){}const c=$('#startc');if(c)c.remove();
  if(k==='find')$('#q').focus();else if(k==='menu')toggleSide(true);else if(k==='tour')startTour();else if(k)go(k)}
const TOUR=[
  {sel:'.brand,.yg-name',title:'Welcome to ZOSH',text:'Markets and your money in plain words: what happened today, how stocks and funds have done, and calculators for tax, loans and trading costs. It shows history and facts, never advice. This tour takes about a minute.'},
  {sel:'#refAll',desk:true,title:'Refresh everything in one click',text:'Gets fresh prices for every index and your watchlist, checks past predictions, and updates news and IPOs. Takes a few minutes; the bar at the top shows progress. It also runs by itself after each market close.'},
  {sel:'#q',title:'Search anything',text:'Type a company, a fund or what you want to work out: HDFC, TCS, Apple, Parag Parikh, SIP, income tax. Indian, US and Canadian stocks, ETFs, mutual funds, coins and calculators all come up, and small spelling slips are fine.'},
  {sel:'#tabs [data-k="today"]',title:'Today, and the last 5 days',text:'How each market moved, new 52-week highs and lows, unusually large moves and which sectors led. Switch to Last 5 days for the week. Week in review and Investor money are just below in the menu.'},
  {sel:'#tabs [data-k="premarket"]',title:'Before the open',text:'Put together before the Indian and US markets open: overnight moves, company news since the last close, and how the index opened after similar nights in the past.'},
  {sel:'#tabs [data-k="u/nifty50"]',title:'Markets',text:'Each index with its stocks, plus ETFs, crypto and mutual funds. The Mutual funds page compares every fund with its category and a plain index fund, and has a SIP planner on real history.'},
  {sel:'#tabs [data-k="money"]',title:'My money',text:'Add what you own to see it all in one place, with a trade journal, the dividends your shares paid and the mix you are aiming for. Price alerts and results dates sit below it. It is kept only in this browser.'},
  {sel:'#tabs [data-k="tax"]',title:'Plan & tax',text:'Calculators for income tax, salary and HRA, capital gains, splits and bonus shares, SIPs, retirement and loans.'},
  {sel:'#tabs [data-k="screener"]',title:'Tools',text:'Find stocks filters every stock by P/E, return on equity, dividends, trend and more. Sectors, Dividends, Compare, Metals, Bonds & FDs and IPOs each have their own page.'},
  {sel:'#tabs [data-k="charts"]',title:'Trading tools',text:'Side-by-side charts, a strategy tester, chart replay, trading charges, position size and option payoffs. They work on past prices or on the numbers you type. None of them tells you what to buy or sell.'},
  {sel:'#mbtn',desk:true,title:'Find matches in one click',text:'Updates India and US prices (new days only) and re-checks every stock for price patterns. It also runs by itself after each market close.',go:'matches'},
  {sel:'.mcols',desk:true,title:'Pattern matches',text:'Stocks where a price pattern triggered. A setup is called Buy or Sell only when the pattern passed an honest accuracy test, so this list is often short or empty.',go:'matches'},
  {sel:'#tabs [data-k="portfolio"]',desk:true,title:'Portfolio risk',text:'Enter your holdings to see your likely worst day, how your holdings move together, and how the mix would have fared in 2008, COVID and other crises.'},
  {sel:'#tabs [data-k="record"]',desk:true,title:'An honest track record',text:'Every price pattern the app flags is written down and checked later. The Track record and Do patterns work? pages show how often they were right, including when they were not.'},
  {sel:'.helpbtn:not(#instbtn)',title:'Need help later?',text:'Tap the small i next to any heading for a plain explanation, or open Learn the terms. How to use ZOSH says what every page is for. Press Walkthrough here to see this tour again.'},
];
let tourI=0;
// first visit: open the walkthrough once the page has drawn (not on a fixed timer), still on Today, not yet done
function tourWhenDrawn(){const t0=Date.now(),drawn=()=>{const m=$('#main');return m&&m.children.length&&!m.querySelector(':scope>.loading')};
  (function chk(){if(drawn()||Date.now()-t0>4000)return setTimeout(()=>{let done=false;try{done=localStorage.getItem('pd_tour_done')==='1'}catch(e){}
    const at=location.hash.replace(/^#\/?/,'');if(!done&&(!at||at==='today')&&!($('#tour')&&!$('#tour').hidden))startTour()},300);requestAnimationFrame(chk)})()}
function startTour(){tourI=0;let o=$('#tour');if(!o){o=document.createElement('div');o.id='tour';o.innerHTML='<div class="hole"></div><div class="tip" role="dialog" aria-modal="true" aria-label="Guided walkthrough" aria-live="polite"></div>';document.body.appendChild(o)}o.hidden=false;showStep()}
function endTour(){const o=$('#tour');if(o)o.hidden=true;toggleSide(false);try{localStorage.setItem('pd_tour_done','1')}catch(e){}}
async function showStep(){const s=TOUR[tourI];if(!s)return endTour();
  if(STATIC&&(PRED_ONLY.includes(s.go)||['#mbtn','#tgt','.mcols','#refAll'].includes(s.sel))){tourI++;return showStep()}
  if(s.go&&!location.hash.endsWith(s.go)){await loadLibs();go(s.go);await new Promise(r=>setTimeout(r,900))}
  const at=tourI,menu=/^#tabs|^\.helpbtn/.test(s.sel)&&innerWidth<1024;      // on phones and tablets the menu is closed: open it for the steps that point into it
  if(document.body.classList.contains('side-open')!==menu){toggleSide(menu);if(menu)await new Promise(r=>setTimeout(r,280));if(tourI!==at||$('#tour').hidden)return}
  const el=[...document.querySelectorAll(s.sel)].find(e=>{const b=e.getBoundingClientRect();return b.width&&b.right>0&&getComputedStyle(e).visibility!=='hidden'}),hole=$('#tour .hole'),tip=$('#tour .tip');
  let r=null;if(el){el.scrollIntoView({block:'center',behavior:'instant'});r=el.getBoundingClientRect();
    Object.assign(hole.style,{display:'block',left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:Math.min(r.height+12,innerHeight-20)+'px'});
    tip.style.left=Math.max(12,Math.min(r.left,innerWidth-360))+'px'}
  else{hole.style.display='none';tip.style.top='30%';tip.style.left='calc(50% - 170px)'}
  tip.innerHTML=`<div class="eyebrow">Step ${tourI+1} of ${TOUR.length}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p><div class="row"><button onclick="endTour()">Skip</button><span class="row" style="gap:6px">${tourI?'<button onclick="tourI--;showStep()">Back</button>':''}<button class="primary" onclick="tourI++;showStep()">${tourI===TOUR.length-1?'Done':'Next'}</button></span></div>`;
  if(r){const h=tip.offsetHeight;tip.style.top=(r.bottom+14+h<innerHeight-8?r.bottom+14:Math.max(12,r.top-14-h))+'px'}      // below the thing it explains, or above when there is no room
  tip.querySelector('.primary').focus()}
document.addEventListener('keydown',e=>{const o=$('#tour');if(!o||o.hidden)return;if(e.key==='Escape')endTour();if(e.key==='ArrowRight'){tourI++;showStep()}if(e.key==='ArrowLeft'&&tourI){tourI--;showStep()}});

// ---------- Portfolio ----------
// Same holdings, lowest-risk mix: long-only minimum variance on a shrunk covariance (QM.optimize / quant.optimize)
function optPanel(o){if(!o)return '';const W=[...o.weights].sort((a,b)=>b.now-a.now),cut=1-o.vol_minvar/o.vol_now;
  return `<section class="panel" data-jump="Lowest-risk mix" id="optmix"><h2>Same holdings, lowest-risk mix</h2><p class="sub" style="max-width:85ch">The split of your money across these same holdings that would have swung least over the last 3 years, with no short selling. Past co-movements are noisy, so they are shrunk part of the way toward an average first (Ledoit-Wolf).</p>
    <div class="tiles"><div class="tile"><b>${pct(o.vol_now,1,false)}</b><span>annual volatility of your mix now</span></div><div class="tile"><b class="up">${pct(o.vol_minvar,1,false)}</b><span>lowest-risk mix (${cut>0.005?pct(cut,0,false)+' less':'about the same'})</span></div>
      <div class="tile"><b>${pct(o.pc1_share,0,false)}</b><span>of the movement is one common driver</span></div><div class="tile"><b>${pct(o.shrinkage,0,false)}</b><span>shrinkage applied</span></div></div>
    <div class="tw" style="margin-top:12px"><table><thead><tr><th class="l">Holding</th><th>Now</th><th>Lowest-risk mix</th><th>Change</th><th>Share of risk now</th></tr></thead><tbody>
    ${W.map(x=>`<tr><td class="l"><b>${esc(x.display)}</b></td><td>${pct(x.now,1,false)}</td><td>${pct(x.minvar,1,false)}</td><td class="${cls(x.minvar-x.now)}">${pct(x.minvar-x.now,1)}</td><td>${pct(x.risk_share,0,false)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">This looks only at how prices swung, not at returns, so it will favour steady stocks whatever their prospects. ${o.pc1_share>0.6?'Most of your holdings rise and fall together, so reweighting can only do so much; owning things that move differently (other sectors, gold, debt) lowers risk more. ':''}Selling to rebalance can trigger capital gains tax and fees. It is not advice.</p></section>`}
async function portfolioView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Updating prices and measuring risk…</div>';
  let d;try{d=await api('/api/portfolio')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const H=d.holdings||[],R=d.risk||{},CO=d.concentration||{};
  const form=`<section class="panel"><h2>Holdings</h2><div class="form"><input id="pt" placeholder="Stock (TCS, AAPL…)"><input id="pq" type="number" step="any" placeholder="Quantity"><input id="pp" type="number" step="any" placeholder="Avg buy price (optional)"><button class="primary" id="padd">Add or update</button><span class="sub" id="pmsg"></span></div>
    ${H.length?`<div class="tw"><table><thead><tr><th class="l">Stock</th><th>Qty</th><th>Price</th><th>Value (₹)</th><th>Weight</th><th>P&L</th><th>Share of risk</th><th></th></tr></thead><tbody>${H.map(h=>`<tr><td class="l"><a href="#/s/${encodeURIComponent(h.ticker)}"><b>${esc(h.display)}</b></a>${mk(h.market)}</td><td>${num(h.qty,0)}</td><td>${h.currency}${num(h.last)}</td><td>${num(h.value,0)}</td><td>${pct(h.weight,1,false)}</td><td class="${cls(h.pnl)}">${h.avg_price?num(h.pnl,0)+' ('+pct(h.pnl_pct)+')':'–'}</td><td>${h.risk_share!=null?pct(h.risk_share,0,false):'–'}</td><td><button data-rm="${esc(h.ticker)}">Remove</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Add your holdings to see their combined risk and how they would have done in past crashes. Indian and US stocks both work; US values are converted to rupees.</div>'}
    ${(d.missing||[]).length?`<p class="note">No price data for: ${d.missing.map(esc).join(', ')}</p>`:''}</section>`;
  const settings=STATIC?'':`<section class="panel"><h2>Sizing settings</h2><div class="form"><label class="sub">Capital ₹ <input id="sc" type="number" value="${SET.capital}"></label><label class="sub">Risk per trade % <input id="sr" type="number" step="0.1" value="${SET.risk_pct}"></label><label class="sub">Max in one stock % <input id="sm" type="number" step="1" value="${SET.max_position_pct}"></label><button id="ssave">Save</button></div><p class="note">Used for the quantity, stop-loss and money-at-risk shown with each BUY/SELL signal.</p></section>`;
  if(!H.length){m.innerHTML=`<header><div class="eyebrow">Portfolio risk</div><h1>How much could your portfolio lose?</h1></header>${form}${settings}`;bindPf();return}
  const heat=d.correlation?`<div class="tw"><table class="heat"><thead><tr><th></th>${d.correlation.tickers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${d.correlation.matrix.map((row,i)=>`<tr><th class="l">${esc(d.correlation.tickers[i])}</th>${row.map(v=>`<td style="background:color-mix(in srgb, var(--accent) ${Math.round(Math.max(0,v)*60)}%, transparent)">${v.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">1.00 = always move together, 0 = unrelated. High numbers mean less real diversification.</p>`:'';
  m.innerHTML=`<header style="display:flex;flex-direction:column;gap:6px"><div class="eyebrow">Portfolio risk · ${H.length} holdings · ${d.days} days of history${d.usd_inr?` · $1 = ₹${num(d.usd_inr)}`:''}${d.cad_inr?` · C$1 = ₹${num(d.cad_inr)}`:''}</div><h1>₹${num(d.total,0)}</h1></header>
  <div class="tiles">
    <div class="tile"><b class="down">₹${num(R.var95_1d,0)}</b><span>1-day loss exceeded on 1 day in 20 (VaR 95%)</span></div>
    <div class="tile"><b class="down">₹${num(R.var99_1d,0)}</b><span>1-day loss exceeded on 1 day in 100 (VaR 99%)</span></div>
    <div class="tile"><b class="down">₹${num(R.cvar95_1d,0)}</b><span>average loss on those worst 5% of days</span></div>
    <div class="tile"><b>${pct(R.vol_annual,0,false)}</b><span>annual volatility</span></div>
    <div class="tile"><b class="down">${pct(R.max_drawdown,0)}</b><span>worst fall of today's mix over the last 3 years</span></div>
    <div class="tile"><b>${R.beta_nifty!=null?num(R.beta_nifty,2):'–'}</b><span>beta vs NIFTY${R.beta_sp500!=null?` · ${num(R.beta_sp500,2)} vs S&P 500`:''}</span></div>
    <div class="tile"><b>${CO.effective_n?num(CO.effective_n,1):'–'}</b><span>effective number of stocks (largest: ${esc(CO.top)} ${pct(CO.top_weight,0,false)})</span></div>
    <div class="tile"><b>${pct(CO.india,0,false)} / ${pct(CO.us,0,false)}${CO.canada?` / ${pct(CO.canada,0,false)}`:''}</b><span>India / US${CO.canada?' / Canada':''}</span></div>
  </div>
  <section class="panel"><h2>Stress tests: today's holdings in past crises</h2><div class="tw"><table><thead><tr><th class="l">Scenario</th><th class="l">Period</th><th>Portfolio</th><th>₹ change</th><th>NIFTY then</th><th class="l">Hit hardest</th></tr></thead><tbody>${d.stress.map(s=>`<tr><td class="l">${esc(s.name)}</td><td class="l sub">${s.start?esc(s.start)+' → '+esc(s.end):'hypothetical'}</td><td class="${cls(s.pnl_pct)}"><b>${s.pnl_pct==null?'<span class="sub">no data</span>':pct(s.pnl_pct,1)}</b></td><td class="${cls(s.pnl)}">${s.pnl==null?'–':num(s.pnl,0)}</td><td class="${cls(s.nifty)}">${pct(s.nifty,1)}</td><td class="l sub" style="white-space:normal">${s.parts.filter(p=>p.ret!=null).slice(0,3).map(p=>`${esc(p.display)} ${pct(p.ret,0)}${p.how==='estimated'?'*':''}`).join(', ')}</td></tr>`).join('')}</tbody></table></div><p class="note">Each holding's actual move over the period. * = not listed yet then, so estimated from its beta × the index move. US holdings include the rupee/dollar change.</p></section>
  <section class="panel"><h2>How your holdings move together</h2>${heat}</section>
  ${optPanel(d.optimizer)}
  ${form}${settings}
  <p class="note">VaR uses the last 3 years of daily moves of today's mix (historical method); the 10-day 95% figure is ₹${num(R.var95_10d,0)}. Risk measures describe the past and can understate a new kind of shock.</p>`;
  bindPf();
}
function bindPf(){
  $('#padd').onclick=async()=>{try{await api('/api/portfolio',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ticker:$('#pt').value,qty:$('#pq').value,avg_price:$('#pp').value})});portfolioView()}catch(e){$('#pmsg').textContent=e.message}};
  document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{await api('/api/portfolio',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ticker:b.dataset.rm,action:'remove'})});portfolioView()});
  if($('#ssave'))$('#ssave').onclick=async()=>{await saveSettings({capital:+$('#sc').value,risk_pct:+$('#sr').value,max_position_pct:+$('#sm').value});$('#ssave').textContent='Saved'};
}

// ---------- My money (local app only: personal data never reaches the public site) ----------
const sn=n=>String(n||'').replace(/\s*[-–(]\s*(direct|regular|growth|dir\b|reg\b).*$/i,'')||n;
// TOOLPAGE-BEGIN
const INR=v=>{if(v==null)return '–';const r=Math.round(v);return (r<0?'-':'')+'₹'+Math.abs(r).toLocaleString('en-IN')};
const LAKH=v=>{if(v==null)return '–';const a=Math.abs(v),s=v<0?'-':'';return a>=1e7?s+'₹'+(a/1e7).toFixed(2)+' Cr':a>=1e5?s+'₹'+(a/1e5).toFixed(2)+' L':INR(v)};
// TOOLPAGE-END
const MSUB=[['overview','Overview'],['report','Monthly report'],['xray','X-ray'],['save','Ways to save'],['holdings','Holdings'],['dividends','My dividends'],['funds','Mutual funds'],['loan','Loan & overdraft'],['tax','Tax'],['deposits','Deposits'],['goals','Goals'],['journal','Trade journal'],['mix','Target mix'],['import','Import & accounts']];
const post=(u,b)=>api(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});
function shareBars(obj,total){const e=Object.entries(obj||{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);if(!e.length)return '<div class="empty">Nothing yet.</div>';
  return `<div class="bars">${e.map(([k,v])=>`<div title="${esc(k)}: ${INR(v)}"><span>${esc(k)}</span><i style="width:${Math.max(2,v/total*100)}%"></i><b class="sub">${Math.round(v/total*100)}%</b></div>`).join('')}</div>`}
async function moneyView(sub){
  const m=$('#main');sub=MSUB.some(x=>x[0]===sub)?sub:'overview';
  const nav=`<div class="row" style="justify-content:space-between;align-items:flex-end;gap:12px"><div><div class="eyebrow">My money · private · ${STATIC?'saved only in this browser':'stays on this Mac'}</div><h1>${{overview:'Everything you own, in one place',report:'Your money report',xray:'What you really own, inside your funds',save:'Ways to save money, from your own numbers',holdings:'Your holdings',dividends:'What your shares paid you',funds:'Mutual fund health check',loan:'Home loan & overdraft',tax:'Tax planner',deposits:'FDs, bonds & PF',goals:'Goals',journal:'Trade journal',mix:'Your money, against the split you chose',import:'Import & accounts'}[sub]}</h1></div>
    <div class="seg money-seg" role="tablist">${MSUB.map(([k,l])=>`<button class="${k===sub?'on':''}" onclick="go('money/${k}')">${l}</button>`).join('')}</div></div>`;
  m.innerHTML=nav+'<div class="loading"><div class="spin"></div>Loading…</div>';
  try{await ({overview:mOverview,report:mReport,xray:mXray,save:mSave,holdings:mHoldings,dividends:mDividends,funds:mFunds,loan:mLoan,tax:mTax,deposits:mDeposits,goals:mGoals,journal:mJournal,mix:mMix,import:mImport}[sub]||mOverview)(m,nav)}catch(e){m.innerHTML=nav+`<div class="err">${esc(e.message)}</div>`}
}
// on phones the tabs are a strip that scrolls sideways: whenever it is drawn, bring the open tab into view
function showMoneyTab(){const s=$('.money-seg'),b=s&&s.querySelector('.on');if(b)s.scrollLeft=b.offsetLeft-s.offsetLeft-(s.clientWidth-b.offsetWidth)/2}
let moneyTabObs=null;
function watchMoneyTab(){if(!window.MutationObserver)return;if(moneyTabObs)moneyTabObs.disconnect();moneyTabObs=new MutationObserver(showMoneyTab);moneyTabObs.observe($('#main'),{childList:true})}
watchMoneyTab();
// ---------- Ways to save: exact arithmetic on the visitor's own holdings ----------
// Each item is a sum in rupees worked out from what the person holds and from published
// rules or measured history. Nothing here predicts a price.
function saveItems(mf,tax,nw,funds){
  const out=[],F=(mf&&mf.funds)||[],byReg={};
  ((funds&&funds.funds)||[]).forEach(f=>{if(f.regular_code&&f.regular)byReg[String(f.regular_code)]=f});
  // 1. Regular plans: the same fund is sold without the distributor's yearly commission
  const reg=F.filter(f=>f.plan==='Regular'&&f.value>0).map(f=>{const k=byReg[String(f.ticker).split('.')[0]],gap=k?k.regular.gap:0.009;
    return {name:f.name,value:f.value,gap,measured:!!k,yearly:f.value*gap,direct:k?k.name:null}});
  if(reg.length){const y=reg.reduce((s,x)=>s+x.yearly,0),v=reg.reduce((s,x)=>s+x.value,0);
    out.push({key:'regular',kind:'yearly',amount:y,title:`Move ${reg.length} Regular-plan fund${reg.length>1?'s':''} to Direct`,
      why:`You hold ${LAKH(v)} in Regular plans. A Regular plan is the same fund with a distributor's commission taken out every year. On your holdings that is about ${INR(Math.round(y))} a year, and it grows as the funds grow.`,
      how:'Switch each to the Direct plan of the same fund, with the fund house or any direct platform. A switch counts as a sale, so check the exit load (usually nil after one year) and the capital gains tax first; where the tax is large, stop new SIPs in the Regular plan and start them in Direct instead.',
      rows:reg.sort((a,b)=>b.yearly-a.yearly).map(x=>[sn(x.name),LAKH(x.value),pct(x.gap,2,false)+' a year'+(x.measured?'':' (typical)'),INR(Math.round(x.yearly))+' a year']),head:['Fund','You hold','Extra cost','On your holding'],
      basis:reg.every(x=>x.measured)?'Measured from the two plans\' own NAVs.':'Measured from the two plans\' NAVs where the fund is in our list; otherwise the typical 0.9% a year across 115 funds.'})}
  // 2. the yearly tax-free allowance on long-term gains
  if(tax&&tax.harvest_total>0){const s=tax.harvest_total*0.125*1.04;
    out.push({key:'harvest',kind:'once',amount:s,deadline:tax.fy_end,title:`${INR(Math.round(tax.harvest_total))} of your gains fit in this year's tax-free allowance (to ${tax.fy_end.split('-').reverse().join('/')})`,
      why:`The first ₹1.25 lakh of long-term gains on shares and equity funds each year is tax-free, and the allowance cannot be carried forward. You have ${INR(Math.round(tax.ltcg_room))} of it left with ${tax.days_left} days to go.`,
      howLabel:'How the rule works',how:'A gain uses the allowance only when the units are sold. Units bought again later start from the new, higher purchase price and a new holding period. Exit loads, brokerage and STT reduce the benefit. The table takes your largest gains first; it is tax arithmetic on your own figures, not a suggestion to buy or sell.',
      rows:tax.harvest.map(h=>[sn(h.name),INR(Math.round(h.value)),INR(Math.round(h.gain)),INR(Math.round(h.tax_saved_later))]),head:['Holding','Value','Tax-free gain','Tax saved'],
      basis:'12.5% long-term capital gains tax plus 4% cess, on gains above ₹1.25 lakh a year.'})}
  // 3. losses that offset gains already booked this year
  if(tax&&tax.losses&&tax.losses.length&&(tax.gains_to_offset.short>0||tax.gains_to_offset.long_taxable>0)){
    let sg=tax.gains_to_offset.short,lg=tax.gains_to_offset.long_taxable,s=0;const used=[];
    tax.losses.forEach(l=>{let x=-l.loss;if(l.term==='short'){const a=Math.min(x,sg);sg-=a;x-=a;s+=a*0.2;const b=Math.min(x,lg);lg-=b;s+=b*0.125;if(a+b>0)used.push([sn(l.name),INR(Math.round(l.loss)),'short-term',INR(Math.round((a*0.2+b*0.125)*1.04))])}
      else{const b=Math.min(x,lg);lg-=b;s+=b*0.125;if(b>0)used.push([sn(l.name),INR(Math.round(l.loss)),'long-term',INR(Math.round(b*0.125*1.04))])}});
    if(s>0)out.push({key:'losses',kind:'once',amount:s*1.04,deadline:tax.fy_end,title:'Paper losses the rules let you set against booked gains',
      why:`You have booked taxable gains this year. Under the tax rules, a paper loss on a holding becomes a real one when it is sold, and is then set against those gains.`,
      howLabel:'How the rule works',how:'Only losses on sales made by 31 March count for this tax year. A short-term loss offsets any gain; a long-term loss offsets only long-term gains. This is tax arithmetic on your own figures, not a suggestion to sell.',
      rows:used,head:['Holding','Paper loss','Type','Tax saved'],basis:'20% on short-term and 12.5% on long-term equity gains, plus 4% cess.'})}
  // 4. borrowing at a high rate while lending at a low one
  const L=((nw&&nw.items&&nw.items.liabilities)||[]).map(x=>({...x,value:+(x.outstanding??x.value)||0})).filter(x=>x.value>0&&+x.rate>0).sort((a,b)=>b.rate-a.rate);
  const D=((nw&&nw.items&&nw.items.assets)||[]).filter(a=>['fd','rd','cash'].includes(a.type)&&+a.value>0);
  if(L.length&&D.length){const slab=(tax&&tax.slab!=null)?tax.slab:0.3;let pool=D.reduce((s,a)=>s+ +a.value,0);const earn=D.reduce((s,a)=>s+ +a.value*(+a.rate||3),0)/pool*(1-slab);let y=0;const rows=[];
    L.forEach(l=>{const use=Math.min(pool,+l.value);if(use<=0||+l.rate<=earn)return;pool-=use;const g=use*(+l.rate-earn)/100;y+=g;rows.push([l.name||(LIAB_TYPES[l.type]||'Loan'),pct(+l.rate/100,1,false),LAKH(use),INR(Math.round(g))+' a year'])});
    if(y>0)out.push({key:'debt',kind:'yearly',amount:y,title:'Pay down costly loans with low-earning deposits',
      why:`Your deposits and savings earn about ${earn.toFixed(1)}% a year after tax, while you pay more than that on borrowing. Every rupee moved from one to the other earns the difference with no risk.`,
      how:'Keep an emergency fund of about six months of expenses first. Then pay the highest-rate loan before the others, starting with any credit card balance. Check for a prepayment charge on fixed-rate loans.',
      rows,head:['Loan','Its rate','Could repay','Saving'],basis:`Deposit interest taxed at your ${Math.round(slab*100)}% slab; loan interest at the rates you entered.`})}
  // 5. funds that have trailed a plain index fund (what it has cost, not a promise)
  const lag=F.filter(f=>f.value>0&&f.y5!=null&&f.r5!=null&&f.r5<f.y5-0.01&&(!f.rolling||f.rolling.beat_share<0.5)).map(f=>({name:f.name,value:f.value,gap:f.y5-f.r5,beat:f.rolling?f.rolling.beat_share:null,yard:f.yardstick}));
  if(lag.length){const y=lag.reduce((s,x)=>s+x.value*x.gap,0);
    out.push({key:'lag',kind:'history',amount:y,title:`Review ${lag.length} fund${lag.length>1?'s':''} that trailed a plain index fund for five years`,
      why:`Over the last five years these funds returned less each year than a low-cost index fund for the same part of the market, and beat it in fewer than half of all three-year periods. On what you hold, that gap has been worth about ${INR(Math.round(y))} a year.`,
      how:'This is what the past cost, not a forecast: a fund that lagged can recover. But five years behind, most of the time, is a reason to ask what you are paying for. Compare each with its index fund on the Mutual funds page before deciding.',
      rows:lag.sort((a,b)=>b.value*b.gap-a.value*a.gap).map(x=>[sn(x.name),LAKH(x.value),pct(-x.gap,1)+' a year',x.beat==null?'–':pct(x.beat,0,false)+' of periods']),head:['Fund','You hold','Against its index fund','Beat it in'],
      basis:'Each fund\'s own NAV against a Direct index fund, both after costs.'})}
  // 6. two funds doing one job
  if(mf&&(mf.same_job||[]).length)out.push({key:'same',kind:'tidy',amount:0,title:`${mf.same_job.length} pair${mf.same_job.length>1?'s':''} of your funds do the same job`,
    why:'These funds have moved almost identically over the last year, so holding both adds paperwork and cost without spreading your risk.',
    how:'Keep the one with the lower cost and the better record against its index fund, and direct new money there. There is no need to sell the other at once if that would trigger tax.',
    rows:mf.same_job.map(p=>[sn(p.a),sn(p.b),pct(p.corr,0,false)]),head:['Fund','and','Moved together'],basis:'Daily NAV changes over the last year.'});
  return out}
async function mSave(m,nav){
  const [mf,tax,nw,funds]=await Promise.all([api('/api/me/mf').catch(()=>null),api('/api/me/tax').catch(()=>null),api('/api/me/networth').catch(()=>null),api('/api/funds').catch(()=>null)]);
  const has=(nw&&(nw.assets||(nw.items&&(nw.items.assets.length||nw.items.liabilities.length))))||(mf&&(mf.funds||[]).length);
  if(!has){m.innerHTML=mEmpty(nav);return}
  const I=saveItems(mf,tax,nw,funds),yr=I.filter(x=>x.kind==='yearly').reduce((s,x)=>s+x.amount,0),once=I.filter(x=>x.kind==='once').reduce((s,x)=>s+x.amount,0);
  const tag={yearly:'every year',once:'this tax year',history:'what it has cost',tidy:'simpler'};
  m.innerHTML=nav+`<div class="privbox">${svg('risk')}<div><b>Worked out from your own holdings, ${STATIC?'inside this browser':'on this Mac'}.</b> Each figure is arithmetic on what you hold and on published tax rules or measured fund costs. Nothing here guesses where a price will go, and none of it is advice: check anything that involves selling with your tax adviser.</div></div>
  <div class="tiles"><div class="tile"><b class="${yr?'up':''}">${INR(Math.round(yr))}</b><span>could be saved every year</span></div><div class="tile"><b class="${once?'up':''}">${INR(Math.round(once))}</b><span>tax that can be saved this year${tax?' · '+tax.days_left+' days left':''}</span></div>
    <div class="tile"><b>${I.length}</b><span>thing${I.length===1?'':'s'} found in your holdings</span></div></div>
  ${I.length?I.map((x,i)=>`<section class="panel"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>${i+1} · ${esc(x.title)}</h2>${x.amount?`<span><b class="${x.kind==='history'?'':'up'}" style="font-size:1.15rem">${INR(Math.round(x.amount))}</b> <span class="sub">${tag[x.kind]}</span></span>`:`<span class="sub">${tag[x.kind]}</span>`}</div>
    <p style="max-width:90ch">${esc(x.why)}</p>
    ${x.rows&&x.rows.length?`<div class="tw"><table><thead><tr>${x.head.map((h,j)=>`<th class="${j?'':'l'}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${x.rows.map(r=>`<tr>${r.map((c,j)=>`<td class="${j?'':'l'}"${j?'':' style="white-space:normal;max-width:260px"'}>${j?esc(c):'<b>'+esc(c)+'</b>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}
    <p class="sub" style="max-width:90ch"><b>${x.howLabel||'What to do'}:</b> ${esc(x.how)}</p><p class="note">How this is worked out: ${esc(x.basis)}</p></section>`).join('')
   :`<section class="panel"><h2>Nothing to fix</h2><p class="sub">No Regular-plan funds, no unused tax allowance worth booking, no costly loan beside idle deposits, and no fund that has trailed its index fund for five years. Check back after your next import or near the end of the tax year.</p></section>`}
  <p class="note">Not covered here: choosing between the old and new tax regime (use the <a href="#/tax">Income tax</a> calculator with your salary), insurance, and anything that depends on future returns. Stock gains already booked this year come from the figures you enter under <a href="#/money/tax">Tax</a>.</p>`}

function mEmpty(nav){return nav+`<section class="panel"><h2>Start by importing</h2><p class="sub">Upload your Zerodha holdings and your CAMS/KFintech statement on the <a href="#/money/import">Import</a> page, or add EPF, FDs, property and loans by hand. ${STATIC?'Everything stays in this browser.':'Nothing leaves this Mac.'}</p><div><button class="primary" onclick="go('money/import')">Import now</button></div></section>`}
// ---------- Money health check: planners' rules of thumb applied to the visitor's own numbers ----------
// Arithmetic on what the person entered. It ranks what to fix first; it does not pick investments.
const MHP=()=>LS.get('zosh_me_profile',{});
function moneyChecks(d,P){
  const C=d.classes||{},v=k=>+C[k]||0,out=[],fin=(d.assets||0)-v('Real estate');
  const inc=+P.income||0,exp=+P.expenses||0,emi=+P.emi||0,age=+P.age||0,L=(d.items&&d.items.liabilities)||[];
  const ask=(k,title,what)=>out.push({k,title,level:'ask',value:'–',text:`Enter ${what} below to check this.`});
  const costly=L.filter(x=>['credit_card','personal_loan'].includes(x.type)).reduce((a,x)=>a+(+x.outstanding||0),0);
  out.push({k:'debt',title:'Costly debt',level:costly>0?'bad':'good',value:costly>0?LAKH(costly):'None',
    text:costly>0?'Credit card dues and personal loans usually cost 12% to 40% a year, more than any investment reliably earns.':'No credit card dues or personal loans recorded.',
    todo:costly>0?`Clear ${LAKH(costly)} of card and personal-loan debt before investing more. Nothing else gives a return this certain.`:null});
  if(exp){const cash=v('Cash')||+P.cash||0,mths=cash/exp;
    out.push({k:'cash',title:'Emergency money',level:mths>=6?'good':mths>=3?'warn':'bad',value:mths.toFixed(1)+' months',
      text:`${LAKH(cash)} in savings and cash covers ${mths.toFixed(1)} months of your ${INR(exp)} monthly spending. Six months is the usual aim, so a job loss or hospital bill does not force you to sell investments or borrow.`,
      todo:mths<6?`Add ${LAKH(6*exp-cash)} to savings, a sweep FD or a liquid fund to reach six months of spending.`:null})}
  else ask('cash','Emergency money','your monthly expenses');
  if(P.dependants){if(inc){const need=inc*120,have=+P.term||0;
      out.push({k:'life',title:'Life cover',level:have>=need?'good':have>=need/2?'warn':'bad',value:LAKH(have),
        text:`Someone depends on your income. A common yardstick is cover of 10 times yearly income: ${LAKH(need)} for you.`,
        todo:have<need?`Take about ${LAKH(need-have)} more term cover. Plain term insurance is the cheapest way to get it.`:null})}
    else ask('life','Life cover','your monthly income')}
  if(P.health!=null&&P.health!==''){const h=+P.health||0;
    out.push({k:'health',title:'Health cover',level:h>=1000000?'good':h>=500000?'warn':'bad',value:h?LAKH(h):'None',
      text:'One hospital stay in a private hospital can cost several lakh. Cover from an employer ends with the job.',
      todo:h<500000?'Take your own family health cover of at least ₹5 lakh, ideally ₹10 lakh or more.':h<1000000?'Consider a top-up to take health cover to ₹10 lakh or more; top-ups are cheap.':null})}
  else ask('health','Health cover','your health cover (0 if none)');
  if(inc&&(emi||d.liabilities>0)){const sh=emi/inc;
    out.push({k:'emi',title:'Loan payments',level:sh<=.3?'good':sh<=.4?'warn':'bad',value:pct(sh,0,false)+' of income',
      text:`EMIs of ${INR(emi)} take ${pct(sh,0,false)} of your ${INR(inc)} monthly income. Lenders and planners treat about 30% to 40% as the ceiling.`,
      todo:sh>.4?'Bring EMIs under 40% of income: prepay the costliest loan first, and avoid new loans until then.':null})}
  else if(d.liabilities>0)ask('emi','Loan payments','your monthly income and total EMIs');
  if(inc&&exp){const r=(inc-exp-emi)/inc;
    out.push({k:'save',title:'How much you save',level:r>=.2?'good':r>=.1?'warn':'bad',value:pct(r,0,false)+' of income',
      text:`After spending and EMIs you keep ${INR(Math.max(0,inc-exp-emi))} a month. Saving 20% or more of income is the usual target.`,
      todo:r<.2?`Find ${INR(Math.ceil((.2*inc-(inc-exp-emi))/100)*100)} more a month to reach 20%. Putting the transfer on the day salary arrives works better than saving what is left.`:null})}
  else ask('save','How much you save','your monthly income and expenses');
  if(age&&fin>0){const eq=(v('Indian equity')+v('US equity')+v('Equity funds')+.5*(v('Hybrid funds')+v('Mixed')))/fin,t=Math.max(20,Math.min(80,100-age))/100,off=eq-t;
    out.push({k:'mix',title:'Shares against safer money',level:Math.abs(off)<=.15?'good':'warn',value:pct(eq,0,false)+' in shares',
      text:`${pct(eq,0,false)} of your money outside property is in shares and equity funds. A rough guide for age ${age} is about ${pct(t,0,false)} (100 minus your age), give or take 15 points. It is a starting point, not a rule: money needed within 5 years belongs in safer places whatever your age.`,
      todo:Math.abs(off)>.15?(off<0?`Your long-term money is light on shares. Moving new savings toward equity index funds would lift it from ${pct(eq,0,false)}.`:`A large part is in shares. Check that money you need within 5 years is not among it.`):null})}
  else if(fin>0)ask('mix','Shares against safer money','your age');
  const one=(d.rows||[]).filter(r=>['Indian equity','US equity','Crypto'].includes(r.class)).sort((a,b)=>b.value-a.value)[0];
  if(one&&fin>0){const sh=one.value/fin;
    out.push({k:'one',title:'Biggest single holding',level:sh>.35?'bad':sh>.2?'warn':'good',value:pct(sh,0,false),
      text:`${one.name} is ${pct(sh,0,false)} of your money outside property. One company or coin can fall far and stay down; funds spread that risk.`,
      todo:sh>.2?`Avoid adding to ${one.name}; direct new money elsewhere until it is under 20%. Selling has tax, so new money is the cheaper fix.`:null})}
  return out}
const MH_ORDER=['debt','cash','life','health','emi','save','mix','one'];
function drawMoneyHealth(d){const el=$('#mhc');if(!el)return;const P=MHP(),K=moneyChecks(d,P),done=K.filter(x=>x.level!=='ask'),ok=done.filter(x=>x.level==='good').length;
  const todo=MH_ORDER.map(k=>K.find(x=>x.k===k)).filter(x=>x&&x.todo),lab={good:'Fine',warn:'Watch',bad:'Fix',ask:'Not checked'};
  const f=(k,l,ph,h)=>`<label class="sub">${l}${h?`<span class="hint">${h}</span>`:''}<input type="number" min="0" data-mh="${k}" value="${P[k]??''}" placeholder="${ph}"></label>`;
  el.innerHTML=`<div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>Money health check</h2><span class="sub">${done.length?`<b>${ok} of ${done.length}</b> checks are fine`:'Enter a few numbers to begin'}${K.length>done.length?` · ${K.length-done.length} not checked yet`:''}</span></div>
  ${todo.length?`<div class="mhdo"><div class="eyebrow">What to do first, in this order</div><ol>${todo.map(x=>`<li><b>${esc(x.title)}.</b> ${esc(x.todo)}</li>`).join('')}</ol></div>`:done.length&&done.length===K.length?'<div class="mhdo ok"><b>Every check passes.</b> The basics are in place; the rest is choosing investments and leaving them alone.</div>':''}
  <div class="mhl">${K.map(x=>`<div class="hc lv-${x.level}"><i></i><b>${esc(x.title)}</b><span class="hv">${esc(x.value)} <em>${lab[x.level]}</em></span><span class="sub">${esc(x.text)}</span></div>`).join('')}</div>
  <details class="mhf" ${done.length<4?'open':''}><summary>Your numbers (${STATIC?'saved only in this browser':'saved only on this device'})</summary>
    <div class="form taxform">${f('age','Your age','32')}${f('income','Monthly income in hand ₹','90000','After tax and PF')}${f('expenses','Monthly spending ₹','50000','Rent, food, bills, everything except EMIs')}${f('emi','All EMIs a month ₹','0')}${(d.classes||{}).Cash?'':f('cash','Savings and cash ₹','200000','Bank balance and money you can reach in a day')}${f('term','Life (term) cover ₹','10000000')}${f('health','Health cover ₹','500000','Enter 0 if you have none')}
    <label class="sub"><input type="checkbox" data-mh="dependants" ${P.dependants?'checked':''}> Someone depends on my income</label></div></details>
  <p class="note">These are rules of thumb that financial planners commonly use, applied to the numbers you entered. They show what to look at first; they are not advice, and they do not know your whole situation.</p>`;
  el.querySelectorAll('[data-mh]').forEach(i=>i.onchange=()=>{const p=MHP();p[i.dataset.mh]=i.type==='checkbox'?i.checked:i.value;LS.set('zosh_me_profile',p);drawMoneyHealth(d)})}
// ---------- Guided setup: what is in, what is still missing, and where to get each file ----------
const MSETUP=()=>LS.get('zosh_me_setup',{});
function setupSteps(d,H){const sk=MSETUP(),P=MHP(),h=H||[];
  const mf=h.filter(x=>x.kind==='mf').length,st=h.filter(x=>x.kind!=='mf').length,A=(d.items&&d.items.assets)||[],L=(d.items&&d.items.liabilities)||[];
  return [
    {k:'funds',t:'Mutual funds',n:mf,done:mf>0,unit:'fund',go:'anyz',
     how:STATIC?'On MF Central, Kuvera, Groww or your fund platform, open Portfolio or Holdings and download it as Excel or CSV. Drop that file in "Import from any app" below.'
       :'Ask CAMS (camsonline.com → Statements → CAS) for a detailed Consolidated Account Statement. It arrives by email as a PDF within minutes; upload it under "All mutual funds" below. One statement covers every fund house.'},
    {k:'stocks',t:'Shares and ETFs',n:st,done:st>0,unit:'holding',go:'anyz',
     how:'Zerodha: Console → Portfolio → Holdings → Download. Groww: Stocks → Holdings → the download icon. Upstox, Angel One and others have the same export. Drop the file in "Import from any app" below; US shares and crypto can be added by hand.'},
    {k:'other',t:'Deposits, PF, gold and property',n:A.length,done:A.length>0,unit:'item',go:'at',
     how:'Add each under "Other assets" below with today\'s value: FDs from your bank app, EPF from the passbook on the EPFO site, PPF, NPS, gold, and any property at a price you could sell it for.'},
    {k:'loans',t:'Loans',n:L.length,done:L.length>0,unit:'loan',go:'lt',none:'I have no loans',
     how:'Add each loan under "Loans" below: what is still owed (from the lender\'s app or latest statement), the interest rate and the EMI. Include any credit card balance you carry from month to month.'},
    {k:'you',t:'Your monthly numbers',n:0,done:!!(+P.income&&+P.expenses),go:'#/money',
     how:'Income in hand, monthly spending, EMIs and insurance cover. These drive the health check and the report. Enter them under "Your numbers" on the Overview page.'}
  ].map(x=>({...x,skipped:!x.done&&!!sk[x.k]}))}
function setupPanel(d,H,full){const S=setupSteps(d,H),ok=S.filter(x=>x.done||x.skipped).length,next=S.find(x=>!x.done&&!x.skipped);
  if(!full&&ok===S.length)return '';
  return `<section class="panel setup"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>${ok===S.length?'Everything is in':'Set up your money in five steps'}</h2><span class="sub"><b>${ok} of ${S.length}</b> done</span></div>
  <div class="gbar"><i style="width:${ok/S.length*100}%"></i></div>
  <ol class="steps">${S.map((x,i)=>`<li class="${x.done?'done':x.skipped?'skip':x===next?'now':''}"><span class="sn">${x.done?'✓':i+1}</span><div><b>${esc(x.t)}</b> <span class="sub">${x.done?(x.n?`${x.n} ${x.unit}${x.n>1?'s':''} added`:'entered'):x.skipped?'skipped':''}</span>
    ${x===next||(full&&!x.done&&!x.skipped)?`<p class="sub">${esc(x.how)}</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="${x===next?'primary':''} small" data-sgo="${x.go}">${x.k==='you'?'Enter my numbers':'Add now'}</button><button class="small ghost" data-sskip="${x.k}">${esc(x.none||'Skip, I have none')}</button></div>`:''}
    ${x.skipped?`<button class="small ghost" data-sskip="${x.k}">Undo</button>`:''}</div></li>`).join('')}</ol>
  ${ok===S.length?`<div class="row"><button class="primary" onclick="go('money/report')">See your money report</button></div>`:`<p class="note">You can stop at any step; the report works with whatever is in. ${STATIC?'Files are read inside this browser and nothing is uploaded.':'Files are read on this Mac and never leave it.'} A PAN alone cannot fetch a portfolio, which is why these files are needed.</p>`}</section>`}
function bindSetup(sub){document.querySelectorAll('[data-sskip]').forEach(b=>b.onclick=()=>{const o=MSETUP();o[b.dataset.sskip]=!o[b.dataset.sskip];LS.set('zosh_me_setup',o);moneyView(sub)});
  document.querySelectorAll('[data-sgo]').forEach(b=>b.onclick=()=>{const g=b.dataset.sgo;if(g[0]==='#'){go(g.slice(2));return}
    const jump=()=>{const e=document.getElementById(g)||document.getElementById('f_cas');if(e){(e.closest('.panel')||e).scrollIntoView({behavior:'smooth',block:'start'});if(e.focus)setTimeout(()=>e.focus(),400)}};
    if(sub==='import')jump();else{go('money/import');setTimeout(jump,900)}})}
// ---------- X-ray: look through each fund to the companies inside it ----------
// A fund's value is split across its published holdings and added to shares held directly.
const coKey=n=>String(n||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,' ').replace(/\b(the|ltd|limited|co|company|corp|corporation|inc|plc)\b/g,' ').replace(/\s+/g,' ').trim();
function xrayCalc(H,FH){const F=(FH&&FH.funds)||{},REG=(FH&&FH.regular)||{},co={},sectorOf={},kinds={E:0,D:0,O:0},covered=[],missed=[];let direct=0;
  Object.values(F).forEach(f=>f.h.forEach(([n,s])=>{if(s&&s!=='Unspecified')sectorOf[coKey(n)]=s}));
  const add=(name,sector,val,src,fund)=>{const k=coKey(name);if(!k)return;const c=co[k]||(co[k]={name,sector:sector||sectorOf[k]||'',value:0,direct:0,funds:{}});c.value+=val;if(src==='direct'){c.direct+=val;c.name=name}else c.funds[fund]=(c.funds[fund]||0)+val;if(!c.sector&&sector)c.sector=sector};
  H.forEach(h=>{if(!(h.value>0))return;
    if(h.kind==='mf'||/\.MF$/.test(h.ticker)){const code=String(h.ticker).split('.')[0],f=F[code]||F[REG[code]];
      if(!f){missed.push({name:sn(h.name||h.display),value:h.value});return}
      const tot=f.h.reduce((a,x)=>a+x[2],0)||100,fn=sn(h.name||f.name);covered.push({name:fn,value:h.value,as_of:f.as_of,code:F[code]?code:REG[code],n:f.h.filter(x=>x[3]==='E'&&x[0]!=='Smaller holdings').length});
      f.h.forEach(([n,s,p,k])=>{const v=h.value*p/tot;kinds[k]+=v;if(k==='E'&&n!=='Smaller holdings')add(n,s,v,'fund',fn);else if(k==='E')add('Smaller holdings inside funds','',v,'fund',fn)})}
    else if(['IN','US','CA'].includes(h.market)||/\.(NS|BO|TO)$/.test(h.ticker)){direct+=h.value;kinds.E+=h.value;add(h.name&&h.name!==h.ticker?h.name:h.display,'',h.value,'direct')}});
  const rows=Object.values(co).sort((a,b)=>b.value-a.value),eq=rows.reduce((a,c)=>a+c.value,0),total=kinds.E+kinds.D+kinds.O;
  rows.forEach(c=>{c.share=eq?c.value/eq:0;c.nf=Object.keys(c.funds).length});
  const sec={};rows.forEach(c=>{const s=c.sector||'Not classified';sec[s]=(sec[s]||0)+c.value});
  // how alike two funds are: the part of each that sits in the same companies
  const pairs=[],seen={};covered.forEach(c=>seen[c.code]=c);const U=Object.values(seen);
  for(let i=0;i<U.length;i++)for(let j=i+1;j<U.length;j++){const A=F[U[i].code].h,B=F[U[j].code].h,mb={};B.forEach(x=>{if(x[3]==='E')mb[coKey(x[0])]=x[2]});
    let ov=0;A.forEach(x=>{if(x[3]==='E'&&x[0]!=='Smaller holdings'&&mb[coKey(x[0])])ov+=Math.min(x[2],mb[coKey(x[0])])});pairs.push({a:U[i].name,b:U[j].name,overlap:ov/100})}
  return {rows,eq,total,kinds,direct,sectors:sec,covered,missed,pairs:pairs.sort((a,b)=>b.overlap-a.overlap),real:rows.filter(c=>!/^Smaller holdings/.test(c.name))}}
let XALL=false;
async function mXray(m,nav){
  const [hd,FH]=await Promise.all([api('/api/me/holdings').catch(()=>({holdings:[]})),api('/api/fund_holdings').catch(()=>null)]);
  const H=hd.holdings||[];if(!H.length){m.innerHTML=mEmpty(nav);return}
  if(!FH||!Object.keys(FH.funds||{}).length){m.innerHTML=nav+'<section class="panel"><h2>Fund portfolios are not loaded yet</h2><p class="sub">What each fund holds is collected a few funds at a time with the daily refresh. Check again after the next one.</p></section>';return}
  const X=xrayCalc(H,FH),R=X.real,top10=R.slice(0,10).reduce((a,c)=>a+c.share,0),big=R[0],both=R.filter(c=>c.direct>0&&c.nf>0),lim=XALL?R.length:25;
  const dates=[...new Set(X.covered.map(c=>c.as_of).filter(Boolean))].sort(),close=X.pairs.filter(p=>p.overlap>=.4);
  m.innerHTML=nav+`<p class="sub" style="max-width:86ch;margin:0">Each fund's value is split across the companies it holds and added to the shares you hold directly. It shows where your money really is, which the list of fund names does not.</p>
  <div class="tiles">
    <div class="tile"><b>${LAKH(X.total)}</b><span>looked through: ${X.covered.length} fund${X.covered.length===1?'':'s'}${X.direct?' and your direct shares':''}</span></div>
    <div class="tile"><b>${R.length}</b><span>companies you own a part of</span></div>
    <div class="tile"><b>${pct(top10,0,false)}</b><span>of your shares money is in the 10 largest</span></div>
    <div class="tile"><b class="${big&&big.share>.1?'down':''}">${big?pct(big.share,1,false):'–'}</b><span>${big?'in '+esc(big.name)+', your largest':'largest company'}</span></div></div>
  ${X.missed.length?`<p class="note">Not looked through (no published portfolio in our list of ${Object.keys(FH.funds).length} funds): ${X.missed.map(f=>esc(f.name)+' '+LAKH(f.value)).join(', ')}. They are left out of every figure on this page.</p>`:''}
  <section class="panel"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>Companies you really own</h2><span class="sub">share of ${LAKH(X.eq)} in shares</span></div>
    <div class="tw"><table><thead><tr><th class="l">Company</th><th>Your money in it</th><th>Share</th><th>Held directly</th><th>Through funds</th></tr></thead><tbody>
    ${R.slice(0,lim).map(c=>`<tr><td class="l"><b>${esc(c.name)}</b><div class="sub">${esc(c.sector||'')}</div></td><td>${INR(Math.round(c.value))}</td><td><div class="xb"><i style="width:${Math.max(2,c.share/(big.share||1)*100)}%"></i></div>${pct(c.share,1,false)}</td><td>${c.direct?INR(Math.round(c.direct)):'–'}</td><td>${c.nf?INR(Math.round(c.value-c.direct))+`<div class="sub" title="${esc(Object.keys(c.funds).join(', '))}">${c.nf} fund${c.nf>1?'s':''}</div>`:'–'}</td></tr>`).join('')}
    </tbody></table></div>${R.length>25?`<div class="row"><button class="small" id="xall">${XALL?'Show the 25 largest':'Show all '+R.length}</button></div>`:''}
    ${both.length?`<p class="note">You hold ${both.slice(0,5).map(c=>esc(c.name)).join(', ')}${both.length>5?' and '+(both.length-5)+' more':''} both directly and inside your funds, so your real stake is larger than the direct holding suggests.</p>`:''}</section>
  <div class="grid"><section class="panel"><h2>By sector</h2>${shareBars(X.sectors,X.eq)}<p class="note">Sectors as the fund houses classify them. A third or more in one sector means one policy change or one bad year hits much of your money at once.</p></section>
    <section class="panel"><h2>What is inside, by type</h2>${shareBars({'Shares':X.kinds.E,'Bonds and deposits':X.kinds.D,'Cash and other':X.kinds.O},X.total)}<p class="note">Funds hold some bonds and cash as well as shares, so less of your money is in the market than the fund values suggest.</p></section></div>
  ${X.pairs.length?`<section class="panel"><h2>Funds that hold the same shares</h2><span class="sub">the part of two funds that sits in the same companies in the same amounts</span>
    <div class="tw"><table><thead><tr><th class="l">Fund</th><th class="l">And fund</th><th>Same holdings</th></tr></thead><tbody>${X.pairs.slice(0,8).map(p=>`<tr><td class="l">${esc(p.a)}</td><td class="l">${esc(p.b)}</td><td class="${p.overlap>=.4?'down':''}"><b>${pct(p.overlap,0,false)}</b></td></tr>`).join('')}</tbody></table></div>
    <p class="note">${close.length?`${close.length} pair${close.length>1?'s':''} above 40%: two such funds give little more spread than one, while you pay two sets of fees.`:'No pair is above 40%, so each fund adds companies the others do not hold.'}</p></section>`:''}
  <p class="note">${esc(FH.source||'')} Portfolios dated ${dates.length?esc(dates[0])+(dates.length>1?' to '+esc(dates[dates.length-1]):''):'–'}; funds change their holdings every month, so this is a recent picture, not today's. Company names are matched by name, and a few may be counted separately under different spellings. It describes what you hold; it is not advice.</p>`;
  if($('#xall'))$('#xall').onclick=()=>{XALL=!XALL;moneyView('xray')}}
// ---------- Monthly report: one page that pulls the other tabs together ----------
async function mReport(m,nav){
  const [d,hd,mf,tax,funds]=await Promise.all([api('/api/me/networth'),api('/api/me/holdings').catch(()=>({holdings:[]})),api('/api/me/mf').catch(()=>null),api('/api/me/tax').catch(()=>null),api('/api/funds').catch(()=>null)]);
  const H=hd.holdings||[];
  if(!d.assets&&!d.items.assets.length&&!d.items.liabilities.length){m.innerHTML=nav+setupPanel(d,H,true);bindSetup('report');return}
  const S=d.snapshots||[],cur=S[S.length-1],prev=S.length>1?S[S.length-2]:null,ch=prev?d.net_worth-prev.net_worth:null;
  const mon=new Date().toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const P=H.filter(h=>h.avg_price&&h.pnl!=null),inv=P.reduce((a,h)=>a+(h.value-h.pnl),0),pnl=P.reduce((a,h)=>a+h.pnl,0);
  const byp=P.slice().sort((a,b)=>b.pnl_pct-a.pnl_pct),few=byp.length<6,best=few?byp:byp.slice(0,3),worst=few?[]:byp.slice(-3).reverse();
  const hrow=h=>`<tr class="click" onclick="${link(h.ticker)}"><td class="l"><b>${esc(h.kind==='mf'?sn(h.name||h.display):h.display)}</b></td><td>${INR(h.value)}</td><td class="${cls(h.pnl)}">${INR(h.pnl)}</td><td class="${cls(h.pnl_pct)}">${pct(h.pnl_pct)}</td></tr>`;
  const htab=(rows,t)=>rows.length?`<div>${t?`<h3 class="tgh" style="margin-bottom:6px">${t}</h3>`:''}<div class="tw"><table><thead><tr><th class="l">Holding</th><th>Value</th><th>Gain or loss</th><th>Since you bought</th></tr></thead><tbody>${rows.map(hrow).join('')}</tbody></table></div></div>`:'';
  const I=saveItems(mf,tax,d,funds),yr=I.filter(x=>x.kind==='yearly').reduce((a,x)=>a+x.amount,0),once=I.filter(x=>x.kind==='once').reduce((a,x)=>a+x.amount,0);
  const K=moneyChecks(d,MHP()),done=K.filter(x=>x.level!=='ask'),okc=done.filter(x=>x.level==='good').length,todo=MH_ORDER.map(k=>K.find(x=>x.k===k)).filter(x=>x&&x.todo);
  const G=d.goals||[],miss=setupSteps(d,H).filter(x=>!x.done&&!x.skipped);
  m.innerHTML=nav+`<div class="row noprint" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><span class="sub">${esc(mon)} · figures at the latest prices saved${cur?' · saved '+esc(cur.date||cur.month):''}</span><button onclick="window.print()">Print or save as PDF</button></div>
  ${miss.length?`<p class="note noprint">Not included yet: ${miss.map(x=>esc(x.t.toLowerCase())).join(', ')}. <a href="#/money/import">Finish setting up</a> for a complete report.</p>`:''}
  <div class="tiles">
    <div class="tile"><b>${LAKH(d.net_worth)}</b><span>net worth</span></div>
    <div class="tile"><b class="${ch==null?'':cls(ch)}">${ch==null?'–':(ch>=0?'+':'')+LAKH(ch)}</b><span>${prev?'change since '+esc(prev.month):'change appears from next month'}</span></div>
    <div class="tile"><b>${LAKH(d.assets)}</b><span>everything you own</span></div>
    <div class="tile"><b class="${d.liabilities?'down':''}">${LAKH(d.liabilities)}</b><span>loans still owed</span></div></div>
  <div class="grid"><section class="panel"><h2>Where it sits</h2>${shareBars(d.classes,d.assets)}</section>
    <section class="panel"><h2>Your investments</h2>${P.length?`<div class="tiles"><div class="tile"><b>${LAKH(inv)}</b><span>you put in</span></div><div class="tile"><b>${LAKH(inv+pnl)}</b><span>worth now</span></div><div class="tile"><b class="${cls(pnl)}">${(pnl>=0?'+':'')+LAKH(pnl)}</b><span>${pct(inv?pnl/inv:0)} overall</span></div></div>
      <p class="note">Counts the ${P.length} holding${P.length>1?'s':''} with a buy price. It is the total gain since you bought, not this month's, and not a yearly rate.</p>`:'<div class="empty">Add a buy price to your holdings to see what you put in against what it is worth.</div>'}</section></div>
  ${P.length?`<section class="panel"><h2>${few?'Your holdings, best to worst':'What did best and worst'}</h2><div class="grid">${htab(best,few?'':'Furthest ahead')}${htab(worst,'Furthest behind')}</div><p class="note">A holding that is behind is not a reason to sell, and one that is ahead is not a reason to buy more. <a href="#/money/holdings">All holdings</a></p></section>`:''}
  <section class="panel"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>Money you can stop losing</h2><a class="noprint" href="#/money/save">How each is worked out</a></div>
    ${I.length?`<div class="tiles">${yr?`<div class="tile"><b class="up">${INR(Math.round(yr))}</b><span>a year, every year</span></div>`:''}${once?`<div class="tile"><b class="up">${INR(Math.round(once))}</b><span>once, by acting before the deadline</span></div>`:''}</div>
      <ol class="rlist">${I.slice().sort((a,b)=>b.amount-a.amount).slice(0,5).map(x=>`<li><b>${esc(x.title)}</b> <span class="sub">${INR(Math.round(x.amount))}${x.kind==='yearly'?' a year':x.kind==='once'?' once':' a year so far'}</span></li>`).join('')}</ol>`
     :'<div class="empty">Nothing found from what is in so far: no Regular-plan funds, unused tax allowance or costly loans against idle deposits.</div>'}</section>
  <section class="panel"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>Health check</h2><span class="sub">${done.length?`<b>${okc} of ${done.length}</b> checks are fine`:''}${K.length>done.length?` · ${K.length-done.length} not checked`:''}</span></div>
    <div class="hcs">${K.map(x=>`<span class="hc1 lv-${x.level}"><i></i>${esc(x.title)}${x.level==='ask'?'':' · '+esc(x.value)}</span>`).join('')}</div>
    ${todo.length?`<ol class="rlist">${todo.map(x=>`<li><b>${esc(x.title)}.</b> ${esc(x.todo)}</li>`).join('')}</ol>`:done.length===K.length?'<p><b>Every check passes.</b></p>':''}
    ${K.length>done.length?'<p class="note noprint">Enter your monthly numbers on the <a href="#/money">Overview</a> page to run the remaining checks.</p>':''}</section>
  ${G.length?`<section class="panel"><h2>Goals</h2>${G.map(goalRow).join('')}</section>`:''}
  <p class="note">Worked out in ${STATIC?'this browser':'this app'} from what you entered and the latest saved prices. It describes where things stand; it is not advice. © ${new Date().getFullYear()} ZOSH.</p>`}
async function mOverview(m,nav){
  const d=await api('/api/me/networth');
  if(!d.assets&&!d.items.assets.length&&!d.items.liabilities.length){m.innerHTML=nav+setupPanel(d,[],true)+'<section class="panel" id="mhc"></section>';drawMoneyHealth(d);bindSetup('overview');return}
  const S=d.snapshots||[],G=d.goals||[],HH=(await api('/api/me/holdings').catch(()=>({holdings:[]}))).holdings||[];
  m.innerHTML=nav+setupPanel(d,HH,false)+`<div class="tiles">
    <div class="tile"><b>${LAKH(d.net_worth)}</b><span>net worth</span></div>
    <div class="tile"><b>${LAKH(d.assets)}</b><span>everything you own</span></div>
    <div class="tile"><b class="${d.liabilities?'down':''}">${LAKH(d.liabilities)}</b><span>loans still owed</span></div>
    <div class="tile"><b>${LAKH(d.market_value)}</b><span>stocks and funds at today's prices</span></div></div>
  <section class="panel" id="mhc"></section>
  <div class="grid">
    <section class="panel"><h2>Where it sits</h2>${shareBars(d.classes,d.assets)}<p class="note">Stocks, ETFs and funds are valued at the latest close; everything else at the value you entered. <a href="#/money/mix">Compare this with a split you choose</a>.</p></section>
    <section class="panel"><h2>Net worth over time</h2>${S.length>1?'<div class="chart" style="height:220px"><canvas id="cNW"></canvas></div>':`<div class="empty">One point saved (${esc(S[0]?.month||'this month')}). A new point is saved each month, so the trend appears from next month.</div>`}</section></div>
  <section class="panel"><div class="row" style="justify-content:space-between"><h2>Goals</h2><a href="#/money/goals">Edit goals</a></div>${G.length?G.map(goalRow).join(''):'<div class="empty">No goals yet. <a href="#/money/goals">Add one</a> (house, child education, retirement…).</div>'}</section>
  ${(d.missing_prices||[]).length?`<p class="note">No price yet for: ${d.missing_prices.map(esc).join(', ')}. Run "Check my holdings" on the Holdings page.</p>`:''}`;
  drawMoneyHealth(d);bindSetup('overview');
  if(S.length>1&&window.Chart){const ac=css('--accent'),ln=css('--line');Chart.defaults.color=css('--muted');
    charts.push(new Chart($('#cNW'),{type:'line',data:{labels:S.map(x=>x.month),datasets:[{label:'Net worth',data:S.map(x=>x.net_worth),borderColor:ac,borderWidth:2,pointRadius:3,tension:0}]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>LAKH(c.parsed.y)}}},scales:{x:{grid:{display:false}},y:{grid:{color:ln},ticks:{callback:v=>LAKH(v)}}}}}))}
}
function goalRow(g){const p=Math.min(1,g.projected/(g.target_future||1));
  return `<div class="goal"><div class="row" style="justify-content:space-between"><b>${esc(g.name)}</b><span class="${g.on_track?'up':'down'}">${g.on_track?'On track':'Short by '+LAKH(g.gap)}</span></div>
  <div class="gbar"><i style="width:${p*100}%"></i></div>
  <div class="sub">Needs ${LAKH(g.target_future)} by ${esc(g.date)} (${LAKH(g.target)} today + ${pct(g.infl_used,0,false)} inflation a year). At ${pct(g.ret_used,0,false)} a year, ${LAKH(g.pv)} now + ${INR(g.monthly||0)}/month reaches ${LAKH(g.projected)} (${LAKH(g.scenarios.worse)} if returns are 3 points lower).${g.on_track?'':` To get there: about <b>${INR(g.needed_monthly)}/month</b>.`}</div></div>`}
async function mHoldings(m,nav){
  const d=await api('/api/me/holdings');const H=d.holdings||[];
  if(!H.length){m.innerHTML=mEmpty(nav);return}
  const tot=d.total||1,CO=d.concentration||{},R=d.risk||{},nf=H.filter(h=>(h.flags||[]).some(f=>f.severity==='high')).length;
  const top=H.slice().sort((a,b)=>b.weight-a.weight).slice(0,3).reduce((s,h)=>s+h.weight,0);
  const sig=h=>h.signal?`<span class="kind ${h.signal.action==='BUY'||h.signal.action==='bullish'?'trigger':'forming'}">${esc(h.signal.action||'')}</span> ${esc(h.signal.pattern)} <span class="sub">${esc(h.signal.grade||'')}</span>`:(h.forming||[]).length?`<span class="sub">forming: ${h.forming.map(f=>esc(f.pattern)).join(', ')}</span>`:h.analysed?'<span class="sub">no signal</span>':'<span class="sub">not checked</span>';
  const fl=h=>(h.flags||[]).map(f=>`<div class="flag ${f.severity}" title="${esc(f.text||'')}">${f.severity==='high'?'⚠':'•'} ${esc(f.flag)}${f.date?` <span class="sub">${esc(f.date)}</span>`:''}</div>`).join('');
  m.innerHTML=nav+`<div class="row">${STATIC?'':'<button class="primary" id="mchk">Check my holdings</button>'}<span class="sub" id="mmsg">${STATIC?'Prices come from the site\'s daily refresh; fund NAVs from AMFI. The NSE filings check runs in the desktop app.':`Updates prices, studies every stock you hold with the pattern engine, and checks NSE surveillance lists and filings. ${d.flags_checked?'Last checked '+esc(d.flags_checked)+'.':'Not checked yet.'}`}</span></div>
  <div class="tiles">
    <div class="tile"><b>${LAKH(d.total)}</b><span>${H.length} holdings at today's prices</span></div>
    <div class="tile"><b>${pct(top,0,false)}</b><span>in your 3 largest holdings</span></div>
    <div class="tile"><b>${CO.effective_n?num(CO.effective_n,1):'–'}</b><span>effective number of holdings</span></div>
    <div class="tile"><b class="${nf?'down':''}">${nf}</b><span>with a serious warning sign</span></div>
    <div class="tile"><b>${R.vol_annual!=null?pct(R.vol_annual,0,false):'–'}</b><span>yearly swings of the whole mix</span></div>
    <div class="tile"><b class="down">${R.max_drawdown!=null?pct(R.max_drawdown,0):'–'}</b><span>worst fall of this mix in 3 years</span></div></div>
  <div class="grid"><section class="panel"><h2>By sector / type</h2>${shareBars(d.sectors,tot)}<p class="note">Sectors come from your Zerodha file. A third or more in one sector is a concentration risk: one policy change or one bad quarter hits most of your money at once.</p></section>
  <section class="panel"><h2>What to look at first</h2>${hlist(H)}</section></div>
  <section class="panel"><h2>Every holding</h2><div class="tw"><table class="htab"><thead><tr><th class="l">Holding</th><th>Qty · avg</th><th>Last</th><th>Value</th><th>P&L</th><th>Weight</th>${STATIC?'':'<th class="l">Pattern read today</th>'}<th class="l">Warning signs</th></tr></thead><tbody>
  ${H.map(h=>`<tr><td class="l"><a href="#/s/${encodeURIComponent(h.ticker)}"><b>${esc(h.display)}</b></a><div class="sub">${esc(h.kind==='mf'?'Mutual fund':h.name&&h.name!==h.display?h.name:'')}${h.source?` · ${esc(h.source)}`:''}</div>${rrChip(h.rr)}</td><td>${num(h.qty,h.qty%1?3:0)}<div class="sub">${h.avg_price?'@ '+h.currency+num(h.avg_price):''}</div></td><td>${h.currency}${num(h.last)}</td><td>${INR(h.value)}</td><td class="${cls(h.pnl)}">${h.avg_price?INR(h.pnl)+'<div class="sub">'+pct(h.pnl_pct)+'</div>':'–'}</td><td>${pct(h.weight,1,false)}</td>${STATIC?'':`<td class="l">${sig(h)}</td>`}<td class="l">${fl(h)||'<span class="sub">none found</span>'}</td></tr>`).join('')}
  </tbody></table></div><p class="note">${STATIC?'Warning signs':'Pattern reads and warning signs'} describe the past and public filings; they are prompts to look closer, not advice. "Effective number" = how many equal-sized holdings would give the same spread.</p></section>
  ${(d.missing||[]).length?`<p class="note">No price data for: ${d.missing.map(esc).join(', ')}.</p>`:''}`;
  if($('#mchk'))$('#mchk').onclick=async()=>{const r=await api('/api/me/check',{method:'POST'});if(!r.started){$('#mmsg').textContent=r.message;return}$('#mchk').disabled=true;watchJob(()=>moneyView('holdings'));$('#mmsg').textContent='Working… you can leave this page.'}
}
function hlist(H){const L=[];
  H.filter(h=>(h.flags||[]).some(f=>f.severity==='high')).forEach(h=>L.push(`<li><b>${esc(h.display)}</b>: ${h.flags.filter(f=>f.severity==='high').map(f=>esc(f.flag)).join('; ')}</li>`));
  H.filter(h=>h.weight>0.15).forEach(h=>L.push(`<li><b>${esc(h.display)}</b> is ${pct(h.weight,0,false)} of everything here.</li>`));
  H.filter(h=>h.pnl_pct!=null&&h.pnl_pct<-0.4).forEach(h=>L.push(`<li><b>${esc(h.display)}</b> is down ${pct(-h.pnl_pct,0,false)} from your buy price. Would you buy it today at this price?</li>`));
  H.filter(h=>h.rr&&h.rr.risk==='High'&&h.rr.reward==='Low').forEach(h=>L.push(`<li><b>${esc(h.display)}</b>: bigger swings with lower past returns than most of its peers.</li>`));
  return L.length?`<ul class="tight">${L.slice(0,10).join('')}</ul>`:'<div class="empty">Nothing stands out. Run "Check my holdings" for the filings check.</div>'}
// ---------- My money: My dividends ----------
// What the visitor's own shares paid over the last 12 months, and the tax on it. Past payments only: nothing here guesses the next one.
// DIVI-BEGIN
const DIVI=(()=>{
// Rules for tax year 2026-27. TDS: Income-tax Act 2025 s.393(1), 10% once one company's dividends to an individual pass 10,000 in a
// tax year. No deduction against dividends from 1 April 2026: s.93(2) as replaced by the Finance Act 2026. Foreign: India's tax
// treaties with the US and Canada, article 10, cap the tax held back from an individual at 25%.
const YEAR='2026-27',TDS=.10,TDS_FROM=10000,CESS=.04,ABROAD=.25;
const mkt=t=>/\.(NS|BO)$/.test(t)?'IN':/\.TO$/.test(t)?'CA':'US';
const isShare=t=>!/\.MF$|-USD$|^\^|=/.test(t);
const isTrust=n=>/\bREIT\b|\bInvIT\b|real estate investment trust|infrastructure (investment )?trust|infra(structure)? investment trust/i.test(n||'');
const yearAgo=d=>`${+d.slice(0,4)-1}${d.slice(4).replace('02-29','02-28')}`;
const fyStart=d=>`${+d.slice(0,4)-(d.slice(5)<'04-01'?1:0)}-04-01`;
const fyName=d=>{const y=+fyStart(d).slice(0,4);return `${y}-${String(y+1).slice(2)}`};
// one line per share: the same share from two files is added up, and its cost is known only if every part has a buy price
function merge(H){const M={};H.filter(h=>isShare(h.ticker)&&+h.qty>0).forEach(h=>{const x=M[h.ticker]=M[h.ticker]||{ticker:h.ticker,display:h.display,name:h.name,qty:0,cost:0};
  x.qty+=+h.qty;x.cost=x.cost==null||!(+h.avg_price>0)?null:x.cost+h.avg_price*h.qty});return Object.values(M)}
// items: {ticker,display,name,qty,cost,pays:[[ex-date,per share]],last,dy,from}. cost and payments are in the share's own currency.
// from = the day it was bought, if the visitor gave one: a share bought on or after the ex-date does not get that payment.
function calc(items,{asof,fx={},slab=.3}){const start=yearAgo(asof),fy=fyStart(asof),months=[];
  for(let y=+start.slice(0,4),m=+start.slice(5,7);;m===12?(y++,m=1):m++){const k=`${y}-${String(m).padStart(2,'0')}`;if(k>asof.slice(0,7))break;months.push({m:k,inr:0})}
  if(new Date(Date.parse(start+'T00:00Z')+864e5).toISOString().slice(0,7)>months[0].m)months.shift();   // the window opens the day after `start`
  const pays=[],rows=items.map(i=>{const mk=mkt(i.ticker),rate=mk==='IN'?1:fx[mk]||null,all=(i.pays||[]).filter(p=>p[0]>start&&p[0]<=asof),got=all.filter(p=>!i.from||i.from<p[0]);
    const per=got.reduce((s,p)=>s+p[1],0),amt=per*i.qty,inr=rate==null?null:amt*rate,sum=all.reduce((s,p)=>s+p[1],0);
    // only the latest payments are published; when the published yearly total is higher than what is listed, say so
    const short=(i.pays||[]).length>=8&&i.pays[0][0]>start&&i.dy*i.last-sum>sum*.005;
    if(rate!=null)got.forEach(([d,a])=>{const v=a*i.qty*rate;pays.push({date:d,ticker:i.ticker,display:i.display,mk,per:a,qty:i.qty,inr:v,trust:isTrust(i.name)});const b=months.find(x=>x.m===d.slice(0,7));if(b)b.inr+=v});
    const year=rate==null?0:got.filter(p=>p[0]>=fy).reduce((s,p)=>s+p[1]*i.qty*rate,0);
    return {...i,mk,n:got.length,skipped:all.length-got.length,per,amt,inr,short,trust:isTrust(i.name),cost_inr:i.cost==null||rate==null?null:i.cost*rate,value_inr:i.last&&rate!=null?i.last*i.qty*rate:null,
      onCost:i.cost>0?amt/i.cost:null,onPrice:i.last>0?per/i.last:null,year}});
  // TDS looks at everything one company paid in the tax year, whichever exchange the share is listed on
  const firm=t=>t.replace(/\.(NS|BO)$/,''),byFirm={};rows.filter(r=>r.mk==='IN'&&!r.trust).forEach(r=>byFirm[firm(r.ticker)]=(byFirm[firm(r.ticker)]||0)+r.year);
  rows.forEach(r=>r.tds=r.mk==='IN'&&!r.trust?(byFirm[firm(r.ticker)]>TDS_FROM?r.year*TDS:0):null);
  rows.sort((a,b)=>(b.inr||0)-(a.inr||0));pays.sort((a,b)=>b.date.localeCompare(a.date)||b.inr-a.inr);
  const add=(L,f)=>L.reduce((s,x)=>s+(f(x)||0),0),known=rows.filter(r=>r.cost_inr>0),priced=rows.filter(r=>r.value_inr>0);
  const t=slab*(1+CESS),ind=add(rows.filter(r=>r.mk==='IN'&&!r.trust),r=>r.year),abroad=add(rows.filter(r=>r.mk!=='IN'),r=>r.year),tds=add(rows,r=>r.tds),held=abroad*ABROAD,credit=Math.min(held,abroad*t);
  return {asof,start,fy,fyName:fyName(asof),rows,pays,months,total:add(rows,r=>r.inr),payers:rows.filter(r=>r.n).length,
    onCost:known.length?add(known,r=>r.inr)/add(known,r=>r.cost_inr):null,noCost:rows.length-known.length,onPrice:priced.length?add(priced,r=>r.inr)/add(priced,r=>r.value_inr):null,
    year:add(rows,r=>r.year),trusts:add(rows.filter(r=>r.trust&&r.mk==='IN'),r=>r.year),tax:{ind,abroad,due:(ind+abroad)*t,tds,held,credit,left:(ind+abroad)*t-tds-credit}}}
return {YEAR,TDS,TDS_FROM,isShare,isTrust,merge,calc,fyName}})();
// DIVI-END
async function mDividends(m,nav){
  const [hd,tx,F]=await Promise.all([api('/api/me/holdings'),api('/api/me/tax').catch(()=>({})),api('/api/fx').catch(()=>null)]);
  const H=DIVI.merge(hd.holdings||[]),lost=(hd.missing||[]).filter(t=>DIVI.isShare(String(t)));
  if(!(hd.holdings||[]).length&&!lost.length){m.innerHTML=mEmpty(nav);return}
  if(!H.length){m.innerHTML=nav+`<section class="panel"><h2>No shares here yet</h2><p class="sub">This page adds up the dividends on shares. ${lost.length?`There is no price or dividend record for ${lost.map(esc).join(', ')}.`:'You have only funds or coins saved.'} <a href="#/money/import">Add shares</a>.</p></section>`;return}
  const none=[];
  for(let i=0;i<H.length;i+=6)await Promise.all(H.slice(i,i+6).map(async h=>{let r=null;
    try{r=STATIC?(await priceOf(h.ticker))?.rep:await api('/api/analyze?symbol='+encodeURIComponent(h.ticker))}catch(e){}
    if(!r||!r.summary){none.push(h.ticker);return}
    const s=r.summary;Object.assign(h,{name:r.name||h.name,pays:s.dividends||[],dy:s.div_yield||0,last:s.last_close,date:s.last_date})}));
  const items=H.filter(h=>h.date);
  if(!items.length){m.innerHTML=nav+`<section class="panel"><h2>No dividend record for your shares</h2><p class="sub">ZOSH does not have prices and dividends for ${none.map(esc).join(', ')} yet.</p></section>`;return}
  const from=meLoad().div_from||{};items.forEach(h=>h.from=from[h.ticker]||null);
  const asof=items.map(h=>h.date).sort().at(-1),fx={US:F?.usd_inr||hd.usd_inr||null,CA:F?.rates?.CAD||hd.cad_inr||null};
  const slab=+((tx.settings||{}).slab??30),D=DIVI.calc(items,{asof,fx,slab:slab/100}),T=D.tax,top=Math.max(...D.months.map(x=>x.inr),1);
  const mon=k=>new Date(k+'-15T12:00').toLocaleDateString('en-IN',{month:'short',year:'2-digit'}),day=d=>new Date(d+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  const cur={IN:'₹',US:'$',CA:'C$'},qty=q=>num(q,q%1?3:0),short=D.rows.filter(r=>r.short),line=(l,v,b)=>`<tr><td class="l">${b?`<b>${l}</b>`:l}</td><td>${b?`<b>${v}</b>`:v}</td></tr>`;
  const noFx=D.rows.filter(r=>r.inr==null);
  m.innerHTML=nav+`<div class="tiles">
    <div class="tile"><b>${INR(D.total)}</b><span>paid on your shares in the 12 months to ${day(D.asof)}, before tax</span></div>
    <div class="tile"><b>${D.onCost==null?'–':pct(D.onCost,1,false)}</b><span>${D.onCost==null?'on what you paid: add buy prices to see it':'of what you paid for the shares'+(D.noCost?` (${D.noCost} without a buy price left out)`:'')}</span></div>
    <div class="tile"><b>${pct(D.onPrice,1,false)}</b><span>of what they are worth today</span></div>
    <div class="tile"><b>${INR(D.year)}</b><span>so far in tax year ${esc(D.fyName)}</span></div>
    <div class="tile"><b>${D.payers}</b><span>of ${D.rows.length} share${D.rows.length===1?'':'s'} paid something</span></div></div>
  <section class="panel"><h2>Month by month</h2>${D.total?`<div class="dvc">${D.months.map(x=>`<div title="${esc(mon(x.m))}: ${INR(x.inr)}"><b>${x.inr?(x.inr>=1e5?LAKH(x.inr):INR(x.inr)):''}</b><i style="height:${x.inr?Math.max(2,x.inr/top*72):0}%"></i><span>${esc(mon(x.m))}</span></div>`).join('')}</div>`:'<div class="empty">None of these shares paid a dividend in the last 12 months.</div>'}
    <p class="note">Placed by ex-dividend date, the day by which you had to own the share already. The money usually reaches your bank some days or weeks later.</p></section>
  <section class="panel"><h2>Company by company</h2><div class="tw"><table><thead><tr><th class="l">Share</th><th>Paid to you</th><th>Per share</th><th>You hold</th><th>Of your cost</th><th>Tax year ${esc(D.fyName)}</th><th>TDS likely cut</th><th class="l">Bought on</th></tr></thead><tbody>
  ${D.rows.map(r=>`<tr><td class="l"><a href="#/s/${encodeURIComponent(r.ticker)}"><b>${esc(r.display)}</b></a>${r.trust?'<div class="sub">trust payout</div>':''}</td><td><b>${r.inr==null?cur[r.mk]+num(r.amt):INR(r.inr)}</b></td><td>${r.n?cur[r.mk]+num(r.per):'–'}<div class="sub">${r.n?`${r.n} payment${r.n===1?'':'s'}`:r.skipped?'before you bought':'nothing paid'}${r.short?' listed':''}</div></td><td>${qty(r.qty)}</td><td>${r.onCost==null?'–':pct(r.onCost,1,false)}<div class="sub">${pct(r.onPrice,1,false)} of today's price</div></td><td>${r.inr==null?'–':INR(r.year)}</td><td>${r.tds==null?'–':INR(r.tds)}</td><td class="l"><input type="date" data-dvf="${esc(r.ticker)}" aria-label="Day you bought ${esc(r.display)}" max="${esc(today())}" value="${esc(r.from||'')}"></td></tr>`).join('')}
  </tbody></table></div>
  <p class="note">This assumes you held today's number of shares for the whole 12 months. If you bought a share during the year, enter the day under Bought on, and payments from before it are left out. Shares you have sold are not counted. Past payments say nothing certain about the next one.</p>
  ${short.length?`<p class="note"><b>Too low for ${short.map(r=>esc(r.display)).join(', ')}:</b> ${short.length===1?'it pays':'they pay'} often, and only the latest 8 payments are listed so far.</p>`:''}
  ${none.length||lost.length?`<p class="note">Not counted, no dividend record here: ${[...none,...lost].map(esc).join(', ')}.</p>`:''}${noFx.length?`<p class="note">Not in the totals, no exchange rate today: ${noFx.map(r=>esc(r.display)).join(', ')}.</p>`:''}</section>
  <div class="grid"><section class="panel"><h2>Tax on this year's dividends so far</h2>
    <div class="form"><label class="sub">Your tax slab<select id="dvs">${[0,5,10,15,20,25,30].map(x=>`<option value="${x}" ${slab===x?'selected':''}>${x}%</option>`).join('')}</select></label></div>
    <div class="tw"><table><tbody>${line('From Indian companies',INR(T.ind))}${T.abroad?line('From foreign companies',INR(T.abroad)):''}${line(`Tax at ${slab}% plus 4% cess`,INR(T.due))}${line('TDS companies have likely cut',INR(T.tds))}${T.abroad?line('Credit for tax likely held back abroad',INR(T.credit)):''}${T.left<-.5?line('You could claim back',INR(-T.left),1):line('Still to pay',INR(T.left),1)}</tbody></table></div>
    <p class="note">An estimate for ${day(D.fy)} to ${day(D.asof)}, using the rules for tax year ${DIVI.YEAR}. Surcharge on very high incomes is not included. If the tax rebate already brings your tax to zero, choose 0%.</p>${D.trusts?`<p class="note">${INR(D.trusts)} from REITs or InvITs is left out: each payout is part interest, part dividend and part repayment, taxed differently. The trust sends you the split.</p>`:''}</section>
  <section class="panel"><h2>How dividends are taxed</h2><ul class="tight">
    <li>Dividends are added to your income and taxed at your slab rate.</li>
    <li>An Indian company cuts 10% TDS once its dividends to you pass ₹10,000 in a tax year (1 April to 31 March). Each company is counted on its own. Without a valid PAN it can cut 20%.</li>
    <li>TDS is not an extra tax. It counts towards your total when you file, and any excess comes back.</li>
    <li>If your tax for the year will be nil, Form 121 (which replaced 15G and 15H) asks the company not to cut TDS.</li>
    <li>From 1 April 2026, interest on money borrowed to buy the shares can no longer be deducted from dividends.</li>
    ${T.abroad?'<li>The US and Canada can hold back up to 25% from an individual in India under their tax treaties. You can claim it against your Indian tax on the same income, not beyond it.</li>':''}</ul>
    <p class="note">The exact TDS is in your Form 26AS and AIS on the income tax site. Final dividends count in the year they are declared and interim ones when they are made available, so a payment near 31 March can fall in the other year. A guide, not tax advice.</p></section></div>
  ${D.pays.length?`<section class="panel"><details class="mhf"><summary>Every payment (${D.pays.length})</summary><div class="tw"><table><thead><tr><th class="l">Ex-dividend date</th><th class="l">Share</th><th>Per share</th><th>Shares</th><th>Paid to you</th></tr></thead><tbody>${D.pays.map(p=>`<tr><td class="l">${day(p.date)}</td><td class="l">${esc(p.display)}</td><td>${cur[p.mk]}${num(p.per)}</td><td>${qty(p.qty)}</td><td>${INR(p.inr)}</td></tr>`).join('')}</tbody></table></div></details></section>`:''}
  <p class="note">Dividends from Yahoo Finance, adjusted for later splits and bonuses, and not checked against each company's own notice. ${D.rows.some(r=>r.mk!=='IN')?'Foreign dividends are turned into rupees at today\'s rate, not the rate on the day; your tax return uses an official rate. ':''}Mutual fund payouts are not included.</p>`;
  m.querySelectorAll('[data-dvf]').forEach(x=>x.onchange=()=>{const d=meLoad(),f={...d.div_from};if(x.value)f[x.dataset.dvf]=x.value;else delete f[x.dataset.dvf];d.div_from=f;meSave(d);moneyView('dividends')});
  $('#dvs').onchange=async e=>{await post('/api/me/tax',{...(tx.settings||{}),slab:e.target.value});moneyView('dividends')}}
async function mFunds(m,nav){
  const d=await api('/api/me/mf');const F=d.funds||[];
  if(!F.length){m.innerHTML=nav+`<section class="panel"><h2>No mutual funds yet</h2><p class="sub">Import your CAMS/KFintech statement (it lists every fund and every purchase, so the app can work out your real return).</p><div><button class="primary" onclick="go('money/import')">Import statement</button></div></section>`;return}
  const yr=(f,k)=>`<td class="${cls(f['r'+k]!=null&&f['y'+k]!=null?f['r'+k]-f['y'+k]:null)}">${pct(f['r'+k])}<div class="sub">${f['y'+k]!=null?'index '+pct(f['y'+k]):''}</div></td>`;
  const heat=d.correlation?`<div class="tw"><table class="heat"><thead><tr><th></th>${d.correlation.names.map((n,i)=>`<th title="${esc(n)}">${i+1}</th>`).join('')}</tr></thead><tbody>${d.correlation.matrix.map((row,i)=>`<tr><th class="l">${i+1}. ${esc(sn(d.correlation.names[i]).slice(0,34))}</th>${row.map((v,j)=>`<td style="background:color-mix(in srgb, var(--accent) ${v==null||i===j?0:Math.max(0,(v-0.5)*200)}%, transparent)">${i===j?'':v==null?'–':v.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
  m.innerHTML=nav+`<div class="tiles">
    <div class="tile"><b>${LAKH(d.total)}</b><span>${F.length} funds</span></div>
    <div class="tile"><b class="${cls(d.xirr)}">${d.xirr!=null?pct(d.xirr):'–'}</b><span>your yearly return (XIRR) across all funds</span></div>
    <div class="tile"><b class="${d.regular_count?'down':''}">${d.regular_count}</b><span>Regular-plan funds (paying commission)</span></div>
    <div class="tile"><b class="${(d.same_job||[]).length?'down':''}">${(d.same_job||[]).length}</b><span>pairs doing the same job</span></div></div>
  <section class="panel"><h2>Each fund vs a plain index fund</h2><div class="tw"><table><thead><tr><th class="l">Fund</th><th>Value</th><th>Your XIRR</th><th>1 yr</th><th>3 yr / yr</th><th>5 yr / yr</th><th>Beat index in 3-yr periods</th></tr></thead><tbody>
  ${F.map(f=>`<tr><td class="l"><a href="#/s/${encodeURIComponent(f.ticker)}"><b>${esc(sn(f.name))}</b></a><div class="sub">${esc(f.category)} · ${esc(f.plan)}${f.yardstick?' · vs '+esc(f.yardstick.replace(/ \(.*\)$/,'')):''}</div></td><td>${INR(f.value)}<div class="sub">${pct(f.weight,0,false)}</div></td><td class="${cls(f.xirr)}">${f.xirr!=null?pct(f.xirr):'–'}${f.invested?`<div class="sub">put in ${LAKH(f.invested)}</div>`:''}</td>${yr(f,1)}${yr(f,3)}${yr(f,5)}<td>${f.rolling?`<b class="${f.rolling.beat_share>=0.5?'up':'down'}">${pct(f.rolling.beat_share,0,false)}</b><div class="sub">median ${pct(f.rolling.median_gap)}/yr</div>`:'–'}</td></tr>${f.flags.length?`<tr class="flagrow"><td colspan="7" class="l">${f.flags.map(x=>`<span class="flag medium">⚠ ${esc(x)}</span>`).join('')}</td></tr>`:''}`).join('')}
  </tbody></table></div><p class="note">The yardstick is a low-cost index fund for the same part of the market, so the comparison is after its (small) costs too. Index, hybrid, gold and debt funds have no yardstick here. "Beat index in 3-yr periods": of every 3-year stretch since the fund began, how often it did better.</p></section>
  <div class="grid"><section class="panel"><h2>By category</h2>${shareBars(Object.fromEntries(Object.entries(d.by_category).map(([k,v])=>[k,v*d.total])),d.total)}</section>
  <section class="panel"><h2>Funds doing the same job</h2>${(d.same_job||[]).length?`<ul class="tight">${d.same_job.map(p=>`<li><b>${esc(sn(p.a))}</b> and <b>${esc(sn(p.b))}</b> moved together ${pct(p.corr,0,false)} of the way over the last year.</li>`).join('')}</ul><p class="note">Two funds that move this closely give little extra spread; keeping one is usually enough.</p>`:'<div class="empty">No pair moves almost identically. Good spread.</div>'}</section></div>
  ${heat?`<section class="panel"><h2>How your funds move together</h2>${heat}<p class="note">1.00 = always move together; below 0.7 = they behave differently. Based on daily NAV changes over the last year.</p></section>`:''}`;
}
async function mGoals(m,nav){
  const d=await api('/api/me/networth');const G=d.goals||[],cl=Object.keys(d.classes||{});
  m.innerHTML=nav+`<section class="panel"><h2>Your goals</h2>${G.length?G.map(g=>goalRow(g)+`<div class="row" style="margin:-4px 0 10px"><button class="small" data-gx="${esc(g.id)}">Remove</button></div>`).join(''):'<div class="empty">No goals yet.</div>'}</section>
  <section class="panel"><h2>Add a goal</h2><div class="form">
    <label class="sub">Name <input id="gn" placeholder="House down payment"></label>
    <label class="sub">Amount in today's ₹ <input id="gt" type="number" placeholder="2500000"></label>
    <label class="sub">By <input id="gd" type="date"></label>
    <label class="sub">Saved so far ₹ <input id="gs" type="number" placeholder="0"></label>
    <label class="sub">Or use the value of <select id="gl"><option value="">— nothing —</option>${cl.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
    <label class="sub">Monthly investment ₹ <input id="gm" type="number" placeholder="10000"></label>
    <label class="sub">Assumed return % a year <input id="gr" type="number" step="0.5" value="10"></label>
    <label class="sub">Inflation % a year <input id="gi" type="number" step="0.5" value="6"></label>
    <button class="primary" id="gadd">Add goal</button><span class="sub" id="gmsg"></span></div>
    <p class="note">Equity has returned roughly 10–12% a year over long periods in India, with years far below; debt 6–7%. The goal tile also shows the result if returns are 3 points lower.</p></section>`;
  $('#gadd').onclick=async()=>{try{await post('/api/me/goal',{name:$('#gn').value,target:$('#gt').value,date:$('#gd').value,saved:$('#gs').value,link:$('#gl').value,monthly:$('#gm').value,return:$('#gr').value,inflation:$('#gi').value});moneyView('goals')}catch(e){$('#gmsg').textContent=e.message}};
  document.querySelectorAll('[data-gx]').forEach(b=>b.onclick=async()=>{await post('/api/me/goal',{action:'remove',id:b.dataset.gx});moneyView('goals')});
}
// ---------- Trade journal: the visitor's own trades, kept in this browser with the rest of My money ----------
// JR-BEGIN
const JR=(()=>{
// a trade: {id, s: symbol, seg, dir: 1 bought first | -1 sold first, q, in, inDay, out, outDay, fee: typed charges or null, tag, note, src}
const SEGS=['delivery','intraday','futures','options'],isDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d));
const closed=t=>t.out!=null&&!!t.outDay;
function check(t){const pos=x=>typeof x==='number'&&isFinite(x)&&x>0;if(!t||!t.s)return 'Enter what you traded.';if(!SEGS.includes(t.seg)||(t.dir!==1&&t.dir!==-1))return 'Choose what kind of trade it was.';
  if(!pos(t.q)||!pos(t.in))return 'Enter a quantity and a first price above zero.';if(!isDay(t.inDay))return 'Enter the date of the first order.';
  if((t.out==null)!==!t.outDay)return 'To close the trade, enter both the second price and its date. Leave both empty while it is open.';
  if(t.out!=null&&(!(typeof t.out==='number'&&isFinite(t.out))||t.out<0||(t.out===0&&t.seg!=='options')))return 'Enter the second price. Only an option can end at zero.';
  if(t.outDay&&!isDay(t.outDay))return 'Enter a valid closing date.';if(t.outDay&&t.outDay<t.inDay)return 'The closing date is before the first order.';
  if(t.seg==='delivery'&&t.dir===-1)return 'Shares held overnight must be bought first. Choose intraday, futures or options if you sold first.';if(t.seg==='intraday'&&t.outDay&&t.outDay!==t.inDay)return 'An intraday trade opens and closes on the same day.';
  if(t.fee!=null&&!(typeof t.fee==='number'&&t.fee>=0))return 'Charges cannot be negative.';return ''}
function result(t,b,TRD){if(!closed(t))return null;const buy=t.dir===1?t.in:t.out,sell=t.dir===1?t.out:t.in,x=TRD.trade(t.seg,buy,sell,t.q,b),fee=t.fee??x.charges;return {gross:x.gross,fee,net:x.gross-fee,stt:Math.min(x.buy.stt+x.sell.stt,fee)}}
function stats(L,b,TRD){const R=L.filter(closed).map(t=>({t,...result(t,b,TRD)})).sort((x,y)=>x.t.outDay.localeCompare(y.t.outDay)||x.t.inDay.localeCompare(y.t.inDay)),sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),w=R.filter(x=>x.net>0),l=R.filter(x=>x.net<=0),gain=sum(w,x=>x.net),loss=-sum(l,x=>x.net);
  let cum=0,top=0,dd=0,run=0,worst=0;const path=[];R.forEach(x=>{cum+=x.net;top=Math.max(top,cum);dd=Math.min(dd,cum-top);run=x.net<=0?run+1:0;worst=Math.max(worst,run);const p=path[path.length-1];if(p&&p[0]===x.t.outDay)p[1]=cum;else path.push([x.t.outDay,cum])});
  const by=f=>{const g={};R.forEach(x=>{const k=f(x.t);(g[k]=g[k]||[]).push(x)});return Object.entries(g).map(([k,a])=>({k,n:a.length,net:sum(a,x=>x.net),fee:sum(a,x=>x.fee),win:a.filter(x=>x.net>0).length/a.length,avg:sum(a,x=>x.net)/a.length})).sort((p,q)=>q.net-p.net)};
  return {n:R.length,open:L.length-R.length,net:cum,gross:sum(R,x=>x.gross),fee:sum(R,x=>x.fee),win:R.length?w.length/R.length:null,avgWin:w.length?gain/w.length:null,avgLoss:l.length?-loss/l.length:null,each:R.length?cum/R.length:null,ratio:loss>0?gain/loss:null,dd,streak:worst,path,bySeg:by(t=>t.seg),byTag:by(t=>t.tag||'')}}
const fy=d=>{const y=+d.slice(0,4)-(+d.slice(5,7)<4?1:0);return `${y}-${String(y+1).slice(2)}`};
// held for more than 12 months: sold after the same date a year later
const long=t=>t.outDay>`${+t.inDay.slice(0,4)+1}${t.inDay.slice(4)}`;
// The heads an Indian return uses. F&O and intraday turnover is the sum of every gain and loss with the minus signs
// dropped (ICAI guidance note on tax audit). STT cannot be deducted from capital gains, so it is added back there.
function tax(L,b,TRD){const Y={};L.filter(closed).forEach(t=>{const r=result(t,b,TRD),k=fy(t.outDay),o=Y[k]=Y[k]||{fy:k,st:0,lt:0,intra:0,intraTurn:0,fo:0,foTurn:0};
    if(t.seg==='delivery')o[long(t)?'lt':'st']+=r.net+r.stt;else if(t.seg==='intraday'){o.intra+=r.net;o.intraTurn+=Math.abs(r.gross)}else{o.fo+=r.net;o.foTurn+=Math.abs(r.gross)}});
  return Object.values(Y).sort((a,b)=>b.fy.localeCompare(a.fy))}
// Pairs a broker's list of buys and sells into trades. fills: {s, day, time, buy: true|false, q, p, kind: 'eq'|'futures'|'options'}
// Shares bought and sold on one day are intraday first; what is left is matched oldest first, as is every F&O fill.
function pair(fills){const out=[],lost=[],by={},r=x=>+x.toFixed(4),add=(f,seg,dir,q,a,b)=>out.push({s:f.s,seg,dir,q:r(q),in:r(a.p),inDay:a.day,out:b?r(b.p):null,outDay:b?b.day:'',fee:null,tag:'',note:'',src:'file'});
  fills.slice().sort((a,b)=>a.day.localeCompare(b.day)||String(a.time||'').localeCompare(String(b.time||''))).forEach(f=>(by[f.kind+'|'+f.s]=by[f.kind+'|'+f.s]||[]).push(f));
  for(const F of Object.values(by)){let Q=[];const one=F[0];
    // part-fills of one order in a row count as one
    const M=[];F.forEach(f=>{const l=M[M.length-1];if(l&&l.day===f.day&&l.buy===f.buy){l.p=(l.p*l.q+f.p*f.q)/(l.q+f.q);l.q+=f.q}else M.push({...f})});
    if(one.kind==='eq'){const days={};M.forEach(f=>{const d=days[f.day]=days[f.day]||{day:f.day,B:[0,0],S:[0,0]},x=f.buy?d.B:d.S;x[0]+=f.q;x[1]+=f.q*f.p});
      for(const d of Object.values(days)){const b=d.B[0]?{day:d.day,q:d.B[0],p:d.B[1]/d.B[0]}:null,s=d.S[0]?{day:d.day,q:d.S[0],p:d.S[1]/d.S[0]}:null;
        // shares already held are sold first only if nothing was bought that day
        if(b&&s){const q=Math.min(b.q,s.q);add(one,'intraday',1,q,b,s);b.q-=q;s.q-=q}
        if(b&&b.q>1e-9)Q.push(b);if(s)while(s.q>1e-9){const h=Q[0];if(!h){lost.push({s:one.s,day:s.day,q:r(s.q)});break}const q=Math.min(h.q,s.q);add(one,'delivery',1,q,h,s);h.q-=q;s.q-=q;if(h.q<=1e-9)Q.shift()}}
      Q.forEach(h=>add(one,'delivery',1,h.q,h,null))}
    else{M.forEach(f=>{while(f.q>1e-9&&Q.length&&Q[0].buy!==f.buy){const h=Q[0],q=Math.min(h.q,f.q);add(one,one.kind,h.buy?1:-1,q,h,f);h.q-=q;f.q-=q;if(h.q<=1e-9)Q.shift()}if(f.q>1e-9)Q.push(f)});Q.forEach(h=>add(one,one.kind,h.buy?1:-1,h.q,h,null))}}
  return {trades:out.sort((a,b)=>a.inDay.localeCompare(b.inDay)),lost}}
return {check,closed,result,stats,tax,pair,fy};
})();
// JR-END
const JRKEY=t=>[t.s,t.seg,t.dir,t.q,t.in,t.inDay].join('|');
// "2026-04-07", "07-04-2026", "7 Apr 2026", or an Excel day number
function jrDay(x){if(typeof x==='number'&&x>20000&&x<80000)return new Date(Math.round((x-25569)*864e5)).toISOString().slice(0,10);const s=String(x??'').trim();let m=/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s);if(m)return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  m=/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/.exec(s);if(m)return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;m=/^(\d{1,2})[- ]([A-Za-z]{3})[a-z]*[- ,]+(\d{4})/.exec(s);if(m){const i='janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase());if(i>=0&&i%3===0)return `${m[3]}-${String(i/3+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`}return ''}
async function jrRead(files){const fills=[],seen=new Set();let bad=0;
  for(const f of files){const rows=await readAnyTable(f),t=[['symbol','type','quantity'],['symbol','type','qty'],['symbol','side','q'],['symbol','buy sell','q'],['instrument','type','q'],['scrip','type','q']].map(k=>findHeader(rows,k)).find(Boolean);
    if(!t)throw new Error(`${f.name}: could not find columns for symbol, buy or sell, quantity, price and date. Use the tradebook your broker offers as CSV or Excel.`);
    const H=t.head,c=(...n)=>colOf(H,...n),at={s:c('symbol','trading symbol','tradingsymbol','instrument','scrip'),side:c('trade type','buy sell','transaction type','order type','side','type'),q:c('quantity','qty'),p:c('price','average price','avg price','trade price'),v:c('value','amount'),d:c('trade date','execution date and time','execution date','order date','date'),tm:c('order execution time','trade time','execution time','time'),seg:c('segment'),id:c('trade id','trade no','trade number')};
    if(at.d<0||(at.p<0&&at.v<0))throw new Error(`${f.name}: the date or the price column is missing.`);
    for(const r of t.body){const s=String(r[at.s]??'').trim().toUpperCase(),side=String(r[at.side]??'').trim().toLowerCase(),q=Math.abs(numv(r[at.q])||0),p=at.p>=0?numv(r[at.p]):(numv(r[at.v])||0)/q,day=jrDay(r[at.d]);if(!s&&!q)continue;
      if(!s||!/^(b|s|buy|sell|bought|sold)$/.test(side)||!(q>0)||!(p>=0)||!day){bad++;continue}
      const id=at.id>=0?String(r[at.id]??'').trim():'';if(id){const k=[id,s,day].join('|');if(seen.has(k))continue;seen.add(k)}
      const fo=/fo|f&o|deriv|nfo|bfo/i.test(at.seg>=0?String(r[at.seg]??''):'')||/\d(CE|PE)$|\dFUT$|[A-Z]FUT$/.test(s);
      fills.push({s,day,time:at.tm>=0?String(r[at.tm]??''):'',buy:side[0]==='b',q,p,kind:!fo?'eq':/(CE|PE)$/.test(s)?'options':'futures'})}}
  if(!fills.length)throw new Error('No trades found in that file.');return {...JR.pair(fills),n:fills.length,bad}}
async function mJournal(m,nav){
  const all=()=>{const d=meLoad();return {d,L:(Array.isArray(d.journal)?d.journal:[]).filter(t=>!JR.check(t)),B:{max:20,pct:.1,dp:20,...(d.journal_fees||{})}}},put=L=>meSave({...meLoad(),journal:L});
  const {L,B}=all(),S=JR.stats(L,B,TRD),Y=JR.tax(L,B,TRD),rs=v=>`<span class="${cls(v)}">${RS(v)}</span>`,segName=k=>TRD.RATES[k].name,O=L.slice().sort((a,b)=>(JR.closed(a)-JR.closed(b))||(b.outDay||b.inDay).localeCompare(a.outDay||a.inDay)),tags=[...new Set(L.map(t=>t.tag).filter(Boolean))];
  const group=(t,h,G,name)=>`<section class="panel"><h2>${t}</h2><div class="tw"><table><thead><tr><th class="l">${h}</th><th>Trades</th><th>Made money</th><th>Average result</th><th>Charges</th><th>Total</th></tr></thead><tbody>${G.map(g=>`<tr><td class="l">${esc(name(g.k))}</td><td>${g.n}</td><td>${pct(g.win,0,false)}</td><td>${rs(g.avg)}</td><td>${RS(g.fee)}</td><td><b>${rs(g.net)}</b></td></tr>`).join('')}</tbody></table></div></section>`;
  m.innerHTML=nav+(S.n?`<section class="panel"><div class="tiles"><div class="tile"><b class="${cls(S.net)}">${RS(S.net)}</b><span>result after charges, ${S.n} closed trade${S.n===1?'':'s'}</span></div><div class="tile"><b class="down">${RS(S.fee)}</b><span>charges${S.gross>0?` (${pct(S.fee/S.gross,0,false)} of the profit before them)`:''}</span></div>
      <div class="tile"><b>${pct(S.win,0,false)}</b><span>of trades made money</span></div><div class="tile"><b class="up">${RS(S.avgWin)}</b><span>average gain</span></div><div class="tile"><b class="down">${RS(S.avgLoss)}</b><span>average loss</span></div>
      <div class="tile"><b class="${cls(S.each)}">${RS(S.each)}</b><span>average result of a trade</span></div><div class="tile"><b>${S.ratio==null?'–':'₹'+num(S.ratio,2)}</b><span>gained for each ₹1 lost</span></div><div class="tile"><b class="down">${RS(S.dd)}</b><span>biggest fall from your best total</span></div><div class="tile"><b>${S.streak}</b><span>losing trades in a row, at worst</span></div></div>
      ${S.path.length>1?'<div class="chart" style="height:240px;margin-top:12px"><canvas id="jrC" role="img" aria-label="Your total result after charges over time"></canvas></div>':''}${S.n<30?`<p class="note">With ${S.n} trade${S.n===1?'':'s'}, these figures can change a lot by chance. They mean more after 30 or so.</p>`:''}</section>`:'')
  +`<section class="panel"><h2 id="jrH">Add a trade</h2><form id="jrF" class="form taxform" autocomplete="off">
    <label class="sub">What you traded<input name="s" type="text" placeholder="TCS or NIFTY 24000 CE" maxlength="60"></label><label class="sub">Kind<select name="seg">${TRD_SEG.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label>
    <label class="sub">First order<select name="dir"><option value="1">Bought</option><option value="-1">Sold</option></select></label><label class="sub">Quantity<span class="hint">For futures and options: lots × lot size</span><input name="q" type="number" step="any"></label>
    <label class="sub">First price ₹<input name="in" type="number" step="any"></label><label class="sub">First date<input name="inDay" type="date"></label><label class="sub">Closing price ₹<span class="hint">Empty while it is open</span><input name="out" type="number" step="any"></label><label class="sub">Closing date<input name="outDay" type="date"></label>
    <label class="sub">Charges ₹<span class="hint">Empty: worked out for you</span><input name="fee" type="number" step="any"></label><label class="sub">Why you took it<span class="hint">A short label, to compare reasons later</span><input name="tag" type="text" list="jrT" maxlength="30" placeholder="Results, breakout, news…"></label><datalist id="jrT">${tags.map(t=>`<option value="${esc(t)}">`).join('')}</datalist><label class="sub">Note to yourself<input name="note" type="text" maxlength="300"></label>
    <div class="row"><button class="primary" id="jrA">Save trade</button><button type="button" id="jrN" hidden>Cancel</button></div></form><p class="sub" id="jrM" role="status"></p></section>
  <section class="panel"><h2>Load your broker's tradebook</h2><p class="sub" style="max-width:85ch">Choose the tradebook as CSV or Excel. In Zerodha: Console, Reports, Tradebook. Buys and sells are paired for you, oldest first. Pick all your files together: loading again replaces what was loaded before, and keeps the trades you typed.</p>
    <div class="row"><label class="btnlike"><input type="file" id="jrU" accept=".csv,.xlsx,.xls" multiple hidden>Choose files</label><span class="sub" id="jrUM" role="status">Read in this browser, never uploaded.</span></div></section>`
  +(L.length?`<section class="panel"><div class="row" style="justify-content:space-between"><h2>Your trades</h2><button type="button" id="jrD">Download (CSV)</button></div><div class="tw"><table><thead><tr><th class="l">Trade</th><th>Quantity</th><th>First price</th><th>Closing price</th><th>Charges</th><th>Result</th><th class="l">Why</th><th></th></tr></thead><tbody>${O.slice(0,JR_ALL?1e9:50).map(t=>{const r=JR.result(t,B,TRD);return `<tr><td class="l"><b>${esc(t.s)}</b><div class="sub">${segName(t.seg)} · ${t.dir===1?'bought':'sold'} first · ${esc(t.inDay)}${t.outDay&&t.outDay!==t.inDay?' to '+esc(t.outDay):''}</div></td><td>${num(t.q,t.q%1?2:0)}</td><td>₹${num(t.in)}</td><td>${t.out==null?'<span class="sub">open</span>':'₹'+num(t.out)}</td><td>${r?RS(r.fee):'–'}</td><td>${r?`<b>${rs(r.net)}</b>`:'–'}</td><td class="l">${esc(t.tag||'')}${t.note?`<div class="sub">${esc(t.note)}</div>`:''}</td><td><button type="button" class="small" data-je="${esc(t.id)}">${t.out==null?'Close or edit':'Edit'}</button> <button type="button" class="small" data-jx="${esc(t.id)}">Remove</button></td></tr>`}).join('')}</tbody></table></div>${O.length>50&&!JR_ALL?`<div class="row" style="margin-top:10px"><button type="button" id="jrAll">Show all ${O.length}</button></div>`:''}</section>`:'')
  +(S.n?group('By reason','Why you took it',S.byTag,k=>k||'No reason written')+group('By kind','Kind',S.bySeg,segName)
    +`<section class="panel"><h2>For your tax return</h2><div class="tw"><table><thead><tr><th class="l" data-g="">Financial year</th><th data-g="">Shares, up to 12 months</th><th data-g="">Shares, over 12 months</th><th data-g="">Intraday result</th><th data-g="">Intraday turnover</th><th data-g="">F&O result</th><th data-g="">F&O turnover</th></tr></thead><tbody>${Y.map(y=>`<tr><td class="l">${y.fy}</td><td>${rs(y.st)}</td><td>${rs(y.lt)}</td><td>${rs(y.intra)}</td><td>${RS(y.intraTurn)}</td><td>${rs(y.fo)}</td><td>${RS(y.foTurn)}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Gains on delivery shares are capital gains, intraday is speculative business income, and F&amp;O is other business income. Turnover adds up every gain and loss as a positive number, which is how it is counted when checking whether a tax audit is needed. STT is not taken off the share gains, because the law does not allow it. Your broker's tax report and your CA have the final word. Work out tax on share gains in <a href="#/taxtools?t=cg">Capital gains</a>.</p></section>`:'')
  +`<section class="panel"><h2>Your broker's charges</h2><form id="jrB" class="form taxform"><label class="sub">Brokerage per order, the most ₹<input name="max" type="number" step="any" min="0" value="${esc(B.max)}"></label><label class="sub">Brokerage % of the order<span class="hint">0 for a flat fee</span><input name="pct" type="number" step="any" min="0" value="${esc(B.pct)}"></label><label class="sub">DP fee on selling shares ₹<input name="dp" type="number" step="any" min="0" value="${esc(B.dp)}"></label><button class="primary">Save</button></form>
    <p class="note">Used wherever you left Charges empty. Taxes and exchange fees use today's rates for every date, so older trades are approximate. Your trades are saved only in this browser; <a href="#/money/import">download a backup</a> to keep a copy.</p></section>`;
  const F=$('#jrF'),fld=k=>F.querySelector(`[name="${k}"]`),msg=t=>{$('#jrM').textContent=t},again=()=>{kill();return moneyView('journal')};let editing=null;
  if(!F||!fld('inDay'))return;
  F.onsubmit=async e=>{e.preventDefault();const n=k=>fld(k).value===''?null:+fld(k).value,old=editing?L.find(x=>x.id===editing):null,t={id:editing||uid(),s:fld('s').value.trim(),seg:fld('seg').value,dir:+fld('dir').value,q:n('q'),in:n('in'),inDay:fld('inDay').value,out:n('out'),outDay:fld('outDay').value,fee:n('fee'),tag:fld('tag').value.trim(),note:fld('note').value.trim(),src:old&&old.src||'typed'},bad=JR.check(t);
    if(bad){msg(bad);return}try{put([...L.filter(x=>x.id!==t.id),t]);await again()}catch(x){msg(x.message)}};
  const reset=()=>{editing=null;F.reset();$('#jrH').textContent='Add a trade';$('#jrN').hidden=true;msg('')};$('#jrN').onclick=reset;
  m.querySelectorAll('[data-je]').forEach(b=>b.onclick=()=>{const t=L.find(x=>x.id===b.dataset.je);if(!t)return;editing=t.id;['s','seg','dir','q','in','inDay','out','outDay','fee','tag','note'].forEach(k=>{fld(k).value=t[k]??''});$('#jrH').textContent='Edit the trade';$('#jrN').hidden=false;msg('');F.scrollIntoView({block:'center'});fld(t.out==null?'out':'s').focus()});
  m.querySelectorAll('[data-jx]').forEach(b=>b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Click again';return}put(L.filter(x=>x.id!==b.dataset.jx));await again()});
  $('#jrB').onsubmit=async e=>{e.preventDefault();const f={};['max','pct','dp'].forEach(k=>{f[k]=Math.max(0,+$('#jrB').querySelector(`[name="${k}"]`).value||0)});meSave({...meLoad(),journal_fees:f});await again()};
  $('#jrU').onchange=async e=>{const u=$('#jrUM');u.textContent='Reading…';try{const r=await jrRead([...e.target.files]),old=new Map(L.filter(t=>t.src==='file').map(t=>[JRKEY(t),t])),T=r.trades.map(t=>{const o=old.get(JRKEY(t));return {...t,id:uid(),...(o?{tag:o.tag,note:o.note,fee:o.fee}:{})}});put([...L.filter(t=>t.src!=='file'),...T]);await again();
      const o=T.filter(t=>t.out==null).length;$('#jrUM').textContent=`Loaded ${r.n} orders as ${T.length} trades${o?`, ${o} still open`:''}. ${r.lost.length?`${r.lost.length} sale${r.lost.length===1?' was':'s were'} left out because the purchase is not in the file (${[...new Set(r.lost.map(x=>x.s))].slice(0,4).join(', ')}). Add the earlier files too. `:''}${r.bad?`${r.bad} rows could not be read. `:''}${o?'If an open option has expired, close it at its final value, or 0.':''}`}catch(x){u.textContent=x.message}e.target.value=''};
  if($('#jrAll'))$('#jrAll').onclick=()=>{JR_ALL=true;again()};
  if($('#jrD'))$('#jrD').onclick=()=>{const q=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s)&&isNaN(+s))s="'"+s;return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s},rows=[['Traded','Kind','First order','Quantity','First price','First date','Closing price','Closing date','Charges','Result after charges','Why','Note'],...O.map(t=>{const r=JR.result(t,B,TRD);return [t.s,segName(t.seg),t.dir===1?'Bought':'Sold',t.q,t.in,t.inDay,t.out,t.outDay,r?r.fee.toFixed(2):'',r?r.net.toFixed(2):'',t.tag,t.note]})],a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv'}));a.download=`zosh-trades-${today()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  if($('#jrC')&&window.Chart){const c=lwcColors();charts.push(new Chart($('#jrC'),{type:'line',data:{labels:S.path.map(p=>p[0]),datasets:[{label:'Total after charges',data:S.path.map(p=>p[1]),borderColor:c.ac,borderWidth:2,pointRadius:S.path.length<40?2:0,fill:{target:'origin',above:c.up+'22',below:c.dn+'22'}}]},options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false},tooltip:{callbacks:{label:t=>RS(t.parsed.y)}}},scales:{x:{ticks:{maxTicksLimit:8},grid:{display:false}},y:{ticks:{callback:q=>LAKH(q)},grid:{color:c.ln}}}}}))}
}
let JR_ALL=false;
async function mImport(m,nav){
  const d=await api('/api/me/networth'),A=d.items.assets,L=d.items.liabilities,AT=d.asset_types,LT=d.liability_types;
  const h=await api('/api/me/holdings').catch(()=>({holdings:[],imports:[]}));
  const bySrc={};(h.imports||[]).forEach(x=>bySrc[x.source]=x.rows);
  const box=(kind,title,help,extra='')=>`<section class="panel"><h2>${title}</h2><p class="sub">${help}</p><div class="form"><input type="file" id="f_${kind}" accept=".csv,.xlsx,.xls,.pdf">${extra}<button class="primary" data-imp="${kind}">Import</button><span class="sub" id="m_${kind}">${bySrc[kind==='cas'?'cas':kind]?`${bySrc[kind==='cas'?'cas':kind]} holdings imported. Importing again replaces them.`:''}</span></div></section>`;
  m.innerHTML=nav+setupPanel(d,h.holdings||[],true)+`<div class="privbox">${svg('risk')}<div><b>Your data stays with you.</b> ${STATIC?'Files are read inside this browser and everything you enter is saved only here (browser storage on this device). Nothing is uploaded, there is no account, and we never see it. Clearing your browser data erases it, so keep a backup file.':'Files are read on this Mac and only the holdings are kept (no PAN, address or contact details). The PDF and its password are not saved. None of this ever goes to the public website.'}</div></div>
  <div class="grid">
  <section class="panel span2"><h2>Import from any app</h2><p class="sub">A holdings or statement file (CSV or Excel) from Zerodha, Groww, Upstox, Angel One, INDmoney, Kuvera, ET Money, Paytm Money, your bank's FD list or your own spreadsheet. ZOSH finds the columns (name, symbol or ISIN, quantity, buy price or invested amount, FD rate and maturity) and shows you what it found before importing.</p>
    <div class="dropzone" id="anyz"><input type="file" id="f_any" accept=".csv,.xlsx,.xls,.txt" hidden><b>Drop a file here</b> or <button class="primary" id="anyb">Choose file</button><div class="sub">CSV, XLSX, XLS · read ${STATIC?'in this browser':'on this Mac'}, never uploaded</div></div><div id="anyout"></div></section>
  ${STATIC?'':box('cas','All mutual funds (CAS PDF)','Request a <b>detailed</b> Consolidated Account Statement from camsonline.com (Statements → CAS) or kfintech.com, choose a password, and upload the PDF from your email. An NSDL/CDSL CAS also works.','<input type="password" id="p_cas" placeholder="PDF password" autocomplete="off">')}
  </div>
  <section class="panel"><h2>Add a holding by hand</h2><p class="sub">A stock (TCS, AAPL, BTC-USD) or a mutual fund. Type a fund name to find its code.</p>
    <div class="form"><label class="sub">Stock symbol or fund code<input id="hm_t" placeholder="TCS or 122639" list="hm_list" autocomplete="off"></label><datalist id="hm_list"></datalist>
    <label class="sub">Quantity / units<input id="hm_q" type="number" step="any"></label><label class="sub">Average buy price<input id="hm_a" type="number" step="any"></label>${STATIC?'<label class="sub">Today\'s price (only if not found)<input id="hm_p" type="number" step="any"></label>':''}
    <button class="primary" id="hm_add">Add</button><span class="sub" id="hm_msg"></span></div>
    <div class="form"><label class="sub" style="flex:1 1 360px;max-width:520px">Find a fund<input style="width:100%" id="hm_f" placeholder="e.g. hdfc small cap direct growth"></label></div><div id="hm_res" class="sub"></div></section>
  ${STATIC?`<section class="panel"><h2>Backup</h2><p class="sub">Your data lives only in this browser. Download a backup file to move it to another device or keep it safe.</p><div class="row"><button id="bk_dl">Download backup</button><label class="btnlike"><input type="file" id="bk_up" accept=".json" hidden>Restore from backup</label><button id="bk_clr" class="dangerbtn">Erase everything</button><span class="sub" id="bk_msg"></span></div></section>`:''}
  <section class="panel"><h2>Other assets</h2>${A.length?`<div class="tw"><table><thead><tr><th class="l">What</th><th>Value</th><th>Rate</th><th class="l">Notes</th><th></th></tr></thead><tbody>${A.map(a=>`<tr><td class="l"><b>${esc(a.name||AT[a.type][0])}</b><div class="sub">${esc(AT[a.type][0])} · updated ${esc(a.updated)}</div></td><td>${INR(a.value)}</td><td>${a.rate!=null?num(a.rate,2)+'%':'–'}</td><td class="l sub">${esc(a.maturity?'matures '+a.maturity+' ':'')}${esc(a.notes||'')}</td><td><button class="small" data-rm="asset:${esc(a.id)}">Remove</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Add EPF, PPF, NPS, FDs, bonds, gold, cash and property here.</div>'}
    <div class="form"><select id="at">${Object.entries(AT).map(([k,v])=>`<option value="${k}">${esc(v[0])}</option>`).join('')}</select><input id="an" placeholder="Name (e.g. SBI FD, Kondhwa flat)"><input id="av" type="number" placeholder="Current value ₹"><input id="ar" type="number" step="0.01" placeholder="Rate % (optional)"><input id="am" type="date" title="Maturity (optional)"><button class="primary" id="aadd">Add</button><span class="sub" id="amsg"></span></div></section>
  <section class="panel"><h2>Loans</h2>${L.length?`<div class="tw"><table><thead><tr><th class="l">Loan</th><th>Still owed</th><th>Rate</th><th>EMI</th><th></th></tr></thead><tbody>${L.map(a=>`<tr><td class="l"><b>${esc(a.name||LT[a.type])}</b><div class="sub">${esc(LT[a.type])}</div></td><td class="down">${INR(a.outstanding)}</td><td>${a.rate!=null?num(a.rate,2)+'%':'–'}</td><td>${a.emi?INR(a.emi):'–'}</td><td><button class="small" data-rm="liability:${esc(a.id)}">Remove</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No loans entered.</div>'}
    <div class="form"><select id="lt">${Object.entries(LT).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select><input id="ln" placeholder="Name (e.g. SBI Maxgain)"><input id="lo" type="number" placeholder="Still owed ₹"><input id="lr" type="number" step="0.01" placeholder="Rate %"><input id="le" type="number" placeholder="EMI ₹"><button class="primary" id="ladd">Add</button><span class="sub" id="lmsg2"></span></div>
    <p class="note">For an overdraft-linked home loan (like SBI Maxgain), enter the principal outstanding minus the surplus parked in the account. Then open <a href="#/money/loan">Loan & overdraft</a> to see what your parked money saves.</p></section>
  ${(h.imports||[]).length?`<p class="note">Recent imports: ${h.imports.slice().reverse().map(i=>`${esc(i.source)} ${esc(i.at)} (${i.rows})`).join(' · ')}</p>`:''}`;
  bindSetup('import');
  document.querySelectorAll('[data-imp]').forEach(b=>b.onclick=async()=>{const k=b.dataset.imp,f=$('#f_'+k).files[0],msg=$('#m_'+k);if(!f){msg.textContent='Choose a file first.';return}
    const fd=new FormData();fd.append('kind',k);fd.append('file',f);if(k==='cas')fd.append('password',$('#p_cas').value);msg.textContent='Reading…';b.disabled=true;
    try{const j=await api('/api/me/import',{method:'POST',body:fd});
      msg.innerHTML=`<b class="up">Imported ${j.imported} holdings.</b> ${k==='cas'&&j.period?.to?'Statement up to '+esc(j.period.to)+'. ':''}<a href="#/money/holdings">See them</a>`;if(k==='cas')$('#p_cas').value=''}
    catch(e){msg.innerHTML=`<span class="down">${esc(e.message)}</span>`}finally{b.disabled=false}});
  $('#aadd').onclick=async()=>{try{await post('/api/me/item',{kind:'asset',type:$('#at').value,name:$('#an').value,value:$('#av').value,rate:$('#ar').value,maturity:$('#am').value});moneyView('import')}catch(e){$('#amsg').textContent=e.message}};
  $('#ladd').onclick=async()=>{try{await post('/api/me/item',{kind:'liability',type:$('#lt').value,name:$('#ln').value,outstanding:$('#lo').value,rate:$('#lr').value,emi:$('#le').value});moneyView('import')}catch(e){$('#lmsg2').textContent=e.message}};
  document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=async()=>{const [kind,id]=b.dataset.rm.split(':');await post('/api/me/item',{kind,action:'remove',id});moneyView('import')});
  const z=$('#anyz'),fi=$('#f_any');$('#anyb').onclick=e=>{e.preventDefault();fi.click()};fi.onchange=()=>fi.files[0]&&runAnyImport(fi.files[0],$('#anyout'));
  z.ondragover=e=>{e.preventDefault();z.classList.add('over')};z.ondragleave=()=>z.classList.remove('over');z.ondrop=e=>{e.preventDefault();z.classList.remove('over');const f=e.dataTransfer.files[0];if(f)runAnyImport(f,$('#anyout'))};
  $('#hm_add').onclick=async()=>{try{await post('/api/me/holding',{ticker:$('#hm_t').value,qty:$('#hm_q').value,avg_price:$('#hm_a').value,price:$('#hm_p')?$('#hm_p').value:''});$('#hm_msg').innerHTML='<b class="up">Added.</b> <a href="#/money/holdings">See holdings</a>';$('#hm_t').value=$('#hm_q').value=$('#hm_a').value=''}catch(e){$('#hm_msg').innerHTML=`<span class="down">${esc(e.message)}</span>`}};
  let fT;$('#hm_f').oninput=()=>{clearTimeout(fT);const v=$('#hm_f').value.trim();if(v.length<3){$('#hm_res').innerHTML='';return}fT=setTimeout(async()=>{try{const r=await fetch('https://api.mfapi.in/mf/search?q='+encodeURIComponent(v)).then(x=>x.json());
    const L=r.filter(x=>/direct/i.test(x.schemeName)&&/growth/i.test(x.schemeName)&&!/idcw|dividend/i.test(x.schemeName)).slice(0,8);
    $('#hm_res').innerHTML=L.length?L.map(x=>`<button class="small fundpick" data-c="${x.schemeCode}">${esc(x.schemeCode)} · ${esc(sn(x.schemeName))}</button>`).join(' '):'No Direct-Growth fund found.';
    document.querySelectorAll('.fundpick').forEach(b=>b.onclick=()=>{$('#hm_t').value=b.dataset.c;$('#hm_q').focus()})}catch(e){$('#hm_res').textContent='Fund search is unavailable right now.'}},350)};
  if(STATIC){$('#bk_dl').onclick=meExport;$('#bk_up').onchange=async e=>{try{await meRestore(e.target.files[0]);moneyView('import')}catch(x){$('#bk_msg').textContent=x.message}};
    $('#bk_clr').onclick=async()=>{if($('#bk_clr').dataset.sure){await post('/api/me/clear',{source:'all'});moneyView('import')}else{$('#bk_clr').dataset.sure=1;$('#bk_clr').textContent='Click again to erase';}}}
}

// ---------- Bonds & FDs (public + local) ----------
const fdCalc=(P,r,y,comp=4,payout=false)=>{r/=100;if(payout)return{m:P,i:P*r*y};const m=P*Math.pow(1+r/comp,comp*y);return{m,i:m-P}};
async function safeView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading rates…</div>';
  let d;try{d=await api('/api/rates')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const G=['Government','Market','Bank FD'],gname={Government:'Government schemes (post office, RBI)',Market:'Government bonds & T-bills (market)', 'Bank FD':'Bank fixed deposits'};
  let slab=+(localStorage.getItem('pd_slab')||30);
  const draw=()=>{const rows=g=>d.rows.filter(r=>r.group===g&&r.name!=='RBI repo rate').sort((a,b)=>b.rate-a.rate);
    $('#rtab').innerHTML=G.map(g=>`<section class="panel"><h2>${gname[g]}</h2><div class="tw"><table><thead><tr><th class="l">Option</th><th>Rate</th><th>After tax at ${slab}%</th><th class="l">Tenure</th><th class="l">Worth knowing</th></tr></thead><tbody>
      ${rows(g).map(r=>`<tr><td class="l"><b>${esc(r.name)}</b></td><td><b>${num(r.rate,2)}%</b></td><td>${r.name==='RBI repo rate'?'–':num(r.tax_free?r.rate:r.rate*(1-slab/100),2)+'%'+(r.tax_free?' <span class="sub">tax-free</span>':'')}</td><td class="l">${esc(r.tenure)}</td><td class="l sub">${esc(r.notes)}${r.notes?'<br>':''}<span style="opacity:.8">As of ${esc(r.as_of)}${r.link?` · <a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.source)}</a>`:''}</span></td></tr>`).join('')}</tbody></table></div></section>`).join('');
    calc();ladder()};
  const calc=()=>{const P=+$('#cp').value||0,r=+$('#cr').value||0,y=+$('#cy').value||0,po=$('#cpo').checked,x=fdCalc(P,r,y,4,po),tf=$('#ctf').checked,tax=tf?0:x.i*slab/100;
    $('#cout').innerHTML=`<div class="tiles"><div class="tile"><b>${INR(po?P+x.i:x.m)}</b><span>${po?'principal + interest paid out':'at maturity'}</span></div><div class="tile"><b>${INR(x.i)}</b><span>interest earned</span></div><div class="tile"><b class="down">${INR(tax)}</b><span>tax at ${tf?'0':slab}% (paid yearly on accrued interest)</span></div><div class="tile"><b>${pct(y?Math.pow((P+x.i-tax)/P,1/y)-1:0,2)}</b><span>yearly return after tax</span></div></div>`};
  const ladder=()=>{const A=+$('#la').value||0,n=Math.max(1,Math.min(10,+$('#ln').value||5)),rs=$('#lr').value.split(',').map(Number);const each=A/n;let tot=0;
    const L=[...Array(n)].map((_,i)=>{const y=i+1,r=rs[Math.min(i,rs.length-1)]||7,x=fdCalc(each,r,y);tot+=x.m;return{y,r,m:x.m}});
    $('#lout').innerHTML=`<div class="tw"><table><thead><tr><th class="l">Rung</th><th>Amount</th><th>Rate</th><th>Matures</th><th>At maturity</th></tr></thead><tbody>${L.map(l=>`<tr><td class="l">${l.y}-year</td><td>${INR(each)}</td><td>${num(l.r,2)}%</td><td>${new Date().getFullYear()+l.y}</td><td>${INR(l.m)}</td></tr>`).join('')}</tbody></table></div><p class="note">Every year one deposit matures: use it if you need cash, or roll it into a new ${n}-year deposit so the ladder keeps going and you keep locking in the longest (usually highest) rate. Total at maturity ${INR(tot)}.</p>`};
  m.innerHTML=`<header><div class="eyebrow">Bonds & FDs · rates checked ${esc(d.checked)}</div><h1>Safe money: what each option pays today</h1>
    <p class="sub" style="max-width:85ch">Fixed-income options side by side, with what's left after tax at your slab. Interest from FDs, bonds, NSC and T-bills is added to your income and taxed at your slab every year; PPF and Sukanya Samriddhi are tax-free. Rates change; confirm with the bank or RBI before you invest.</p></header>
    <div class="row"><span class="sub">Your tax slab</span><div class="seg" id="slab">${[0,5,10,15,20,30].map(s=>`<button data-s="${s}" class="${s===slab?'on':''}">${s}%</button>`).join('')}</div></div>
    <div id="rtab"></div>
    <div class="grid"><section class="panel"><h2>FD calculator</h2><div class="form"><label class="sub">Amount ₹<input id="cp" type="number" value="500000"></label><label class="sub">Rate %<input id="cr" type="number" step="0.05" value="7.5"></label><label class="sub">Years<input id="cy" type="number" step="0.5" value="5"></label><label class="sub chk"><input id="cpo" type="checkbox"> Pay interest out</label><label class="sub chk"><input id="ctf" type="checkbox"> Tax-free (PPF / SSY)</label></div><div id="cout"></div><p class="note">Bank FDs compound every quarter.</p></section>
    <section class="panel"><h2>FD ladder planner</h2><div class="form"><label class="sub">Total ₹<input id="la" type="number" value="1000000"></label><label class="sub">Rungs (years)<input id="ln" type="number" value="5" min="1" max="10"></label><label class="sub">Rates for 1, 2, 3… years<input id="lr" value="6.9,7.0,7.1,7.1,7.5"></label></div><div id="lout"></div></section></div>
    <p class="note">${(x=>x?`For reference: RBI's own lending rate (the repo rate) is ${num(x.rate,2)}%. You cannot invest in it, but loan and deposit rates tend to follow it. `:'')(d.rows.find(r=>r.name==='RBI repo rate'))}Small finance bank FDs pay more but deposit insurance (DICGC) covers only ₹5 lakh per person per bank. Government schemes and G-secs carry the government's guarantee. A G-sec's price falls if interest rates rise and you sell before maturity; held to maturity you get the stated yield.</p>`;
  ['cp','cr','cy','cpo','ctf'].forEach(i=>$('#'+i).oninput=calc);['la','ln','lr'].forEach(i=>$('#'+i).oninput=ladder);
  document.querySelectorAll('#slab button').forEach(b=>b.onclick=()=>{slab=+b.dataset.s;try{localStorage.setItem('pd_slab',slab)}catch(e){}document.querySelectorAll('#slab button').forEach(x=>x.classList.toggle('on',x===b));draw()});
  draw();
}
// ---------- My money: Target mix ----------
// How far what the visitor holds has moved from the split they typed in, and what tax and charges moving back would cost.
// The split is always the visitor's own: nothing here suggests one, names a stock to buy, or says to trade.
// MIX-BEGIN
const MIX=(()=>{
const GROUPS=[['eq','Indian shares and equity funds'],['fo','Foreign shares and funds'],['mixed','Hybrid funds and NPS'],['debt','Deposits, PF, bonds and debt funds'],['gold','Gold and silver'],['cash','Savings and cash'],['prop','Property'],['crypto','Crypto'],['other','Everything else']];
const ASSET={epf:'debt',ppf:'debt',fd:'debt',rd:'debt',bond:'debt',insurance:'debt',nps:'mixed',sgb:'gold',gold:'gold',cash:'cash',property:'prop'};
const mkt=t=>/\.MF$/.test(t)?'MF':/\.(NS|BO)$/.test(t)?'IN':/-USD$/.test(t)?'CRYPTO':'FO';
// the group a priced holding falls in, read from its symbol or fund name (the visitor can change it)
function autoGroup(h){const t=String(h.ticker||'').toUpperCase(),m=mkt(t),n=String(h.name||'');
  if(m==='CRYPTO')return 'crypto';if(m==='FO')return 'fo';
  if(m==='IN')return /^SGB|GOLD(BEES|ETF|IETF|CASE|SHARE|HALF|ADD|1)?\.|SILVER/.test(t)&&!/^(SKYGOLD|SHANTIGOLD|SILVERTUC)\./.test(t)?'gold':/^LIQUID|GILT|GSEC|^EBBETF|SDL.*(ETF|BEES)|BOND/.test(t)?'debt':/^MON(100|Q50)|^MAFANG|^MAHKTECH|^MASPTOP50|^HNGSNG/.test(t)?'fo':'eq';
  if(/hybrid|balanced|dynamic asset|equity\s*(&|and)\s*debt|equity savings|multi.?asset|arbitrage/i.test(n))return 'mixed';
  if(/\bgold\b|silver|precious/i.test(n))return 'gold';
  if(/nasdaq|s&p 500|\bus\b|u\.s\.|global|overseas|international|fang|world|greater china|hang seng|japan|europe|emerging markets/i.test(n))return 'fo';
  if(/liquid|overnight|money market|gilt|g-?sec|\bsdl\b|bond|debt|duration|credit risk|banking (&|and) psu|floater|floating rate|income fund/i.test(n))return 'debt';
  return 'eq'}
// How a gain on it is taxed: equity (20%, then 12.5% above the yearly allowance after 12 months), other (slab, then 12.5% after
// `months`), slab (whatever the time), vda (30%, losses do not count), either (equity rules or other rules: the name does not say)
function taxKind(h,moved){const m=mkt(String(h.ticker||'').toUpperCase()),g=autoGroup(h),n=String(h.name||'');
  if(m==='CRYPTO')return {k:'vda'};if(m==='FO')return {k:'other',months:24};
  if(m==='IN')return g==='debt'?{k:'slab'}:g==='eq'?{k:'equity',months:12}:{k:'other',months:12};
  if(moved)return {k:'either',months:24};
  if(g==='mixed')return /arbitrage|aggressive|balanced advantage|dynamic asset|equity savings|equity\s*(&|and)\s*debt/i.test(n)?{k:'equity',months:12}:{k:'either',months:24};
  return g==='debt'?{k:'slab'}:g==='eq'?{k:'equity',months:12}:{k:'other',months:24}}
const isETF=t=>/BEES|ETF|CASE\./.test(String(t).toUpperCase())||autoGroup({ticker:t})!=='eq';
// a year's tax on net gains by kind: st = short-term equity, sl = at the slab rate, eq = long-term equity, lt = other long-term, vda
function tax(b,slab){let {st=0,sl=0,eq=0,lt=0,vda=0}=b;
  let L=Math.max(0,-eq)+Math.max(0,-lt),S=Math.max(0,-st)+Math.max(0,-sl);[st,sl,eq,lt]=[st,sl,eq,lt].map(x=>Math.max(0,x));
  const cut=(g,l)=>{const u=Math.min(g,l);return [g-u,l-u]};
  [lt,L]=cut(lt,L);[eq,L]=cut(eq,L);                       // a long-term loss only cancels long-term gains
  if(slab>.2){[sl,S]=cut(sl,S);[st,S]=cut(st,S)}else{[st,S]=cut(st,S);[sl,S]=cut(sl,S)}
  [lt,S]=cut(lt,S);[eq,S]=cut(eq,S);
  return (st*.2+sl*slab+Math.max(0,eq-125000)*.125+lt*.125+Math.max(0,vda)*.3)*1.04}
const total=t=>GROUPS.reduce((s,[k])=>s+(t[k]==null?0:t[k]),0);
const whole=t=>Math.abs(total(t)-100)<.05;
// today's split in whole percentages that add up to 100
function today(items){const v={};items.forEach(i=>v[i.group]=(v[i.group]||0)+i.value);const T=Object.values(v).reduce((a,b)=>a+b,0),out={};if(!(T>0))return out;
  const R=Object.keys(v).map(k=>[k,v[k]/T*100]);R.forEach(([k,p])=>out[k]=Math.floor(p));let left=100-R.reduce((s,[k])=>s+out[k],0);
  R.sort((a,b)=>b[1]%1-a[1]%1).forEach(([k])=>{if(left>0){out[k]++;left--}});return out}
// items: {id,name,group,value} and, for a priced holding, ticker, tax (from taxKind), gain (null when the buy price is unknown),
// and when the file said how long units were held: lv (value held long), lg and sg (gain on the long and short part)
function calc(items,target,o){const {skip={},held={},load=0,slab=.3,booked={},fees=null,TRD=null}=o||{};
  const inn=items.filter(i=>target[i.group]!=null&&i.value>0),T=inn.reduce((s,i)=>s+i.value,0),out=items.filter(i=>target[i.group]==null).reduce((s,i)=>s+i.value,0);
  const rows=GROUPS.filter(([k])=>target[k]!=null).map(([k,name])=>{const value=inn.filter(i=>i.group===k).reduce((s,i)=>s+i.value,0),now=T?value/T*100:0;return {k,name,value,now,target:target[k],off:now-target[k],rs:value-T*target[k]/100}});
  // the gain in selling `a` of a holding; where the file says how long units were held, the oldest count as sold first
  const parts=(i,a)=>{if(i.lv==null)return null;const l=Math.min(a,i.lv),s=a-l,sv=i.value-i.lv;return s>.01&&sv>.01?[l,i.lv>0?i.lg*l/i.lv:0,s,i.sg*s/sv]:[l,i.lv>0?i.lg*l/i.lv:0,0,0]};
  const gainOf=(i,a)=>{if(i.gain==null)return null;const p=parts(i,a);return p?p[1]+p[3]:i.gain*a/i.value};
  const move=rows.reduce((s,r)=>s+Math.max(0,r.rs),0),sales=[],unfilled=[],byHand=[];
  rows.filter(r=>r.rs>1).forEach(r=>{const all=inn.filter(i=>i.group===r.k),P=all.filter(i=>i.ticker),use=P.filter(i=>!skip[i.id]),pool=use.reduce((s,i)=>s+i.value,0),f=pool?Math.min(1,r.rs/pool):0;
    P.forEach(i=>{const a=skip[i.id]?0:i.value*f;sales.push({i,amount:a,gain:gainOf(i,a)})});if(r.rs-pool>1)unfilled.push({name:r.name,amount:r.rs-pool,hand:all.length>P.length})});
  // the same sales taxed twice: undated units all held long enough for the long-term rate, then none of them
  const year=long=>{const b={...booked};let ld=0;const put=(k,x)=>b[k]=(b[k]||0)+x;
    sales.forEach(({i,amount:a})=>{if(!(a>0))return;const fund=/\.MF$/.test(i.ticker),x=i.tax,vague=x.k==='either',kind=vague?(long?'equity':'other'):x.k;
      const one=(amt,gain,isLong)=>{let l=0;if(fund&&!isLong&&i.group!=='debt'&&kind!=='slab')l=amt*load/100;ld+=l;if(gain==null)return;const g=gain-l;
        if(kind==='vda')put('vda',Math.max(0,g));else if(kind==='slab')put('sl',g);else if(isLong)put(kind==='equity'?'eq':'lt',g);else put(kind==='equity'?'st':'sl',g)};
      const p=vague?null:parts(i,a);if(p){if(p[0]>0)one(p[0],p[1],true);if(p[2]>0)one(p[2],p[3],false)}
      else one(a,gainOf(i,a),held[i.id]==='long'?true:held[i.id]==='short'?false:long)});
    return {tax:tax(b,slab)-tax(booked,slab),load:ld}};
  const S=sales.filter(x=>x.amount>0),nse=S.filter(x=>mkt(x.i.ticker)==='IN');
  // brokerage, taxes and fees come from the Trading charges page (TRD), so there is one set of rates. ETFs pay next to no STT.
  const charges=TRD&&fees?nse.reduce((s,x)=>{const l=TRD.leg('delivery','sell',x.amount,fees);return s+l.total-(isETF(x.i.ticker)?l.stt:0)},0):null;
  // new money that would bring every group to its share with nothing sold: the group furthest above its share sets the size
  let grown=T;for(const r of rows){if(r.value>0)grown=r.target>0?Math.max(grown,r.value/(r.target/100)):Infinity}
  const add=isFinite(grown)?grown-T:null;
  return {T,out,rows,move,sales,unfilled,long:year(true),short:year(false),charges,buy:TRD&&fees&&move>0?TRD.leg('delivery','buy',move,fees).total:null,nse:nse.length,abroad:S.some(x=>['FO','CRYPTO'].includes(mkt(x.i.ticker))),
    unknown:S.filter(x=>x.i.gain==null).map(x=>x.i.name),add,split:add==null?[]:rows.map(r=>({name:r.name,amount:grown*r.target/100-r.value}))}}
return {GROUPS,ASSET,autoGroup,taxKind,tax,total,whole,today,calc};
})();
// MIX-END
// This tax year's gains on shares sold, from the Trade journal; null when there is no journal or nothing was sold
function journalGains(){if(typeof JR==='undefined'||typeof TRD==='undefined')return null;const d=meLoad(),L=(Array.isArray(d.journal)?d.journal:[]).filter(t=>!JR.check(t));
  const y=JR.tax(L,{max:20,pct:.1,dp:20,...(d.journal_fees||{})},TRD).find(o=>o.fy===JR.fy(today()));return y&&(y.st||y.lt)?{st:y.st,lt:y.lt}:null}
// The two boxes on the Tax page and the journal can describe the same sales, so only one of them is ever counted: the boxes, once filled in
const gainsBooked=(S,J)=>{const typed=[S.stocks_stcg,S.stocks_ltcg].some(x=>x!=null&&x!==''),use=!typed&&!!J;return {st:use?J.st:+(S.stocks_stcg||0),lt:use?J.lt:+(S.stocks_ltcg||0),journal:J?{...J,counted:use}:null}};
function journalNote(tx){const J=(tx&&tx.journal)||journalGains();if(!J)return '';const x=`${INR(J.st)} short-term and ${INR(J.lt)} long-term`;
  return `<p class="note"><b>Trade journal:</b> ${J.counted?`${x} from shares you sold this tax year is counted here. If you type your booked gains on the <a href="#/money/tax">Tax</a> page, those figures are used instead.`:`it shows ${x} from shares you sold this tax year. This is not counted here, ${STATIC?'because you typed your booked gains on the <a href="#/money/tax">Tax</a> page and the same sale could be counted twice. Clear both boxes there to use the journal':'so make sure the booked gains on the <a href="#/money/tax">Tax</a> page include it'}.`}</p>`}
const mixLoad=()=>{const x=meLoad().mix||{},T={},o=k=>x[k]&&typeof x[k]==='object'?x[k]:{};MIX.GROUPS.forEach(([k])=>{const v=o('target')[k];if(v!=null&&v!==''&&+v>=0&&+v<=100)T[k]=+v});
  return {target:T,band:+x.band>=0&&x.band!==''&&x.band!=null?+x.band:5,load:+x.load>=0&&x.load!==''&&x.load!=null?+x.load:1,monthly:+x.monthly>0?+x.monthly:null,skip:o('skip'),held:o('held'),group:o('group')}};
// every holding and typed-in asset, with its group and what is needed to tax a sale of it
function mixItems(H,A,taxRows,own){const known=k=>MIX.GROUPS.some(g=>g[0]===k),R={};(taxRows||[]).forEach(r=>R[r.ticker]=r);
  return H.filter(h=>h.value>0).map(h=>{const auto=MIX.autoGroup(h),group=known(own[h.ticker])?own[h.ticker]:auto,r=R[h.ticker],i={id:h.ticker,ticker:h.ticker,name:h.kind==='mf'?sn(h.name||h.display):h.display,group,auto,value:h.value,tax:MIX.taxKind(h,group!==auto),gain:h.avg_price?h.pnl:null};
    if(r&&r.has_txns&&r.lt_units+r.st_units>0&&i.tax.months===12&&i.gain!=null){i.lv=h.value*r.lt_units/(r.lt_units+r.st_units);i.lg=r.lt_gain;i.sg=r.st_gain}return i})
  .concat((A||[]).filter(a=>+a.value>0).map(a=>{const id='a:'+a.id,auto=MIX.ASSET[a.type]||'other';return {id,name:a.name||(ASSET_TYPES[a.type]||['Other'])[0],group:known(own[id])?own[id]:auto,auto,value:+a.value}}))}
async function mMix(m,nav){
  const [nw,hd,tx]=await Promise.all([api('/api/me/networth'),api('/api/me/holdings').catch(()=>({holdings:[]})),api('/api/me/tax').catch(()=>null)]);
  const H=hd.holdings||[],A=nw.items.assets||[],B=(tx&&tx.realised)||{},slab=tx&&tx.slab!=null?tx.slab:.3,charge=typeof TRD!=='undefined'?TRD:null;
  if(!mixItems(H,A,[],{}).length){m.innerHTML=mEmpty(nav);return}
  const save=p=>{const d=meLoad();meSave({...d,mix:{...(d.mix||{}),...p}})},pts=x=>Math.abs(x).toFixed(1),pc=x=>+x.toFixed(1)+'%';let draft=null,open=false,err='';
  const draw=()=>{const X=mixLoad(),I=mixItems(H,A,tx&&tx.rows,X.group),NOW=MIX.today(I),set=MIX.whole(X.target)&&I.some(i=>X.target[i.group]!=null),D=draft||X.target;
    const booked={st:+B.equity_st||0,eq:+B.equity_lt||0,sl:(+B.debt||0)+(+B.gold_st||0),lt:+B.gold_lt||0};
    const C=set?MIX.calc(I,X.target,{...X,slab,booked,TRD:charge,fees:{max:20,pct:.1,dp:20,...(meLoad().journal_fees||{})}}):null;
    const left=I.filter(i=>X.target[i.group]==null),beyond=C?C.rows.filter(r=>Math.abs(r.off)>X.band+1e-9):[],top=C?Math.max(1,...C.rows.map(r=>Math.max(r.now,r.target))):1;
    const form=`<section class="panel"><h2>${set?'Change the split':'The split you want'}</h2><p class="sub">Type your own percentages. ZOSH does not suggest a split. Leave a box empty to leave that group out, for example the house you live in; enter 0 if you want it counted but want none of it.</p>
      <div class="form taxform">${MIX.GROUPS.map(([k,n])=>`<label class="sub">${n}<span class="hint">${NOW[k]!=null?`${LAKH(I.filter(i=>i.group===k).reduce((s,i)=>s+i.value,0))} today`:'none today'}</span><input type="number" min="0" max="100" step="any" inputmode="decimal" data-mx="${k}" value="${D[k]??''}" placeholder="left out"></label>`).join('')}</div>
      <div class="row" style="gap:10px;flex-wrap:wrap"><b id="mxsum" role="status"></b></div>
      <div class="row" style="gap:10px;flex-wrap:wrap"><button class="primary" id="mxsave">Save the split</button><button id="mxnow">Fill in what I hold today</button>${set?'<button id="mxclr">Remove the split</button>':''}<span class="sub down" role="alert">${esc(err)}</span></div></section>`;
    const where=`<details class="panel mhf" id="mxw" ${open?'open':''}><summary>Which group each holding is in</summary><p class="sub">Groups are read from the symbol or the fund's name. Change any that are wrong.</p>
      <div class="tw"><table><thead><tr><th class="l">Holding</th><th>Value</th><th class="l">Group</th></tr></thead><tbody>${I.slice().sort((a,b)=>b.value-a.value).map(i=>`<tr><td class="l" style="white-space:normal;min-width:150px">${esc(i.name)}</td><td>${INR(i.value)}</td><td class="l"><select data-mg="${esc(i.id)}" aria-label="Group of ${esc(i.name)}">${MIX.GROUPS.map(([k,n])=>`<option value="${k}" ${k===i.group?'selected':''}>${n}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></details>`;
    let res='';
    if(C){const [lo,hi]=[C.long.tax,C.short.tax].map(Math.round).sort((a,b)=>a-b),L=Math.round(C.short.load),sold=C.sales.some(x=>x.amount>0),T=x=>x<0?INR(-x)+' less':INR(x);
      res=`<div class="tiles"><div class="tile"><b>${LAKH(C.T)}</b><span>counted in the split</span></div>
        <div class="tile"><b>${pc(C.T?C.move/C.T*100:0)}</b><span>sits outside the split you chose (${LAKH(C.move)})</span></div>
        <div class="tile"><b class="${beyond.length?'mxoff':''}">${beyond.length} of ${C.rows.length}</b><span>groups are more than ${+X.band} points away</span></div></div>
      <section class="panel"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>Now, against what you chose</h2><label class="sub mxband">Mark a group that is off by more than <input type="number" id="mxband" min="0" max="100" step="any" value="${+X.band}"> points</label></div>
        <div class="mxrows">${C.rows.map(r=>{const far=Math.abs(r.off)>X.band+1e-9;return `<div class="mxr"><div><b>${esc(r.name)}</b><span class="${far?'mxoff':'sub'}">${Math.abs(r.off)<.05?'as you chose':`${pts(r.off)} points ${r.off>0?'above':'below'} · ${LAKH(Math.abs(r.rs))}`}</span></div>
          <div class="mxb ${far?'far':''}" role="img" aria-label="${pc(r.now)} now, ${pc(r.target)} chosen"><i style="width:${r.now/top*100}%"></i><u style="left:${r.target/top*100}%"></u></div><div class="sub">${pc(r.now)} now (${LAKH(r.value)}), you chose ${pc(r.target)}</div></div>`}).join('')}</div>
        <p class="note">The bar is what you hold now; the line across it is the share you chose.${left.length?` Left out of the split: ${left.slice(0,6).map(i=>esc(i.name)).join(', ')}${left.length>6?' and '+(left.length-6)+' more':''} (${LAKH(C.out)}).`:''}${(hd.missing||[]).length?` No price, so not counted: ${hd.missing.map(esc).join(', ')}.`:''} A split drifts by itself as prices move. Being away from it is not a fault, and this is not a signal to trade.</p></section>`;
      if(C.move>1)res+=`<section class="panel"><h2>What moving back would cost, by selling</h2><p class="sub">Selling part of what is above its share is taxed like any other sale. This works out the bill if the ${LAKH(C.move)} came evenly from every ticked holding in those groups. It only shows the cost: which holdings to sell, or whether to sell at all, is your decision.</p>
        ${sold?`<div class="tiles"><div class="tile"><b>${lo===hi?T(lo):T(lo)+' to '+T(hi)}</b><span>${lo===hi?'income tax this year, with cess':'income tax this year, depending on how long you have held them'}</span></div>
          ${L?`<div class="tile"><b>${Math.round(C.long.load)===L?INR(L):'up to '+INR(L)}</b><span>exit load at ${+X.load}% on fund units held for a short time</span></div>`:''}
          ${C.charges!=null&&C.nse?`<div class="tile"><b>${INR(C.charges)}</b><span>brokerage, STT and fees on the NSE sales</span></div>`:''}</div>`:''}
        ${C.sales.length?`<div class="tw"><table><thead><tr><th class="l">Holding</th><th>Value</th><th>Part counted</th><th>Gain in that part</th><th class="l">Held for</th></tr></thead><tbody>${C.sales.map(({i,amount:a,gain:g})=>`<tr><td class="l" style="white-space:normal;min-width:170px"><label class="mxk"><input type="checkbox" data-ms="${esc(i.id)}" ${X.skip[i.id]?'':'checked'}> ${esc(i.name)}</label></td><td>${INR(i.value)}</td><td>${a>0?INR(a):'–'}</td><td>${a>0?(g==null?'no buy price':INR(g)):'–'}</td>
          <td class="l">${i.gain==null?'–':!i.tax.months?'<span class="sub">same tax either way</span>':i.lv!=null?'<span class="sub">read from your file</span>':`<select data-mh2="${esc(i.id)}" aria-label="How long you have held ${esc(i.name)}">${[['','Not sure'],['long',`Over ${i.tax.months} months`],['short',`${i.tax.months} months or less`]].map(([k,n])=>`<option value="${k}" ${(X.held[i.id]||'')===k?'selected':''}>${n}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table></div>`:''}
        ${C.unfilled.map(u=>`<p class="note"><b>${esc(u.name)}:</b> ${LAKH(u.amount)} is not in the bill, because ${u.hand?'the rest of this group was typed in by hand (such as PF, deposits or property) and has its own rules for taking money out':'the ticked holdings do not add up to that much'}.</p>`).join('')}
        ${C.unknown.length?`<p class="note">Tax is missing for ${C.unknown.map(esc).join(', ')}: add the average buy price under <a href="#/money/import">Import & accounts</a>.</p>`:''}
        <div class="form taxform"><label class="sub">Exit load on funds held for a short time, %<span class="hint">Many equity funds take 1% within a year; some take none</span><input type="number" id="mxload" min="0" max="10" step="any" value="${+X.load}"></label></div>
        <p class="note">Tax uses the rules on the <a href="#/money/tax">Tax</a> page: your ${Math.round(slab*100)}% slab, the gains you have already booked this year, and the ₹1.25 lakh yearly allowance, plus 4% cess. Gold, foreign and debt holdings follow their own rules, and crypto is taxed at 30%. Hybrid funds, and funds you moved to another group, may be taxed as equity or not. Where this or the holding period is not known, both cases are worked out. Not included: surcharge, exchange-rate changes since you bought, and older purchases with special rules. ELSS units cannot be sold for 3 years.
        ${C.charges==null?'Brokerage and other trading charges are not included.':`${C.abroad?'Fees on foreign shares and crypto are not included. ':''}Charges use the rates and usual broker fees on the <a href="#/costs">Trading charges</a> page. Putting ${LAKH(C.move)} into shares or ETFs in one order would add about ${INR(C.buy)}; funds cost much less to enter.`} An estimate, not a tax filing.</p>${journalNote(tx)}</section>
      <section class="panel"><h2>The same result with new money, selling nothing</h2>${C.add==null?`<p class="sub">New money alone cannot get there, because you chose 0% for a group you hold.</p>`
        :`<p class="sub">If prices stayed where they are, <b>${LAKH(C.add)}</b> of new money, divided as below, would bring every group to the share you chose. No tax is due on adding money.</p>
        <div class="tw"><table><thead><tr><th class="l">Group</th><th>New money</th></tr></thead><tbody>${C.split.filter(s=>s.amount>=1).map(s=>`<tr><td class="l">${esc(s.name)}</td><td>${INR(s.amount)}</td></tr>`).join('')}</tbody></table></div>
        <div class="form taxform"><label class="sub">What you add each month ₹<input type="number" id="mxmon" min="0" step="any" value="${X.monthly??''}" placeholder="20000"></label></div>${X.monthly?`<p class="sub">At ${INR(X.monthly)} a month that is about <b>${(n=>n>=24?(n/12).toFixed(1)+' years':n+' month'+(n===1?'':'s'))(Math.ceil(C.add/X.monthly))}</b>. Prices will move in that time, so the real figure will differ.</p>`:''}`}</section>`}
    const ae=document.activeElement,key=ae&&ae.id?'#'+ae.id:ae&&ae.dataset?['mx','ms','mh2','mg'].filter(k=>ae.dataset[k]).map(k=>`[data-${k}="${CSS.escape(ae.dataset[k])}"]`)[0]:null;
    m.innerHTML=nav+(C?'':`<p class="sub" style="max-width:86ch;margin:0">Decide how you want your money divided, and see how far today's prices have moved you from it. You also see what tax and charges it would take to go back.</p>`)+res+form+where;
    const read=()=>{const t={};document.querySelectorAll('[data-mx]').forEach(e=>{if(e.value.trim()!=='')t[e.dataset.mx]=+e.value});return t};
    const sum=()=>{const t=read(),s=+MIX.total(t).toFixed(2),e=$('#mxsum');if(e)e.textContent=!Object.keys(t).length?'Nothing entered yet':MIX.whole(t)?'Adds up to 100%':`Adds up to ${s}%, ${s<100?+(100-s).toFixed(2)+' still to divide':+(s-100).toFixed(2)+' too many'}`};
    const put=p=>{try{save(p);err=''}catch(e){err=e.message}draw()},on=(q,f)=>{const e=$(q);if(e)e.onchange=()=>f(e)},each=(q,f)=>document.querySelectorAll(q).forEach(e=>e.onchange=()=>f(e));
    sum();document.querySelectorAll('[data-mx]').forEach(e=>e.oninput=()=>{draft=read();sum()});
    $('#mxsave').onclick=()=>{const t=read();draft=t;if(Object.values(t).some(v=>!(v>=0&&v<=100)))err='Each share must be between 0 and 100.';else if(!MIX.whole(t))err='The shares must add up to 100%.';else if(!I.some(i=>t[i.group]!=null))err='Include at least one group you hold.';else{try{save({target:t});draft=null;err='';draw();window.scrollTo(0,0);return}catch(e){err=e.message}}draw()};
    $('#mxnow').onclick=()=>{draft=NOW;err='';draw()};if($('#mxclr'))$('#mxclr').onclick=()=>{draft=null;put({target:{}})};
    on('#mxband',e=>put({band:Math.max(0,+e.value||0)}));on('#mxload',e=>put({load:Math.min(10,Math.max(0,+e.value||0))}));on('#mxmon',e=>put({monthly:+e.value>0?+e.value:null}));
    each('[data-ms]',e=>put({skip:{...X.skip,[e.dataset.ms]:!e.checked}}));each('[data-mh2]',e=>put({held:{...X.held,[e.dataset.mh2]:e.value}}));
    each('[data-mg]',e=>{open=true;put({group:{...X.group,[e.dataset.mg]:e.value}})});const w=$('#mxw');if(w)w.ontoggle=()=>{open=w.open};
    const back=key&&m.contains&&$(key);if(back)back.focus({preventScroll:true})};   // the page was redrawn: stay on the box just used
  draw()}
// ---------- My money: Loan & overdraft ----------
async function mLoan(m,nav){
  const d=await api('/api/me/loan'),I=d.inputs||{},C=d.compare,cur=d.current||{},base=d.no_parking||{},more=d.park_extra;
  const yrs=n=>n==null?'–':`${Math.floor(n/12)} yr ${n%12} mo`;
  const f=(id,l,v,step='any')=>`<label class="sub">${l}<input id="${id}" type="number" step="${step}" value="${v??''}"></label>`;
  m.innerHTML=nav+`<section class="panel"><h2>Your loan</h2><div class="form">${f('lp','Principal outstanding ₹',I.principal)}${f('lr2','Interest rate %',I.rate,'0.05')}${f('le2','EMI ₹',I.emi)}${f('ltm','or months left in tenure',I.tenure_months)}${f('lpk','Parked in the overdraft now ₹',I.parked)}${f('lx','Extra you could set aside each month ₹',I.extra)}${f('li','If invested instead: return % a year',I.invest_return??11,'0.5')}${f('lt2','Tax on those gains %',I.invest_tax??12.5,'0.5')}<button class="primary" id="lsave">Work it out</button><span class="sub" id="lmsg"></span></div>
    <p class="note">Enter the loan's principal (not principal minus parked money). Leave EMI blank and fill months left in the tenure on the bank statement if you prefer: the EMI is worked out for you.</p></section>
  ${d.error?`<div class="err">${esc(d.error)}</div>`:''}
  ${cur.months?`<div class="tiles">
    <div class="tile"><b>${yrs(cur.months)}</b><span>to pay off at today's parking (ends ${esc(cur.end||'')})</span></div>
    <div class="tile"><b class="up">${LAKH(d.current_saves?.interest)}</b><span>interest your parked money already saves (${d.current_saves?.months||0} months sooner)</span></div>
    <div class="tile"><b>${LAKH(cur.interest)}</b><span>interest still to pay</span></div>
    <div class="tile"><b>${LAKH(base.interest)}</b><span>interest if nothing were parked</span></div></div>`:''}
  ${C?`<section class="panel"><h2>Park ₹${num(I.extra,0)} more each month, or invest it?</h2>
    <div class="grid"><div class="opt ${C.park.wealth>=C.invest.wealth?'win':''}"><div class="eyebrow">Park it in the overdraft</div><b>${LAKH(C.park.wealth)}</b><p class="sub">Loan ends ${yrs(more.months)} from now, ${C.park.months_saved} months sooner, saving ${LAKH(C.park.interest_saved)} of interest. After that, the EMI + extra go into investments until ${yrs(C.horizon_months)} from now. No risk, and the money can be withdrawn if you need it.</p></div>
    <div class="opt ${C.invest.wealth>C.park.wealth?'win':''}"><div class="eyebrow">Invest it at ${num(I.invest_return,1)}% a year</div><b>${LAKH(C.invest.wealth)}</b><p class="sub">After ${num(I.invest_tax,1)}% tax on gains, ${yrs(C.horizon_months)} from now (when the loan ends anyway). Before tax ${LAKH(C.invest.pre_tax)}. Returns are not guaranteed: equity can be down for years.</p></div></div>
    <p class="note">${C.breakeven_return!=null?`<b>Break-even: an investment has to earn about ${pct(C.breakeven_return,1,false)} a year</b>, every year, to beat parking at your ${num(I.rate,2)}% loan rate (after tax on its gains).`:''} Parking gives a sure ${num(I.rate,2)}%; equity has historically earned more over long periods, with deep falls along the way. For a let-out flat, interest you don't pay is also interest you can't deduct from rent, which trims the benefit of parking a little at higher tax slabs.</p></section>`:''}
  ${cur.rows?`<section class="panel"><h2>Year by year (today's parking)</h2><div class="tw"><table><thead><tr><th class="l">After</th><th>Principal left</th><th>Parked</th><th>Interest paid so far</th></tr></thead><tbody>${cur.rows.map(r=>`<tr><td class="l">${yrs(r.month)}</td><td>${INR(r.principal)}</td><td>${INR(r.parked)}</td><td>${INR(r.interest_so_far)}</td></tr>`).join('')}</tbody></table></div></section>`:''}`;
  $('#lsave').onclick=async()=>{try{await post('/api/me/loan',{principal:$('#lp').value,rate:$('#lr2').value,emi:$('#le2').value,tenure_months:$('#ltm').value,parked:$('#lpk').value,extra:$('#lx').value,invest_return:$('#li').value,invest_tax:$('#lt2').value});moneyView('loan')}catch(e){$('#lmsg').textContent=e.message}};
}
// ---------- My money: Tax ----------
async function mTax(m,nav){
  const d=await api('/api/me/tax'),S=d.settings||{},R=d.realised,E=d.estimate;
  const f=(id,l,v)=>`<label class="sub">${l}<input id="${id}" type="number" value="${v??''}"></label>`;
  m.innerHTML=nav+`<div class="tiles">
    <div class="tile"><b>${esc(d.fy)}</b><span>${d.days_left} days left (ends ${esc(d.fy_end)})</span></div>
    <div class="tile"><b class="${cls(R.equity_st)}">${INR(R.equity_st)}</b><span>short-term equity gains booked</span></div>
    <div class="tile"><b class="${cls(R.equity_lt)}">${INR(R.equity_lt)}</b><span>long-term equity gains booked</span></div>
    <div class="tile"><b>${INR(d.ltcg_room)}</b><span>tax-free long-term gain still available this year</span></div>
    <div class="tile"><b class="${E.tax?'down':''}">${INR(E.tax)}</b><span>estimated tax on gains so far (with cess)</span></div></div>${journalNote(d)}
  <div class="grid"><section class="panel"><h2>1 · Your yearly tax-free allowance</h2>${d.harvest.length?`<p class="sub">The first ₹1.25 lakh of long-term equity gains sold in a tax year is tax-free, and the unused part does not carry forward. ${INR(d.harvest_total)} of your unrealised gains would fit in what is left. The table shows how, taking your largest gains first; the order says nothing about the holdings themselves.</p><div class="tw"><table><thead><tr><th class="l">Holding</th><th>Tax-free gain</th><th>Tax saved</th></tr></thead><tbody>${d.harvest.map(h=>`<tr><td class="l"><b>${esc(sn(h.name))}</b><div class="sub">${num(h.units,h.unit==='units'?3:0)} ${esc(h.unit)} · ${INR(h.value)}</div></td><td>${INR(h.gain)}</td><td class="up">${INR(h.tax_saved_later)}</td></tr>`).join('')}</tbody></table></div><p class="note">Only units held over 12 months count. A gain uses the allowance only when it is sold, and any sale has costs: brokerage, STT and stamp duty, and for funds an exit load if any. This is tax arithmetic on your own figures, not a suggestion to buy or sell.</p>`:'<div class="empty">No long-term gains, or this year\'s allowance is already used.</div>'}</section>
  <section class="panel"><h2>2 · Unrealised losses and what they can offset</h2>${d.losses.length?`<p class="sub">Gains booked this year that losses could offset: ${INR(d.gains_to_offset.short)} short-term, ${INR(d.gains_to_offset.long_taxable)} long-term above the exemption.</p><div class="tw"><table><thead><tr><th class="l">Holding</th><th>Paper loss</th><th class="l">Can offset</th></tr></thead><tbody>${d.losses.map(l=>`<tr><td class="l"><b>${esc(sn(l.name))}</b><div class="sub">${num(l.units,l.unit==='units'?3:0)} ${esc(l.unit)} · ${l.term}-term</div></td><td class="down">${INR(l.loss)}</td><td class="l sub">${esc(l.offsets)}</td></tr>`).join('')}</tbody></table></div><p class="note">A loss counts for tax only once the holding is sold, and it is set against gains. Unused losses carry forward 8 years if you file on time. This lists what the rules allow, not a suggestion to sell.</p>`:'<div class="empty">No holdings at a loss.</div>'}</section></div>
  <section class="panel"><h2>Your details</h2><div class="form">
    <label class="sub">Tax slab %<select id="ts">${[0,5,10,15,20,25,30].map(s=>`<option ${((S.slab??30)==s)?'selected':''}>${s}</option>`).join('')}</select></label>
    ${f('tsg','Stock STCG booked this year ₹ (Console → Tax P&L)',S.stocks_stcg)}${f('tlg','Stock LTCG booked this year ₹',S.stocks_ltcg)}
    ${f('trent','Rent received this year ₹',S.rent)}${f('tmun','Municipal tax paid ₹',S.municipal)}${f('tint','Home-loan interest this year ₹',S.interest)}
    <button class="primary" id="tsave">Save</button></div>
    <p class="note">Mutual fund gains are worked out from your CAS transactions automatically (first-in, first-out). Stock gains you've already booked come from Zerodha Console → Reports → Tax P&L.</p></section>
  ${d.house_property?`<section class="panel"><h2>Rental income</h2><div class="tiles"><div class="tile"><b>${INR(d.house_property.net_annual_value)}</b><span>rent less municipal tax</span></div><div class="tile"><b>${INR(d.house_property.standard_deduction)}</b><span>30% standard deduction</span></div><div class="tile"><b>${INR(d.house_property.interest)}</b><span>loan interest deducted</span></div><div class="tile"><b class="${cls(d.house_property.income)}">${INR(d.house_property.income)}</b><span>income from house property</span></div></div>${d.house_property.note?`<p class="note">${esc(d.house_property.note)}</p>`:''}</section>`:''}
  <section class="panel"><h2>Unrealised gains by holding</h2><div class="tw"><table><thead><tr><th class="l">Holding</th><th>Short-term</th><th>Long-term</th><th class="l">Basis</th></tr></thead><tbody>${d.rows.map(r=>`<tr><td class="l"><b>${esc(sn(r.name))}</b><div class="sub">${esc(r.type)}</div></td><td class="${cls(r.st_gain)}">${INR(r.st_gain)}</td><td class="${cls(r.lt_gain)}">${INR(r.lt_gain)}</td><td class="l sub">${r.has_txns?(r.unit==='units'?'from CAS transactions':'Zerodha average price & long-term quantity'):'average price only (no purchase dates)'}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">Rules used: equity & equity-oriented funds 20% short-term (≤12 months), 12.5% long-term above ₹1.25 lakh a year; debt funds bought after 1 April 2023 at your slab; gold funds of funds long-term after 24 months at 12.5%; plus 4% cess. Unchanged by Budget 2026. Not modelled: pre-2018 grandfathering, surcharge. A planner, not a tax filing: confirm with your CA.</p></section>`;
  $('#tsave').onclick=async()=>{await post('/api/me/tax',{slab:$('#ts').value,stocks_stcg:$('#tsg').value,stocks_ltcg:$('#tlg').value,rent:$('#trent').value,municipal:$('#tmun').value,interest:$('#tint').value});moneyView('tax')};
}
// ---------- My money: Deposits ----------
async function mDeposits(m,nav){
  const d=await api('/api/me/deposits'),I=d.items||[];
  m.innerHTML=nav+`<div class="tiles"><div class="tile"><b>${LAKH(d.total)}</b><span>in FDs, bonds, PF and PPF</span></div><div class="tile"><b>${INR(d.yearly_interest)}</b><span>interest a year at today's rates (before tax)</span></div><div class="tile"><b>${I.filter(x=>x.days_left!=null&&x.days_left<=90).length}</b><span>maturing in the next 3 months</span></div></div>
  <section class="panel"><h2>Maturity calendar</h2>${I.length?`<div class="tw"><table><thead><tr><th class="l">Deposit</th><th>Value now</th><th>Rate</th><th>Matures</th><th>At maturity</th></tr></thead><tbody>${I.map(a=>`<tr><td class="l"><b>${esc(a.name||a.label)}</b><div class="sub">${esc(a.label)}</div></td><td>${INR(a.value)}</td><td>${a.rate?num(a.rate,2)+'%':'–'}</td><td class="${a.days_left!=null&&a.days_left<=90?'down':''}">${esc(a.maturity||'–')}${a.days_left!=null?`<div class="sub">${a.days_left} days</div>`:''}</td><td>${a.at_maturity?INR(a.at_maturity):'–'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Add FDs, bonds, EPF and PPF on the <a href="#/money/import">Import & accounts</a> page (with rate and maturity date).</div>'}
  <p class="note">"At maturity" assumes quarterly compounding from today's value. Compare today's rates on the <a href="#/safe">Bonds & FDs</a> tab before renewing.</p></section>`;
}

// ---------- Compare: where should ₹X go? (runs in the browser, public + local) ----------
// TOOLPAGE-BEGIN
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// TOOLPAGE-END
const ym=d=>d.slice(0,7),fyOf=m=>{const y=+m.slice(0,4),mo=+m.slice(5,7);return mo>=4?y:y-1};
const addM=(m,n)=>{let y=+m.slice(0,4),mo=+m.slice(5,7)-1+n;y+=Math.floor(mo/12);mo=((mo%12)+12)%12;return `${y}-${String(mo+1).padStart(2,'0')}`};
const mDiff=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7));
function xirrM(flows){// flows: [[monthIndex, amount]] monthly spacing
  const f=r=>flows.reduce((s,[t,a])=>s+a/Math.pow(1+r,t/12),0);let lo=-0.99,hi=5,fl=f(lo),fh=f(hi);if(!(fl*fh<0))return null;
  for(let i=0;i<120;i++){const mid=(lo+hi)/2,fm=f(mid);if(Math.abs(fm)<1e-6)return mid;if(fl*fm<0){hi=mid}else{lo=mid;fl=fm}}return (lo+hi)/2}
function simBasket(A,key,start,end,mode,amount,slab){
  const n=mDiff(start,end);if(n<1)return null;const R=A.rules;
  const flows=[],path=[];let invested=0;
  if(['fd','ppf','epf'].includes(key)){
    const rates=A.rates[key];let bal=0;
    for(let i=0;i<=n;i++){const m=addM(start,i);if(i>0){const r=(rates[fyOf(m)]??rates[Math.max(...Object.keys(rates).map(Number))])/100;bal*=key==='fd'?Math.pow(1+r*(1-slab)/4,1/3):Math.pow(1+r,1/12)}
      if(i<n&&(mode==='sip'||i===0)){bal+=amount;invested+=amount;flows.push([i,-amount])}path.push([m,bal])}
    flows.push([n,bal]);return {key,invested,pre:bal,tax:0,post:bal,xirr:xirrM(flows),path,dd:0}}
  if(key==='re_assume'){const P=A.re||{growth:5,rent:3,entry:7,exit:2};let units=0,cost=0;const g=Math.pow(1+P.growth/100,1/12),rr=P.rent/100/12*(1-slab*0.7);let price=1;
    for(let i=0;i<=n;i++){const m=addM(start,i);if(i>0){price*=g;units*=1+rr}if(i<n&&(mode==='sip'||i===0)){units+=amount*(1-P.entry/100)/price;cost+=amount;invested+=amount;flows.push([i,-amount])}path.push([m,units*price])}
    const pre=units*price*(1-P.exit/100),gain=pre-cost,tax=Math.max(0,gain)*(n>24?R.ltcg:slab)*(1+R.cess),post=pre-tax;flows.push([n,post]);return {key,invested,pre,tax,post,xirr:xirrM(flows),path,dd:0}}
  const s=A.series[key];if(!s||s.months[0]>start)return null;
  const idx=new Map(s.months.map((m,i)=>[m,s.values[i]]));const nav=m=>idx.get(m);if(nav(end)==null)return null;
  const lots=[];let peak=0,dd=0;const yl=s.yield?Math.pow(1+s.yield,1/12)-1:0;
  for(let i=0;i<=n;i++){const m=addM(start,i),v=nav(m);if(v==null)continue;if(v>peak)peak=v;dd=Math.min(dd,v/peak-1);
    if(yl&&i>0)lots.forEach(l=>l.u*=1+yl);
    if(i<n&&(mode==='sip'||i===0)){lots.push({i,u:amount/v,c:amount});invested+=amount;flows.push([i,-amount])}
    path.push([m,lots.reduce((t,l)=>t+l.u,0)*v])}
  const vEnd=nav(end),pre=lots.reduce((t,l)=>t+l.u,0)*vEnd;let st=0,lt=0;
  const ltMonths=['gold','intl','foreign'].includes(s.tax)?24:12;
  lots.forEach(l=>{const g=l.u*vEnd-l.c;if(s.tax==='debt'||n-l.i<=ltMonths)st+=g;else lt+=g});
  let tax=0;if(s.tax==='equity'||s.tax==='reit')tax=(Math.max(0,st)*R.stcg+Math.max(0,lt+Math.min(0,st)-R.ltcg_exempt)*R.ltcg)*(1+R.cess);
  else if(s.tax==='crypto')tax=Math.max(0,st+lt)*0.30*(1+R.cess);
  else tax=(Math.max(0,st)*slab+Math.max(0,lt)*R.ltcg)*(1+R.cess);
  const post=pre-tax;flows.push([n,post]);return {key,invested,pre,tax,post,xirr:xirrM(flows),path,dd}}
async function addStockSeries(A,t){const key='stk:'+t;if(A.series[key])return key;
  const ch=await api(`/api/chart?symbol=${encodeURIComponent(t)}`);const mk=mktOf(t);const byM=new Map();(ch.dates||[]).forEach((d,i)=>{if(ch.c[i]!=null)byM.set(d.slice(0,7),ch.c[i])});
  let fx=null;if(mk==='US'||mk==='CRYPTO'||mk==='CA'){const k=mk==='CA'?'cad_monthly':'usd_monthly';try{fx=(await api('/api/fx'))[k]}catch(e){}if(!fx)throw new Error(mk==='CA'?'No Canadian-dollar-to-rupee history available.':'No dollar-to-rupee history available.')}
  const months=[],values=[];[...byM.keys()].sort().forEach(m=>{if(m<'2013-01')return;let v=byM.get(m);if(fx){const r=fx[m];if(!r)return;v*=r}months.push(m);values.push(v)});
  if(months.length<24)throw new Error('Not enough history for that one.');
  A.series[key]={name:(ch.name||t.replace(/\.(NS|BO|TO)$/,''))+(fx?' (in ₹)':''),category:mk==='IN'?'Stock':mk==='US'?'US stock':mk==='CA'?'Canadian stock':mk==='CRYPTO'?'Crypto':'Index',tax:mk==='IN'?'equity':mk==='CRYPTO'?'crypto':'foreign',kind:'market',start:months[0],months,values};return key}
function inflation(A,start,end){let f=1;const n=mDiff(start,end);for(let i=1;i<=n;i++){const y=+addM(start,i).slice(0,4);f*=Math.pow(1+(A.cpi[y]??4.5)/100,1/12)}return Math.pow(f,12/Math.max(1,n))-1}
const bName=(A,k)=>({fd:'Bank FD (renewed yearly)',ppf:'PPF',epf:'EPF',re_assume:'Property (your assumptions)'}[k]||A.series[k]?.name||k);
async function compareView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading 13 years of history…</div>';
  let A;try{A=await api('/api/assets')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
    const lastM=Object.values(A.series).map(s=>s.months.at(-1)).sort().at(-1)||'2026-09';
  const S=LS.get('pd_cmp',{mode:'sip',amount:10000,start:'2016-01',end:lastM,slab:30,pick:A.default,hz:5});S.end=S.end>lastM?lastM:S.end;
  S.custom=S.custom||[];S.re=S.re||{growth:5,rent:3,entry:7,exit:2};A.re=S.re;
  for(const t of S.custom){try{await addStockSeries(A,t)}catch(e){}}
  const grp=k=>{if(['fd','ppf','epf'].includes(k))return 'Safe';const c=A.series[k]?.category||'';if(k==='re_assume'||/REIT/.test(c))return 'Real estate';if(/^stk:/.test(k)||/US index|Stock|US stock/.test(c))return 'Stocks & indices';if(/Gold|Crypto/.test(c))return 'Gold & crypto';if(/Gilt/.test(c))return 'Safe';return 'Mutual funds'};
  const allKeys=['fd','ppf','epf','re_assume',...Object.keys(A.series).sort((a,b)=>A.series[a].category.localeCompare(A.series[b].category)||A.series[a].name.localeCompare(A.series[b].name))];
  const GROUPS=['Safe','Mutual funds','Stocks & indices','Real estate','Gold & crypto'];
  const opt=k=>`<label class="pk"><input type="checkbox" value="${k}" ${S.pick.includes(k)?'checked':''}> ${esc(bName(A,k))}${A.series[k]?` <span class="sub">${esc(A.series[k].category)} · from ${esc(A.series[k].start)}</span>`:''}</label>`;
  m.innerHTML=`<header><div class="eyebrow">Compare · real history, after tax and inflation</div><h1>Where should your money have gone?</h1>
    <p class="sub" style="max-width:85ch">Pick an amount, a start date and what to compare. ZOSH works it out month by month from real past prices and rates, then takes off tax under today's rules. The past doesn't promise the future, but it shows the bad stretches as well as the good.</p></header>
  <section class="panel"><div class="form">
    <label class="sub">How<select id="cm"><option value="sip" ${S.mode==='sip'?'selected':''}>Monthly SIP</option><option value="lump" ${S.mode==='lump'?'selected':''}>One-time lump sum</option></select></label>
    <label class="sub">Amount ₹<input id="ca" type="number" value="${S.amount}"></label>
    <label class="sub">From<input id="cs" type="month" value="${S.start}" min="2013-02" max="${lastM}"></label>
    <label class="sub">To<input id="ce" type="month" value="${S.end}" min="2013-03" max="${lastM}"></label>
    <label class="sub">Your tax slab<select id="csl">${[0,5,10,15,20,30].map(x=>`<option ${x==S.slab?'selected':''}>${x}</option>`).join('')}</select></label></div>
    <details><summary class="sub">Choose what to compare (${S.pick.length} picked)</summary>
      ${GROUPS.map(g=>{const ks=allKeys.filter(k=>grp(k)===g);return ks.length?`<div class="pkg"><div class="navh" style="padding-left:0">${g}</div><div class="pks">${ks.map(opt).join('')}</div></div>`:''}).join('')}
      <div class="form" style="margin-top:12px"><label class="sub" style="flex:1 1 280px;max-width:420px">Add any stock, index or coin<input id="cadd" placeholder="e.g. HDFC Bank, Apple, Bitcoin" autocomplete="off" list="caddl"></label><datalist id="caddl"></datalist><button id="caddb">Add</button><span class="sub" id="caddm"></span></div>
      <div class="form" style="margin-top:4px"><span class="sub" style="align-self:center">Property (your assumptions):</span><label class="sub">Price rise %/yr<input id="reg" type="number" step="0.5" value="${S.re.growth}" style="width:90px"></label><label class="sub">Net rent %/yr<input id="rer" type="number" step="0.5" value="${S.re.rent}" style="width:90px"></label><label class="sub">Buying costs %<input id="ree" type="number" step="0.5" value="${S.re.entry}" style="width:90px"></label><label class="sub">Selling costs %<input id="rex" type="number" step="0.5" value="${S.re.exit}" style="width:90px"></label></div>
    </details></section>
  <div id="cres"></div>
  <section class="panel"><div class="row" style="justify-content:space-between"><h2>Was it luck? Every possible start date</h2><label class="sub">Holding period <select id="chz">${[3,5,7,10].map(x=>`<option ${x==S.hz?'selected':''}>${x}</option>`).join('')}</select> years</label></div><div id="croll"></div></section>
  <p class="note">${Object.values(A.notes).map(esc).join(' ')} Market baskets: equity funds taxed 20% if held ≤12 months, 12.5% above ₹1.25 lakh if longer; gold and international funds 12.5% after 24 months; gilt (debt) funds at your slab; plus 4% cess. A fund only appears from the month its Direct plan has data.</p>`;
  const run=()=>{S.mode=$('#cm').value;S.amount=+$('#ca').value||10000;S.start=$('#cs').value||S.start;S.end=$('#ce').value||S.end;S.slab=+$('#csl').value;S.hz=+$('#chz').value;
    S.pick=[...document.querySelectorAll('.pks input:checked')].map(x=>x.value);S.re={growth:+$('#reg').value||0,rent:+$('#rer').value||0,entry:+$('#ree').value||0,exit:+$('#rex').value||0};A.re=S.re;LS.set('pd_cmp',S);
    const sl=S.slab/100,infl=inflation(A,S.start,S.end);
    const res=S.pick.map(k=>simBasket(A,k,S.start,S.end,S.mode,S.amount,sl)).filter(Boolean).sort((a,b)=>b.post-a.post);
    const skipped=S.pick.filter(k=>!res.find(r=>r.key===k)).map(k=>bName(A,k));
    const fd=res.find(r=>r.key==='fd');const yrs=mDiff(S.start,S.end)/12;
    $('#cres').innerHTML=`<section class="panel"><h2>${S.mode==='sip'?`₹${num(S.amount,0)} a month`:`₹${num(S.amount,0)} once`} from ${esc(S.start)} to ${esc(S.end)} (${num(yrs,1)} years)</h2>
      ${res.length?`<div class="tw"><table class="ctab"><thead><tr><th class="l">Basket</th><th>Put in</th><th>In hand after tax</th><th>Yearly return after tax</th><th>After inflation</th><th>Worst fall on the way</th></tr></thead><tbody>
      ${res.map((r,i)=>`<tr><td class="l"><b>${i===0?'🏆 ':''}${esc(bName(A,r.key))}</b>${fd&&r.key!=='fd'?`<div class="sub ${r.post>=fd.post?'up':'down'}">${r.post>=fd.post?'+':''}${LAKH(r.post-fd.post)} vs FD</div>`:''}</td><td>${LAKH(r.invested)}</td><td><b>${LAKH(r.post)}</b>${r.tax?`<div class="sub">${LAKH(r.pre)} − ${LAKH(r.tax)} tax</div>`:''}</td><td class="${cls(r.xirr)}">${pct(r.xirr)}</td><td class="${cls(r.xirr!=null?(1+r.xirr)/(1+infl)-1:null)}">${r.xirr!=null?pct((1+r.xirr)/(1+infl)-1):'–'}</td><td class="${r.dd<-0.2?'down':''}">${r.dd?pct(r.dd,0):'–'}</td></tr>`).join('')}</tbody></table></div>
      <div class="chart" style="height:300px"><canvas id="cCmpB"></canvas></div>
      <p class="note">Inflation averaged ${pct(infl,1,false)} a year over this period. "Worst fall" is the deepest drop of the fund's NAV from a previous high during the period: what you'd have had to sit through.${skipped.length?` Not shown (no data that far back): ${skipped.map(esc).join(', ')}.`:''}${S.pick.includes('ppf')&&S.mode==='sip'&&S.amount*12>150000?' PPF accepts at most ₹1.5 lakh a year, so this PPF line is above the real limit.':''}</p>`:'<div class="empty">Pick at least one basket with data for this period.</div>'}</section>`;
    if(res.length&&window.Chart){const pal=['--c1','--c2','--c3','--c4','--c5','--c6','--c7','--c8'].map(css),ln=css('--line');Chart.defaults.color=css('--muted');
      const labels=res[0].path.map(p=>p[0]);const old=charts.find(x=>x.canvas&&x.canvas.id==='cCmpB');if(old){old.destroy();charts.splice(charts.indexOf(old),1)}
      charts.push(new Chart($('#cCmpB'),{type:'line',data:{labels,datasets:res.slice(0,7).map((r,i)=>{const mp=new Map(r.path);return{label:bName(A,r.key),data:labels.map(l=>mp.get(l)??null),borderColor:pal[i%pal.length],borderWidth:i<3?2:1.3,borderDash:i>=3?[4,3]:[],pointRadius:0,spanGaps:true}})},
        options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{boxWidth:12}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${LAKH(c.parsed.y)}`}}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8}},y:{grid:{color:ln},ticks:{callback:v=>LAKH(v)}}}}}))}
    roll(sl)};
  const roll=sl=>{const H=S.hz*12,out=[];const fdX={};
    const starts=[];for(let s='2013-02';mDiff(s,lastM)>=H;s=addM(s,1))starts.push(s);
    starts.forEach(s=>{const r=simBasket(A,'fd',s,addM(s,H),'sip',10000,sl);fdX[s]=r&&r.xirr});
    S.pick.forEach(k=>{const xs=[];let beat=0;starts.forEach(s=>{const r=simBasket(A,k,s,addM(s,H),'sip',10000,sl);if(r&&r.xirr!=null){xs.push(r.xirr);if(fdX[s]!=null&&r.xirr>fdX[s])beat++}});
      if(xs.length){const so=xs.slice().sort((a,b)=>a-b);out.push({k,n:xs.length,min:so[0],med:so[Math.floor(so.length/2)],max:so.at(-1),beat:beat/xs.length,neg:xs.filter(x=>x<0).length/xs.length})}});
    out.sort((a,b)=>b.med-a.med);
    $('#croll').innerHTML=out.length?`<p class="sub">A ${S.hz}-year monthly SIP started in every possible month since 2013, after tax. The spread shows how much the result depended on when you happened to start.</p><div class="tw"><table class="rtab"><thead><tr><th class="l">Basket</th><th>Start dates</th><th>Worst</th><th>Typical</th><th>Best</th><th>Beat FD</th><th>Lost money</th></tr></thead><tbody>${out.map(o=>`<tr><td class="l"><b>${esc(bName(A,o.k))}</b></td><td>${o.n}</td><td class="${cls(o.min)}">${pct(o.min)}</td><td class="${cls(o.med)}"><b>${pct(o.med)}</b></td><td class="${cls(o.max)}">${pct(o.max)}</td><td>${o.k==='fd'?'–':pct(o.beat,0,false)}</td><td class="${o.neg?'down':''}">${pct(o.neg,0,false)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Not enough history for this holding period.</div>'};
  m.querySelectorAll('input,select').forEach(x=>{if(x.id!=='cadd')x.onchange=run});
  let cT;$('#cadd').oninput=()=>{clearTimeout(cT);const v=$('#cadd').value.trim();if(v.length<2)return;cT=setTimeout(async()=>{try{const r=await api('/api/search?q='+encodeURIComponent(v));$('#caddl').innerHTML=(r||[]).slice(0,10).map(x=>`<option value="${esc(x.symbol)}">${esc(x.name||x.display)}</option>`).join('')}catch(e){}},250)};
  $('#caddb').onclick=async()=>{let v=$('#cadd').value.trim();if(!v)return;$('#caddm').textContent='Loading…';try{const r=await api('/api/search?q='+encodeURIComponent(v));const hit=(r||[]).find(x=>x.symbol.toUpperCase()===v.toUpperCase())||(r||[])[0];if(!hit)throw new Error('Not found among tracked stocks.');
    const key=await addStockSeries(A,hit.symbol);if(!S.custom.includes(hit.symbol))S.custom.push(hit.symbol);if(!S.pick.includes(key))S.pick.push(key);LS.set('pd_cmp',S);compareView()}catch(e){$('#caddm').innerHTML=`<span class="down">${esc(e.message)}</span>`}};
  run();
}
// ---------- Real estate (calculators run in the browser; your inputs stay in this browser) ----------
function emiOf(P,r,n){r=r/1200;return r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n}
async function realEstateView(){
  const m=$('#main');let A=null;try{A=await api('/api/assets')}catch(e){}
  let RE=null;try{RE=await api('/api/realestate')}catch(e){}
  const D=LS.get('pd_re',{price:8000000,down:20,rate:8.5,tenure:20,stamp:7,maint:3500,ptax:12000,rent:22000,rentg:5,priceg:5,inv:11,years:15,sell:2,
    cur:9000000,myrent:25000,mymaint:3500,myptax:12000,myint:340000,bought:'2019-06',paid:6000000});
  const f=(id,l,step='any')=>`<label class="sub">${l}<input id="re_${id}" type="number" step="${step}" value="${D[id]??''}"></label>`;
  const carryPanel=()=>{
    if(!RE||!RE.markets||!RE.markets.length)return '';
    const mk=RE.markets,be=RE.breakeven_price_growth||{};
    const worst=mk.filter(x=>x.carry_pct<0).length;
    return `<section class="panel"><h2>Does the rent cover the loan interest?</h2>
      <p class="sub">For each city: the rent you would earn in a year, less loan interest, running costs, empty months and tax, as a share of the price. Below zero means the owner pays in from their own pocket every month and only gains if the price rises enough. The EMI also repays the loan itself, so the monthly payment is bigger than the interest counted here.</p>
      <div class="tiles"><div class="tile"><b>${mk.length}</b><span>cities compared</span></div>
        <div class="tile"><b>${worst}</b><span>where rent does not cover the loan interest</span></div>
        <div class="tile"><b>${esc(mk[0].city)}</b><span>smallest gap between rent and loan interest</span></div></div>
      <div class="tw"><table><thead><tr><th class="l">City</th><th>Rent a year (gross yield)</th><th>Left after interest (carry)</th><th>Price rise needed to break even</th><th>Price / rent</th><th>Price / income</th><th>Last 12m growth</th></tr></thead><tbody>
      ${mk.map(x=>`<tr><td class="l"><b>${esc(x.city)}</b> <span class="sub">${esc(x.country)}</span></td>
        <td>${num(x.gross_yield_pct,2)}%</td>
        <td class="${x.carry_pct>0?'up':'down'}"><b>${x.carry_pct>0?'+':''}${num(x.carry_pct,2)}%</b></td>
        <td class="sub">${num(be[x.city]||0,2)}% a year</td>
        <td>${num(x.price_to_rent,1)} yrs</td><td>${num(x.price_to_income,1)} yrs</td>
        <td class="${(x.growth_12m||0)>0?'up':'down'}">${x.growth_12m==null?'–':pct(x.growth_12m/100)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="note">Yields and price ratios from Numbeo, growth from Knight Frank's Global House Price Index, snapshot ${esc(RE.as_of||'')}. Buying and foreign-ownership rules are a short summary — check with a local lawyer. Listed REITs (Embassy, Mindspace, Brookfield, and RWR for global) are on the Compare page.</p></section>`};
  m.innerHTML=`<header><div class="eyebrow">Real estate · your numbers stay in this browser</div><h1>Property: buy, rent, or invest?</h1>
    <p class="sub" style="max-width:85ch">Calculators for a home you're thinking of buying and for a flat you already own. Nothing is sent anywhere: the numbers are saved only in this browser.</p></header>
  ${carryPanel()}
  <section class="panel"><h2>Buy vs rent</h2><div class="form">${f('price','Flat price ₹')}${f('down','Down payment %')}${f('rate','Loan rate %','0.05')}${f('tenure','Loan years')}${f('stamp','Stamp duty + registration %','0.1')}${f('maint','Maintenance ₹/month')}${f('ptax','Property tax ₹/year')}${f('rent','Rent for a similar flat ₹/month')}${f('rentg','Rent rises % a year','0.5')}${f('priceg','Flat price rises % a year','0.5')}${f('inv','Renter invests at % a year','0.5')}${f('years','Compare after (years)')}${f('sell','Cost of selling %','0.5')}</div><div id="bvr"></div></section>
  <section class="panel"><h2>The flat you own</h2><div class="form">${f('cur','What it would sell for today ₹')}${f('myrent','Rent you get ₹/month')}${f('mymaint','Maintenance you pay ₹/month')}${f('myptax','Property tax ₹/year')}${f('myint','Home-loan interest this year ₹')}${f('paid','Total you paid (price + stamp duty + interiors) ₹')}<label class="sub">Bought in<input id="re_bought" type="month" value="${D.bought}"></label></div><div id="mine"></div></section>
  <div id="glob"></div>
  <p class="note">Pune typically charges about 6% stamp duty (including metro cess) plus 1% registration capped at ₹30,000; check the current rate for your area. Price growth is the biggest unknown: try a few values. Rental income is taxed after a 30% standard deduction; see My money → Tax for your own figures.</p>`;
  const calc=()=>{document.querySelectorAll('[id^=re_]').forEach(x=>{D[x.id.slice(3)]=x.type==='month'?x.value:+x.value});LS.set('pd_re',D);
    // buy vs rent, month by month
    const n=D.years*12,loanN=D.tenure*12,P=D.price*(1-D.down/100),emi=emiOf(P,D.rate,loanN),upfront=D.price*(D.down+D.stamp)/100;
    let bal=P,buyerPot=0,renterPot=upfront,rent=D.rent,price=D.price,rows=[],buyCost=0,rentCost=0;const r=D.rate/1200,ri=Math.pow(1+D.inv/100,1/12)-1;
    for(let i=1;i<=n;i++){const own=(bal>0?emi:0)+D.maint+D.ptax/12;if(bal>0){bal=Math.max(0,bal-(emi-bal*r))}
      renterPot=renterPot*(1+ri)+Math.max(0,own-rent);buyerPot=buyerPot*(1+ri)+Math.max(0,rent-own);buyCost+=own;rentCost+=rent;
      if(i%12===0){price*=1+D.priceg/100;rows.push({y:i/12,buyer:price*(1-D.sell/100)-bal+buyerPot,renter:renterPot,price,bal});rent*=1+D.rentg/100}}
    const L=rows.at(-1)||{};const win=L.buyer>=L.renter;
    $('#bvr').innerHTML=`<div class="tiles"><div class="tile"><b>${INR(emi)}</b><span>EMI (${INR(upfront)} paid upfront)</span></div><div class="tile"><b class="${win?'up':''}">${LAKH(L.buyer)}</b><span>buyer's wealth after ${D.years} yrs (flat minus loan, after selling cost)</span></div><div class="tile"><b class="${!win?'up':''}">${LAKH(L.renter)}</b><span>renter's wealth: down payment + monthly savings invested</span></div><div class="tile"><b>${win?'Buying':'Renting'}</b><span>leaves you ${LAKH(Math.abs(L.buyer-L.renter))} better off after ${D.years} years</span></div></div>
      <div class="chart" style="height:240px"><canvas id="cBvr"></canvas></div><p class="note">The renter invests the down payment, stamp duty and, each month, whatever owning would have cost above rent (EMI + maintenance + tax); once the loan is paid off and owning is cheaper than rent, the buyer invests that difference instead. Rent ${D.rent*12/D.price*100>=3?'is':'is only'} ${num(D.rent*12/D.price*100,1)}% of the price a year; Indian city flats often rent for 2–3%, which is why renting and investing often wins unless prices rise fast.</p>`;
    // the flat you own
    const gross=D.myrent*12,net=gross-D.mymaint*12-D.myptax,yrs=Math.max(0.1,mDiff(D.bought,new Date().toISOString().slice(0,7))/12);
    const cagr=Math.pow(D.cur/D.paid,1/yrs)-1;let idx=null;
    if(A&&A.series['120716']){const s=A.series['120716'],mp=new Map(s.months.map((x,i)=>[x,s.values[i]]));const a=mp.get(D.bought>=s.months[0]?D.bought:s.months[0]),b=s.values.at(-1);const from=D.bought>=s.months[0]?D.bought:s.months[0],iy=Math.max(0.1,mDiff(from,s.months.at(-1))/12);if(a)idx={value:D.paid*b/a,from,cagr:Math.pow(b/a,1/iy)-1}}
    $('#mine').innerHTML=`<div class="tiles"><div class="tile"><b>${pct(gross/D.cur,1,false)}</b><span>gross rental yield (rent ÷ today's value)</span></div><div class="tile"><b>${pct(net/D.cur,1,false)}</b><span>net yield after maintenance and property tax</span></div><div class="tile"><b class="${cls(cagr)}">${pct(cagr,1)}</b><span>price growth a year since ${esc(D.bought)}</span></div><div class="tile"><b class="${cls(cagr+net/D.cur)}">${pct(cagr+net/D.cur,1)}</b><span>total return a year (price + net rent, rough)</span></div>
      ${idx?`<div class="tile"><b>${LAKH(idx.value)}</b><span>the same ${LAKH(D.paid)} in a NIFTY 50 index fund from ${esc(idx.from)} (${pct(idx.cagr,1)} a year, no rent)</span></div>`:''}<div class="tile"><b class="${net-D.myint>=0?'up':'down'}">${INR(net-D.myint)}</b><span>rent left after costs and this year's loan interest</span></div></div>
      <p class="note">Rough comparison: it ignores rent you'd otherwise pay, loan leverage and taxes. A flat earns rent and the index fund doesn't; the index fund can be sold in a day, a flat can take months.</p>`;
    if(window.Chart){const old=charts.find(x=>x.canvas&&x.canvas.id==='cBvr');if(old){old.destroy();charts.splice(charts.indexOf(old),1)}const ln=css('--line');Chart.defaults.color=css('--muted');
      charts.push(new Chart($('#cBvr'),{type:'line',data:{labels:rows.map(x=>'Yr '+x.y),datasets:[{label:'Buy',data:rows.map(x=>x.buyer),borderColor:css('--accent'),borderWidth:2,pointRadius:0},{label:'Rent and invest',data:rows.map(x=>x.renter),borderColor:css('--fg'),borderWidth:2,borderDash:[4,3],pointRadius:0}]},
        options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{boxWidth:12}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${LAKH(c.parsed.y)}`}}},scales:{x:{grid:{display:false}},y:{grid:{color:ln},ticks:{callback:v=>LAKH(v)}}}}}))}};
  m.querySelectorAll('[id^=re_]').forEach(x=>x.oninput=calc);calc();globalRE($('#glob'),D);
}

// ---------- My money in the browser (public site): everything stays in this browser's storage ----------
const ME_KEY='kosh_me_v1';
const meLoad=()=>{const d=LS.get(ME_KEY,null)||{};return {holdings:[],networth:{assets:[],liabilities:[]},goals:[],loan:{},tax:{},snapshots:[],imports:[],...d}};
const meSave=d=>{try{localStorage.setItem(ME_KEY,JSON.stringify(d))}catch(e){throw new Error('This browser blocked saving (private window or storage full).')}};
const ASSET_TYPES={epf:['EPF / PF','Debt'],ppf:['PPF','Debt'],nps:['NPS','Mixed'],fd:['Fixed deposit','Debt'],rd:['Recurring deposit','Debt'],bond:['Bonds / G-secs','Debt'],sgb:['Sovereign gold bond','Gold'],gold:['Gold (physical)','Gold'],cash:['Savings / cash','Cash'],property:['Property','Real estate'],insurance:['Insurance (cash value)','Debt'],other:['Other','Other']};
const LIAB_TYPES={home_loan:'Home loan',car_loan:'Car loan',personal_loan:'Personal loan',credit_card:'Credit card dues',other:'Other loan'};
const uid=()=>Math.random().toString(36).slice(2,12);
const today=()=>new Date().toISOString().slice(0,10);
const _cache={};
async function getJSON(u){if(_cache[u])return _cache[u];const r=await fetch(u);if(!r.ok)throw new Error('missing');return _cache[u]=r.json()}
async function mfHistory(code){const k='kosh_nav_'+code,c=LS.get(k,null);if(c&&Date.now()-c.at<12*3600e3)return c.d;
  let d={};try{d=await getJSON(`https://api.mfapi.in/mf/${code}`)}catch(e){}
  let rows=(d.data||[]).map(r=>[r.date.split('-').reverse().join('-'),+r.nav]).filter(r=>r[1]>0).reverse();
  if(!rows.length){        // the NAV service limits how often it answers: fall back to this site's own saved NAVs for the funds it follows
    try{const p=await getJSON(`api/px/${code}.MF.json`);rows=p.d.map((x,i)=>[x,p.c[i]]).filter(r=>r[1]>0)}catch(e){}
    if(!rows.length)throw new Error('No NAV for fund '+code);
    return {name:c?.d?.name,cat:c?.d?.cat,rows}}
  const out={name:d.meta?.scheme_name,cat:d.meta?.scheme_category,rows};try{LS.set(k,{at:Date.now(),d:out})}catch(e){}return out}
async function priceOf(t){
  if(/\.MF$/.test(t)){try{const h=await mfHistory(t.split('.')[0]);const l=h.rows.at(-1);return {last:l[1],date:l[0],cur:'₹',name:h.name}}catch(e){return null}}
  try{const a=await getJSON(`api/analyze/${SKEY(t)}.json`);const s=a.summary||{};return {last:s.last_close,date:s.last_date,cur:mktOf(t)==='IN'?'₹':mktOf(t)==='CA'?'C$':'$',name:a.name,rep:a}}catch(e){return null}}
async function fxRate(){try{return (await getJSON('api/fx.json')).usd_inr||null}catch(e){return null}}
async function cadRate(){try{return ((await getJSON('api/fx.json')).rates||{}).CAD||null}catch(e){return null}}
const FUNDCAT=[[/index|etf|nifty|sensex/i,'Index',null],[/small\s*cap/i,'Small Cap','147623'],[/large\s*(&|and)\s*mid/i,'Large & Mid Cap','147625'],[/mid\s*cap/i,'Mid Cap','147622'],[/large\s*cap|bluechip|top 100/i,'Large Cap','120716'],[/flexi|multi\s*cap|diversified/i,'Flexi / Multi Cap','147625'],[/elss|tax\s*saver|long term equity/i,'ELSS (tax saver)','147625'],[/value|contra|dividend yield/i,'Value / Contra','147625'],[/focus/i,'Focused','147625'],[/balanced advantage|dynamic asset|hybrid|equity\s*(&|and)\s*debt|multi asset|aggressive|arbitrage/i,'Hybrid',null],[/gold|silver|precious/i,'Gold / Silver',null],[/liquid|overnight|money market|gilt|bond|debt|duration|credit|banking (&|and) psu|corporate/i,'Debt',null],[/technology|pharma|health|bank|infra|consumption|manufactur|defen|psu|energy|thematic|sector/i,'Sector / Theme','147625']];
const YNAME={'120716':'NIFTY 50 index fund','147622':'Midcap 150 index fund','147623':'Smallcap 250 index fund','147625':'NIFTY 500 index fund'};
const fundCat=n=>{for(const [re,c,y] of FUNDCAT)if(re.test(n||''))return [c,y];return ['Other equity','147625']};
function holdingClass(h,cat){if(h.kind==='mf')return cat==='Debt'?'Debt funds':cat==='Hybrid'?'Hybrid funds':cat==='Gold / Silver'?'Gold':'Equity funds';
  if(h.kind==='gold')return 'Gold';const m=mktOf(h.ticker);return m==='US'?'US equity':m==='CA'?'Canadian equity':m==='CRYPTO'?'Crypto':'Indian equity'}
async function valued(d){const fx=await fxRate(),cad=await cadRate();const rows=[],missing=[];
  for(const h of d.holdings){const p=await priceOf(h.ticker);const last=p?.last??h.price_manual;if(last==null){missing.push(h.ticker);continue}
    const hm=mktOf(h.ticker),usd=['US','CRYPTO'].includes(hm),ca=hm==='CA';const rate=usd?(fx||h.fx_manual||null):ca?(cad||null):1;if(rate==null){missing.push(h.ticker+(ca?' (no C$→₹ rate)':' (no $→₹ rate)'));continue}
    const value=last*h.qty*rate,cost=(h.avg_price||last)*h.qty*rate;
    rows.push({...h,display:h.kind==='mf'?sn(h.name||p?.name||h.ticker):h.ticker.replace(/\.(NS|BO|TO)$/,'').replace(/-USD$/,''),name:h.name||p?.name||h.ticker,last,currency:usd?'$':ca?'C$':'₹',value,pnl:h.avg_price?value-cost:null,pnl_pct:h.avg_price?value/cost-1:null,rep:p?.rep,last_date:p?.date,market:mktOf(h.ticker)})}
  const total=rows.reduce((s,r)=>s+r.value,0);rows.forEach(r=>r.weight=total?r.value/total:0);return {rows,total,missing,fx}}
function projectGoal(g,classes){const t=new Date(),w=new Date(g.date||Date.now()+3.15e11);const m=Math.max(0,(w.getFullYear()-t.getFullYear())*12+w.getMonth()-t.getMonth());
  let infl=+(g.inflation??6),ret=+(g.return??10);infl=infl>1?infl/100:infl;ret=ret>1?ret/100:ret;const tf=(+g.target||0)*Math.pow(1+infl,m/12);
  let pv=+(g.saved||0);if(g.link)pv=(classes[g.link]||0)*(+(g.share||100))/100;const mo=+(g.monthly||0);
  const fv=(pv,mo,r,n)=>{const i=Math.pow(1+r,1/12)-1,G=Math.pow(1+i,n);return i?pv*G+mo*(G-1)/i:pv+mo*n};
  const need=(()=>{if(m<=0)return Math.max(0,tf-pv);const i=Math.pow(1+ret,1/12)-1,G=Math.pow(1+i,m),rest=tf-pv*G;return rest<=0?0:(i?rest*i/(G-1):rest/m)})();
  const lands=fv(pv,mo,ret,m);return {...g,months:m,target_future:tf,projected:lands,on_track:lands>=tf,needed_monthly:need,gap:tf-lands,pv,ret_used:ret,infl_used:infl,scenarios:{worse:fv(pv,mo,ret-0.03,m),better:fv(pv,mo,ret+0.02,m)}}}
async function meNetworth(d){const v=await valued(d);const classes={},rows=[];
  v.rows.forEach(r=>{const c=holdingClass(r,r.kind==='mf'?fundCat(r.name)[0]:null);classes[c]=(classes[c]||0)+r.value;rows.push({name:r.display,class:c,value:r.value,source:r.source})});
  d.networth.assets.forEach(a=>{const c=(ASSET_TYPES[a.type]||['','Other'])[1];classes[c]=(classes[c]||0)+(+a.value||0)});
  const assets=Object.values(classes).reduce((s,x)=>s+x,0),debt=d.networth.liabilities.reduce((s,x)=>s+(+x.outstanding||0),0);
  const out={assets,liabilities:debt,net_worth:assets-debt,market_value:v.total,classes,rows,items:d.networth,missing_prices:v.missing,asset_types:ASSET_TYPES,liability_types:LIAB_TYPES};
  const month=today().slice(0,7);if(assets>0){d.snapshots=d.snapshots.filter(x=>x.month!==month).concat([{month,date:today(),net_worth:Math.round(out.net_worth),assets:Math.round(assets),liabilities:Math.round(debt)}]).slice(-240);meSave(d)}
  out.snapshots=d.snapshots;out.goals=d.goals.map(g=>projectGoal(g,classes));return out}
async function meHoldings(d){const v=await valued(d);let rr={};try{(await getJSON('api/names.json')).forEach(x=>rr[x.symbol]=x.rr)}catch(e){}
  const rows=v.rows.map(r=>{const rep=r.rep||{};
    return {...r,rep:undefined,analysed:rep.summary?.last_date,rr:rr[r.ticker]||null,flags:[]}}).sort((a,b)=>b.value-a.value);
  const sectors={},kinds={};rows.forEach(r=>{const s=r.sector||({mf:'Mutual funds',gold:'Gold',us:'US stocks',ca:'Canadian stocks',crypto:'Crypto',etf:'ETFs'}[r.kind])||'Stocks';sectors[s]=(sectors[s]||0)+r.value;kinds[r.kind]=(kinds[r.kind]||0)+r.value});
  const hhi=rows.reduce((s,r)=>s+r.weight*r.weight,0);
  return {holdings:rows,total:v.total,missing:v.missing,risk:null,concentration:{effective_n:hhi?1/hhi:null},sectors,kinds,imports:d.imports.slice(-6),flags_checked:null,usd_inr:v.fx}}
function cagrOf(rows,yrs){if(!rows.length)return null;const end=new Date(rows.at(-1)[0]),start=new Date(end);start.setDate(start.getDate()-Math.round(365.25*yrs));
  if(new Date(rows[0][0])>new Date(start.getTime()+10*864e5))return null;let a=null;for(const r of rows){if(new Date(r[0])<=start)a=r;else break}return a?Math.pow(rows.at(-1)[1]/a[1],1/yrs)-1:null}
function rollBeat(f,b){const mb=new Map(b.map(r=>[r[0],r[1]]));const j=f.filter(r=>mb.has(r[0])).map(r=>[r[1],mb.get(r[0])]);const w=252*3;if(j.length<w+252)return null;
  const d=[];for(let i=w;i<j.length;i+=5){const fr=Math.pow(j[i][0]/j[i-w][0],1/3)-1,br=Math.pow(j[i][1]/j[i-w][1],1/3)-1;d.push(fr-br)}if(d.length<20)return null;
  const s=d.slice().sort((a,b)=>a-b);return {beat_share:d.filter(x=>x>0).length/d.length,median_gap:s[Math.floor(s.length/2)],windows:d.length}}
async function meMF(d){const H=d.holdings.filter(h=>h.kind==='mf'||/\.MF$/.test(h.ticker));if(!H.length)return {funds:[]};
  const funds=[];let total=0;const hist={};
  for(const h of H){const code=h.ticker.split('.')[0];let F;try{F=await mfHistory(code)}catch(e){continue}hist[h.ticker]=F.rows;const last=F.rows.at(-1)[1],value=last*h.qty;total+=value;
    const name=h.name||F.name,[cat,yk]=fundCat(name);let Y=null;if(yk){try{Y=(await mfHistory(yk)).rows}catch(e){}}
    const row={ticker:h.ticker,name,plan:/direct/i.test(name)?'Direct':'Regular',category:cat,units:h.qty,nav:last,value,cost:h.avg_price?h.avg_price*h.qty:null,yardstick:yk?YNAME[yk]:null};
    row.pnl=row.cost?value-row.cost:null;[1,3,5].forEach(y=>{row['r'+y]=cagrOf(F.rows,y);row['y'+y]=Y?cagrOf(Y,y):null});row.rolling=Y?rollBeat(F.rows,Y):null;
    const fl=[];if(row.plan==='Regular')fl.push('Regular plan: you pay a distributor commission every year. The Direct plan of the same fund costs less.');
    if(row.rolling&&row.rolling.beat_share<0.4)fl.push(`Beat its index fund in only ${Math.round(row.rolling.beat_share*100)}% of 3-year periods.`);
    if(row.r3!=null&&row.y3!=null&&row.r3<row.y3-0.02)fl.push(`3-year return ${(row.r3*100).toFixed(1)}% vs ${(row.y3*100).toFixed(1)}% for the index fund.`);row.flags=fl;funds.push(row)}
  funds.forEach(f=>f.weight=total?f.value/total:0);
  let corr=null;const pairs=[];const T=funds.map(f=>f.ticker);
  if(T.length>1){const ret=t=>{const r=hist[t],cut=new Date(r.at(-1)[0]);cut.setFullYear(cut.getFullYear()-1);const m=new Map();for(let i=1;i<r.length;i++)if(new Date(r[i][0])>=cut)m.set(r[i][0],r[i][1]/r[i-1][1]-1);return m};
    const R=Object.fromEntries(T.map(t=>[t,ret(t)]));const cc=(a,b)=>{const ks=[...R[a].keys()].filter(k=>R[b].has(k));if(ks.length<120)return null;const x=ks.map(k=>R[a].get(k)),y=ks.map(k=>R[b].get(k));const mx=x.reduce((s,v)=>s+v,0)/x.length,my=y.reduce((s,v)=>s+v,0)/y.length;let sxy=0,sx=0,sy=0;x.forEach((v,i)=>{sxy+=(v-mx)*(y[i]-my);sx+=(v-mx)**2;sy+=(y[i]-my)**2});return sxy/Math.sqrt(sx*sy)};
    const M=T.map(a=>T.map(b=>a===b?1:cc(a,b)));corr={tickers:T,names:funds.map(f=>f.name),matrix:M.map(r=>r.map(v=>v==null?null:Math.round(v*100)/100))};
    for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)if(M[i][j]!=null&&M[i][j]>=0.93)pairs.push({a:funds[i].name,b:funds[j].name,corr:M[i][j]})}
  const bc={};funds.forEach(f=>bc[f.category]=(bc[f.category]||0)+f.weight);
  return {funds:funds.sort((a,b)=>b.value-a.value),total,xirr:null,correlation:corr,same_job:pairs,by_category:bc,regular_count:funds.filter(f=>f.plan==='Regular').length}}
// loan planner (same maths as the desktop app)
function loanSim(P,rate,emi,S=0,park=0,max=600){const r=rate/1200;let tot=0;const rows=[];for(let m=1;m<=max;m++){S+=park;const base=Math.max(0,P-S),i=base*r;if(emi<=i&&base>0)return {months:null,error:"The EMI doesn't cover the interest."};P=Math.max(0,P-(emi-i));tot+=i;if(m%12===0||P<=S)rows.push({month:m,principal:Math.round(P),parked:Math.round(S),interest_so_far:Math.round(tot)});if(P<=S){const e=new Date();e.setMonth(e.getMonth()+m);return {months:m,interest:tot,parked_left:S-P,rows,end:e.toISOString().slice(0,7)+'-01'}}}return {months:null,interest:tot,rows,error:'Not paid off within 50 years.'}}
const fvM=(mo,n,r,st=0)=>{const i=Math.pow(1+r,1/12)-1,G=Math.pow(1+i,n);return st*G+(i?mo*(G-1)/i:mo*n)};
const afterTax=(mo,n,r,t)=>{if(n<=0)return 0;const p=fvM(mo,n,r);return p-Math.max(0,p-mo*n)*t};
function loanPlan(I){const P=+I.principal,rate=+I.rate,emi=+I.emi,park=+(I.parked||0),x=+(I.extra||0),ir=(+(I.invest_return??11))/100,it=(+(I.invest_tax??12.5))/100;
  const base=loanSim(P,rate,emi,0),now=loanSim(P,rate,emi,park),more=x?loanSim(P,rate,emi,park,x):null;const out={inputs:I,no_parking:base,current:now,park_extra:more};
  if(base.months&&now.months)out.current_saves={interest:base.interest-now.interest,months:base.months-now.months};
  if(more&&more.months&&now.months){const m=now.months,free=m-more.months;const pw=r=>afterTax(emi+x,free,r,it)+Math.max(0,more.parked_left||0),iw=r=>afterTax(x,m,r,it)+Math.max(0,now.parked_left||0);
    let lo=0,hi=0.4,be=null;if(iw(0)-pw(0)>0)be=0;else if(iw(hi)-pw(hi)>=0){for(let k=0;k<60;k++){const mid=(lo+hi)/2;if(iw(mid)-pw(mid)<0)lo=mid;else hi=mid}be=(lo+hi)/2}
    out.compare={horizon_months:m,park:{wealth:pw(ir),interest_saved:now.interest-more.interest,months_saved:m-more.months},invest:{wealth:iw(ir),pre_tax:fvM(x,m,ir)},breakeven_return:be}}return out}
function emiFor(P,rate,n){const r=rate/1200;return r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n}
async function meTax(d){const S=d.tax||{},slab=(S.slab??30)/100,now=new Date(),fy0=now.getMonth()>=3?now.getFullYear():now.getFullYear()-1;
  const v=await valued(d);const rows=[];v.rows.forEach(r=>{if(r.market==='IN'&&r.avg_price){const lt=Math.min(r.qty,r.lt_qty||0),st=r.qty-lt;rows.push({ticker:r.ticker,name:r.name,kind:r.kind==='gold'?'gold_etf':'equity',type:r.kind==='gold'?'Gold ETF':'Stock / ETF',value:r.value,last:r.last,st_gain:st*(r.last-r.avg_price),lt_gain:lt*(r.last-r.avg_price),lt_units:lt,st_units:st,unit:'shares',has_txns:r.lt_qty!=null})}
    else if(r.kind==='mf'&&r.avg_price){rows.push({ticker:r.ticker,name:r.name,kind:'equity',type:'Mutual fund',value:r.value,last:r.last,st_gain:(r.last-r.avg_price)*r.qty,lt_gain:0,lt_units:0,st_units:r.qty,unit:'units',has_txns:false})}});
  const G=gainsBooked(S,journalGains()),R={equity_st:G.st,equity_lt:G.lt,debt:0,gold_st:0,gold_lt:0};
  let st=Math.max(0,R.equity_st),lt=R.equity_lt;if(R.equity_st<0)lt=Math.max(0,lt+R.equity_st);const E={tax:(st*0.2+Math.max(0,lt-125000)*0.125)*1.04};
  const room=Math.max(0,125000-Math.max(0,R.equity_lt));let left=room;const harvest=[];
  rows.filter(r=>r.kind==='equity'&&r.lt_gain>0&&r.lt_units>0).sort((a,b)=>b.lt_gain-a.lt_gain).forEach(r=>{if(left<=0)return;const pu=r.lt_gain/r.lt_units,take=Math.min(r.lt_units,left/pu),g=take*pu;harvest.push({name:r.name,ticker:r.ticker,units:take,unit:r.unit,gain:g,value:take*r.last,tax_saved_later:g*0.125*1.04});left-=g});
  const losses=[];rows.forEach(r=>{if(r.st_gain<0)losses.push({name:r.name,ticker:r.ticker,loss:r.st_gain,term:'short',offsets:'any gains',units:r.st_units,unit:r.unit});if(r.lt_gain<0)losses.push({name:r.name,ticker:r.ticker,loss:r.lt_gain,term:'long',offsets:'long-term gains only',units:r.lt_units,unit:r.unit})});
  let hp=null;if(S.rent){const nav=Math.max(0,S.rent-(S.municipal||0)),inc=nav*0.7-(S.interest||0);hp={net_annual_value:nav,standard_deduction:nav*0.3,interest:S.interest||0,income:inc,note:inc<0?'A loss from a let-out flat can reduce your other income by up to ₹2 lakh a year in the old regime (the rest carries forward 8 years); in the new regime it can\'t reduce salary income.':''}}
  const fe=new Date(fy0+1,2,31);return {fy:`FY ${fy0}-${String(fy0+1).slice(2)}`,fy_end:`${fy0+1}-03-31`,days_left:Math.ceil((fe-now)/864e5),slab,settings:S,realised:R,journal:G.journal,estimate:E,ltcg_room:room,harvest,harvest_total:room-left,losses:losses.sort((a,b)=>a.loss-b.loss).slice(0,12),gains_to_offset:{short:st,long_taxable:Math.max(0,lt-125000)},rows,house_property:hp}}
function meDeposits(d){const out=d.networth.assets.filter(a=>['fd','rd','bond','sgb','ppf','epf','nps'].includes(a.type)).map(a=>{const v=+a.value||0,r=+a.rate||0;const row={...a,label:ASSET_TYPES[a.type][0],yearly_interest:v*r/100};
  if(a.maturity){const days=Math.round((new Date(a.maturity)-new Date(today()))/864e5);row.days_left=days;if(r&&['fd','rd'].includes(a.type))row.at_maturity=v*Math.pow(1+r/400,4*Math.max(0,days/365.25))}return row}).sort((a,b)=>(a.maturity||'9999').localeCompare(b.maturity||'9999'));
  return {items:out,total:out.reduce((s,x)=>s+(+x.value||0),0),yearly_interest:out.reduce((s,x)=>s+x.yearly_interest,0)}}
// imports (parsed here; the file never leaves the browser)
const nrm=c=>String(c??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const numv=x=>{if(x==null)return null;if(typeof x==='number')return x;const s=String(x).replace(/[₹$,\s]/g,'');if(!s||s==='-')return null;const n=+s;return isNaN(n)?null:n};
function csvRows(text){const out=[];let row=[],cell='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else if(ch==='"')q=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);out.push(row);row=[];cell=''}else cell+=ch}if(cell||row.length){row.push(cell);out.push(row)}return out}
async function readTable(file){if(/\.xlsx?$/i.test(file.name)){if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the Excel reader. Save the file as CSV and try again.'));document.head.appendChild(s)});
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true})}
  return csvRows((await file.text()).replace(/^﻿/,''))}
function findHeader(rows,must){for(let i=0;i<Math.min(rows.length,40);i++){const r=(rows[i]||[]).map(nrm);if(must.every(m=>r.some(c=>c.includes(m))))return {head:r,body:rows.slice(i+1)}}return null}
const colOf=(head,...names)=>{for(const n of names){const i=head.indexOf(n);if(i>=0)return i}for(const n of names){const i=head.findIndex(c=>c.includes(n));if(i>=0)return i}return -1};
const stockT=s=>s.trim().toUpperCase().replace(/-(BE|BZ|BL|SM|ST|Z|X|XT|T|E|IL|RR|GB|EQ)$/,'')+'.NS';
const kindOf=s=>/GOLD|SILVER/.test(s)&&(/BEES|ETF/.test(s)||s.endsWith('GOLD'))?'gold':/BEES$|ETF$|IETF$|^MON100|^MAFANG/.test(s)?'etf':'stock';
async function parseZerodhaFile(file){const rows=await readTable(file);let t=findHeader(rows,['symbol','average price']);const out=[];
  if(t){const H=t.head,sym=colOf(H,'symbol'),avg=colOf(H,'average price'),sec=colOf(H,'sector'),lt=colOf(H,'quantity long term');const qs=H.map((c,i)=>c.startsWith('quantity')&&!c.includes('long term')?i:-1).filter(i=>i>=0);
    t.body.forEach(r=>{const s=String(r[sym]??'').trim();if(!s||/^total/i.test(s))return;const q=qs.reduce((a,i)=>a+(numv(r[i])||0),0);if(!q)return;out.push({ticker:stockT(s),symbol:s,qty:q,avg_price:numv(r[avg]),sector:sec>=0&&r[sec]?String(r[sec]):null,lt_qty:lt>=0?numv(r[lt]):null,kind:kindOf(s.toUpperCase()),source:'zerodha'})})}
  else{t=findHeader(rows,['instrument','avg']);if(!t)throw new Error('Couldn\'t find the holdings table. Use Console → Portfolio → Holdings → Download.');const H=t.head,ins=colOf(H,'instrument'),q=colOf(H,'qty'),avg=colOf(H,'avg cost','avg');
    t.body.forEach(r=>{const s=String(r[ins]??'').trim(),n=numv(r[q]);if(s&&n)out.push({ticker:stockT(s),symbol:s,qty:n,avg_price:numv(r[avg]),kind:kindOf(s.toUpperCase()),source:'zerodha'})})}
  if(!out.length)throw new Error('No holdings found in that file.');return out}
async function parseCsvFile(file){const rows=await readTable(file);let t=null;for(const m of [['symbol','qu'],['ticker','qu'],['symbol','shares'],['stock','qu'],['instrument','qty'],['scheme','units'],['fund','units']]){t=findHeader(rows,m);if(t)break}
  if(!t)throw new Error('Need columns for symbol (or fund code), quantity and, ideally, average price.');const H=t.head,sym=colOf(H,'symbol','ticker','amfi','scheme code','code','stock','instrument'),q=colOf(H,'quantity','qty','shares','units'),avg=colOf(H,'average price','avg price','avg cost','average cost','avg nav','buy price','avg'),cur=colOf(H,'currency');
  const out=[];t.body.forEach(r=>{let s=String(r[sym]??'').trim().toUpperCase();const n=numv(r[q]);if(!s||!n)return;
    const tk=/^\d{5,6}(\.MF)?$/.test(s)?s.replace('.MF','')+'.MF':csvTicker(s,cur>=0?r[cur]:'');
    out.push({ticker:tk,symbol:s,qty:n,avg_price:avg>=0?numv(r[avg]):null,kind:/\.MF$/.test(tk)?'mf':mktOf(tk)==='US'?'us':mktOf(tk)==='CA'?'ca':mktOf(tk)==='CRYPTO'?'crypto':'stock',source:'csv'})});if(!out.length)throw new Error('No holdings found in that file.');return out}
function replaceSrc(d,src,rows){d.holdings=d.holdings.filter(h=>(h.source||'manual')!==src).concat(rows);d.imports=d.imports.concat([{source:src,rows:rows.length,at:new Date().toISOString().slice(0,16).replace('T',' ')}]).slice(-50)}
async function meApi(ep,path,opt){const d=meLoad(),body=opt&&opt.body&&!(opt.body instanceof FormData)?JSON.parse(opt.body):{},post=opt&&opt.method==='POST';
  const q=new URL(path,'http://x').searchParams;
  if(ep==='me/networth')return meNetworth(d);
  if(ep==='me/holdings')return meHoldings(d);
  if(ep==='me/mf')return meMF(d);
  if(ep==='me/deposits')return meDeposits(d);
  if(ep==='me/check')return {started:false,message:'On the website, prices update with each daily refresh of the site. Open the desktop app for live checks and the filings scan.'};
  if(ep==='me/import'){const fd=opt.body,k=fd.get('kind'),f=fd.get('file');if(k==='cas')throw new Error('The CAS PDF is read by the desktop app. On the website, add funds with "Add a holding by hand" below, or upload a CSV of fund code, units and average NAV.');
    const rows=k==='zerodha'?await parseZerodhaFile(f):await parseCsvFile(f);replaceSrc(d,k,rows);meSave(d);return {imported:rows.length,kind:k}}
  if(ep==='me/import_rows'){const src=body.source||'file';replaceSrc(d,src,body.holdings||[]);d.networth.assets=d.networth.assets.filter(a=>a.source!==src).concat((body.deposits||[]).map(x=>({...x,id:uid(),source:src,updated:today()})));meSave(d);return {imported:(body.holdings||[]).length+(body.deposits||[]).length}}
  if(ep==='me/holding'&&post){const t=String(body.ticker||'').trim().toUpperCase();if(!t||!(+body.qty>0))throw new Error('Enter a symbol or fund code and a quantity above zero.');
    const tk=/^\d{5,6}$/.test(t)?t+'.MF':t.endsWith('.MF')||t.includes('.')||t.startsWith('^')||t.endsWith('-USD')?t:t+'.NS';
    d.holdings=d.holdings.filter(h=>h.ticker!==tk);if(body.action!=='remove')d.holdings.push({ticker:tk,qty:+body.qty,avg_price:body.avg_price?+body.avg_price:null,price_manual:body.price?+body.price:null,name:body.name||null,kind:tk.endsWith('.MF')?'mf':mktOf(tk)==='US'?'us':mktOf(tk)==='CA'?'ca':mktOf(tk)==='CRYPTO'?'crypto':'stock',source:'manual'});meSave(d);return {holdings:d.holdings}}
  if(ep==='me/clear'){if(body.source==='all'){localStorage.removeItem(ME_KEY);localStorage.removeItem(ALKEY);alertBar();return {ok:true}}replaceSrc(d,body.source,[]);meSave(d);return {ok:true}}
  if(ep==='me/item'){const kind=body.kind||'asset',key=kind==='asset'?'assets':'liabilities';delete body.kind;
    if(body.action==='remove'){d.networth[key]=d.networth[key].filter(x=>x.id!==body.id)}else{if(kind==='asset'&&!body.value)throw new Error('Enter the current value.');if(kind==='liability'&&!body.outstanding)throw new Error('Enter the amount still owed.');
      const it=Object.fromEntries(Object.entries(body).filter(([k,v])=>v!==''&&v!=null&&k!=='action'));['value','rate','emi','outstanding'].forEach(k=>{if(k in it)it[k]=+it[k]});it.updated=today();it.id=it.id||uid();d.networth[key]=d.networth[key].filter(x=>x.id!==it.id).concat([it])}
    meSave(d);return d.networth}
  if(ep==='me/goal'){if(body.action==='remove')d.goals=d.goals.filter(x=>x.id!==body.id);else{if(!body.name||!body.target||!body.date)throw new Error('A goal needs a name, an amount and a date.');const g={...body,id:body.id||uid()};['target','inflation','return','monthly','saved'].forEach(k=>{if(g[k]!==''&&g[k]!=null)g[k]=+g[k]});d.goals=d.goals.filter(x=>x.id!==g.id).concat([g])}meSave(d);return d.goals}
  if(ep==='me/loan'){if(post){const k={};['principal','rate','emi','parked','extra','invest_return','invest_tax','tenure_months'].forEach(x=>{if(body[x]!==''&&body[x]!=null)k[x]=+body[x]});if(k.principal&&k.rate&&!k.emi&&k.tenure_months)k.emi=Math.round(emiFor(k.principal,k.rate,k.tenure_months));d.loan=k;meSave(d)}
    let I=d.loan;if(!I.principal){const hl=d.networth.liabilities.find(x=>x.type==='home_loan');if(hl)I={principal:hl.outstanding,rate:hl.rate,emi:hl.emi,parked:0,extra:10000}}
    if(I.principal&&I.rate&&I.emi){const o=loanPlan(I);o.inputs=I;return o}return {inputs:I}}
  if(ep==='me/tax'){if(post){const t={...d.tax};['slab','stocks_stcg','stocks_ltcg','rent','municipal','interest'].forEach(k=>{if(k in body)t[k]=body[k]===''?null:+body[k]});d.tax=t;meSave(d)}return meTax(d)}
  throw new Error(LIVE_ONLY)}
function meExport(){const blob=new Blob([JSON.stringify({...meLoad(),price_alerts:myAlerts()},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`zosh-backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
async function meRestore(file){const d=JSON.parse(await file.text());if(!d||!Array.isArray(d.holdings))throw new Error('That isn\'t a ZOSH backup file.');const {price_alerts:P,...me}=d;if(Array.isArray(P)){const ids=new Set(P.map(a=>a&&a.id));alSave([...myAlerts().filter(a=>!ids.has(a.id)),...P].slice(0,AL.MAX))}meSave({...meLoad(),...me})}

// ---------- Import from any app: CSV / Excel from any broker, fund platform or bank ----------
const ROLE={
  symbol:['symbol','ticker','trading symbol','tradingsymbol','instrument','scrip','stock symbol','nse symbol','nse code','bse code','scrip code','security code','stock code'],
  name:['name','company','company name','stock name','security name','security','scheme name','fund name','scheme','instrument name','description','holding','asset name','particulars','fund'],
  isin:['isin','isin code','isin no'],
  code:['amfi','amfi code','scheme code','fund code'],
  qty:['quantity','qty','shares','units','balance units','no of shares','no of units','holding qty','available qty','net qty','closing units','current units','total units','quantity available','holdings','qty available','total quantity','closing balance'],
  avg:['average price','avg price','avg cost','avg buy price','average buy price','buy price','avg nav','average nav','purchase nav','cost price','average cost','buy avg','avg rate','purchase price','average cost price','avg trading price'],
  invested:['invested','invested value','invested amount','buy value','cost value','purchase value','amount invested','investment','total cost','cost','purchase amount','invested amt','total investment','amount'],
  value:['current value','market value','value','present value','cur val','valuation','current amount','market val','total value'],
  price:['ltp','last price','current price','close','closing price','nav','current nav','market price','last traded price','prev close','previous closing price'],
  type:['type','asset class','asset type','category','instrument type','segment','product','asset','security type'],
  exch:['exchange','exch'],
  cur:['currency'],
  sector:['sector','industry'],
  principal:['principal','principal amount','deposit amount','fd amount','deposit','amount deposited'],
  rate:['interest rate','rate','roi','rate of interest','interest rate %','coupon','coupon rate'],
  maturity:['maturity date','maturity','matures on','due date'],
  start:['start date','deposit date','opening date','booking date','value date','open date'],
  matamt:['maturity amount','maturity value'],
  bank:['bank','bank name','institution','issuer'],
  lt:['quantity long term','long term qty','lt qty']};
function roleOf(h){h=nrm(h);if(!h)return null;for(const [r,syn] of Object.entries(ROLE))if(syn.includes(h))return r;
  for(const [r,syn] of Object.entries(ROLE))if(syn.some(x=>x.length>3&&h.includes(x)))return r;return null}
function pickHeader(rows){let best=null;for(let i=0;i<Math.min(rows.length,60);i++){const r=rows[i]||[];const roles=r.map(roleOf).filter(Boolean);const u=new Set(roles);
  const sc=u.size+(u.has('qty')||u.has('principal')?2:0)+(u.has('symbol')||u.has('name')||u.has('isin')?2:0);if(u.size>=2&&(!best||sc>best.sc))best={i,sc}}return best?best.i:-1}
async function readAnyTable(file){if(/\.xlsx?$/i.test(file.name))return readTable(file);let t=(await file.text()).replace(/^\ufeff/,'');
  const first=t.split(/\r?\n/).slice(0,10).join('\n');const sep=(first.match(/\t/g)||[]).length>(first.match(/,/g)||[]).length?'\t':(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',';
  if(sep!==',')return t.split(/\r?\n/).map(l=>l.split(sep));return csvRows(t)}
let _isin=null;async function isinMaps(){if(_isin)return _isin;try{_isin=await (STATIC?getJSON('api/isin.json'):api('/api/isin'))}catch(e){_isin={eq:{},mf:{},eq_names:{},mf_names:{}}}return _isin}
const fdTypeRe=/fixed deposit|\bfd\b|term deposit|recurring|\brd\b|deposit/i,mfTypeRe=/mutual|fund|\bmf\b|scheme|sip/i,bondTypeRe=/bond|g-?sec|debenture|ncd|sgb|t-?bill/i;
const looksFund=s=>/\bfund\b|scheme|direct|regular|growth|idcw|\bplan\b|index fund|fof\b/i.test(s||'');
function normName(s){return String(s||'').toLowerCase().replace(/limited|ltd\.?|\bthe\b|inc\.?|corporation|corp\.?|&|\./g,' ').replace(/[^a-z0-9]+/g,' ').trim()}
async function parseAny(file){
  const rows=await readAnyTable(file);const hi=pickHeader(rows);if(hi<0)throw new Error('Couldn\'t find a table with a name or symbol and a quantity in that file.');
  const head=rows[hi].map(x=>String(x??''));const roles=head.map(roleOf);const idx={};roles.forEach((r,i)=>{if(r&&idx[r]==null)idx[r]=i});
  const qtyCols=head.map((h,i)=>nrm(h).startsWith('quantity')&&!nrm(h).includes('long term')&&!nrm(h).includes('t1')?i:-1).filter(i=>i>=0);
  const M=await isinMaps();const nameToSym={};Object.entries(M.eq_names||{}).forEach(([s,n])=>nameToSym[normName(n)]=s);
  const out={holdings:[],deposits:[],unresolved:[],skipped:0,columns:Object.fromEntries(Object.entries(idx).map(([r,i])=>[r,head[i]]))};
  const cell=(r,k)=>idx[k]!=null?r[idx[k]]:null;
  for(const r of rows.slice(hi+1)){if(!r||r.every(c=>c==null||String(c).trim()===''))continue;
    const name=String(cell(r,'name')??'').trim(),sym=String(cell(r,'symbol')??'').trim(),isin=String(cell(r,'isin')??'').trim().toUpperCase(),code=String(cell(r,'code')??'').trim(),type=String(cell(r,'type')??'');
    if(/^(total|grand total|sub ?total)/i.test(name||sym)){continue}
    let qty=qtyCols.length>1?qtyCols.reduce((a,i)=>a+(numv(r[i])||0),0):numv(cell(r,'qty'));
    const principal=numv(cell(r,'principal')),rate=numv(cell(r,'rate')),mat=cell(r,'maturity');
    // fixed deposits and bonds held at a bank
    if((principal||(!qty&&numv(cell(r,'value'))))&&(fdTypeRe.test(type)||fdTypeRe.test(name)||(idx.rate!=null&&idx.maturity!=null&&!qty))){
      const val=numv(cell(r,'value'))||principal;if(!val){out.skipped++;continue}
      out.deposits.push({type:bondTypeRe.test(type+' '+name)?'bond':/recurring|\brd\b/i.test(type+' '+name)?'rd':'fd',name:[cell(r,'bank'),name||(type&&type.length<40?type:'')].filter(Boolean).join(' ').trim()||'Fixed deposit',value:val,rate:rate,maturity:toISO(mat)});continue}
    if(!qty){out.skipped++;continue}
    let avg=numv(cell(r,'avg'));const inv=numv(cell(r,'invested'));if(!avg&&inv)avg=inv/qty;
    const price=numv(cell(r,'price'));
    let ticker=null,kind='stock';
    const isFund=/^\d{5,6}$/.test(code)||isin.startsWith('INF')||mfTypeRe.test(type)||(!sym&&looksFund(name));
    if(isFund){kind='mf';const c=/^\d{5,6}$/.test(code)?code:(M.mf||{})[isin];if(c)ticker=c+'.MF'}
    else{const ex=String(cell(r,'exch')??'').toUpperCase(),cur=String(cell(r,'cur')??'').toUpperCase();
      if(isin.startsWith('INE')&&(M.eq||{})[isin])ticker=M.eq[isin]+'.NS';
      else if(sym){const s=sym.toUpperCase().replace(/\s+/g,'');ticker=brokerTicker(s,ex,cur,isin,stockT)}
      else if(name){const n=normName(name);const hit=nameToSym[n]||Object.entries(nameToSym).find(([k])=>k.startsWith(n)||n.startsWith(k))?.[1];if(hit)ticker=hit+'.NS'}
      if(ticker)kind=/GOLD|SILVER/.test(ticker)&&/BEES|ETF/.test(ticker)?'gold':mktOf(ticker)==='US'?'us':mktOf(ticker)==='CA'?'ca':mktOf(ticker)==='CRYPTO'?'crypto':kindOf(ticker.replace(/\.(NS|BO)$/,''))}
    const row={ticker,name:name||sym||isin,qty,avg_price:avg||null,price_manual:price||null,kind,isin:isin||null,sector:cell(r,'sector')?String(cell(r,'sector')):null,lt_qty:numv(cell(r,'lt'))};
    if(ticker)out.holdings.push(row);else out.unresolved.push(row)}
  return out}
function toISO(v){if(v==null||v==='')return null;if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return isNaN(d)?null:d.toISOString().slice(0,10)}
  const s=String(v).trim();let m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];const d=new Date(s);return isNaN(d)?null:d.toISOString().slice(0,10)}
async function resolveFundByName(n){try{const r=await fetch('https://api.mfapi.in/mf/search?q='+encodeURIComponent(sn(n).slice(0,60))).then(x=>x.json());const want=/regular/i.test(n)?/regular/i:/direct/i;
  const c=r.find(x=>want.test(x.schemeName)&&/growth/i.test(x.schemeName)&&!/idcw|dividend/i.test(x.schemeName))||r[0];return c?String(c.schemeCode):null}catch(e){return null}}
function importPreviewHTML(P,src){const H=P.holdings,D=P.deposits,U=P.unresolved;const k=x=>H.filter(h=>h.kind===x).length;
  return `<div class="ipv"><div class="ipv-sum"><b>Found in ${esc(src)}:</b> ${k('stock')+k('etf')+k('gold')} stocks/ETFs · ${k('mf')} mutual funds · ${k('us')} US stocks${k('ca')?` · ${k('ca')} Canadian stocks`:''} · ${D.length} deposits${U.length?` · <span class="down">${U.length} need a symbol</span>`:''}${P.skipped?` · ${P.skipped} rows skipped`:''}</div>
  <div class="tw"><table><thead><tr><th class="l">Name</th><th class="l">Type</th><th class="l">Matched to</th><th>Qty</th><th>Avg price</th></tr></thead><tbody>
  ${H.slice(0,60).map(h=>`<tr><td class="l">${esc(sn(h.name))}</td><td class="l">${esc({stock:'Stock',etf:'ETF',gold:'Gold ETF',mf:'Mutual fund',us:'US stock',ca:'Canadian stock',crypto:'Crypto'}[h.kind]||h.kind)}</td><td class="l"><b>${esc(h.ticker)}</b></td><td>${num(h.qty,h.qty%1?3:0)}</td><td>${h.avg_price?num(h.avg_price):'–'}</td></tr>`).join('')}
  ${D.map(d=>`<tr><td class="l">${esc(d.name)}</td><td class="l">${esc(d.type.toUpperCase())}</td><td class="l sub">${d.rate?num(d.rate,2)+'%':''} ${d.maturity?'· matures '+esc(d.maturity):''}</td><td>–</td><td>${INR(d.value)}</td></tr>`).join('')}
  ${U.map((u,i)=>`<tr><td class="l">${esc(u.name)}</td><td class="l">${u.kind==='mf'?'Mutual fund':'Stock'}</td><td class="l"><input class="ufix" data-i="${i}" placeholder="${u.kind==='mf'?'fund code e.g. 122639':'symbol e.g. TCS'}" style="width:170px"></td><td>${num(u.qty,u.qty%1?3:0)}</td><td>${u.avg_price?num(u.avg_price):'–'}</td></tr>`).join('')}
  </tbody></table></div><p class="note">Columns used: ${Object.entries(P.columns).map(([r,c])=>`${esc(r)} ← “${esc(c)}”`).join(', ')}. Rows without a match are skipped unless you type a symbol or fund code.</p>
  <div class="row"><button class="primary" id="ipgo">Import ${H.length+D.length} items</button><button id="ipno">Cancel</button><span class="sub" id="ipmsg"></span></div></div>`}
async function runAnyImport(file,box){box.innerHTML='<div class="loading"><div class="spin"></div>Reading the file in your browser…</div>';
  let P;try{P=await parseAny(file)}catch(e){box.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  for(const u of P.unresolved.slice())if(u.kind==='mf'){const c=await resolveFundByName(u.name);if(c){u.ticker=c+'.MF';P.holdings.push(u);P.unresolved.splice(P.unresolved.indexOf(u),1)}}
  const src='file:'+file.name.replace(/\.[^.]+$/,'').slice(0,40);box.innerHTML=importPreviewHTML(P,file.name);
  $('#ipno').onclick=()=>{box.innerHTML=''};
  $('#ipgo').onclick=async()=>{document.querySelectorAll('.ufix').forEach(inp=>{const v=inp.value.trim().toUpperCase();if(!v)return;const u=P.unresolved[+inp.dataset.i];u.ticker=/^\d{5,6}$/.test(v)?v+'.MF':(v.includes('.')||v.endsWith('-USD')?v:v+'.NS');if(u.ticker.endsWith('.MF'))u.kind='mf';P.holdings.push(u)});
    try{const r=await post('/api/me/import_rows',{source:src,holdings:P.holdings.map(h=>({...h,source:src})),deposits:P.deposits});$('#ipmsg').innerHTML=`<b class="up">Imported ${r.imported} items.</b> <a href="#/money/holdings">See holdings</a>`;$('#ipgo').disabled=true}catch(e){$('#ipmsg').innerHTML=`<span class="down">${esc(e.message)}</span>`}}}

// ---------- Live watch ----------
async function liveView(){
  const m=$('#main');
  if(STATIC){m.innerHTML=`<header><div class="eyebrow">Live</div><h1>What is matching right now</h1>
    <p class="sub" style="max-width:85ch">This tab polls live prices and re-checks every pattern against today's unfinished bar. It needs the desktop app, because the online demo is a read-only snapshot rebuilt after each close.</p>
    <div class="empty">${esc(LIVE_ONLY)}</div>
    <p class="note">In the desktop app this page shows a live chart for each stock you watch, every pattern matching right now, a shaded prediction cone built from the same setup's past outcomes, and a record of whether those predictions actually came true.</p></header>`;return}
  let W=LS.get('pd_live',null);if(!Array.isArray(W)||!W.length)W=(ST.watchlist||[]).slice(0,12);
  let secs=+(LS.get('pd_live_secs',2))||2;
  let up=+(LS.get('pd_live_up',5))||5;          // upstream refresh, seconds
  let timer=null,tick=null,left=secs,busy=false,sel=W[0]||null;
  let LWC=null,cs=null,coneSeries=[],lastBar=null,lastChart=null,chartSym=null;
  const chip=(s,i)=>`<span class="chip">${esc(s)}<button data-x="${i}" title="remove">×</button></span>`;
  m.innerHTML=`<header><div class="eyebrow">Live · real chart, live patterns, and a prediction you can grade later</div>
    <h1>What is matching right now</h1>
    <p class="sub" style="max-width:90ch">The current price is folded into today's unfinished bar and every pattern is re-checked against it. Click a row for its live chart, with a <b>shaded cone</b> of what followed past occurrences of the same setup — drawn from today forward. A row is <b>triggered</b> when a pattern fires on that bar and <b>forming</b> when it is close, with the distance still to go.</p></header>
    <section class="panel"><div class="row" style="justify-content:space-between;align-items:flex-end">
      <div class="row" style="flex-wrap:wrap;gap:6px" id="lvchips"></div>
      <div class="row"><input id="lvadd" placeholder="Add a ticker (TCS.NS, AAPL)" style="min-width:190px">
      <button id="lvaddb">Add</button></div></div>
      <div class="row" style="margin-top:10px;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <div class="row"><span class="sub">Screen</span>
          <div class="seg" id="lvsecs">${[1,2,5,15].map(s=>`<button data-s="${s}" class="${s===secs?'on':''}">${s}s</button>`).join('')}</div>
          <span class="sub">Prices</span>
          <div class="seg" id="lvup">${[5,15,30,60].map(s=>`<button data-s="${s}" class="${s===up?'on':''}">${s}s</button>`).join('')}</div>
          <button id="lvpause">Pause</button></div>
        <div class="sub" id="lvstatus">starting…</div></div>
      <p class="note" style="margin-top:8px">The screen refreshes as often as you like because it reads this machine. The <b>Prices</b> setting is how often the app is allowed to ask the market — the free feed will refuse if asked too hard, and the app slows itself down automatically if it starts getting refused. A free quote is also not tick-by-tick, and a trigger on an unfinished bar can un-trigger before the close.</p>
    </section>
    <div id="lvout"><div class="loading"><div class="spin"></div>Getting live prices…</div></div>
    <div id="lvchart"></div>
    <div id="lvlog"></div>`;
  const drawChips=()=>{$('#lvchips').innerHTML=W.map(chip).join('')||'<span class="sub">No tickers yet.</span>';
    document.querySelectorAll('#lvchips [data-x]').forEach(b=>b.onclick=()=>{W.splice(+b.dataset.x,1);LS.set('pd_live',W);drawChips();poll()})};
  const rowHtml=r=>{
    if(!r.ok)return `<tr><td class="l"><b>${esc(r.display)}</b>${mk(r.market)}</td><td colspan="3" class="sub">${esc(r.error||'unavailable')}</td></tr>`;
    const q=r.quote||{},C=r.currency_symbol||'';
    const t=(r.triggered||[]).map(x=>{
      const v=x.policy_verdict||'',c2=v==='trade'?'up':v==='demote'?'down':'';
      return `<div><b class="${c2}">${esc(x.name)}</b> <span class="sub">${esc(x.grade||'')}${x.expectancy_R!=null?` · ${Rbit(x.expectancy_R)} net`:''}${x.call?` · ${esc(x.call)}`:''}</span></div>`}).join('');
    const f=(r.forming||[]).map(x=>{
      const g=x.gap!=null?`${x.gap>0?'+':''}${num(x.gap,2)} ${esc(x.gap_unit||'')}`:esc(x.forming_text||'');
      return `<div class="sub">${esc(x.name)} — ${g}</div>`}).join('');
    return `<tr data-s="${esc(r.symbol)}" class="${r.symbol===sel?'on':''}" style="cursor:pointer">
      <td class="l"><b>${esc(r.display)}</b>${mk(r.market)}</td>
      <td><b>${C}${num(q.last,2)}</b>${r.stale?' <span class="sub" title="last quote failed">stale</span>':''}</td>
      <td class="${(q.change||0)>=0?'up':'down'}"><b>${q.change==null?'–':pct(q.change)}</b><div class="sub">prev ${num(q.previous_close,2)}</div></td>
      <td class="l">${t||(f?`<div class="sub">${(r.forming||[]).length} forming</div>`:'<span class="sub">no pattern near</span>')}${f?`<div style="margin-top:4px">${f}</div>`:''}
        ${r.provisional?'<div class="sub" style="margin-top:4px">provisional bar — may change before the close</div>':''}</td></tr>`};
  const killChart=()=>{coneSeries.forEach(s=>{try{LWC&&LWC.removeSeries(s)}catch(e){}});coneSeries=[];
    if(LWC){try{LWC.remove()}catch(e){}}LWC=null;cs=null;chartSym=null;lastBar=null};
  const drawChart=async(sym,silent)=>{
    const host=$('#lvchart');
    if(!sym){host.innerHTML='';return}
    const hz=LS.get('pd_cone_days',63);
    let d;try{d=await api(`/api/live/chart?symbol=${encodeURIComponent(sym)}&bars=160&days=${hz}&source=${encodeURIComponent(LS.get('pd_cone','analogs'))}`)}
    catch(e){host.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
    if(!window.LightweightCharts){host.innerHTML='<div class="err">Chart library could not load.</div>';return}
    const P=d.prediction||{},C=d.currency_symbol||'';
    if(!silent||chartSym!==sym){
      killChart();chartSym=sym;
      host.innerHTML=`<section class="panel"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
          <h2>${esc(d.display)} <span class="sub">${esc(d.quote&&d.quote.currency||'')}</span></h2>
          <div class="row"><span class="sub">Over</span>
            <select id="lvdays">${[[1,'1 day'],[10,'10 days'],[15,'15 days'],[21,'1 month'],[63,'3 months'],[126,'6 months'],[252,'1 year']].map(([v,l])=>`<option value="${v}" ${v===LS.get('pd_cone_days',63)?'selected':''}>${l}</option>`).join('')}</select>
            <span class="sub">built from</span>
            <select id="lvcone">${['analogs',...(d.patterns&&d.patterns.triggered||[]).map(x=>x.pattern),...(d.patterns&&d.patterns.forming||[]).map(x=>x.pattern)]
              .filter((v,i,a)=>a.indexOf(v)===i).map(v=>`<option value="${esc(v)}" ${v===LS.get('pd_cone','analogs')?'selected':''}>${esc(v==='analogs'?'Look-alike price paths':v)}</option>`).join('')}</select></div></div>
        <div id="lvchartbox" style="height:380px"></div>${LWC_CREDIT}
        <div id="lvpred"></div></section>`;
      $('#lvcone').onchange=e=>{LS.set('pd_cone',e.target.value);drawChart(sym,false)};
      $('#lvdays').onchange=e=>{LS.set('pd_cone_days',+e.target.value);drawChart(sym,false)};
      LWC=LightweightCharts.createChart($('#lvchartbox'),{layout:{background:{color:'transparent'},textColor:'#888'},grid:{vertLines:{visible:false},horzLines:{color:'rgba(128,128,128,.15)'}},rightPriceScale:{borderVisible:false},timeScale:{borderVisible:false},crosshair:{mode:1}});
      cs=LWC.addCandlestickSeries({upColor:'#26a69a',downColor:'#ef5350',borderVisible:false,wickUpColor:'#26a69a',wickDownColor:'#ef5350'});
      cs.setData((d.bars||[]).map(b=>({time:b.time,open:b.open,high:b.high,low:b.low,close:b.close})));
      lastBar=(d.bars||[]).slice(-1)[0]||null;
      // the prediction cone: a shaded band and a dashed median, drawn forward
      if(P.median){
        const band=(lo,hi,colour)=>[LWC.addLineSeries({color:colour,lineWidth:1,lineStyle:2,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false}),
                                    LWC.addLineSeries({color:colour,lineWidth:1,lineStyle:2,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false})];
        const light='rgba(90,140,255,0.35)',mid='rgba(90,140,255,0.7)';
        const [b10,b90]=band();b10.setData(P.band10);b90.setData(P.band90);
        const [b25,b75]=band();b25.setData(P.band25);b75.setData(P.band75);
        const med=LWC.addLineSeries({color:'rgba(90,140,255,0.95)',lineWidth:2,lineStyle:2,priceLineVisible:false,lastValueVisible:false,title:'prediction'});
        med.setData(P.median);
        coneSeries=[b10,b90,b25,b75,med];
        LWC.timeScale().fitContent();
      }
      const o=(P.outcome)||{};
      $('#lvpred').innerHTML=P.median?`<div class="fnote" style="margin-top:10px">
        <span><b>Shaded cone:</b> what followed ${esc(P.label||P.source)} over the next <b>${P.days}</b> sessions — ${P.n} past cases, drawn forward from today's ${C}${pnum(d.bars.slice(-1)[0].close)}. The dashed line is the median path, the lighter lines the middle 50% and the outer 80%.</span>
        <span>On the barrier the app trades (<b>${esc(o.barrier||'')}</b>): <b class="${cls(o.expectancy_R)}">${Rbit(o.expectancy_R)}</b> per trade vs a matched control of <b>${Rbit(o.control_R)}</b> — an edge of <b class="${cls(o.edge_R)}">${Rbit(o.edge_R)}</b>${o.edge_net!=null?` (${Rbit(o.edge_net)} after costs)`:''}${o.t!=null?`, t=${num(o.t,2)}`:''}.</span>
        <span>${esc(P.verdict||'')}</span>
        <span class="sub">${esc(P.caveat||'')}</span></div>`:'<p class="sub">No usable past cases for this setup, so no cone can be drawn.</p>';
    } else if(d.bars&&d.bars.length&&cs){
      // silent update: just move the last candle
      const b=d.bars.slice(-1)[0];cs.update({time:b.time,open:b.open,high:b.high,low:b.low,close:b.close});lastBar=b;
    }
    return d;
  };
  const drawLog=async()=>{
    let L;try{L=await api('/api/live/log')}catch(e){return}
    const rows=(L.by_pattern||[]).slice(0,6).map(p=>`<tr><td class="l">${esc(p.pattern)}</td><td>${p.n}</td>
      <td class="${p.win>=0.5?'up':'down'}">${pct(p.win,0,false)}</td><td class="${p.expectancy_R>0?'up':'down'}">${Rbit(p.expectancy_R)}</td></tr>`).join('');
    $('#lvlog').innerHTML=`<section class="panel"><h2>Did the predictions come true?</h2>
      <p class="sub">Every pattern that <b>triggers</b> while you are watching is written down with the price at that moment, then graded only once the full holding period has actually elapsed — same gap-filled barrier, same matched control as the study. This is the app marking its own homework.</p>
      <div class="tiles"><div class="tile"><b>${L.total||0}</b><span>logged</span></div>
        <div class="tile"><b>${L.resolved||0}</b><span>resolved</span></div>
        <div class="tile"><b>${L.open||0}</b><span>still open</span></div>
        ${L.ready?`<div class="tile"><b class="${L.win>=0.5?'up':'down'}">${pct(L.win,0,false)}</b><span>came true</span></div>
        <div class="tile"><b class="${(L.edge_net||0)>0?'up':'down'}">${Rbit(L.edge_net)}</b><span>net edge per trade</span></div>`:''}</div>
      ${rows?`<div class="tw"><table><thead><tr><th class="l">Pattern</th><th>n</th><th>Came true</th><th>Net per trade</th></tr></thead><tbody>${rows}</tbody></table></div>`:''}
      <p class="note">${esc(L.message||'')}</p>
      <div class="row"><button id="lvresolve">Grade any that have matured</button></div></section>`;
    const b=$('#lvresolve');if(b)b.onclick=async()=>{b.disabled=true;b.textContent='Grading…';
      try{const r=await api('/api/live/log/resolve',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
        b.textContent=`Graded ${r.resolved||0}`;drawLog()}catch(e){b.textContent='Failed';b.disabled=false}};
  };
  const draw=async(force)=>{
    if(busy)return;busy=true;
    try{
      const u='/api/live?symbols='+encodeURIComponent(W.join(','))+'&interval='+up+(force?'&fresh=1':'');
      const d=await api(u);
      const s=d.summary||{},ms=d.market_state||{},f=d.feed||{};
      const openTxt=Object.entries(ms).map(([k,v])=>`${k} ${v.open?'open':'closed'}${v.local_time?' '+v.local_time:''}`).join(' · ');
      $('#lvout').innerHTML=`<section class="panel"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
          <h2>${s.triggered||0} triggered · ${s.forming||0} forming · ${s.quiet||0} quiet${s.errors?` · ${s.errors} unavailable`:''}</h2>
          <span class="sub">${esc(openTxt)}</span></div>
        <div class="tw"><table><thead><tr><th class="l">Stock</th><th>Price</th><th>Today</th><th class="l">Patterns right now</th></tr></thead>
        <tbody>${(d.rows||[]).map(rowHtml).join('')}</tbody></table></div>
        <p class="note">Prices refresh every ${f.effective_interval||up}s${f.last_error?` · the feed is backing off (${esc(f.last_error)})`:''}. ${esc(d.note||'')} A row with no pattern near it is the normal case.</p></section>`;
      document.querySelectorAll('#lvout tr[data-s]').forEach(tr=>tr.onclick=()=>{sel=tr.dataset.s;drawChart(sel,false);draw(true)});
      // push the freshest price straight onto the open chart, so the candle moves
      // every screen tick rather than only when the upstream feed refreshes
      const r=(d.rows||[]).find(x=>x.symbol===sel);
      if(r&&r.ok&&r.quote&&cs&&lastBar){
        const q=r.quote;
        cs.update({time:lastBar.time,open:lastBar.open,high:Math.max(lastBar.high,q.last),low:Math.min(lastBar.low,q.last),close:q.last});
      }
      if(!$('#lvchartbox')||chartSym!==sel)await drawChart(sel,false);
      if(d.logged_now)$('#lvstatus').textContent=`logged ${d.logged_now} new prediction${d.logged_now>1?'s':''} · ${d.as_of||''}`;
      else $('#lvstatus').textContent=`checked ${d.as_of||''}${f.cycles?` · cycle ${f.cycles}`:''}`;
    }catch(e){$('#lvout').innerHTML=`<div class="err">${esc(e.message)}</div>`;$('#lvstatus').textContent='failed'}
    finally{busy=false;left=secs}
  };
  const poll=()=>{clearInterval(timer);clearInterval(tick);left=secs;draw(false);drawLog();
    const gone=()=>{if($('#lvstatus'))return false;clearInterval(tick);clearInterval(timer);return true};tick=setInterval(()=>{if(gone())return;left--;if(left<=0)left=secs;if(!paused)$('#lvstatus').textContent=`screen in ${left}s`},1000);
    timer=setInterval(()=>{if(gone())return;if(!paused)draw(false)},secs*1000)};
  let paused=false;
  const addSym=()=>{const v=($('#lvadd').value||'').trim().toUpperCase();if(!v)return;
    if(!W.includes(v))W.push(v);$('#lvadd').value='';LS.set('pd_live',W);drawChips();sel=sel||v;draw(true)};
  $('#lvaddb').onclick=addSym;
  $('#lvadd').onkeydown=e=>{if(e.key==='Enter')addSym()};
  document.querySelectorAll('#lvsecs button').forEach(b=>b.onclick=()=>{secs=+b.dataset.s;LS.set('pd_live_secs',secs);
    document.querySelectorAll('#lvsecs button').forEach(x=>x.classList.toggle('on',x===b));poll()});
  document.querySelectorAll('#lvup button').forEach(b=>b.onclick=()=>{up=+b.dataset.s;LS.set('pd_live_up',up);
    document.querySelectorAll('#lvup button').forEach(x=>x.classList.toggle('on',x===b));draw(true)});
  $('#lvpause').onclick=()=>{paused=!paused;$('#lvpause').textContent=paused?'Resume':'Pause'};
  drawChips();poll();
}

// ---------- Metals ----------
const Rbit=v=>v==null?'–':(v>0?'+':'')+Number(v).toFixed(3)+'R';
const MTN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
let MTK=null,MTR='1y';
// TOOLPAGE-BEGIN
const mtDate=s=>s?new Date(s+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'–';
// TOOLPAGE-END
const mtMon=s=>s?MTN[+s.slice(5,7)-1]+' '+s.slice(0,4):'–';
const mtP=(v,u)=>v==null?'–':(u||'').startsWith('₹')?INR(v):'$'+num(v,v<50?3:2);
// price line with a hover read-out; pts are [date, value]
function mtChart(pts,unit){if(!pts||pts.length<2)return '<div class="empty">No price history yet.</div>';
  const W=640,H=210,P=6,v=pts.map(p=>p[1]),lo=Math.min(...v),hi=Math.max(...v),r=hi-lo||1;
  const X=i=>(i/(pts.length-1)*W).toFixed(1),Y=y=>(H-P-(y-lo)/r*(H-2*P)).toFixed(1);
  const line=pts.map((p,i)=>`${i?'L':'M'}${X(i)},${Y(p[1])}`).join(''),up=v.at(-1)>=v[0];
  return `<div class="mtc"><div class="mtread" id="mtread"></div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" id="mtsvg" role="img" aria-label="Price from ${mtDate(pts[0][0])} to ${mtDate(pts.at(-1)[0])}">
      <path d="${line}L${W},${H}L0,${H}Z" fill="var(${up?'--up':'--down'})" opacity=".08"/>
      <path d="${line}" fill="none" stroke="var(${up?'--up':'--down'})" stroke-width="1.8" vector-effect="non-scaling-stroke"/>
      <line id="mtx" y1="0" y2="${H}" stroke="var(--muted)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" visibility="hidden"/></svg>
    <div class="mtax"><span>${mtDate(pts[0][0])}</span><span>high ${mtP(hi,unit)} · low ${mtP(lo,unit)}</span><span>${mtDate(pts.at(-1)[0])}</span></div></div>`}
function mtHover(pts,unit){const s=$('#mtsvg'),rd=$('#mtread'),x=$('#mtx');if(!s||!rd)return;
  const show=i=>{const p=pts[i],f=pts[0][1];rd.innerHTML=`<b>${mtP(p[1],unit)}</b> <span class="sub">${mtDate(p[0])}</span> <span class="${cls(p[1]/f-1)}">${pct(p[1]/f-1)} in this view</span>`};
  show(pts.length-1);
  s.onpointermove=e=>{const b=s.getBoundingClientRect(),i=Math.max(0,Math.min(pts.length-1,Math.round((e.clientX-b.left)/b.width*(pts.length-1))));
    x.setAttribute('x1',i/(pts.length-1)*640);x.setAttribute('x2',i/(pts.length-1)*640);x.setAttribute('visibility','visible');show(i)};
  s.onpointerleave=()=>{x.setAttribute('visibility','hidden');show(pts.length-1)}}
// the opening paragraph: the facts above, said in words
function mtStory(d){const n=d.now,m=n.inr_moves||n.usd_moves,u=d.chart_unit,bits=[];const nm=d.name;
  const f=(v,a,b)=>v==null?'':`${v<0?a:b} ${pct(Math.abs(v),1,false)}`;
  bits.push(`${nm} is at <b>${mtP(n.currency==='INR'?n.inr:n.usd,u)}</b>${n.from_peak<-0.005?`, ${pct(-n.from_peak,1,false)} below its high of ${mtP(n.peak,u)} on ${mtDate(n.peak_date)}`:', at or near its highest price on record'}.`);
  bits.push(`Over the last month it ${f(m['1 month'],'fell','rose')}, over three months ${f(m['3 months'],'fell','rose')} and over a year ${f(m['1 year'],'fell','rose')}.`);
  if(n.vs_ma200!=null)bits.push(`It is ${n.vs_ma50<0?'below':'above'} its 50-day average and ${n.vs_ma200<0?'below':'above'} its 200-day average.`);
  if(n.vol_1y&&n.vol_all)bits.push(`Swings over the past year have been ${n.vol_1y>n.vol_all*1.25?'much bigger than':n.vol_1y<n.vol_all*0.8?'smaller than':'about'} usual (${pct(n.vol_1y,0,false)} a year against ${pct(n.vol_all,0,false)} over its whole record).`);
  if(n.inr_moves&&n.fx_moves&&n.fx_moves['1 year']!=null)bits.push(`In dollars it ${f(n.usd_moves['1 year'],'fell','rose')} in a year; the rupee ${n.fx_moves['1 year']>0?'weakened':'strengthened'} ${pct(Math.abs(n.fx_moves['1 year']),1,false)}, which ${n.fx_moves['1 year']>0?'added to':'took away from'} the rupee price.`);
  return bits.join(' ')}
function mtAfter(x,base,what){if(!x)return '';
  if(!x.episodes)return `<p class="sub">${what} has not happened before in this record, so there are no past cases to compare.</p>`;
  const b=Object.fromEntries((base||[]).map(r=>[r.ahead,r]));
  return `<div class="tw"><table><thead><tr><th class="l">Looking ahead</th><th>Cases</th><th>Typical change</th><th>Rose in</th><th>Usual range</th><th class="l">Any month, for comparison</th></tr></thead><tbody>
    ${x.after.map(r=>`<tr><td class="l">${r.ahead}</td><td>${r.n}</td><td class="${cls(r.median)}">${pct(r.median)}</td><td>${r.up==null?'–':Math.round(r.up*100)+'%'}</td>
      <td class="sub">${r.p10==null?'too few':pct(r.p10,0)+' to '+pct(r.p90,0)}</td><td class="l sub">${b[r.ahead]?`${pct(b[r.ahead].median)}, rose ${Math.round(b[r.ahead].up*100)}%`:'–'}</td></tr>`).join('')}</tbody></table></div>
    ${x.episodes<15?`<p class="note">Only ${x.episodes} past case${x.episodes===1?'':'s'}: too few to lean on.</p>`:''}`}
function mtSeasons(s){if(!s||!s.length)return '';const mx=Math.max(.005,...s.map(r=>Math.abs(r.avg||0))),now=new Date().getMonth(),nx=(now+1)%12;
  const nr=s[nx];
  return `<div class="mtsea">${s.map((r,i)=>{const h=Math.abs(r.avg||0)/mx*44;return `<div class="${i===now?'now':i===nx?'nx':''}" title="${MTN[i]}: average ${pct(r.avg)}, rose in ${Math.round((r.up||0)*r.n)} of ${r.n} years">
    <span class="bx"><i style="${(r.avg||0)>=0?`bottom:50%;height:${h}%;background:var(--up)`:`top:50%;height:${h}%;background:var(--down)`}"></i></span><em>${MTN[i]}</em><small class="${cls(r.avg)}">${pct(r.avg,1)}</small></div>`}).join('')}</div>
    <p class="sub" style="margin-top:8px">Next month, ${MTN[nx]}, it has risen in <b>${Math.round((nr.up||0)*nr.n)} of ${nr.n}</b> years, by ${pct(nr.avg)} on average. One month's record is a handful of years, so this is a weak pattern.</p>`}
function mtLink(c){return c==null?'–':c>=.8?'moves closely with it':c>=.5?'moves with it, loosely':c>=.25?'only partly linked':'barely linked'}
function mtMetal(d){const n=d.now,h=d.history||{},u=d.chart_unit,inr=n.currency==='INR',m=n.inr_moves||n.usd_moves;
  const rng=(n.high_52w>n.low_52w)?Math.round(((inr?n.inr:n.usd)-n.low_52w)/(n.high_52w-n.low_52w)*100):50;
  const pts=(d.chart||{})[MTR]||[];
  const shop=d.key!=='copper'&&inr?`<p class="note">Rupee prices are the world price × USD/INR (${num(n.fx,2)}). Shop prices add 6% import duty and 3% GST, about <b>${INR(n.inr*1.06*1.03)}</b> ${esc(d.inr_unit.replace('₹ ',''))}, and jewellers add making charges.</p>`
    :`<p class="note">Rupee price is the world price × USD/INR (${num(n.fx,2)}); Indian copper trades on MCX close to this plus duty.</p>`;
  return `<section class="panel" id="mt-now" data-jump="Now"><h2>${esc(d.name)} now</h2>
      <p class="mtstory">${mtStory(d)}</p>
      <div class="tiles">
        <div class="tile"><b class="${cls(m['1 day'])}">${pct(m['1 day'])}</b><span>last day</span></div>
        <div class="tile"><b class="${cls(m['1 month'])}">${pct(m['1 month'])}</b><span>1 month</span></div>
        <div class="tile"><b class="${cls(m['1 year'])}">${pct(m['1 year'])}</b><span>1 year</span></div>
        <div class="tile"><b class="${cls(n.from_peak)}">${pct(n.from_peak)}</b><span>from its high (${mtMon(n.peak_date)})</span></div>
        <div class="tile"><b>${mtP(n.usd,d.usd_unit)}</b><span>${esc(d.usd_unit)} world price</span></div></div>
      <div class="mtrng"><span class="sub">52-week low ${mtP(n.low_52w,u)}</span><span class="t"><i style="left:${rng}%"></i></span><span class="sub">high ${mtP(n.high_52w,u)}</span></div>
      <div class="row" style="margin:12px 0 4px"><div class="seg" id="mtrg">${[['1y','1 year'],['5y','5 years'],['all','Since '+(h.since||'').slice(0,4)]].map(([k,l])=>`<button data-r="${k}" class="${MTR===k?'on':''}">${l}</button>`).join('')}</div><span class="sub">${esc(u)}</span></div>
      <div id="mtch">${mtChart(pts,u)}</div>
      <div class="tw"><table><thead><tr><th class="l">Over</th>${inr?'<th>In rupees</th>':''}<th>In dollars</th>${n.fx_moves?'<th>Rupee vs dollar</th>':''}</tr></thead><tbody>
        ${Object.keys(n.usd_moves).filter(k=>n.usd_moves[k]!=null).map(k=>`<tr><td class="l">${k}</td>${inr?`<td class="${cls(n.inr_moves[k])}">${pct(n.inr_moves[k])}</td>`:''}<td class="${cls(n.usd_moves[k])}">${pct(n.usd_moves[k])}</td>${n.fx_moves?`<td class="sub">${n.fx_moves[k]==null?'–':(n.fx_moves[k]>0?'rupee weaker ':'rupee stronger ')+pct(Math.abs(n.fx_moves[k]),1,false)}</td>`:''}</tr>`).join('')}</tbody></table></div>
      ${shop}</section>

    <section class="panel" id="mt-hist" data-jump="What history shows"><h2>What history shows</h2>
      <p class="sub" style="max-width:90ch">These are counts from ${esc(d.name.toLowerCase())}'s own record ${inr?'in rupees ':''}since ${mtDate(h.since)}: what happened after similar moments. They describe the past. They are not a forecast and the next move can be different.</p>
      ${h.similar?`<h3>After a month like this one</h3><p class="sub">In the last month ${esc(d.name.toLowerCase())} ${esc(h.similar.label)} (${pct(h.similar.current)}). Past months like that: <b>${h.similar.episodes}</b>.</p>${mtAfter(h.similar,h.similar.baseline,'A month like this')}`:''}
      ${h.from_high?`<h3>When it was this far below its high</h3><p class="sub">Now ${esc(h.from_high.label)} (${pct(-h.from_high.current)}). Past times like that: <b>${h.from_high.episodes}</b>.</p>${mtAfter(h.from_high,h.from_high.baseline,'Being this far below its high')}`:''}
      <h3>The usual month</h3>${mtSeasons(h.seasons)}
      ${(h.holding||[]).length?`<h3>If you had bought on any month and held</h3><div class="tw"><table><thead><tr><th class="l">Held for</th><th>Times it rose</th><th>Typical yearly return</th><th>Worst (bought)</th><th>Best (bought)</th><th>Earned under 5% a year</th></tr></thead><tbody>
        ${h.holding.map(r=>`<tr><td class="l">${r.years} year${r.years>1?'s':''}</td><td>${Math.round(r.up*100)}%</td><td class="${cls(r.median)}">${pct(r.median)}</td><td class="down">${pct(r.worst)} <span class="sub">${mtMon(r.worst_from)}</span></td><td class="up">${pct(r.best)} <span class="sub">${mtMon(r.best_from)}</span></td><td>${Math.round(r.under5*100)}%</td></tr>`).join('')}</tbody></table></div>
        <p class="note">Yearly rate, from ${h.holding[0].n} starting months for one year. Long holds overlap each other, so they are fewer independent results than the count suggests.</p>`:''}
      ${(h.drawdowns||[]).length?`<h3>Its biggest falls</h3><div class="tw"><table><thead><tr><th class="l">From the high on</th><th class="l">To the low on</th><th>Fall</th><th>Months falling</th><th class="l">Back to the old high</th></tr></thead><tbody>
        ${h.drawdowns.map(r=>`<tr><td class="l">${mtDate(r.peak)}</td><td class="l">${mtDate(r.trough)}${r.recovered?'':' <span class="sub">(so far)</span>'}</td><td class="down">${pct(r.depth,0)}</td><td>${num(r.months_down,0)}</td><td class="l">${r.recovered?`${mtDate(r.recovered)} <span class="sub">after ${(r.months_to_recover/12).toFixed(1)} years</span>`:'<b>not yet</b>'}</td></tr>`).join('')}</tbody></table></div>`:''}
      ${(h.stock_years||[]).length||h.with_nifty?`<h3>When Indian shares fell</h3>
        ${(h.stock_years||[]).length?`<p class="sub">Calendar years the NIFTY 50 ended lower: ${h.stock_years.map(r=>`<b>${r.year}</b> NIFTY <span class="down">${pct(r.nifty,0)}</span>, ${esc(d.name.toLowerCase())} <span class="${cls(r.metal)}">${pct(r.metal,0)}</span>`).join(' · ')}.</p>`:''}
        ${h.with_nifty?`<p class="sub">Over the last 3 years its weekly moves had a correlation of <b>${num(h.with_nifty.corr,2)}</b> with the NIFTY 50${h.with_sp500?` and <b>${num(h.with_sp500.corr,2)}</b> with the S&amp;P 500`:''} (1 = moves together, 0 = unrelated, −1 = opposite).</p>`:''}`:''}
    </section>

    <section class="panel" id="mt-news" data-jump="News"><h2>In the news</h2>
      ${(d.news||[]).length?`<ul class="mtnews">${d.news.map(x=>`<li><a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a>
        <span class="sub">${esc(x.source)} · ${esc(whenLocal(x.published))}${x.direction!=='neutral'?` · <span class="${x.direction==='positive'?'up':'down'}">reads ${x.direction==='positive'?'up':'down'}</span>`:''}</span></li>`).join('')}</ul>
        <p class="note">Headlines from Google News (India) in the last three days, daily rate-card pages left out. "Reads up/down" comes from the headline's words only. Headlines often explain a move after it happened.</p>`:'<div class="empty">No headlines saved yet; they arrive with the next build.</div>'}</section>

    <section class="panel" id="mt-why" data-jump="What moves it"><h2>What moves ${esc(d.name.toLowerCase())}</h2>
      <dl class="mtwhy">${(d.drivers||[]).map(x=>`<div><dt>${esc(x.what)}</dt><dd>${esc(x.why)}</dd></div>`).join('')}</dl></section>

    <section class="panel" id="mt-ways" data-jump="Ways to own it"><h2>Ways to own it in India</h2>
      <div class="mtways">${(d.ways||[]).map(x=>`<div><b>${esc(x.way)}</b><p>${esc(x.what)}</p><dl>${[['Costs',x.cost],['Tax',x.tax],['Suits',x.fit]].filter(r=>r[1]&&r[1]!=='–').map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl></div>`).join('')}</div>
      <p class="note">${esc(MTD.tax_note||'')} This lists the choices; it is not advice on whether to buy.</p>
      ${(d.linked||[]).length?`<h3>How closely these have moved with ${esc(d.name.toLowerCase())}</h3><div class="tw"><table class="mtwrap"><thead><tr><th class="l">Name</th><th>1 year</th><th>${esc(d.name)} 1 year</th><th>Correlation (3 yrs, weekly)</th><th class="l">In words</th></tr></thead><tbody>
        ${d.linked.map(x=>`<tr><td class="l"><a href="#/s/${encodeURIComponent(x.symbol)}"><b>${esc(x.name)}</b></a><div class="sub">${esc(x.note)}</div></td><td class="${cls(x.move_1y)}">${pct(x.move_1y)}</td><td class="${cls(x.metal_1y)}">${pct(x.metal_1y)}</td><td>${num(x.corr,2)}</td><td class="l sub">${mtLink(x.corr)}</td></tr>`).join('')}</tbody></table></div>
        <p class="note">Indian prices close hours before the world metal price each day, which lowers these weekly correlations a little. A share also carries its own company's news, debt and management.</p>`:''}
    </section>`}
let MTD={};
// ---------- World markets: each big market's main index and the dollar in other currencies ----------
let WLD=null,WSORT={k:'',d:-1};
const WLINK={'^NSEI':'nifty50','^GSPC':'sp500','^GSPTSE':'tsx60'};   // rows with their own ZOSH page
const spark=(a,up)=>{if(!a||a.length<2)return'';const lo=Math.min(...a),hi=Math.max(...a),w=84,h=24,r=hi-lo||1;
  const pts=a.map((v,i)=>`${(i*w/(a.length-1)).toFixed(1)},${(h-1-(v-lo)/r*(h-2)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${up?'var(--up)':'var(--down)'}" stroke-width="1.5" stroke-linejoin="round"/></svg>`};
const wNum=(v,d)=>v==null?'–':Number(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});   // world figures: international grouping, not lakhs
const wDate=d=>{try{return new Date(d+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})}catch(e){return d}};
async function worldView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading world markets…</div>';
  try{WLD=await api('/api/world')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  if(location.hash.replace(/^#\/?/,'').split('?')[0]!=='world')return;
  const I=WLD.indices||[],F=WLD.currencies||[];
  if(!I.length&&!F.length){m.innerHTML=`<header><div class="eyebrow">World markets</div><h1>No world prices yet</h1><p class="sub">They are downloaded with the next refresh.</p></header>`;return}
  const live=I.filter(x=>!x.stale&&x.d1!=null),up=live.filter(x=>x.d1>0).length,
    best=[...live].sort((a,b)=>b.d1-a.d1)[0],worst=[...live].sort((a,b)=>a.d1-b.d1)[0];
  m.innerHTML=`<header><div class="eyebrow">World markets</div><h1>How the world's stock markets moved</h1>
    <p class="sub" style="max-width:80ch">The main index of each big market, from its latest price: the close, or for a market still trading, its price at the last refresh. Markets open and close at different times, so each row shows the day of its own last close. Index levels are in each market's own currency.</p></header>
  ${live.length?`<section class="panel"><p class="sub" style="margin:0">Latest close in each market: ${(WLD.regions||[]).map(r=>{const d=I.filter(x=>x.region===r&&!x.stale).map(x=>x.date).sort().pop();return d?`${esc(r)} ${esc(wDate(d))}`:''}).filter(Boolean).join(' · ')}</p><div class="tiles"><div class="tile"><b>${up} of ${live.length}</b><span>markets rose on their latest day</span></div>
    ${best?`<div class="tile"><b class="${cls(best.d1)}">${pct(best.d1,2)}</b><span>best: ${esc(best.name)} (${esc(best.country)})</span></div>`:''}
    ${worst?`<div class="tile"><b class="${cls(worst.d1)}">${pct(worst.d1,2)}</b><span>weakest: ${esc(worst.name)} (${esc(worst.country)})</span></div>`:''}</div></section>`:''}
  ${(WLD.regions||[]).map(r=>`<section class="panel"><h2>${esc(r)}</h2><p class="sub wswipe" style="margin:0">Swipe the table sideways for more columns.</p><div class="wtab" data-r="${esc(r)}"></div></section>`).join('')}
  ${F.length?`<section class="panel"><h2>The US dollar in other currencies</h2><p class="sub">How much of each currency one US dollar buys. A rise means the dollar got stronger against it; a fall means that currency got stronger.</p><div class="wtab" data-r="fx"></div></section>`:''}
  <p class="note">Daily closes from Yahoo Finance, for information only; not advice. Changes are price only (no dividends). A row marked <i>no new close</i> has not traded for a while (a holiday or a data gap). Gold, silver and copper are on the <a href="#/metals">Metals</a> page.</p>`;
  drawWorld()}
function drawWorld(){if(!WLD)return;const S=WSORT;
  const cols=[['d1','Day'],['w1','Week'],['m1','Month'],['ytd','This year'],['y1','1 year'],['from_high','Below 1-year high']];
  document.querySelectorAll('.wtab').forEach(el=>{const fx=el.dataset.r==='fx';
    let R=fx?[...(WLD.currencies||[])]:(WLD.indices||[]).filter(x=>x.region===el.dataset.r);
    if(S.k)R.sort((a,b)=>a[S.k]==null?1:b[S.k]==null?-1:(a[S.k]-b[S.k])*S.d);   // blanks last either way
    el.innerHTML=`<div class="tw"><table><thead><tr><th class="l">${fx?'Currency':'Index'}</th><th>${fx?'1 US$ buys':'Latest'}</th>${cols.map(([k,l])=>`<th class="sortable" data-k="${k}" tabindex="0" aria-sort="${S.k===k?(S.d>0?'ascending':'descending'):'none'}">${l}${S.k===k?(S.d>0?' ▲':' ▼'):''}</th>`).join('')}<th class="l">Trend</th></tr></thead><tbody>
    ${R.map(x=>{const u=!fx&&WLINK[x.ticker]&&(ST.universes||[]).some(v=>v.key===WLINK[x.ticker])?WLINK[x.ticker]:'';return `<tr${u?` class="click" onclick="go('u/${u}')"`:''}><td class="l">${u?`<a href="#/u/${u}"><b>${esc(x.name)}</b></a>`:`<b>${esc(fx?x.code:x.name)}</b>`}<div class="sub">${esc(fx?x.name:x.country)}</div></td>
      <td>${wNum(x.last,x.last<10?4:2)}<div class="sub">${x.stale?'<i>no new close</i> since ':''}${esc(x.stale?x.date:wDate(x.date))}</div></td>
      ${cols.map(([k])=>`<td class="${k==='from_high'?'':cls(x[k])}">${pct(x[k],k==='d1'?2:1)}</td>`).join('')}
      <td class="l">${spark(x.spark,(x.spark||[]).slice(-1)[0]>=(x.spark||[])[0])}</td></tr>`}).join('')}</tbody></table></div>`});
  document.querySelectorAll('.wtab th.sortable').forEach(th=>{const go_=()=>{const k=th.dataset.k,r=th.closest('.wtab').dataset.r;WSORT=S.k===k?{k,d:-S.d}:{k,d:-1};drawWorld();
      const back=document.querySelector(`.wtab[data-r="${CSS.escape(r)}"] th.sortable[data-k="${k}"]`);if(back)back.focus()};
    th.onclick=go_;th.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go_()}}})}
async function metalsView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading metals…</div>';
  let d;try{d=await api('/api/metals')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  MTD=d.detail||{};const MS=MTD.metals||{},keys=['gold','silver','copper'].filter(k=>MS[k]);
  const want=new URLSearchParams(location.hash.split('?')[1]||'').get('t');
  MTK=keys.includes(want)?want:keys.includes(MTK)?MTK:keys[0]||null;
  const r=d.ratio||{},real=d.real||{};
  const band=(r.percentile==null)?'':`<div class="trk" style="position:relative;height:10px"><div class="fill" style="width:${Math.round(r.percentile*100)}%"></div></div>`;
  const realRow=(k,label)=>{const x=real[k];if(!x)return '';
    return `<tr><td class="l"><b>${label}</b></td><td>${num(x.nominal_last,2)}</td><td>${num(x.real_last,2)}</td>
      <td class="${x.real_vs_peak_pct<0?'down':'up'}">${pct(x.real_vs_peak_pct/100)}</td>
      <td class="sub">peak ${num(x.real_peak,0)} (${x.base_year} terms)</td></tr>`};
  const nowLine=k=>{const x=MS[k];if(!x)return '';const n=x.now,mv=(n.inr_moves||n.usd_moves)['1 day'];
    return `<button data-k="${k}" class="${k===MTK?'on':''}"><b>${esc(x.name)}</b><span>${mtP(n.currency==='INR'?n.inr:n.usd,x.chart_unit)}</span><em class="${cls(mv)}">${pct(mv)}</em></button>`};
  m.innerHTML=`<header><div class="eyebrow">Metals · facts from prices, not forecasts</div>
    <h1>Gold, silver and copper</h1>
    <p class="sub" style="max-width:85ch">What each metal is doing now, what followed similar moments in its own history, today's headlines, what moves it and the ways to own it from India. Nothing here says what happens next.${MTD.metals&&keys.length?` Prices as of ${mtDate(MS[keys[0]].now.as_of)}.`:''}</p></header>
    ${keys.length?`<div class="mtpick" role="tablist">${keys.map(nowLine).join('')}</div>
      <nav class="pmnav tdnav" id="mtJ" aria-label="Sections" hidden></nav><div id="mtB"></div>`:''}
    <section class="panel" id="mt-ratio"><h2>Gold / silver ratio</h2>
        ${r.error?`<div class="empty">${esc(r.error)}</div>`:`
        <div class="tiles">
          <div class="tile"><b>${num(r.current,2)}</b><span>ounces of silver per ounce of gold</span></div>
          <div class="tile"><b>${num(r.mean,2)}</b><span>20-year average</span></div>
          <div class="tile"><b>${r.z>0?'+':''}${num(r.z,2)}</b><span>standard deviations from average</span></div>
          <div class="tile"><b>${Math.round((r.percentile||0)*100)}%</b><span>percentile of the last 20 years</span></div>
        </div>
        ${band}
        <p class="sub" style="margin-top:8px">${esc(r.label)}. ${esc(r.caveat)}</p>`}
      </section>
    <section class="panel"><h2>What it costs to own gold or silver here</h2>
        <div class="form">
          <label class="sub">Spot price ₹ per gram<input id="ms_spot" type="number" step="1" value="${MS.gold&&MS.gold.now.inr?Math.round(MS.gold.now.inr/10):9500}"></label>
          <label class="sub">How you hold it<select id="ms_mode"><option value="physical">Physical (jewellery / coins)</option><option value="etf">Gold or silver ETF</option><option value="sgb">Sovereign Gold Bond</option></select></label>
        </div>
        <div id="ms_out"></div>
      </section>
    ${Object.keys(real).length?`<section class="panel"><h2>After inflation</h2>
      <div class="tw"><table><thead><tr><th class="l">Metal</th><th>Price now</th><th>In today's money</th><th>vs its real peak</th><th class="l">Real peak</th></tr></thead>
      <tbody>${realRow('gold','Gold')}${realRow('silver','Silver')}</tbody></table></div>
      <p class="note">A nominal high in a high-inflation year is not a real high. This deflates the dollar price by the same CPI series the Compare tab uses.</p></section>`:''}
    <section class="panel"><h2>Metals tracked</h2><div class="tw"><table>
      <thead><tr><th class="l">Metal</th><th class="l">Ticker</th><th class="l">Unit</th><th class="l">Why it behaves the way it does</th></tr></thead>
      <tbody>${(d.metals||[]).map(x=>`<tr><td class="l"><b>${esc(x.name)}</b></td><td class="l">${esc(x.ticker)}</td><td class="l sub">${esc(x.unit)}</td><td class="l sub">${esc(x.note)}</td></tr>`).join('')}</tbody></table></div></section>
    <p class="note">Metals have no earnings, no coupon and no management. Their price is a claim about real interest rates, currency, fear and, for silver and copper, factory demand.</p>`;
  const draw=()=>{const x=MS[MTK];if(!x)return;$('#mtB').innerHTML=mtMetal(x);
    document.querySelectorAll('.mtpick button').forEach(b=>{b.classList.toggle('on',b.dataset.k===MTK);b.setAttribute('aria-selected',b.dataset.k===MTK)});
    const drawChart=()=>{const pts=(x.chart||{})[MTR]||[];$('#mtch').innerHTML=mtChart(pts,x.chart_unit);mtHover(pts,x.chart_unit)};
    mtHover((x.chart||{})[MTR]||[],x.chart_unit);
    document.querySelectorAll('#mtrg button').forEach(b=>b.onclick=()=>{MTR=b.dataset.r;document.querySelectorAll('#mtrg button').forEach(y=>y.classList.toggle('on',y===b));drawChart()});
    jumpNav('#mtJ','#mtB')};
  document.querySelectorAll('.mtpick button').forEach(b=>b.onclick=()=>{MTK=b.dataset.k;history.replaceState(null,'','#/metals?t='+MTK);draw()});
  draw();
  const drawCost=async()=>{
    const spot=+$('#ms_spot').value||0,mode=$('#ms_mode').value;
    try{const x=await api('/api/metals/cost',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({spot:spot,mode:mode})});
      if(x.error){$('#ms_out').innerHTML=`<div class="err">${esc(x.error)}</div>`;return}
      $('#ms_out').innerHTML=`<div class="tiles">
        <div class="tile"><b>${INR(x.entry)}</b><span>what you pay per unit (${num(x.entry_premium_pct,2)}% over spot)</span></div>
        <div class="tile"><b>${num(x.breakeven_move_pct,2)}%</b><span>the price must rise this much just to get even</span></div>
        <div class="tile"><b>${x.annual_drag_pct<0?'+':''}${num(Math.abs(x.annual_drag_pct),2)}%</b><span>${x.annual_drag_pct<0?'paid to you each year':'cost each year'}</span></div>
      </div><p class="note">${esc(x.note)}</p>`;
    }catch(e){$('#ms_out').innerHTML=`<div class="err">${esc(e.message)}</div>`}};
  $('#ms_spot').oninput=drawCost;$('#ms_mode').onchange=drawCost;drawCost()
}

// ---------- Private markets ----------
async function privateView(){
  const m=$('#main');
  m.innerHTML=`<header><div class="eyebrow">Private markets · arithmetic, not prediction</div>
    <h1>Startups: what you own, and what you get</h1>
    <p class="sub" style="max-width:88ch">A startup has no share price to look up, so nothing here predicts a return. These calculators answer four questions: how much of the company you still own after new investors join, what a SAFE turns into, who gets paid what when the company is sold, and how many startups have to win for the whole lot to pay off.</p></header>
    <section class="panel"><h2>How your share shrinks when new investors join</h2>
      <div class="form"><label class="sub">You own now %<input id="pv_own" type="number" step="1" value="10"></label></div>
      <div id="pv_rounds"></div>
      <div class="row"><button class="primary" id="pv_add">Add a round</button><button id="pv_calc">Work it out</button></div>
      <div id="pv_dil"></div></section>
    <div class="grid">
      <section class="panel"><h2>What a SAFE turns into</h2><p class="sub">A SAFE is money given now in return for shares later, when the company next raises money.</p>
        <div class="form">
          <label class="sub">Amount ₹<input id="pv_amt" type="number" value="2500000"></label>
          <label class="sub">Valuation cap ₹<input id="pv_cap" type="number" value="250000000"></label>
          <label class="sub">Type<select id="pv_kind"><option value="post">Post-money (standard since 2018)</option><option value="pre">Pre-money (older)</option></select></label>
          <label class="sub">Discount %<input id="pv_disc" type="number" step="1" value="0"></label>
          <label class="sub">Other SAFEs ₹<input id="pv_other" type="number" value="0"></label>
        </div><div id="pv_safe"></div></section>
      <section class="panel"><h2>How many startups have to win?</h2><p class="sub">Most startup investments lose money and a few make almost all of it.</p>
        <div class="form">
          <label class="sub">Deals per year<input id="pv_dpy" type="number" value="10"></label>
          <label class="sub">Years<input id="pv_yrs" type="number" value="5"></label>
          <label class="sub">Target multiple x<input id="pv_tgt" type="number" step="0.5" value="3"></label>
        </div><div id="pv_pl"></div></section>
    </div>
    <section class="panel"><h2>Who gets paid when the company is sold</h2>
      <p class="sub">Investors usually get their money back first; founders share what is left. Change the terms to see how the split moves.</p>
      <div class="form">
        <label class="sub">Exit proceeds ₹<input id="pv_proceeds" type="number" value="1000000000"></label>
        <label class="sub">Founder shares<input id="pv_fsh" type="number" value="8000000"></label>
        <label class="sub">Investor shares<input id="pv_ish" type="number" value="2000000"></label>
        <label class="sub">Invested ₹<input id="pv_inv" type="number" value="200000000"></label>
        <label class="sub">Preference x<input id="pv_pref" type="number" step="0.5" value="1"></label>
        <label class="sub chk"><input id="pv_part" type="checkbox"> Participating</label>
        <label class="sub">Participation cap x<input id="pv_pcap" type="number" step="0.5" value="0" placeholder="0 = none"></label>
      </div>
      <div class="row"><button class="primary" id="pv_wf">Split the exit</button></div>
      <div id="pv_wout"></div></section>
    <p class="note">Everything here is worked out from the numbers you type. The chances of winning are a starting point from published startup data, not a measure of your own investments.</p>`;
  let rounds=[{name:'Seed',pre_money:8e6,raise_amount:2e6,option_pool_pct:0}];
  const drawRounds=()=>{$('#pv_rounds').innerHTML=rounds.map((r,i)=>`<div class="form" style="border-left:2px solid var(--line);padding-left:10px;margin:6px 0">
    <label class="sub">Round<input id="pv_rn${i}" value="${esc(r.name)}"></label>
    <label class="sub">Pre-money ₹<input id="pv_rp${i}" type="number" value="${r.pre_money}"></label>
    <label class="sub">Raise ₹<input id="pv_rr${i}" type="number" value="${r.raise_amount}"></label>
    <label class="sub">New option pool %<input id="pv_ro${i}" type="number" step="1" value="${r.option_pool_pct}"></label>
    <button data-rm="${i}">Remove</button></div>`).join('');
    document.querySelectorAll('#pv_rounds [data-rm]').forEach(b=>b.onclick=()=>{rounds.splice(+b.dataset.rm,1);drawRounds()})};
  const readRounds=()=>rounds.map((r,i)=>({name:$('#pv_rn'+i).value,pre_money:+$('#pv_rp'+i).value||0,raise_amount:+$('#pv_rr'+i).value||0,option_pool_pct:+$('#pv_ro'+i).value||0}));
  const post=async(url,body,out)=>{try{const x=await api(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    if(!$(out))return null;      // the visitor has moved to another page
    if(x.error){$(out).innerHTML=`<div class="err">${esc(x.error)}</div>`;return null}return x}catch(e){if($(out))$(out).innerHTML=`<div class="err">${esc(e.message)}</div>`;return null}};
  $('#pv_add').onclick=()=>{rounds.push({name:'Round '+(rounds.length+1),pre_money:2e7,raise_amount:5e6,option_pool_pct:0});drawRounds()};
  $('#pv_calc').onclick=async()=>{const x=await post('/api/private/dilution',{ownership_pct:+$('#pv_own').value||0,rounds:readRounds()},'#pv_dil');if(!x)return;
    $('#pv_dil').innerHTML=`<div class="tw"><table><thead><tr><th class="l">Round</th><th>Pre-money</th><th>Raise</th><th>New investor</th><th>You</th></tr></thead><tbody>
      ${x.path.map(p=>`<tr><td class="l"><b>${esc(p.round)}</b></td><td>${p.pre_money==null?'–':INR(p.pre_money)}</td><td>${p.raise==null?'–':INR(p.raise)}</td><td>${p.new_investor_pct==null?'–':num(p.new_investor_pct,2)+'%'}</td><td><b>${num(p.your_pct,2)}%</b></td></tr>`).join('')}
      </tbody></table></div><p class="note">You end with <b>${num(x.final_pct,2)}%</b> instead of ${num(x.path[0].your_pct,2)}%. ${esc(x.note)}</p>`};
  const drawSafe=async()=>{const x=await post('/api/private/safe',{amount:+$('#pv_amt').value||0,cap:+$('#pv_cap').value||0,kind:$('#pv_kind').value,discount_pct:+$('#pv_disc').value||0,other_safe_amount:+$('#pv_other').value||0},'#pv_safe');if(!x)return;
    $('#pv_safe').innerHTML=`<div class="tiles"><div class="tile"><b>${num(x.ownership_pct,3)}%</b><span>ownership at the next priced round</span></div>
      <div class="tile"><b>${INR(x.effective_valuation)}</b><span>the valuation you effectively bought at</span></div></div>
      <p class="sub">${esc(x.formula)}</p><p class="note">${esc(x.note)}</p>`};
  const drawPL=async()=>{const x=await post('/api/private/powerlaw',{deals_per_year:+$('#pv_dpy').value||10,years:+$('#pv_yrs').value||5,target_multiple:+$('#pv_tgt').value||3},'#pv_pl');if(!x)return;
    $('#pv_pl').innerHTML=`<div class="tiles"><div class="tile"><b>${num(x.expected_multiple,2)}x</b><span>expected average multiple on ${x.n_deals} equal cheques</span></div>
      <div class="tile"><b>${Math.round(x.prob_clearing_target*100)}%</b><span>chance of clearing ${num(x.target_multiple,1)}x</span></div>
      <div class="tile"><b>${Math.round(x.loss_rate*100)}%</b><span>of deals fail outright</span></div></div>
      <div class="tw"><table><thead><tr><th class="l">Outcome</th><th>Multiple</th><th>Chance</th></tr></thead><tbody>
      ${x.outcomes.map(o=>`<tr><td class="l">${o.multiple===0?'Total loss':num(o.multiple,0)+'x'}</td><td>${num(o.multiple,1)}x</td><td>${Math.round(o.probability*100)}%</td></tr>`).join('')}</tbody></table></div>
      <p class="note">${esc(x.reading)} ${esc(x.caveat)}</p>`};
  $('#pv_wf').onclick=async()=>{const pcap=+$('#pv_pcap').value||0;
    const x=await post('/api/private/waterfall',{proceeds:+$('#pv_proceeds').value||0,holders:[
      {name:'Founders',shares:+$('#pv_fsh').value||0},
      {name:'Investor',shares:+$('#pv_ish').value||0,invested:+$('#pv_inv').value||0,pref_multiple:+$('#pv_pref').value||1,participating:$('#pv_part').checked,participation_cap:pcap||null,is_preferred:true}]},'#pv_wout');
    if(!x)return;
    $('#pv_wout').innerHTML=`<div class="tw"><table><thead><tr><th class="l">Holder</th><th>Shares</th><th>Owns</th><th>Invested</th><th>Gets</th><th>Multiple</th></tr></thead><tbody>
      ${x.holders.map(h=>`<tr><td class="l"><b>${esc(h.name)}</b>${h.preferred?` <span class="sub">${h.participating?'participating':'non-participating'} preferred</span>`:''}</td>
        <td>${num(h.shares,0)}</td><td>${num(h.share_pct,2)}%</td><td>${h.invested?INR(h.invested):'–'}</td>
        <td><b>${INR(h.payout)}</b></td><td>${h.multiple==null?'–':num(h.multiple,2)+'x'}</td></tr>`).join('')}
      </tbody></table></div><p class="note">${esc(x.note)}</p>`};
  ['pv_amt','pv_cap','pv_kind','pv_disc','pv_other'].forEach(i=>$('#'+i).oninput=drawSafe);
  ['pv_dpy','pv_yrs','pv_tgt'].forEach(i=>$('#'+i).oninput=drawPL);
  drawRounds();$('#pv_calc').click();drawSafe();drawPL();$('#pv_wf').click();
}

// ---------- Accuracy: the study ----------
// ---------- Explanations: one glossary behind every info button, the Learn page and the tips ----------
// The entries are written in tools/glossary.py; run it to rewrite the block below.
// GLOSS-BEGIN
const GLOSS={
"roundtrip": {
"t": "Round trip",
"g": "Accuracy and testing",
"m": "round trip",
"what": "One purchase and the sale that closes it, taken together.",
"why": "Costs are paid on both halves, so they are easiest to compare as one figure for the pair.",
"read": "At 0.3% a round trip, 100 round trips a year cost 30% of the amount traded each time.",
"change": "A higher cost hurts rules that trade often far more than rules that trade rarely."
},
"dsr": {
"t": "Real chance (deflated Sharpe)",
"g": "Quant maths",
"m": "real chance|deflated",
"what": "The chance a pattern's Sharpe is better than the luckiest of all the patterns tried would show by accident.",
"why": "When many patterns are tested, one always looks good by luck. This number corrects for how many were tried.",
"read": "Above 95% is convincing. Around 50% means it looks no better than the best worthless pattern would.",
"change": ""
},
"sharpe": {
"t": "Sharpe ratio",
"g": "Quant maths",
"m": "sharpe",
"what": "Average return divided by how much the return swings. Here it is the edge over the index, grouped by month and scaled to a year.",
"why": "It shows whether a return came from a steady edge or from a few lucky months.",
"read": "Below 0.5 a year is weak, 1 is good, above 2 is rare and worth doubting. A negative Sharpe means the calls lost to the index.",
"change": ""
},
"tstat": {
"t": "t-stat",
"g": "Quant maths",
"m": "^t-stat|luck test",
"what": "The Sharpe ratio multiplied by the square root of the number of months. It measures how far the result is from zero, allowing for how much data there is.",
"why": "A high Sharpe over a few months can easily be luck; the t-stat accounts for that.",
"read": "About 2 or more is unlikely to be luck when only one thing was tested. With many things tested, ask for 3.",
"change": ""
},
"psr": {
"t": "Chance the Sharpe is above zero",
"g": "Quant maths",
"m": "chance the true sharpe|above zero",
"what": "The probability that the true Sharpe is positive, given the months seen, and the skew and fat tails of the returns (probabilistic Sharpe ratio).",
"why": "It turns the Sharpe into a plain probability.",
"read": "95% or more is strong evidence of a real edge over the index. 50% means no evidence either way.",
"change": ""
},
"kelly": {
"t": "Kelly criterion",
"g": "Quant maths",
"m": "kelly",
"what": "The share of your money to risk on a bet that grows wealth fastest over many bets, given the chance of winning and the payoff.",
"why": "Risking more than Kelly lowers long-run growth and risks ruin, so it is a ceiling, not a target.",
"read": "Half-Kelly gives about three quarters of the growth with much smaller swings. If Kelly is zero or negative, the odds do not justify the trade.",
"change": ""
},
"impliedvol": {
"t": "Implied volatility",
"g": "Quant maths",
"m": "implied vol",
"what": "The yearly volatility that makes the Black-Scholes price equal the premium traders are paying. It is the market's guess at future swings.",
"why": "Comparing it with past volatility shows whether options are cheap or expensive.",
"read": "India VIX is NIFTY's implied volatility. 13% a year means the market expects NIFTY to move about 0.8% on a typical day.",
"change": ""
},
"delta": {
"t": "Delta",
"g": "Quant maths",
"m": "^delta",
"what": "How much the option price moves when the underlying moves by 1 point.",
"why": "It is also roughly the chance the option ends in the money.",
"read": "0.5 means the option gains about 50 paise for each rupee the index rises. Calls run 0 to 1, puts 0 to -1.",
"change": ""
},
"gamma": {
"t": "Gamma",
"g": "Quant maths",
"m": "^gamma",
"what": "How fast delta changes as the underlying moves.",
"why": "High gamma means the option's exposure changes quickly, which is why options near expiry are so jumpy.",
"read": "Gamma is largest for at-the-money options close to expiry.",
"change": ""
},
"theta": {
"t": "Theta",
"g": "Quant maths",
"m": "^theta",
"what": "How much value the option loses each day as expiry gets closer, if nothing else changes.",
"why": "Option buyers pay this every day; sellers collect it.",
"read": "-12 a day means the premium falls about 12 rupees a day, faster in the last week.",
"change": ""
},
"vega": {
"t": "Vega",
"g": "Quant maths",
"m": "^vega",
"what": "How much the option price changes when implied volatility moves by 1 percentage point.",
"why": "Premiums can fall after results or events even if the price moves your way, because volatility drops.",
"read": "Long-dated options have more vega than short-dated ones.",
"change": ""
},
"rho": {
"t": "Rho",
"g": "Quant maths",
"m": "^rho",
"what": "How much the option price changes when interest rates move by 1 percentage point.",
"why": "It matters little for short options, more for long-dated ones.",
"read": "Calls gain when rates rise; puts lose.",
"change": ""
},
"parity": {
"t": "Put-call parity",
"g": "Quant maths",
"m": "put-call parity|parity gap",
"what": "Call minus put equals spot minus the strike discounted at the risk-free rate, for European options with the same strike and expiry.",
"why": "If market prices break it by more than costs, one side is mispriced.",
"read": "A gap of a few rupees is normal (costs, dividends, rates). A big gap usually means a stale quote.",
"change": ""
},
"cointegration": {
"t": "Cointegration",
"g": "Quant maths",
"m": "cointegrat|^pair",
"what": "Two prices that wander but keep a steady gap between them, so the gap keeps coming back to its usual level.",
"why": "Correlated stocks can still drift apart forever; cointegrated ones have, so far, come back together.",
"read": "Found on two years and checked on the next. A pair that passed only the first test may have been luck.",
"change": ""
},
"halflife": {
"t": "Half-life",
"g": "Quant maths",
"m": "half-life|half life|half the gap",
"what": "How many trading days the gap between two prices has typically taken to close halfway back to normal.",
"why": "It tells you how long a pairs trade would usually take.",
"read": "5 to 20 days is quick. Above 60 days the gap barely reverts.",
"change": ""
},
"zscore": {
"t": "Gap now (z-score)",
"g": "Quant maths",
"m": "^gap now|z-score",
"what": "How far today's gap between the two prices is from its usual level, in standard deviations.",
"why": "Pairs traders look at gaps of 2 or more.",
"read": "+2 means the first stock is unusually expensive against the second; -2 means unusually cheap. Most of the time it sits between -1 and +1.",
"change": ""
},
"minvar": {
"t": "Lowest-risk mix",
"g": "Quant maths",
"m": "lowest-risk mix|min(imum)?[- ]variance",
"what": "The weights for your same holdings that would have had the smallest swings over the last 3 years, with no short selling.",
"why": "It shows how much of your risk comes from how you split the money, not from what you own.",
"read": "It looks only at past swings, not returns. Selling to rebalance can cost tax and fees.",
"change": ""
},
"shrinkage": {
"t": "Shrinkage",
"g": "Quant maths",
"m": "shrinkage",
"what": "Pulling the measured co-movements part of the way toward a simple average (Ledoit-Wolf), because past correlations are noisy.",
"why": "Without it, an optimizer chases noise and suggests extreme weights.",
"read": "Higher shrinkage means less history relative to the number of holdings.",
"change": ""
},
"pc1": {
"t": "One common driver",
"g": "Quant maths",
"m": "one common driver|common factor",
"what": "The share of your portfolio's movement explained by a single shared factor, usually the market itself (the first principal component).",
"why": "It shows whether your holdings really move independently.",
"read": "Above 60% means most of your holdings rise and fall together, whatever their names.",
"change": ""
},
"rsi": {
"t": "RSI (Relative Strength Index)",
"g": "Prices and trends",
"m": "^rsi",
"what": "A score from 0 to 100 that shows how strongly a price has been rising or falling over the last 14 days.",
"why": "It is a quick way to see whether a stock has run up or sold off sharply in the short term.",
"read": "Below 30 is called oversold: it has fallen hard recently. Above 70 is called overbought: it has risen hard. Between 30 and 70 is ordinary. Neither end means the price must turn.",
"change": ""
},
"macd": {
"t": "MACD",
"g": "Prices and trends",
"m": "^macd",
"what": "The gap between a fast and a slow average of the price (12 and 26 candles), drawn with its own 9-candle average, the signal line.",
"why": "It shows whether a rise or fall is speeding up or slowing down.",
"read": "Above zero, the recent average is higher than the longer one. When the line crosses above its signal line, momentum is improving; below, it is fading. Crossings are common in a flat market and often mean nothing.",
"change": ""
},
"boll": {
"t": "Bollinger Bands",
"g": "Prices and trends",
"m": "^bollinger",
"what": "A 20-candle average of the price with a line above and below it, two standard deviations away.",
"why": "They show how far the price is from its recent average, allowing for how much it has been swinging.",
"read": "Narrow bands mean a quiet stretch, wide bands a jumpy one. A price at the upper band is high against its recent past, at the lower band low. Touching a band does not mean it must turn back.",
"change": ""
},
"volprofile": {
"t": "Volume by price",
"g": "Prices and trends",
"m": "^volume by price",
"what": "How much trading took place at each price level over the dates on the chart. The longest bar, in colour, is the most traded price.",
"why": "It shows the prices at which many of the shares last changed hands.",
"read": "Longer bars mark prices where a lot of trading happened. It is an estimate: each day's volume is spread evenly between that day's low and high, because the exact price of every trade is not in the data.",
"change": ""
},
"ma200": {
"t": "200-day average",
"g": "Prices and trends",
"m": "200-day",
"what": "The average closing price over the last 200 trading days, about 10 months.",
"why": "It smooths out daily noise and shows the long-term direction of the price.",
"read": "A price above its 200-day average is in a long-term uptrend; below it, a downtrend. The percentage is how far above or below the price is today.",
"change": ""
},
"ma50": {
"t": "50-day average",
"g": "Prices and trends",
"m": "50-day",
"what": "The average closing price over the last 50 trading days, about 10 weeks.",
"why": "It shows the medium-term direction, faster to react than the 200-day average.",
"read": "Above it means the price has been rising in recent weeks; below it means falling.",
"change": ""
},
"drawdown": {
"t": "Fall from high (drawdown)",
"g": "Prices and trends",
"m": "^from (its )?high|worst fall|worst drawdown|vs its real peak|fell over 10%",
"what": "How far the price is below its highest point. The worst fall is the biggest such drop in its history.",
"why": "It shows how much an investor who bought at the top would be down, and how deep past falls have been.",
"read": "0% means it is at its high. -20% means it is a fifth below its high. A worst fall of -50% means it once lost half its value; expect that it can happen again.",
"change": ""
},
"period_return": {
"t": "Return over a period",
"g": "Prices and trends",
"m": "^1 month$|^3 months$|^1 year$|^1 yr$|^day$|^5 days$|^return$|^avg return$",
"what": "How much the price changed over that stretch of time, as a percentage.",
"why": "It shows recent performance at a glance, and lets you compare stocks over the same period.",
"read": "Green and positive means it rose; red and negative means it fell. A 1-year figure of +20% means 100 became 120.",
"change": ""
},
"cagr": {
"t": "Yearly growth rate (CAGR)",
"g": "Prices and trends",
"m": "cagr|^growth a year|yrs? / yr|yearly, with dividends|a year with dividends|price growth a year|(^|[^d] )return % a year",
"what": "The steady yearly rate that would turn the starting price into today's price. CAGR stands for compound annual growth rate.",
"why": "It turns a long history into one comparable number: growth per year.",
"read": "12% a year roughly doubles money in 6 years. 'With dividends' adds the dividends paid along the way; 'price only' leaves them out and so understates what an owner earned.",
"change": ""
},
"total_return": {
"t": "Total return",
"g": "Prices and trends",
"m": "^total return",
"what": "The whole gain over the period: the change in price plus any dividends, as a percentage.",
"why": "It is what an investor actually earned, not just the price move.",
"read": "+50% means 100 became 150 over the period shown.",
"change": ""
},
"div_yield": {
"t": "Dividend yield",
"g": "Prices and trends",
"m": "dividend yield",
"what": "The cash dividends a company paid per share over the last 12 months, as a percentage of today's share price.",
"why": "It shows how much income the stock pays you for holding it, separate from any price rise.",
"read": "2% means a holding worth 1 lakh paid about 2,000 in dividends over the year. A very high yield can also mean the price has fallen a lot, so check why.",
"change": ""
},
"div_paid": {
"t": "Dividends paid",
"g": "Prices and trends",
"m": "paid in 12 months|payments a year",
"what": "The cash paid per share over the last 12 months, and how many separate payments that was.",
"why": "It shows the actual income from one share, and whether it comes yearly, twice a year or every quarter.",
"read": "Multiply by the number of shares you hold to get your yearly dividend income. Indian companies usually pay once or twice a year; US companies usually pay four times.",
"change": ""
},
"next_ex_div": {
"t": "Next ex-dividend date",
"g": "Prices and trends",
"m": "^next ex-dividend",
"what": "The first day the share trades without its next dividend. You must already own it before this day to receive the payment.",
"why": "It tells you which announced dividends you are in line for.",
"read": "The share price usually drops by about the dividend on this day. \"Not announced\" means the exchange lists no date yet; it does not mean there will be no dividend.",
"change": ""
},
"board_meeting": {
"t": "Results date and board meeting",
"g": "Prices and trends",
"m": "^next results|^other board meeting",
"what": "The day a company's board meets, as the company told the exchange. Quarterly results are approved at such a meeting and usually come out the same day.",
"why": "The share price often moves more than usual around results.",
"read": "Some companies announce the date weeks ahead, others only days ahead, and they can change it. A meeting to consider a dividend or fund raising does not mean it will be approved.",
"change": ""
},
"ex_div": {
"t": "Last payment (ex-dividend date)",
"g": "Prices and trends",
"m": "last payment|ex-dividend",
"what": "The most recent dividend and its ex-dividend date: you had to own the share before that date to receive it.",
"why": "It shows how recently the company paid and how much.",
"read": "On the ex-dividend date the share price usually drops by about the dividend, because new buyers no longer get it. That drop is not a loss to existing holders.",
"change": ""
},
"div_growth": {
"t": "Dividend growth",
"g": "Prices and trends",
"m": "dividend growth",
"what": "How fast the total dividend paid each year has grown over the last five full years, as a yearly rate.",
"why": "A company that raises its dividend steadily is usually growing its profits too.",
"read": "+10% means the yearly dividend has grown about 10% a year. A negative figure means the dividend was cut. One special dividend in the first or last year can distort it.",
"change": ""
},
"div_streak": {
"t": "Years paid in a row",
"g": "Prices and trends",
"m": "years paid",
"what": "How many calendar years in a row, up to now, the company has paid at least one dividend.",
"why": "A long unbroken record suggests dividends are a habit the company protects.",
"read": "20 or more is a long record. It counts payment, not growth: the amount may still have been cut in some years.",
"change": ""
},
"etf": {
"t": "ETF (exchange-traded fund)",
"g": "Prices and trends",
"m": "\\betfs?\\b",
"what": "A fund that holds a basket of shares, bonds or gold and itself trades on the stock exchange like a single share.",
"why": "It is a cheap way to buy a whole index or a metal in one trade, at any time during market hours.",
"read": "An index ETF moves almost exactly with its index. Check how much it trades each day: a thinly traded ETF can be hard to sell at a fair price.",
"change": ""
},
"pe": {
"t": "P/E (price to earnings)",
"g": "Prices and trends",
"m": "^p/e|price to earnings",
"what": "The share price divided by the profit per share over the last 12 months: how many rupees you pay for each rupee of yearly profit.",
"why": "It is the most common measure of whether a share is cheap or expensive against what the company earns.",
"read": "A P/E of 20 means the price is 20 times yearly profit. Low can mean cheap or a business in trouble; high can mean expensive or fast-growing. Compare within a sector, not across sectors. A loss-making company has no P/E.",
"change": ""
},
"pb": {
"t": "P/B (price to book)",
"g": "Prices and trends",
"m": "^p/b|price to book",
"what": "The share price divided by the company's net assets per share (what it owns minus what it owes).",
"why": "It is most useful for banks and other asset-heavy businesses.",
"read": "Below 1 means the market values the company at less than its net assets. Software and brand-led companies normally trade far above 1.",
"change": ""
},
"roe": {
"t": "Return on equity (ROE)",
"g": "Prices and trends",
"m": "return on equity|^roe",
"what": "The yearly profit as a percentage of shareholders' own money in the business.",
"why": "It shows how well the company turns the owners' money into profit.",
"read": "15% or more is good, and above 20% is strong if it is steady. A very high figure can come from heavy borrowing, so read it with debt to equity.",
"change": ""
},
"de": {
"t": "Debt to equity",
"g": "Prices and trends",
"m": "debt to equity|^debt",
"what": "How much the company has borrowed compared with shareholders' own money.",
"why": "Borrowing magnifies both profits and trouble; heavily indebted companies suffer most when business slows or rates rise.",
"read": "0.5 means 50 of debt for every 100 of own money. Below 1 is comfortable for most businesses. Banks and lenders run much higher by nature, so the figure is not shown or not comparable for them.",
"change": ""
},
"eg": {
"t": "Earnings growth",
"g": "Prices and trends",
"m": "earnings growth|profit growth",
"what": "How much profit per share grew in the latest quarter compared with the same quarter a year earlier.",
"why": "Over time, share prices follow profits.",
"read": "+15% means profit per share rose by 15%. One quarter can be distorted by one-off items, so look for a pattern across several.",
"change": ""
},
"mcap": {
"t": "Market value (market cap)",
"g": "Prices and trends",
"m": "market value|market cap",
"what": "What the whole company is worth at today's share price: the price times the number of shares.",
"why": "It tells you how big the company is. Large companies are usually steadier; small ones swing more.",
"read": "In India, the 100 largest companies are called large cap, the next 150 mid cap and the rest small cap.",
"change": ""
},
"penny": {
"t": "Penny stock",
"g": "Prices and trends",
"m": "penny",
"what": "A share with a very low price, here under 50 rupees. Most belong to very small companies.",
"why": "They attract buyers because a small amount of money buys many shares, and because they can move a lot in a day.",
"read": "A low price does not make a share cheap: a 5 rupee share can be far more expensive for what the company earns than a 5,000 rupee one. Few people trade these, so prices are easy to push around and hard to sell into.",
"change": ""
},
"circuit": {
"t": "Price limit (circuit)",
"g": "Prices and trends",
"m": "price limit|locked at|locked for",
"what": "The most a share is allowed to move in one day, set by the exchange at 5%, 10% or 20% depending on the share. Once it reaches the limit, trading at any further price stops for the day.",
"why": "It shows shares where buyers or sellers ran out: at an upper limit there are only buyers, at a lower limit only sellers.",
"read": "A share locked at its lower limit cannot be sold, because nobody is buying. Several days in a row at the upper limit is a common sign of a price being pushed up; it often reverses the same way.",
"change": ""
},
"vol_spike": {
"t": "Volume against normal",
"g": "Prices and trends",
"m": "volume against normal|normal volume|traded today",
"what": "How many shares changed hands compared with the average of the last 20 days, and the rupee value traded.",
"why": "A sudden jump in trading means something has drawn attention to the share: news, a rumour or a group of buyers acting together.",
"read": "5 times or more is a spike. In a thinly traded share, a spike with no news is a warning sign, not a signal.",
"change": ""
},
"overnight": {
"t": "Overnight cues",
"g": "Prices and trends",
"m": "opened higher|rose after the open|closed higher than the day before|range the day",
"what": "How markets that trade while yours is shut moved: US shares for India, and Asia, Europe and index futures for the US, plus oil, gold, currencies and bond yields.",
"why": "Markets around the world tend to move together, so the overnight move is the best single guide to how the open will look.",
"read": "The figures show what your index did on past days after a similar overnight move. A falling US market makes a lower open in India more likely, but the day often turns out differently, which is why the range is shown too.",
"change": ""
},
"exp_open": {
"t": "Expected open",
"g": "Prices and trends",
"m": "likely opening|expected opening|typical miss|direction of the open",
"what": "An estimate of where the index will start trading, given as a range, worked out from how overnight markets moved.",
"why": "The opening price is the one part of the day that overnight moves explain well, so it can be estimated with a known error.",
"read": "The range is where the open has landed most of the time in testing. 'Typical miss' is how far the middle of the estimate was from the real open on days it had not seen. It covers the opening price only: what happens after the open is not predictable this way.",
"change": ""
},
"futures": {
"t": "Index futures",
"g": "Prices and trends",
"m": "futures",
"what": "Contracts on an index that trade almost round the clock, including when the stock market itself is shut.",
"why": "Their move since the last close shows where the index is expected to open.",
"read": "S&P 500 futures down 0.5% before the bell means the index is likely to open about that much lower. The move can change right up to the open.",
"change": ""
},
"vix": {
"t": "VIX (fear gauge)",
"g": "Prices and trends",
"m": "\\\\bvix\\\\b|fear gauge",
"what": "A measure of how large traders expect market swings to be over the next month, worked out from option prices.",
"why": "It rises when investors are nervous and falls when they are calm.",
"read": "Below about 15 is calm, above 25 is nervous, above 35 is fear. A rising VIX usually comes with falling share prices.",
"change": ""
},
"yield": {
"t": "Bond yield",
"g": "Prices and trends",
"m": "bond yield",
"what": "The yearly interest rate investors currently get from lending to a government by buying its bonds.",
"why": "It sets the level for interest rates across the economy and competes with shares for investors' money.",
"read": "A sharp rise in the US 10-year yield tends to weigh on share prices worldwide, especially fast-growing companies, and can pull money out of markets such as India.",
"change": ""
},
"delivery": {
"t": "Delivery share",
"g": "Prices and trends",
"m": "delivery|bought to keep",
"what": "The share of a day's trading in a stock that was actually taken into buyers' accounts, as opposed to bought and sold again the same day. The exchange publishes it for every Indian share.",
"why": "It separates real buying to hold from intraday speculation. Two days with the same price rise can look very different once you see how much was delivered.",
"read": "Above about 60% means most of the trading was by people keeping the shares. Below 25% means mostly day trading. A price jump on a low delivery share is more likely to fade; compare it with the stock's own 20-day normal.",
"change": ""
},
"deals": {
"t": "Bulk and block deals",
"g": "Prices and trends",
"m": "deal type|largest deals|large deals",
"what": "Single very large trades. A bulk deal is more than 0.5% of a company's shares traded by one party in a day; a block deal is a large trade arranged between two parties in a special window. The exchange names the buyer or seller.",
"why": "They show which funds, promoters or large investors bought or sold a meaningful stake.",
"read": "Every deal has a buyer and a seller, so one is not better news than the other by itself. Who it was matters more: a promoter selling is different from an index fund rebalancing.",
"change": ""
},
"flows": {
"t": "FII and DII flows",
"g": "Prices and trends",
"m": "institutions|\\\\bfii\\\\b|\\\\bdii\\\\b",
"what": "What foreign institutions (FII) and domestic institutions such as mutual funds and insurers (DII) bought and sold in Indian shares on a day, in crores of rupees.",
"why": "They are the largest investors in Indian shares, so people watch whether they are buying or selling.",
"read": "A positive figure means they bought more than they sold. One day means little. Indian funds often buy when foreign investors sell, and buying can follow a rise as easily as cause it.",
"change": ""
},
"sector": {
"t": "Sector",
"g": "Prices and trends",
"m": "^sector|rank in sector|above its 200-day",
"what": "The line of business a company is in, such as banking, technology or healthcare. Indian stocks use NSE's industry groups; US and Canadian stocks use the standard GICS sectors.",
"why": "Stocks in one sector tend to rise and fall together, so a stock is best judged against its own sector, and a portfolio in one sector is not really spread out.",
"read": "On the Sector page each figure is the middle stock of the sector, so one giant company cannot dominate it. 'Above 200-day' is the share of the sector's stocks in a long-term uptrend. Rank in sector is by 1-year return.",
"change": ""
},
"volatility": {
"t": "Volatility",
"g": "Prices and trends",
"m": "volatil|yearly swings|swings in a year",
"what": "How much the price swings up and down, measured over a year.",
"why": "It is the most common measure of how bumpy the ride is.",
"read": "15% is calm for a share, 30% is bumpy, 60% and above is wild (typical for small companies and crypto). Higher volatility means bigger gains and bigger losses are both normal.",
"change": ""
},
"beta": {
"t": "Beta",
"g": "Prices and trends",
"m": "beta",
"what": "How much a stock tends to move when the whole market moves by 1%.",
"why": "It shows whether a stock amplifies market moves or dampens them.",
"read": "1 means it moves with the market. 1.5 means it tends to move one and a half times as much, up and down. Below 1 means it is steadier than the market.",
"change": ""
},
"breadth": {
"t": "Market breadth",
"g": "Prices and trends",
"m": "rose on (the )?last (trading )?day|advancers",
"what": "The share of stocks in the index that went up on the latest trading day.",
"why": "An index can rise because of a few big companies; breadth shows whether most stocks took part.",
"read": "Above 50% means most stocks rose. A rising index with low breadth is being carried by a few names.",
"change": ""
},
"pattern": {
"t": "Pattern",
"g": "Patterns and signals",
"m": "^pattern$|^patterns$|patterns right now|pattern read today",
"what": "A specific, measurable event in a price chart, such as RSI dropping below 30, a new 52-week high, or five down days in a row.",
"why": "The app checks what happened after each pattern in that stock's own past, to see whether it has meant anything.",
"read": "A pattern is only a description of what just happened. Whether it matters depends on its grade and on the measured accuracy.",
"change": ""
},
"signal": {
"t": "Signal",
"g": "Patterns and signals",
"m": "^signals?$|patterns today|graded signals|swing signal|^past direction$|^signal date$|share of signals",
"what": "A pattern that triggered on the latest close and that has a meaningful record in this stock's past.",
"why": "It marks the stocks where something measurable has just happened.",
"read": "A signal is not a recommendation. Most signals have no edge once tested honestly; see the page called Do patterns work.",
"change": ""
},
"forming": {
"t": "Forming",
"g": "Patterns and signals",
"m": "^forming|about to appear",
"what": "A pattern that has not triggered yet but is close, for example RSI at 32 when the trigger is 30.",
"why": "It shows what to watch over the next few days.",
"read": "A number here is how many patterns are close to triggering. Many never do.",
"change": ""
},
"grade": {
"t": "Grade",
"g": "Patterns and signals",
"m": "^grade$",
"what": "How strong the statistical evidence is that a pattern has worked in this stock's own past: Strong, Moderate, Weak, No edge or Too few.",
"why": "It separates patterns with a consistent record from ones that look good by chance.",
"read": "Strong needs many past cases and a result unlikely to be luck. Too few means there are not enough past cases to judge. A grade is about the past, tested on the same data, so treat it as a first filter only.",
"change": "The number of past cases required is set by min_events in the settings file. Lowering it produces more signals but weaker ones."
},
"cases": {
"t": "Cases",
"g": "Patterns and signals",
"m": "^cases$|^n first$|^n second$|~holds available",
"what": "How many separate times this pattern has happened before in this stock's history.",
"why": "A result based on 100 cases means far more than one based on 10.",
"read": "Under about 15 cases, treat any win rate as noise. The app does not grade a pattern with fewer than 15.",
"change": ""
},
"win": {
"t": "Win rate",
"g": "Patterns and signals",
"m": "^win\\b|past win|came true|^right|^% up$|closed listing day up|^rose after",
"what": "The share of past cases where the price moved in the expected direction over the holding period.",
"why": "It is the simplest summary of how often something worked.",
"read": "Compare it with Normal, not with 50%: most stocks rise over most periods anyway, so 60% can be no better than doing nothing. A high win rate can still lose money if the losses are bigger than the wins.",
"change": ""
},
"normal": {
"t": "Normal (base rate)",
"g": "Patterns and signals",
"m": "^normal$|^on any day$",
"what": "How often this stock was higher after the same number of days on any ordinary day, pattern or not.",
"why": "It is the yardstick: a pattern only matters if it beats what happens normally.",
"read": "If Win is 62% and Normal is 60%, the pattern added almost nothing.",
"change": ""
},
"best_hold": {
"t": "Best hold",
"g": "Patterns and signals",
"m": "best hold|^hold$|clearest window|^window$",
"what": "The holding period, between about 1 and 3 months, after which this pattern showed its biggest advantage in the past.",
"why": "Different patterns play out over different lengths of time.",
"read": "40d means about 40 trading days, roughly two months. It is a description of the past, not an instruction.",
"change": ""
},
"median": {
"t": "Median (typical result)",
"g": "Patterns and signals",
"m": "^median(?!.*atr)|^typical$|avg result|^typical move",
"what": "The middle outcome: half of past cases did better than this and half did worse.",
"why": "It is a fairer 'typical' figure than the average, which one huge move can distort.",
"read": "A median of +3% means the typical past case gained 3% over the holding period.",
"change": ""
},
"lookalike": {
"t": "Look-alikes",
"g": "Patterns and signals",
"m": "look-alikes",
"what": "Past stretches in this stock's own history whose price shape closely resembles the last 30 days.",
"why": "It asks: when the chart looked like this before, what came next?",
"read": "The figure is the typical move over the following 20 days, with the number of look-alikes in brackets. With few look-alikes it means little.",
"change": ""
},
"riskreward": {
"t": "Risk and past return",
"g": "Patterns and signals",
"m": "risk / past return|risk and past return",
"what": "A two-part label comparing a stock with its peers: how rough its ride has been (risk) and how good its typical 3-month return has been (past return).",
"why": "It shows two facts about a stock's past side by side.",
"read": "High, Medium and Low mean the top, middle and bottom third of its peers. It looks only backwards, so it describes character, not the future, and it is not a view on whether to buy.",
"change": ""
},
"verdict": {
"t": "Setup / verdict",
"g": "Patterns and signals",
"m": "^setup$|^verdict$",
"what": "The one-line summary of what followed a stock's active patterns in the past. Shown in the desktop app only, as Buy setup, Sell setup, Watch, Conflicting or No signal. The website does not show it.",
"why": "It combines every pattern active on the stock into one reading.",
"read": "It describes the past, not what to do. Rose or fell appears only when a pattern held up in the accuracy test for that market.",
"change": ""
},
"confidence": {
"t": "Confidence score",
"g": "Patterns and signals",
"m": "score at least|confidence|target hit rate",
"what": "Desktop app only. A probability, from a model trained on past predictions, that a signal will turn out right.",
"why": "It tries to separate the better signals from the weaker ones using conditions at the time.",
"read": "The percentage shown beside each threshold is how often signals at that score were actually right on years the model had not seen. Trust that column, not the score itself.",
"change": ""
},
"policy": {
"t": "Pattern results: held up, no reliable edge, lost money",
"g": "Patterns and signals",
"m": "tradeable|caution \\(watch only\\)|demoted|held up after costs|no reliable edge|lost money",
"what": "How the accuracy study sorts each pattern by what it did on years it never saw, after trading costs. On the website these read: held up after costs, no reliable edge, and lost money (hidden).",
"why": "It keeps patterns with no measured edge from looking more reliable than they were.",
"read": "It describes the past, not what to do next. Each market (India, US, Canada) has its own result from its own study.",
"change": ""
},
"learning": {
"t": "Learning log",
"g": "Patterns and signals",
"m": "^learning$|lessons learned|predictions checked|still open|resolved|logged",
"what": "A record of every pattern the app recorded, checked against what actually happened once its usual period ended.",
"why": "It lets the app mark its own homework instead of only quoting backtests.",
"read": "Checked or resolved predictions have a result; open ones are still inside their holding period. Under about 30 resolved, the hit rate is noise.",
"change": ""
},
"edge": {
"t": "Edge, measured in R",
"g": "Accuracy and testing",
"m": "net edge|edge net|net per trade|edge vs control|^edge|holdout net",
"what": "How much better a pattern did than the same trade on a random nearby day in the same stock. R is the amount risked on a trade: 1R is the distance from entry to the stop.",
"why": "Comparing with a random day removes the market's general rise, so what is left is what the pattern itself contributes.",
"read": "+0.10R net means each trade made a tenth of the amount risked, after costs, more than a random entry. Zero or negative means the pattern adds nothing. 'Net' means after trading costs.",
"change": ""
},
"costs": {
"t": "Round-trip cost",
"g": "Accuracy and testing",
"m": "round trip costs|round-trip cost",
"what": "The cost of getting in and out of a trade: brokerage, taxes and the gap between buying and selling prices.",
"why": "A small edge can disappear entirely once costs are paid.",
"read": "Shown in R, it is the share of the amount risked that costs eat. For very short trades costs are larger than any edge, which is why the minute-level rows are negative.",
"change": ""
},
"p_adj": {
"t": "Adjusted p-value",
"g": "Accuracy and testing",
"m": "p adj",
"what": "The chance that a result this good would appear by luck alone, corrected for the fact that many patterns were tested at once.",
"why": "Test enough patterns and some will look good by chance; the correction guards against that.",
"read": "Below 0.05 is usually taken as unlikely to be luck. Above 0.2 is indistinguishable from chance.",
"change": ""
},
"oos": {
"t": "Tested on unseen data",
"g": "Accuracy and testing",
"m": "holdout|first half|second half|unseen years|years better|years pointing",
"what": "Checking a pattern on years that were not used to find it. The history is split: one part to discover, a later part (the holdout) to confirm.",
"why": "A pattern that only worked on the data it was found in is usually a coincidence.",
"read": "Trust results that hold in both halves. An edge that is positive in the first half and gone in the second has faded.",
"change": ""
},
"atr": {
"t": "ATR (average true range)",
"g": "Accuracy and testing",
"m": "atr",
"what": "The average size of a stock's daily price range over recent days.",
"why": "It is used to set targets and stops that suit how much each stock normally moves.",
"read": "An ATR of 2% means the stock typically moves about 2% in a day. Calm stocks have a small ATR, jumpy ones a large one.",
"change": ""
},
"target_stop": {
"t": "Target and stop",
"g": "Accuracy and testing",
"m": "target : stop",
"what": "The price at which a trade is closed for a profit (target) and the price at which it is closed for a loss (stop), set as multiples of ATR.",
"why": "Every result here assumes a fixed plan for getting out, so trades can be compared fairly.",
"read": "2:1 means the target is twice as far away as the stop. Wider targets win less often but win more each time, so a win rate means nothing without this ratio.",
"change": ""
},
"horizon": {
"t": "Horizon",
"g": "Accuracy and testing",
"m": "^horizon|^rung",
"what": "How long a trade is held, from minutes to years.",
"why": "The same pattern is a different bet over 5 minutes than over 3 months, so each is measured separately.",
"read": "Short horizons have many more cases but costs eat the result. Very long horizons have too few cases to measure at all.",
"change": ""
},
"events": {
"t": "Events graded",
"g": "Accuracy and testing",
"m": "events graded|^tickers$",
"what": "The number of past pattern occurrences the study tested, across all the stocks in it.",
"why": "More events means the conclusions rest on more evidence.",
"read": "Tens of thousands of events across hundreds of stocks is a solid sample; a few hundred is thin.",
"change": ""
},
"var": {
"t": "Value at risk (VaR)",
"g": "Risk",
"m": "var 9|1-day loss",
"what": "The loss in a single day that your portfolio has exceeded only rarely in the past: on 1 day in 20 (95%) or 1 day in 100 (99%).",
"why": "It puts a rupee figure on a bad day, based on how your current holdings actually moved.",
"read": "A 95% VaR of 20,000 means that on a typical bad day (about once a month) you would have lost more than 20,000. It says nothing about how much worse the very worst days get.",
"change": ""
},
"cvar": {
"t": "Average loss on the worst days",
"g": "Risk",
"m": "average loss on those worst",
"what": "The average loss on the worst 5% of days, also called CVaR or expected shortfall.",
"why": "VaR tells you where bad days begin; this tells you how bad they are on average.",
"read": "It is always larger than VaR. A big gap between the two means occasional very severe days.",
"change": ""
},
"risk_share": {
"t": "Share of risk",
"g": "Risk",
"m": "share of risk",
"what": "How much of your portfolio's total ups and downs comes from each holding.",
"why": "A holding can be 10% of your money but 30% of your risk if it swings a lot.",
"read": "When share of risk is well above the holding's weight, that position is driving your portfolio more than its size suggests.",
"change": ""
},
"target_mix": {
"t": "Target mix and drift",
"g": "Risk",
"m": "outside the split you chose",
"what": "Your target mix is how you want your money divided, such as shares, deposits and gold. Drift is how far you are from it now.",
"why": "Prices of different things rise at different speeds, so a split changes by itself even when you do nothing.",
"read": "8% outside means moving 8% of the money counted would bring back your split. It does not say whether to move it: selling can cost tax and fees.",
"change": "The split is yours to set. A different one changes the drift and the cost shown, not what you hold."
},
"effective_n": {
"t": "Effective number of holdings",
"g": "Risk",
"m": "effective number",
"what": "How many equal-sized holdings your portfolio behaves like, once uneven sizes are taken into account.",
"why": "Owning 20 stocks with most of the money in 2 is not really diversified.",
"read": "If you hold 15 stocks but the effective number is 4, your money is concentrated in a few of them.",
"change": ""
},
"stress": {
"t": "Stress test",
"g": "Risk",
"m": "^scenario|hit hardest|worst fall of (this|today)",
"what": "What would have happened to today's holdings in a past crisis, such as 2008 or the 2020 COVID fall.",
"why": "It shows how your mix behaves when markets fall hard, not just on ordinary days.",
"read": "The figure is the fall your current portfolio would have taken over that period. 'Estimated' means a holding did not exist then, so its link to the market was used instead.",
"change": ""
},
"weight": {
"t": "Weight",
"g": "Risk",
"m": "^weight$|in your 3 largest",
"what": "The share of your total money that is in one holding.",
"why": "It shows how much each position matters to your overall result.",
"read": "25% means a quarter of your portfolio. Many investors keep single stocks under 10%.",
"change": ""
},
"pnl": {
"t": "Profit and loss (P&L)",
"g": "Risk",
"m": "^p&l|paper loss|^net$",
"what": "The gain or loss on a holding compared with what you paid for it.",
"why": "It shows where you are making and losing money.",
"read": "A paper loss or gain is not real until you sell. Tax applies only when you sell.",
"change": ""
},
"tail": {
"t": "Worst and best cases",
"g": "Risk",
"m": "1 in 10|^worst$|^best$|worst / best",
"what": "The outcome at the bad end (or good end) of what has happened before, for example the worst tenth of past cases.",
"why": "An average hides the bad days; this shows how bad a bad one has been.",
"read": "'Worst 1 in 10' of -12% means that one case in ten lost 12% or more. Plan for that, not for the average.",
"change": ""
},
"cost_basis": {
"t": "Quantity and average price",
"g": "Risk",
"m": "avg price|qty · avg|^qty$|^invested$|^put in$",
"what": "How many shares or units you hold, and the average price you paid for them.",
"why": "Profit, loss and tax are all worked out from what you paid.",
"read": "If you bought in several lots, the average price is the total paid divided by the total quantity.",
"change": ""
},
"networth": {
"t": "Net worth",
"g": "Risk",
"m": "net worth|everything you own",
"what": "Everything you own (investments, deposits, property, gold) minus everything you owe (loans).",
"why": "It is the single number that shows whether you are getting richer over time.",
"read": "Track the change from year to year rather than the level. Paying down a loan raises net worth just as saving does.",
"change": ""
},
"nav": {
"t": "NAV (net asset value)",
"g": "Mutual funds",
"m": "\\bnav\\b",
"what": "The price of one unit of a mutual fund, published once each business day.",
"why": "It is the fund's equivalent of a share price; every fund figure here is worked out from its NAV history.",
"read": "The NAV level by itself means nothing (a NAV of 500 is not 'expensive'). Only the change over time matters.",
"change": ""
},
"plan": {
"t": "Direct plan and Regular plan",
"g": "Mutual funds",
"m": "regular plan|regular-plan",
"what": "Two versions of the same fund. Direct is bought straight from the fund house. Regular is bought through a distributor, who is paid a commission out of the fund every year.",
"why": "The holdings are identical, so the commission is a pure cost to the investor.",
"read": "The percentage is how much less the Regular plan returned each year. 1% a year sounds small but compounds: on 1 lakh over 10 years at 12% growth it costs about 26,000.",
"change": "You can switch an existing Regular holding to Direct, but that counts as a sale, so exit load and capital gains tax may apply."
},
"expense": {
"t": "Expense ratio",
"g": "Mutual funds",
"m": "expense ratio",
"what": "The share of your money the fund takes every year to pay for running it, already deducted before the NAV is published.",
"why": "Costs are the one part of a fund's future return you can know in advance.",
"read": "0.2% is cheap (typical for an index fund); 1% or more is expensive for a Direct plan. On 10 lakh, 1% is 10,000 a year, every year, whether the fund does well or not. Returns shown here are already after this cost.",
"change": ""
},
"aum": {
"t": "Fund size (AUM)",
"g": "Mutual funds",
"m": "\\baum\\b|fund size",
"what": "The total money invested in the fund by everyone, called assets under management.",
"why": "Very small funds can be closed or merged; very large small cap funds can struggle to buy and sell without moving prices.",
"read": "It is a measure of size, not quality. A large fund is not a better fund.",
"change": ""
},
"overlap_pair": {
"t": "Moves together",
"g": "Mutual funds",
"m": "moved together|moves together",
"what": "How closely two funds' daily ups and downs match, from 0% (unrelated) to 100% (identical).",
"why": "Two funds that move together are holding much the same things, so owning both adds little spread.",
"read": "Above about 97% they are almost the same fund in practice. Share funds in one country usually sit between 85% and 95% because they follow the same market. Below about 75% they behave differently. It is measured from NAV moves, not from the funds' published holdings.",
"change": ""
},
"sip_range": {
"t": "Worst, typical and best period",
"g": "Mutual funds",
"m": "worst period|typical period|best period|every .*-year stretch",
"what": "The outcome of the same monthly investment over every stretch of that length in the fund's history, from the least lucky start date to the luckiest.",
"why": "When you start matters a great deal; one figure for 'the 5-year return' hides that.",
"read": "Plan on the typical figure and be prepared for the worst one. A fund with a short history has few periods, so the range is less reliable.",
"change": ""
},
"index_fund": {
"t": "Index fund yardstick",
"g": "Mutual funds",
"m": "vs index fund|beat index",
"what": "A comparison with a low-cost index fund that simply buys every stock in the same part of the market.",
"why": "An actively managed fund charges more, so the fair question is whether it beat the simple alternative.",
"read": "'vs index fund' is the fund's yearly return minus the index fund's. 'Beat index fund' is how often it was ahead over every 3-year stretch; below 50% means the index fund was usually the better choice.",
"change": ""
},
"rank": {
"t": "Rank in category",
"g": "Mutual funds",
"m": "rank in category",
"what": "Where the fund stands among the funds of its own category in this list, by 3-year return.",
"why": "Comparing a small cap fund with a debt fund is meaningless; rank inside the category is fair.",
"read": "1 of 12 is the best of twelve. Rankings change a lot from one period to the next, so a top rank is not a promise.",
"change": ""
},
"sip": {
"t": "SIP (systematic investment plan)",
"g": "Mutual funds",
"m": "a month$|\\bsip\\b",
"what": "Investing a fixed amount every month instead of one lump sum.",
"why": "Most people invest from salary, so this shows what regular investing would actually have produced.",
"read": "The big figure is what 10,000 a month became. The yearly return beside it is the XIRR, which accounts for each instalment having been invested for a different length of time.",
"change": ""
},
"xirr": {
"t": "XIRR",
"g": "Mutual funds",
"m": "xirr",
"what": "Your true yearly return when money went in or came out at different times.",
"why": "A simple gain percentage is misleading when you invested in instalments; XIRR treats each payment by its own date.",
"read": "It is directly comparable with a fixed deposit rate or a fund's yearly return. 12% XIRR means your money grew as if it earned 12% a year.",
"change": ""
},
"overlap": {
"t": "Funds doing the same job",
"g": "Mutual funds",
"m": "pairs doing the same job",
"what": "Pairs of your funds whose daily moves track each other almost exactly.",
"why": "Two funds that move together hold much the same things, so owning both adds cost without adding spread.",
"read": "0 pairs is good. For each pair listed, keeping one is usually enough.",
"change": ""
},
"category": {
"t": "Fund category",
"g": "Mutual funds",
"m": "^category$|^fund$",
"what": "The kind of fund, defined by what it must invest in: Large Cap (the 100 biggest companies), Mid Cap, Small Cap, Flexi Cap (any size), ELSS (tax saving with a 3-year lock-in), Index (copies an index), Hybrid (shares and bonds), Debt (bonds), Gold.",
"why": "Risk and return differ far more between categories than between funds of one category.",
"read": "Small and mid cap funds swing the most and have returned the most over long periods; debt funds are the steadiest. Compare a fund only with others of its category.",
"change": ""
},
"ipo": {
"t": "IPO (initial public offering)",
"g": "IPOs",
"m": "^ipos?$|similar past ipo",
"what": "The first time a company sells its shares to the public and lists on the stock exchange.",
"why": "Shares are offered at a fixed price band before trading starts, and often open higher or lower on the first day.",
"read": "Mainboard IPOs are larger companies. SME IPOs are small companies with big minimum amounts and thin trading, so they are much riskier.",
"change": ""
},
"gmp": {
"t": "GMP (grey market premium)",
"g": "IPOs",
"m": "gmp",
"what": "The extra amount people are paying for IPO shares in unofficial trading before the listing.",
"why": "It is the market's rough guess of the listing-day price.",
"read": "It is unofficial, unverified and can be manipulated. SEBI's press release of 23 Nov 2026 asks that it not be spread on any platform, so the website does not show it.",
"change": ""
},
"subscribed": {
"t": "Subscription",
"g": "IPOs",
"m": "subscribed",
"what": "How many times over the shares on offer were applied for.",
"why": "It shows demand, and decides your chance of getting any shares.",
"read": "10x means ten shares were applied for per share available. In a heavily subscribed issue most small applicants get nothing.",
"change": ""
},
"listing": {
"t": "Listing day",
"g": "IPOs",
"m": "listing|^listed$",
"what": "The first day the shares trade on the exchange after the IPO.",
"why": "IPO gains or losses are usually judged by where the price closes that day against the issue price.",
"read": "Listing open is the first traded price; listing-day close is where it ended the day. '3 months after listing' shows whether the first-day move lasted.",
"change": ""
},
"ipo_call": {
"t": "Apply, Neutral or Avoid",
"g": "IPOs",
"m": "^call$",
"what": "A label from a model trained on past IPOs that estimates the chance of the shares closing listing day above the issue price.",
"why": "It summarises GMP, subscription, issue size and the market's mood into one reading based on history. Only the desktop app shows it; the website does not.",
"read": "It covers listing day only, it is not a recommendation, and getting an allotment is a separate matter.",
"change": ""
},
"segment": {
"t": "Segment",
"g": "IPOs",
"m": "^segment$",
"what": "Whether an IPO is on the main exchange board (mainboard) or the small-company platform (SME).",
"why": "The two behave very differently, so they are measured separately.",
"read": "SME issues have higher minimum amounts, far less trading and more extreme outcomes.",
"change": ""
},
"emi": {
"t": "EMI (equated monthly instalment)",
"g": "Loans and savings",
"m": "^emi",
"what": "The fixed amount you pay on a loan every month, covering interest plus part of the amount borrowed.",
"why": "It is the figure that decides whether a loan fits your monthly budget.",
"read": "In the early years most of each EMI is interest. A longer tenure lowers the EMI but raises the total interest paid.",
"change": "Raising the EMI or making part-payments shortens the loan and cuts total interest sharply."
},
"principal": {
"t": "Principal and interest",
"g": "Loans and savings",
"m": "principal left|still owed|interest paid|interest still to pay|^loan$",
"what": "Principal is the amount you borrowed that is still unpaid. Interest is what the lender charges for it.",
"why": "Only the principal part of each payment reduces what you owe.",
"read": "Compare 'interest paid so far' with 'principal left' to see how much of your payments has gone to the lender.",
"change": ""
},
"tenure": {
"t": "Tenure",
"g": "Loans and savings",
"m": "^tenure",
"what": "The length of the loan or deposit, in months or years.",
"why": "It decides both the monthly payment and the total interest.",
"read": "A 20-year home loan at 9% costs roughly as much in interest as the amount borrowed.",
"change": "Shortening the tenure raises the EMI but saves a large amount of interest."
},
"fd": {
"t": "Fixed deposit (FD)",
"g": "Loans and savings",
"m": "beat fd|^deposit$|^matures$|at maturity|in fds, bonds",
"what": "Money lent to a bank for a fixed time at a fixed interest rate.",
"why": "It is the usual safe yardstick: an investment should beat it to be worth the risk.",
"read": "Interest is taxed at your income tax rate every year, so the after-tax return is lower than the quoted rate.",
"change": ""
},
"parked": {
"t": "Parked money (offset loan)",
"g": "Loans and savings",
"m": "parked|parking",
"what": "Spare money kept in an account linked to a home loan, which reduces the amount interest is charged on while staying available to withdraw.",
"why": "It cuts loan interest without locking the money away.",
"read": "Every rupee parked saves interest at the loan rate, which is usually more than a deposit pays after tax.",
"change": "Parking more shortens the loan; withdrawing it lengthens the loan again."
},
"assumed_return": {
"t": "Assumed return",
"g": "Loans and savings",
"m": "assumed return|expected return|price rise %|or index fund at",
"what": "The yearly growth rate you choose for the calculation.",
"why": "No one knows future returns, so the calculator needs your estimate.",
"read": "For Indian shares over long periods, 10% to 12% a year has been typical; for deposits and bonds, 6% to 7%. A cautious figure is safer for planning.",
"change": "This is the most powerful input: over 20 years, 12% instead of 10% makes the final amount about 40% larger."
},
"step_up": {
"t": "Yearly increase in SIP (step-up)",
"g": "Loans and savings",
"m": "increase sips",
"what": "Raising your monthly investment by a fixed percentage every year, usually in line with pay rises.",
"why": "Small yearly increases add up to a much larger final amount.",
"read": "10% means a 10,000 SIP becomes 11,000 next year, 12,100 the year after, and so on.",
"change": "A 10% yearly step-up roughly doubles the final amount of a 20-year SIP compared with keeping it flat."
},
"interest_rate": {
"t": "Interest rate",
"g": "Loans and savings",
"m": "loan rate|^rate %|^rates for 1",
"what": "The yearly percentage a lender charges, or a deposit pays.",
"why": "It decides the cost of a loan or the income from a deposit.",
"read": "On a loan, compare the effective yearly rate including fees, not just the headline rate.",
"change": "On a long home loan, 1 percentage point less cuts total interest by roughly 12% to 15%."
},
"fd_ladder": {
"t": "FD ladder",
"g": "Loans and savings",
"m": "^rungs",
"what": "Splitting money across deposits of different lengths (1, 2, 3 years and so on) so that one matures every year.",
"why": "It keeps money available regularly and averages out interest rate changes.",
"read": "Each rung is one deposit. When it matures you either use it or reinvest at the longest length.",
"change": ""
},
"inflation": {
"t": "After inflation (today's money)",
"g": "Loans and savings",
"m": "^inflation|after inflation|today's money|in today's|today's ₹",
"what": "An amount adjusted for rising prices, so a future sum is shown as what it would buy today.",
"why": "1 crore in 20 years will buy far less than 1 crore now.",
"read": "At 6% inflation, prices double in about 12 years, so a future amount is worth half as much in today's money.",
"change": "The inflation rate you assume changes every long-term figure a lot. 6% is a reasonable long-run figure for India."
},
"regime": {
"t": "Old and new tax regime",
"g": "Tax",
"m": "regime",
"what": "Two ways of calculating income tax in India. The new regime has lower rates and almost no deductions. The old regime has higher rates but allows deductions such as 80C, HRA and home loan interest.",
"why": "You choose one each year, and the better choice depends on your salary and deductions.",
"read": "The calculator shows the tax under both; pick the lower. Higher deductions favour the old regime.",
"change": "Salaried people can switch every year when filing."
},
"tax_slab": {
"t": "Tax slab",
"g": "Tax",
"m": "slab",
"what": "The income tax rate that applies to your highest band of income, such as 20% or 30%.",
"why": "Interest, rent and short-term gains on some assets are taxed at this rate, so it changes what you keep.",
"read": "If your slab is 30%, a deposit paying 7% leaves about 4.9% after tax.",
"change": "A higher slab makes tax-efficient options such as equity funds held long term look better against deposits."
},
"disability": {
"t": "Disability deductions (80U, 80DD)",
"g": "Tax",
"m": "80dd|80u",
"what": "Fixed deductions under the old tax regime: 80U for your own disability, 80DD for a dependent's.",
"why": "They reduce taxable income by a set amount regardless of what was spent.",
"read": "75,000 for a disability of 40% or more, and 1,25,000 for a severe one (80% or more). They do not apply in the new regime.",
"change": ""
},
"capgains": {
"t": "Short-term and long-term capital gains",
"g": "Tax",
"m": "long[- ]term|short[- ]term|holding period|^bought in",
"what": "The profit when you sell an investment. For shares and equity funds held up to 12 months it is short-term; held longer it is long-term.",
"why": "The two are taxed at different rates.",
"read": "On listed shares and equity funds, short-term gains are taxed at 20% and long-term gains at 12.5% above an exempt amount of 1.25 lakh a year.",
"change": ""
},
"corp_bonus": {
"t": "Bonus shares",
"g": "Tax",
"m": "bonus share|^bonus$|\\(\\d+ bonus\\)",
"what": "Free extra shares a company gives to its shareholders, in a fixed ratio to what they hold. A 1:2 bonus gives 1 new share for every 2 held.",
"why": "The share price falls to match, so you are no richer on the day. For tax, the free shares count as having cost nothing.",
"read": "Your original shares keep their full cost. The bonus shares are held from the day they were allotted, so they become long-term later than the originals.",
"change": ""
},
"corp_split": {
"t": "Stock split and face value",
"g": "Tax",
"m": "face value|stock split|date of the split",
"what": "A split cuts each share into smaller ones by lowering its face value: from ₹10 to ₹2 turns 1 share into 5. A consolidation does the opposite.",
"why": "It makes one share cheaper to buy. The value of the company and of your holding does not change.",
"read": "Your total cost stays the same and is spread over the new number of shares.",
"change": ""
},
"corp_demerger": {
"t": "Demerger",
"g": "Tax",
"m": "demerger|original company|new[- ]company",
"what": "A company moves one of its businesses into a separate company and gives you shares in it.",
"why": "Your old cost is shared between the two companies, so both costs change even though you paid nothing.",
"read": "The company publishes the percentages on the stock exchange. If 80% stays, a share that cost ₹100 now counts as ₹80, and the other ₹20 belongs to the new company's shares.",
"change": ""
},
"corp_cost": {
"t": "Cost for tax",
"g": "Tax",
"m": "tax cost|cost per share for tax|cost for tax",
"what": "The amount the tax law treats as what you paid for a share. The gain on a sale is the sale price less this cost.",
"why": "It can differ from the average your broker's app shows, above all after a bonus issue.",
"read": "A lower cost means a bigger taxable gain when you sell.",
"change": ""
},
"harvest": {
"t": "Tax harvesting",
"g": "Tax",
"m": "sell & rebuy|gain booked|can offset|tax-free long-term",
"what": "Selling and buying back to use the yearly tax-free allowance on long-term gains, or to book a loss that reduces tax on other gains.",
"why": "Used each year, it legally lowers the tax you pay when you finally sell.",
"read": "'Tax-free long-term gain still available' is how much more gain you can book this year without tax. 'Can offset' is a loss that can be set against gains.",
"change": ""
},
"std_deduction": {
"t": "Standard deduction",
"g": "Tax",
"m": "standard deduction",
"what": "A flat amount subtracted from salary (or from rent received, as 30%) before tax is worked out, with no proof needed.",
"why": "It lowers taxable income for everyone who qualifies.",
"read": "For salary it is 75,000 in the new regime and 50,000 in the old one.",
"change": ""
},
"lrs": {
"t": "LRS and TCS",
"g": "Tax",
"m": "\\btcs\\b|\\blrs\\b",
"what": "LRS is the limit on how much a resident can send abroad each year (250,000 US dollars). TCS is tax collected up front by the bank on money sent abroad.",
"why": "Both apply when you buy US shares from India.",
"read": "TCS is not an extra tax: it is adjusted against your income tax or refunded when you file.",
"change": ""
},
"rental_yield": {
"t": "Rental yield",
"g": "Property and metals",
"m": "gross yield|rental yield|net yield|gross rent|net rent",
"what": "A year's rent as a percentage of the property's value.",
"why": "It is the income return from owning property, comparable with a deposit rate.",
"read": "Indian homes typically yield 2% to 3%. Net yield is after maintenance and property tax, so it is lower.",
"change": ""
},
"carry": {
"t": "Carry",
"g": "Property and metals",
"m": "carry",
"what": "Rental yield minus the home loan interest rate.",
"why": "It shows whether rent covers the cost of the money borrowed to buy.",
"read": "Negative carry means the owner pays in every month and is relying on the price rising. Most Indian cities have negative carry.",
"change": ""
},
"price_income": {
"t": "Price to income",
"g": "Property and metals",
"m": "price / income|price to income",
"what": "The price of a typical home divided by a typical household's yearly income.",
"why": "It measures how affordable housing is in a city.",
"read": "5 means a home costs five years of income. Above 10 is very expensive.",
"change": ""
},
"price_rent": {
"t": "Price to rent",
"g": "Property and metals",
"m": "price / rent|price to rent",
"what": "The price of a home divided by a year's rent for a similar one.",
"why": "It shows whether buying is expensive compared with renting.",
"read": "Above about 25, renting is usually much cheaper than buying.",
"change": ""
},
"property_costs": {
"t": "Costs of owning property",
"g": "Property and metals",
"m": "buying costs|selling costs|running costs|local tax on rent",
"what": "The money that goes out beyond the price: stamp duty and registration when buying, brokerage when selling, and maintenance and property tax every year.",
"why": "They are large enough to change whether buying beats renting.",
"read": "In India buying costs are typically 6% to 8% of the price and running costs about 1% a year.",
"change": "Higher costs raise the price growth you need just to break even."
},
"currency": {
"t": "Currency change",
"g": "Property and metals",
"m": "currency vs",
"what": "How much the foreign currency gains or loses against the rupee each year.",
"why": "For property or shares abroad, the exchange rate adds to or subtracts from your return in rupees.",
"read": "The rupee has lost about 3% a year against the US dollar over the long run, which adds to a dollar asset's rupee return.",
"change": ""
},
"break_even": {
"t": "Break-even growth",
"g": "Property and metals",
"m": "break even|break-even|must rise this much",
"what": "The yearly price rise needed just to cover the costs of owning: loan interest, maintenance and buying costs, less rent.",
"why": "It shows how much you are relying on the price going up.",
"read": "If break-even is 6% a year and prices rise 4%, owning lost money compared with renting.",
"change": ""
},
"reit": {
"t": "REIT (real estate investment trust)",
"g": "Property and metals",
"m": "\\breit",
"what": "A company that owns rented buildings such as offices and malls, and whose units trade on the stock exchange like shares.",
"why": "It lets you invest in property with a small amount and sell any day, unlike a flat.",
"read": "A REIT pays out most of its rent as regular income. Its unit price moves with interest rates and how full its buildings are.",
"change": ""
},
"gold_silver": {
"t": "Gold to silver ratio",
"g": "Property and metals",
"m": "ounces of silver|percentile of the last 20|standard deviations from",
"what": "How many ounces of silver it takes to buy one ounce of gold.",
"why": "It shows which of the two metals is expensive compared with the other, against its own history.",
"read": "A high percentile means silver is unusually cheap next to gold, and a low one the reverse. It says nothing about either price alone.",
"change": ""
},
"real_price": {
"t": "Real (inflation-adjusted) price",
"g": "Property and metals",
"m": "real peak",
"what": "A past price restated in today's money.",
"why": "A record price in rupees may still be below an old peak once inflation is counted.",
"read": "'vs its real peak' is how far today's price is from its inflation-adjusted high.",
"change": ""
},
"premoney": {
"t": "Pre-money and post-money valuation",
"g": "Startups",
"m": "pre-money|the valuation you effectively",
"what": "What a company is valued at just before new investment (pre-money) and just after (post-money, which is pre-money plus the money raised).",
"why": "It decides what share of the company the new investor gets.",
"read": "Raising 1 crore at a 4 crore pre-money gives the investor 1 out of 5 crore, which is 20%.",
"change": ""
},
"dilution": {
"t": "Dilution",
"g": "Startups",
"m": "ownership at the next|^owns$|^gets$|^holder$|^raise|^round$|you own now|founder shares|investor shares",
"what": "The fall in your percentage ownership when a company issues new shares to raise money.",
"why": "Every funding round shrinks existing holders' share, even if the company grows.",
"read": "Owning 10% and then seeing a 20% round leaves you with 8%. The share is smaller but may be worth more.",
"change": ""
},
"option_pool": {
"t": "Option pool",
"g": "Startups",
"m": "option pool",
"what": "Shares set aside to give to future employees.",
"why": "Investors usually ask for the pool to be created before they invest, which dilutes the founders, not the investors.",
"read": "A 10% pool created before a round takes 10% from existing holders on top of the round's own dilution.",
"change": "A larger pool means more dilution for founders now."
},
"liq_pref": {
"t": "Liquidation preference",
"g": "Startups",
"m": "preference x|participation cap|exit proceeds",
"what": "The investors' right to get their money back (or a multiple of it) before anyone else when the company is sold.",
"why": "In a modest sale it can leave founders and employees with far less than their percentage suggests.",
"read": "1x means investors first take back what they put in. 'Participating' means they then also share in what is left; a cap limits that.",
"change": "A higher multiple or uncapped participation shifts more of a sale's proceeds to investors."
},
"power_law": {
"t": "Power law",
"g": "Startups",
"m": "deals per year|of deals fail",
"what": "The pattern in startup investing where a tiny number of investments produce almost all of the return.",
"why": "It means a portfolio needs enough investments to have a real chance of holding a big winner.",
"read": "If 1 deal in 30 returns 30x and most return nothing, a portfolio of 5 deals will usually lose money.",
"change": ""
},
"risk_sizing": {
"t": "Risk per trade and position size",
"g": "Risk",
"m": "risk per trade|max in one stock|capital ₹|^loss you can accept|^most you would put in one stock",
"what": "How much of your money you are prepared to lose on one trade if the stop is hit, and the largest share you will put in one stock.",
"why": "It turns a stop level into a number of shares to buy, so one bad trade cannot do serious damage.",
"read": "Risking 1% of 5 lakh means losing at most 5,000 on a trade. If the stop is 5% below entry, the position is 1 lakh.",
"change": "A higher risk per trade means bigger positions and bigger swings in your account."
},
"stt": {
"t": "Securities transaction tax (STT)",
"g": "Tax",
"m": "^securities transaction tax|^stt\\b",
"what": "A tax the government takes on every share, futures and options trade made on an Indian exchange.",
"why": "It is charged whether you gain or lose, and for frequent traders it is often the largest cost.",
"read": "Shares held overnight pay 0.1% on buying and on selling. Intraday shares, futures and options pay on selling only; for options it is a share of the premium.",
"change": ""
},
"maxloss": {
"t": "Most it can lose or gain",
"g": "Risk",
"m": "most it can (lose|gain)",
"what": "The worst and the best result on expiry day over every possible price, with the premiums included.",
"why": "Two positions can have the same chance of a gain and very different losses when they go wrong.",
"read": "'No limit' as a loss means it keeps growing as the price moves. That happens when more calls or futures are sold than bought.",
"change": ""
},
"mtf": {
"t": "Margin trading facility (MTF)",
"g": "Risk",
"m": "^borrowed from the broker|^loan interest|^your own money, %",
"what": "A loan from your broker to buy shares: you pay part of the price, the broker pays the rest, and the shares are pledged to the broker.",
"why": "Interest runs every day, weekends included, and the loan makes both gains and losses bigger on your own money.",
"read": "If you pay 40% yourself, a 10% fall in the share takes about 25% of your own money, before interest.",
"change": "Paying a smaller part yourself means a bigger loan, more interest and a margin call after a smaller fall."
},
"margin_call": {
"t": "Margin call",
"g": "Risk",
"m": "^margin call|^stake your broker requires|^your stake then",
"what": "The broker's demand for more money when your own part of a borrowed position has become too small.",
"why": "If the money does not come in time, the broker can sell your shares at whatever the price is then.",
"read": "Your stake is the value of the shares minus the loan. The lower the margin call price is below today's price, the more room there is.",
"change": "A higher required stake brings the margin call at a higher price. Brokers set it for each stock and can raise it."
},
"safe": {
"t": "SAFE",
"g": "Startups",
"m": "\\bsafes?\\b(?! interest)|valuation cap|^discount %",
"what": "A simple agreement for future equity: money given to a startup now that turns into shares at the next priced funding round, usually at a discount or under a valuation cap.",
"why": "It is the most common way very early startups raise money without setting a valuation.",
"read": "A lower cap or a bigger discount gives the investor more shares when it converts.",
"change": ""
},
"multiple": {
"t": "Multiple",
"g": "Startups",
"m": "^multiple|expected average multiple|target multiple",
"what": "How many times over an investment returned its money.",
"why": "Early-stage investing is judged by multiples because most of the return comes from a few big wins.",
"read": "3x means 1 lakh became 3 lakh. Most startup investments return less than 1x; a few return 10x or more.",
"change": ""
}
};
// GLOSS-END
const GKEYS=Object.keys(GLOSS);GKEYS.forEach(k=>{try{GLOSS[k].re=new RegExp(GLOSS[k].m,'i')}catch(e){GLOSS[k].re=/$^/}});   // an old browser that cannot read a pattern just shows no button for it
const HELP_ON=()=>LS.get('pd_help',true)!==false;
function glossFor(txt){txt=(txt||'').replace(/[▾▴]/g,'').trim().toLowerCase();if(!txt||txt.length>70)return null;return GKEYS.find(k=>GLOSS[k].re.test(txt))||null}
const infoBtn=k=>`<button type="button" class="ib" data-k="${k}" aria-label="What is ${esc(GLOSS[k].t)}?">i</button>`;
// what each page is for, shown once at the top while tips are on
const PAGE_HELP=[
  ['flows','There are two kinds of big investors: foreign investors (funds from abroad) and Indian institutions (mutual funds, insurers, pension funds). This page shows who put money into Indian shares, who took it out, and which stocks they bought in the last three months companies have reported.'],
  ['weekly','One page for the whole week: which markets rose or fell, the biggest movers, and who was buying.'],
  ['dates','When the companies you own or follow report results, hold board meetings or pay dividends, as announced to the exchange. A date nobody has announced is never guessed.'],
  ['reactions','Companies report their profits every three months, and the share price often jumps or drops. This page shows how each stock moved after its latest results, next to how much it usually moves.'],
  ['costs','Every share, futures or options trade in India pays brokerage, taxes and exchange fees. This page adds them up and shows how far the price must move before you are level.'],
  ['payoff','Put up to eight options or futures together and see what the whole position gains or loses at every price on expiry day. It shows the most you can lose before you think about what you might gain.'],
  ['sizing','Work out how many shares fit a loss you choose, and what it costs to buy shares partly with money borrowed from your broker. The numbers you type stay in your browser.'],
  ['options','An option is a contract to buy or sell at a fixed price before a set date. Enter the numbers from your broker to see what an option should cost and how fast it loses value. Most people who trade options lose money.'],
  ['pairs','Some companies in the same business usually move together. This page checks whether the gap between two share prices tends to close again after it widens. Usually it does not last.'],
  ['quant','A reference list of formulas that professional traders use, for the curious and for interview practice. You do not need any of it to use ZOSH.'],
  ['wealth','Enter what you own now and what you add each month to see what it could grow to. You choose the growth rate; nothing here is a promise.'],
  ['salary','See how much of your yearly package (CTC) reaches your bank account each month, and how much of your rent allowance is tax-free.'],
  ['taxtools','Work out the tax when you sell shares, funds, gold or property, and other tax sums.'],
  ['corp','When a company splits its shares, gives bonus shares or separates a business, your number of shares and your cost per share change. Work out the new figures, and the dates that count for tax.'],
  ['plan','Simple calculators: what a monthly investment grows to, what a goal needs, and what past investments would be worth.'],
  ['retire','How much you need to stop working, how long savings last, and what schemes such as NPS and Sukanya give.'],
  ['loans','What a loan really costs, and whether to repay it early.'],
  ['u/mf','This page compares mutual funds: how each did against others of its kind and against a plain index fund. Nothing here is a recommendation.'],
  ['u/etf','An ETF is a basket of shares, bonds or gold that trades like a single share. This page lists them with the same trend and pattern numbers as stocks.'],
  ['u/','This page shows one market index and the stocks in it. The tiles summarise how many stocks are rising; the table lists each stock with its trend and how much it swings.'],
  ['s/','This is one stock\'s page: its price chart, how it has grown, and what followed each price pattern in its own past. Patterns describe history; they are not advice.'],
  ['premarket','This page is put together shortly before a market opens. It shows what happened overnight, the news since the last close, and how the index did after similar nights in the past. It counts history; it does not predict today.'],
  ['penny','Penny stocks are the cheapest shares on the exchange. They trade thinly and are the easiest to manipulate, so prices can be pushed up and dropped by a few operators. This page shows what moved and any news found; treat every move here with suspicion.'],
  ['today','This page sums up what happened on the latest trading day: how each market moved, which stocks hit new highs or lows or moved far more than usual, and which sectors led. These are facts, not predictions.'],
  ['sectors','This page groups stocks by line of business and shows which groups have been rising or falling. Click a sector to see its stocks ranked against each other.'],
  ['dividends','This page lists the stocks that pay dividends: how much, how often, and whether the payout has been growing. A very high yield often means the price has fallen, so check why.'],
  ['screener','Use the filters to narrow hundreds of stocks down to the ones that match what you are looking for, then click a column to sort.'],
  ['matches','These are the stocks where a price pattern triggered or is close to triggering. A setup is only called Buy or Sell when the pattern passed an honest accuracy test.'],
  ['research','ZOSH tests every price pattern honestly: would acting on it have made money, after trading costs, in years it had not seen? Most would not. This page shows the answer.'],
  ['portfolio','This page measures the risk of what you hold: how much you could lose on a bad day, and how your mix would have fared in past crises. Your holdings stay in this browser.'],
  ['ipo','This page lists Indian IPOs that are open, closed or coming, with their dates, price, lot, issue size, subscription and news.'],
  ['test','Write a simple buying and selling rule and see what it would have done on past prices, after costs, next to simply holding. Most rules lose to holding, and finding that out here is free.'],
  ['charts','See two to four price charts at once, on the same dates. The extra lines describe what the price has done; they do not say what it will do next.'],
  ['replay','Go back to a past day and watch the chart fill in one day at a time, without seeing what came next. It is for learning how prices move; nothing is bought, sold or scored.'],
  ['compare','See what the same money would have become in an FD, PPF, EPF, mutual funds, gold and more, after tax.'],
  ['money/journal','Write down every trade, or load your broker\'s tradebook. This page takes off the charges, shows what is working and what is not, and adds up the figures your tax return asks for. It is stored only in this browser.'],
  ['money/mix','Choose how you want your money divided, such as shares, deposits and gold. This page shows how far you have moved from that, and what going back would cost in tax and charges. The split is yours to pick; ZOSH does not suggest one.'],
  ['money/dividends','This page adds up what your own shares paid over the last 12 months. It shows past payments only and does not guess the next one.'],
  ['money','This is your own money in one place: what you own, what you owe and how it is spread. It is stored only in this browser.'],
  ['realestate','This page compares cities by what property costs against rent and income, and lets you test buying against renting.'],
  ['world','This page shows the main stock index of each big market and the US dollar in other currencies. Each market closes at a different time, so every row has the date of its own last close.'],
  ['metals','This page tracks gold, silver and copper: what each is doing, what followed similar moments in the past, the news, and the ways to own them in India.'],
  ['private','For people who own or invest in a startup. Work out how your share shrinks when new investors join, and who gets paid what if the company is sold.'],
  ['safe','This page compares fixed deposits, bonds and other steady options by what they pay after tax.'],
  ['tax','Enter your income to see your tax under the old and the new regime, side by side.'],
  ['record','This page is the app marking its own homework: what each price pattern pointed to, and what the price then did. It is history, not advice.'],
  ['health','This page shows whether the data behind the site is current and complete, and lists anything that is missing or has stopped updating.'],
  ['learning','This page checks the app\'s own past signals against what actually happened.']];
const helpFor=h=>{const e=PAGE_HELP.find(([p])=>h===p||h.startsWith(p));return e?e[1]:null};
function pageHelp(){return helpFor(location.hash.replace(/^#\/?/,''))}
function annotate(){
  if(typeof document.querySelectorAll!=='function')return;
  document.querySelectorAll('th:not([data-g]),.tile>span:not([data-g])').forEach(el=>{
    const k=glossFor(el.textContent);el.dataset.g=k||'';if(k)el.insertAdjacentHTML('beforeend',infoBtn(k))});
  document.querySelectorAll('label:not([data-g])').forEach(el=>{el.dataset.g='';const n=el.childNodes&&el.childNodes[0];
    if(!n||n.nodeType!==3)return;const k=glossFor(n.textContent);if(!k)return;el.dataset.g=k;
    const t=document.createElement('span');t.innerHTML=infoBtn(k);el.insertBefore(t.firstChild,n.nextSibling)});
  const m=document.querySelector('#main');
  if(m&&!m.querySelector(':scope>.loading')){const h=m.querySelector('h1'),t=h?(h.textContent||'').trim():'';
    const at=location.hash.replace(/^#\/?/,'').split('?')[0],home=!at||at==='today';     // the front page keeps its search title
    const want=home||!t?HOME_TITLE:t.slice(0,70)+' · ZOSH';if(document.title!==want)document.title=want}
  if(m&&HELP_ON()&&m.children.length&&!m.querySelector('.phelp')&&!m.querySelector('#startc')&&!m.querySelector(':scope>.loading')&&location.hash.replace(/^#\/?/,'')!=='glossary'){
    const t=pageHelp(),hd=m.querySelector(':scope>header');if(t)(hd||m).insertAdjacentHTML(hd?'afterend':'afterbegin',`<div class="phelp"><span><b>New here?</b> ${esc(t)} <span class="phl">Tap any <span class="ib ibx">i</span> for a plain explanation, or <a href="#/glossary">read all the terms</a>.</span></span><button type="button" class="small" id="phx" title="Hide these tips on every page">Hide tips</button></div>`)}}
function showGloss(btn){const g=GLOSS[btn.dataset.k];if(!g)return;hideGloss();
  const c=document.createElement('div');c.id='gcard';c.setAttribute('role','dialog');c.setAttribute('aria-labelledby','gcT');
  c.innerHTML=`<div class="gc-h"><b id="gcT">${esc(g.t)}</b><button type="button" class="small" id="gcx" aria-label="Close">Close</button></div>
    <p>${esc(g.what)}</p><p><span class="gl">Why it is here</span>${esc(g.why)}</p><p><span class="gl">How to read it</span>${esc(g.read)}</p>
    ${g.change?`<p><span class="gl">If you change it</span>${esc(g.change)}</p>`:''}<p class="sub"><a href="#/glossary">All terms explained</a></p>`;
  document.body.appendChild(c);
  const r=btn.getBoundingClientRect(),w=Math.min(340,window.innerWidth-24);c.style.width=w+'px';
  if(window.innerWidth>640){c.style.left=Math.max(12,Math.min(r.left-20,window.innerWidth-w-12))+'px';
    const below=r.bottom+8,h=c.offsetHeight;c.style.top=(below+h>window.innerHeight-8?Math.max(8,r.top-h-8):below)+'px'}
  else c.classList.add('sheet')}
function hideGloss(){const c=document.querySelector('#gcard');if(c)c.remove()}
if(typeof document.addEventListener==='function'){
  document.addEventListener('click',e=>{const t=e.target,b=t&&t.closest?t.closest('button.ib'):null;
    if(b){e.stopPropagation();e.preventDefault();showGloss(b);return}
    if(t&&t.id==='phx'){LS.set('pd_help',false);document.body.classList.add('nohelp');return}
    if(t&&t.id==='gcx'||!(t&&t.closest&&t.closest('#gcard')))hideGloss()},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hideGloss()});
  window.addEventListener('hashchange',hideGloss);
  if(document.body&&document.body.classList&&!HELP_ON())document.body.classList.add('nohelp');
  if(typeof MutationObserver!=='undefined'&&document.body){let pend=false;
    new MutationObserver(()=>{if(pend)return;pend=true;(window.queueMicrotask||(f=>Promise.resolve().then(f)))(()=>{pend=false;annotate()})})/* before the next paint, so tips and i-buttons never push a drawn page */.observe(document.body,{childList:true,subtree:true})}}
async function glossaryView(){
  const m=$('#main'),groups=[...new Set(GKEYS.map(k=>GLOSS[k].g))];
  const draw=()=>{const q=($('#glq')?.value||'').trim().toLowerCase();
    $('#glist').innerHTML=groups.map(g=>{const ks=GKEYS.filter(k=>GLOSS[k].g===g&&(!q||(GLOSS[k].t+' '+GLOSS[k].what).toLowerCase().includes(q)));
      return ks.length?`<section class="panel"><h2>${esc(g)}</h2>${ks.map(k=>{const x=GLOSS[k];return `<div class="gterm" id="g-${k}"><h3>${esc(x.t)}</h3><p>${esc(x.what)}</p>
        <p><span class="gl">Why it is here</span>${esc(x.why)}</p><p><span class="gl">How to read it</span>${esc(x.read)}</p>${x.change?`<p><span class="gl">If you change it</span>${esc(x.change)}</p>`:''}</div>`}).join('')}</section>`:''}).join('')
      ||'<div class="empty">No term matches that. Try a shorter word.</div>'};
  m.innerHTML=`<header><div class="eyebrow">Learn · ${GKEYS.length} terms</div><h1>Every term, in plain words</h1>
    <p class="sub" style="max-width:80ch">Each entry says what the thing is, why it is on the page, and how to read it. The same explanations open from the small <span class="ib ibx">i</span> next to headings across the app.</p>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:10px"><input id="glq" placeholder="Search, for example RSI or REIT" style="width:260px">
    <label class="sub" style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="glh" ${HELP_ON()?'checked':''}> Show tips and info buttons across the app</label></div></header><div id="glist"></div>`;
  $('#glq').oninput=draw;$('#glh').onchange=e=>{LS.set('pd_help',e.target.checked);document.body.classList.toggle('nohelp',!e.target.checked)};draw()}

// ---------- Screener: filter every stock, fund and coin ----------
const bigMoney=(v,c)=>v==null?'–':c==='₹'?(v>=1e12?'₹'+(v/1e12).toFixed(2)+' L Cr':'₹'+Math.round(v/1e7).toLocaleString('en-IN')+' Cr'):(c||'$')+(v>=1e12?(v/1e12).toFixed(2)+' T':v>=1e9?(v/1e9).toFixed(1)+' B':(v/1e6).toFixed(0)+' M');
let SCR=null;const SCRF={mkt:'IN',idx:'',sector:'',q:'',pe:'',roe:'',de:'',size:'',dlv:'',rsi:'',ma:'',high:'',r1y:'',dy:'',risk:'',reward:'',sig:'',sort:'r1y',dir:-1,all:false};
const SCR_OPTS={
  rsi:[['','Any RSI'],['lo','Below 30 (oversold)'],['mid','30 to 70'],['hi','Above 70 (overbought)']],
  ma:[['','Any trend'],['up','Above its 200-day average'],['dn','Below its 200-day average']],
  high:[['','Any distance from high'],['5','Within 5% of its high'],['20','5% to 20% below'],['far','More than 20% below'],['half','More than 50% below']],
  r1y:[['','Any 1-year return'],['pos','Up over the year'],['neg','Down over the year'],['20','Up more than 20%'],['50','Up more than 50%']],
  dy:[['','Any dividend yield'],['1','Yield above 1%'],['2','Yield above 2%'],['4','Yield above 4%']],
  risk:[['','Any risk'],['Low','Low risk'],['Medium','Medium risk'],['High','High risk']],
  reward:[['','Any past return'],['High','High past return'],['Medium','Medium past return'],['Low','Low past return']],
  pe:[['','Any P/E'],['lo','P/E below 15'],['mid','P/E 15 to 30'],['hi','P/E above 30']],
  roe:[['','Any return on equity'],['15','Return on equity above 15%'],['20','Return on equity above 20%']],
  de:[['','Any debt'],['lo','Debt to equity below 0.5'],['1','Debt to equity below 1'],['hi','Debt to equity above 1.5']],
  size:[['','Any size'],['big','Largest third by market value'],['mid','Middle third'],['small','Smallest third']],
  dlv:[['','Any delivery share'],['60','Delivery above 60%'],['hi','Delivery well above its normal'],['lo','Delivery well below its normal']],
  sig:STATIC?[['','Any listing age'],['new','Newly listed']]:[['','Any pattern status'],['trig','Pattern triggered today'],['form','Pattern forming'],['trade','Tradeable setup today'],['new','Newly listed']]};
const SCR_TEST={
  rsi:(x,v)=>x.rsi!=null&&(v==='lo'?x.rsi<30:v==='hi'?x.rsi>70:x.rsi>=30&&x.rsi<=70),
  ma:(x,v)=>x.dist200!=null&&(v==='up'?x.dist200>0:x.dist200<0),
  high:(x,v)=>x.drawdown!=null&&(v==='5'?x.drawdown>-0.05:v==='20'?x.drawdown<=-0.05&&x.drawdown>-0.2:v==='far'?x.drawdown<=-0.2:x.drawdown<=-0.5),
  r1y:(x,v)=>x.r1y!=null&&(v==='pos'?x.r1y>0:v==='neg'?x.r1y<0:x.r1y>+v/100),
  dy:(x,v)=>x.div_yield!=null&&x.div_yield>+v/100,
  pe:(x,v)=>x.pe!=null&&(v==='lo'?x.pe<15:v==='hi'?x.pe>30:x.pe>=15&&x.pe<=30),roe:(x,v)=>x.roe!=null&&x.roe>+v/100,
  de:(x,v)=>x.de!=null&&(v==='lo'?x.de<0.5:v==='1'?x.de<1:x.de>1.5),size:(x,v)=>x._size===v,
  dlv:(x,v)=>x.deliv_pct!=null&&(v==='60'?x.deliv_pct>0.6:x.deliv_avg!=null&&(v==='hi'?x.deliv_pct>x.deliv_avg+0.12:x.deliv_pct<x.deliv_avg-0.12)),
  risk:(x,v)=>x.rr&&x.rr.risk===v,reward:(x,v)=>x.rr&&x.rr.reward===v,
  sig:(x,v)=>v==='trig'?x.signals>0:v==='form'?x.n_forming>0:v==='trade'?x.tradeable:!!x.young};
async function screenerView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading every stock…</div>';
  try{SCR=await api('/api/screener')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  for(const mkx of ['IN','US','CA']){const v=(SCR.rows||[]).filter(x=>x.market===mkx&&x.mcap!=null).sort((a,b)=>b.mcap-a.mcap);v.forEach((x,i)=>x._size=i<v.length/3?'big':i<2*v.length/3?'mid':'small')}
  if(!(SCR.rows||[]).length){m.innerHTML=`<header><div class="eyebrow">Screener</div><h1>Nothing scanned yet</h1><p class="sub">The screener fills in after the first scan.</p></header>`;return}
  const mk=[['all','Everything'],['IN','India'],['US','US'],['CA','Canada'],['CRYPTO','Crypto'],['MF','Mutual funds']].filter(([k])=>k==='all'||SCR.rows.some(x=>x.market===k));
  if(!mk.some(([k])=>k===SCRF.mkt))SCRF.mkt='all';
  const sel=(k)=>`<select data-f="${k}">${SCR_OPTS[k].map(([v,l])=>`<option value="${v}" ${SCRF[k]===v?'selected':''}>${l}</option>`).join('')}</select>`;
  m.innerHTML=`<header><div class="eyebrow">Find stocks · ${SCR.n} stocks, funds and coins · as of ${esc(SCR.generated||'')}</div><h1>Find stocks by the numbers</h1>
    <p class="sub" style="max-width:80ch">Pick any mix of filters: company figures such as P/E and return on equity, and price figures such as trend, RSI and returns. It describes what is, not what will happen.</p></header>
  <section class="panel"><div class="row" style="gap:8px;flex-wrap:wrap"><div class="seg" id="scm">${mk.map(([k,l])=>`<button data-m="${k}" class="${SCRF.mkt===k?'on':''}">${l}</button>`).join('')}</div>
    <input id="scq" placeholder="Name or symbol" value="${esc(SCRF.q)}" style="width:170px"></div>
    <div class="scf"><select data-f="idx"><option value="">Every index</option>${SCR.indices.map(i=>`<option ${SCRF.idx===i?'selected':''}>${esc(i)}</option>`).join('')}</select>
    <select data-f="sector"><option value="">Every sector</option>${[...new Set(SCR.rows.filter(x=>(SCRF.mkt==='all'||x.market===SCRF.mkt)&&x.sector).map(x=>x.sector))].sort().map(i=>`<option ${SCRF.sector===i?'selected':''}>${esc(i)}</option>`).join('')}</select>
    ${['pe','roe','de','size','dy','r1y'].map(sel).join('')}${(more=>SCRF.more||more.some(k=>SCRF[k])?more.map(sel).join(''):'')(SCR_MORE)}
    <button id="scmore" class="ghost">${SCRF.more||SCR_MORE.some(k=>SCRF[k])?'Fewer filters':'More filters: RSI, trend, risk…'}</button>${(n=>n?`<button id="scx">Clear ${n} filter${n>1?'s':''}</button>`:'<button id="scx" hidden></button>')(['idx','sector','q','pe','roe','de','size','dy','r1y',...SCR_MORE].filter(k=>SCRF[k]).length)}</div><div id="scS" class="scs"></div></section>
  <section class="panel"><div id="scT"></div></section>`;
  document.querySelectorAll('#scm button').forEach(b=>b.onclick=()=>{SCRF.mkt=b.dataset.m;SCRF.idx='';SCRF.sector='';SCRF.all=false;screenerView()});
  m.querySelectorAll('select[data-f]').forEach(s=>s.onchange=()=>{SCRF[s.dataset.f]=s.value;SCRF.all=false;s.classList.toggle('set',!!s.value);const n=m.querySelectorAll('select[data-f]').length&&[...m.querySelectorAll('select[data-f]')].filter(x=>x.value).length+(SCRF.q?1:0),b=$('#scx');b.hidden=!n;b.textContent=`Clear ${n} filter${n>1?'s':''}`;drawScreener()});
  m.querySelectorAll('select[data-f]').forEach(s=>s.classList.toggle('set',!!s.value));
  $('#scq').oninput=e=>{SCRF.q=e.target.value;drawScreener()};
  $('#scmore').onclick=()=>{const open=SCRF.more||SCR_MORE.some(k=>SCRF[k]);if(open)SCR_MORE.forEach(k=>SCRF[k]='');SCRF.more=!open;screenerView()};
  $('#scx').onclick=()=>{Object.assign(SCRF,{idx:'',sector:'',q:'',pe:'',roe:'',de:'',size:'',dlv:'',rsi:'',ma:'',high:'',r1y:'',dy:'',risk:'',reward:'',sig:'',all:false,more:false});screenerView()};
  drawScreener()}
const SCR_MORE=['dlv','rsi','ma','high','risk','reward','sig'];
// every row that passes the filters, in the order the table shows them (the CSV uses the same list)
function screenRows(){const F=SCRF,q=F.q.trim().toLowerCase();
  const rows=SCR.rows.filter(x=>(F.mkt==='all'||x.market===F.mkt)&&(!F.idx||(x.indices||[]).includes(F.idx))&&(!F.sector||x.sector===F.sector)
    &&(!q||x.display.toLowerCase().includes(q)||(x.name||'').toLowerCase().includes(q)||x.symbol.toLowerCase().includes(q))
    &&Object.keys(SCR_TEST).every(k=>!F[k]||SCR_TEST[k](x,F[k])));
  const val=(x,k)=>k==='name'?(x.name||x.display):k==='rr'?(x.rr?({Low:0,Medium:1,High:2})[x.rr.risk]*3+({Low:0,Medium:1,High:2})[x.rr.reward]:null):k==='sig'?(x.signals||0)*10+(x.n_forming||0)+(x.tradeable?100:0):x[k];
  rows.sort((a,b)=>{const x=val(a,F.sort),y=val(b,F.sort);if(x==null&&y==null)return a.display.localeCompare(b.display);if(x==null)return 1;if(y==null)return -1;
    return F.sort==='name'?-F.dir*x.localeCompare(y):F.dir*(x-y)});
  return rows}
// Saved filters: kept in this browser only, under a pd_ key so they move with the visitor's other data
const SCRS_KEY='pd_screens',SCR_KEYS=['idx','sector','q',...Object.keys(SCR_TEST)],SCR_MKT={all:'Everything',IN:'India',US:'US',CA:'Canada',CRYPTO:'Crypto',MF:'Mutual funds'};
const SCRU={naming:false,name:'',msg:'',undo:null,at:''};
const screenAt=()=>JSON.stringify(['mkt',...SCR_KEYS].map(k=>SCRF[k]));
const scrSay=(msg,undo=null)=>Object.assign(SCRU,{msg,undo,at:screenAt()});     // a message goes away once the filters change
function savedScreens(){const v=LS.get(SCRS_KEY,[]);return Array.isArray(v)?v.filter(x=>x&&typeof x.name==='string'&&x.f&&typeof x.f==='object'):[]}
function storeScreens(list){try{localStorage.setItem(SCRS_KEY,JSON.stringify(list));return true}catch(e){scrSay('This browser blocked saving (private window or storage full).');return false}}
const screenPick=()=>Object.fromEntries(['mkt','sort','dir',...SCR_KEYS].filter(k=>SCRF[k]).map(k=>[k,SCRF[k]]));
const sameScreen=(a,b)=>['mkt',...SCR_KEYS].every(k=>(a[k]||'')===(b[k]||''));
function screenName(f){const p=[SCR_MKT[f.mkt],f.idx,f.sector,f.q&&`"${f.q.trim()}"`,...Object.keys(SCR_TEST).map(k=>f[k]&&(k==='rsi'?'RSI ':'')+((SCR_OPTS[k].find(o=>o[0]===f[k])||[])[1]||''))].filter(Boolean);
  let n=p[0]||'';for(const x of p.slice(1)){if((n+', '+x).length>60)break;n+=', '+x}return n.slice(0,60)}
function saveScreen(name){name=name.trim().slice(0,60);if(!name)return false;const list=savedScreens(),i=list.findIndex(x=>x.name.toLowerCase()===name.toLowerCase()),it={name,f:screenPick()};
  if(i<0)list.push(it);else list[i]=it;if(!storeScreens(list))return false;SCRU.naming=false;scrSay(i<0?`Saved "${name}" in this browser.`:`Replaced "${name}" with these filters.`);return true}
// a saved choice that no longer exists (an index or sector renamed since) is left out and named, never applied unseen
function useScreen(it){const f=it.f,gone=[],ok=k=>k==='q'?typeof f.q==='string':k==='idx'?SCR.indices.includes(f.idx):k==='sector'?SCR.rows.some(x=>x.sector===f.sector):SCR_OPTS[k].some(o=>o[0]===f[k]);
  const next={mkt:'all',sort:SCR_SORT.includes(f.sort)?f.sort:'r1y',dir:f.dir===1?1:-1,all:false,more:false};
  if(f.mkt==='all'||SCR.rows.some(x=>x.market===f.mkt))next.mkt=f.mkt;else gone.push(SCR_MKT[f.mkt]||'its market');
  SCR_KEYS.forEach(k=>{next[k]='';if(!f[k])return;if(ok(k))next[k]=f[k];else gone.push(k==='idx'||k==='sector'?String(f[k]):'one filter')});
  Object.assign(SCRF,next);SCRU.naming=false;scrSay(gone.length?`Not available any more, so left out: ${gone.join(', ')}.`:'');return screenerView()}
const SCR_SORT=['name','close','day_ret','r1m','r3m','r1y','dist200','drawdown','rsi','pe','roe','deliv_pct','div_yield','cagr_total','rr','sig'];
function drawSaved(){const el=$('#scS');if(!el)return;const list=savedScreens(),cur=screenPick(),any=SCR_KEYS.some(k=>SCRF[k]),known=list.some(x=>sameScreen(x.f,cur));if(!any)SCRU.naming=false;if(SCRU.at!==screenAt())scrSay('');
  el.innerHTML=(list.length?'<span class="sub">Saved filters</span>':'')+list.map((x,i)=>{const on=sameScreen(x.f,cur);return `<span class="scsv${on?' on':''}"><button class="nm" data-use="${i}" aria-pressed="${on}" title="${esc(x.name)}">${esc(x.name)}</button><button class="rm" data-rm="${i}" aria-label="Remove ${esc(x.name)}" title="Remove">×</button></span>`}).join('')
    +(SCRU.naming?`<form id="scsf"><input id="scsn" maxlength="60" aria-label="Name for these filters" value="${esc(SCRU.name)}"><button class="primary" type="submit">Save</button><button type="button" id="scsc">Cancel</button></form>`:any&&!known?'<button id="scsb">Save these filters</button>':'')
    +`<span class="sub" role="status">${esc(SCRU.msg)}${SCRU.undo?' <button class="small" id="scsu">Undo</button>':''}</span>`;
  const on=(q,f)=>{const b=el.querySelector(q);if(b)b.onclick=f},clear=()=>scrSay('');
  el.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>useScreen(list[+b.dataset.use]));
  el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const i=+b.dataset.rm,it=list[i];clear();if(storeScreens(list.filter((x,j)=>j!==i)))scrSay(`Removed "${it.name}".`,{it,i});drawSaved()});
  on('#scsu',()=>{const {it,i}=SCRU.undo,l=savedScreens();clear();l.splice(i,0,it);storeScreens(l);drawSaved()});
  on('#scsb',()=>{clear();Object.assign(SCRU,{naming:true,name:screenName(cur)});drawSaved();const n=$('#scsn');n.focus();n.select()});
  on('#scsc',()=>{clear();SCRU.naming=false;drawSaved()});
  const fm=el.querySelector('#scsf');if(fm){$('#scsn').oninput=e=>{SCRU.name=e.target.value};fm.onsubmit=e=>{e.preventDefault();saveScreen($('#scsn').value);drawSaved()}}}
// CSV: plain numbers so a spreadsheet can sort and add them; percentages are in percent, as their headings say
const csvCell=v=>{if(v==null)return '';if(typeof v==='number')return Number.isFinite(v)?String(v):'';let s=String(v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function screenCsv(rows){const pc=v=>v==null?null:+(v*100).toFixed(2),n2=v=>v==null?null:+(+v).toFixed(2);
  const cols=[['Symbol',x=>x.display],['Name',x=>x.name],['Market',x=>SCR_MKT[x.market]||x.market],['Sector',x=>x.sector],['Indexes',x=>(x.indices||[]).join('; ')],['Price date',x=>x.date],['Currency',x=>({'₹':'INR','$':'USD','C$':'CAD'})[x.currency]||x.currency],['Price',x=>x.close],
    ['Day %',x=>pc(x.day_ret)],['1 month %',x=>pc(x.r1m)],['3 months %',x=>pc(x.r3m)],['1 year %',x=>pc(x.r1y)],['vs 200-day average %',x=>pc(x.dist200)],['From high %',x=>pc(x.drawdown)],['RSI',x=>n2(x.rsi)],
    ['P/E',x=>n2(x.pe)],['Return on equity %',x=>pc(x.roe)],['Debt to equity',x=>n2(x.de)],['Market value',x=>x.mcap==null?null:Math.round(x.mcap)],['Delivery share %',x=>pc(x.deliv_pct)],['Dividend yield %',x=>pc(x.div_yield)],['Yearly growth with dividends %',x=>pc(x.cagr_total??x.cagr)],
    ['Risk',x=>x.rr&&x.rr.risk],['Past return',x=>x.rr&&x.rr.reward],...(STATIC?[]:[['Patterns today',x=>(x.signal_names||[]).join('; ')],['Patterns forming',x=>x.n_forming||0]])];
  return [cols.map(c=>c[0]),...rows.map(x=>cols.map(c=>c[1](x)))].map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n'}
function downloadScreen(){const cur=screenPick(),hit=savedScreens().find(x=>sameScreen(x.f,cur)),slug=(hit?hit.name:'stocks').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'stocks';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+screenCsv(screenRows())],{type:'text/csv;charset=utf-8'}));a.download=`zosh-${slug}-${(SCR.generated||today()).slice(0,10)}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function drawScreener(){const el=$('#scT');if(!el||!SCR)return;const F=SCRF,rows=screenRows();drawSaved();
  const total=rows.length,cap=F.all?total:Math.min(total,150);
  const th=(k,l,t,c)=>`<th class="${c||''} sortable" data-k="${k}" title="${esc(t||'')}">${l}${F.sort===k?(F.dir<0?' ▾':' ▴'):''}</th>`;
  const p=(v,d)=>`<td class="${cls(v)}">${v==null?'–':pct(v,d==null?1:d)}</td>`;
  el.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:10px"><h2>${total} match${total===1?'':'es'}</h2><span class="row" style="gap:10px"><span class="sub">click a column to sort · click a row to open it</span>${total?'<button id="sccsv">Download CSV</button>':''}</span></div>
  ${total?`<div class="tw"><table><thead><tr>${th('name','Stock','','l')}${th('close','Price')}${th('day_ret','Day')}${th('r1m','1 month')}${th('r3m','3 months')}${th('r1y','1 year')}
    ${th('dist200','vs 200-day','How far the price is above or below its 200-day average')}${th('drawdown','From high','How far below its all-time high')}${th('rsi','RSI','14-day RSI: below 30 is oversold, above 70 overbought')}
    ${th('pe','P/E','Price divided by profit per share over the last 12 months')}${th('roe','Return on equity','Yearly profit as a share of shareholders\' money')}
    ${th('deliv_pct','Delivery share','Share of the day\'s trading that was bought to hold, from the exchange (Indian shares only)')}
    ${th('div_yield','Dividend yield','Dividends paid in the last 12 months as a share of the price')}${th('cagr_total','Yearly, with dividends','Yearly growth over its whole history with dividends reinvested (price only where no dividends are known)')}
    ${th('rr','Risk / past return','Compared with its peers','l')}${STATIC?'':th('sig','Patterns','Patterns triggered on the latest close, and forming','l')}</tr></thead><tbody>
    ${rows.slice(0,cap).map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td class="l"><b>${esc(x.display)}</b>${x.young?' <span class="chip">new</span>':''}<div class="sub">${esc(x.name&&x.name!==x.display?x.name:(x.indices||[]).join(', '))}</div></td>
      <td>${esc(x.currency||'')}${pnum(x.close)}</td>${p(x.day_ret)}${p(x.r1m)}${p(x.r3m)}${p(x.r1y)}${p(x.dist200)}<td class="down">${x.drawdown==null?'–':pct(x.drawdown,0)}</td>
      <td class="${x.rsi<30?'up':x.rsi>70?'down':''}">${x.rsi==null?'–':num(x.rsi,0)}</td><td>${x.pe==null?'–':num(x.pe,1)}</td><td class="${x.roe>=0.15?'up':x.roe<0?'down':''}">${x.roe==null?'–':pct(x.roe,0,false)}</td><td>${x.deliv_pct==null?'–':pct(x.deliv_pct,0,false)}</td><td>${x.div_yield?pct(x.div_yield,1,false):'–'}</td>
      <td class="${cls(x.cagr_total??x.cagr)}">${(x.cagr_total??x.cagr)==null?'–':pct(x.cagr_total??x.cagr,1,false)}</td><td class="l">${rrChip(x.rr)}</td>
      ${STATIC?'':`<td class="l">${x.signals?`${x.tradeable?'<span class="chip g-Strong">tradeable</span> ':''}<span class="sub">${esc((x.signal_names||[]).join(', '))}</span>`:x.n_forming?`<span class="sub">${x.n_forming} forming</span>`:''}</td>`}</tr>`).join('')}
    </tbody></table></div>${cap<total?`<div class="row" style="margin-top:10px"><button id="scall">Show all ${total}</button><span class="sub">showing the first ${cap}</span></div>`:''}`
   :'<div class="empty">Nothing matches every filter. Loosen one of them.</div>'}`;
  el.querySelectorAll('th.sortable').forEach(h=>h.onclick=()=>{const k=h.dataset.k;if(F.sort===k)F.dir=-F.dir;else{F.sort=k;F.dir=k==='name'?1:-1}drawScreener()});
  const dl=$('#sccsv');if(dl)dl.onclick=downloadScreen;
  const sa=$('#scall');if(sa)sa.onclick=()=>{F.all=true;drawScreener()}}

// ---------- fund tools: do my funds overlap, and what would a SIP have done ----------
let FX=null;const OV={sel:['122639.MF','118955.MF','120716.MF'],yrs:'3'},SIPF={fund:'122639.MF',amt:10000,yrs:5,target:''};
async function fundTools(){const a=$('#fundOv'),b=$('#fundSip');if(!a||!b)return;
  try{FX=FX||await api('/api/funds/extra');FUNDS=FUNDS||await api('/api/funds')}catch(e){a.innerHTML=b.innerHTML='';return}
  if(!(FX.tickers||[]).length){a.innerHTML=b.innerHTML='';return}
  OV.sel=OV.sel.filter(t=>FX.tickers.includes(t));if(!FX.nav[SIPF.fund])SIPF.fund=FX.tickers[0];
  drawOverlap();drawSip();drawAnyFund()}
const fundName=t=>((FUNDS&&FUNDS.funds||[]).find(f=>f.ticker===t)||{}).name||t;
const fundOpts=(sel,skip)=>(FUNDS.funds||[]).slice().sort((x,y)=>x.name.localeCompare(y.name)).filter(f=>!(skip||[]).includes(f.ticker)).map(f=>`<option value="${esc(f.ticker)}" ${sel===f.ticker?'selected':''}>${esc(f.name)}</option>`).join('');
function drawOverlap(){const el=$('#fundOv');if(!el||!FX)return;const ix=t=>FX.tickers.indexOf(t),C=FX.corr[OV.yrs]||[];
  const pairs=[];OV.sel.forEach((a,i)=>OV.sel.slice(i+1).forEach(b=>{const v=(C[ix(a)]||[])[ix(b)];pairs.push({a,b,v})}));
  pairs.sort((x,y)=>(y.v??-1)-(x.v??-1));
  const verdict=v=>v==null?['–','']:v>=0.97?['Almost the same fund in practice','down']:v>=0.9?['Very close: mostly the same market exposure','down']:v>=0.75?['Related, but different enough to hold together','']:['Behave differently: real spread','up'];
  el.innerHTML=`<div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h2>Do these funds overlap?</h2><span class="sub">Pick 2 to 6 funds you hold or are considering</span></div>
    <div class="seg" id="ovy">${[['1','Last year'],['3','Last 3 years']].map(([k,l])=>`<button data-y="${k}" class="${OV.yrs===k?'on':''}">${l}</button>`).join('')}</div></div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:10px 0">${OV.sel.map(t=>`<span class="chip">${esc(fundName(t))} <button type="button" class="small" data-rm="${esc(t)}" aria-label="Remove">×</button></span>`).join('')}
    ${OV.sel.length<6?`<select id="ovadd"><option value="">Add a fund…</option>${fundOpts('',OV.sel)}</select>`:''}</div>
    ${pairs.length?`<div class="tw"><table><thead><tr><th class="l">Fund</th><th class="l">and</th><th>Moved together</th><th class="l">What it means</th></tr></thead><tbody>
      ${pairs.map(p=>{const [t,c]=verdict(p.v);return `<tr><td class="l"><b>${esc(fundName(p.a))}</b></td><td class="l"><b>${esc(fundName(p.b))}</b></td><td><b class="${c}">${p.v==null?'–':Math.round(p.v*100)+'%'}</b></td><td class="l ${c}">${t}</td></tr>`}).join('')}</tbody></table></div>
      <p class="note">This compares how the funds' NAVs moved day by day, which shows whether they behave alike. It is not a comparison of their published holdings. Most Indian share funds move fairly closely because they all follow the same market, so look for the pairs at 97% and above: those give you almost nothing extra for holding both.</p>`
     :'<div class="empty">Add at least two funds.</div>'}`;
  el.querySelectorAll('#ovy button').forEach(b=>b.onclick=()=>{OV.yrs=b.dataset.y;drawOverlap()});
  el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{OV.sel=OV.sel.filter(t=>t!==b.dataset.rm);drawOverlap()});
  const ad=$('#ovadd');if(ad)ad.onchange=()=>{if(ad.value){OV.sel.push(ad.value);drawOverlap()}}}
// every stretch of n months in a fund's history: invest amt at each month-start NAV, value at the NAV after the last one
function sipRuns(nav,last,n,amt){const out=[];for(let i=0;i+n<=nav.length;i++){let u=0;for(let j=i;j<i+n;j++)u+=amt/nav[j];
    const endNav=i+n<nav.length?nav[i+n]:last,value=u*endNav;let lo=-0.05,hi=0.1;
    for(let k=0;k<60;k++){const r=(lo+hi)/2;let fv=0;for(let j=0;j<n;j++)fv+=amt*Math.pow(1+r,n-j);if(fv<value)lo=r;else hi=r}
    out.push({start:i,value,invested:amt*n,xirr:Math.pow(1+(lo+hi)/2,12)-1})}return out}
function drawSip(){const el=$('#fundSip');if(!el||!FX)return;const F=SIPF,d=FX.nav[F.fund];if(!d)return;
  const maxY=Math.max(1,Math.floor((d.nav.length-1)/12));if(F.yrs>maxY)F.yrs=maxY;
  const n=F.yrs*12,runs=sipRuns(d.nav,FX.last[F.fund]||d.nav[d.nav.length-1],n,F.amt),s=runs.slice().sort((a,b)=>a.value-b.value);
  const latest=runs[runs.length-1],worst=s[0],best=s[s.length-1],mid=s[Math.floor(s.length/2)];
  const lost=runs.filter(r=>r.value<r.invested).length,fd=runs.filter(r=>r.xirr>0.07).length;
  const tile=(r,l)=>`<div class="tile"><b class="${cls(r.value-r.invested)}">${LAKH(r.value)}</b><span>${l} · ${pct(r.xirr)} a year</span></div>`;
  const tgt=+F.target>0?+F.target:0,need=r=>F.amt*tgt/r.value;
  el.innerHTML=`<h2>What would a SIP in this fund have done?</h2><span class="sub">Worked out from the fund's real NAV on the first day of every month since ${esc(d.from)}</span>
    <div class="form" style="margin:10px 0"><label class="sub">Fund <select id="spf">${fundOpts(F.fund)}</select></label>
      <label class="sub">Monthly investment ₹ <input id="spa" type="number" min="500" step="500" value="${F.amt}" style="width:110px"></label>
      <label class="sub">Years <select id="spy">${Array.from({length:Math.min(maxY,15)},(_,i)=>i+1).map(y=>`<option ${y===F.yrs?'selected':''}>${y}</option>`).join('')}</select></label>
      <label class="sub">Goal ₹ (optional) <input id="spt" type="number" min="0" step="50000" value="${esc(F.target)}" placeholder="2500000" style="width:130px"></label></div>
    ${runs.length?`<div class="tiles"><div class="tile"><b>${LAKH(latest.invested)}</b><span>put in over ${F.yrs} year${F.yrs>1?'s':''}</span></div>${tile(latest,'if you had started '+F.yrs+' year'+(F.yrs>1?'s':'')+' ago')}</div>
    <h3 style="margin:16px 0 6px;font-size:.95rem">Every ${F.yrs}-year stretch in its history (${runs.length} start months)</h3>
    <div class="tiles">${tile(worst,'worst period')}${tile(mid,'typical period')}${tile(best,'best period')}
      <div class="tile"><b class="${lost?'down':'up'}">${Math.round(100*lost/runs.length)}%</b><span>of periods ended below what was put in</span></div>
      <div class="tile"><b>${Math.round(100*fd/runs.length)}%</b><span>of periods beat a 7% deposit</span></div></div>
    ${tgt?`<p class="note" style="margin-top:12px">To reach <b>${LAKH(tgt)}</b> in ${F.yrs} years, you would have needed about <b>${INR(Math.ceil(need(mid)/100)*100)}</b> a month in the typical period, <b>${INR(Math.ceil(need(worst)/100)*100)}</b> in the worst and <b>${INR(Math.ceil(need(best)/100)*100)}</b> in the best.</p>`:''}
    <p class="note">${runs.length<24?'This fund has a short history, so there are few periods to judge from. ':''}These are things that happened, not a forecast: the next ${F.yrs} years can be worse than the worst period shown. Returns are after the fund's costs and before tax.</p>`
    :'<div class="empty">This fund is too new for a period of that length.</div>'}`;
  $('#spf').onchange=e=>{F.fund=e.target.value;drawSip()};$('#spy').onchange=e=>{F.yrs=+e.target.value;drawSip()};
  $('#spa').onchange=e=>{F.amt=Math.max(100,+e.target.value||10000);drawSip()};$('#spt').onchange=e=>{F.target=e.target.value;drawSip()}}

// any fund in India, looked up live from the public NAV service (not only the funds listed above)
let ANYF={q:'',hits:null,fund:null,err:''},anyT=null;
const navCagr=(rows,yrs)=>{if(!rows.length)return null;const end=new Date(rows[rows.length-1][0]),st=new Date(end);st.setFullYear(st.getFullYear()-yrs);const s0=st.toISOString().slice(0,10);
  if(rows[0][0]>new Date(st.getTime()+10*864e5).toISOString().slice(0,10))return null;let a=null;for(const r of rows){if(r[0]<=s0)a=r;else break}return a?Math.pow(rows[rows.length-1][1]/a[1],1/yrs)-1:null};
function anyFundStats(h){const rows=h.rows;let peak=-1,pd='',worst=0,wp='',wt='';for(const [d,v] of rows){if(v>peak){peak=v;pd=d}const dd=v/peak-1;if(dd<worst){worst=dd;wp=pd;wt=d}}
  let rec=null;if(wt){const pv=rows.find(r=>r[0]===wp)[1];const back=rows.find(r=>r[0]>wt&&r[1]>=pv);rec=back?Math.round((new Date(back[0])-new Date(wt))/864e5):null}
  const m=[];let last='';for(const [d,v] of rows){const ym=d.slice(0,7);if(ym!==last){m.push(v);last=ym}}
  return {r:[1,3,5,10].map(y=>navCagr(rows,y)),worst,wt,rec,monthly:m,lastNav:rows[rows.length-1][1],from:rows[0][0],to:rows[rows.length-1][0]}}
function drawAnyFund(){const el=$('#fundAny');if(!el)return;const A=ANYF,f=A.fund;
  let body='';
  if(f){const s=f.stats,n=Math.min(5,Math.max(1,Math.floor((s.monthly.length-1)/12))),runs=sipRuns(s.monthly,s.lastNav,n*12,10000),so=runs.slice().sort((a,b)=>a.value-b.value),lt=runs[runs.length-1];
    const iy=y=>f.idx?f.idx[[1,3,5,10].indexOf(y)]:null;
    const cell=(v,b)=>`<div class="tile"><b class="${v!=null&&b!=null?cls(v-b):''}">${v==null?'–':pct(v)}</b><span>${b==null?'':'NIFTY 50 index fund '+pct(b)}</span></div>`;
    body=`<h3 style="margin:14px 0 2px;font-size:1rem">${esc(f.name)}</h3><span class="sub">${esc(f.cat||'')} · NAV history ${esc(s.from)} to ${esc(s.to)} · ${/direct/i.test(f.name)?'Direct plan':'<span class="down">Regular plan: pays a distributor commission every year</span>'}</span>
    <div class="tiles" style="margin-top:10px">${[1,3,5,10].map((y,i)=>cell(s.r[i],iy(y)).replace('<span>',`<span>${y} year${y>1?'s, a year':''} · `)).join('')}
      <div class="tile"><b class="down">${pct(s.worst,0)}</b><span>worst fall, in ${esc(s.wt.slice(0,4))} · ${s.rec!=null?'back in '+(s.rec<700?Math.round(s.rec/30.4)+' months':(s.rec/365).toFixed(1)+' years'):'not recovered yet'}</span></div>
      ${lt?`<div class="tile"><b class="${cls(lt.value-lt.invested)}">${LAKH(lt.value)}</b><span>from ₹10,000 a month for ${n} year${n>1?'s':''} (${LAKH(lt.invested)} put in) · worst period ${LAKH(so[0].value)}</span></div>`:''}</div>
    <p class="note">Worked out in your browser from the fund's published NAVs. Colour on a return means above or below a NIFTY 50 index fund over the same time, which is a fair yardstick only for Indian share funds.</p>`}
  el.innerHTML=`<h2>Look up any fund</h2><span class="sub">Every mutual fund scheme in India, not only the ${(FUNDS&&FUNDS.funds||[]).length} compared above</span>
    <div class="row" style="gap:8px;margin:10px 0;flex-wrap:wrap"><input id="anyq" placeholder="Type a fund name, for example Mirae Asset Large Cap" value="${esc(A.q)}" style="flex:1;min-width:220px"></div>
    ${A.err?`<div class="err">${esc(A.err)}</div>`:''}${A.hits&&!f?(A.hits.length?`<div class="tw"><table><tbody>${A.hits.map(h=>`<tr class="click" data-c="${h.schemeCode}"><td class="l">${esc(h.schemeName)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No fund matches that name.</div>'):''}${body}`;
  const q=$('#anyq');q.oninput=()=>{A.q=q.value;A.fund=null;A.err='';clearTimeout(anyT);if(A.q.trim().length<3){A.hits=null;return}
    anyT=setTimeout(async()=>{try{const r=await fetch('https://api.mfapi.in/mf/search?q='+encodeURIComponent(A.q.trim())).then(x=>x.json());
      A.hits=(r||[]).filter(x=>/growth/i.test(x.schemeName)&&!/idcw|dividend|bonus/i.test(x.schemeName)).sort((x,y)=>(/direct/i.test(y.schemeName)-/direct/i.test(x.schemeName))||x.schemeName.length-y.schemeName.length).slice(0,12)}
      catch(e){A.err='The fund list could not be reached. Try again in a moment.';A.hits=null}
      drawAnyFund();const i=$('#anyq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},350)};
  el.querySelectorAll('tr[data-c]').forEach(r=>r.onclick=async()=>{r.style.opacity=.5;try{const [h,ix]=await Promise.all([mfHistory(r.dataset.c),mfHistory('120716').catch(()=>null)]);if(!h.rows||h.rows.length<30)throw new Error('short');
      const end=h.rows[h.rows.length-1][0],ir=ix&&ix.rows?ix.rows.filter(x=>x[0]<=end):null;      // the index fund over exactly the same dates
      A.fund={name:h.name,cat:h.cat,stats:anyFundStats(h),idx:ir&&ir.length?[1,3,5,10].map(y=>navCagr(ir,y)):null};A.err=''}
    catch(e){A.err='That fund has too little NAV history to show, or it could not be loaded.'}drawAnyFund()})}

// ---------- Track record: what the patterns pointed to, and what happened ----------
// Sharpe, t-stat and deflated Sharpe of the record (quant.py): is the edge over the index more than luck?
function sharpePanel(live,rep,df){
  const tiles=(x,who)=>x?`<div class="tiles"><div class="tile"><b class="${cls(x.sharpe_annual)}">${num(x.sharpe_annual,2)}</b><span>Sharpe: gain over the index for the ups and downs taken (${x.months} months)</span></div>
    <div class="tile"><b>${num(x.t_stat,1)}</b><span>luck test (t-stat): 2 or more is unlikely to be luck</span></div><div class="tile"><b>${pct(x.psr,0,false)}</b><span>chance the true Sharpe is above zero</span></div>
    <div class="tile"><b class="${cls(x.avg_month)}">${pct(x.avg_month,2)}</b><span>average gain over the index per call</span></div></div>`:`<p class="note">${who}: needs at least 12 months of checked calls before this means anything.</p>`;
  if(!live&&!rep)return '';
  return `<section class="panel"><h2>Is it skill, or luck?</h2><p class="sub" style="max-width:85ch">In a rising market almost anything looks right. So this counts only how much better the stock did than the market index. If the first number is near zero or below it, the patterns did no better than the market.</p>
    <h3 style="margin-top:12px">On unseen years</h3>${tiles(rep,'Unseen years')}<h3 style="margin-top:12px">Live, written down on the day</h3>${tiles(live,'Live')}
    ${df&&df.luckiest!=null?`<p class="note">${df.n_trials} pattern groups were tried. The luckiest of that many patterns with no edge would be expected to show a Sharpe of about ${num(df.luckiest,2)} a year by chance alone. The "Real chance" column below checks each pattern against that bar.</p>`:''}</section>`}
async function recordView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading the record…</div>';
  let d;try{d=await api('/api/record')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const L=d.live||{},R=d.replay||{},rows=d.rows||[],bp=d.by_pattern||[];
  const side=x=>x&&x.n?`${pct(x.hit_rate,0,false)} <span class="sub">of ${x.n.toLocaleString('en-IN')}</span>`:'–';
  m.innerHTML=`<header><div class="eyebrow">Track record${d.updated?' · updated '+esc(d.updated):''}</div><h1>What the patterns pointed to, and what happened</h1>
    <p class="sub" style="max-width:85ch">Every graded pattern is written down on the day it triggers, with the direction it pointed. When its usual period ends, the price is checked. "Moved that way" means the price went in that direction, which a rising market does much of the time anyway, so compare with what past cases suggested and with the index.</p></header>
  <section class="panel"><h2>Live record</h2><p class="sub">${L.first?`Written down on the day, since ${esc(L.first)}`:'No patterns written down yet'}</p>
    <div class="tiles"><div class="tile"><b>${L.resolved||0}</b><span>checked</span></div><div class="tile"><b>${L.open||0}</b><span>still open (holding period not over)</span></div>
      <div class="tile"><b>${L.n?pct(L.hit_rate,0,false):'–'}</b><span>moved the way the pattern pointed${L.n?' (past cases suggested '+pct(L.expected,0,false)+')':''}</span></div>
      <div class="tile"><b class="${cls(L.avg_vs_index)}">${L.avg_vs_index==null?'–':pct(L.avg_vs_index)}</b><span>average move against the index, in the direction pointed</span></div></div>
    ${(L.resolved||0)<30?`<p class="note">With only ${L.resolved||0} checked, there are too few results to judge yet. It needs at least 30.</p>`:''}</section>
  <section class="panel"><h2>The same rules, tried on earlier years</h2><p class="sub">Patterns graded only on data before each year, then checked against that year</p>
    <div class="tiles"><div class="tile"><b>${(R.n||0).toLocaleString('en-IN')}</b><span>checked</span></div><div class="tile"><b>${R.n?pct(R.hit_rate,0,false):'–'}</b><span>came true</span></div>
      <div class="tile"><b>${R.n?pct(R.expected,0,false):'–'}</b><span>what past cases suggested</span></div><div class="tile"><b>${side(R.up)}</b><span>moved that way when pointing up</span></div><div class="tile"><b>${side(R.down)}</b><span>moved that way when pointing down</span></div></div>
    ${(R.by_year||[]).length?`<div class="tw" style="margin-top:12px"><table><thead><tr><th class="l">Year</th><th>Checked</th><th>Moved that way</th><th>Expected</th><th>Avg move, direction pointed</th><th>Against the index</th></tr></thead><tbody>
      ${R.by_year.map(y=>`<tr><td class="l"><b>${esc(y.year)}</b></td><td>${(y.n||0).toLocaleString('en-IN')}</td><td>${pct(y.hit_rate,0,false)}</td><td>${pct(y.expected,0,false)}</td><td class="${cls(y.avg_gain)}">${pct(y.avg_gain)}</td><td class="${cls(y.avg_vs_index)}">${y.avg_vs_index==null?'–':pct(y.avg_vs_index)}</td></tr>`).join('')}</tbody></table></div>`:''}</section>
  ${sharpePanel(L.sharpe,R.sharpe,d.deflation)}
  ${bp.length?`<section class="panel"><h2>By pattern</h2><div class="tw"><table><thead><tr><th class="l">Pattern</th><th class="l">Market</th><th class="l">Pointed</th><th>Checked</th><th>Moved that way</th><th>Expected</th><th>Against the index</th><th>Sharpe</th><th>Real chance</th></tr></thead><tbody>
    ${bp.map(x=>`<tr><td class="l"><b>${esc(x.pattern)}</b></td><td class="l">${esc(x.market)}</td><td class="l">${x.pointed==='up'?'▲ up':'▼ down'}</td><td>${x.n.toLocaleString('en-IN')}</td><td class="${cls(x.hit_rate-x.expected)}">${pct(x.hit_rate,0,false)}</td><td>${pct(x.expected,0,false)}</td><td class="${cls(x.avg_vs_index)}">${x.avg_vs_index==null?'–':pct(x.avg_vs_index)}</td><td class="${cls(x.sharpe)}">${x.sharpe==null?'–':num(x.sharpe,2)}</td><td>${x.dsr==null?'–':pct(x.dsr,0,false)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">Sharpe: gain over the index for the ups and downs taken; above 0 is better than the index. Real chance: how likely it is that this pattern truly works, allowing for how many patterns were tried. "–" means under 12 months of calls.</p></section>`:''}
  <section class="panel"><h2>Latest checked</h2>${STATIC?'<p class="sub">Single stocks are listed once their result is at least 30 days old. The totals above count every result.</p>':''}${rows.length?`<div class="tw"><table><thead><tr><th class="l">Date</th><th class="l">Stock</th><th class="l">Pattern</th><th class="l">Pointed</th><th>Days</th><th>Move</th><th>Index</th><th class="l">Result</th></tr></thead><tbody>
    ${rows.map(r=>`<tr class="click" onclick="${link(r.ticker)}"><td class="l">${esc(r.date)}</td><td class="l"><b>${esc(r.display)}</b></td><td class="l">${esc(r.pattern)}</td><td class="l">${r.pointed==='up'?'▲ up':'▼ down'}</td><td>${r.hold_days}</td><td class="${cls(r.move)}">${pct(r.move)}</td><td class="${cls(r.index_move)}">${r.index_move==null?'–':pct(r.index_move)}</td><td class="l ${r.right?'up':'down'}">${r.right?'Moved that way':'Did not'}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${STATIC?'No result is 30 days old yet.':'Nothing has finished its holding period yet.'}</div>`}</section>`}

// ---------- Pairs: same-sector stocks whose price gap kept closing (quant.pairs) ----------
async function pairsView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Testing pairs…</div>';
  let d;try{d=await api('/api/pairs')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const P=d.pairs||[],zc=z=>Math.abs(z)>=2?(z>0?'down':'up'):'';
  m.innerHTML=`<header><div class="eyebrow">Trading tools · pairs${d.as_of?' · prices to '+esc(d.as_of):''}</div><h1>Stocks whose price gap keeps closing</h1>
    <p class="sub" style="max-width:85ch">Every pair of NIFTY 50 and NIFTY Bank stocks in the same sector is checked: when the gap between the two prices widens, does it go back to normal? Pairs are picked using two years of prices, then checked on the year after. A pair that passes only the first check may just be luck.</p></header>
  <div class="tiles"><div class="tile"><b>${d.tested||0}</b><span>pairs tested</span></div><div class="tile"><b>${d.passed||0}</b><span>passed on the first two years</span></div>
    <div class="tile"><b class="up">${d.held||0}</b><span>still held up the year after</span></div><div class="tile"><b>${num(d.chance_passes||0,0)}</b><span>would pass the first test by chance alone (5%)</span></div></div>
  ${d.tested?`<p class="note">${d.held?`${d.held} of ${d.passed} pairs kept closing their gap in the year after they were found.`:`None of the ${d.passed} pairs that passed kept closing their gap the year after.`} ${d.passed<=d.chance_passes?`And ${d.passed} passes is no more than the ${num(d.chance_passes,0)} that ${d.tested} tests would give by chance, so there is no sign that this works for these stocks.`:''}</p>`:''}
  <section class="panel"><h2>Pairs</h2>${P.length?`<div class="tw"><table><thead><tr><th class="l">Pair</th><th class="l">Sector</th><th class="l">Year after</th><th>Days to close half the gap</th><th>Gap now (z-score)</th><th>Hedge ratio</th><th>Move together (1 = always)</th></tr></thead><tbody>
    ${P.map((x,i)=>`<tr class="click" data-i="${i}"><td class="l"><b>${esc(x.a_name)}</b> / <b>${esc(x.b_name)}</b></td><td class="l">${esc(x.sector)}</td><td class="l ${x.held?'up':'down'}">${x.held?'Held up':'Broke down'}</td>
      <td>${x.half_life==null?'–':num(x.half_life,0)+' days'}</td><td class="${zc(x.z)}"><b>${x.z>0?'+':''}${num(x.z,2)}</b></td><td>${num(x.beta,2)}</td><td>${num(x.corr,2)}</td></tr>`).join('')}</tbody></table></div>
    <div id="pchart"></div><p class="note">Click a pair to see its gap over the last year. A z-score of +2 means the first stock is unusually expensive against the second; -2 unusually cheap. The hedge ratio is how many rupees of the second stock balance one rupee of the first. Past reversion can stop at any time, for example after a merger or a change in one company's business. It is not advice.</p>`
    :'<div class="empty">No pair passed this time. That is a normal result: most stocks do not keep a steady gap.</div>'}</section>`;
  m.querySelectorAll('tr[data-i]').forEach(tr=>tr.onclick=()=>{const x=P[+tr.dataset.i];kill();
    $('#pchart').innerHTML=`<h3 style="margin-top:14px">${esc(x.a_name)} / ${esc(x.b_name)}: gap in standard deviations</h3><div class="chart" style="height:240px"><canvas id="pzc"></canvas></div>`;
    if(!window.Chart)return;const band=v=>x.dates.map(()=>v);
    charts.push(new Chart($('#pzc'),{type:'line',data:{labels:x.dates,datasets:[{label:'Gap (z)',data:x.zs,borderColor:css('--accent'),pointRadius:0,borderWidth:2},
      {label:'+2',data:band(2),borderColor:css('--down'),borderDash:[4,4],pointRadius:0,borderWidth:1},{label:'-2',data:band(-2),borderColor:css('--up'),borderDash:[4,4],pointRadius:0,borderWidth:1}]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false}},scales:{x:{ticks:{maxTicksLimit:8}}}}}))})}

// ---------- Quant maths: the 50 formulas behind quant trading, and where this app uses them ----------
async function quantView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading…</div>';
  let d;try{d=await api('/api/quantmath')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const F=d.formulas||[],levels=[...new Set(F.map(x=>x.level))];
  m.innerHTML=`<header><div class="eyebrow">Learn · ${F.length} formulas in ${levels.length} levels</div><h1>The maths professional traders use</h1>
    <p class="sub" style="max-width:85ch">For the curious, and for interview practice. You do not need any of this to use ZOSH. Each formula has one plain sentence, where it is used, and a typical interview question. The ones marked "Used on" power a page on this site, so you can see them working on real prices. Adapted from the open-source quant-trading-math project (MIT licence).</p>
    <div class="row" style="gap:10px;margin-top:10px"><input id="qmq" placeholder="Search, for example Kelly or Sharpe" style="width:260px"></div></header><div id="qml"></div>`;
  const draw=()=>{const q=($('#qmq').value||'').trim().toLowerCase();
    $('#qml').innerHTML=levels.map(l=>{const xs=F.filter(x=>x.level===l&&(!q||(x.formula_name+' '+x.means+' '+x.pays+' '+x.level_name).toLowerCase().includes(q)));if(!xs.length)return '';
      return `<section class="panel"><h2>Level ${l} · ${esc(xs[0].level_name[0].toUpperCase()+xs[0].level_name.slice(1))}</h2><p class="sub">${esc(xs[0].level_tagline)}</p>
      ${xs.map(x=>`<div class="gterm"><h3>${esc(x.id)} ${esc(x.formula_name)}</h3><p><code>${esc(x.formula)}</code></p><p>${esc(x.means)}</p>
        <p><span class="gl">Where it pays</span>${esc(x.pays)}</p>
        <details><summary class="sub">Interview question</summary><p>${esc(x.interview)}</p></details>
        ${x.used_on?`<p><span class="gl">Used on</span><a href="#/${esc(x.used_on.page)}">${esc(x.used_on.name)}</a></p>`:''}</div>`).join('')}</section>`}).join('')||'<div class="empty">No formula matches that.</div>'};
  $('#qmq').oninput=draw;draw()}

// ---------- Data health: is everything current and complete ----------
async function healthView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Checking the data…</div>';
  let d;try{d=await api('/api/health')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const T=d.totals||{},P=d.problems||[],U=d.universes||[],F=d.funds||{},lv={high:'down',medium:'',low:'sub'};
  m.innerHTML=`<header><div class="eyebrow">Is the data fresh? · checked ${esc(d.built||'')}</div><h1>${P.filter(p=>p.level!=='low').length?P.filter(p=>p.level!=='low').length+' thing'+(P.filter(p=>p.level!=='low').length>1?'s':'')+' to look at':'Everything is current'}</h1>
    <p class="sub" style="max-width:80ch">Whether each market's prices are fresh, what has stopped updating and what is missing.</p></header>
  <div class="tiles"><div class="tile"><b>${T.stocks??0}</b><span>stocks, funds and coins covered</span></div><div class="tile"><b class="${T.stale?'down':'up'}">${T.stale??0}</b><span>not updating</span></div>
    <div class="tile"><b class="${T.failed?'down':'up'}">${T.failed??0}</b><span>with no price data</span></div><div class="tile"><b>${T.with_dividends??0}</b><span>of ${T.shares??0} shares have dividends on record</span></div><div class="tile"><b>${T.with_fundamentals??0}</b><span>of ${T.shares??0} shares have company figures (P/E and others)</span></div>
    <div class="tile"><b>${F.with_expense??0} / ${F.n??0}</b><span>funds with a known expense ratio</span></div></div>
  <section class="panel"><h2>To look at</h2>${P.length?`<ul class="tight">${P.map(p=>`<li class="${lv[p.level]||''}">${p.level==='high'?'<b>Important:</b> ':''}${esc(p.text)}</li>`).join('')}</ul>`:'<div class="empty">Nothing needs attention.</div>'}</section>
  ${d.exchange&&d.exchange.date?`<section class="panel"><h2>Prices checked against the exchange</h2><div class="tiles"><div class="tile"><b>${d.exchange.agree??0} of ${d.exchange.checked??0}</b><span>saved closing prices match NSE's official close for ${esc(d.exchange.date)}</span></div>${d.exchange.shown_checked?`<div class="tile"><b class="${d.exchange.shown_off?'down':'up'}">${d.exchange.shown_checked-(d.exchange.shown_off||0)} of ${d.exchange.shown_checked}</b><span>closing prices on the pages match it too</span></div>`:''}
    <div class="tile"><b class="${(d.exchange.disagree||[]).length?'down':'up'}">${(d.exchange.disagree||[]).length}</b><span>differ by more than 0.5%</span></div><div class="tile"><b>${d.exchange.shares??0}</b><span>shares in the exchange's file</span></div></div>
    ${(d.exchange.disagree||[]).length?`<div class="tw" style="margin-top:10px"><table><thead><tr><th class="l">Stock</th><th>Saved close</th><th>Official close</th><th>Difference</th></tr></thead><tbody>${d.exchange.disagree.map(x=>`<tr><td class="l"><b>${esc(x.display)}</b></td><td>${num(x.saved)}</td><td>${num(x.official)}</td><td class="down">${pct(x.gap,2)}</td></tr>`).join('')}</tbody></table></div>`:''}</section>`:''}
  <section class="panel"><h2>Each market</h2><div class="tw"><table><thead><tr><th class="l">Market</th><th>Covered</th><th>Newest price</th><th>Last scanned</th><th>Not updating</th><th>No data</th><th>Newly listed</th></tr></thead><tbody>
    ${U.map(u=>`<tr class="click" onclick="go('u/${esc(u.key)}')"><td class="l"><b>${esc(u.name)}</b></td><td>${u.stocks}</td><td>${esc(u.latest||'–')}</td><td>${esc(u.scanned||'never')}</td><td class="${u.stale.length?'down':''}">${u.stale.length||''}</td><td class="${u.failed.length?'down':''}">${u.failed.length||''}</td><td>${u.new_listings||''}</td></tr>`).join('')}</tbody></table></div></section>
  <div class="grid"><section class="panel"><h2>Accuracy studies</h2><div class="tw"><table><thead><tr><th class="l">Market</th><th class="l">Measured</th><th>${STATIC?'Patterns that held up':'Tradeable patterns'}</th></tr></thead><tbody>
    ${(d.policy||[]).map(p=>`<tr><td class="l"><b>${esc(p.market)}</b></td><td class="l">${p.own_study?esc(p.created):'<span class="down">no study of its own</span>'}</td><td>${(p.counts||{}).trade??0}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="panel"><h2>After-close builds</h2><ul class="tight"><li>India: ${esc((d.last_close_build||{}).IN||'not recorded')}</li><li>US: ${esc((d.last_close_build||{}).US||'not recorded')}</li><li>Fund NAVs to ${esc(F.as_of||'–')}; Regular-plan cost known for ${F.with_regular_cost??0} of ${F.n??0}</li><li>Predictions checked: ${(d.learning||{}).checked??0}, still open: ${(d.learning||{}).open??0}</li><li>Briefing before the India open: ${esc((d.briefings||{}).IN||'not made yet')}</li><li>Briefing before the US open: ${esc((d.briefings||{}).US||'not made yet')}</li><li>Penny stocks priced to: ${esc(d.penny_as_of||'not scanned yet')}</li></ul></section></div>`}

// ---------- Before the open: overnight cues, news since the close, and what followed similar mornings ----------
let PREM='IN',PREMALL=false;
// the briefing in five lines: what matters most, in plain words
function pmShort(d,skipOpen){const o=d.open,L=d.lead,C=d.cues||[],N=(d.news||[]).filter(e=>e.news.some(x=>x.impact==='high')),S=d.scheduled||[],F=d.flows||[],K=d.carry||[],out=[];
  if(o){if(!skipOpen)out.push(`Overnight moves point to <b>${esc(d.home)}</b> opening <b class="${cls(o.gap)}">${o.gap>=0?'up':'down'} about ${Math.abs(o.gap*100).toFixed(1)}%</b>, between ${num(o.lo,0)} and ${num(o.hi,0)}.`)}
  else if(!skipOpen){const l=C[0];if(l)out.push(`${esc(l.name)} moved <b class="${cls(l.move)}">${pct(l.move,2)}</b> overnight.`)}
  if(L&&L.enough)out.push(`After ${L.n} nights like this, the ${esc(L.home)} closed higher <b>${pct(L.closed_up,0,false)}</b> of the time, against ${pct(L.usual_closed_up,0,false)} on an ordinary day.`);
  const big=C.filter(c=>c.move!=null&&Math.abs(c.move)>=0.01).slice(0,3);if(big.length)out.push('Big overnight moves: '+big.map(c=>`${esc(c.name)} <span class="${cls(c.move)}">${pct(c.move,1)}</span>`).join(', ')+'.');
  const fii=F.find(f=>/Foreign/.test(f.who));if(fii)out.push(`Foreign institutions were net <b class="${cls(fii.net_cr)}">${fii.net_cr>=0?'buyers':'sellers'} of ₹${Math.round(Math.abs(fii.net_cr)).toLocaleString('en-IN')} Cr</b> on ${esc(fii.date)}.`);
  if(S.length)out.push(`Results today: <b>${S.slice(0,6).map(x=>esc(x.display)).join(', ')}</b>${S.length>6?' and '+(S.length-6)+' more':''}.`);
  if(N.length)out.push(`Important news for <b>${N.slice(0,5).map(e=>esc(e.display)).join(', ')}</b>${N.length>5?' and '+(N.length-5)+' more':''}.`);
  if(K.length)out.push(`Moved far more than usual last session: ${K.slice(0,4).map(x=>`${esc(x.display)} <span class="${cls(x.last_move)}">${pct(x.last_move,1)}</span>`).join(', ')}.`);
  return out}
// the likely opening range drawn on a line, with the last close marked
function pmRange(o){const lo=Math.min(o.lo,o.prev_close),hi=Math.max(o.hi,o.prev_close),pad=(hi-lo)*.25||o.prev_close*.002,a=lo-pad,z=hi+pad,x=v=>((v-a)/(z-a)*100).toFixed(2)+'%';
  const pc=(o.prev_close-a)/(z-a),pe=(o.expected-a)/(z-a),far=Math.abs(pc-pe)>.18;
  return `<div class="rbar" role="img" aria-label="Estimated opening range ${num(o.lo,0)} to ${num(o.hi,0)}, last close ${num(o.prev_close,0)}"><div class="trk"></div>
    <div class="band" style="left:${x(o.lo)};width:calc(${x(o.hi)} - ${x(o.lo)})"></div><div class="prev" style="left:${x(o.prev_close)}"></div><div class="exp" style="left:${x(o.expected)}"></div>
    <span class="t ${pc<.12?'l':pc>.88?'r':''}" style="left:${x(o.prev_close)}">last close ${num(o.prev_close,0)}</span>${far?`<span class="t ${pe<.12?'l':pe>.88?'r':''}" style="left:${x(o.expected)}">≈ ${num(o.expected,0)}</span>`:''}</div>`}
// ---------- Since your last visit (kept only in this browser) ----------
const LVK='zosh_lastvisit';
async function lastVisit(){if(!TOD)return '';try{
  const by=new Map((TOD.rows||[]).map(x=>[x.symbol,x]));
  let hold=[];try{hold=STATIC?(meLoad().holdings||[]).filter(h=>+h.qty>0).map(h=>h.ticker):((await api('/api/me/holdings')).holdings||[]).map(h=>h.ticker)}catch(e){}
  const mineSet=new Set(hold),mine=[...new Set([...hold,...myWatch()])].filter(t=>by.has(t));
  const build=(window.PD_STATIC||{}).generated||TOD.generated||'';
  const ix={};(TOD.markets||[]).filter(x=>x.is_index&&x.close!=null).forEach(x=>ix[x.key]=[x.name,x.close]);
  const snap={build,at:Date.now(),px:Object.fromEntries(mine.map(t=>[t,by.get(t).close])),sig:Object.fromEntries(mine.map(t=>[t,by.get(t).signal_names||[]])),ix:Object.fromEntries(Object.entries(ix).map(([k,v])=>[k,v[1]]))};
  const st=LS.get(LVK,null);let base=null;
  if(!st||!st.last)LS.set(LVK,{last:snap,base:null});
  else if(st.last.build!==build){base=st.last;LS.set(LVK,{last:snap,base:st.last})}
  else{base=st.base||null;const add=mine.filter(t=>!(t in (st.last.px||{})));if(add.length){add.forEach(t=>{st.last.px[t]=snap.px[t];st.last.sig[t]=snap.sig[t]});LS.set(LVK,st)}}
  if(!mine.length)return `<p class="lvtip">Tip: add stocks or funds to your <a href="#/u/watchlist">watchlist</a> or <a href="#/money">My money</a> and this spot will show how they moved since your last visit (kept only in this browser).</p>`;
  if(!base)return `<section class="panel lv"><h2>Since your last visit</h2><p class="sub">Noted where your ${mine.length} stock${mine.length>1?'s':''} stand today. Next time the site has new prices, this box shows what changed in between. Kept only in this browser.</p></section>`;
  const d=Date.now()-base.at,ago=d<36e5*36?Math.max(1,Math.round(d/36e5))+' hours ago':Math.round(d/864e5)+' days ago';
  const ch=mine.filter(t=>base.px&&base.px[t]).map(t=>{const x=by.get(t);return {x,mv:x.close/base.px[t]-1,own:mineSet.has(t),nsig:(x.signal_names||[]).filter(n=>!((base.sig||{})[t]||[]).includes(n))}}).sort((a,b)=>Math.abs(b.mv)-Math.abs(a.mv));
  const up=ch.filter(c=>c.mv>0).length,dn=ch.filter(c=>c.mv<0).length;
  const ixs=Object.entries(ix).filter(([k])=>base.ix&&base.ix[k]).map(([k,[n,c]])=>`<span class="pill">${esc(n)} <span class="${cls(c/base.ix[k]-1)}">${pct(c/base.ix[k]-1,1)}</span></span>`).join('');
  let rx=null;try{rx=await api('/api/reactions')}catch(e){}
  const since=new Date(base.at).toISOString().slice(0,10),ms=new Set(mine);
  const reported=(rx&&rx.recent||[]).filter(r=>ms.has(r.symbol)&&r.date>=since),soon=(rx&&rx.ahead||[]).filter(r=>ms.has(r.symbol));
  const sigs=ch.filter(c=>c.nsig.length);
  return `<section class="panel lv"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><h2 style="margin:0">Since your last visit</h2><span class="sub">compared with ${esc(ago)} · kept only in this browser</span></div>
    ${ch.length?`<p style="margin:0">Of your ${ch.length} stock${ch.length>1?'s':''} and fund${ch.length>1?'s':''}, <b class="up">${up} rose</b> and <b class="down">${dn} fell</b>.</p>`:''}
    ${ixs?`<div class="row" style="gap:6px;flex-wrap:wrap">${ixs}</div>`:''}
    ${ch.length?`<div class="lvg">${ch.slice(0,12).map(c=>`<a class="lvi" href="#/s/${encodeURIComponent(c.x.symbol)}"><b>${esc(c.x.display)}</b><span class="m ${cls(c.mv)}">${pct(c.mv,1)}</span><span class="s">${c.own?'you hold it':'watchlist'}${c.nsig.length?' · new pattern':''}</span></a>`).join('')}</div>`:''}
    ${sigs.length?`<p class="sub" style="margin:0">New patterns: ${sigs.map(c=>`<a href="#/s/${encodeURIComponent(c.x.symbol)}">${esc(c.x.display)}</a> (${c.nsig.map(esc).join(', ')})`).join('; ')}</p>`:''}
    ${reported.length?`<p class="sub" style="margin:0">Reported results: ${reported.map(r=>`<b>${esc(r.display)}</b> <span class="${cls(r.move)}">${pct(r.move,1)}</span>${r.typical?` (usual ±${(r.typical*100).toFixed(1)}%)`:''}`).join(' · ')}</p>`:''}
    ${soon.length?`<p class="sub" style="margin:0">Results coming up: ${soon.map(r=>`<b>${esc(r.display)}</b> on ${esc(new Date(r.date+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'}))}${r.typical?` (usually moves ±${(r.typical*100).toFixed(1)}%)`:''}`).join(' · ')}</p>`:''}
  </section>`}catch(e){return ''}}

// ---------- Price alerts (kept only in this browser, checked when ZOSH opens) ----------
// AL-BEGIN
const AL=(()=>{
const MAX=50,at=(d,k,i)=>d[k]&&d[k][i]!=null?+d[k][i]:null,fund=s=>/\.MF$/.test(s);
const lastBar=d=>{for(let i=((d&&d.dates)||[]).length-1;i>=0;i--)if(at(d,'c',i)>0)return i;return -1};
// a fund has one NAV a day; everything else has a day's high and low
const hi=(s,d,i)=>{const c=at(d,'c',i);return fund(s)?c:Math.max(c,at(d,'h',i)??c)},lo=(s,d,i)=>{const c=at(d,'c',i),l=at(d,'l',i);return fund(s)||!(l>0)?c:Math.min(c,l)};
function make(info,d,price,list){const p=Math.round(+price*100)/100,i=lastBar(d);
  if(!(p>0)||!isFinite(p))return {error:'Type a price above zero.'};
  if(i<0)return {error:'There is no saved price for this one, so an alert cannot be checked.'};
  const c=at(d,'c',i);if(p===c)return {error:'That is the latest price already. Pick a price above or below it.'};
  if(list.some(a=>a.symbol===info.symbol&&!a.hit&&a.price===p))return {error:'You already have an alert at that price.'};
  if(list.length>=MAX)return {error:`You can keep ${MAX} alerts. Remove one to add another.`};
  // the bar before the latest is final, so a later change in it means a split or bonus issue
  const r=i>0&&at(d,'c',i-1)>0?i-1:i;
  return {alert:{symbol:info.symbol,display:info.display,name:info.name,currency:info.currency,price:p,up:p>c,day:d.dates[i],hi:hi(info.symbol,d,i),lo:lo(info.symbol,d,i),
    ref:[d.dates[r],at(d,'c',r)],last:[d.dates[i],c]}}}
// The first day since the alert was set on which the price reached it. On the day it was set, only a
// new high or low counts: the earlier part of that day was before the alert.
function check(a,d){if(a.hit)return a;const n=lastBar(d);if(n<0)return a;
  const b={...a},r=d.dates.indexOf(a.ref[0]),now=r<0?null:at(d,'c',r),f=now>0?now/a.ref[1]:1;
  if(Math.abs(f-1)>0.03){const m=x=>Math.round(x*f*100)/100;b.price=m(a.price);b.hi=m(a.hi);b.lo=m(a.lo);b.ref=[a.ref[0],now];b.was=a.was??a.price}
  for(let i=0;i<=n;i++){if(d.dates[i]<b.day||!(at(d,'c',i)>0))continue;
    const first=d.dates[i]===b.day,c=at(d,'c',i),x=b.up?hi(b.symbol,d,i):lo(b.symbol,d,i),past=v=>b.up?v>=b.price:v<=b.price;
    if(past(c)||(past(x)&&(!first||(b.up?x>b.hi+0.005:x<b.lo-0.005)))){b.hit={day:d.dates[i],px:x};break}}
  b.last=[d.dates[n],at(d,'c',n)];return b}
return {MAX,make,check,fund}})();
// AL-END
const ALKEY='zosh_alerts',myAlerts=()=>{const w=LS.get(ALKEY,null);return Array.isArray(w)?w.filter(a=>a&&a.id&&a.symbol&&a.price>0&&typeof a.day==='string'&&Array.isArray(a.ref)&&Array.isArray(a.last)&&(!a.hit||typeof a.hit.day==='string')):[]};
const alSave=L=>{LS.set(ALKEY,L);return JSON.stringify(LS.get(ALKEY,[]))===JSON.stringify(L)};
const alDay=d=>new Date(d+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'});
const alPx=(a,v)=>esc(a.currency||'')+num(v);
const alHit=a=>`${a.up?'rose':'fell'} to your ${alPx(a,a.price)} alert on ${esc(alDay(a.hit.day))}`;
let AL_OFF=new Set();   // stocks whose prices could not be read at the last check
// Reads the day-by-day prices of each stock with a waiting alert, once per site build
async function alertsRun(){const build=(STATIC&&STATIC.generated)||'',W=myAlerts().filter(a=>!a.hit&&(!build||a.build!==build));
  if(W.length){const D={},off=new Set();await Promise.all([...new Set(W.map(a=>a.symbol))].map(async s=>{try{D[s]=await api('/api/chart?symbol='+encodeURIComponent(s))}catch(e){off.add(s)}}));
    AL_OFF=off;const ids=new Set(W.map(a=>a.id));   // read the list again: it may have changed while the prices loaded
    alSave(myAlerts().map(a=>ids.has(a.id)&&D[a.symbol]?{...AL.check(a,D[a.symbol]),build}:a))}
  alertBar()}
function alertBar(){const el=$('#albar');if(!el)return;const h=location.hash.replace(/^#\/?/,'').split('?')[0],N=myAlerts().filter(a=>a.hit&&!a.seen);
  el.hidden=!N.length||h==='alerts';if(el.hidden){el.innerHTML='';return}
  el.innerHTML=`<div class="albx">${svg('bell')}<div class="alt">${N.slice(0,3).map(a=>`<div><a href="#/s/${encodeURIComponent(a.symbol)}"><b>${esc(a.display)}</b></a> ${alHit(a)}.</div>`).join('')}${N.length>3?`<div>and ${N.length-3} more.</div>`:''}</div>
    <div class="row"><a class="btnlike" href="#/alerts">See alerts</a><button id="alok">Got it</button></div></div>`;
  $('#alok').onclick=()=>{const ids=new Set(N.map(a=>a.id));alSave(myAlerts().map(a=>ids.has(a.id)?{...a,seen:true}:a));alertBar()}}
const alRow=(a,name)=>{const gap=a.price/a.last[1]-1;
  return `<div class="alr"><div>${name?`<a href="#/s/${encodeURIComponent(a.symbol)}"><b>${esc(a.display)}</b></a> `:''}${a.hit?`${name?alHit(a):alHit(a).replace(/^./,x=>x.toUpperCase())}<div class="sub">${AL.fund(a.symbol)?'NAV that day':a.up?'Highest price that day':'Lowest price that day'}: ${alPx(a,a.hit.px)}</div>`
    :`${name?'when':'When'} it ${a.up?'rises':'falls'} to <b>${alPx(a,a.price)}</b><div class="sub">${pct(gap,1)} from ${alPx(a,a.last[1])} on ${esc(alDay(a.last[0]))}${AL_OFF.has(a.symbol)?' · newer prices could not be read':''}</div>`}
    ${a.was!=null?`<div class="sub">Changed from ${alPx(a,a.was)} because the share price was adjusted, usually for a split or bonus issue.</div>`:''}</div>
    <button class="small" data-alrm="${esc(a.id)}" aria-label="Remove the ${esc(a.display)} alert at ${alPx(a,a.price)}">Remove</button></div>`};
const alBind=(el,after)=>el.querySelectorAll('[data-alrm]').forEach(b=>b.onclick=()=>{alSave(myAlerts().filter(a=>a.id!==b.dataset.alrm));alertBar();after()});
const AL_HOW='Checked against each day\'s high and low (a fund\'s NAV) when you open ZOSH, using the latest prices it has. It does not send phone notifications. Kept only in this browser.';
// the box on a stock page: closed until asked for, open when this stock already has an alert
function stockAlerts(r){const box=$('#alP'),btn=$('#alb');if(!box||!btn)return;
  const draw=(msg,bad)=>{const L=myAlerts().filter(a=>a.symbol===r.symbol);
    box.innerHTML=`<h2>Price alert</h2><div class="form"><label class="sub">Tell me when the price reaches (${esc(r.currency||'points')})<input id="al_p" type="number" inputmode="decimal" min="0" step="any"></label><button class="primary" id="al_add">Set alert</button><span class="sub" role="status">${msg?`<span class="${bad?'down':'up'}">${msg}</span>`:''}</span></div>
      ${L.length?`<div>${L.map(a=>alRow(a)).join('')}</div>`:''}<p class="note">${AL_HOW} <a href="#/alerts">All your alerts</a></p>`;
    const go1=async()=>{const v=$('#al_p').value,b=$('#al_add');b.disabled=true;let d;
      try{d=await api('/api/chart?symbol='+encodeURIComponent(r.symbol))}catch(e){if(box.isConnected)draw('Prices could not be read just now, so the alert was not set.',true);return}
      const all=myAlerts(),x=AL.make({symbol:r.symbol,display:(r.market!=='CRYPTO'&&(ST.universes||[]).find(u=>u.index===r.symbol)||{}).name||r.display,name:r.name,currency:r.currency},d,v,all);
      let m=x.error,bad=!!m;if(!bad&&!alSave([...all,{...x.alert,id:uid(),build:(STATIC&&STATIC.generated)||''}])){m='This browser did not let ZOSH save the alert.';bad=true}
      if(!box.isConnected)return;draw(m||'Alert set.',bad);if(bad){$('#al_p').value=v;$('#al_p').focus()}};
    $('#al_add').onclick=go1;$('#al_p').onkeydown=e=>{if(e.key==='Enter'&&!$('#al_add').disabled)go1()};alBind(box,()=>draw('Alert removed.'))};
  const show=on=>{box.hidden=!on;btn.setAttribute('aria-expanded',on)};
  draw();show(myAlerts().some(a=>a.symbol===r.symbol));btn.onclick=()=>{show(box.hidden);if(!box.hidden)$('#al_p').focus()}}
async function alertsView(){const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Checking your alerts…</div>';
  await alertsRun();if(location.hash.replace(/^#\/?/,'').split('?')[0]!=='alerts')return;   // the visitor has moved to another page
  const N=myAlerts(),fresh=new Set(N.filter(a=>a.hit&&!a.seen).map(a=>a.id));if(fresh.size)alSave(N.map(a=>a.hit?{...a,seen:true}:a));
  const draw=()=>{const L=myAlerts(),H=L.filter(a=>a.hit).sort((a,b)=>b.hit.day.localeCompare(a.hit.day)),W=L.filter(a=>!a.hit).sort((a,b)=>Math.abs(a.price/a.last[1]-1)-Math.abs(b.price/b.last[1]-1));
    m.innerHTML=`<header><div class="eyebrow">Price alerts · saved only in this browser</div><h1>Your price alerts</h1><p class="sub" style="max-width:80ch">${AL_HOW}</p></header>
    ${L.length?`<section class="panel"><h2>Reached</h2>${H.length?H.map(a=>alRow(a,true)).join(''):'<div class="empty">None of your alerts has been reached yet.</div>'}</section>
    <section class="panel"><h2>Waiting</h2>${W.length?W.map(a=>alRow(a,true)).join(''):'<div class="empty">No alert is waiting.</div>'}<p class="note">To add one, open a stock, fund or index and press <b>Set price alert</b>. A price being reached says nothing about where it goes next.</p></section>`
    :'<section class="panel"><h2>No alerts yet</h2><p class="sub">Open any stock, fund or index (search at the top) and press <b>Set price alert</b>.</p></section>'}`;alBind(m,draw)};
  draw();alertBar()}

// ---------- Results and dividend dates (the whole list is public; the visitor's stocks are picked out here, in the browser) ----------
// DATES-BEGIN
const DTS=(()=>{
const STALE=4,GROUP={results:'meetings',meeting:'meetings',dividend:'actions',action:'actions'},WHAT={results:'Results',meeting:'Board meeting',dividend:'Ex-dividend',action:'Ex-date'};
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
// D: the two exchange lists. mine: [{symbol,display,name,qty,hold}]. day: today in India
function build(D,mine,day){
  const nse=mine.filter(x=>/\.NS$/.test(x.symbol)),other=mine.filter(x=>!/\.(NS|MF)$|-USD$|^\^/.test(x.symbol)),funds=mine.filter(x=>/\.MF$/.test(x.symbol)).length;
  const by=new Map();for(const l of ['meetings','actions'])for(const r of ((D[l]||{}).rows||[]))if(r.date>=day){if(!by.has(r.symbol))by.set(r.symbol,[]);by.get(r.symbol).push(r)}
  const read={},stale={};for(const l of ['meetings','actions']){const c=((D[l]||{}).checked||'').slice(0,10);read[l]=c||null;stale[l]=!!c&&days(c,day)>STALE}
  const cov=new Set(D.covered||[]),up=[],rows=[];
  for(const x of nse){const E=(by.get(x.symbol.slice(0,-3))||[]).slice().sort((a,b)=>a.date.localeCompare(b.date)),on=!cov.size||cov.has(x.symbol.slice(0,-3));
    // a split or bonus on or before the ex-dividend day changes the number of shares, so no rupee figure then
    const resized=d=>E.some(e=>e.date<=d&&/split|sub-?division|bonus|consolidation/i.test(e.title)&&GROUP[e.kind]==='actions');
    E.forEach(e=>up.push({...e,x,cash:e.kind==='dividend'&&e.amount&&x.qty>0&&!resized(e.date)?e.amount*x.qty:null}));
    const cell=k=>{const e=E.find(e=>e.kind===k),l=GROUP[k];return e?{date:e.date}:{none:!read[l]?'unread':!on?'uncovered':'none',by:stale[l]?read[l]:null}};
    rows.push({x,results:cell('results'),meeting:cell('meeting'),dividend:cell('dividend'),next:E.length?E[0].date:null})}
  up.sort((a,b)=>a.date.localeCompare(b.date)||a.x.display.localeCompare(b.x.display));
  rows.sort((a,b)=>(a.next||'9').localeCompare(b.next||'9')||a.x.display.localeCompare(b.x.display));
  return {up,rows,other,funds,read,stale}}
// a calendar file: one all-day entry a date, readable by Google, Apple and Outlook calendars
function ics(up,now){
  const t=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n'),d=s=>s.replace(/-/g,'');
  const next=s=>new Date(Date.parse(s)+864e5).toISOString().slice(0,10),size=c=>new TextEncoder().encode(c).length;
  const fold=l=>{const out=[];let s='',n=0;for(const c of l){const k=size(c);if(n+k>74){out.push(s);s=' ';n=1}s+=c;n+=k}out.push(s);return out.join('\r\n')};   // lines may hold 75 bytes
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ZOSH//Announced dates//EN','CALSCALE:GREGORIAN'],seen={};
  for(const e of up){const id=`${e.symbol}-${e.kind}-${e.date}`.replace(/[^A-Za-z0-9-]/g,'_'),n=seen[id]=(seen[id]||0)+1;
    L.push('BEGIN:VEVENT',`UID:${id}${n>1?'-'+n:''}@zosh`,'DTSTAMP:'+now.toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART;VALUE=DATE:'+d(e.date),'DTEND;VALUE=DATE:'+d(next(e.date)),
      'SUMMARY:'+t(`${e.x.display}: ${WHAT[e.kind]}`),'DESCRIPTION:'+t(`${e.title}\nAs announced to NSE. Companies can change dates, so check before relying on it.`),'TRANSP:TRANSPARENT','END:VEVENT')}
  L.push('END:VCALENDAR');return L.map(fold).join('\r\n')+'\r\n'}
return {WHAT,days,build,ics}})();
// DATES-END
async function datesView(){const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading announced dates…</div>';
  const here=()=>location.hash.replace(/^#\/?/,'').split('?')[0]==='dates';
  let D;try{D=await api('/api/dates')}catch(e){if(here())m.innerHTML=`<div class="err">The announced dates could not be loaded just now. ${esc(e.message)}</div>`;return}
  let H=[],names=[];try{H=(STATIC?meLoad().holdings:(await api('/api/me/holdings')).holdings)||[]}catch(e){}
  if(STATIC)try{names=await getJSON('api/names.json')}catch(e){}
  if(!here())return;   // the visitor has moved to another page
  const nm=new Map(names.map(n=>[n.symbol,n.name])),M=new Map(),add=(s,q,name)=>{const o=M.get(s)||{symbol:s,display:s.replace(/\.(NS|BO)$/,''),name:nm.get(s)||name||'',qty:0,hold:false};if(q>0){o.qty+=q;o.hold=true}M.set(s,o)};
  H.filter(h=>h.ticker&&+h.qty>0).forEach(h=>add(h.ticker,+h.qty,h.name));(STATIC?myWatch():ST.watchlist||[]).forEach(s=>add(s,0));
  const day=new Date(Date.now()+198e5).toISOString().slice(0,10),R=DTS.build(D,[...M.values()],day);   // the date in India
  const dd=s=>new Date(s+'T00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',...(s.slice(0,4)!==day.slice(0,4)?{year:'numeric'}:{})});
  const inD=s=>{const n=DTS.days(day,s);return n===0?'today':n===1?'tomorrow':`in ${n} days`};
  const who=x=>`<b>${esc(x.display)}</b> <span class="sub">${x.hold?'you hold it':'watchlist'}</span>${x.name?`<div class="sub co">${esc(x.name)}</div>`:''}`;
  const cell=c=>c.date?`<b>${esc(dd(c.date))}</b>`:`<span class="sub">${c.none==='unread'?'Could not be checked':c.none==='uncovered'?'Not covered':'Not announced'+(c.by?` as of ${esc(alDay(c.by))}`:'')}</span>`;
  const src=[['meetings','board meetings'],['actions','ex-dividend dates']].map(([k,l])=>D[k]&&D[k].checked?`${l} ${esc(whenLocal(D[k].checked))}`:`${l} not read yet`).join('; ');
  const old=[['meetings','board meeting'],['actions','ex-dividend']].filter(([k])=>!R.read[k]||R.stale[k]).map(x=>x[1]);
  m.innerHTML=`<header><div class="eyebrow">Results & dividend dates · your stocks stay in ${STATIC?'this browser':'this app'}</div><h1>Dates for what you own</h1>
    <p class="sub" style="max-width:80ch">Results, board meetings and ex-dividend dates that companies have announced to NSE, for the Indian shares in <a href="#/money/holdings">My money</a> and your <a href="#/u/watchlist">watchlist</a>. Dates are never estimated.</p></header>
  ${R.rows.length&&old.length?`<div class="err">${old.length>1?"The exchange's lists":`The exchange's ${old[0]} list`} could not be read recently, so newer dates may be missing.</div>`:''}
  ${R.rows.length?`<section class="panel"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><h2 style="margin:0">Coming up</h2>${R.up.length?'<button class="primary" id="dtics">Download calendar file</button>':''}</div>
    ${R.up.length?`<div class="tw dtt"><table><thead><tr><th class="l">Date</th><th class="l">Stock</th><th class="l">What was announced</th></tr></thead><tbody>${R.up.map(e=>`<tr class="click" onclick="${link(e.x.symbol)}"><td class="l"><b>${esc(dd(e.date))}</b><div class="sub">${inD(e.date)}</div></td><td class="l">${who(e.x)}</td>
      <td class="l" style="white-space:normal"><b>${DTS.WHAT[e.kind]}</b><div class="sub">${esc(e.title)}</div>${e.cash?`<div class="sub">${INR(Math.round(e.cash))} before tax on the ${num(e.x.qty,Number.isInteger(e.x.qty)?0:2)} you hold now</div>`:''}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">The calendar file opens in Google, Apple and Outlook calendars. It is a copy of today's list and does not update itself.</p>`:'<div class="empty">None of your stocks has a date in the lists ZOSH last read.</div>'}</section>
  <section class="panel"><h2>Every Indian share you follow</h2><div class="tw dtt"><table><thead><tr><th class="l">Stock</th><th class="l">Next results</th><th class="l">Other board meeting</th><th class="l">Next ex-dividend date</th></tr></thead><tbody>
    ${R.rows.map(r=>`<tr class="click" onclick="${link(r.x.symbol)}"><td class="l">${who(r.x)}</td><td class="l">${cell(r.results)}</td><td class="l">${cell(r.meeting)}</td><td class="l">${cell(r.dividend)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">Last read from NSE: ${src}. Some companies announce a results date weeks ahead, others only days ahead, and they can change it. To receive a dividend you must already own the share before its ex-dividend date; the price usually drops by about the dividend that day.</p>
    ${R.rows.some(r=>r.results.none==='uncovered'||r.dividend.none==='uncovered')?'<p class="note">Not covered: a share outside NSE\'s main board, such as a small-company (SME) listing, or one that did not trade on the latest day.</p>':''}</section>`
  :`<section class="panel"><h2>No Indian shares to look up yet</h2><p class="sub">Add what you own in <a href="#/money/holdings">My money</a>, or open any Indian stock and press <b>Add to watchlist</b>. Their announced dates will then show here.</p></section>`}
  ${R.other.length||R.funds?`<p class="note">${R.other.length?`Not covered: ${R.other.map(x=>esc(x.display)).join(', ')}. This page reads NSE only, so shares held on BSE or abroad have no dates here. `:''}${R.funds?'Mutual funds are left out: they do not report results like companies.':''}</p>`:''}`;
  const b=$('#dtics');if(b)b.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([DTS.ics(R.up,new Date())],{type:'text/calendar;charset=utf-8'}));a.download=`zosh-dates-${day}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}}

// ---------- Week in review ----------
const sparkSvg=(pts,base)=>{if(!pts||pts.length<1)return '';const v=[base,...pts.map(p=>p[1])],lo=Math.min(...v),hi=Math.max(...v),r=hi-lo||1,W=100,H=30;
  const xy=v.map((y,i)=>`${(i/(v.length-1||1)*W).toFixed(1)},${(H-2-(y-lo)/r*(H-4)).toFixed(1)}`).join(' '),up=v.at(-1)>=v[0];
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${(H-2-(base-lo)/r*(H-4)).toFixed(1)}" y2="${(H-2-(base-lo)/r*(H-4)).toFixed(1)}" stroke="var(--line)" stroke-dasharray="2 2"/><polyline points="${xy}" fill="none" stroke="var(${up?'--up':'--down'})" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`};
const hbars=(rows,lab,max)=>{const m=max||Math.max(0.01,...rows.map(r=>Math.abs(r.move)));return rows.map(r=>{const w=Math.min(50,Math.abs(r.move)/m*50);
  return `<div class="hbar"><span>${lab(r)}</span><span class="t"><i style="${r.move>=0?`left:50%;width:${w}%;background:var(--up)`:`right:50%;width:${w}%;background:var(--down)`}"></i></span><span class="${cls(r.move)}">${pct(r.move,1)}</span></div>`}).join('')};
let WKM='IN';
async function weeklyView(week){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading the week…</div>';
  let d,ix;try{[d,ix]=await Promise.all([api('/api/weekly'+(week?'?week='+week:'')),api('/api/weekly_index').catch(()=>({weeks:[]}))])}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  if(!d||!d.week_start){m.innerHTML=`<header><div class="eyebrow">Week in review</div><h1>Not built yet</h1><p class="sub">The first review appears after the next after-close build.</p></header>`;return}
  const dd=x=>new Date(x+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'}),W=ix.weeks||[];
  const mks=Object.keys(d.markets||{});if(!mks.includes(WKM))WKM=mks[0]||'IN';const M=(d.markets||{})[WKM];
  const sl=x=>`<a href="#/s/${encodeURIComponent(x.symbol)}"><b>${esc(x.display)}</b></a> <span class="sub">${esc(x.sector||'')}</span>`;
  const mv=(rows)=>`<div class="tw"><table><tbody>${rows.map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td class="l"><b>${esc(x.display)}</b><div class="sub">${esc(x.name||'')}</div></td><td class="${cls(x.move)}"><b>${pct(x.move,1)}</b></td></tr>`).join('')}</tbody></table></div>`;
  const B=d.briefings||{},F=d.flows||[],RS=d.results||[];
  m.innerHTML=`<header><div class="eyebrow">Week in review${d.so_far?' · week so far, to '+esc(dd(d.as_of)):''}</div>
    <div class="pmtop"><h1 style="margin:0">${esc(dd(d.week_start))} – ${esc(new Date(d.week_end+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}))}</h1>
    ${W.length>1?`<select id="wkp" aria-label="Pick a week">${W.map(w=>`<option value="${esc(w.week_start)}" ${w.week_start===d.week_start?'selected':''}>Week of ${esc(dd(w.week_start))}${w.nifty!=null?' · NIFTY '+pct(w.nifty,1):''}</option>`).join('')}</select>`:''}</div>
    <p class="sub">What the markets did from Monday to Friday, from saved prices and records. ${d.so_far?'It fills in as the week goes on and is final on Saturday. ':''}A record of what happened, not a view on what comes next.</p></header>
  <section class="panel"><h2>The indices</h2><div class="ixg">${(d.indices||[]).map(i=>`<div class="ixc"><span class="n">${esc(i.name)}</span><div class="v"><b class="${cls(i.move)}">${pct(i.move,2)}</b><span class="sub">${num(i.last,0)}</span></div>${sparkSvg(i.closes,i.last/(1+i.move))}</div>`).join('')}</div></section>
  ${M?`<section class="panel"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><h2 style="margin:0">Stocks and sectors</h2>${mks.length>1?`<div class="seg" id="wkm">${mks.map(k=>`<button data-m="${k}" class="${WKM===k?'on':''}">${k==='IN'?'India':k==='CA'?'Canada':'US'}</button>`).join('')}</div>`:''}</div>
    <div><div class="row" style="justify-content:space-between;font-size:.84rem;margin-bottom:6px"><span><b class="up">${M.up} rose</b> · <b class="down">${M.down} fell</b> of ${M.n}</span><span class="sub">typical stock ${pct(M.median,1)} · ${M.big_up} up 5% or more, ${M.big_down} down 5% or more</span></div>
      <div class="brd"><i class="u" style="width:${(M.up/M.n*100).toFixed(1)}%"></i><i class="d" style="width:${(M.down/M.n*100).toFixed(1)}%"></i></div></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))"><div><h3 style="margin:0 0 6px;font-size:.95rem">Rose the most</h3>${mv(M.gainers)}</div><div><h3 style="margin:0 0 6px;font-size:.95rem">Fell the most</h3>${mv(M.losers)}</div></div>
    ${M.sectors.length?`<div><h3 style="margin:6px 0 6px;font-size:.95rem">Sectors <span class="sub" style="font-weight:400">typical stock's move</span></h3>${hbars(M.sectors,s=>`${esc(s.sector)} <span class="sub">${s.up}/${s.n} up</span>`)}</div>`:''}</section>`:''}
  ${flowPair(F)?`<section class="panel"><h2>Foreign and Indian money this week</h2>${flowBox(F)}</section>`:''}
  ${RS.length?`<section class="panel"><div class="row" style="justify-content:space-between"><h2>Results this week</h2><a href="#/reactions" class="sub">All results reactions →</a></div><div class="tw"><table><thead><tr><th class="l">Stock</th><th>Move after results</th><th>Usual</th><th class="l">Size</th></tr></thead><tbody>
    ${RS.slice(0,15).map(r=>`<tr class="click" onclick="${link(r.symbol)}"><td class="l"><b>${esc(r.display)}</b> <span class="sub">${esc(dd(r.date))}</span></td><td class="${cls(r.move)}"><b>${pct(r.move,1)}</b></td><td>${r.typical?'±'+(r.typical*100).toFixed(1)+'%':'–'}</td><td class="l">${r.bigger==null?'–':r.bigger?'<span class="no">bigger than usual</span>':'<span class="na">within usual</span>'}</td></tr>`).join('')}</tbody></table></div></section>`:''}
  ${Object.keys(B).length?`<section class="panel"><div class="row" style="justify-content:space-between"><h2>Before the open, checked</h2><a href="#/premarket" class="sub">Today's briefing →</a></div><div class="tiles">${Object.entries(B).map(([k,b])=>`<div class="tile"><b>${b.open_n?b.open_inside+' of '+b.open_n:'–'}</b><span>${k==='IN'?'India':'US'}: opened inside the expected range</span></div>${b.news_n?`<div class="tile"><b>${pct(b.news_right/b.news_n,0,false)}</b><span>${k==='IN'?'India':'US'}: headlines that moved the way they read (${b.news_right} of ${b.news_n}; chance is about half)</span></div>`:''}`).join('')}</div></section>`:''}`;
  const p=$('#wkp');if(p)p.onchange=()=>go('weekly/'+p.value);
  document.querySelectorAll('#wkm button').forEach(b=>b.onclick=()=>{WKM=b.dataset.m;weeklyView(week)})}

// ---------- Investor money: foreign (FII) and Indian (DII) institutions ----------
const cr=x=>'₹'+Math.round(Math.abs(x)).toLocaleString('en-IN')+' Cr';
const flowPair=F=>{const g=re=>(F||[]).find(x=>re.test(x.who)),f=g(/Foreign/),i=g(/Domestic/);return f&&i?{f,i}:null};
const flowSay=(f,i)=>{if(Math.abs(f)<1||Math.abs(i)<1)return 'Little money moved either way';const w=x=>x>=0?'put money in':'took money out';return (f>=0)===(i>=0)?`Foreign investors and Indian institutions both ${w(f)}`:`Foreign investors ${w(f)}, Indian institutions ${w(i)}`};
// Every rupee that buys a share goes to whoever sold it, so what the two groups leave over is everyone else.
// The colours of a money stream: deeper towards where the money ends up, with a soft band of light gliding the same way.
let FLID=0;
const calm=()=>{try{return window.matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return true}};
function streamDefs(){const id='fs'+(++FLID),x='x1="0" x2="100"',move=!calm();
  return {id,html:`<defs>${['f','i','o'].map(k=>`<linearGradient id="${id}${k}" gradientUnits="userSpaceOnUse" ${x} y1="0" y2="0"><stop class="st-${k}" stop-opacity=".38"/><stop class="st-${k}" offset="1" stop-opacity=".9"/></linearGradient>`).join('')}${move?[5.2,6.4,7.8].map((d,n)=>`<linearGradient id="${id}s${n}" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0" spreadMethod="repeat"><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop class="st-s" offset=".5"/><stop offset=".75" stop-color="#fff" stop-opacity="0"/><animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="100 0" dur="${d}s" begin="-${n*1.7}s" repeatCount="indefinite"/></linearGradient>`).join(''):''}</defs>`,
    path:(k,d,n)=>`<path class="fr-b" fill="url(#${id}${k})" d="${d}"/>${move?`<path class="fr-g" fill="url(#${id}s${n%3})" d="${d}"/>`:''}`}}
// Light trails: a dim line for the amount, and short trails of light running along it the way the shares went
// (to the stock when bought, away from it when sold). `back` turns them round.
function trailDefs(back){const id='ft'+(++FLID),move=!calm(),D=[3,3.7,4.4,3.3,4,4.7,3.5],P=64;      // P: distance between two lights, of 100 across
  const stops=k=>{const a=[[0,0],[.35,0],[.78,.8],[.88,1],[1,0]].map(([o,p],n)=>[o,p,n===3?'h':'']);return (back?a.map(([o,p,h])=>[1-o,p,h]).reverse():a).map(([o,p,h])=>`<stop class="tr-${k}${h}" offset="${o.toFixed(2)}" stop-opacity="${p}"/>`).join('')};
  return {id,html:move?`<defs>${['f','i'].map(k=>D.map((d,n)=>`<linearGradient id="${id}${k}${n}" gradientUnits="userSpaceOnUse" x1="0" x2="${P}" y1="0" y2="0" spreadMethod="repeat">${stops(k)}<animateTransform attributeName="gradientTransform" type="translate" from="${back?P:0} 0" to="${back?0:P} 0" dur="${d}s" begin="-${(n*2.3+(k==='i'?1.1:0)).toFixed(1)}s" repeatCount="indefinite"/></linearGradient>`).join('')).join('')}</defs>`:'',
    line:(k,y0,y1,w,n)=>{const d=`M0 ${y0.toFixed(1)}C38 ${(y0+(y1-y0)*.55).toFixed(1)} 62 ${y1.toFixed(1)} 100 ${(y1+.01).toFixed(2)}`,sw=w.toFixed(1);return `<path class="tr-b tr-${k}" d="${d}" stroke-width="${sw}"/>${move?`<path class="tr-g" d="${d}" stroke="url(#${id}${k}${n%7})" stroke-width="${sw}"/>`:''}`}}}
function flowRiver(f,i){
  const G=[{k:'f',n:'Foreign investors',s:'funds from abroad, FII',v:f},{k:'i',n:'Indian institutions',s:'mutual funds, insurers, DII',v:i},{k:'o',n:'Everyone else',s:'company owners, ordinary people, others (our calculation)',v:-(f+i)}].filter(g=>Math.abs(g.v)>=1);
  const side=up=>G.filter(g=>g.v>0===up).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)),L=side(true),R=side(false),tot=L.reduce((a,g)=>a+g.v,0);if(!tot)return '';
  const T=132,MIN=typeof innerWidth!=='undefined'&&innerWidth<=560?108:84,H0=a=>a.reduce((x,g)=>x+Math.max(MIN,Math.abs(g.v)/tot*T),0),H=Math.max(H0(L),H0(R),T);
  const lay=a=>{const k=H/H0(a);let y=0,m=(H-T)/2;return a.map(g=>{const t=Math.max(2,Math.abs(g.v)/tot*T),h=Math.max(MIN,Math.abs(g.v)/tot*T)*k,o={...g,t,h,c:y+h/2,m:m+Math.abs(g.v)/tot*T/2};y+=h;m+=Math.abs(g.v)/tot*T;return o})};
  const l=lay(L),q=lay(R),band=(x0,c0,x1,c1,t)=>{const x=(x0+x1)/2,a=t/2;return `M${x0} ${c0-a}C${x} ${c0-a} ${x} ${c1-a} ${x1} ${c1-a}L${x1} ${c1+a}C${x} ${c1+a} ${x} ${c0+a} ${x0} ${c0+a}Z`},
    st=streamDefs(),rib=(g,x0,c0,x1,c1)=>st.path(g.k,band(x0,c0,x1,c1,g.t),{f:0,i:1,o:2}[g.k]);
  const lab=(g,right)=>`<div class="fr-l${right?' r':''}" style="height:${g.h.toFixed(1)}px"><span class="fr-n"><i class="fr-k fr-${g.k}"></i>${g.n}</span><b>${cr(g.v)}</b><span class="sub">${g.s}</span></div>`;
  const say=a=>a.map(g=>`${g.n} ${cr(g.v)}`).join(', ');
  return `<div class="friver" role="img" aria-label="Put money in: ${say(L)}. Took money out: ${say(R)}."><div class="fr-h">Put money in<small>bought more than they sold</small></div><div class="fr-h c">Indian shares</div><div class="fr-h r">Took money out<small>sold more than they bought</small></div>
    <div>${l.map(g=>lab(g)).join('')}</div><svg viewBox="0 0 100 ${H.toFixed(1)}" preserveAspectRatio="none" style="height:${H.toFixed(1)}px" aria-hidden="true">${st.html}${l.map(g=>rib(g,0,g.c,46,g.m)).join('')}${q.map(g=>rib(g,54,g.m,100,g.c)).join('')}<rect class="fr-s" x="46" width="8" y="${((H-T)/2-3).toFixed(1)}" height="${T+6}"/></svg><div>${q.map(g=>lab(g,true)).join('')}</div></div>`}
const FLOWNOTE='The two sides always match, because every share bought was sold by someone. "Everyone else" is what is left over, not a count of small investors. Trades in listed shares only, from the exchanges\' daily figures; money raised in IPOs is not included.';
const flowBox=F=>{const p=flowPair(F);return p?`<p class="flsay">${flowSay(p.f.net_cr,p.i.net_cr)}</p>${flowRiver(p.f.net_cr,p.i.net_cr)}<a class="flmore" href="#/flows">See every day, and the stocks they bought last quarter →</a>`:''};
const FLX={pick:'1',view:'run'},FL_R=(view,W)=>view==='run'?(W<560?106:150):10;      // room on the right for the race's names
function flowSum(D,pick){const one=D.filter(x=>x.d===pick),S=one.length?one:pick==='all'?D:D.slice(-(+pick||1)),t=k=>['net','buy','sell'].map(q=>S.every(x=>x[k][q]!=null)?S.reduce((a,x)=>a+x[k][q],0):null);
  const [fn,fb,fs]=t('f'),[i_n,ib,is]=t('i');return {S,f:{net:fn,buy:fb,sell:fs},i:{net:i_n,buy:ib,sell:is}}}
function flowFacts(D,G){const out=[],n=D.length,l=D[n-1],side=x=>x.f.net>=0,hole=(a,b)=>(G||[]).some(g=>g>a.d&&g<b.d);let k=1;while(k<n&&side(D[n-1-k])===side(l)&&!hole(D[n-1-k],D[n-k]))k++;const more=k===n||hole(D[n-1-k],D[n-k]);
  if(n>1)out.push([`${more&&k>1?'at least ':''}${k} day${k>1?'s in a row':''}`,`foreign investors ${side(l)?'put money in':'took money out'}`]);
  if(n>=10)out.push([`${D.filter(x=>(x.f.net>=0)!==(x.i.net>=0)).length} of ${n} days`,'one group bought while the other sold']);
  const big=w=>D.reduce((a,x)=>Math.abs(x[w].net)>Math.abs(a[w].net)?x:a),bf=big('f'),bi=big('i'),t=(x,w)=>`biggest day for ${w==='f'?'foreign investors':'Indian institutions'}: ${x[w].net>=0?'put in':'took out'} on ${new Date(x.d+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})}`;
  if(n>=10)out.push([cr(bf.f.net),t(bf,'f')],[cr(bi.i.net),t(bi,'i')]);
  return out}
// The race: where the two lines have got to at point p (2.5 = half way from the third day to the fourth), with name and total.
function raceEnd(pts,p,small){const k=Math.min(pts.length-1,Math.floor(p)),a=pts[k],b=pts[Math.min(pts.length-1,k+1)],t=p-k,m=(u,v)=>u+(v-u)*t,X=m(a.x,b.x),Y=[0,1].map(j=>m(a.y[j],b.y[j])),v=[0,1].map(j=>m(a.v[j],b.v[j])),up=Y[0]<=Y[1]?0:1,mid=(Y[0]+Y[1])/2,L=Y.slice();
  if(Math.abs(Y[0]-Y[1])<34){L[up]=mid-17;L[1-up]=mid+17}const lift=Math.max(0,16-Math.min(...L))-Math.max(0,Math.max(...L)-226);
  return [0,1].map(j=>`<circle class="fr-${'fi'[j]}" cx="${X.toFixed(1)}" cy="${Y[j].toFixed(1)}" r="5"/><text class="n" x="${(X+11).toFixed(1)}" y="${(L[j]+lift-2).toFixed(1)}">${small?['Foreign','Indian'][j]:['Foreign investors','Indian institutions'][j]}</text><text x="${(X+11).toFixed(1)}" y="${(L[j]+lift+13).toFixed(1)}">${v[j]<0?'−':'+'}${cr(v[j])}</text>`).join('')}
function raceAt(s,pts,W,p){const n=pts.length,k=Math.min(n-2,Math.floor(p));s.querySelector('#flcr').setAttribute('width',p>=n-1?W:(pts[k].x+(pts[k+1].x-pts[k].x)*(p-k)).toFixed(1));s.querySelector('#fllab').innerHTML=raceEnd(pts,p,W<560)}
function racePlay(s,pts,W,done,step){const n=pts.length,ms=Math.min(9000,Math.max(3000,n*280));let t0=null,on=true;
  const end=()=>{on=false;window.removeEventListener('beforeprint',end);raceAt(s,pts,W,n-1);done()},at=p=>raceAt(s,pts,W,p);window.addEventListener('beforeprint',end);
  const tick=t=>{if(!on)return;if(!s.isConnected){on=false;window.removeEventListener('beforeprint',end);return}if(t0==null)t0=t;const q=(t-t0)/ms;if(q>=1)return end();at(q*(n-1));if(step)step(pts[Math.floor(q*(n-1))].k);requestAnimationFrame(tick)};
  at(0);requestAnimationFrame(tick);return ()=>{if(on)end()}}
function flowChart(X,view,W,S0){// X: sessions in order, {gap:true} where nothing was recorded
  const ml=52,mr=FL_R(view,W),H=236,top=12,bot=8,NH=74,n=X.length,bw=(W-ml-mr)/n,x=k=>ml+bw*k;let [a,b]=S0||[0,0];
  const V=X.map(d=>d.gap?null:view==='run'?[a+=d.f.net,b+=d.i.net]:[d.f.net,d.i.net]),all=V.filter(Boolean).flat();
  let lo=Math.min(0,...all),hi=Math.max(0,...all);const raw=(hi-lo||1)/4,p=10**Math.floor(Math.log10(raw)),st=[1,2,5,10].map(m=>m*p).find(m=>m>=raw);lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st||st;
  const y=v=>top+(hi-v)/(hi-lo)*(H-top-bot),tk=[];for(let v=lo;v<=hi+1e-6;v+=st)tk.push(v);
  const f1=v=>(v>0?'+':v<0?'−':'')+Math.abs(Math.round(v)).toLocaleString('en-IN'),w=Math.max(1,Math.min(14,(bw-4)/2-1));
  const bar=(k,v,c,o)=>{const h=Math.max(1,Math.abs(y(v)-y(0))),r=Math.min(3,w/2,h),X0=x(k)+bw/2+(o?1:-1-w),Y=y(0),e=v>=0?Y-h:Y+h,s=v>=0?1:-1;return `<path class="fr-${c}" d="M${X0} ${Y}V${e+s*r}Q${X0} ${e} ${X0+r} ${e}H${X0+w-r}Q${X0+w} ${e} ${X0+w} ${e+s*r}V${Y}Z"/>`};
  const pts=V.map((v,k)=>v&&{k,x:x(k)+bw/2,v,y:[y(v[0]),y(v[1])]}).filter(Boolean);flowChart.pts=pts;      // the race plays along these

  const line=(j,c)=>{const p=pts.map(q=>`${q.x.toFixed(1)} ${q.y[j].toFixed(1)}`).join('L');return `<path class="fl-ar fr-${c}" d="M${pts[0].x.toFixed(1)} ${y(0).toFixed(1)}L${p}L${pts[pts.length-1].x.toFixed(1)} ${y(0).toFixed(1)}Z"/><path class="fl-ln fr-${c}" d="${pts.map((q,n)=>`${n&&q.k-pts[n-1].k===1?'L':'M'}${q.x.toFixed(1)} ${q.y[j].toFixed(1)}`).join('')}"/>${pts.map((q,n)=>n&&q.k-pts[n-1].k>1?`<path class="fl-ln fl-ds fr-${c}" d="M${pts[n-1].x.toFixed(1)} ${pts[n-1].y[j].toFixed(1)}L${q.x.toFixed(1)} ${q.y[j].toFixed(1)}"/>`:'').join('')}`};
  const Y0=H+26,nm=Math.max(.005,...X.map(d=>Math.abs(d.nifty||0))),ny=v=>Y0+NH/2-v/nm*(NH/2-4),step=Math.ceil(n/Math.max(2,Math.floor((W-ml-mr)/64)));
  const dd=q=>new Date(q+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'});
  return `<svg id="flsvg" role="img" aria-label="Chart of the money foreign investors and Indian institutions put in or took out each day, with NIFTY 50's move. Use the previous and next day buttons, or the table below." width="${W}" height="${Y0+NH+24}" viewBox="0 0 ${W} ${Y0+NH+24}">
    ${tk.map(v=>`<line class="${Math.abs(v)<1e-6?'fl-z':'fl-g'}" x1="${ml}" x2="${W-mr}" y1="${y(v)}" y2="${y(v)}"/><text x="${ml-6}" y="${y(v)+4}" text-anchor="end">${f1(v)}</text>`).join('')}
    <rect id="flhl" class="fl-h" y="${top}" width="${bw.toFixed(2)}" height="${Y0+NH-top}" x="-999"/>
    ${X.map((d,k)=>d.gap?`<rect class="fl-gap" x="${x(k)+1}" y="${top}" width="${Math.max(1,bw-2)}" height="${H-top-bot}"/>`:view==='run'?'':bar(k,V[k][0],'f',0)+bar(k,V[k][1],'i',1)).join('')}${view==='run'&&pts.length?`<defs><clipPath id="flcp"><rect id="flcr" x="0" y="0" width="${W}" height="${H+10}"/></clipPath></defs><g clip-path="url(#flcp)">${line(0,'f')+line(1,'i')}</g><g id="fllab">${raceEnd(pts,pts.length-1,W<560)}</g>`:''}
    <text x="${ml}" y="${Y0-6}">NIFTY 50 that day</text><line class="fl-z" x1="${ml}" x2="${W-mr}" y1="${ny(0)}" y2="${ny(0)}"/><text x="${ml-6}" y="${ny(nm)+8}" text-anchor="end">${pct(nm,1)}</text><text x="${ml-6}" y="${ny(-nm)}" text-anchor="end">${pct(-nm,1)}</text>
    ${X.map((d,k)=>d.nifty==null?'':`<rect class="${d.nifty>=0?'fl-up':'fl-dn'}" x="${x(k)+bw/2-Math.min(6,bw*.3)}" width="${Math.min(12,bw*.6)}" y="${Math.min(ny(0),ny(d.nifty))}" height="${Math.max(1,Math.abs(ny(d.nifty)-ny(0)))}"/>`).join('')}
    ${X.map((d,k)=>(n-1-k)%step?'':`<text x="${Math.min(W-mr-16,x(k)+bw/2)}" y="${Y0+NH+18}" text-anchor="middle">${esc(dd(d.d))}</text>`).join('')}</svg>`}
// Which stocks (company filings, every quarter) and sectors (NSDL, twice a month) the money went into.
const MM={mkt:'IN',tab:'stocks',side:'in',who:'both',per:null,big:false};
const MMQ=d=>new Date(d+'T00:00').toLocaleDateString('en-IN',{month:'long'});
const crs=v=>{const x=Math.abs(v||0);return x>=99999.5?`₹${(x/1e5).toLocaleString('en-IN',{maximumFractionDigits:x>=1e7-5e4?0:x>=999500?1:2})} lakh Cr`:cr(x)};
async function whereMap(el,big){
  if(!el)return;let J;try{J=await api('/api/whereto')}catch(e){el.remove();return}
  const hasIn=!!(J.stocks||(J.sectors||[]).length);if(!hasIn&&!J.abroad){el.remove();return}
  if(MM.mkt==='OUT'&&!J.abroad)MM.mkt='IN';if(MM.mkt==='IN'&&!hasIn)MM.mkt='OUT';
  const out=MM.mkt==='OUT',A=J.abroad||{},Q=out?A:J.stocks,P=out?[]:J.sectors||[],cur=crs;
  if(MM.tab==='stocks'&&!Q)MM.tab='sectors';if(MM.tab==='sectors'&&!P.length)MM.tab='stocks';
  const stk=MM.tab==='stocks';if(!stk&&MM.side==='own')MM.side='in';
  const own=MM.side==='own',inn=MM.side!=='out',W=window.innerWidth||1200,HT=window.innerHeight||800,phone=W<=700,sg=v=>inn?Math.max(0,v):Math.max(0,-v),who=stk?(MM.who==='both'?['f','i']:[MM.who]):['f'],two=out&&who.length>1&&!!(A.fii&&A.dii)&&(own||A.dii.net!=null);
  const per=P.find(p=>p.end===MM.per)||P[P.length-1],max=12;      // the same stocks on every screen, so the totals never differ
  const amt=x=>x?(own?x.own:x.cr)||0:0,src=stk?Q.rows.map(r=>({k:r.s||r.n,n:out?usName(r.n):display1(r),full:r.n,v:{f:amt(r.f),i:amt(r.i)},own:out?null:r,s:r.s})):per.rows.map(([n,v])=>({k:n,n,v:{f:v,i:0}}));
  const best=(ws,n,min)=>src.map(r=>({...r,g:out?ws[0]:null,t:sg(ws.reduce((a,w)=>a+r.v[w],0))})).filter(r=>r.t>=min).sort((a,b)=>b.t-a.t).slice(0,n);
  // India: both groups together, bought less sold. Outside India the two are far apart in size, so each gets its own list and scale
  const rows=out?who.flatMap(w=>best([w],two?max/2:max,1)):best(who,max,25);
  const NM={f:'Foreign investors (FII)',i:out?'Indian mutual funds (part of DII)':'Indian institutions (DII)'},from=stk&&!out?new Date(new Date(Q.from+'T00:00').getTime()+5*864e5).toISOString().slice(0,10):null,my=d=>`${MMQ(d)} ${d.slice(0,4)}`,when=out?'':stk?(own?'end of '+my(Q.to):`${MMQ(from)} to ${my(Q.to)}`):per.label;
  const G={f:A.fii,i:A.dii},span=w=>{const g=out&&G[w];if(!g)return '';if(own)return `end of ${my(g.to)}`;return w==='f'?`${MMQ(new Date(new Date(g.from+'T00:00').getTime()+5*864e5).toISOString().slice(0,10))} to ${my(g.to)}`:`in ${my(g.to)}`};
  const rh=big?Math.max(phone?50:38,(HT-(phone?320:out?500:422))/rows.length):phone?56:46,H=Math.max(rows.length*rh,240);
  const mine=(r,w)=>r.g&&r.g!==w?0:sg(r.v[w]);      // what a line shows
  const L=who.map(w=>({w,t:rows.reduce((a,r)=>a+mine(r,w),0)})).filter(l=>l.t>0),top=w=>Math.max(1,...rows.flatMap(r=>L.filter(l=>!out||l.w===w).map(l=>mine(r,l.w)))),thick=phone?9:big?15:12;
  L.forEach((l,k)=>{const at=rows.map((r,n)=>r.g===l.w?n:-1).filter(n=>n>=0);l.y=out?rh*(at[0]+at[at.length-1]+1)/2:H*(L.length>1?[.28,.72][k]:.5);l.top=top(l.w)});
  const st=trailDefs(!inn),lines=[];rows.forEach((r,k)=>L.forEach(l=>{const v=mine(r,l.w);if(v>0)lines.push(`<g data-r="${k}">${st.line(l.w,l.y,rh*(k+.5),Math.max(1.5,v/l.top*thick),lines.length)}</g>`)}));
  const pc=x=>(x*100).toFixed(1)+'%',ab={f:out?'FII':'Foreign',i:out?'DII':'Indian'};
  const row=(r,k)=>{const w=r.g?r.g:who.length>1?(sg(r.v.f)>=sg(r.v.i)?'f':'i'):who[0],z=w==='f'?'i':'f',o=r.own&&r.own[w],short=v=>cur(v).replace(/₹| Cr/g,''),opp=sg(r.v[z])<=0&&Math.abs(r.v[z])>=50;      // the other group's side always shows: one may sell what the other buys
    const pct=o?`${ab[w]} own${phone?'':'ed'} ${phone?`${(o.a*100).toFixed(1)}`:pc(o.a)} → ${pc(o.b)}`:'',did=x=>`${own?'own':r.v[x]>=0?'bought':'sold'} ${cur(r.v[x])}`;
    const vs=out?(r.v[z]?`${ab[z]} ${did(z)}`:''):!stk||(who.length<2&&!opp)?'':who.length<2?`But ${z==='f'?'foreign investors':'Indian institutions'} ${did(z)}`:phone?['f','i'].map(x=>`${ab[x]} ${own?'':r.v[x]>=0?'+':'−'}${short(r.v[x])}`).join(', '):`${ab.f} ${did('f')}, ${ab.i} ${did('i')}`,sub=big&&!phone?[vs,pct].filter(Boolean).join(' · '):vs||pct;
    const inner=`<span class="mm-n"><b>${esc(r.n)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span><span class="mm-v">${cur(r.t)}</span>`;
    return r.s?`<a class="mm-r to-${w}" data-r="${k}" style="height:${rh.toFixed(1)}px" href="#/s/${encodeURIComponent(r.k)}" title="${esc([r.full,pct].filter(Boolean).join(' · '))}">${inner}</a>`:`<div class="mm-r to-${w}" data-r="${k}" style="height:${rh.toFixed(1)}px">${inner}</div>`};
  const seg=(id,cur,o,lab)=>`<div class="seg" role="group" aria-label="${lab}">${o.map(([k,l])=>`<button data-mm="${id}" data-k="${k}" class="${k===cur?'on':''}" aria-pressed="${k===cur}">${l}</button>`).join('')}</div>`;
  const net=w=>src.reduce((a,r)=>a+r.v[w],0),nt=(n,v,what='')=>own?`${n} own <b>${cur(v)}</b>${what}.`:`${n} ${v>=0?'bought':'sold'} <b>${cur(v)}</b> more${what} than they ${v>=0?'sold':'bought'}.`,cap=x=>x[0].toUpperCase()+x.slice(1);
  const two0=MM.who==='both',late=out&&!own&&G.i&&G.i.net==null,wait='Indian mutual funds publish their lists once a month. What they bought and sold outside India shows here after their next monthly report. Tap Own to see what they hold.';
  const tot=out?[G.f&&MM.who!=='i'&&nt('Foreign investors, mostly American firms,',own?G.f.own:G.f.net,' of US shares'),G.i&&MM.who!=='f'&&!late&&nt('Indian mutual funds',own?G.i.own:G.i.net,own?' of shares outside India':' of large US shares'),late&&two0&&wait].filter(Boolean).join(' '):`${stk?`Across ${own?'':'all '}${Q.n} companies`:'Across all sectors'}: ${nt('foreign investors',net('f'))}${stk?' '+nt('Indian institutions',net('i')):''}`;
  el.classList.toggle('mm-full',!!big);
  el.innerHTML=`<div class="row mm-top"><div><h2 style="margin:0">${out?(own?'Which stocks outside India they own, latest lists':late&&MM.who==='i'?'Indian mutual funds outside India: what they bought and sold is not known yet':late||MM.who==='f'?`Which US stocks foreign investors ${inn?'bought':'sold'}, ${span('f')}`:`Which stocks outside India they ${inn?'bought':'sold'}, latest lists`):stk?`Which Indian stocks they ${own?'own':inn?'bought':'sold'}${when?', '+esc(when):''}`:`Which sectors foreign investors ${inn?'bought':'sold'}, ${esc(when)}`}</h2><p class="mm-t">${tot}</p><p class="sub mm-s">${out?'These are the latest lists there are. The US list comes out every three months, the Indian funds\' list every month.':stk?'This is the latest list there is. Companies report their owners only every three months, so it does not show yesterday\'s buying.':'Reported twice a month, so it does not show yesterday\'s buying.'}</p></div><button class="mm-bigb" data-mm="big" data-k="${big?'':'1'}">${big?'Close':'Big screen'}</button></div>
    <div class="mm-c">${hasIn&&J.abroad?seg('mkt',MM.mkt,[['IN','Indian stocks'],['OUT','Outside India']],'Indian stocks or stocks outside India'):''}${Q&&P.length?seg('tab',MM.tab,[['stocks','Stocks'],['sectors','Sectors']],'Stocks or sectors'):''}${seg('side',MM.side,[...(stk?[['own','Own']]:[]),['in','Bought'],['out','Sold']],'What they own, bought or sold')}${stk?seg('who',MM.who,[['both','Both'],['f','Foreign (FII)'],['i','Indian (DII)']],'Whose money'):P.length>1?`<select id="mmper" aria-label="Which two weeks">${[...P].reverse().map(p=>`<option value="${p.end}" ${p===per?'selected':''}>${esc(p.label)}</option>`).join('')}</select>`:''}</div>
    ${rows.length&&who.length>1?`<p class="sub mm-w">${out?(L.length>1?'The two groups are very different in size, so each has its own list and its own line thickness.':''):`The number on the right is both groups together: ${own?'what they own':`what they ${inn?'bought less what they sold':'sold less what they bought'}`}.`}</p>`:''}
    ${rows.length?`<div class="mm-key">${L.map(l=>`<div><span class="fr-n"><i class="fr-k fr-${l.w}"></i>${NM[l.w]}</span><b>${cur(l.t)}</b><span class="sub">${out?`${l.w==='f'?'US shares only. In':'In'} these ${rows.filter(r=>r.g===l.w).length} stocks, ${span(l.w)}`:`${own?'in':inn?'into':'out of'} these ${rows.length} ${stk?'stocks':'sectors'} only`}</span></div>`).join('')}</div><div class="mm" style="--h:${H.toFixed(0)}px"><div class="mm-l">${L.map(l=>`<i class="mm-d fr-${l.w}" style="top:${l.y.toFixed(0)}px"></i><div style="top:${l.y.toFixed(0)}px"><span class="fr-n"><i class="fr-k fr-${l.w}"></i>${NM[l.w]}</span><b>${cur(l.t)}</b><span class="sub">${out?`${l.w==='f'?'US shares only. In':'In'} these ${rows.filter(r=>r.g===l.w).length} stocks, ${span(l.w)}`:`${own?'in':inn?'into':'out of'} these ${rows.length} ${stk?'stocks':'sectors'} only`}</span></div>`).join('')}</div>
      <svg viewBox="0 0 100 ${H.toFixed(1)}" preserveAspectRatio="none" aria-hidden="true" class="${inn?'':'back'}">${st.html}${lines.join('')}</svg><div class="mm-list">${rows.map(row).join('')}</div></div>`:`<div class="empty">${late&&MM.who==='i'?wait:'Nothing in this group for this period.'}</div>`}
    <p class="note">${out?`${G.f?`<b>Foreign investors:</b> US shares only, from the reports that investors holding over $100 million of US shares send to the US regulator (SEC). Counts ${G.f.investors.toLocaleString('en-IN')} investors who reported in both quarters and ${G.f.n} large US companies; ${G.f.left_out.toLocaleString('en-IN')} investors are left out, such as those whose latest report is not public yet. Most are American firms, and not all of them buy in India. No such list exists for other countries. `:''}${G.i?`<b>Indian mutual funds:</b> foreign shares inside ${G.i.funds} funds, from the lists they publish each month. Funds that only buy a foreign fund, and insurers and pension funds, are not in it. Bought and sold counts only their large US shares, where we have prices. `:''}Dollar amounts are changed to rupees. What was bought or sold is our estimate, from the change in what they own.`:stk?`Nobody publishes which stocks they buy each day. This compares the last two reports of ${Q.n===Q.of?'the':Q.n+' of the'} ${Q.of} largest companies. Amounts are our estimates: ${own?'the shares they own × the price at the end of that month':'the change in shares they own × the average price in those months'}. A merger or a new share issue can also change them. "Indian institutions" are mutual funds, insurers, pension funds and banks.`:`From NSDL, which reports foreign investors' money by sector twice a month. It includes shares bought in IPOs and large private sales. The same split is not published for Indian institutions.`} This shows what they did, not what to buy.</p>`;
  const again=()=>whereMap(el,big);
  el.querySelectorAll('[data-mm]').forEach(b=>b.onclick=()=>{const k=b.dataset.mm,v=b.dataset.k;if(k==='big')return v?mmOpen():mmClose();if(k==='mkt'&&v!==MM.mkt){if(v==='OUT')MM.was=[MM.tab,MM.side];else if(MM.was)[MM.tab,MM.side]=MM.was}MM[k]=v;if(k==='mkt'&&v==='OUT'&&J.abroad.dii&&J.abroad.dii.net==null)MM.side='own';again().then(()=>{const q=el.querySelector(`[data-mm="${k}"][data-k="${v}"]`);if(q)q.focus({preventScroll:true})})});
  const s=el.querySelector('#mmper');if(s)s.onchange=()=>{MM.per=s.value;again().then(()=>{const q=el.querySelector('#mmper');if(q)q.focus({preventScroll:true})})};
  const box=el.querySelector('.mm');if(box){const hot=e=>{const q=e.target.closest&&e.target.closest('[data-r]'),k=q?q.dataset.r:null;box.classList.toggle('hot',k!=null);box.querySelectorAll('[data-r]').forEach(x=>x.classList.toggle('on',x.dataset.r===k))};box.onpointerover=hot;box.addEventListener('focusin',hot);box.onpointerleave=()=>box.classList.remove('hot');box.addEventListener('focusout',()=>box.classList.remove('hot'))}
  if(big)el.querySelectorAll('a.mm-r').forEach(a=>a.addEventListener('click',mmClose))}
const usName=n=>String(n).replace(/(?<!&),? (Inc\.?|Corp\.?|Corporation|Company|Co\.|plc|Limited|Ltd\.?)(?= |$)/g,'').replace(/ \(The\)$/,'').replace(/^(\w+) \((\w+)\)$/,'$2 $1').trim();
const display1=r=>String(r.n||r.s).replace(/ (Limited|Ltd\.?)$/i,'');
function mmOpen(){let o=$('#mmo');if(!o){o=document.createElement('div');o.id='mmo';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Where the money went, big screen');document.body.append(o)}
  o.innerHTML='<section class="panel"></section>';document.documentElement.style.overflow='hidden';whereMap(o.firstChild,true).then(()=>{const b=o.querySelector('.mm-bigb');if(b)b.focus()});
  if(o.requestFullscreen)o.requestFullscreen().catch(()=>{});
  document.addEventListener('keydown',mmKey);
  window.addEventListener('resize',mmSize);document.addEventListener('fullscreenchange',mmFs)}
// on the document, so that they still work when a redraw has dropped the focus
const mmKey=e=>{const o=$('#mmo');if(!o)return;if(e.key==='Escape')return mmClose();if(e.key!=='Tab')return;const F=[...o.querySelectorAll('a,button,select')],a=F[0],z=F[F.length-1],at=document.activeElement;if(!a)return;
  if(!o.contains(at)||(!e.shiftKey&&at===z)){e.preventDefault();a.focus()}else if(e.shiftKey&&at===a){e.preventDefault();z.focus()}};
let MMT;const mmSize=()=>{clearTimeout(MMT);MMT=setTimeout(()=>{const o=$('#mmo');if(o&&o.firstChild)whereMap(o.firstChild,true)},150)},mmFs=()=>{if(!document.fullscreenElement)mmClose();else mmSize()};
function mmClose(leaving){const o=$('#mmo');if(!o)return;document.removeEventListener('keydown',mmKey);window.removeEventListener('resize',mmSize);document.removeEventListener('fullscreenchange',mmFs);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});o.remove();document.documentElement.style.overflow='';const m=$('#flmap');if(m&&leaving!==true)whereMap(m,false).then(()=>{const b=m.querySelector('.mm-bigb');if(b)b.focus({preventScroll:true})})}
async function flowsView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading investor money…</div>';
  let J;try{J=await api('/api/flows')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const D=J.days||[];if(!D.length){m.innerHTML=`<header><div class="eyebrow">Investor money</div><h1>Nothing recorded yet</h1><p class="sub">Foreign and Indian institutions' figures appear after the next Indian market close.</p></header>`;return}
  const dd=(x,y)=>new Date(x+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',...(y?{year:'numeric'}:{})}),last=D[D.length-1].d,G=(J.gaps||[]);
  if(!/^(1|5|20|all)$/.test(FLX.pick)&&!D.some(x=>x.d===FLX.pick))FLX.pick='1';
  const picks=[['1','Latest'],['5','5 days'],['20','20 days'],['all','Since '+dd(D[0].d)]].filter(([k])=>k==='all'?D.length>1&&D.length!==20&&D.length!==5:+k<=D.length);
  const sg=v=>v==null?'–':(v>0?'+':v<0?'−':'')+cr(v);
  m.innerHTML=`<header><div class="eyebrow">Investor money · India · to ${esc(dd(last,true))}</div><h1 id="flh"></h1><p class="sub" id="flp" role="status"></p>
    <div class="seg" id="flpick" role="group" aria-label="Days to add up">${picks.map(([k,l])=>`<button data-k="${k}">${esc(l)}</button>`).join('')}</div></header>
  <section class="panel" id="flriver"></section>
  <section class="panel" id="flmap"></section>
  <section class="panel"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><h2 style="margin:0">Day by day</h2><div class="seg" id="flview" role="group" aria-label="Chart type"><button data-k="run">Running total</button><button data-k="day">Each day</button></div></div>
    <div class="fllg"><span><i class="fr-k fr-f"></i>Foreign investors</span><span><i class="fr-k fr-i"></i>Indian institutions</span><span class="sub" id="fllgt"></span><button id="flplay" hidden>▶ Play</button></div>
    <div class="flbar"><button class="flst" id="flprev" aria-label="Previous day">‹</button><div class="flread" id="flread" aria-live="polite" aria-atomic="true"></div><button class="flst" id="flnext" aria-label="Next day">›</button><button id="flshow">Show this day in the picture</button></div><div id="flc"></div><p class="note" id="flcn"></p></section>
  ${D.length>1?`<section class="panel"><h2>What stands out</h2><div class="tiles">${flowFacts(D,G).map(([b,t])=>`<div class="tile"><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('')}</div>
    <p class="note">From the ${D.length} days ZOSH has saved since ${esc(dd(D[0].d,true))}. They describe what happened, not what comes next: buying can follow a rise as easily as cause it.</p></section>`:''}
  <section class="panel"><details><summary>Every day in a table</summary><div class="tw" style="margin-top:10px"><table><thead><tr><th class="l">Date</th><th>Foreign investors</th><th>Indian institutions</th><th>NIFTY 50</th></tr></thead><tbody>${[...D].reverse().map(x=>`<tr><td class="l">${esc(dd(x.d,true))}</td><td>${sg(x.f.net)}</td><td>${sg(x.i.net)}</td><td class="${cls(x.nifty)}">${x.nifty==null?'–':pct(x.nifty,2)}</td></tr>`).join('')}</tbody></table></div></details></section>`;
  whereMap($('#flmap'),false);
  const river=()=>{const {S,f,i}=flowSum(D,FLX.pick),one=S.length===1,mx=Math.max(f.buy||0,f.sell||0,i.buy||0,i.sell||0);
    $('#flh').textContent=(q=>`${one?'On '+dd(S[0].d):`Over ${S.length} trading days`}, ${q[0].toLowerCase()+q.slice(1)}`)(flowSay(f.net,i.net));
    $('#flp').textContent=`${one?'On '+dd(S[0].d,true):`Over ${S.length} trading days, ${dd(S[0].d)} to ${dd(S[S.length-1].d,true)}${(q=>q.length?` (${q.map(x=>dd(x)).slice(0,3).join(', ')}${q.length>3?' and more':''} not saved)`:'')(G.filter(q=>q>S[0].d&&q<S[S.length-1].d))}`}: foreign investors ${f.net>=0?'bought':'sold'} ${cr(f.net)} more than they ${f.net>=0?'sold':'bought'}; Indian institutions ${i.net>=0?'bought':'sold'} ${cr(i.net)} more.${one&&S[0].nifty!=null?` NIFTY 50 moved ${pct(S[0].nifty,2)}.`:''}`;
    const row=(k,n,g)=>`<div class="flbs"><span><i class="fr-k fr-${k}"></i>${n}</span>${[['Bought',g.buy],['Sold',g.sell]].map(([t,v])=>`<div><span class="sub">${t}</span><span class="tr"><i class="fr-${k}${t==='Sold'?' sold':''}" style="width:${(v/mx*100).toFixed(1)}%"></i></span><b>${cr(v)}</b></div>`).join('')}</div>`;
    $('#flriver').innerHTML=`<h2>Who put money in, who took it out</h2>${flowRiver(f.net,i.net)}${f.buy!=null&&i.buy!=null&&mx?`<h3>Everything they bought and sold</h3><div class="flbsg">${row('f','Foreign investors',f)}${row('i','Indian institutions',i)}</div>`:''}<p class="note">${FLOWNOTE}</p>`;
    const day=/^\d{4}-/.test(FLX.pick),pk=$('#flpick');let c=pk.querySelector('.day');if(day){if(!c){c=document.createElement('button');c.className='day';pk.append(c)}c.dataset.k=FLX.pick;c.textContent=dd(FLX.pick);c.onclick=()=>{}}else if(c)c.remove();
    m.querySelectorAll('#flpick button').forEach(b=>{const on=b.dataset.k===FLX.pick;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})};
  let cur=0,X=[],S0=[0,0],stop=null,seen=false,io=null;
  const read=k=>{const d=X[k];if(!d)return;cur=k;$('#flprev').disabled=!k;$('#flnext').disabled=k===X.length-1;$('#flshow').disabled=!!d.gap;const s=$('#flsvg'),bw=(s.width.baseVal.value-52-FL_R(FLX.view,s.width.baseVal.value))/X.length;$('#flhl').setAttribute('x',52+bw*k);
    let [a,b]=FLX.view==='run'?S0:[0,0];if(FLX.view==='run')X.slice(0,k+1).forEach(q=>{if(!q.gap){a+=q.f.net;b+=q.i.net}});else if(!d.gap){a=d.f.net;b=d.i.net}
    $('#flread').innerHTML=d.gap?`<b>${esc(dd(d.d,true))}</b><span>Not saved</span>`:`<b>${esc(dd(d.d,true))}</b><span>${FLX.view==='run'?`Total since ${esc(dd(D[0].d))}: `:''}Foreign ${sg(a)}</span><span>Indian institutions ${sg(b)}</span>${d.nifty==null?'':`<span>NIFTY 50 <span class="${cls(d.nifty)}">${pct(d.nifty,2)}</span></span>`}`};
  const chart=()=>{const box=$('#flc');if(!box)return;if(stop){stop();stop=null}if(io){io.disconnect();io=null}const W=Math.max(280,Math.round(box.clientWidth||640));
    const all=[...D,...G.map(d=>({d,gap:true}))].sort((a,b)=>a.d<b.d?-1:1),mr=FL_R(FLX.view,W),mx=Math.min(120,Math.floor((W-52-mr)/(FLX.view==='run'?4:9))),cut=all.slice(0,-mx).filter(q=>!q.gap);X=all.slice(-mx);S0=[cut.reduce((t,q)=>t+q.f.net,0),cut.reduce((t,q)=>t+q.i.net,0)];
    box.innerHTML=flowChart(X,FLX.view,W,S0);
    const g=X.filter(d=>d.gap).length;$('#flcn').textContent=`${g?`Grey: we have no figures for ${g>1?'these days':'this day'}, so the totals leave ${g>1?'them':'it'} out. `:''}${cut.length?`Showing the last ${X.length} trading days; the table has all of them.`:''}`;
    m.querySelectorAll('#flview button').forEach(b=>{const on=b.dataset.k===FLX.view;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    const run=FLX.view==='run';$('#fllgt').textContent=run?`Total since ${dd(D[0].d)}, in ₹ crore. Above zero means they put in more than they took out.`:'₹ crore · above the line: money in, below: money out';
    const s=$('#flsvg');if(!s||!s.getBoundingClientRect)return;
    const pb=$('#flplay'),pts=run?flowChart.pts:[];pb.hidden=!run||pts.length<3||calm();
    const live=v=>$('#flread')&&$('#flread').setAttribute('aria-live',v),play=()=>{seen=true;const was=cur;live('off');pb.textContent='Skip to the end';stop=racePlay(s,pts,W,()=>{stop=null;pb.textContent='▶ Play again';if($('#flread')&&s.isConnected)read(was);live('polite')},k=>{if(k!==cur)read(k)})};pb.onclick=()=>stop?stop():play();
    if(!pb.hidden&&!seen&&typeof IntersectionObserver!=='undefined'){raceAt(s,pts,W,0);      // waits at the first day, so nothing flashes when it starts
      io=new IntersectionObserver(e=>{if(!s.isConnected)return io&&io.disconnect();if(e[0].isIntersecting){io.disconnect();io=null;if(!seen)play()}},{threshold:.35});io.observe(s)}
    const at=e=>{const q=s.getBoundingClientRect();return Math.max(0,Math.min(X.length-1,Math.floor((e.clientX-q.left-52)/((q.width-52-mr)/X.length))))};
    s.onpointermove=e=>{if(e.pointerType==='mouse'&&!stop)read(at(e))};s.onclick=e=>{if(stop)stop();read(at(e))};
    $('#flprev').onclick=()=>{if(stop)stop();read(Math.max(0,cur-1))};$('#flnext').onclick=()=>{if(stop)stop();read(Math.min(X.length-1,cur+1))};
    $('#flshow').onclick=()=>{if(X[cur]&&!X[cur].gap){FLX.pick=X[cur].d===last?'1':X[cur].d;river();$('#flh').scrollIntoView({block:'center'})}};
    read(Math.max(0,X.findIndex(d=>d.d===(/^\d{4}-/.test(FLX.pick)?FLX.pick:last))))};
  river();chart();
  m.querySelectorAll('#flpick button').forEach(b=>b.onclick=()=>{FLX.pick=b.dataset.k;river()});
  m.querySelectorAll('#flview button').forEach(b=>b.onclick=()=>{FLX.view=b.dataset.k;chart()});
  if(typeof ResizeObserver!=='undefined'){let w=$('#flc').clientWidth;const ro=new ResizeObserver(()=>{const b=$('#flc');if(!b){ro.disconnect();return}if(b.clientWidth!==w){w=b.clientWidth;chart()}});ro.observe($('#flc'))}}

// ---------- Results reactions ----------
const RXF={m:'all',big:false,q:'',mine:true};
async function reactionsView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading results reactions…</div>';
  let d;try{d=await api('/api/reactions')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const R=d.recent||[],A=d.ahead||[],dd=x=>new Date(x+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'});
  let hold=[];try{hold=STATIC?(meLoad().holdings||[]).filter(h=>+h.qty>0).map(h=>h.ticker):((await api('/api/me/holdings')).holdings||[]).map(h=>h.ticker)}catch(e){}
  const MINE=new Set([...hold,...myWatch()]),hasMine=[...R,...A].some(r=>MINE.has(r.symbol));
  const tag=r=>MINE.has(r.symbol)?' <span class="yours">yours</span>':'';
  const hit=r=>{const q=RXF.q.trim().toLowerCase();return !q||[r.display,r.symbol,r.name,r.sector].some(v=>v&&String(v).toLowerCase().includes(q))};
  const first=a=>RXF.mine&&hasMine?[...a.filter(r=>MINE.has(r.symbol)),...a.filter(r=>!MINE.has(r.symbol))]:a;
  const draw=()=>{const rows=first(R.filter(r=>(RXF.m==='all'||r.market===RXF.m)&&(!RXF.big||r.bigger)&&hit(r))),ah=first(A.filter(r=>(RXF.m==='all'||r.market===RXF.m)&&hit(r)));
    const j=rows.filter(r=>r.bigger!=null),my=rows.filter(r=>MINE.has(r.symbol)).length;
    $('#rxb').innerHTML=`<div class="tiles"><div class="tile"><b>${rows.length}</b><span>${RXF.q.trim()?'matching companies reported':'companies reported in the last five weeks'}</span></div><div class="tile"><b class="up">${rows.filter(r=>r.move>0).length}</b><span>rose after their results</span></div>
      <div class="tile"><b>${j.filter(r=>r.bigger).length} of ${j.length}</b><span>moved more than their usual results-day move</span></div>${hasMine?`<div class="tile"><b>${my}</b><span>of your stocks among them</span></div>`:''}</div>
    ${rows.length?`<div class="tw"><table><thead><tr><th class="l">Results</th><th class="l">Company</th><th>Move after</th><th>Usual move</th><th class="l">Size against usual</th><th>Rose before</th><th class="l">Earlier results</th></tr></thead><tbody>
      ${rows.map(r=>`<tr class="click" onclick="${link(r.symbol)}"><td class="l">${esc(dd(r.date))}</td><td class="l"><b>${esc(r.display)}</b>${tag(r)}<div class="sub">${esc(r.sector||r.name||'')}</div></td>
        <td class="${cls(r.move)}"><b>${pct(r.move,1)}</b></td><td>${r.typical?'±'+(r.typical*100).toFixed(1)+'%':'–'}</td>
        <td class="l">${r.ratio!=null?`<span class="ratio" title="${r.ratio.toFixed(1)} times its usual"><i class="${r.bigger?'big':''}" style="width:${Math.min(100,r.ratio*50).toFixed(0)}%"></i></span> <span class="sub">${r.ratio.toFixed(1)}×</span>`:'<span class="sub">too few earlier results</span>'}</td>
        <td>${r.past_up!=null?pct(r.past_up,0,false):'–'}</td><td class="l sub" style="white-space:nowrap">${(r.history||[]).slice(-6).map(h=>`<span class="${cls(h[1])}">${pct(h[1],0)}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No results match.</div>'}
    ${ah.length?`<h2 style="margin:18px 0 8px">Coming up in the next two weeks</h2><div class="tw"><table><thead><tr><th class="l">Date</th><th class="l">Company</th><th>Usual move</th><th>Rose after</th></tr></thead><tbody>
      ${ah.map(r=>`<tr class="click" onclick="${link(r.symbol)}"><td class="l">${esc(dd(r.date))}</td><td class="l"><b>${esc(r.display)}</b>${tag(r)} <span class="sub">${esc(r.name||'')}</span></td><td>${r.typical?'±'+(r.typical*100).toFixed(1)+'%':'–'}</td><td>${r.past_up!=null?pct(r.past_up,0,false)+' <span class="sub">of '+r.n_past+'</span>':'–'}</td></tr>`).join('')}</tbody></table></div>`:''}`;
    document.querySelectorAll('#rxm button').forEach(b=>{b.classList.toggle('on',b.dataset.m===RXF.m);b.onclick=()=>{RXF.m=b.dataset.m;draw()}});
    const bg=$('#rxbig');bg.classList.toggle('on',RXF.big);bg.setAttribute('aria-pressed',RXF.big);bg.onclick=()=>{RXF.big=!RXF.big;draw()};
    const mf=$('#rxmine');if(mf){mf.classList.toggle('on',RXF.mine);mf.setAttribute('aria-pressed',RXF.mine);mf.onclick=()=>{RXF.mine=!RXF.mine;draw()}}};
  m.innerHTML=`<header><div class="eyebrow">Results reactions</div><h1>How stocks moved after their results</h1>
    <p class="sub">The move from the close before results day to the close of the next session, beside the same company's average move over its last 12 results. It shows how big a surprise the market took it as; it does not say what happens next.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><div class="seg" id="rxm">${[['all','All'],['IN','India'],['US','US'],['CA','Canada']].map(([k,l])=>`<button data-m="${k}">${l}</button>`).join('')}</div><button id="rxbig" class="ghost" aria-pressed="false">Bigger than usual only</button>${hasMine?'<button id="rxmine" class="ghost" aria-pressed="true">Your stocks first</button>':''}
    <input id="rxq" type="search" placeholder="Search company, symbol or sector" aria-label="Search results reactions" value="${esc(RXF.q)}" autocomplete="off" style="flex:1;min-width:200px;max-width:340px"></div></header>
  <section class="panel" id="rxb"></section>
  <p class="note">Results often come out during or after market hours, so the two-day window holds the reaction. "Usual" needs at least 3 earlier results. Dates come from the exchange (India) and Yahoo (US).</p>`;
  let qt;$('#rxq').oninput=e=>{clearTimeout(qt);qt=setTimeout(()=>{RXF.q=e.target.value;draw()},120)};
  draw()}

// what the last briefing said, beside what then happened
function pmReview(R,d){const I=R.index||{},O=R.open,L=R.lead,N=R.news||[],K=R.carry||[],S=R.results||[],C=R.record||{},sc=R.score||{};
  const day=new Date(R.session+'T00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'});
  const mark=v=>v==null?'<span class="na">–</span>':v?'<span class="ok">✓ matched</span>':'<span class="no">✗ did not</span>';
  const cards=[];
  if(O)cards.push(`<div class="rv"><span class="k">Opening estimate</span><span class="said">Said about ${num(O.expected,0)} (${pct(O.said_gap,2)}), range ${num(O.lo,0)}–${num(O.hi,0)}</span>
    <span class="got">Opened ${num(O.actual,0)} <span class="${cls(O.real_gap)}">${pct(O.real_gap,2)}</span></span>${O.inside?'<span class="ok">✓ inside the range</span>':`<span class="no">✗ outside, off by ${pct(Math.abs(O.miss),2,false)}</span>`}</div>`);
  if(L){const lean=L.closed_up-L.usual,clear=Math.abs(lean)>=0.06,up=I.day>0;
    cards.push(`<div class="rv"><span class="k">The ${esc(R.home||d.home)}'s day</span><span class="said">After ${L.n} nights like it, closed higher ${pct(L.closed_up,0,false)} of the time (${pct(L.usual,0,false)} on an ordinary day)</span>
    <span class="got">Closed <span class="${cls(I.day)}">${pct(I.day,2)}</span></span>${clear?((lean>0)===up?'<span class="ok">✓ went the way history leaned</span>':'<span class="no">✗ against the way history leaned</span>'):'<span class="na">history had no clear lean</span>'}</div>`)}
  else cards.push(`<div class="rv"><span class="k">The ${esc(R.home||d.home)}'s day</span><span class="said">Opened ${pct(I.gap,2)}, then ${pct(I.after_open,2)} from open to close</span><span class="got">Closed <span class="${cls(I.day)}">${pct(I.day,2)}</span></span></div>`);
  if(sc.news_n)cards.push(`<div class="rv"><span class="k">Headlines</span><span class="said">${sc.news_n} stock${sc.news_n>1?'s':''} had news that read positive or negative</span>
    <span class="got">${sc.news_right} of ${sc.news_n} moved the way the headline read</span><span class="na">${pct(sc.news_right/sc.news_n,0,false)} · chance alone is about half</span></div>`);
  if(sc.carry_n)cards.push(`<div class="rv"><span class="k">Big movers</span><span class="said">${sc.carry_n} stock${sc.carry_n>1?'s':''} had moved far more than usual the session before</span>
    <span class="got">${sc.carry_kept} of ${sc.carry_n} kept going the same way</span></div>`);
  const shown=N.slice(0,10);
  return `<section class="panel" id="pm-last"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0">How the last briefing turned out</h2>
    <span class="sub">What the briefing for ${esc(day)} said, checked against that session's prices</span></div></div>
    <div class="rvc">${cards.join('')}</div>
    ${N.length?`<div class="tw"><table><thead><tr><th class="l">Stock</th><th class="l">The headline</th><th class="l">Read</th><th>Opened</th><th>Day</th><th class="l">Matched?</th></tr></thead><tbody>
      ${shown.map(r=>`<tr class="click" onclick="${link(r.symbol)}"><td class="l"><b>${esc(r.display)}</b>${r.n>1?`<div class="sub">${r.n} headlines</div>`:''}</td><td class="l" style="white-space:normal;max-width:46ch">${esc(r.title)}</td>
        <td class="l">${r.read==='positive'?'<span class="up">▲ positive</span>':r.read==='negative'?'<span class="down">▼ negative</span>':`<span class="sub">${esc(r.read)}</span>`}</td>
        <td class="${cls(r.gap)}">${pct(r.gap,1)}</td><td class="${cls(r.day)}"><b>${pct(r.day,1)}</b></td><td class="l">${mark(r.as_read)}</td></tr>`).join('')}</tbody></table></div>
      ${N.length>shown.length?`<details><summary class="sub" style="cursor:pointer">${N.length-shown.length} more stock${N.length-shown.length>1?'s':''} with news</summary><div class="tw"><table><tbody>${N.slice(10).map(r=>`<tr class="click" onclick="${link(r.symbol)}"><td class="l"><b>${esc(r.display)}</b></td><td class="l" style="white-space:normal">${esc(r.title)}</td><td class="l sub">${esc(r.read)}</td><td class="${cls(r.day)}">${pct(r.day,1)}</td><td class="l">${mark(r.as_read)}</td></tr>`).join('')}</tbody></table></div></details>`:''}`:''}
    ${K.length||S.length?`<div class="row" style="gap:8px;flex-wrap:wrap">${K.map(c=>`<span class="pill">${esc(c.display)}: ${pct(c.last_move,1)} then <span class="${cls(c.day)}">${pct(c.day,1)}</span> ${c.kept_going?'· kept going':'· turned'}</span>`).join('')}
      ${S.map(c=>`<span class="pill">Results · ${esc(c.display)} <span class="${cls(c.day)}">${pct(c.day,1)}</span>${c.typical!=null?` · ${c.bigger?'bigger':'smaller'} than its usual ±${(c.typical*100).toFixed(1)}%`:''}</span>`).join('')}</div>`:''}
    ${C.sessions>1?`<div class="rvrec"><span>Over the last <b>${C.sessions}</b> briefings checked (since ${esc(C.first)}):</span>
      ${C.open_n?`<span>opened inside the range <b>${C.open_inside} of ${C.open_n}</b></span>`:''}${C.open_dir_n?`<span>direction of the open right <b>${C.open_dir_right} of ${C.open_dir_n}</b></span>`:''}
      ${C.news_n?`<span>headlines moved as read <b>${pct(C.news_right/C.news_n,0,false)}</b> of ${C.news_n}</span>`:''}${C.carry_n?`<span>big movers kept going <b>${C.carry_kept} of ${C.carry_n}</b></span>`:''}</div>`:''}
    ${STATIC?'<p class="note">A record of past briefings, not advice to buy or sell.</p>':`<p class="note">A headline "matched" if the stock closed the session up after one that read positive, or down after one that read negative. About half would match by chance alone, so only a long record says anything. Read from the headline's wording only; nothing here was advice to buy or sell.</p>`}</section>`}
const pmAgo=g=>{const t=Date.parse(String(g).replace(' UTC','Z').replace(' ','T'));if(isNaN(t))return null;const h=(Date.now()-t)/36e5;return h<1?Math.max(1,Math.round(h*60))+' min ago':h<48?Math.round(h)+' h ago':Math.round(h/24)+' days ago'};
let PMF='all';
async function premarketView(refresh){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>'+(refresh?'Gathering overnight news (about a minute)…':'Loading the briefing…')+'</div>';
  let d;try{d=await api('/api/premarket?market='+PREM+(refresh?'&refresh=1':''))}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const seg=`<div class="seg" id="pmm">${[['IN','India open'],['US','US open']].map(([k,l])=>`<button data-m="${k}" class="${PREM===k?'on':''}">${l}</button>`).join('')}</div>`;
  const fresh=STATIC?'':'<button id="pmr" class="ghost">Refresh now</button>';
  const wire=()=>{document.querySelectorAll('#pmm button').forEach(b=>b.onclick=()=>{PREM=b.dataset.m;PREMALL=false;PMF='all';premarketView()});const r=$('#pmr');if(r)r.onclick=()=>premarketView(true)};
  if(!d.generated){m.innerHTML=`<header><div class="eyebrow">Before the open</div><h1>No briefing yet</h1><p class="sub">It is put together shortly before each market opens.</p><div class="row" style="gap:10px">${seg}${fresh}</div></header>`;wire();return}
  const L=d.lead,C=d.cues||[],N=d.news||[],S=d.scheduled||[],K=d.carry||[],G=d.log||{},E=d.coming||[],o=d.open,wl=new Set(typeof myWatch==='function'?myWatch():[]);
  const today=new Date().toISOString().slice(0,10),old=d.session<today,ago=pmAgo(d.generated);
  const day=new Date(d.session+'T00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'});
  const hasFlows=(d.flows||[]).length||(d.deals||[]).length;
  const lc=!o&&C[0]&&C[0].move!=null?C[0]:null,short=pmShort(d,!!(o||lc));
  const RV=d.review;
  const nav=[RV&&['pm-last','Last briefing, checked'],o&&['pm-open','Opening estimate'],L&&['pm-lead','After nights like this'],['pm-cues','Overnight',C.length],hasFlows&&['pm-money','Big money'],S.length&&['pm-res','Results today',S.length],E.length&&['pm-cal','Board meetings',E.length],['pm-news','News',N.length],K.length&&['pm-big','Big moves',K.length],!STATIC&&['pm-rec','News record']].filter(Boolean);
  // news, as cards that can be filtered
  const tag=e=>{const t=[];if(e.news.some(x=>x.impact==='high'))t.push('high');if(e.news.some(x=>x.direction==='positive'))t.push('pos');if(e.news.some(x=>x.direction==='negative'))t.push('neg');if(wl.has(e.symbol))t.push('wl');return t};
  const cnt=k=>N.filter(e=>tag(e).includes(k)).length;
  const hist=x=>{const h=x.history;return h&&h.enough?`<div class="foot">Of ${h.n} similar items, the stock closed higher that day <b>${pct(h.closed_up,0,false)}</b> of the time · typical move ${pct(h.median_day)}</div>`:''};
  const card=e=>`<article class="ncard${tag(e).includes('high')?' hi':''}"><div class="h"><a class="sym" href="#/s/${encodeURIComponent(e.symbol)}">${esc(e.display)}</a>${e.last_move!=null?`<span class="pill ${cls(e.last_move)}">${pct(e.last_move)}</span>`:''}${wl.has(e.symbol)?'<span class="chip">watchlist</span>':''}<span class="nm" title="${esc(e.name)}">${esc(e.name)}</span></div>
    <ul>${e.news.map(x=>`<li><i class="i-${esc(x.impact)}" title="${esc(x.impact)} impact"></i><div><a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.title)}</a>
      <div class="meta"><span>${esc(x.category)}</span>${x.direction==='positive'?'<span class="up">▲ reads positive</span>':x.direction==='negative'?'<span class="down">▼ reads negative</span>':''}<span>${esc(x.source)}</span></div>${hist(x)}</div></li>`).join('')}</ul>
    ${e.last_close!=null||e.normal_move!=null?`<div class="meta">${e.last_close!=null?`closed ${esc(e.currency||'')}${num(e.last_close)}`:''}${e.normal_move!=null?`<span>normal daily swing ±${(e.normal_move*100).toFixed(1)}%</span>`:''}</div>`:''}</article>`;
  const drawNews=()=>{const box=$('#pmnl');if(!box)return;const list=PMF==='all'?N:N.filter(e=>tag(e).includes(PMF)),lim=PMF==='all'&&!PREMALL?12:list.length;
    box.innerHTML=list.length?`<div class="ngrid">${list.slice(0,lim).map(card).join('')}</div>${list.length>lim?`<div class="row" style="margin-top:4px;gap:10px"><button id="pmall" class="ghost">Show all ${list.length} stocks with news</button><span class="sub">showing the ${lim} with the most important news</span></div>`:''}`
      :`<div class="empty">${N.length?'No stocks match this filter.':'No high or medium impact news found for the index stocks since the last close.'}</div>`;
    document.querySelectorAll('#pmf button').forEach(b=>{b.classList.toggle('on',b.dataset.f===PMF);b.onclick=()=>{PMF=b.dataset.f;drawNews()}});
    const a=$('#pmall');if(a)a.onclick=()=>{PREMALL=true;drawNews()}};
  const B=o&&o.basis||{},R=o&&o.record||{};
  m.innerHTML=`<header><div class="eyebrow">Before the open · ${esc(day)}</div>
    <div class="pmtop"><h1 style="margin:0">Before the ${esc(d.home)} opens</h1><div class="row" style="gap:8px;flex-wrap:wrap">${seg}${fresh}</div></div>
    <span class="pmfresh${old?' stale':''}" title="Put together ${esc(d.generated)}"><i></i>${old?'Made for '+esc(d.session)+' · a new one comes before the next open':'Put together '+(ago||esc(d.generated))}</span>
    <p class="sub">What happened overnight, the company news since the last close, and how the index did after similar nights. Records of the past with the number of cases behind them, not a forecast or advice.</p></header>
  <section class="panel pmhero${o||lc?'':' solo'}">${o?`<div class="pmo"><span class="lbl">Estimated open</span>
      <div class="big"><b>${num(o.expected,0)}</b><span class="pill ${cls(o.gap)}">${o.gap>=0?'▲':'▼'} ${pct(o.gap,2)}</span></div>
      <div class="sub">Range <b>${num(o.lo,0)} – ${num(o.hi,0)}</b></div>${pmRange(o)}
      <div class="note" style="margin:0">${B.kind==='fitted'&&B.direction_right!=null?`Got the direction of the open right ${pct(B.direction_right,0,false)} of the time on past days it had not seen.`:'Index futures move overnight; the estimate can change before the bell.'} <a href="#pm-open">How good is it?</a></div></div>`
    :lc?`<div class="pmo"><span class="lbl">${esc(lc.name)} overnight</span><div class="big"><b class="${cls(lc.move)}">${pct(lc.move,2)}</b></div>
      <div class="sub">at <b>${num(lc.last)}</b> · as of ${esc(lc.date)}</div>
      ${L&&L.enough?`<div class="vs" style="margin-top:6px"><div><span>closed higher after nights like this</span><span class="b"><i style="width:${(L.closed_up*100).toFixed(0)}%"></i></span><span>${pct(L.closed_up,0,false)}</span></div><div><span class="sub">closed higher, any day</span><span class="b"><i class="o" style="width:${(L.usual_closed_up*100).toFixed(0)}%"></i></span><span class="sub">${pct(L.usual_closed_up,0,false)}</span></div></div>`:''}
      <div class="note" style="margin:0">Futures trade through the night and can change before the bell.</div></div>`:''}
    <div class="pms"><h2>In short</h2>${short.length?`<ul>${short.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<div class="empty">Nothing stood out overnight.</div>'}<p class="note" style="margin:auto 0 0">Facts and past counts gathered before the bell. Not a recommendation to buy or sell.</p></div></section>
  <nav class="pmnav" aria-label="Sections">${nav.map(([id,l,n])=>`<a href="#${id}" data-j="${id}">${l}${n?`<em>${n}</em>`:''}</a>`).join('')}</nav>
  ${RV?pmReview(RV,d):''}
  ${o?`<section class="panel" id="pm-open"><h2>How good is the opening estimate?</h2>
    <div class="tiles">${B.kind==='fitted'?`<div class="tile"><b>±${(B.typical_miss*100).toFixed(2)}%</b><span>typical miss when tested on ${B.tested_days.toLocaleString('en-IN')} past days the method had not seen</span></div>
      <div class="tile"><b>${B.direction_right==null?'–':pct(B.direction_right,0,false)}</b><span>got the direction of the open right, on ${(B.direction_n||0).toLocaleString('en-IN')} of those days</span></div>`
      :`<div class="tile"><b>${B.measured?'measured':'not yet measured'}</b><span>${B.measured?'the range is twice the typical miss so far':'the range is a provisional ±0.25% until 20 sessions have been checked'}</span></div>`}
      ${R.n?`<div class="tile"><b>${pct(R.inside,0,false)}</b><span>of ${R.n} live session${R.n===1?'':'s'} opened inside the range · typical miss ±${(R.typical_miss*100).toFixed(2)}%</span></div>`:''}</div>
    ${R.n?`<div class="tw"><table><thead><tr><th class="l">Session</th><th>Expected open</th><th>Actual open</th><th>Miss</th></tr></thead><tbody>${R.last.slice().reverse().map(x=>`<tr><td class="l">${esc(x.session)}</td><td>${num(x.expected,0)}</td><td>${num(x.actual,0)}</td><td class="${Math.abs(x.miss)>0.004?'down':''}">${pct(x.miss,2)}</td></tr>`).join('')}</tbody></table></div>`
     :'<p class="sub">Each estimate is written down and checked against the real open; the live record appears here from the next session.</p>'}
    <p class="note">${B.kind==='fitted'?`Worked out from how the ${esc(d.home)}'s opening move has followed the S&P 500's last move over ${B.years} years. `:'Index futures trade through the night, so their move since the last close is the estimate; it can change before the bell. '}This covers the opening price only, not where the market goes after the open.</p></section>`:''}
  ${L&&L.enough?`<section class="panel" id="pm-lead"><h2>After nights like this one</h2>
    <p style="max-width:85ch;margin:0">${esc(L.lead[0].toUpperCase()+L.lead.slice(1))} <b>${esc(L.bucket)}</b> (<span class="${cls(L.move)}">${pct(L.move,2)}</span>). On the <b>${L.n}</b> days in the last ${L.years} years that followed a move like that, the ${esc(L.home)}:</p>
    <div class="vs">${[['opened higher',L.opened_up],['rose after the open',L.rose_after_open],['closed higher',L.closed_up]].map(([l,v])=>`<div><span>${l}</span><span class="b"><i style="width:${(v*100).toFixed(0)}%"></i></span><span>${pct(v,0,false)}</span></div>`).join('')}
      <div><span class="sub">closed higher, any day</span><span class="b"><i class="o" style="width:${(L.usual_closed_up*100).toFixed(0)}%"></i></span><span class="sub">${pct(L.usual_closed_up,0,false)}</span></div></div>
    <div class="tiles"><div class="tile"><b class="${cls(L.median_gap)}">${pct(L.median_gap,2)}</b><span>typical opening move</span></div><div class="tile"><b class="${cls(L.median_after_open)}">${pct(L.median_after_open,2)}</b><span>typical move from open to close</span></div>
      <div class="tile"><b>${pct(L.worst_tenth,1)} to ${pct(L.best_tenth,1)}</b><span>the day's move, leaving out the worst and best tenth</span></div></div>
    <p class="note">${PREM==='US'?'The futures move is read some time before the open and can change by the bell. ':''}This says what usually happened, and the range shows how often it did not. One night's move explains only a small part of the next day.</p></section>`
   :L?`<section class="panel" id="pm-lead"><h2>After nights like this one</h2><div class="empty">${esc(L.lead)} ${esc(L.bucket)}; only ${L.n} such days on record, too few to say what followed.</div></section>`:''}
  <section class="panel" id="pm-cues"><h2>Overnight</h2>${C.length?`<div class="cues">${C.map(c=>`<div class="cue ${cls(c.move)}"><span class="n">${esc(c.name)}</span><div class="v"><b>${num(c.last)}</b><span class="${cls(c.move)}" style="font-weight:600">${pct(c.move,2)}</span></div><span class="d">as of ${esc(c.date)}</span></div>`).join('')}</div>`:'<div class="empty">Overnight prices were not available.</div>'}</section>
  ${hasFlows?`<section class="panel" id="pm-money"><h2>Big money in the last session</h2>${(d.flows||[]).length?flowBox(d.flows):''}
    ${(d.deals||[]).length?`<h3 style="margin:6px 0 0;font-size:.95rem">Large deals in the index stocks</h3>${dealsTable(d.deals,true)}`:''}
    <p class="note">From the exchange's daily figures. What big investors did on one day says little about the next.</p></section>`:''}
  ${S.length?`<section class="panel" id="pm-res"><h2>Results due today</h2><div class="tw"><table><thead><tr><th class="l">Stock</th><th>Past results days</th><th>Typical move that day</th>${STATIC?'':'<th>Rose</th>'}<th>Biggest fall and rise</th></tr></thead><tbody>
    ${S.map(x=>{const p=x.past||{};return `<tr class="click" onclick="${link(x.symbol)}"><td class="l"><b>${esc(x.display)}</b><div class="sub">${esc(x.name)}</div></td><td>${p.n??'–'}</td><td>${p.enough?'±'+(p.typical_size*100).toFixed(1)+'%':'–'}</td>${STATIC?'':`<td>${p.enough?pct(p.up,0,false):'–'}</td>`}<td>${p.enough?pct(p.biggest_fall,0)+' / '+pct(p.biggest_rise,0):'–'}</td></tr>`}).join('')}</tbody></table></div>
    <p class="note">The size of past results-day moves is a guide to how much is at stake.${STATIC?'':' Whether the stock rose is close to a coin toss for most companies.'}</p></section>`:''}
  ${E.length?(()=>{const mine=E.filter(e=>e.watched),rest=E.length-mine.length,dd=x=>new Date(x+'T00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
    return `<section class="panel" id="pm-cal"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>Board meetings in the next 7 days</h2><span class="sub">from the exchange's calendar</span></div>
    ${mine.length?`<div class="tw"><table><thead><tr><th class="l">Day</th><th class="l">Company</th><th class="l">To consider</th></tr></thead><tbody>${mine.map(e=>`<tr class="click" onclick="${link(e.ticker)}"><td class="l">${e.date===d.session?'<b>Today</b>':esc(dd(e.date))}</td><td class="l"><b>${esc(e.symbol)}</b><div class="sub">${esc(e.company)}</div></td><td class="l">${e.results?'<span class="chip i-high">results</span> ':''}${esc(e.purpose)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">None of the ${d.watched} stocks followed here has a board meeting announced for the next 7 days.</div>`}
    ${rest?`<details><summary class="sub" style="cursor:pointer">${rest} other compan${rest>1?'ies':'y'} on NSE</summary><div class="tw"><table><tbody>${E.filter(e=>!e.watched).map(e=>`<tr><td class="l">${esc(dd(e.date))}</td><td class="l"><b>${esc(e.symbol)}</b> <span class="sub">${esc(e.company)}</span></td><td class="l sub">${esc(e.purpose)}</td></tr>`).join('')}</tbody></table></div></details>`:''}
    <p class="note">Results meetings usually end during or after market hours, so the price reaction often comes the next session.</p></section>`})():''}
  <section class="panel" id="pm-news"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><h2>Company news since the last close</h2><span class="sub">${N.length} of ${d.watched} index stocks · since ${esc(d.news_since)}</span></div>
    ${N.length?`<div class="nfil" id="pmf" role="group" aria-label="Filter news">${[['all','All',N.length],['high','Important',cnt('high')],['pos','Reads positive',cnt('pos')],['neg','Reads negative',cnt('neg')],['wl','My watchlist',cnt('wl')]].filter(([k,,n])=>k==='all'||n).map(([k,l,n])=>`<button data-f="${k}">${l} <span class="sub">${n}</span></button>`).join('')}</div>`:''}
    <div id="pmnl"></div>
    <p class="note">A red dot is high impact, amber medium. ${STATIC?'Broker ratings, price targets and tips are left out. ':`"Reads positive" or "negative" is taken from the headline's wording only. A line saying what followed similar news appears once that kind of news has ${G.min_cases||20} checked cases. `}Headlines come from Google News and link to their publishers.</p></section>
  ${K.length?`<section class="panel" id="pm-big"><h2>Unusually large moves in the last session</h2><div class="tw"><table><thead><tr><th class="l">Stock</th><th>Last move</th><th>Against its normal</th>${STATIC?'':'<th>Past moves like it</th><th>Kept going next day</th><th>Typical next day</th>'}</tr></thead><tbody>
    ${K.map(x=>{const a=x.after||{};return `<tr class="click" onclick="${link(x.symbol)}"><td class="l"><b>${esc(x.display)}</b><div class="sub">${esc(x.name)}</div></td><td class="${cls(x.last_move)}">${pct(x.last_move)}</td><td>${x.times_normal.toFixed(1)} times</td>${STATIC?'':`<td>${a.n??'–'}</td><td>${a.enough?pct(a.continued,0,false):'–'}</td><td class="${cls(a.median_next)}">${a.enough?pct(a.median_next,2):'–'}</td>`}</tr>`}).join('')}</tbody></table></div>
    ${STATIC?'':`<p class="note">"Kept going" is how often the stock moved the same way again the day after a move this large in its own past.</p>`}</section>`:''}
  ${STATIC?'':`<section class="panel" id="pm-rec"><details class="pmrec"><summary><div><h2 style="margin:0">Does this kind of news move prices? The record so far</h2><span class="sub">${G.logged||0} headlines logged, ${G.checked||0} checked against what the stock did</span></div></summary>
    <div style="margin-top:14px">${(G.by_kind||[]).length?`<div class="tw"><table><thead><tr><th class="l">Kind of news</th><th class="l">Headline read</th><th>Checked</th><th>Closed higher</th><th>Typical move</th><th>Moved the way it read</th></tr></thead><tbody>
      ${G.by_kind.map(k=>`<tr><td class="l">${esc(k.category)}</td><td class="l">${esc(k.direction)}</td><td>${k.n}</td><td>${k.enough?pct(k.closed_up,0,false):'<span class="sub">too few</span>'}</td><td class="${cls(k.median_day)}">${k.enough?pct(k.median_day,2):'–'}</td><td>${k.enough&&k.as_read!=null?pct(k.as_read,0,false):'–'}</td></tr>`).join('')}</tbody></table></div>`
     :'<div class="empty">Nothing has been checked yet. Figures appear here as sessions pass, and beside each headline once a kind of news has 20 checked cases.</div>'}</div></details></section>`}`;
  drawNews();
  // jump links scroll within the page instead of changing the route
  document.querySelectorAll('#main [href^="#pm-"]').forEach(a=>a.onclick=ev=>{ev.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t){if(t.id==='pm-rec')t.querySelector('details').open=true;t.scrollIntoView({behavior:'smooth',block:'start'})}});
  // mark the section in view in the jump bar
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const nv=document.querySelector('.pmnav');if(!nv)return;nv.querySelectorAll('a').forEach(a=>{const on=a.dataset.j===e.target.id;a.classList.toggle('on',on);if(on)nv.scrollTo({left:a.offsetLeft-nv.offsetLeft-16,behavior:'smooth'})})}}),{rootMargin:'-130px 0px -60% 0px'});
    document.querySelectorAll('#main section[id^="pm-"]').forEach(x=>io.observe(x))}
  wire()}

// ---------- Penny stocks: movers, volume, circuit limits and news ----------
let PEN=null;const PENF={view:'up',q:''};
async function pennyView(refresh){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>'+(refresh?'Pricing every NSE share (about 3 minutes)…':'Loading penny stocks…')+'</div>';
  try{PEN=await api('/api/penny'+(refresh?'?refresh=1':''))}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const R=PEN.rows||[],fresh=STATIC?'':'<button id="pnr">Scan now</button>';
  if(!R.length){m.innerHTML=`<header><div class="eyebrow">Penny stocks</div><h1>Not scanned yet</h1><p class="sub">The whole exchange is priced after each Indian market close.</p><div>${fresh}</div></header>`;const b=$('#pnr');if(b)b.onclick=()=>pennyView(true);return}
  const up=R.filter(x=>x.day_ret>0).length,ucs=R.filter(x=>x.circuit>0).length,lcs=R.filter(x=>x.circuit<0).length,spikes=R.filter(x=>x.vol_ratio>=5).length;
  m.innerHTML=`<header><div class="eyebrow">Penny stocks · NSE shares under ₹${PEN.max_price} · prices to ${esc(PEN.as_of||'')}</div><h1>The cheapest shares: what moved</h1>
    <p class="sub" style="max-width:85ch">${PEN.n} shares priced under ₹${PEN.max_price} that trade at least ₹${Math.round(PEN.min_traded/1e5)} lakh a day, out of ${PEN.checked} checked.</p></header>
  <section class="panel alerts"><p style="margin:0;max-width:90ch"><b>Read this first.</b> Penny stocks are the easiest shares to manipulate. A few operators can push a price up on rumours and paid tips, sell to the buyers that attracts, and leave it to fall. A share locked at its upper limit often cannot be sold at all once it turns. A big move here is a fact about the price, not a sign of a good company. Nothing on this page is a suggestion to buy.</p></section>
  <div class="tiles"><div class="tile"><b>${up} of ${R.length}</b><span>rose in the last session</span></div><div class="tile"><b class="up">${ucs}</b><span>locked at an upper price limit</span></div>
    <div class="tile"><b class="down">${lcs}</b><span>locked at a lower price limit</span></div><div class="tile"><b>${spikes}</b><span>traded at least 5 times their normal volume</span></div></div>
  <section class="panel"><div class="row" style="gap:8px;flex-wrap:wrap;justify-content:space-between"><div class="seg" id="pnv">${[['up','Biggest rises'],['down','Biggest falls'],['vol','Volume spikes'],['week','Movers this week'],['lock','Locked for days'],['news','With news'],['all','All']].map(([k,l])=>`<button data-v="${k}" class="${PENF.view===k?'on':''}">${l}</button>`).join('')}</div>
    <div class="row" style="gap:8px"><input id="pnq" placeholder="Name or symbol" value="${esc(PENF.q)}" style="width:160px">${fresh}</div></div><div id="pnT" style="margin-top:10px"></div></section>`;
  document.querySelectorAll('#pnv button').forEach(b=>b.onclick=()=>{PENF.view=b.dataset.v;document.querySelectorAll('#pnv button').forEach(x=>x.classList.toggle('on',x===b));drawPenny()});
  $('#pnq').oninput=e=>{PENF.q=e.target.value;drawPenny()};const b=$('#pnr');if(b)b.onclick=()=>pennyView(true);
  drawPenny()}
function drawPenny(){const el=$('#pnT');if(!el||!PEN)return;const v=PENF.view,q=PENF.q.trim().toLowerCase();
  let R=PEN.rows.filter(x=>!q||x.display.toLowerCase().includes(q)||(x.name||'').toLowerCase().includes(q));
  const by=(k,d)=>R.filter(x=>x[k]!=null).sort((a,b)=>d*(a[k]-b[k]));
  R=v==='up'?by('day_ret',-1).slice(0,40):v==='down'?by('day_ret',1).slice(0,40):v==='vol'?by('vol_ratio',-1).filter(x=>x.vol_ratio>=3).slice(0,40):v==='week'?R.filter(x=>x.r1w!=null).sort((a,b)=>Math.abs(b.r1w)-Math.abs(a.r1w)).slice(0,40)
    :v==='lock'?R.filter(x=>Math.abs(x.circuit_days)>=2).sort((a,b)=>Math.abs(b.circuit_days)-Math.abs(a.circuit_days)):v==='news'?R.filter(x=>(x.news||[]).length):R.slice().sort((a,b)=>a.display.localeCompare(b.display));
  const lock=x=>x.circuit?`<span class="chip ${x.circuit>0?'g-Strong':'i-high'}">${x.circuit>0?'upper':'lower'} limit${Math.abs(x.circuit_days)>1?' · '+Math.abs(x.circuit_days)+' days':''}</span>`:'';
  el.innerHTML=R.length?`<div class="tw"><table><thead><tr><th class="l">Stock</th><th>Price</th><th>Day</th><th>1 week</th><th>1 month</th><th>Volume against normal</th><th>Delivery share</th><th>Traded today</th><th class="l">Price limit</th></tr></thead><tbody>
    ${R.map(x=>`<tr><td class="l"><b>${esc(x.display)}</b><div class="sub">${esc(x.name)}</div>${(x.news||[]).map(n=>`<div class="pmi" style="margin-top:4px"><a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.title)}</a> <span class="sub">${esc(n.source)} · ${esc(n.published.slice(0,10))}</span></div>`).join('')}</td>
      <td>₹${pnum(x.close)}</td><td class="${cls(x.day_ret)}"><b>${pct(x.day_ret)}</b></td><td class="${cls(x.r1w)}">${pct(x.r1w)}</td><td class="${cls(x.r1m)}">${pct(x.r1m)}</td>
      <td class="${x.vol_ratio>=5?'down':''}">${x.vol_ratio==null?'–':x.vol_ratio.toFixed(1)+' times'}</td><td class="${x.deliv_pct!=null&&x.deliv_pct<0.25?'down':''}">${x.deliv_pct==null?'–':pct(x.deliv_pct,0,false)}</td><td>${LAKH(x.traded_today)}</td><td class="l">${lock(x)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">News is looked up only for the day's biggest movers (${PEN.news_for} stocks), and machine-written filler is left out, so most rows have none. A big move with no news is common here and is itself a warning sign. So is a low delivery share: it means most of the day's trading was bought and sold the same day, not bought to hold. These shares are not on the rest of the site, so rows do not open a page.</p>`
   :'<div class="empty">Nothing in this view today.</div>'}

// ---------- Today: what happened on the latest trading day (facts, not predictions) ----------
const dealsTable=(D,withStock)=>{const seen=new Set(),rows=(D||[]).filter(d=>{const k=[d.symbol,d.client,d.side,d.qty].join('|');if(seen.has(k))return false;seen.add(k);return true});
  return rows.length?`<div class="tw dlt"><table><thead><tr>${withStock?'<th class="l">Stock</th>':''}<th class="l">Who</th><th class="l">Bought or sold</th><th>Value</th><th>Price</th><th class="l">Deal type</th></tr></thead><tbody>
  ${rows.map(d=>`<tr>${withStock?`<td class="l d-s"><b>${esc(d.symbol)}</b><div class="sub">${esc(d.name)}</div></td>`:''}<td class="l d-w">${esc(d.client)}</td><td class="l d-d ${d.side==='BUY'?'up':'down'}">${d.side==='BUY'?'Bought':'Sold'}</td><td class="d-v">₹${d.value_cr>=1?num(d.value_cr,1)+' Cr':Math.round(d.value_cr*100)+' L'}</td><td class="d-p">₹${num(d.price)}</td><td class="l sub d-k">${esc(d.kind)}</td></tr>`).join('')}</tbody></table></div>`:''};
let TOD=null,TODM='IN',TODP='day',TODO=null;
async function todayView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading today…</div>';
  const ld=m.firstElementChild,gone=()=>m.firstElementChild!==ld;   // another view replaced this one
  const offP=api('/api/official').catch(()=>null);
  try{TOD=await api('/api/screener')}catch(e){if(!gone())m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  TODO=await offP;const lvP=lastVisit().catch(()=>'');
  const lvH=await Promise.race([lvP,new Promise(r=>setTimeout(()=>r(null),300))]);if(gone())return;
  const R=TOD.rows||[];if(!R.length){m.innerHTML=`<header><div class="eyebrow">Today</div><h1>Nothing scanned yet</h1><p class="sub">This page fills in after the first scan.</p></header>`;return}
  const mk=[['IN','India'],['US','US'],['CA','Canada'],['all','Everything']].filter(([k])=>k==='all'||R.some(x=>x.market===k));
  if(!mk.some(([k])=>k===TODM))TODM=mk[0][0];
  m.innerHTML=`<header><div class="eyebrow">Latest trading day${(x=>x?' · '+esc(new Date(x+'T00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})):'')(R.filter(x=>TODM==='all'?['IN','US','CA'].includes(x.market):x.market===TODM).reduce((a,x)=>String(x.date||'')>a?String(x.date):a,''))}</div><h1>${TODP==='week'?'What changed this week':'What happened in the markets'}</h1>
    <p class="sub dshort">Facts from prices: what happened, not what comes next.</p><p class="sub dlong" style="max-width:80ch">A summary of the latest trading ${TODP==='week'?'week (the last five trading days)':'day'}, worked out from prices alone. It describes what happened; it is not a prediction or advice.</p></header>${startCard()}
  <div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:12px"><div class="seg" id="tdp">${[['day','Latest day'],['week','Last 5 days']].map(([k,l])=>`<button data-p="${k}" class="${TODP===k?'on':''}">${l}</button>`).join('')}</div>
    <div class="seg" id="tdm">${mk.map(([k,l])=>`<button data-m="${k}" class="${TODM===k?'on':''}">${l}</button>`).join('')}</div></div><div id="tdX"></div><nav class="pmnav tdnav" id="tdJ" aria-label="Sections" hidden></nav><div id="tdLV"></div><div id="tdB"></div>`;
  const fillLV=h=>{const e=$('#tdLV');if(e&&h){e.innerHTML=h;e.style.marginBottom='16px'}};
  if(lvH===null)lvP.then(fillLV);else fillLV(lvH);
  document.querySelectorAll('#tdp button').forEach(b=>b.onclick=()=>{TODP=b.dataset.p;todayView()});
  document.querySelectorAll('#tdm button').forEach(b=>b.onclick=()=>{TODM=b.dataset.m;todayView()});
  drawToday()}
function drawToday(){const el=$('#tdB');if(!el||!TOD)return;const wk=TODP==='week',rk=wk?'r1w':'day_ret',per=wk?'week':'day';
  const inM=x=>TODM==='all'?['IN','US','CA'].includes(x.market):x.market===TODM,R=TOD.rows.filter(inM);
  const mkts=(TOD.markets||[]).filter(x=>x.is_index&&x.close!=null&&(TODM==='all'||x.market===TODM));
  const sh=x=>`<a href="#/s/${encodeURIComponent(x.symbol)}"><b>${esc(x.display)}</b></a>`;
  const list=(rows,cell,empty)=>rows.length?`<div class="tw tdl"><table><tbody>${rows.map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td class="l">${sh(x)}<div class="sub">${esc(x.name&&x.name!==x.display?x.name:(x.sector||''))}</div></td>${cell(x)}</tr>`).join('')}</tbody></table></div>`:`<div class="empty">${empty}</div>`;
  const mv=x=>`<td class="${cls(x[rk])}">${pct(x[rk])}</td><td class="sub">${x.r1y==null?'':pct(x.r1y)+' in a year'}</td>`;
  const highs=R.filter(x=>wk?x.high_wk:x.new_high).sort((a,b)=>(b.r1y??-9)-(a.r1y??-9)),lows=R.filter(x=>wk?x.low_wk:x.new_low).sort((a,b)=>(a.r1y??9)-(b.r1y??9));
  const odd=R.filter(x=>x.move_sigma!=null&&Math.abs(x.move_sigma)>=3).sort((a,b)=>Math.abs(b.move_sigma)-Math.abs(a.move_sigma)).slice(0,12);
  const moved=R.filter(x=>x[rk]!=null).sort((a,b)=>b[rk]-a[rk]),upX=R.filter(x=>x.cross200==='up'),dnX=R.filter(x=>x.cross200==='down');
  const by={};R.filter(x=>x.sector).forEach(x=>(by[x.sector]=by[x.sector]||[]).push(x));
  const sec=Object.entries(by).filter(([,r])=>r.length>=3).map(([n,r])=>({n,d:medOf(r.map(x=>x[rk])),m:medOf(r.map(x=>x.r1m)),c:r.length}));
  const secRows=(a,k)=>a.map(s=>`<tr class="click" onclick="go('sectors')"><td class="l">${esc(s.n)} <span class="sub">${s.c}</span></td><td class="${cls(s[k])}">${pct(s[k])}</td></tr>`).join('');
  const ends=(a,k)=>a.length>7?secRows(a.slice(0,4),k)+'<tr><td colspan="2" class="sub">…</td></tr>'+secRows(a.slice(-3),k):secRows(a,k);
  const sd=sec.filter(s=>s.d!=null).sort((a,b)=>b.d-a.d),sm=sec.filter(s=>s.m!=null).sort((a,b)=>b.m-a.m);
  const g=TOD.generated?new Date(TOD.generated.slice(0,10)):new Date(),days=wk?7:14,cut=new Date(g.getTime()-days*864e5).toISOString().slice(0,10);
  const divs=R.filter(x=>x.div_last_date&&x.div_last_date>=cut).sort((a,b)=>b.div_last_date.localeCompare(a.div_last_date)).slice(0,10);
  const sig=STATIC?[]:R.filter(x=>x.signals>0),trade=STATIC?[]:R.filter(x=>x.tradeable);
  const fk=wk?'r1w':'r1m',funds=TOD.rows.filter(x=>x.market==='MF'&&x[fk]!=null).sort((a,b)=>b[fk]-a[fk]);
  const rose=R.filter(x=>x[rk]!=null),up=rose.filter(x=>x[rk]>0).length,hasWeek=!wk||R.some(x=>x.r1w!=null);
  if(!hasWeek){el.innerHTML='<div class="empty">The weekly figures fill in at this market\'s next build.</div>';return}
  const tx=$('#tdX');if(tx)tx.innerHTML=mkts.length?`<div class="tiles ixs">${mkts.map(x=>`<div class="tile ix" role="link" tabindex="0" onclick="go('u/${esc(x.key)}')" onkeydown="if(event.key==='Enter')go('u/${esc(x.key)}')"><div class="ixn">${esc(x.name)}</div>
    <div class="ixv"><b>${num(x.close,0)}</b><em class="${cls(x[rk])}">${pct(x[rk],2)}</em></div>
    ${x.advancers!=null&&!wk?`<div class="ixb" title="${x.advancers}% of its stocks rose today"><i style="width:${Math.max(0,Math.min(100,x.advancers))}%"></i></div>`:''}
    <span>${wk?'over the week':`${x.advancers??'–'}% of its stocks rose`} · ${x.above200??'–'}% are in a long-term uptrend (above their 200-day average)</span></div>`).join('')}</div>`:'';
  el.innerHTML=`<section class="panel" id="td-num" data-jump="In numbers"><h2>The ${per} in numbers</h2><div class="tiles">
    <div class="tile"><b>${up} of ${rose.length}</b><span>stocks rose</span></div><div class="tile"><b class="up">${highs.length}</b><span>new 52-week highs</span></div>
    <div class="tile"><b class="down">${lows.length}</b><span>new 52-week lows</span></div>
    ${wk?`<div class="tile"><b>${upX.length} / ${dnX.length}</b><span>crossed above / below their 200-day average</span></div>`:`<div class="tile"><b>${odd.length}</b><span>moved at least 3 times as much as on a normal day</span></div>`}</div></section>
  <div class="grid" id="td-hl" data-jump="Highs & lows"><section class="panel"><h2>New 52-week highs</h2><span class="sub">closed above every close of the year before${wk?', at some point this week':''}</span>${list(highs.slice(0,10),mv,'No new highs.')}${highs.length>10?`<p class="note">and ${highs.length-10} more.</p>`:''}</section>
    <section class="panel"><h2>New 52-week lows</h2><span class="sub">closed below every close of the year before${wk?', at some point this week':''}</span>${list(lows.slice(0,10),mv,'No new lows.')}${lows.length>10?`<p class="note">and ${lows.length-10} more.</p>`:''}</section></div>
  ${wk?`<div class="grid" id="td-mv" data-jump="Rises & falls"><section class="panel"><h2>Biggest rises this week</h2>${list(moved.slice(0,8),mv,'')}</section><section class="panel"><h2>Biggest falls this week</h2>${list(moved.slice(-8).reverse(),mv,'')}</section></div>
    <div class="grid"><section class="panel"><h2>Moved above their 200-day average</h2><span class="sub">below it a week ago, above it now: the long-term trend turned up</span>${list(upX.slice(0,10),mv,'None this week.')}${upX.length>10?`<p class="note">and ${upX.length-10} more.</p>`:''}</section>
    <section class="panel"><h2>Fell below their 200-day average</h2><span class="sub">above it a week ago, below it now: the long-term trend turned down</span>${list(dnX.slice(0,10),mv,'None this week.')}${dnX.length>10?`<p class="note">and ${dnX.length-10} more.</p>`:''}</section></div>`
   :`<section class="panel" id="td-odd" data-jump="Big moves"><h2>Unusually large moves</h2><span class="sub">the day's move compared with the stock's own normal daily swing over the last 3 months</span>${list(odd,x=>`<td class="${cls(x.day_ret)}"><b>${pct(x.day_ret)}</b></td><td class="sub">${Math.abs(x.move_sigma).toFixed(1)} times its normal move</td>`,'No stock moved far outside its normal range that day.')}
    <p class="note">A move this size usually follows news: results, a deal, a rating change or an index change. On its own it says nothing about the next day.</p></section>`}
  ${!wk&&(TODM==='IN'||TODM==='all')&&TODO&&((TODO.flows||[]).length||(TODO.deals||[]).length)?`<section class="panel" id="td-big" data-jump="Big money"><div class="row" style="justify-content:space-between"><h2>Big money in India</h2><span class="sub">from the exchange's own filings for ${esc(TODO.date?new Date(TODO.date+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'')}</span></div>
    ${(TODO.flows||[]).length?flowBox(TODO.flows):''}
    ${(TODO.deals||[]).length?`<h3 style="margin:16px 0 6px;font-size:.95rem">Largest deals</h3>${dealsTable(TODO.deals.slice(0,14),true)}<p class="note">Bulk and block deals are single large trades that the exchange names the buyer or seller for. They show who moved, not why, and one side of every trade is someone selling.</p>`:''}</section>`:''}
  ${sec.length?`<div class="grid" id="td-sec" data-jump="Sectors"><section class="panel"><h2>Sectors ${wk?'this week':'on the latest day'}</h2><span class="sub">middle stock of each sector</span><div class="tw"><table><tbody>${ends(sd,'d')}</tbody></table></div></section>
    <section class="panel"><h2>Sectors this month</h2><span class="sub">middle stock of each sector</span><div class="tw"><table><tbody>${ends(sm,'m')}</tbody></table></div></section></div>`:''}
  <div class="grid" id="td-div" data-jump="Dividends & patterns"><section class="panel"><h2>Dividends in the last ${days} days</h2>${list(divs,x=>`<td>${esc(x.currency||'')}${num(x.div_last)}</td><td class="sub">${esc(x.div_last_date)} · yield ${pct(x.div_yield,1,false)}</td>`,'No dividends in that time here.')}<p class="note"><a href="#/dividends">All dividend payers</a></p></section>
    <section class="panel"><h2>Price patterns</h2>${trade.length?`<p><b>${trade.length}</b> stock${trade.length>1?'s have':' has'} a pattern that passed the honest accuracy test for its market: ${trade.slice(0,8).map(sh).join(', ')}.</p>`
      :STATIC?`<p>Most chart patterns do not help once trading costs are counted; <a href="#/research">see which ones held up</a>.</p>`:`<p><b>No stock has a pattern that passed the honest test today.</b> ${sig.length?`${sig.length} pattern${sig.length>1?'s':''} triggered, but none with a measured edge after costs.`:''}</p><p class="sub">That is the usual result. Each pattern is checked against the same trade on random days and charged trading costs, and most turn out to add nothing. The app says so rather than showing a list of hopeful setups.</p>`}
      <p class="note"><a href="#/record">Track record</a> · <a href="#/research">How patterns are tested</a></p></section></div>
  ${funds.length&&(TODM==='IN'||TODM==='all')?`<section class="panel" id="td-mf" data-jump="Mutual funds"><h2>Mutual funds this ${wk?'week':'month'}</h2><div class="grid"><div><h3 style="font-size:.9rem;margin:0 0 6px">Best</h3>${list(funds.slice(0,5),x=>`<td class="${cls(x[fk])}">${pct(x[fk])}</td>`,'')}</div><div><h3 style="font-size:.9rem;margin:0 0 6px">Worst</h3>${list(funds.slice(-5).reverse(),x=>`<td class="${cls(x[fk])}">${pct(x[fk])}</td>`,'')}</div></div><p class="note"><a href="#/u/mf">Compare every fund</a></p></section>`:''}${STATIC?SEO_LINKS():''}`;
  jumpNav('#tdJ','#tdB')}
// online only: plain links to the search pages (calculators, every stock), so people and search engines can reach them
const SEO_LINKS=()=>`<nav class="panel seolinks" aria-label="Free calculators and stock pages"><h2>Free calculators and stock pages</h2><p>${[['tools/income-tax-calculator','Income tax 2026-27'],['tools/hra-calculator','HRA exemption'],['tools/ctc-to-in-hand-salary-calculator','CTC to in-hand'],['tools/sip-calculator','SIP'],['tools/emi-calculator','EMI'],['tools/ppf-calculator','PPF'],['tools/capital-gains-tax-calculator','Capital gains tax'],['tools','All calculators'],['stocks','Every stock and fund']].map(([h,t])=>`<a href="${h}">${t}</a>`).join(' · ')}</p><h3 style="margin:14px 0 4px;font-size:.95rem">Trading tools</h3><p>${navGroups().find(([g])=>g==='Trading tools')[1].map(([k,t])=>`<a href="#/${k}">${t}</a>`).join(' · ')}</p></nav>`;

// ---------- Sectors: which lines of business are rising, and who leads inside each ----------
let SECD=null;const SECF={mkt:'IN',open:'',sort:'r1y',dir:-1};
const medOf=a=>{const v=a.filter(x=>x!=null).sort((x,y)=>x-y);return v.length?v[Math.floor(v.length/2)]:null};
const heat=(v,scale)=>v==null?'':`background:color-mix(in srgb, var(--${v>=0?'up':'down'}) ${Math.round(Math.min(1,Math.abs(v)/scale)*38)}%, transparent)`;
async function sectorsView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading sectors…</div>';
  try{SECD=await api('/api/screener')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const has=k=>SECD.rows.some(x=>x.market===k&&x.sector);
  if(!['IN','US','CA'].some(has)){m.innerHTML=`<header><div class="eyebrow">Sectors</div><h1>No sector data yet</h1><p class="sub">Sectors are read from the index lists on the next refresh.</p></header>`;return}
  if(!has(SECF.mkt))SECF.mkt=['IN','US','CA'].find(has);
  m.innerHTML=`<header><div class="eyebrow">Sectors · as of ${esc(SECD.generated||'')}</div><h1>Which lines of business are rising</h1>
    <p class="sub" style="max-width:80ch">Each figure is the middle stock of the sector, so one very large company cannot swing it. Deeper colour means a bigger move.</p></header>
  <section class="panel"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><div class="seg" id="secm">${[['IN','India'],['US','US'],['CA','Canada']].filter(([k])=>has(k)).map(([k,l])=>`<button data-m="${k}" class="${SECF.mkt===k?'on':''}">${l}</button>`).join('')}</div><span class="sub">click a sector to see its stocks · click a column to sort</span></div>
    <div id="secT" style="margin-top:10px"></div></section><section class="panel" id="secS" style="display:none"></section><section class="panel" id="secR" style="display:none"></section>`;
  document.querySelectorAll('#secm button').forEach(b=>b.onclick=()=>{SECF.mkt=b.dataset.m;SECF.open='';sectorsView()});
  drawSectors();drawRotation()}
function drawSectors(){const el=$('#secT');if(!el||!SECD)return;const F=SECF,by={};
  SECD.rows.filter(x=>x.market===F.mkt&&x.sector).forEach(x=>(by[x.sector]=by[x.sector]||[]).push(x));
  let S=Object.entries(by).map(([name,r])=>({name,n:r.length,day_ret:medOf(r.map(x=>x.day_ret)),r1m:medOf(r.map(x=>x.r1m)),r3m:medOf(r.map(x=>x.r3m)),r1y:medOf(r.map(x=>x.r1y)),
    above:r.filter(x=>x.dist200!=null).length?r.filter(x=>x.dist200>0).length/r.filter(x=>x.dist200!=null).length:null,rsi:medOf(r.map(x=>x.rsi)),dy:medOf(r.map(x=>x.div_yield||null)),pe:medOf(r.map(x=>x.pe)),roe:medOf(r.map(x=>x.roe))}));
  S.sort((a,b)=>{const x=a[F.sort],y=b[F.sort];if(x==null&&y==null)return a.name.localeCompare(b.name);if(x==null)return 1;if(y==null)return -1;return typeof x==='string'?-F.dir*x.localeCompare(y):F.dir*(x-y)});
  const th=(k,l,t,c)=>`<th class="${c||''} sortable" data-k="${k}" title="${esc(t||'')}">${l}${F.sort===k?(F.dir<0?' ▾':' ▴'):''}</th>`;
  const c=(v,sc)=>`<td style="${heat(v,sc)}">${v==null?'–':pct(v)}</td>`;
  el.innerHTML=`<div class="tw"><table><thead><tr>${th('name','Sector','','l')}${th('n','Stocks')}${th('day_ret','Day')}${th('r1m','1 month')}${th('r3m','3 months')}${th('r1y','1 year')}
    ${th('above','Above its 200-day average','Share of the sector\'s stocks whose price is above their 200-day average')}${th('pe','P/E','P/E of the middle stock')}${th('roe','Return on equity','Return on equity of the middle stock')}${th('dy','Dividend yield','Dividend yield of the middle dividend payer')}</tr></thead><tbody>
    ${S.map(x=>`<tr class="click ${F.open===x.name?'on':''}" data-s="${esc(x.name)}"><td class="l"><b>${esc(x.name)}</b></td><td>${x.n}</td>${c(x.day_ret,0.03)}${c(x.r1m,0.12)}${c(x.r3m,0.2)}${c(x.r1y,0.5)}
      <td style="${heat(x.above==null?null:x.above-0.5,0.5)}">${x.above==null?'–':pct(x.above,0,false)}</td><td>${x.pe==null?'–':num(x.pe,1)}</td><td>${x.roe==null?'–':pct(x.roe,0,false)}</td><td>${x.dy==null?'–':pct(x.dy,1,false)}</td></tr>`).join('')}</tbody></table></div>`;
  el.querySelectorAll('th.sortable').forEach(h=>h.onclick=()=>{const k=h.dataset.k;if(F.sort===k)F.dir=-F.dir;else{F.sort=k;F.dir=k==='name'?1:-1}drawSectors()});
  el.querySelectorAll('tr[data-s]').forEach(r=>r.onclick=()=>{F.open=F.open===r.dataset.s?'':r.dataset.s;drawSectors()});
  const box=$('#secS');if(!F.open||!by[F.open]){box.style.display='none';box.innerHTML='';return}
  const rows=by[F.open].slice().sort((a,b)=>(b.r1y??-9)-(a.r1y??-9));box.style.display='';
  box.innerHTML=`<div class="row" style="justify-content:space-between"><h2>${esc(F.open)}: ${rows.length} stocks</h2><span class="sub">ranked by 1-year return</span></div>
    <div class="tw"><table><thead><tr><th>Rank in sector</th><th class="l">Stock</th><th>Price</th><th>1 month</th><th>3 months</th><th>1 year</th><th>vs 200-day</th><th>P/E</th><th>Return on equity</th><th>Dividend yield</th><th class="l">Risk / past return</th></tr></thead><tbody>
    ${rows.map((x,i)=>`<tr class="click" onclick="${link(x.symbol)}"><td>${x.r1y==null?'–':(i+1)+' <span class="sub">of '+rows.length+'</span>'}</td><td class="l"><b>${esc(x.display)}</b>${x.young?' <span class="chip">new</span>':''}<div class="sub">${esc(x.name&&x.name!==x.display?x.name:'')}</div></td>
      <td>${esc(x.currency||'')}${pnum(x.close)}</td><td class="${cls(x.r1m)}">${pct(x.r1m)}</td><td class="${cls(x.r3m)}">${pct(x.r3m)}</td><td class="${cls(x.r1y)}">${pct(x.r1y)}</td><td class="${cls(x.dist200)}">${pct(x.dist200)}</td>
      <td>${x.pe==null?'–':num(x.pe,1)}</td><td>${x.roe==null?'–':pct(x.roe,0,false)}</td><td>${x.div_yield?pct(x.div_yield,1,false):'–'}</td><td class="l">${rrChip(x.rr)}</td></tr>`).join('')}</tbody></table></div>`;
  if(box.scrollIntoView)box.scrollIntoView({behavior:'smooth',block:'nearest'})}

// ---------- Sector rotation: which sectors were ahead of their market before, and in the last month ----------
// ROT-BEGIN
const ROT=(()=>{
const mid=a=>{const s=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y),n=s.length;return n?n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2:null};
const SIDE={ahead:'Ahead in both',slipping:'Was ahead, now behind',picking:'Was behind, now ahead',behind:'Behind in both'};
// the last three months split in two, so the last month is not counted twice: x = the two months before it, y = the last month.
// Both are the sector's middle stock less the middle stock of the whole market.
function points(rows,min=3){const R=rows.filter(r=>r.sector&&r.r1m!=null&&r.r3m!=null&&r.r1m>-1).map(r=>({s:r.sector,now:r.r1m,before:(1+r.r3m)/(1+r.r1m)-1})),mb=mid(R.map(r=>r.before)),mn=mid(R.map(r=>r.now)),by={};
  R.forEach(r=>(by[r.s]=by[r.s]||[]).push(r));
  return Object.entries(by).filter(([,v])=>v.length>=min).map(([name,v])=>{const x=mid(v.map(r=>r.before))-mb,y=mid(v.map(r=>r.now))-mn;return {name,n:v.length,x,y,side:x>=0?(y>=0?'ahead':'slipping'):(y>=0?'picking':'behind')}}).sort((a,b)=>b.y-a.y)}
return {points,SIDE};
})();
// ROT-END
function drawRotation(){const el=$('#secR');if(!el||!SECD)return;const P=ROT.points(SECD.rows.filter(x=>x.market===SECF.mkt));if(P.length<4){el.style.display='none';return}el.style.display='';
  const group=k=>P.filter(p=>p.side===k);
  el.innerHTML=`<h2>Sector rotation</h2><p class="sub" style="max-width:85ch">Money moves between sectors over time. Further right means the sector did better than the market in the two months before last. Higher up means it did better in the last month.</p>
    <div class="chart" style="height:${window.innerWidth<700?360:440}px"><canvas id="secC" role="img" aria-label="Sectors by lead over the market in two periods; the same information is in the lists below"></canvas></div>
    <div class="tiles rot">${Object.entries(ROT.SIDE).map(([k,l])=>`<div class="tile"><span>${l}</span><p>${group(k).map(p=>esc(p.name)).join(', ')||'None'}</p></div>`).join('')}</div>
    <p class="note">Each sector is its middle stock compared with the middle stock of the whole market here, for sectors with at least three stocks. It shows what has happened. Sectors often change places, and this does not say which will do well next.</p>`;
  if(!window.Chart)return;const old=charts.findIndex(c=>c.secmap);if(old>=0){charts[old].destroy();charts.splice(old,1)}
  const c=lwcColors(),phone=window.innerWidth<700,big=Math.max(.02,...P.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))))*1.18,ax=t=>({min:-big,max:big,title:{display:true,text:t},ticks:{maxTicksLimit:phone?5:9,callback:v=>pct(v,0)},grid:{color:g=>g.tick.value===0?c.fg:c.ln}});
  const ch=new Chart($('#secC'),{type:'scatter',data:{datasets:[{data:P,backgroundColor:c.ac,pointRadius:5,pointHoverRadius:7}]},options:{responsive:true,maintainAspectRatio:false,animation:false,onClick:(e,a)=>{if(a[0]){SECF.open=P[a[0].index].name;drawSectors()}},
      plugins:{legend:{display:false},tooltip:{callbacks:{label:t=>{const p=t.raw;return [`${p.name} (${p.n} stocks)`,`Two months before: ${pct(p.x)} against the market`,`Last month: ${pct(p.y)} against the market`]}}}},scales:{x:ax('Lead over the market, the two months before'),y:ax('Lead over the market, last month')}},
    plugins:[{id:'names',afterDatasetsDraw(q){const g=q.ctx,a=q.chartArea,used=[];g.save();g.font=`${phone?10:11}px ${css('--sans')}`;
      g.fillStyle=c.mu;[['Was behind, now ahead',a.left+6,a.top+12,'left'],['Ahead in both',a.right-6,a.top+12,'right'],['Behind in both',a.left+6,a.bottom-6,'left'],['Was ahead, now behind',a.right-6,a.bottom-6,'right']].forEach(([t,x,y,al])=>{g.textAlign=al;g.fillText(t,x,y);const w=g.measureText(t).width;used.push([al==='left'?x:x-w,y-10,w,12])});
      const hit=b=>used.some(u=>b[0]<u[0]+u[2]&&b[0]+b[2]>u[0]&&b[1]<u[1]+u[3]&&b[1]+b[3]>u[1]);P.forEach((p,i)=>{const e=q.getDatasetMeta(0).data[i];used.push([e.x-5,e.y-5,10,10])});g.fillStyle=c.fgc;g.textAlign='left';
      // a name goes beside its dot where there is room; a crowded one is left to the tooltip and the lists
      P.forEach((p,i)=>{const e=q.getDatasetMeta(0).data[i],w=g.measureText(p.name).width;for(const [x,y] of [[e.x+9,e.y-5],[e.x-9-w,e.y-5],[e.x-w/2,e.y-19],[e.x-w/2,e.y+8]]){const b=[x,y,w,11];if(x<a.left||x+w>a.right||y<a.top||y+11>a.bottom||hit(b))continue;used.push(b);g.fillText(p.name,x,y+9);break}});g.restore()}}]});
  ch.secmap=true;charts.push(ch)}

// ---------- Dividends: who pays, how much, and whether it is growing ----------
let DIVD=null;const DIVF={mkt:'IN',min:'',grow:false,sort:'div_yield',dir:-1,all:false};
async function dividendsView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading dividends…</div>';
  try{DIVD=await api('/api/screener')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const pay=(DIVD.rows||[]).filter(x=>x.div_yield>0&&x.div_last_date);
  if(!pay.length){m.innerHTML=`<header><div class="eyebrow">Dividends</div><h1>No dividend history saved yet</h1><p class="sub">Dividends are saved with prices on the next refresh.</p></header>`;return}
  const mk=[['all','Everything'],['IN','India'],['US','US'],['CA','Canada']].filter(([k])=>k==='all'||pay.some(x=>x.market===k));
  if(!mk.some(([k])=>k===DIVF.mkt))DIVF.mkt='all';
  m.innerHTML=`<header><div class="eyebrow">Dividends · as of ${esc(DIVD.generated||'')}</div><h1>Who pays, how much, and is it growing</h1>
    <p class="sub" style="max-width:80ch">Dividends are cash a company pays its shareholders out of profit. The figures are what was actually paid; a company can cut its dividend at any time. <a href="#/money/dividends">See what your own shares paid you</a>.</p></header>
  <div class="tiles" id="dvT"></div>
  <section class="panel"><div class="row" style="gap:8px;flex-wrap:wrap"><div class="seg" id="dvm">${mk.map(([k,l])=>`<button data-m="${k}" class="${DIVF.mkt===k?'on':''}">${l}</button>`).join('')}</div>
    <select id="dvmin">${[['','Any yield'],['1','Yield above 1%'],['2','Yield above 2%'],['4','Yield above 4%'],['6','Yield above 6%']].map(([v,l])=>`<option value="${v}" ${DIVF.min===v?'selected':''}>${l}</option>`).join('')}</select>
    <label class="sub" style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="dvg" ${DIVF.grow?'checked':''}> Only where the dividend grew over 5 years</label></div></section>
  <section class="panel"><div id="dvL"></div></section><section class="panel"><div id="dvR"></div></section>`;
  document.querySelectorAll('#dvm button').forEach(b=>b.onclick=()=>{DIVF.mkt=b.dataset.m;DIVF.all=false;dividendsView()});
  $('#dvmin').onchange=e=>{DIVF.min=e.target.value;DIVF.all=false;drawDividends()};$('#dvg').onchange=e=>{DIVF.grow=e.target.checked;DIVF.all=false;drawDividends()};
  drawDividends()}
function drawDividends(){const el=$('#dvL');if(!el||!DIVD)return;const F=DIVF;
  const inM=DIVD.rows.filter(x=>(F.mkt==='all'||x.market===F.mkt)&&x.market!=='MF'&&x.market!=='CRYPTO');
  const pay=inM.filter(x=>x.div_yield>0&&x.div_last_date);
  let rows=pay.filter(x=>(!F.min||x.div_yield>+F.min/100)&&(!F.grow||x.div_growth5>0));
  const ys=pay.map(x=>x.div_yield).sort((a,b)=>a-b),med=ys.length?ys[Math.floor(ys.length/2)]:null,top=pay.slice().sort((a,b)=>b.div_yield-a.div_yield)[0];
  $('#dvT').innerHTML=`<div class="tile"><b>${pay.length}</b><span>of ${inM.length} paid a dividend in the last 12 months</span></div>
    <div class="tile"><b>${med==null?'–':pct(med,1,false)}</b><span>dividend yield of the typical payer</span></div>
    <div class="tile"><b>${top?pct(top.div_yield,1,false):'–'}</b><span>highest dividend yield${top?' ('+esc(top.display)+')':''}</span></div>
    <div class="tile"><b>${pay.filter(x=>x.div_growth5>0).length}</b><span>raised their dividend over the last 5 years</span></div>`;
  const val=(x,k)=>k==='name'?(x.name||x.display):x[k];
  rows.sort((a,b)=>{const x=val(a,F.sort),y=val(b,F.sort);if(x==null&&y==null)return a.display.localeCompare(b.display);if(x==null)return 1;if(y==null)return -1;
    return typeof x==='string'?-F.dir*x.localeCompare(y):F.dir*(x-y)});
  const total=rows.length,cap=F.all?total:Math.min(total,100);
  const th=(k,l,t,c)=>`<th class="${c||''} sortable" data-k="${k}" title="${esc(t||'')}">${l}${F.sort===k?(F.dir<0?' ▾':' ▴'):''}</th>`;
  el.innerHTML=`<div class="row" style="justify-content:space-between"><h2>${total} dividend payer${total===1?'':'s'}</h2><span class="sub">click a column to sort · click a row to open it</span></div>
  ${total?`<div class="tw"><table><thead><tr>${th('name','Stock','','l')}${th('close','Price')}${th('div_yield','Dividend yield')}${th('div_12m','Paid in 12 months','Cash paid per share over the last 12 months')}
    ${th('div_n12','Payments a year','Number of dividends in the last 12 months')}${th('div_last_date','Last payment','The latest dividend and its ex-dividend date')}
    ${th('div_growth5','5-year dividend growth','Yearly growth of the total dividend over the last five full years')}${th('div_years','Years paid in a row')}
    ${th('cagr_total','Yearly, with dividends','Yearly growth over its whole history with dividends reinvested')}</tr></thead><tbody>
    ${rows.slice(0,cap).map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td class="l"><b>${esc(x.display)}</b><div class="sub">${esc(x.name&&x.name!==x.display?x.name:'')}</div></td>
      <td>${esc(x.currency||'')}${pnum(x.close)}</td><td><b>${pct(x.div_yield,1,false)}</b></td><td>${esc(x.currency||'')}${num(x.div_12m)}</td><td>${x.div_n12||'–'}</td>
      <td>${esc(x.currency||'')}${num(x.div_last)}<div class="sub">${esc(x.div_last_date)}</div></td><td class="${cls(x.div_growth5)}">${x.div_growth5==null?'–':pct(x.div_growth5,1)}</td>
      <td>${x.div_years||'–'}</td><td class="${cls(x.cagr_total)}">${x.cagr_total==null?'–':pct(x.cagr_total,1,false)}</td></tr>`).join('')}
    </tbody></table></div>${cap<total?`<div class="row" style="margin-top:10px"><button id="dvall">Show all ${total}</button><span class="sub">showing the first ${cap}</span></div>`:''}
    <p class="note">A yield far above the others usually means the share price has fallen sharply or a one-time special dividend was paid, not that the income is safe. Dividends are taxed as income at your slab rate in India.</p>`
   :'<div class="empty">Nothing matches. Loosen the filters.</div>'}`;
  el.querySelectorAll('th.sortable').forEach(h=>h.onclick=()=>{const k=h.dataset.k;if(F.sort===k)F.dir=-F.dir;else{F.sort=k;F.dir=k==='name'?1:-1}drawDividends()});
  const sa=$('#dvall');if(sa)sa.onclick=()=>{F.all=true;drawDividends()};
  const cut=new Date(new Date((DIVD.generated||'').slice(0,10)||Date.now()).getTime()-45*864e5).toISOString().slice(0,10);
  const recent=pay.filter(x=>x.div_last_date>=cut).sort((a,b)=>b.div_last_date.localeCompare(a.div_last_date)).slice(0,12);
  $('#dvR').innerHTML=`<h2>Paid in the last 45 days</h2>${recent.length?`<div class="tw"><table><thead><tr><th class="l">Stock</th><th>Ex-dividend date</th><th>Amount a share</th><th>Dividend yield</th></tr></thead><tbody>
    ${recent.map(x=>`<tr class="click" onclick="${link(x.symbol)}"><td class="l"><b>${esc(x.display)}</b> <span class="sub">${esc(x.name&&x.name!==x.display?x.name:'')}</span></td><td>${esc(x.div_last_date)}</td><td>${esc(x.currency||'')}${num(x.div_last)}</td><td>${pct(x.div_yield,1,false)}</td></tr>`).join('')}</tbody></table></div>`
    :'<div class="empty">No dividends in the last 45 days in this market.</div>'}`}

let RMKT='IN';       // which market's study the Accuracy tab shows
async function researchView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading the study…</div>';
  const mseg=`<div class="seg" id="rmkt" style="margin:8px 0">${[['IN','India (NIFTY 50)'],['US','US (S&P 500)'],['CA','Canada (TSX 60)'],['CRYPTO','Crypto'],['MF','Mutual funds']].map(([k,l])=>`<button data-m="${k}" class="${RMKT===k?'on':''}">${l}</button>`).join('')}</div>`;
  const wire=()=>document.querySelectorAll('#rmkt button').forEach(b=>b.onclick=()=>{RMKT=b.dataset.m;researchView()});
  let d,pol;try{[d,pol]=await Promise.all([api('/api/research?market='+RMKT).catch(e=>RMKT==='IN'?api('/api/research'):({events:0,error:'No '+RMKT+' study saved yet. It is measured with the next '+RMKT+' refresh.'})),api('/api/policy?market='+RMKT).catch(()=>({rules:[],counts:{}}))])}
  catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  if(!d.events){
    m.innerHTML=`<header><div class="eyebrow">Accuracy</div>${mseg}<h1>No study has been run yet</h1>
      <p class="sub">This page shows what the signals actually did out of sample, measured against a matched control and after costs. Run it from the terminal:</p>
      <pre class="note">python -m stockpatterns research --market US --years 7</pre>
      <p class="note">${esc(d.error||'')}</p></header>`;wire();return}
  const M=d.method||{},dial=d.dial||[],rules=d.rules||[],pats=d.patterns||[],stab=d.stability||[];
  const gap=d.gap_sensitivity||[],earn=d.earnings_effect||{},earnLW=d.earnings_effect_long_weakness||{};
  const vcol=v=>v==='EDGE'?'up':'HURTS'?'down':'';
  const drawLadder=async(sym)=>{
    const out=$('#hzout');
    if(!sym){out.innerHTML='';return}
    out.innerHTML='<div class="loading"><div class="spin"></div>Measuring every horizon…</div>';
    $('#hzmsg').textContent='fetching intraday bars for the short rungs…';
    let d;try{d=await api('/api/horizons?symbol='+encodeURIComponent(sym))}
    catch(e){out.innerHTML=`<div class="err">${esc(e.message)}</div>`;$('#hzmsg').textContent='';return}
    $('#hzmsg').textContent='';
    const rows=(d.horizons||[]).map(h=>{
      const b=h.best||{};
      const side=b.direction>0?'long':'short';
      const cost=h.cost_R_at_median_atr;
      return `<tr><td class="l"><b>${esc(h.label)}</b><div class="sub">${esc(h.interval)} bars, hold ${h.bars_in_hold}</div></td>
        <td>${(h.non_overlapping||0).toLocaleString('en-IN')}</td>
        <td>${h.median_atr_pct==null?'–':num(h.median_atr_pct,3)+'%'}</td>
        <td class="${cost>1?'down':cost>0.2?'':'up'}"><b>${cost==null?'–':Rbit(cost)}</b></td>
        <td class="${(h.positive||0)>0?'up':'down'}">${h.positive||0} / ${h.n_patterns||0}</td>
        <td class="l">${h.measurable?(b.name?`${esc(b.name)} <span class="sub">${side} · ${Rbit(b.edge_net)} net${b.t!=null?` · t=${num(b.t,2)}`:''}</span>`:'<span class="sub">no pattern produced enough cases</span>'):`<span class="sub">${esc(h.blocker||'not measurable')}</span>`}</td></tr>`}).join('');
    out.innerHTML=`<div class="tw" style="margin-top:10px"><table>
      <thead><tr><th class="l">Horizon</th><th>~holds available</th><th>Median ATR</th><th>Round trip costs</th><th>Patterns positive</th><th class="l">Best net edge</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="note">${esc(d.note||'')} A rung marked not measurable does not have ${d.min_samples} non-overlapping holds in the history available, so no number is printed for it.</p>`;
  };
  const earnBlock=(e,title)=>{
    if(!e||e.error||e.n_known==null)return '';
    const a=e.across_results||{},c=e.clear_of_results||{};
    return `<section class="panel"><h2>${esc(title)}</h2>
      <p class="sub">Many people sell before results come out. This checks whether that would have helped.</p>
      <div class="tw"><table><thead><tr><th class="l">Group</th><th>n</th><th>Win rate</th><th>Net per trade</th><th>t</th></tr></thead><tbody>
        <tr><td class="l">Held through results</td><td>${a.n||0}</td><td>${pct(a.win,1,false)}</td>
          <td class="${(a.edge_net||0)>0?'up':'down'}"><b>${Rbit(a.edge_net)}</b></td><td class="sub">${num(a.t,2)}</td></tr>
        <tr><td class="l">No results in between</td><td>${c.n||0}</td><td>${pct(c.win,1,false)}</td>
          <td class="${(c.edge_net||0)>0?'up':'down'}"><b>${Rbit(c.edge_net)}</b></td><td class="sub">${num(c.t,2)}</td></tr>
      </tbody></table></div>
      <div class="tiles" style="margin-top:10px">
        <div class="tile"><b class="${(e.edge_net_difference||0)>0?'up':'down'}">${Rbit(e.edge_net_difference)}</b><span>difference in net edge</span></div>
        <div class="tile"><b>${esc(e.years_same_direction||'–')}</b><span>years pointing the same way</span></div>
      </div>
      <p class="note">${esc(e.reading)} ${esc(e.robustness||'')}</p>
      <p class="note">${esc(e.caveat||'')}</p></section>`};
  setTimeout(wire,0);
  m.innerHTML=`<header><div class="eyebrow">Do patterns work? · ${esc(d.market)} · measured ${esc(d.generated)}</div>${mseg}
    <h1>Do price patterns work? Mostly not</h1>
    <p class="sub" style="max-width:80ch">ZOSH took every pattern it tracks, pretended to act on it each time in the past, and took off trading costs. Then it compared the result with buying the same stock on a random nearby day.</p></header>
    ${(c=>c.trade+c.caution+c.demote?`<section class="panel"><h2>The short answer</h2><div class="tiles"><div class="tile"><b class="up">${c.trade}</b><span>held up after costs: beat a random day and made money</span></div>
      <div class="tile"><b>${c.caution}</b><span>no reliable edge: could be luck</span></div><div class="tile"><b class="down">${c.demote}</b><span>did worse than a random day, after costs</span></div></div>
      <p class="note">Counted over ${c.trade+c.caution+c.demote} patterns, up and down directions separately, from ${(d.events||0).toLocaleString('en-IN')} past cases in ${d.tickers} stocks over ${(d.years||[]).length} years. This is why ZOSH shows patterns as history and never as advice.</p></section>`:'')({trade:0,caution:0,demote:0,...(pol.counts||{})})}
    <details class="panel study"><summary><b>See the full study</b> <span class="sub">tables and test details, for people who like numbers</span></summary>
    <p class="note"><b>R</b> is the money risked on one trade: +0.10R means a gain of 10 paise for every ₹1 risked. <b>Edge</b> is how much better the pattern did than a random nearby day. <b>Net</b> is after costs. <b>n</b> is the number of past cases. <b>t</b> and <b>p</b> test for luck: t above 2, or p below 0.05, is unlikely to be luck.</p>
    <p class="note">Rules: ${esc(d.barrier)} hold, buy at the next open, sell at a gain of ${esc(M.target)} or a loss of ${esc(M.stop)}, cost ${num((d.cost_frac||0)*100,2)}% a round trip, years split at ${d.split_year||'–'}. ATR is the stock's normal daily range. P-values allow for the number of patterns tried (Benjamini-Hochberg).</p>
    <section class="panel"><h2>Being right often is not the same as making money</h2>
      <p class="sub">The same buys, with different points to sell. Take small profits and you are right more often, yet the losses are bigger, so you can be right most of the time and still lose money.</p>
      <div class="tw"><table><thead><tr><th class="l">Target : stop</th><th>Win rate</th><th>Break-even</th><th>Edge net of costs</th><th class="l"></th></tr></thead><tbody>
      ${dial.map(x=>`<tr><td class="l"><b>${esc(x.ratio)}</b></td><td>${pct(x.win,1,false)}</td><td class="sub">${pct(x.breakeven_win,1,false)}</td>
        <td class="${x.edge_net>0?'up':'down'}"><b>${Rbit(x.edge_net)}</b></td>
        <td class="l sub">${x.edge_net>0?'makes money':'loses money'}${x.win>0.6?' — and looks impressive':''}</td></tr>`).join('')}
      </tbody></table></div></section>
    <section class="panel"><h2>The main rules tested</h2><div class="tw"><table>
      <thead><tr><th class="l">Rule</th><th>n</th><th>Win rate</th><th>Edge vs control</th><th>Net</th><th>t</th><th>Holdout net</th></tr></thead><tbody>
      ${rules.map(r=>`<tr><td class="l"><b>${esc(r.rule)}</b></td><td>${(r.n||0).toLocaleString('en-IN')}</td><td>${pct(r.win,1,false)}</td>
        <td class="${r.edge>0?'up':'down'}">${Rbit(r.edge)}</td><td class="${r.edge_net>0?'up':'down'}"><b>${Rbit(r.edge_net)}</b></td>
        <td class="sub">${num(r.t,2)}</td><td class="${(r.edge_net_holdout||0)>0?'up':'down'}">${r.edge_net_holdout==null?'–':Rbit(r.edge_net_holdout)}</td></tr>`).join('')}
      </tbody></table></div></section>
    ${gap.length?`<section class="panel"><h2>Are these results too kind?</h2>
      <p class="sub">A price can open far below your stop-loss, so you lose more than planned. The first column ignores that; the second counts it.</p>
      <div class="tw"><table><thead><tr><th class="l">Rule</th><th>n</th><th>Ignoring gaps</th><th>Counting gaps</th><th>Difference</th></tr></thead><tbody>
      ${gap.map(g=>`<tr><td class="l">${esc(g.rule)}</td><td>${g.n}</td>
        <td>${Rbit(g.net_optimistic)}</td><td><b>${Rbit(g.net_gap_filled)}</b></td>
        <td class="down">${g.assumption_cost>0?Rbit(g.assumption_cost):'–'}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="note">The rest of this study counts gaps.</p></section>`:''}
    ${earnBlock(earnLW,'Does holding through company results hurt? (after a fall)')}
    ${earnBlock(earn,'Does holding through company results hurt? (all patterns)')}
    ${STATIC?'':`<section class="panel"><h2>The same pattern at every horizon</h2>
      <p class="sub" style="max-width:92ch">A pattern that works over a month has no obligation to work over five minutes. Each rung below is its own measurement — its own bars, its own barrier, its own matched control. Watch the <b>cost</b> column: a one-minute ATR is a few basis points, so the same round trip is worth <i>several R</i>, and that alone can sink a horizon no matter how good the win rate looks.</p>
      <div class="row"><input id="hzsym" placeholder="TCS.NS" style="min-width:150px" value="TCS.NS"><button id="hzgo">Measure the ladder</button><span class="sub" id="hzmsg">Intraday rungs fetch new data and take longer.</span></div>
      <div id="hzout"></div>
    </section>`}
    <section class="panel"><h2>Every pattern, both directions</h2>
      <p class="sub">EDGE: beat a random day by more than the costs, and unlikely to be luck. HURTS: did worse than a random day after costs, and unlikely to be luck. Anything else tells you nothing.</p>
      <div class="tw"><table><thead><tr><th class="l">Pattern</th><th>Side</th><th>n</th><th>Win</th><th>Edge</th><th>Net</th><th>p adj</th><th class="l">Verdict</th></tr></thead><tbody>
      ${pats.map(p=>`<tr><td class="l">${esc(p.name||p.pattern)}</td><td>${p.direction>0?'long':'short'}</td><td>${p.n}</td>
        <td>${pct(p.win,1,false)}</td><td class="${p.edge>0?'up':'down'}">${Rbit(p.edge)}</td>
        <td class="${p.edge_net>0?'up':'down'}"><b>${Rbit(p.edge_net)}</b></td><td class="sub">${p.p_adj==null?'–':num(p.p_adj,4)}</td>
        <td class="l ${vcol(p.verdict)}"><b>${esc(p.verdict)}</b></td></tr>`).join('')}
      </tbody></table></div></section>
    <section class="panel"><h2>Does it hold up over time?</h2>
      <p class="sub">The earlier years against the later years. A pattern that worked in only one of them is not to be trusted.</p>
      <div class="tw"><table><thead><tr><th class="l">Pattern</th><th>n first</th><th>Edge first half</th><th>n second</th><th>Edge second half</th><th class="l"></th></tr></thead><tbody>
      ${stab.map(s=>`<tr><td class="l">${esc(s.pattern)}</td><td>${s.n_discovery}</td><td class="${s.edge_discovery>0?'up':'down'}">${Rbit(s.edge_discovery)}</td>
        <td>${s.n_holdout}</td><td class="${s.edge_holdout>0?'up':'down'}">${Rbit(s.edge_holdout)}</td>
        <td class="l">${s.stable?'<b class="up">held up</b>':'<span class="sub">did not hold</span>'}</td></tr>`).join('')}
      </tbody></table></div></section>
    <section class="panel"><h2>${STATIC?'Which patterns held up after costs':'What the app is allowed to call'}</h2>
      <p class="sub">${STATIC?'Every pattern, sorted by what it did in years it had not seen, after costs. It describes the past; it is not a signal to buy or sell.':`The study writes a policy the scan engine obeys. A pattern the study rejected cannot be presented as a trade — it is labelled <b>Watch</b>.`} Source: ${esc(pol.source||'default')}.</p>
      <div class="tiles"><div class="tile"><b>${pol.counts&&pol.counts.trade||0}</b><span>${STATIC?'held up after costs':'tradeable'}</span></div>
        <div class="tile"><b>${pol.counts&&pol.counts.caution||0}</b><span>${STATIC?'no reliable edge':'caution (watch only)'}</span></div>
        <div class="tile"><b>${pol.counts&&pol.counts.demote||0}</b><span>${STATIC?'did worse than a random day, hidden':'demoted'}</span></div></div>
      <div class="tw"><table><thead><tr><th class="l">Pattern</th><th>Side</th><th>${STATIC?'Result':'Verdict'}</th><th>Net</th><th class="l">Why</th></tr></thead><tbody>
      ${(pol.rules||[]).slice().sort((a,b)=>(b.edge_net||-9)-(a.edge_net||-9)).map(r=>`<tr><td class="l">${esc(r.pattern)}</td><td>${r.direction>0?'long':'short'}</td>
        <td class="${r.verdict==='trade'?'up':r.verdict==='demote'?'down':''}"><b>${esc(STATIC?({trade:'held up',caution:'no reliable edge',demote:'worse than a random day'}[r.verdict]||r.verdict):r.verdict)}</b></td>
        <td>${r.edge_net==null?'–':Rbit(r.edge_net)}</td><td class="l sub">${esc(String(r.reason||'').replace(/p_adj=([\d.]+)/,(_,x)=>'p '+Number(x).toFixed(2)).replace('not statistically significant','could be luck'))}</td></tr>`).join('')}
      </tbody></table></div></section>
    <p class="note">${esc(pol.note||'')} ${STATIC?`How this is measured: <a href="${esc((STATIC.main||'').replace(/\/?$/,'/'))}methodology">methodology</a>.`:'Full write-up in docs/ACCURACY.md.'} Past results, not a forecast.</p></details>`;
  // bind after render: the ladder controls only exist once the page is drawn
  const hg=$('#hzgo');if(hg)hg.onclick=()=>drawLadder($('#hzsym').value.trim().toUpperCase());
  if($('#hzsym'))$('#hzsym').onkeydown=e=>{if(e.key==='Enter')$('#hzgo').click()};
}

// ---------- Real estate around the world ----------
// Numbeo (crowd-sourced, read 2 Oct 2026): gross rental yield centre/outside, price-to-rent and price-to-income.
// Price growth: Knight Frank Global House Price Index, 12 months to Q3 2025 (country level). Costs/rules: summary, check before buying.
const CITIES=[
 {c:'Pune',k:'India',cur:'INR',yc:3.04,yo:4.20,pr:32.9,pi:6.8,g:9.6,cost:7,tax:'Rent taxed at your slab after 30% deduction.',rule:'Stamp duty ~6% + 1% registration.'},
 {c:'Mumbai',k:'India',cur:'INR',yc:3.0,yo:3.8,pr:33.0,pi:27.2,g:9.6,cost:7,tax:'Rent taxed at your slab after 30% deduction.',rule:'Stamp duty ~6% + 1% registration.'},
 {c:'Bangalore',k:'India',cur:'INR',yc:4.3,yo:4.4,pr:23.3,pi:8.1,g:9.6,cost:7,tax:'Rent taxed at your slab after 30% deduction.',rule:'Stamp duty ~5–6% + 1% registration.'},
 {c:'Delhi',k:'India',cur:'INR',yc:2.8,yo:4.0,pr:35.2,pi:14.8,g:9.6,cost:7,tax:'Rent taxed at your slab after 30% deduction.',rule:'Stamp duty ~4–6% + 1% registration.'},
 {c:'Chennai',k:'India',cur:'INR',yc:2.4,yo:3.7,pr:42.5,pi:10.8,g:9.6,cost:8,tax:'Rent taxed at your slab after 30% deduction.',rule:'Stamp duty 7% + 2–4% registration.'},
 {c:'Dubai',k:'UAE',cur:'AED',yc:7.4,yo:8.2,pr:13.4,pi:8.3,g:null,cost:6,tax:'No income tax on rent or gains in the UAE (India still taxes them).',rule:'Foreigners can buy freehold in designated areas; 4% land department fee + ~2% agent.'},
 {c:'London',k:'UK',cur:'GBP',yc:3.4,yo:6.0,pr:29.6,pi:14.0,g:2.2,cost:10,tax:'UK taxes rent (20–45%); credit is given in India.',rule:'Stamp Duty Land Tax plus 5% for additional homes and 2% for non-residents.'},
 {c:'Singapore',k:'Singapore',cur:'SGD',yc:2.9,yo:2.8,pr:34.9,pi:22.8,g:5.6,cost:66,tax:'Rent taxed in Singapore (non-resident 24%).',rule:'Foreigners pay 60% Additional Buyer\'s Stamp Duty on homes, plus up to 6% buyer\'s stamp duty.'},
 {c:'New York',k:'USA',cur:'USD',yc:5.4,yo:10.2,pr:18.5,pi:12.1,g:1.3,cost:5,tax:'US taxes rent; 15% withheld on sale by a foreign seller (FIRPTA).',rule:'No ownership limits for foreigners; closing costs 2–5%, mansion tax from $1M.'},
 {c:'Toronto',k:'Canada',cur:'CAD',yc:4.2,yo:4.3,pr:23.7,pi:9.9,g:-2.6,cost:30,tax:'Canada taxes rent (25% withholding for non-residents).',rule:'Foreign buyers are largely barred from homes until 2027; Ontario adds a 25% non-resident speculation tax.'},
 {c:'Sydney',k:'Australia',cur:'AUD',yc:4.4,yo:4.6,pr:23.0,pi:13.1,g:7.2,cost:14,tax:'Australia taxes rent (non-resident rates from 30%).',rule:'Foreigners can\'t buy existing homes (Apr 2025–Mar 2027); new homes need approval and a ~9% foreign surcharge.'},
 {c:'Melbourne',k:'Australia',cur:'AUD',yc:5.5,yo:4.6,pr:18.3,pi:8.0,g:7.2,cost:13,tax:'Australia taxes rent (non-resident rates from 30%).',rule:'Foreigners can\'t buy existing homes (Apr 2025–Mar 2027); new homes need approval and Victoria\'s 8% foreign surcharge.'},
 {c:'Lisbon',k:'Portugal',cur:'EUR',yc:4.5,yo:5.7,pr:22.2,pi:19.4,g:17.7,cost:8,tax:'Portugal taxes rent at a flat ~25% for non-residents.',rule:'Transfer tax (IMT) up to ~7.5% plus 0.8% stamp duty; property no longer qualifies for the golden visa.'},
 {c:'Berlin',k:'Germany',cur:'EUR',yc:3.8,yo:4.5,pr:26.6,pi:10.1,g:2.4,cost:12,tax:'Germany taxes rent (from ~15% for non-residents).',rule:'6% transfer tax in Berlin + ~2% notary + agent ~3.6%.'},
 {c:'Tokyo',k:'Japan',cur:'JPY',yc:3.1,yo:3.9,pr:31.8,pi:11.4,g:8.0,cost:8,tax:'Japan taxes rent (20% withholding for non-residents).',rule:'No limits on foreign ownership; acquisition and registration taxes ~4–6%.'},
 {c:'Bangkok',k:'Thailand',cur:'THB',yc:3.2,yo:2.6,pr:30.9,pi:36.5,g:null,cost:6,tax:'Thailand taxes rent (15% withholding).',rule:'Foreigners can own condo units (49% of a building), not land.'},
 {c:'Kuala Lumpur',k:'Malaysia',cur:'MYR',yc:3.4,yo:5.3,pr:29.6,pi:9.3,g:0.1,cost:6,tax:'Malaysia taxes rent at 30% for non-residents.',rule:'Foreigners face a minimum purchase price (around RM1 million in KL).'}];
async function globalRE(host,D){let FX={rates:{},drift10y:{}};try{FX=await api('/api/fx')}catch(e){}
  const rate=c=>c==='INR'?1:FX.rates?.[c]??null;
  host.innerHTML=`<section class="panel"><div class="row" style="justify-content:space-between"><h2>Around the world</h2><div class="seg" id="gsort">${[['yo','Best rental yield'],['g','Price growth'],['pr','Cheapest vs rent']].map(([k,l],i)=>`<button data-k="${k}" class="${i?'':'on'}">${l}</button>`).join('')}</div></div>
    <p class="sub">How cities compare as places to own a rental flat. Yields and price-to-rent come from Numbeo's crowd-sourced data (read 2 Oct 2026); price growth is the country's last 12 months from Knight Frank's Global House Price Index (Q3 2025). Price-to-rent = years of rent to pay the price.</p>
    <div class="tw"><table id="gtab"></table></div><p class="note">Buying and foreign-ownership rules are a short summary and change often; check with a local lawyer before buying. Dubai and Bangkok have no Knight Frank country figure.</p></section>
  <section class="panel"><h2>Buy a flat abroad: what's left in rupees?</h2>
    <p class="sub">Indian residents can send up to $250,000 a person each financial year under the Liberalised Remittance Scheme (LRS). Above ₹10 lakh a year, 20% TCS is collected (you get it back as a tax credit). Indian loans can't fund it. India taxes the rent and the gain (12.5% after 24 months), with credit for foreign tax, and the property must be declared in Schedule FA every year.</p>
    <div class="form"><label class="sub">City<select id="ba_c">${CITIES.filter(x=>x.k!=='India').map((x,i)=>`<option value="${i}" ${x.c==(D.ba_c||'Dubai')?'selected':''}>${esc(x.c)}</option>`).join('')}</select></label>
      <label class="sub">Price (local currency)<input id="ba_p" type="number" value="${D.ba_p||1500000}"></label>
      <label class="sub">Rupees per unit<input id="ba_fx" type="number" step="0.0001" value=""></label>
      <label class="sub">Paid from savings %<input id="ba_dp" type="number" value="${D.ba_dp??100}"></label>
      <label class="sub">Local loan rate %<input id="ba_lr" type="number" step="0.1" value="${D.ba_lr??6}"></label>
      <label class="sub">Gross rent %/yr<input id="ba_y" type="number" step="0.1"></label>
      <label class="sub">Running costs %/yr<input id="ba_rc" type="number" step="0.1" value="${D.ba_rc??1.5}"></label>
      <label class="sub">Local tax on rent %<input id="ba_lt" type="number" step="1"></label>
      <label class="sub">Price rise %/yr<input id="ba_g" type="number" step="0.5"></label>
      <label class="sub">Currency vs ₹ %/yr<input id="ba_cv" type="number" step="0.1"></label>
      <label class="sub">Buying costs %<input id="ba_bc" type="number" step="0.5"></label>
      <label class="sub">Years<input id="ba_n" type="number" value="${D.ba_n||10}"></label>
      <label class="sub">Your slab %<input id="ba_s" type="number" value="${D.ba_s??30}"></label>
      <label class="sub">Or index fund at %/yr<input id="ba_alt" type="number" step="0.5" value="${D.ba_alt??11}"></label></div>
    <div id="ba_out"></div></section>`;
  let sortK='yo';const drawT=()=>{const L=CITIES.slice().sort((a,b)=>sortK==='pr'?a.pr-b.pr:((b[sortK]??-99)-(a[sortK]??-99)));
    $('#gtab').innerHTML=`<thead><tr><th class="l">City</th><th>Rental yield</th><th>Price to rent</th><th>Price to income</th><th>Price growth (12m)</th><th>Buying costs</th></tr></thead><tbody>${L.map(x=>`<tr><td class="l"><b>${esc(x.c)}</b><div class="sub">${esc(x.k)} · ${esc(x.cur)}${rate(x.cur)&&x.cur!=='INR'?` · ₹${num(rate(x.cur),x.cur==='JPY'?3:2)}`:''}</div></td><td><b>${num(x.yc,1)}%</b><div class="sub">${num(x.yo,1)}% outside centre</div></td><td>${num(x.pr,1)}</td><td>${num(x.pi,1)}</td><td class="${cls(x.g)}">${x.g==null?'–':pct(x.g/100,1)}</td><td>~${x.cost}%</td></tr><tr class="flagrow"><td colspan="6" class="l sub">${esc(x.rule)} ${esc(x.tax)}</td></tr>`).join('')}</tbody>`};
  document.querySelectorAll('#gsort button').forEach(b=>b.onclick=()=>{sortK=b.dataset.k;document.querySelectorAll('#gsort button').forEach(x=>x.classList.toggle('on',x===b));drawT()});drawT();
  const fill=()=>{const x=CITIES.filter(c=>c.k!=='India')[+$('#ba_c').value];$('#ba_fx').value=rate(x.cur)??'';$('#ba_y').value=x.yo;$('#ba_g').value=x.g??5;$('#ba_bc').value=Math.min(x.cost,70);
    $('#ba_lt').value={UAE:0,UK:20,Singapore:24,USA:25,Canada:25,Australia:30,Portugal:25,Germany:15,Japan:20,Thailand:15,Malaysia:30}[x.k]??20;$('#ba_cv').value=((FX.drift10y?.[x.cur]??0.03)*100).toFixed(1)};
  const calc=()=>{const v=id=>+$('#'+id).value||0;const fxr=v('ba_fx');if(!fxr){$('#ba_out').innerHTML='<div class="err">Enter how many rupees one unit of that currency costs.</div>';return}
    const x=CITIES.filter(c=>c.k!=='India')[+$('#ba_c').value];LS.set('pd_re',{...LS.get('pd_re',{}),ba_c:x.c,ba_p:v('ba_p'),ba_dp:v('ba_dp'),ba_lr:v('ba_lr'),ba_rc:v('ba_rc'),ba_n:v('ba_n'),ba_s:v('ba_s'),ba_alt:v('ba_alt')});
    const P=v('ba_p'),n=Math.max(1,Math.round(v('ba_n'))),dp=Math.min(100,v('ba_dp'))/100,lr=v('ba_lr')/100,g=v('ba_g')/100,cv=v('ba_cv')/100,y=v('ba_y')/100,rc=v('ba_rc')/100,lt=v('ba_lt')/100,bc=v('ba_bc')/100,sl=v('ba_s')/100,alt=v('ba_alt')/100;
    const loan=P*(1-dp),upLocal=P*dp+P*bc,upINR=upLocal*fxr,tcs=Math.max(0,upINR-1e6)*0.2;const usd=fxr/(rate('USD')||fxr);const lrsCap=250000*(rate('USD')||0);
    let value=P,bal=loan,fx=fxr,cash=0,cashINR=0;const emi=loan?loan*lr/(1-Math.pow(1+lr,-20)):0;
    for(let i=1;i<=n;i++){const rent=value*y,costs=value*rc,interest=bal*lr;const pre=rent-costs-interest;const ftax=Math.max(0,rent-costs)*lt;
      fx*=1+cv;const inrRent=(rent-costs)*fx;const itax=Math.max(0,inrRent*0.7*sl-ftax*fx);const net=(pre-ftax)*fx-itax-(loan?(emi-interest)*fx:0);cashINR=cashINR*(1+alt)+net;
      bal=Math.max(0,bal-(emi-interest));value*=1+g}
    const saleLocal=value*(1-0.02)-bal,saleINR=saleLocal*fx,costINR=upINR+(loan?loan*fxr:0)*0;const gainINR=value*0.98*fx-(P*(1+bc))*fxr;const cgt=Math.max(0,gainINR)*(n>2?0.125:sl)*1.04;
    const endINR=saleINR-cgt+cashINR,altINR=upINR*Math.pow(1+alt,n)-Math.max(0,upINR*Math.pow(1+alt,n)-upINR)*0.125*1.04;const irr=Math.pow(Math.max(endINR,1)/upINR,1/n)-1;
    $('#ba_out').innerHTML=`<div class="tiles"><div class="tile"><b>${LAKH(upINR)}</b><span>rupees to send (${num(dp*100,0)}% of price + ${num(bc*100,1)}% buying costs)</span></div>
      <div class="tile"><b class="${upINR>lrsCap?'down':''}">${!lrsCap?'–':upINR>lrsCap?Math.ceil(upINR/lrsCap)+' LRS years':'1 LRS year'}</b><span>LRS allows $250k${lrsCap?` (≈ ${LAKH(lrsCap)})`:''} per person a year: spread it over years or add co-owners</span></div>
      <div class="tile"><b>${LAKH(tcs)}</b><span>TCS collected up front (20% above ₹10 L; refunded as a tax credit)</span></div>
      <div class="tile"><b class="${endINR>=altINR?'up':'down'}">${LAKH(endINR)}</b><span>in rupees after ${n} years: sale after loan, costs and Indian tax, plus rent saved at ${num(alt*100,0)}%</span></div>
      <div class="tile"><b>${LAKH(altINR)}</b><span>the same rupees in an index fund at ${num(alt*100,0)}% (after 12.5% tax)</span></div>
      <div class="tile"><b class="${cls(irr)}">${pct(irr,1)}</b><span>yearly return in rupees (rough)</span></div></div>
      <p class="note">Rough model: rent net of running costs and local tax, Indian tax at your slab after the 30% deduction with credit for local tax, loan (if any) from a local lender over 20 years, 2% selling cost, Indian 12.5% tax on the rupee gain after 24 months. Currency move ${pct(cv,1)} a year ${FX.drift10y?.[x.cur]!=null?'= the last 10 years’ average vs the rupee':'(assumed)'}. Not modelled: local capital gains tax, vacancies, repairs, inheritance rules.</p>`};
  $('#ba_c').onchange=()=>{fill();calc()};document.querySelectorAll('[id^=ba_]').forEach(e=>{if(e.id!=='ba_c')e.oninput=calc});fill();calc()}

// ---------- Learning ----------
async function learningView(){
  const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading what the app has learned…</div>';
  let d;try{d=await api('/api/learning')}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  const M=d.memory||{},bs=M.by_source||{},rs=M.reasons||{},rmax=Math.max(1,...Object.values(rs));
  m.innerHTML=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Learning</div><h1>Did the predictions come true?</h1>
    <p class="sub" style="max-width:85ch">Every ${STATIC?'up/down pattern reading':'BUY/SELL signal'} is saved as a prediction. When its holding period ends, the app checks what actually happened. For each miss it looks for why: a market move, a one-day shock, trading against the trend, high volatility, results or news during the hold. Those outcomes adjust future signals. Patterns that keep failing are downgraded or set aside, and conditions that hurt a pattern become lessons. All of this runs on your Mac with no AI tokens.</p>
    <div class="row"><button class="primary" onclick="lrun('check')">Check outcomes now</button><button onclick="lrun('replay')">Replay last 7 years</button><span class="sub" id="lmsg">${M.updated?'Last updated '+esc(M.updated):'Nothing checked yet. Run the replay to give the app two years of real, out-of-sample memory to start with.'}</span></div></header>
  <div class="tiles">
    <div class="tile"><b>${M.n||0}</b><span>predictions checked</span></div>
    <div class="tile"><b class="${(M.hit_rate||0)>=(M.expected||1)?'up':'down'}">${M.n?pct(M.hit_rate,0,false):'–'}</b><span>came true (expected ${M.n?pct(M.expected,0,false):'–'})</span></div>
    <div class="tile"><b>${bs.live?bs.live.n:0}</b><span>live · ${bs.live?pct(bs.live.hit_rate,0,false)+' right':'none resolved yet'}</span></div>
    <div class="tile"><b>${bs.replay?bs.replay.n:0}</b><span>replayed · ${bs.replay?pct(bs.replay.hit_rate,0,false)+' right':'not run'}</span></div>
    <div class="tile"><b>${M.open||0}</b><span>still open</span></div>
    <div class="tile"><b>${(M.lessons||[]).length}</b><span>lessons learned</span></div>
  </div>
  <div class="grid">
    <section class="panel"><h2>Lessons learned</h2>${(M.lessons||[]).length?`<div class="news">${M.lessons.map(l=>`<div style="padding:8px 0;border-bottom:1px solid var(--line)">${esc(l.text)} <span class="sub">Future signals in that condition are lowered by ${Math.round(l.penalty*100)} points.</span></div>`).join('')}</div>`:'<div class="empty">No lesson yet. A lesson needs at least 8 checked predictions of a pattern, with at least 4 cases inside and outside the condition, and a hit rate at least 20 points lower inside it.</div>'}</section>
    <section class="panel"><h2>Why predictions missed</h2>${Object.keys(rs).length?`<div class="bars">${Object.entries(rs).map(([k,v])=>`<div><span>${esc(REASONS[k]||k)}</span><i style="width:${Math.round(100*v/rmax)}%"></i><span class="sub">${v}</span></div>`).join('')}</div><p class="note">One miss can have several reasons.</p>`:'<div class="empty">No misses checked yet.</div>'}</section>
  </div>
  <section class="panel" id="cfbox"><h2>Confidence model</h2><div class="loading"><div class="spin"></div></div></section>
  <section class="panel" id="expbox"><h2>Accuracy experiments</h2><div class="loading"><div class="spin"></div></div></section>
  <section class="panel"><h2>Track record by pattern</h2>${(M.by_pattern||[]).length?`<div class="tw"><table><thead><tr><th class="l">Pattern</th><th>Call</th><th>Market</th><th>Checked</th><th>Came true</th><th>Expected</th><th>Avg result</th><th class="l">Main miss reasons</th></tr></thead><tbody>${M.by_pattern.map(b=>`<tr><td class="l">${esc(b.pattern_name)}</td><td>${actChip(b.action)}</td><td>${{IN:'India',CRYPTO:'Crypto',MF:'Funds'}[b.market]||'US'}</td><td>${b.n}</td><td class="${b.hit_rate>=b.expected?'up':'down'}"><b>${pct(b.hit_rate,0,false)}</b></td><td class="sub">${pct(b.expected,0,false)}</td><td class="${cls(b.avg_realized)}">${pct(b.avg_realized)}</td><td class="l sub">${Object.entries(b.miss_reasons).sort((a,c)=>c[1]-a[1]).slice(0,3).map(([k,v])=>`${REASONS[k]||k} (${v})`).join(', ')}</td></tr>`).join('')}</tbody></table></div><p class="note">Avg result = average move in the predicted direction over the planned hold.</p>`:'<div class="empty">Nothing checked yet.</div>'}</section>
  <section class="panel"><h2>Recent outcomes</h2>${d.recent.length?`<div class="tw"><table><thead><tr><th class="l">Signal date</th><th class="l">Stock</th><th class="l">Pattern</th><th>Call</th><th>Hold</th><th>Result</th><th>Outcome</th><th class="l">Why (for misses)</th></tr></thead><tbody>${d.recent.map(r=>`<tr class="click" onclick="${link(r.ticker)}"><td class="l">${esc(r.date)}${r.source==='replay'?' <span class="mk">replay</span>':''}</td><td class="l"><b>${esc(r.ticker.replace(/\.NS$/,''))}</b></td><td class="l">${esc(r.pattern_name)}</td><td>${actChip(r.action)}</td><td>${r.hold_days}d</td><td class="${cls(r.realized)}">${pct(r.realized)}</td><td><span class="${r.status}">${r.status==='hit'?'Came true':'Missed'}</span></td><td class="l sub" style="white-space:normal;min-width:260px">${esc(r.reason_text||'')}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No outcomes yet.</div>'}</section>
  <section class="panel"><h2>Open predictions</h2>${d.open.length?`<div class="tw"><table><thead><tr><th class="l">Signal date</th><th class="l">Stock</th><th class="l">Pattern</th><th>Call</th><th>Hold</th><th>Entry</th><th>Expected</th></tr></thead><tbody>${d.open.map(r=>`<tr class="click" onclick="${link(r.ticker)}"><td class="l">${esc(r.date)}</td><td class="l"><b>${esc(r.ticker.replace(/\.NS$/,''))}</b></td><td class="l">${esc(r.pattern_name)}</td><td>${actChip(r.action)}</td><td>${r.hold_days}d</td><td>${num(r.entry)}</td><td>${pct(r.exp_win,0,false)} chance · median ${pct(r.exp_median)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">New predictions are logged at each scan.</div>'}</section>`;
  if(ST.job.running)watchJob(learningView);
  api('/api/experiments').then(x=>{const b=$('#expbox');if(!b)return;
    const runBtn=`<div><button onclick="api('/api/experiments/run',{method:'POST'}).then(()=>{refreshStatus();watchJob(learningView)})">Re-run experiments</button></div>`;
    if(!x||!x.sides){b.innerHTML=`<h2>Accuracy experiments</h2><div class="empty">${esc((x&&x.error)||'Not run yet. They run after the replay and after each learning check.')}</div>${runBtn}`;return}
    const yrs=x.years||[];
    const row=(t,inUse)=>`<tr><td class="l"><b>${esc(t.label)}</b>${t.why?`<div class="sub" style="font-size:.76rem">${esc(t.why)}</div>`:''}</td><td>${(t.n||0).toLocaleString()}<div class="sub">${pct(t.share,0,false)}</div></td><td>${pct(t.win,1,false)}</td><td class="${cls(t.avg)}">${pct(t.avg,2)}</td><td class="${cls(t.edge)}"><b>${pct(t.edge,2)}</b></td><td>${pct(t.beat,0,false)}</td><td class="down">${pct(t.p10,1)}</td><td>${t.years_tested?t.years_better+' of '+t.years_tested:'–'}</td>${yrs.map(y=>{const v=(t.by_year||{})[y]||{};return `<td class="${cls(v.edge)}">${v.n?pct(v.edge,1):'–'}</td>`}).join('')}<td class="l"><span class="vk ${inUse?'Kept':t.verdict==='No edge'?'Rejected':t.verdict}">${inUse?'In use':esc(t.verdict)}</span></td></tr>`;
    const side=(k,v)=>`<h3 style="margin:6px 0 0">${k} signals <span class="sub" style="font-weight:400">· ${v.n.toLocaleString()} past cases · ${v.trade?'used as trades':'not used as trades'}</span></h3>
      <div class="tw"><table class="exptab"><thead><tr><th class="l">Idea</th><th>Signals</th><th>Right</th><th>Avg return</th><th>Edge vs index</th><th>Beat index</th><th>Bad trade (1 in 10)</th><th>Years better</th>${yrs.map(y=>`<th>${y}</th>`).join('')}<th class="l">Verdict</th></tr></thead><tbody>${v.table.map(t=>row(t,false)).join('')}${v.combined?row({...v.combined,label:'Adopted rules together',why:'What live '+k+' signals now use.'},true):''}</tbody></table></div>`;
    const A=x.adopted||{},F={rs_ok:'relative strength filter',regime_ok:'market regime filter'},X={hold:'hold to the end',stop:'stop at 3 × ATR',trail:'trailing stop 3 × ATR'};
    const use=Object.entries(A).map(([k,v])=>`<b>${k}</b>: ${v.trade?`${v.filters.length?v.filters.map(f=>F[f]).join(' + '):'no filter'}, ${X[v.exit]}`:'shown as a caution only (no tested edge)'}`).join(' · ');
    b.innerHTML=`<div class="row" style="justify-content:space-between"><h2>Accuracy experiments</h2><span class="sub">run ${esc(x.run||'')} · ${x.n.toLocaleString()} past signals · unseen years ${yrs[0]}–${yrs[yrs.length-1]}</span></div>
    <p class="sub" style="margin:0">Each idea is tested only on years the patterns hadn't seen, with rules fixed in advance. <b>Edge vs index</b> is the return per trade minus what the index did over the same days, so ordinary market drift doesn't count. An idea is kept only if it raises that edge overall <i>and</i> in at least 70% of the years, while keeping at least a quarter of the signals.</p>
    ${Object.entries(x.sides).map(([k,v])=>side(k,v)).join('')}
    <p class="note">In use now: ${use}. "Right" = finished on the expected side. "Bad trade (1 in 10)" = the return that 10% of trades did worse than. Returns are per trade, before costs, checked on closing prices. Year columns show the edge vs the index.</p>${runBtn}`}).catch(()=>{});
  api('/api/confidence').then(cf=>{const b=$('#cfbox');if(!b)return;if(cf.error||!cf.calibration.length){b.innerHTML=`<h2>Confidence model</h2><div class="empty">${esc(cf.error||'Not trained yet.')}</div>`;return}
    const rows=cf.calibration.filter((r,i)=>i%5===0||r.n<200);
    b.innerHTML=`<h2>Confidence model</h2><p class="sub" style="max-width:85ch">Trained on ${cf.n.toLocaleString()} checked predictions. Every number below comes from years the model had not seen (each year scored by a model fitted on the other years). The average signal was right <b>${pct(cf.base_rate,0,false)}</b>. ${cf.best?`The best filter reached <b>${pct(cf.best.precision,0,false)}</b> on ${cf.best.n} cases.`:''} Higher thresholds give fewer, better signals, up to the point where too few cases remain to trust the number.</p>
    <div class="chart" style="height:240px"><canvas id="cC"></canvas></div>
    <div class="tw"><table><thead><tr><th>Score at least</th><th>Right on unseen years</th><th>Cases</th><th>Share of signals</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${Math.round(r.threshold*100)}%</td><td class="${r.precision>=cf.base_rate?'up':'down'}"><b>${pct(r.precision,0,false)}</b></td><td>${r.n.toLocaleString()}</td><td>${pct(r.coverage,1,false)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">What the model leans on most: ${cf.importance.slice(0,5).map(x=>`${esc({exp_win:'historical hit rate',strong:'Strong grade',log_n:'number of past cases',with_trend:'trading with the market trend',vol_high:'high volatility',agree:'other patterns agreeing',conflict:'patterns disagreeing',pattern_record:'record on unseen years',buy:'BUY vs SELL',us:'US vs India',log_hold:'holding period'}[x.feature]||x.feature)} (${x.weight>0?'+':''}${x.weight})`).join(', ')}.</p><div><button onclick="api('/api/confidence/train',{method:'POST'}).then(()=>{refreshStatus();watchJob(learningView)})">Retrain now</button></div>`;
    if(window.Chart){const ac=css('--accent'),ln=css('--line'),up=css('--up');Chart.defaults.color=css('--muted');
      charts.push(new Chart($('#cC'),{type:'line',data:{labels:cf.calibration.map(r=>Math.round(r.threshold*100)+'%'),datasets:[{label:'Right on unseen years',data:cf.calibration.map(r=>+(r.precision*100).toFixed(1)),borderColor:up,pointRadius:0,yAxisID:'y'},{label:'Cases',data:cf.calibration.map(r=>r.n),borderColor:ac,borderDash:[4,3],pointRadius:0,yAxisID:'y2'}]},
        options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},scales:{x:{title:{display:true,text:'confidence score at least'},grid:{display:false}},y:{title:{display:true,text:'% right'},grid:{color:ln}},y2:{position:'right',type:'logarithmic',title:{display:true,text:'cases'},grid:{display:false}}}}}))}
  }).catch(()=>{});
}
async function lrun(kind){const r=await api(kind==='replay'?'/api/learning/replay':'/api/learning/check',{method:'POST'});$('#lmsg').textContent=r.started?(kind==='replay'?'Replaying seven years for every stock (about half an hour)…':'Checking…'):(r.message||'Another job is running.');await refreshStatus();watchJob(learningView)}

// ---------- stock ----------
function rrPanel(x,mkt){if(!x)return '';const pm=x.peer_median||{},peers=mkt==='US'?'US':mkt==='CA'?'Canadian':mkt==='CRYPTO'?'crypto':mkt==='MF'?'mutual fund':'Indian',noun=mkt==='CRYPTO'?'coins':mkt==='MF'?'funds':'stocks',one=mkt==='CRYPTO'?'coin':mkt==='MF'?'fund':'stock';
  const cell=(rw,rk)=>{return `<div class="${x.risk===rk&&x.reward===rw?'on':''}">${x.risk===rk&&x.reward===rw?'● here':''}</div>`};
  return `<section class="panel"><div class="row" style="justify-content:space-between"><h2>Risk and past return</h2>${rrChip(x)}</div>
  <div class="rrwrap"><div style="display:flex;flex-direction:column;gap:8px"><div style="font-size:1.05rem"><b>${esc(x.verdict)}</b></div>
    <div class="rrgrid"><div class="h"></div><div class="h">Low risk</div><div class="h">Medium risk</div><div class="h">High risk</div>
      ${['High','Medium','Low'].map(rw=>`<div class="h" style="text-align:right">${rw} past return</div>${['Low','Medium','High'].map(rk=>cell(rw,rk)).join('')}`).join('')}</div>
    <p class="note" style="margin:0">Compared with ${x.peers||'the other'} ${peers} ${noun} the app tracks, split into thirds. It looks only at the past.</p></div>
  <div class="tw wrapt"><table><thead><tr><th class="l">Measure</th><th>This ${one}</th><th>Typical ${mkt==='MF'?'tracked':peers} ${one}</th></tr></thead><tbody>
    <tr><td class="l">Swings (1-year volatility)</td><td>${pct(x.vol,0,false)}</td><td class="sub">${pct(pm.vol,0,false)}</td></tr>
    <tr><td class="l">Worst fall from a peak (3 years)</td><td class="down">${pct(x.max_dd,0)}</td><td class="sub">${pct(pm.max_dd,0)}</td></tr>
    <tr><td class="l">Beta: % move when the index moves 1% (2 years)</td><td>${x.beta!=null?num(x.beta,2):'–'}</td><td class="sub">1.00 = like the index</td></tr>
    <tr><td class="l">Typical 3-month return (5 years)</td><td class="${cls(x.ret_median)}"><b>${pct(x.ret_median,1)}</b></td><td class="sub">${pct(pm.ret_median,1)}</td></tr>
    <tr><td class="l">A good quarter (1 in 4 did better)</td><td class="up">${pct(x.ret_good,1)}</td><td class="sub">${pct(pm.ret_good,1)}</td></tr>
    <tr><td class="l">A bad quarter (1 in 4 did worse)</td><td class="${cls(x.ret_bad)}">${pct(x.ret_bad,1)}</td><td class="sub"></td></tr>
    <tr><td class="l">3-month holds that ended up</td><td>${pct(x.up_share,0,false)}</td><td class="sub"></td></tr>
  </tbody></table></div></div>
  <p class="note">This describes the stock's character from its own past, not a forecast.</p></section>`}
// what the price on a stock page is: a close, or a mid-session price from a daytime refresh
// the day's price is the closing price only if the site was built after that market closed
// PRICEASOF-BEGIN
function priceAsOf(day,market,built,sym=''){const g=built?new Date(built.replace(' UTC','Z').replace(' ','T')):null;
  const mk=market!=='INDEX'?market:/^\^(NSE|BSE|CNX|INDIA)/.test(sym)?'IN':sym==='^GSPTSE'?'CA':'US';
  const [tz,close,where]={IN:['Asia/Kolkata','15:30','India'],US:['America/New_York','16:00','New York'],CA:['America/New_York','16:00','Toronto']}[mk]||[];
  if(g&&tz){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(g).map(x=>[x.type,x.value]));
    const at=p.hour+':'+p.minute;if(`${p.year}-${p.month}-${p.day}`===day&&at<close)return `Price at ${at} ${where} time today, before the close · next update after the market closes`}
  return `Closing price, ${new Date(day+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})} · updated after every market close`}
// PRICEASOF-END
// live price on the website: only when the build was given a quote service (PUBLIC_QUOTE_API)
function liveBadge(sym,C){const api=STATIC&&ST.quote_api;if(!api)return;
  const tick=async()=>{const el=$('#liveq');if(!el){clearInterval(liveT);liveT=null;return}
    try{const j=await fetch(`${api}/quote?symbols=${encodeURIComponent(sym)}`).then(r=>r.json());const q=j[sym];if(!q)return;
      const t=q.time?new Date(q.time*1000).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):'';
      el.innerHTML=`<b>Live ${C}${pnum(q.price)}</b> <span class="${cls(q.change)}">${pct(q.change,2)}</span> · ${esc(t)} <span title="Delayed quote from Yahoo Finance; may lag the exchange">(may be delayed)</span>`}catch(e){}};
  tick();liveT=setInterval(tick,60000)}
async function stockView(sym){
  const m=$('#main');m.innerHTML=`<div class="loading"><div class="spin"></div>Loading ${esc(sym)}: saved history plus any new days, then testing every pattern…</div>`;
  let r;try{r=await api('/api/analyze?symbol='+encodeURIComponent(sym))}catch(e){m.innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
  DPM=r.market==='CRYPTO'?30:21;
  const s=r.summary,sw=r.swing_summary,an=r.analogs||{},cal=r.calendar,H=r.patterns[0]?.horizon||20,C=r.currency;
  const order={Strong:0,Moderate:1,Weak:2,'No edge':3,'Too few':4};
  const pats=[...r.patterns].sort((a,b)=>order[a.grade]-order[b.grade]||a.p_value-b.p_value);
  const card=(p,forming)=>`<div class="card ${p.bias==='bullish'?'bull':p.bias==='bearish'?'bear':'neu'}"><div class="row" style="justify-content:space-between"><span class="eyebrow">${forming?'Forming':'Triggered'} · ${esc(p.family)}</span>${gchip(p.grade)}</div><h3>${esc(p.name)}</h3>${forming?`<div class="meta">${esc(p.forming_text)}</div>`:''}<div class="big">${p.n} past cases · ${pct(p.win,0,false)} higher after ${H}d <span class="sub">(normal ${pct(p.base_win,0,false)})</span></div><div class="meta">Median ${H}-day move ${pct(p.median)} · last seen ${esc((p.last_dates||[]).slice(-1)[0]||'–')}</div>${p.plan?`<div class="plan">${forming?'<span class="sub">If it triggers:</span> ':''}${planText(p.plan,!forming)}</div>`:''}${!forming&&p.confidence!=null?`<div class="learn"><div>${confChip(p.confidence)} Confidence model: chance this call is right, judged from how similar signals did on unseen years.</div></div>`:''}${fbox(p.filters)}${learnBox(p.learning)}${!forming&&p.plan?sizeBox(p.plan,s.last_close,C,p.confidence):''}${p.plan_long?`<div class="learn">${longText(p.plan_long)}</div>`:''}</div>`;
  const cur=sw.current;
  m.innerHTML=`
  <header style="display:flex;flex-direction:column;gap:8px">
    <div class="eyebrow">${esc(r.symbol)} · history ${esc(s.first_date)} to ${esc(s.last_date)} · ${s.sessions.toLocaleString('en-IN')} trading days saved</div>
    <div class="row" style="align-items:baseline;gap:16px"><h1>${esc(r.name||r.display)}</h1>${mk(r.market)}<span class="big">${C}${pnum(s.last_close)}</span><span class="big ${cls(s.day_ret)}">${pct(s.day_ret,2)}</span><span id="liveq" class="sub">${STATIC&&s.last_date?priceAsOf(s.last_date,r.market,STATIC.generated,r.symbol):''}</span>
      <span style="margin-left:auto;display:flex;flex-wrap:wrap;gap:8px"><button id="alb" aria-controls="alP" aria-expanded="false">Set price alert</button>${STATIC&&STATIC.main&&s.last_close?`<button id="shr" title="Share this stock's page; the link shows its price and last year">Share</button>`:''}${r.market!=='INDEX'?`<button id="wl">${r.in_watchlist?'Remove from watchlist':'Add to watchlist'}</button>`:''}</span></div>
  </header>
  <section class="panel" id="alP" hidden></section>
  <section class="panel"><div class="row" style="justify-content:space-between"><h2>Price chart</h2><div class="row">${pxSeg('tf',Object.entries(PX_TF).map(([k,v])=>[k,v[0]]),'D','One candle for each')}${pxSeg('rng',Object.keys(PX_RANGE).map(x=>[x,x]),'1Y','Dates shown')}</div></div>
    <div class="ctrls" id="pxind">${pxChecks(PX_PREF())}<a class="sub" href="#/charts?s=${encodeURIComponent(r.symbol)}">Compare charts side by side</a><a class="sub" href="#/test?s=${encodeURIComponent(r.symbol)}">Test a rule on this one</a><a class="sub" href="#/replay?s=${encodeURIComponent(r.symbol)}">Replay the past day by day</a></div>
    <div class="ctrls"><label class="sub">Mark past times this pattern appeared: <select id="pat"></select></label><label class="sub"><input type="checkbox" id="lv" checked> Prices where it often turned</label></div>
    ${findBar()}
    <div class="dr">${inkBar()}</div>
    <div id="lwc"><div class="lwc"><div class="loading" style="padding:20px"><div class="spin"></div>Loading full daily history…</div></div></div>${LWC_CREDIT}
    <div id="fno"></div>
    <div class="legend"><span><i style="background:var(--up)"></i>${STATIC?'went that way over the window':'came true over the hold'}</span><span><i style="background:var(--down)"></i>missed</span><span><i style="background:var(--muted)"></i>too recent / no direction</span><span>— average of last 50 days</span><span>- - average of last 200 days</span></div>
    <div class="evbox" id="evinfo">Click a marker to see what happened after that day.</div>
    <div class="lvls" id="lvls"></div></section>
  ${(F=>F&&(F.pe!=null||F.roe!=null||F.mcap!=null)?`<div class="tgrp"><h3 class="tgh">Company</h3><div class="tiles">${F.mcap!=null?`<div class="tile"><b>${bigMoney(F.mcap,C)}</b><span>market value${r.sector?' · '+esc(r.sector):''}</span></div>`:''}
    ${F.pe!=null?`<div class="tile"><b>${num(F.pe,1)}</b><span>P/E: years of profit in the price</span></div>`:''}${F.pb!=null?`<div class="tile"><b>${num(F.pb,1)}</b><span>P/B: price against what the company owns</span></div>`:''}
    ${F.roe!=null?`<div class="tile"><b class="${F.roe>=0.15?'up':F.roe<0?'down':''}">${pct(F.roe,1,false)}</b><span>return on equity: profit made on owners' money</span></div>`:''}${F.de!=null?`<div class="tile"><b class="${F.de>1.5?'down':''}">${num(F.de,2)}</b><span>debt to equity: borrowed for every 1 of owners' money</span></div>`:''}
    ${F.eg!=null?`<div class="tile"><b class="${cls(F.eg)}">${pct(F.eg,0)}</b><span>profit growth, latest quarter against a year earlier</span></div>`:''}</div></div>`:'')(r.fundamentals)}
  <div class="tgrp"><h3 class="tgh">Growth and income</h3><div class="tiles">
    <div class="tile"><b>${pct(s.cagr,1,false)}</b><span>growth a year${s.cagr_total!=null?', price only':''} (${num(s.multiple,1)}× in all)</span></div>
    ${s.cagr_total!=null?`<div class="tile"><b class="up">${pct(s.cagr_total,1,false)}</b><span>growth a year with dividends reinvested</span></div>
    <div class="tile" title="${esc((s.dividends||[]).slice().reverse().map(d=>d[0]+': '+C+d[1]).join('\n'))}"><b>${pct(s.div_yield,1,false)}</b><span>dividend yield (paid in the last 12 months${(s.dividends||[]).length?', latest '+C+num(s.dividends[s.dividends.length-1][1])+' on '+esc(s.dividends[s.dividends.length-1][0]):''})</span></div>`:''}
  </div></div>
  <div class="tgrp"><h3 class="tgh">Risk and trend</h3><div class="tiles">
    <div class="tile"><b>${pct(s.vol,0,false)}</b><span>how much it swings in a year (whole history)</span></div>
    <div class="tile"><b class="down">${pct(s.max_dd,0)}</b><span>worst fall from a high (whole history)</span></div>
    <div class="tile"><b class="${cls(s.current_dd)}">${pct(s.current_dd,1)}</b><span>from its highest close, ${C}${pnum(s.ath)}</span></div>
    <div class="tile"><b class="${cls(s.dist200)}">${pct(s.dist200,1)}</b><span>vs its 200-day average, ${C}${pnum(s.ma200,0)}</span></div>
    <div class="tile"><b>${num(s.rsi14,0)}</b><span>RSI: above 70 rose fast, below 30 fell fast</span></div>
    <div class="tile"><b>${s.beta!=null?num(s.beta,2):'–'}</b><span>Beta: usual % move when ${r.market==='US'?'S&P 500':r.market==='CA'?'S&P/TSX':r.market==='CRYPTO'?'Bitcoin':'NIFTY'} moves 1%</span></div>
    ${(O=>O&&O.deliv_pct!=null?`<div class="tile"><b class="${O.deliv_avg!=null?cls(O.deliv_pct-O.deliv_avg):''}">${pct(O.deliv_pct,0,false)}</b><span>share of trading bought to keep, on ${esc(O.date)}${O.deliv_avg!=null?' (usual: '+pct(O.deliv_avg,0,false)+')':''}</span></div>`:'')(r.official)}
  </div></div>
  ${rrPanel(r.riskreward,r.market)}
  ${STATIC?'':(()=>{const v=r.verdict||{label:'No signal',from:[],watch:[]};const top=r.today.filter(p=>p.plan).sort((a,b)=>({Strong:0,Moderate:1}[a.grade]??2)-({Strong:0,Moderate:1}[b.grade]??2))[0];
    return `<section class="panel verdict ${v.label==='Buy setup'?'vb':v.label==='Sell setup'?'vs':''}"><div class="eyebrow">${STATIC?'Pattern history (1–3 months)':'Swing signal (1–3 months)'} · worked out from ${esc(r.display)}'s own past, no AI</div><div class="vl">${esc(v.label)}</div>
    ${v.from.length?`<div class="sub">From: ${v.from.map(esc).join(', ')}</div>`:''}${top?`<div class="plan">${planText(top.plan,true)}</div>`:''}
    ${(v.suppressed||[]).length?`<div class="sub">Set aside by learning (past outcomes say no edge now): ${v.suppressed.map(esc).join(', ')}</div>`:''}
    ${!v.from.length&&v.watch.length?`<div class="sub">Close to triggering: ${v.watch.map(esc).join(', ')}.${STATIC?'':' The plan applies only once it triggers on a close.'}</div>`:''}
    ${!v.from.length&&!v.watch.length?'<div class="sub">No pattern with a proven record in this stock is active. History gives no edge right now.</div>':''}
    <div class="note">${STATIC?'A record of what followed this pattern in the past, for learning. It is not a recommendation to buy or sell, and past patterns often fail.':'Based only on what happened after the same pattern in the past. It can fail, and position size and stop-loss are your call. Not investment advice.'}</div></section>`})()}
  ${(r.data_notes||[]).length?`<p class="note">⚠ ${r.data_notes.map(esc).join(' ')}</p>`:''}
  ${STATIC?'':`<section class="panel"><h2>Right now</h2>
    ${r.today.length||r.forming.length?`<div class="cards">${r.today.map(p=>card(p,false)).join('')}${r.forming.map(p=>card(p,true)).join('')}</div>`:'<div class="empty">No price pattern appeared on the latest close, and none is close.</div>'}
    <div class="grid" style="margin-top:4px">
      <div><div class="eyebrow">Times it looked like this before</div><p>${an.n?`The last ${an.window} trading days look most like <b>${an.n}</b> earlier times. ${an.horizon} trading days after those, the stock was higher <b>${pct(an.win,0,false)}</b> of the time (after any day: ${pct(an.base_win,0,false)}). Typical move: <b class="${cls(an.median)}">${pct(an.median)}</b>.`:'No close look-alikes in this stock\'s history.'}</p></div>
      <div><div class="eyebrow">Big ups and downs (${pct(r.swing_threshold,0,false)} or more)</div><p>${cur?`Last turning point: a ${cur.last_leg==='up'?'peak':'low'} of ${C}${pnum(cur.pivot)} on ${esc(cur.since)}. Since then <b class="${cls(cur.move_since)}">${pct(cur.move_since)}</b>. `:''}Typical rally ${pct(sw.up_median,0)} over ${Math.round((sw.up_days||0)/30)} months; typical fall ${pct(sw.down_median,0)} over ${Math.round((sw.down_days||0)/30)} months.</p></div>
    </div>
  </section>`}
  <section class="panel"${STATIC?' hidden':''}><div class="row" style="justify-content:space-between"><h2>Ask Claude</h2><span class="sub">${ST.claude?'Reuses a saved long-term profile; only today\'s changes are sent':'Add an Anthropic API key in config.yaml to turn this on'}</span></div>
    <div class="row"><input id="askq" placeholder="Optional question, e.g. how did it behave after past results?"><button class="primary" id="askBtn" ${ST.claude?'':'disabled'}>Get Claude's read</button></div>
    <div id="askOut" class="claude"></div><div id="askMeta" class="note"></div></section>
  ${STATIC?'':`<section class="panel"><div class="row" style="justify-content:space-between"><h2>What happened next, the last times it looked like this</h2><select id="conesrc" class="ctrls"></select></div>
    <div class="chart" style="height:320px"><canvas id="cCone"></canvas></div><div id="conetxt" class="sub"></div></section>`}
  ${r.official&&(r.official.deals||[]).length?`<section class="panel"><h2>Large deals on ${esc(r.official.date)}</h2>${dealsTable(r.official.deals,false)}<p class="note">From the exchange's bulk and block deal filings.</p></section>`:''}
  <section class="panel" id="resbox"><h2>How it moved after past results</h2><div class="loading"><div class="spin"></div>Looking up past results dates…</div></section>
  <section class="panel" id="holdP"><h2>How holding it for years turned out</h2><div id="hold"><div class="loading"><div class="spin"></div></div></div></section>
  <section class="panel"><h2>Good and bad months, year by year</h2><div class="tw" id="heat"><div class="loading"><div class="spin"></div></div></div><p class="note">How much the price rose or fell in each month of each year. The bottom rows show the typical month, how often that month rose and how many years that is based on. A month still running, or that ended in the latest 30 days, is left out. With few years behind it, a month that looks good or bad is often just luck, and it does not say what the month will do next time.</p></section>
  <section class="panel"><h2>How far below its highest price it has been</h2><div class="chart sm"><canvas id="cD"></canvas></div></section>
  <div class="grid">
    <section class="panel" id="newsP"><div class="row" style="justify-content:space-between"><h2>News${r.market==='IN'?' & filings':''}</h2><span class="sub">last 3 days</span></div><div id="newsBox"><div class="loading"><div class="spin"></div>Fetching news…</div></div></section>
    <section class="panel" id="evP"><h2>Upcoming events</h2><div id="evBox"><div class="loading"><div class="spin"></div>Checking calendar…</div></div></section>
  </div>
  <section class="panel"><h2>Every pattern, tested on ${esc(r.display)}'s own history</h2><div class="tw"><table><thead><tr><th class="l">Pattern</th><th>${STATIC?'Past direction':'Swing signal'}</th><th>${STATIC?'Clearest period':'Best hold'}</th><th>Long term</th><th>Grade</th><th>Cases</th><th>Rose after ${H} days</th><th>On any day</th><th>Typical move, ${H} days</th><th>Rose after 1 month</th><th>Rose after 3 months</th><th>Luck test (p): lower is better</th><th>Last seen</th></tr></thead><tbody>${pats.map(p=>`<tr title="${esc(p.description)}"><td class="l">${arrow(p.bias)} ${esc(p.name)}<div class="sub">${esc(p.family)}</div></td><td>${actChip(p.plan?.action)||'<span class="sub">–</span>'}</td><td>${p.plan?`${p.plan.hold_days}d <span class="${cls(p.plan.median)}">${pct(p.plan.median)}</span>`:'<span class="sub">–</span>'}</td><td>${p.plan_long?`${actChip(p.plan_long.action)} ${months(p.plan_long.hold_days)}m <span class="${cls(p.plan_long.median)}">${pct(p.plan_long.median,0)}</span>`:'<span class="sub">–</span>'}</td><td>${gchip(p.grade)}</td><td>${p.n}</td><td><b>${pct(p.win,0,false)}</b></td><td class="sub">${pct(p.base_win,0,false)}</td><td class="${cls(p.median)}">${pct(p.median)}</td><td>${pct(p.by_h['20']?.win,0,false)}</td><td>${pct(p.by_h['63']?.win,0,false)}</td><td class="sub">${p.p_value!=null?p.p_value.toFixed(2):'–'}</td><td class="sub">${esc((p.last_dates||[]).slice(-1)[0]||'–')}</td></tr>`).join('')}</tbody></table></div>
  ${STATIC?'<p class="note">Worked out on prices up to 30 days ago. It does not say which patterns are showing now.</p>':''}
  <p class="note"><b>How to read this.</b> "Rose after ${H} days" is how often the stock was higher after the pattern; compare it with "On any day". If the two are close, the pattern told you nothing.</p>
  <details class="note"><summary>How the grades are worked out</summary><p>${STATIC?'Past direction and clearest period':'Signal and best hold'} appear only for Strong or Moderate patterns: ${STATIC?'Up':'BUY'} if past cases rose more often than normal, ${STATIC?'Down':'SELL'} if they fell. They use the period of 1 to 3 months (20 to 63 trading days) that differed most from an ordinary stretch. Long term is 6, 9 or 12 months, shown only when the difference passes a looser luck test (p ≤ 0.20). Strong: p ≤ 0.05, at least 15 cases, and the same direction in the earlier and later halves of history. Moderate: p ≤ 0.20 and consistent. Repeats within 10 days count once.</p></details></section>
  <div class="grid">
    <section class="panel"><h2>Month of year</h2><div class="chart"><canvas id="cM"></canvas></div><p class="note" id="moyN">The typical move in each month.</p></section>
    <section class="panel"><h2>Around the end of the month</h2><p>${C}1 held only on the last 2 and first 3 trading days of each month grew to <b class="big">${C}${num(cal.tom_growth,2)}</b>; on the other days it became <b class="big">${C}${num(cal.rest_growth,2)}</b>.</p><p class="sub">${cal.tom_p<0.05?'Unlikely to be luck alone':'This could be plain luck'} (p = ${num(cal.tom_p,3)}). Trading costs are not counted, and they would eat much of it.</p>
      <h2 style="margin-top:8px">Calendar years</h2><div class="chart sm"><canvas id="cY"></canvas></div></section>
  </div>
  <section class="panel"><h2>Its big rises and falls</h2>${STATIC&&sw.up_median!=null&&sw.down_median!=null?`<p class="sub">Moves of ${pct(r.swing_threshold,0,false)} or more. Typical rise ${pct(sw.up_median,0)} over ${Math.round((sw.up_days||0)/30)} months; typical fall ${pct(sw.down_median,0)} over ${Math.round((sw.down_days||0)/30)} months.</p>`:''}<div class="tw"><table><thead><tr><th class="l">From</th><th class="l">To</th><th>Start</th><th>End</th><th>Move</th><th>Days</th></tr></thead><tbody>${r.swings.slice().reverse().map(x=>`<tr><td class="l">${esc(x.from)}</td><td class="l">${esc(x.to)}</td><td>${num(x.start)}</td><td>${num(x.end)}</td><td class="${cls(x.change)}">${pct(x.change,0)}</td><td>${x.days}</td></tr>`).join('')}</tbody></table></div></section>
  ${an.n?`<section class="panel"><h2>The earlier times it looked most like now</h2><div class="tw wrapt"><table><thead><tr><th class="l">Period ending</th><th>How alike (1 = same)</th><th>Next ${an.horizon} trading days</th></tr></thead><tbody>${an.matches.map(x=>`<tr><td class="l">${esc(x.date)}</td><td>${num(x.corr,2)}</td><td class="${cls(x.fwd)}">${pct(x.fwd)}</td></tr>`).join('')}</tbody></table></div></section>`:''}
  <p class="note">The past does not have to repeat. This is information, not advice to buy or sell.</p>`;
  stockAlerts(r);
  drawStock(r);
  loadVisuals(r);
  liveBadge(r.symbol,C);
  const shr=$('#shr');if(shr)shr.onclick=async()=>{let url;try{url=new URL('stock/'+seoSlug(r),STATIC.main).href}catch(e){return}
    const title=({'^NSEI':'NIFTY 50','^BSESN':'BSE SENSEX','^NSEBANK':'NIFTY BANK','^GSPC':'S&P 500','^GSPTSE':'S&P/TSX Composite'}[r.symbol]||r.name||r.display)+' · ZOSH';
    if(navigator.share){try{await navigator.share({title,url});return}catch(e){if(e&&e.name==='AbortError')return}}
    try{await navigator.clipboard.writeText(url);shr.textContent='Link copied'}catch(e){prompt('Copy this link',url);return}
    setTimeout(()=>{shr.textContent='Share'},2000)};
  const wl=$('#wl');if(wl)wl.onclick=async()=>{const add=wl.textContent.startsWith('Add');await api('/api/watchlist',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({symbol:r.symbol,action:add?'add':'remove'})});wl.textContent=add?'Remove from watchlist':'Add to watchlist';refreshStatus()};
  $('#askBtn').onclick=async()=>{const b=$('#askBtn');b.disabled=true;$('#askOut').innerHTML='<div class="loading"><div class="spin"></div>Claude is reading…</div>';$('#askMeta').textContent='';
    try{const j=await api('/api/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({symbol:r.symbol,question:$('#askq').value})});$('#askOut').textContent=j.text;
      $('#askMeta').textContent=j.cached?'Reused a saved answer (no tokens used).':`${j.model} · ${j.usage?.input_tokens||0} in / ${j.usage?.output_tokens||0} out tokens · profile ${j.profile_cached?'reused from cache':'written now by '+j.profile_model}`;refreshStatus()}
    catch(e){$('#askOut').innerHTML=`<div class="err">${esc(e.message)}</div>`}b.disabled=false};
  api('/api/news?symbol='+encodeURIComponent(r.symbol)+'&name='+encodeURIComponent(r.name||r.display)).then(j=>{
    if(!$('#newsBox'))return;      // the visitor has moved to another page
    $('#newsBox').innerHTML=newsList(j.items,false);
    $('#evBox').innerHTML=j.events.length?`<div class="tw"><table><thead><tr><th class="l">Date</th><th class="l">Event</th></tr></thead><tbody>${j.events.map(e=>`<tr><td class="l">${esc(e.date)}</td><td class="l">${esc(e.purpose)}<div class="sub">${esc(e.details)}</div></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No scheduled results or board meetings found.</div>';
    if(STATIC&&!j.events.length&&$('#evP'))$('#evP').style.display='none';
  }).catch(e=>{if(!$('#newsBox'))return;
    if(STATIC){if($('#evP'))$('#evP').style.display='none';$('#newsBox').innerHTML=`<div class="empty">No news saved for this one today. Overnight news for the index stocks is on <a href="#/premarket">Before the open</a>.</div>`;return}
    $('#newsBox').innerHTML=`<div class="err">${esc(e.message)}</div>`;$('#evBox').innerHTML=''});
}
let LWC=null;
function lwcColors(){return{bg:css('--surface'),fg:css('--muted'),ln:css('--line'),up:css('--up'),dn:css('--down'),ac:css('--accent'),fgc:css('--fg'),mu:css('--muted')}}
// ---------- price charts: the sums (no page needed; tests/test_chart_tools.py checks them against pandas) ----------
// CHART-BEGIN
const PXM=(()=>{
  const day=864e5,ms=t=>Date.parse(t+'T00:00:00Z'),iso=x=>new Date(x).toISOString().slice(0,10);
  // the saved daily history as a list of candles; days with no close are left out
  const bars=d=>d.dates.map((t,i)=>{const c=d.c[i],o=d.o[i]??c;return{time:t,open:o,high:d.h[i]??Math.max(o,c),low:d.l[i]??Math.min(o,c),close:c,volume:d.v[i]||0,ma50:d.ma50[i],ma200:d.ma200[i]}}).filter(b=>b.close!=null);
  const periodOf=(t,tf)=>tf==='M'?t.slice(0,7):tf==='W'?iso(ms(t)-((new Date(ms(t)).getUTCDay()+6)%7)*day):t;     // weeks start on Monday
  // weekly or monthly candles: first open, highest high, lowest low, last close, all the volume; dated by the first trading day
  const group=(B,tf)=>{if(tf!=='W'&&tf!=='M')return B;const out=[];let key=null,g;
    for(const b of B){const k=periodOf(b.time,tf);if(k!==key){key=k;g={...b};out.push(g);continue}
      g.high=Math.max(g.high,b.high);g.low=Math.min(g.low,b.low);g.close=b.close;g.volume+=b.volume;g.ma50=b.ma50;g.ma200=b.ma200}
    return out};
  // each line is as long as its input, with null until there are enough candles
  const sma=(a,n)=>{let s=0;return a.map((v,i)=>{s+=v;if(i>=n)s-=a[i-n];return i>=n-1?s/n:null})};
  const ema=(a,n)=>{const k=2/(n+1),out=a.map(()=>null);let from=a.findIndex(v=>v!=null),e=0;if(from<0||a.length-from<n)return out;
    for(let i=from;i<from+n;i++)e+=a[i]/n;out[from+n-1]=e;for(let i=from+n;i<a.length;i++){e=a[i]*k+e*(1-k);out[i]=e}return out};
  // same formula as rsi() in indicators.py, so the chart ends on the number shown in the RSI tile
  const rsi=(a,n=14)=>{let up=0,dn=0;return a.map((v,i)=>{if(!i)return null;const d=v-a[i-1],u=Math.max(d,0),w=Math.max(-d,0);
    if(i===1){up=u;dn=w}else{up+=(u-up)/n;dn+=(w-dn)/n}return i<n?null:dn?100-100/(1+up/dn):up?100:50})};
  const macd=(a,f=12,s=26,g=9)=>{const x=ema(a,f),y=ema(a,s),line=a.map((_,i)=>x[i]!=null&&y[i]!=null?x[i]-y[i]:null),signal=ema(line,g);
    return{line,signal,hist:line.map((v,i)=>v!=null&&signal[i]!=null?v-signal[i]:null)}};
  const boll=(a,n=20,m=2)=>{const mid=sma(a,n),sd=mid.map((u,i)=>{if(u==null)return null;let q=0;for(let j=i-n+1;j<=i;j++)q+=(a[j]-u)**2;return Math.sqrt(q/n)});
    return{mid,hi:mid.map((u,i)=>u==null?null:u+m*sd[i]),lo:mid.map((u,i)=>u==null?null:u-m*sd[i])}};
  // volume by price: each day's volume spread evenly between that day's low and high
  const profile=(B,n=32)=>{const X=B.filter(b=>b.volume>0);if(!X.length)return null;const lo=Math.min(...X.map(b=>b.low)),hi=Math.max(...X.map(b=>b.high));if(!(hi>lo))return null;
    const step=(hi-lo)/n,vol=Array(n).fill(0);
    for(const b of X){const at=p=>Math.max(0,Math.min(n-1,Math.floor((p-lo)/step))),i=at(b.low),j=at(b.high),w=b.high-b.low;
      if(i===j||!(w>0)){vol[at((b.low+b.high)/2)]+=b.volume;continue}
      for(let k=i;k<=j;k++)vol[k]+=b.volume*Math.max(0,Math.min(b.high,lo+(k+1)*step)-Math.max(b.low,lo+k*step))/w}
    return{lo,step,vol,top:vol.indexOf(Math.max(...vol))}};
  // where a date falls among the candles; dates outside the history get a place before or after it, so
  // two charts can show the same dates even when one stock was listed later
  const indexOf=(B,t)=>{const n=B.length;if(n<2)return 0;const a=ms(B[0].time),z=ms(B[n-1].time),x=ms(t),gap=(z-a)/(n-1);
    if(x<=a)return (x-a)/gap;if(x>=z)return n-1+(x-z)/gap;let l=0,h=n-1;while(h-l>1){const m=(l+h)>>1;if(ms(B[m].time)<=x)l=m;else h=m}return l+(x-ms(B[l].time))/(ms(B[h].time)-ms(B[l].time))};
  const dateAt=(B,i)=>{const n=B.length;if(n<2)return B[0].time;const a=ms(B[0].time),z=ms(B[n-1].time),gap=(z-a)/(n-1);
    if(i<=0)return iso(a+i*gap);if(i>=n-1)return iso(z+(i-n+1)*gap);const l=Math.floor(i),p=ms(B[l].time);return iso(p+(ms(B[l+1].time)-p)*(i-l))};
  const back=(t,months)=>{const d=new Date(ms(t));d.setUTCMonth(d.getUTCMonth()-months);return iso(+d)};
  return{bars,group,periodOf,sma,ema,rsi,macd,boll,profile,indexOf,dateAt,back}})();
// CHART-END
const PX_RANGE={'6M':6,'1Y':12,'3Y':36,'5Y':60,'All':0},PX_TF={D:['Day','1Y'],W:['Week','3Y'],M:['Month','All']};   // each candle size opens on a range that fills the chart
const PX_IND=[['bb','Bollinger Bands','boll'],['rsi','RSI','rsi'],['macd','MACD','macd'],['vp','Volume by price','volprofile']];
const PX_PREF=()=>({bb:false,rsi:false,macd:false,vp:false,...LS.get('zosh_chart_ind',{})});
// the chart library's licence asks for this notice and a link to TradingView wherever its charts are shown
const LWC_CREDIT='<p class="lwcr">Charts: TradingView Lightweight Charts™. Copyright © 2023 TradingView, Inc. <a href="https://www.tradingview.com/" target="_blank" rel="noopener">https://www.tradingview.com/</a></p>';
const pxSeg=(id,items,on,label)=>`<div class="seg" id="${id}" role="group" aria-label="${label}">${items.map(([k,l])=>`<button type="button" data-r="${k}" class="${k===on?'on':''}" aria-pressed="${k===on}">${l}</button>`).join('')}</div>`;
const pxMark=(id,k)=>document.querySelectorAll(`#${id} button`).forEach(b=>{b.classList.toggle('on',b.dataset.r===k);b.setAttribute('aria-pressed',b.dataset.r===k)});
const pxChecks=I=>PX_IND.map(([k,l,g])=>`<span class="pxi"><label class="sub"><input type="checkbox" data-ind="${k}" ${I[k]?'checked':''}> ${l}</label>${infoBtn(g)}</span>`).join('');
const setTxt=(e,s)=>{if(!e)return;if(e.firstChild)e.firstChild.nodeValue=s;else e.textContent=s};      // changes the words without adding elements, so the page is not re-scanned on every mouse move
const bigNum=(v,C)=>C==='₹'||C===''?(v>=1e7?num(v/1e7,2)+' Cr':v>=1e5?num(v/1e5,1)+' lakh':num(v,0)):v>=1e9?num(v/1e9,2)+'B':v>=1e6?num(v/1e6,1)+'M':num(v,0);
// One price chart with its RSI and MACD strips underneath, kept in step with it. Used by the stock page and
// by Side-by-side charts and Chart replay. o: {tf, ind, cur, pct, onView(from,to), onHover(date), bars (instead of d), ref (a price that sets the decimals)}
function priceChart(host,d,o){
  const k=lwcColors(),C=o.cur||'',ind={...o.ind};let daily=o.bars||PXM.bars(d),tf=o.tf||'D',B=[],subs=[],busy=false,dead=false,prof=null,main,cs,vs,L={},calc={};
  host.innerHTML=`<div class="pxro" aria-live="off"> </div><div class="lwc"></div>`;
  const ro=host.querySelector('.pxro'),opts=()=>({autoSize:true,localization:{locale:'en-IN'},layout:{background:{color:k.bg},textColor:k.fg},grid:{vertLines:{color:k.ln},horzLines:{color:k.ln}},rightPriceScale:{borderColor:k.ln},timeScale:{borderColor:k.ln},crosshair:{mode:0}});
  main=LightweightCharts.createChart(host.querySelector('.lwc'),opts());
  const mkLine=(ch,color,style=0,width=1)=>ch.addLineSeries({color,lineWidth:width,lineStyle:style,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false});
  const put=(s,a)=>s.setData(B.map((b,i)=>a[i]==null?{time:b.time}:{time:b.time,value:a[i]}));      // gaps keep their place, so every strip has the same candles
  // prices far below 1 (some coins) need more decimals than the usual two
  const lastC=o.ref||(daily.length?daily[daily.length-1].close:1),dp=lastC>=1?2:Math.min(10,2+Math.ceil(-Math.log10(lastC||1))),fmt={priceFormat:{type:'price',precision:dp,minMove:+(10**-dp).toFixed(dp)}};
  cs=main.addCandlestickSeries({upColor:k.up,downColor:k.dn,borderVisible:false,wickUpColor:k.up,wickDownColor:k.dn,...fmt});
  vs=main.addHistogramSeries({priceFormat:{type:'volume'},priceScaleId:'vol',color:k.mu,priceLineVisible:false,lastValueVisible:false});
  main.priceScale('vol').applyOptions({scaleMargins:{top:0.82,bottom:0}});
  L.ma50=mkLine(main,k.ac);L.ma200=mkLine(main,k.fgc,2);
  const bbc=css('--c7'),l1=css('--c1'),l2=css('--c2');
  // volume by price: bars from the left edge, drawn under the candles
  cs.attachPrimitive({updateAllViews(){},paneViews:()=>[{zOrder:()=>'bottom',renderer:()=>({draw:t=>t.useBitmapCoordinateSpace(({context:x,bitmapSize:z,verticalPixelRatio:r})=>{
    if(!ind.vp||!prof)return;const max=prof.vol[prof.top];
    prof.vol.forEach((v,i)=>{if(!v)return;const a=cs.priceToCoordinate(prof.lo+(i+1)*prof.step),b=cs.priceToCoordinate(prof.lo+i*prof.step);if(a==null||b==null)return;
      x.fillStyle=i===prof.top?k.ac+'66':k.mu+'33';x.fillRect(0,Math.round(a*r),Math.round(z.width*.3*v/max),Math.max(1,Math.round((b-a)*r)-Math.max(1,Math.round(r))))})})})}]});
  const view=()=>main.timeScale().getVisibleLogicalRange();
  const inView=()=>{const v=view();if(!v||!B.length)return null;const i=Math.max(0,Math.ceil(v.from)),j=Math.min(B.length-1,Math.floor(v.to));return j>=i?[i,j]:null};
  // the visible days, day by day even on weekly or monthly candles
  const reprofile=()=>{prof=null;if(!ind.vp)return;const w=inView();if(!w)return;const a=B[w[0]].time,z=B[w[1]+1]?B[w[1]+1].time:'9999';prof=PXM.profile(daily.filter(b=>b.time>=a&&b.time<z))};
  const when=t=>{const x=new Date(t+'T00:00'),f=s=>x.toLocaleDateString('en-IN',s);return tf==='M'?f({month:'short',year:'numeric'}):(tf==='W'?'Week from ':'')+f({day:'numeric',month:'short',year:'numeric'})};
  let shown=-1;
  const read=i=>{if(i==null||!B[i])i=B.length-1;const b=B[i];if(!b)return;shown=i;const p=B[i-1],v=x=>num(x,dp);
    setTxt(ro,`${when(b.time)} · Open ${C}${v(b.open)} · High ${C}${v(b.high)} · Low ${C}${v(b.low)} · Close ${C}${v(b.close)}${p&&p.close>0?` (${pct(b.close/p.close-1,2)})`:''}${b.volume?` · Volume ${bigNum(b.volume,C)}`:''}`
      +(ind.bb&&calc.bb.hi[i]!=null?` · Bands ${C}${v(calc.bb.lo[i])} to ${C}${v(calc.bb.hi[i])}`:'')
      +(ind.vp?(prof?` · Most traded near ${C}${v(prof.lo+(prof.top+.5)*prof.step)}`:' · No trading volume to show by price'):''));
    subs.forEach(s=>s.read(i))};
  const idx=t=>{const i=Math.floor(PXM.indexOf(B,t)+1e-6);return i<0||i>B.length-1?null:i};
  const point=(i,skip)=>{busy=true;[{ch:main,s:cs,at:j=>B[j].close},...subs].forEach(x=>{if(x.ch===skip)return;const y=i==null?null:x.at(i);if(y==null)x.ch.clearCrosshairPosition();else x.ch.setCrosshairPosition(y,B[i].time,x.s)});busy=false;read(i)};
  // only the chart under the pointer speaks: the library also reports a hover when a chart is moved by its neighbour
  let over=false;host.onpointerenter=()=>{over=true};host.onpointerleave=e=>{over=false;if(e.pointerType==='touch'||dead)return;point(null,null);if(o.onHover)o.onHover(null)};
  const hover=ch=>p=>{if(busy||dead||!over)return;const i=p&&p.time&&p.point?B.findIndex(b=>b.time===p.time):-1;point(i<0?null:i,ch);if(o.onHover)o.onHover(i<0?null:B[i].time)};
  // the price scales are made equally wide, so a candle and its RSI sit on one vertical line
  const align=()=>{if(dead||!subs.length)return;const all=[main,...subs.map(s=>s.ch)],w=Math.max(...all.map(c=>c.priceScale('right').width()||0));all.forEach(c=>c.priceScale('right').applyOptions({minimumWidth:w}))};
  let tick=0;
  const moved=ch=>r=>{if(busy||dead||!r)return;busy=true;[main,...subs.map(s=>s.ch)].forEach(c=>{if(c!==ch)c.timeScale().setVisibleLogicalRange(r)});busy=false;
    if(!tick)tick=requestAnimationFrame(()=>{tick=0;if(dead)return;reprofile();align();read(shown);const v=view();if(v&&o.onView){const w=inView(),a=w&&B[w[0]].close;o.onView(PXM.dateAt(B,v.from),PXM.dateAt(B,v.to),a>0?B[w[1]].close/a-1:null)}})};
  main.timeScale().subscribeVisibleLogicalRangeChange(moved(main));main.subscribeCrosshairMove(hover(main));
  const strip=(name,build)=>{const box=document.createElement('div');box.className='pxs';box.innerHTML='<div class="pxsl"> </div><div class="pxsc"></div>';host.appendChild(box);
    const ch=LightweightCharts.createChart(box.querySelector('.pxsc'),opts()),s=build(ch),lab=box.querySelector('.pxsl');
    const it={ch,box,s:s.main,at:s.at,fill:s.fill,read:i=>setTxt(lab,s.text(i))};ch.timeScale().subscribeVisibleLogicalRangeChange(moved(ch));ch.subscribeCrosshairMove(hover(ch));subs.push(it)};
  const guide=(s,price)=>s.createPriceLine({price,color:k.mu,lineWidth:1,lineStyle:2,axisLabelVisible:false,title:''});
  const closes=()=>B.map(b=>b.close),fillBB=()=>{calc.bb=PXM.boll(closes());put(L.bbh,calc.bb.hi);put(L.bbm,calc.bb.mid);put(L.bbl,calc.bb.lo)};
  const drawInd=()=>{subs.forEach(s=>{s.ch.remove();s.box.remove()});subs=[];['bbh','bbm','bbl'].forEach(n=>{if(L[n]){main.removeSeries(L[n]);L[n]=null}});
    const keep=view();
    if(ind.bb){L.bbh=mkLine(main,bbc);L.bbm=mkLine(main,bbc,1);L.bbl=mkLine(main,bbc);fillBB()}
    if(ind.rsi)strip('rsi',ch=>{let a;const s=ch.addLineSeries({color:l1,lineWidth:2,priceLineVisible:false,lastValueVisible:true,priceFormat:{type:'custom',minMove:1,formatter:v=>String(Math.round(v))},autoscaleInfoProvider:()=>({priceRange:{minValue:0,maxValue:100}})});
      ch.priceScale('right').applyOptions({scaleMargins:{top:.16,bottom:.06}});const fill=()=>{a=PXM.rsi(closes());put(s,a)};fill();guide(s,70);guide(s,30);return{main:s,fill,at:i=>a[i],text:i=>`RSI (14 ${tf==='D'?'days':tf==='W'?'weeks':'months'}): ${a[i]==null?'–':num(a[i],0)}`}});
    if(ind.macd)strip('macd',ch=>{let m;const pf={priceFormat:fmt.priceFormat},h=ch.addHistogramSeries({priceLineVisible:false,lastValueVisible:false,...pf});
      const s=ch.addLineSeries({color:l1,lineWidth:2,priceLineVisible:false,lastValueVisible:false,...pf}),g=ch.addLineSeries({color:l2,lineWidth:1,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,...pf});
      const fill=()=>{m=PXM.macd(closes());h.setData(B.map((b,i)=>m.hist[i]==null?{time:b.time}:{time:b.time,value:m.hist[i],color:(m.hist[i]>=0?k.up:k.dn)+'88'}));put(s,m.line);put(g,m.signal)};fill();
      return{main:s,fill,at:i=>m.line[i],text:i=>`MACD (12, 26, 9): ${m.line[i]==null?'–':num(m.line[i],dp)} · signal line ${m.signal[i]==null?'–':num(m.signal[i],dp)}`}});
    main.timeScale().applyOptions({visible:!subs.length});subs.forEach((s,i)=>s.ch.timeScale().applyOptions({visible:i===subs.length-1}));      // the dates go under the lowest strip
    if(keep){busy=true;subs.forEach(s=>s.ch.timeScale().setVisibleLogicalRange(keep));busy=false}
    reprofile();read(shown<0?null:shown);requestAnimationFrame(align)};
  const fillMain=()=>{B=PXM.group(daily,tf);shown=-1;cs.setData(B.map(b=>({time:b.time,open:b.open,high:b.high,low:b.low,close:b.close})));
    vs.setData(B.map(b=>({time:b.time,value:b.volume,color:(b.close>=b.open?k.up:k.dn)+'55'})));put(L.ma50,B.map(b=>b.ma50));put(L.ma200,B.map(b=>b.ma200))};
  const load=()=>{busy=true;fillMain();busy=false;drawInd()};
  // other days for the same chart: the zoom stays, and the newest candle keeps its distance from the right edge
  const setBars=a=>{const v=view(),gap=v?v.to-(B.length-1):1;daily=a;api.last=a[a.length-1];api.first=a[0];busy=true;fillMain();if(ind.bb)fillBB();subs.forEach(s=>s.fill());
    if(v){const w=v.to-v.from,to=B.length-1+(gap>0&&gap<w?gap:1),q={from:to-w,to};[main,...subs.map(s=>s.ch)].forEach(c=>c.timeScale().setVisibleLogicalRange(q))}
    busy=false;reprofile();read(null)};
  const api={chart:main,candles:cs,box:host.querySelector('.lwc'),bars:()=>B,daily:()=>daily,dp,last:daily.length?daily[daily.length-1]:null,first:daily.length?daily[0]:null,
    // the candle that holds a given day
    barOf:t=>{const p=PXM.periodOf(t,tf),b=B[idx(t)];return b&&PXM.periodOf(b.time,tf)===p?b.time:null},sameBar:(t,bar)=>PXM.periodOf(t,tf)===PXM.periodOf(bar,tf),
    show(from,to){if(B.length<2)return;const r={from:PXM.indexOf(B,from),to:PXM.indexOf(B,to)};if(r.to>r.from)main.timeScale().setVisibleLogicalRange(r)},
    range(name,end){if(B.length<2)return;const z=end||api.last.time,m=PX_RANGE[name],a=m?PXM.back(z,m):daily[0].time,i=PXM.indexOf(B,a),e=PXM.indexOf(B,z);
      main.timeScale().setVisibleLogicalRange({from:end?i:Math.max(0,i),to:e+Math.max(1,(e-i)*.012)})},
    setTf(t){tf=t;load()},setBars,toggle(n,on){ind[n]=on;drawInd();if(n==='vp')main.applyOptions({})},
    percent(on){cs.priceScale().applyOptions({mode:on?2:0})},hoverAt(t){point(t==null?null:idx(t),null)},
    remove(){if(dead)return;dead=true;if(tick)cancelAnimationFrame(tick);subs.forEach(s=>s.ch.remove());main.remove()}};
  load();if(o.pct)api.percent(true);return api}

// ---------- patterns found on a price chart by a method the visitor picks (no page needed; tests/test_chart_shapes.py) ----------
// SHAPES-BEGIN
const SHP=(()=>{
  const LAG=30;      // days left out at the end: SEBI's circular of 8 May 2026 bars using the latest 30 days of prices in education to suggest what a price may do
  const AHEAD={D:20,W:13,M:6},FEW=15;      // candles looked ahead for "what came next"; under this many cases a share says nothing
  const SIZE={s:2.5,m:4.5,l:8};      // a turn counts once the price has moved this many average daily ranges the other way
  const METHODS=[['swing','Turning points'],['trend','Trend lines'],['double','Double tops and bottoms'],['hs','Head and shoulders'],['tri','Triangles, wedges and channels'],['candle','Candlestick patterns'],['harm','Harmonic patterns (XABCD)'],['gap','Gaps'],['fib','Fibonacci levels']];
  const KIND={
    hh:['Higher high','A peak above the peak before it.'],lh:['Lower high','A peak below the peak before it.'],
    hl:['Higher low','A dip that stopped above the dip before it.'],ll:['Lower low','A dip that went below the dip before it.'],
    up:['Line under the dips','Joins dips that no later close fell clearly below.'],dn:['Line over the peaks','Joins peaks that no later close rose clearly above.'],
    dt:['Double top','Two peaks at nearly the same price, then a close below the dip between them.'],db:['Double bottom','Two dips at nearly the same price, then a close above the peak between them.'],
    hst:['Head and shoulders','Three peaks with the middle one highest, then a close below the line joining the two dips.'],hsb:['Inverse head and shoulders','Three dips with the middle one lowest, then a close above the line joining the two peaks.'],
    asc:['Ascending triangle','Peaks at one price while the dips rise.'],desc:['Descending triangle','Dips at one price while the peaks fall.'],sym:['Symmetrical triangle','Peaks fall and dips rise towards each other.'],
    rw:['Rising wedge','Peaks and dips both rise, and the gap between them narrows.'],fw:['Falling wedge','Peaks and dips both fall, and the gap between them narrows.'],
    rng:['Range','Peaks at one price and dips at another, side by side.'],cu:['Rising channel','Peaks and dips rise together.'],cd:['Falling channel','Peaks and dips fall together.'],
    doji:['Doji','Opened and closed at nearly the same price.'],ham:['Hammer','After a fall: a small body with a long tail below it.'],star:['Shooting star','After a rise: a small body with a long tail above it.'],
    eu:['Engulfing, rising','A rising candle that covers the falling one before it. Often called a bullish engulfing.'],ed:['Engulfing, falling','A falling candle that covers the rising one before it. Often called a bearish engulfing.'],
    ms:['Morning star','After a fall: a long falling candle, a small one, then one that wins back over half.'],es:['Evening star','After a rise: a long rising candle, a small one, then one that gives back over half.'],
    sol:['Three rising candles','Three good-sized rising candles, each closing higher. Often called three white soldiers.'],crow:['Three falling candles','Three good-sized falling candles, each closing lower. Often called three black crows.'],
    gar:['Gartley','B goes back about 62% of X to A, and D about 79%.'],bat:['Bat','B goes back 38 to 50% of X to A, and D about 89%.'],but:['Butterfly','B goes back about 79% of X to A, and D goes 27% beyond X.'],crab:['Crab','B goes back 38 to 62% of X to A, and D goes 62% beyond X.'],
    gu:['Gap up','The lowest price is above the highest price of the candle before.'],gd:['Gap down','The highest price is below the lowest price of the candle before.'],
    fib:['Fibonacci levels','Shares of the latest large move, from one turning point to the next.']};
  const MARK={doji:'D',ham:'H',star:'SS',eu:'E',ed:'E',ms:'MS',es:'ES',sol:'3',crow:'3'},FIBS=[0,.236,.382,.5,.618,.786,1];
  // the candles a finder may use: finished ones from before the last 30 days. They are the first ones of B, so a place in one is the same place in the other
  const usable=(B,tf)=>{if(!B.length)return[];const cut=new Date(Date.parse(B[B.length-1].time+'T00:00:00Z')-LAG*864e5).toISOString().slice(0,10);
    return B.filter((b,i)=>tf==='W'||tf==='M'?B[i+1]&&B[i+1].time<=cut:b.time<=cut)};
  // average range of the last 14 candles, from that day backwards only
  const atr=B=>{const R=B.map((b,i)=>i?Math.max(b.high,B[i-1].close)-Math.min(b.low,B[i-1].close):b.high-b.low);let s=0;return R.map((v,i)=>{s+=v;if(i>=14)s-=R[i-14];return s/Math.min(i+1,14)})};
  // turning points, high and low by turns: {i, p, k: 1 for a peak or -1 for a dip, seen: the candle at which it was clear that the price had turned}
  const swings=(B,size)=>{const A=atr(B),k=SIZE[size]||SIZE.m,out=[];let dir=0,hi=0,lo=0;
    const far=(a,z,up)=>{let m=a;for(let j=a+1;j<=z;j++)if(up?B[j].high>B[m].high:B[j].low<B[m].low)m=j;return m};
    for(let i=1;i<B.length;i++){const b=B[i],t=k*A[i];if(b.high>B[hi].high)hi=i;if(b.low<B[lo].low)lo=i;if(!(t>0))continue;
      if(dir>=0&&i>hi&&B[hi].high-b.close>=t){out.push({i:hi,p:B[hi].high,k:1,seen:i});dir=-1;lo=far(hi+1,i,false)}
      else if(dir<=0&&i>lo&&b.close-B[lo].low>=t){out.push({i:lo,p:B[lo].low,k:-1,seen:i});dir=1;hi=far(lo+1,i,true)}}
    return out};
  const at=(a,b)=>{const m=(b[1]-a[1])/(b[0]-a[0]);return i=>a[1]+m*(i-a[0])};      // the straight line through two [place, price] points
  const pt=s=>[s.i,s.p];
  // first close beyond a line, looked for from a turning point onwards; null when the price first leaves by the other side, or too late.
  // A pattern is dated by the later of that close and the candle at which its last turn was clear, so its results use nothing unknown at the time
  const leaves=(B,from,seen,limit,line,side,stop)=>{for(let j=from+1;j<=Math.min(B.length-1,from+limit);j++){const c=B[j].close;if(side*(c-line(j))>0)return Math.max(j,seen);if(side*(c-stop(j))<0)return null}return null};
  // S: {kind, from, done, lines:[[a,b,dash?,ext?]], fills:[[points]], labels:[[point,text,above?]]}
  const find={
    swing:(B,z)=>{const P=swings(B,z);return P.slice(2).map((s,n)=>{const kind=s.k>0?(s.p>P[n].p?'hh':'lh'):(s.p>P[n].p?'hl':'ll');
      return{kind,from:P[n+1].i,done:s.seen,lines:[[pt(P[n+1]),pt(s)]],fills:[],labels:[[pt(s),kind.toUpperCase(),s.k>0]]}})},
    trend:(B,z)=>{const n=B.length,A=atr(B),slack=.5*A[n-1],P=swings(B,z).filter(s=>s.i>=n-300),out=[];
      for(const side of[-1,1]){const Q=P.filter(s=>s.k===side);let best=null;
        for(let a=0;a<Q.length;a++)for(let b=a+1;b<Q.length;b++){if(Q[b].i-Q[a].i<10)continue;const L=at(pt(Q[a]),pt(Q[b]));let ok=true;
          for(let j=Q[a].i;j<n&&ok;j++)ok=side*(B[j].close-L(j))<=slack;if(!ok)continue;
          const touch=Q.filter(s=>s.i>=Q[a].i&&Math.abs(s.p-L(s.i))<=slack),score=touch.length*1000+Q[b].i-Q[a].i;if(!best||score>best.score)best={score,a:Q[a],b:Q[b],touch}}
        if(best)out.push({kind:side<0?'up':'dn',from:best.a.i,done:Math.max(...best.touch.map(s=>s.seen)),n:best.touch.length,lines:[[pt(best.a),pt(best.b),false,true]],fills:[],labels:best.touch.map(s=>[pt(s),'•',side>0])})}
      return out},
    double:(B,z)=>{const P=swings(B,z),out=[];for(let n=0;n+3<P.length;n++){const[o,a,m,b]=P.slice(n,n+4),k=a.k,h=Math.min(k*a.p,k*b.p)-k*m.p;
        if(!(h>0)||Math.abs(a.p-b.p)>.2*h||k*(a.p-o.p)<.8*h)continue;const top=k*Math.max(k*a.p,k*b.p),done=leaves(B,b.i,b.seen,Math.round((b.i-a.i)*1.5)+5,()=>m.p,-k,()=>top);if(done==null)continue;
        const s0=[a.i-(m.i-a.i),0];const q=Math.max(o.i,s0[0]),x=[q,at(pt(o),pt(a))(q)],end=[done,B[done].close];
        out.push({kind:k>0?'dt':'db',from:a.i,done,lines:[[x,pt(a)],[pt(a),pt(m)],[pt(m),pt(b)],[pt(b),end],[pt(m),[done,m.p],true]],fills:[[pt(a),pt(m),pt(b)]],labels:[[pt(a),'1',k>0],[pt(b),'2',k>0]]})}
      return out},
    hs:(B,z)=>{const P=swings(B,z),out=[];for(let n=0;n+5<P.length;n++){const[o,l,d,h,e,r]=P.slice(n,n+6),k=h.k,L=at(pt(d),pt(e)),H=k*(h.p-L(h.i)),a=k*(l.p-L(l.i)),b=k*(r.p-L(r.i));
        if(!(H>0)||a<.25*H||b<.25*H||a>.85*H||b>.85*H||Math.abs(a-b)>.35*H||k*(l.p-o.p)<.5*a)continue;const t=(h.i-l.i)/(r.i-h.i);if(t<.4||t>2.5)continue;
        const done=leaves(B,r.i,r.seen,r.i-l.i,L,-k,()=>h.p);if(done==null)continue;
        out.push({kind:k>0?'hst':'hsb',from:l.i,done,lines:[[pt(l),pt(d)],[pt(d),pt(h)],[pt(h),pt(e)],[pt(e),pt(r)],[pt(r),[done,B[done].close]],[[l.i,L(l.i)],[done,L(done)],true]],
          fills:[[[l.i,L(l.i)],pt(l),pt(d)],[pt(d),pt(h),pt(e)],[pt(e),pt(r),[r.i,L(r.i)]]],labels:[[pt(l),'Shoulder',k>0],[pt(h),'Head',k>0],[pt(r),'Shoulder',k>0]]})}
      return out},
    tri:(B,z)=>{const P=swings(B,z),A=atr(B),out=[];for(let n=0;n+4<P.length;n++){const Q=P.slice(n,n+5),three=Q.filter((_,i)=>i%2===0),two=[Q[1],Q[3]],k=Q[0].k,a=Q[0].i,b=Q[4].i;
        // the side with three turns is joined first to last, and its middle turn has to be near that line
        const X=at(pt(three[0]),pt(three[2])),Y=at(pt(two[0]),pt(two[1])),top=k>0?X:Y,bot=k>0?Y:X,w0=top(a)-bot(a),w1=top(b)-bot(b);
        if(!(w0>0)||!(w1>.08*w0)||Math.abs(three[1].p-X(three[1].i))>.2*w0)continue;
        let ok=true;for(let j=a;j<=b&&ok;j++)ok=B[j].close<=top(j)+.12*w0&&B[j].close>=bot(j)-.12*w0;if(!ok)continue;
        const u=(top(b)-top(a))/w0,d=(bot(b)-bot(a))/w0,r=w1/w0,flat=.2;let kind;
        if(r<=.7)kind=Math.abs(u)<flat&&d>0?'asc':Math.abs(d)<flat&&u<0?'desc':u<0&&d>0?'sym':u>0?'rw':'fw';
        else if(r<=1.3)kind=Math.abs(u)<flat*1.5&&Math.abs(d)<flat*1.5?'rng':u>0&&d>0?'cu':u<0&&d<0?'cd':null;
        if(!kind)continue;
        // where the lines meet a triangle is over; everything else gets as long again as it took to build
        const meet=r<1?a+(b-a)/(1-r):Infinity,limit=Math.min(b-a,Math.floor(meet)-b);let done=null,j=b+1;
        for(;j<=Math.min(B.length-1,b+limit);j++)if(B[j].close>top(j)||B[j].close<bot(j)){done=Math.max(j,Q[4].seen);break}
        if(done==null)continue;
        out.push({kind,from:a,done,out:B[j].close>top(j)?1:-1,lines:[[[a,top(a)],[j,top(j)]],[[a,bot(a)],[j,bot(j)]]],fills:[[[a,top(a)],[j,top(j)],[j,bot(j)],[a,bot(a)]]],labels:[]})}
      return out},
    harm:(B,z)=>{const P=swings(B,z),out=[],near=(v,a,b=a,t=.05)=>v>=a-t&&v<=b+t;for(let n=0;n+4<P.length;n++){const[x,a,b,c,d]=P.slice(n,n+5),xa=Math.abs(a.p-x.p),ab=Math.abs(b.p-a.p),bc=Math.abs(c.p-b.p),cd=Math.abs(d.p-c.p);
        const B1=ab/xa,C=bc/ab,D=Math.abs(d.p-a.p)/xa,E=cd/bc;if(!near(C,.382,.886))continue;
        const kind=near(B1,.618)&&near(D,.786)?'gar':near(B1,.382,.5)&&near(D,.886)?'bat':near(B1,.786)&&near(D,1.27,1.27,.08)?'but':near(B1,.382,.618)&&near(D,1.618,1.618,.1)?'crab':null;
        if(!kind||E<1)continue;
        out.push({kind,from:x.i,done:d.seen,lines:[[pt(x),pt(a)],[pt(a),pt(b)],[pt(b),pt(c)],[pt(c),pt(d)],[pt(x),pt(b),true],[pt(b),pt(d),true]],fills:[[pt(x),pt(a),pt(b)],[pt(b),pt(c),pt(d)]],labels:[x,a,b,c,d].map((s,i)=>[pt(s),'XABCD'[i],s.k>0])})}
      return out},
    candle:B=>{const out=[],body=b=>Math.abs(b.close-b.open),up=b=>b.close>b.open,dn=b=>b.close<b.open;
      const add=(kind,i,n,above)=>{const top=Math.max(...B.slice(i-n+1,i+1).map(b=>b.high)),low=Math.min(...B.slice(i-n+1,i+1).map(b=>b.low));
        out.push({kind,from:i-n+1,done:i,lines:[],fills:[],labels:[[[i-(n-1)/2,above?top:low],MARK[kind],above]]})};
      for(let i=11;i<B.length;i++){const b=B[i],p=B[i-1],o=B[i-2],r=b.high-b.low;if(!(r>0))continue;let avg=0,ar=0;for(let j=i-10;j<i;j++){avg+=body(B[j])/10;ar+=(B[j].high-B[j].low)/10}if(!(avg>0))continue;
        const x=body(b),lowT=Math.min(b.open,b.close)-b.low,topT=b.high-Math.max(b.open,b.close),fell=n=>B[i-n].close<B[i-n-5].close,rose=n=>B[i-n].close>B[i-n-5].close;      // the five candles before the pattern
        if(x<=.08*r&&r>=.7*ar)add('doji',i,1,true);
        else if(lowT>=2*x&&topT<=.12*r&&r>=.7*ar&&fell(1))add('ham',i,1,false);
        else if(topT>=2*x&&lowT<=.12*r&&r>=.7*ar&&rose(1))add('star',i,1,true);
        if(up(b)&&dn(p)&&b.open<=p.close&&b.close>=p.open&&x>avg&&x>body(p))add('eu',i,2,false);
        if(dn(b)&&up(p)&&b.open>=p.close&&b.close<=p.open&&x>avg&&x>body(p))add('ed',i,2,true);
        const mid=(o.open+o.close)/2;
        if(i>12&&body(o)>avg&&body(p)<.35*body(o)){if(dn(o)&&up(b)&&b.close>mid&&Math.max(p.open,p.close)<mid&&fell(3))add('ms',i,3,false);if(up(o)&&dn(b)&&b.close<mid&&Math.min(p.open,p.close)>mid&&rose(3))add('es',i,3,true)}
        const T=[o,p,b];if(T.every(q=>body(q)>.6*avg)){if(T.every(up)&&p.close>o.close&&b.close>p.close&&p.open>=o.open&&b.open>=p.open)add('sol',i,3,false);if(T.every(dn)&&p.close<o.close&&b.close<p.close&&p.open<=o.open&&b.open<=p.open)add('crow',i,3,true)}}
      return out},
    gap:B=>{const A=atr(B),out=[];for(let i=1;i<B.length;i++){const b=B[i],p=B[i-1],up=b.low>p.high,dn=b.high<p.low;if(!up&&!dn)continue;const lo=up?p.high:b.high,hi=up?b.low:p.low;if(hi-lo<.25*A[i-1])continue;
        let j=i+1;while(j<B.length&&(up?B[j].low>lo:B[j].high<hi))j++;const shut=j<B.length?j:null,z=shut??B.length-1;
        out.push({kind:up?'gu':'gd',from:i-1,done:i,shut,lines:[[[i-1,lo],[z,lo]],[[i-1,hi],[z,hi]]],fills:[[[i-1,lo],[z,lo],[z,hi],[i-1,hi]]],labels:[]})}
      return out},
    fib:(B,z)=>{const P=swings(B,z);if(P.length<2)return[];const[a,b]=P.slice(-2);
      return[{kind:'fib',from:a.i,done:b.seen,lines:[[pt(a),pt(b),true],...FIBS.map(f=>{const p=b.p+(a.p-b.p)*f;return[[a.i,p],[b.i,p],false,true]})],fills:[],labels:[],levels:FIBS.map(f=>[f,b.p+(a.p-b.p)*f]),a,b}]}};
  const plain=['trend','fib'],sized=m=>m!=='candle'&&m!=='gap';      // plain: drawings of the present state, with no past cases to count
  // B: every candle shown. Patterns that overlap one already taken are left out for the ones built from turning points, so a case is counted once
  const run=(B,tf,method,size)=>{const U=usable(B,tf);if(U.length<30||!find[method])return{U,list:[]};let last=-1;
    return{U,list:find[method](U,size).filter(s=>{if(!['double','hs','tri','harm'].includes(method))return true;if(s.from<last)return false;last=s.done;return true})}};
  const mid=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(s[(n-1)>>1]+s[n>>1])/2:null};
  // what came next: for each kind, how often the close was higher some candles after the pattern was complete, next to the same count from every candle
  const after=(U,list,tf)=>{const H=AHEAD[tf]||AHEAD.D,mv=i=>i+H<U.length&&U[i].close>0?U[i+H].close/U[i].close-1:null,sum=a=>{const v=a.filter(x=>x!=null);return{n:v.length,up:v.filter(x=>x>0).length,mid:mid(v)}};
    const kinds=[...new Set(list.map(s=>s.kind))].map(kind=>{const L=list.filter(s=>s.kind===kind);return{kind,found:L.length,last:L.reduce((a,b)=>b.done>a.done?b:a),...sum(L.map(s=>mv(s.done)))}});
    const order=Object.keys(KIND);return{H,kinds:kinds.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)),any:sum(U.map((_,i)=>mv(i)))}};
  return{LAG,AHEAD,FEW,SIZE,METHODS,KIND,mark:k=>MARK[k]||(/^[hl][hl]$/.test(k)?k.toUpperCase():''),FIBS,usable,atr,swings,find,run,after,plain,sized}})();
// ---------- lines and shapes the visitor draws: the sums ----------
const DRW=(()=>{
  // name, one word for each point to place, what the button shows
  const TOOL={line:['Trend line',['where it starts','where it ends']],ray:['Ray',['where it starts','a second point it goes through']],level:['Price level',['a price']],
    channel:['Channel',['where one side starts','where that side ends','a point on the other side']],box:['Box',['one corner','the opposite corner']],fib:['Fibonacci',['where the move started','where the move ended']],
    measure:['Measure',['where to start','where to stop']],note:['Note',['where the note goes']],
    tri:['Triangle',['the first corner','the second corner','the third corner']],dbl:['Double top or bottom',['the start','the first top or bottom','the turn between them','the second top or bottom','the end']],
    hs:['Head and shoulders',['the start','the first shoulder','the first dip','the head','the second dip','the second shoulder','the end']],
    abcd:['ABCD',['A','B','C','D']],xabcd:['XABCD',['X','A','B','C','D']],wave:['Five waves (1 to 5)',['the start','wave 1','wave 2','wave 3','wave 4','wave 5']]};
  const LINES=['line','ray','level','channel','box','fib','measure','note'],SHAPES=['tri','dbl','hs','abcd','xabcd','wave'],COLOURS=['blue','green','red','orange','purple'],MAX=100;
  const need=k=>TOOL[k][1].length,isDate=t=>/^\d{4}-\d\d-\d\d$/.test(t)&&!isNaN(Date.parse(t));
  // anything read back from the browser or a backup file is checked before it is drawn
  const clean=a=>(Array.isArray(a)?a:[]).filter(d=>d&&Object.hasOwn(TOOL,d.k)&&Array.isArray(d.p)&&d.p.length===need(d.k)&&d.p.every(q=>Array.isArray(q)&&isDate(q[0])&&typeof q[1]==='number'&&isFinite(q[1]))).slice(0,MAX)
    .map(d=>({k:d.k,p:d.p.map(q=>[q[0],q[1]]),c:COLOURS.includes(d.c)?d.c:'blue',...(d.k==='note'?{t:String(d.t??'').slice(0,80)}:{})}));
  // a split changes every past price. The close saved with the drawings says by how much, and the drawings move with it
  const anchor=B=>{const b=B[Math.max(0,B.length-6)];return b?[b.time,b.close]:null};      // not the newest day: its price can still change
  const rescale=(D,ref,B)=>{const b=Array.isArray(ref)&&B.find(x=>x.time===ref[0]),f=b&&ref[1]>0?b.close/ref[1]:1;return !(f>0)||Math.abs(f-1)<.02?D:D.map(d=>({...d,p:d.p.map(([t,p])=>[t,p*f])}))};
  // screen points in, what to draw out: lines [x1,y1,x2,y2,dash], fills, labels [x,y,text,above]. w is the width of the chart
  const reach=(a,b,w)=>{if(a[0]===b[0])return[a[0],b[1]>=a[1]?1e4:-1e4];const x=b[0]>a[0]?Math.max(w,b[0]):Math.min(0,b[0]);return[x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])]};
  const chain=q=>q.slice(1).map((b,i)=>[...q[i],...b]);
  const figure=(k,q,w)=>{const F={lines:[],fills:[],labels:[]},peak=i=>q[i][1]<=(q[i-1]||q[i+1])[1],tag=(i,s)=>F.labels.push([...q[i],s,peak(i)]);
    if(q.length<2&&k!=='level'&&k!=='note')return F;
    if(k==='line')F.lines=chain(q);
    else if(k==='ray')F.lines=[[...q[0],...reach(q[0],q[1],w)]];
    else if(k==='level')F.lines=[[0,q[0][1],w,q[0][1]]];
    else if(k==='box'||k==='measure'){const[[a,b],[c,d]]=q;F.fills=[[[a,b],[c,b],[c,d],[a,d]]];F.lines=k==='box'?[[a,b,c,b],[c,b,c,d],[c,d,a,d],[a,d,a,b]]:[[a,b,c,d]]}
    else if(k==='channel'){F.lines=[[...q[0],...q[1]]];if(q[2]){const m=q[1][0]===q[0][0]?0:(q[1][1]-q[0][1])/(q[1][0]-q[0][0]),o=q[2][1]-(q[0][1]+m*(q[2][0]-q[0][0])),a=[q[0][0],q[0][1]+o],b=[q[1][0],q[1][1]+o];
      F.lines.push([...a,...b],[q[0][0],q[0][1]+o/2,q[1][0],q[1][1]+o/2,true]);F.fills=[[q[0],q[1],b,a]]}}
    else if(k==='fib'){const a=Math.min(q[0][0],q[1][0]),b=Math.max(q[0][0],q[1][0]);F.lines=[[...q[0],...q[1],true],...SHP.FIBS.map(f=>{const y=q[1][1]+(q[0][1]-q[1][1])*f;return[a,y,Math.max(b,a+60),y]})]}
    else if(k==='tri'){F.lines=chain(q[2]?[...q,q[0]]:q);if(q[2])F.fills=[q]}
    else if(k!=='note'){F.lines=chain(q);
      if(k==='dbl'){if(q[3]){F.fills=[q.slice(1,4)];F.lines.push([...q[2],(q[4]||q[3])[0],q[2][1],true])}[1,3].forEach((i,n)=>q[i]&&tag(i,String(n+1)))}
      if(k==='hs'){if(q[4]){F.lines.push([...q[2],...q[4],true]);F.fills=[q.slice(2,5)]}[[1,'Shoulder'],[3,'Head'],[5,'Shoulder']].forEach(([i,s])=>q[i]&&tag(i,s))}
      if(k==='xabcd'){if(q[2]){F.fills.push(q.slice(0,3));F.lines.push([...q[0],...q[2],true])}if(q[4]){F.fills.push(q.slice(2,5));F.lines.push([...q[2],...q[4],true])}}
      if(k==='abcd'||k==='xabcd'||k==='wave'){const L=k==='abcd'?'ABCD':k==='xabcd'?'XABCD':'012345';q.forEach((_,i)=>tag(i,L[i]))}}
    return F};
  const away=(x,y,[a,b,c,d])=>{const u=c-a,v=d-b,l=u*u+v*v,t=l?Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/l)):0;return Math.hypot(x-a-t*u,y-b-t*v)};
  // shares of the move before it, for the letters of ABCD and XABCD
  const ratios=(k,p)=>{const m=(i,j)=>Math.abs(p[j]-p[i]),r=(a,b)=>b>0?a/b:null;return k==='abcd'?[['BC of AB',r(m(1,2),m(0,1))],['CD of BC',r(m(2,3),m(1,2))]]:k==='xabcd'?[['AB of XA',r(m(1,2),m(0,1))],['BC of AB',r(m(2,3),m(1,2))],['CD of BC',r(m(3,4),m(2,3))],['AD of XA',r(m(1,4),m(0,1))]]:[]};
  return{TOOL,LINES,SHAPES,COLOURS,MAX,need,reach,clean,anchor,rescale,figure,away,ratios}})();
// SHAPES-END
const DR_KEY='zosh_draw',DR_ICON={line:'<path d="M3 13 13 3"/><circle cx="3" cy="13" r="1.5"/><circle cx="13" cy="3" r="1.5"/>',ray:'<path d="M3 12 15 4"/><circle cx="3" cy="12" r="1.5"/><circle cx="9" cy="8" r="1.5"/>',level:'<path d="M1 8h14"/><circle cx="8" cy="8" r="1.5"/>',channel:'<path d="M2 9 12 2M4 14l10-7"/>',box:'<rect x="2.5" y="4" width="11" height="8"/>',fib:'<path d="M2 3h12M2 6.5h12M2 9.5h12M2 13h12"/>',measure:'<path d="M3 13V3m0 0L1.5 5M3 3l1.5 2M3 13h10m0 0-2-1.5M13 13l-2 1.5"/>',note:'<path d="M3 3h10M8 3v10"/>'};
// the row of drawing tools and the pattern finder, above the chart on a stock page
function inkBar(){const b=(k,l)=>`<button type="button" data-dr="${k}" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">${DR_ICON[k]}</svg>${l}</button>`;
  return `<div class="drb" id="drb" role="group" aria-label="Draw on the chart">${DRW.LINES.map(k=>b(k,DRW.TOOL[k][0])).join('')}<select id="drs" aria-label="Draw a pattern shape"><option value="">Pattern shapes</option>${DRW.SHAPES.map(k=>`<option value="${k}">${DRW.TOOL[k][0]}</option>`).join('')}</select></div>
    <div class="drx" id="drx"><input id="drt" maxlength="80" placeholder="Write your note" aria-label="Note text" hidden>
      <span class="drc" id="drc" role="group" aria-label="Colour">${DRW.COLOURS.map(c=>`<button type="button" data-c="${c}" aria-label="${c[0].toUpperCase()+c.slice(1)}" aria-pressed="false"><i class="dc-${c}"></i></button>`).join('')}</span>
      <label class="sub"><input type="checkbox" id="drg"> Snap to candles</label><button type="button" id="drd">Delete</button><button type="button" id="dru">Undo</button><button type="button" id="drh" aria-pressed="false">Hide</button><button type="button" id="drz">Clear all</button></div><div class="drm" id="drm" role="status"> </div>`}
const findBar=()=>`<div class="ctrls" id="fnb"><label class="sub">Find patterns with: <select id="fnm"><option value="">None</option>${SHP.METHODS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label><span class="row" id="fnzb" hidden><span class="sub">Size of the moves</span>${pxSeg('fnz',[['s','Small'],['m','Medium'],['l','Large']],'s','Size of the moves')}</span></div>`;
// draws on a priceChart: the visitor's own lines and shapes, and the patterns a method found
function chartInk(PX,sym,C,dp){
  const box=PX.box,ts=PX.chart.timeScale(),cs=PX.candles,phone=()=>innerWidth<700,col={blue:css('--c1'),green:css('--up'),red:css('--down'),orange:css('--c2'),purple:css('--c7')},bg=css('--surface'),fg=css('--fg');
  let all=LS.get(DR_KEY,{});if(!all||typeof all!=='object'||Array.isArray(all))all={};
  const daily=PX.daily(),mine=Object.hasOwn(all,sym)?all[sym]:{};
  let D=DRW.rescale(DRW.clean(mine&&mine.d),mine&&mine.r,daily),undo=[],tool=null,draft=null,placed=0,sel=-1,drag=null,down=null,block=false,hidden=false,redraw=()=>{},found=[],on=null,colour='blue',snap=LS.get('zosh_draw_snap',true)!==false;
  const say=t=>setTxt($('#drm'),t),money=p=>`${C}${num(p,dp)}`;
  const save=()=>{let store=LS.get(DR_KEY,{});if(!store||typeof store!=='object'||Array.isArray(store))store={};if(D.length)store[sym]={d:D,r:DRW.anchor(daily)};else delete store[sym];
    try{localStorage.setItem(DR_KEY,JSON.stringify(store))}catch(e){say('This browser blocked saving (private window or storage full). Your drawings stay until you leave the page.')}};
  const keep=()=>{undo.push(JSON.stringify(D));if(undo.length>40)undo.shift()};
  // a date and price to a place on the screen, and back
  const place=t=>{const B=PX.bars(),n=B.length,x=PXM.indexOf(B,t);if(x<0||x>n-1+1e-6){const bar=PX.barOf(t);return bar?B.findIndex(b=>b.time===bar):Math.round(x)}return Math.floor(x+1e-6)};
  const xy=([t,p])=>[ts.logicalToCoordinate(place(t)),cs.priceToCoordinate(p)];
  const seen=q=>q.every(v=>v[0]!=null&&v[1]!=null);
  const timeOf=i=>{const B=PX.bars();return i>=0&&i<B.length?B[i].time:PXM.dateAt(B,i)};
  const where=(e,near)=>{const r=box.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;return{x,y,in:x>=0&&x<ts.width()&&y>=0&&y<box.clientHeight-(ts.options().visible===false?0:ts.height()),near:near||(e.pointerType==='touch'?20:7)}};
  const pick=(w,touch)=>{const i=ts.coordinateToLogical(w.x),b=PX.bars()[i];let p=cs.coordinateToPrice(w.y);
    if(snap&&b){const c=[b.open,b.high,b.low,b.close].map(v=>[Math.abs(cs.priceToCoordinate(v)-w.y),v]).sort((a,z)=>a[0]-z[0])[0];if(c[0]<=(touch?24:12))p=c[1]}return[timeOf(i),p]};
  const words=(d,q)=>{const P=d.p.map(x=>x[1]);
    if(d.k==='level')return[[6,q[0][1]-5,money(P[0]),'left']];
    if(d.k==='note')return[[q[0][0],q[0][1],d.t||'Note','note']];
    if(d.k==='fib')return SHP.FIBS.map(f=>[Math.min(q[0][0],q[1][0])+4,q[1][1]+(q[0][1]-q[1][1])*f-3,`${num(f*100,1)}%  ${money(P[1]+(P[0]-P[1])*f)}`,'left']);
    if(d.k==='measure'){const a=place(d.p[0][0]),b=place(d.p[1][0]),days=Math.round(Math.abs(Date.parse(d.p[1][0])-Date.parse(d.p[0][0]))/864e5),up=q[1][1]<=q[0][1];
      const move=`${P[1]<P[0]?'-':'+'}${money(Math.abs(P[1]-P[0]))}`,span=`${days} day${days===1?'':'s'}`;
      return[[(q[0][0]+q[1][0])/2,up?q[1][1]-10:q[1][1]+20,[P[0]>0?pct(P[1]/P[0]-1,1):'',phone()&&P[0]>0?'':move,phone()?span:`${Math.abs(b-a)} candle${Math.abs(b-a)===1?'':'s'}, ${span}`].filter(Boolean).join(' · '),'tag']]}
    return[]};
  // ---- painting. One painter for the visitor's drawings and the found patterns, in ordinary screen pixels
  const text=(x,s,a,b,how,c,me)=>{x.font=`${how==='tag'||how==='note'?'600 12px':'600 11px'} Inter,system-ui,sans-serif`;x.textAlign=how==='left'?'left':'center';x.textBaseline='alphabetic';
    if(how==='tag'||how==='note'){const w=x.measureText(s).width+14;let l=a-w/2;if(how==='tag')l=Math.max(2,Math.min(ts.width()-w-2,l));x.fillStyle=bg;x.strokeStyle=c;x.lineWidth=me&&how==='note'?2.5:1;x.beginPath();x.rect(l,b-15,w,21);x.fill();x.stroke();x.fillStyle=fg;x.fillText(s,l+w/2,b);return}
    x.lineWidth=3;x.strokeStyle=bg;x.lineJoin='round';x.strokeText(s,a,b);x.fillStyle=c;x.fillText(s,a,b)};
  const paint=(x,F,c,w,extra)=>{F.fills.forEach(f=>{x.beginPath();f.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.globalAlpha=.13;x.fillStyle=c;x.fill();x.globalAlpha=1});
    x.strokeStyle=c;F.lines.forEach(l=>{x.lineWidth=l[4]?1:w;x.setLineDash(l[4]?[5,4]:[]);x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke()});x.setLineDash([]);
    F.labels.forEach(l=>text(x,l[2],l[0],l[3]?l[1]-7:l[1]+16,'mid',c));(extra||[]).forEach(l=>text(x,l[2],l[0],l[1],l[3],c,l[4]))};
  const TONE={hh:'green',hl:'green',ll:'red',lh:'red',eu:'green',sol:'green',ed:'red',crow:'red',gu:'green',gd:'red'},tone=s=>col[TONE[s.kind]||'purple'];
  const drawFound=(x,s,strong)=>{const w=ts.width(),X=i=>{const a=Math.floor(i);return ts.logicalToCoordinate(a)+(i-a)*ts.options().barSpacing},P=q=>[X(q[0]),cs.priceToCoordinate(q[1])];
    const a=X(s.from),z=X(s.done);if(a==null||a>w||(z<0&&!s.lines.some(l=>l[3])&&!(s.shut!==undefined)))return;
    const F={lines:s.lines.map(l=>{const p=P(l[0]),q=P(l[1]);return[...p,...(l[3]?DRW.reach(p,q,w):q),l[2]]}),fills:s.fills.map(f=>f.map(P)),labels:s.labels.map(l=>[...P(l[0]),l[1],l[2]])};
    paint(x,F,tone(s),strong?3:1.6,(s.levels||[]).map(([f,p])=>[6,cs.priceToCoordinate(p)-4,`${num(f*100,1)}%  ${money(p)}`,'left']))};
  const draw=x=>{if(!PX.bars().length)return;found.forEach(s=>{if(s!==on)drawFound(x,s,false)});if(on)drawFound(x,on,true);
    if(hidden&&!draft)return;const w=ts.width();
    [...(hidden?[]:D),...(draft?[draft]:[])].forEach((d,i)=>{const q=d.p.map(xy);if(!seen(q))return;const c=col[d.c],me=d===draft||i===sel;paint(x,DRW.figure(d.k,q,w),c,me?2.5:2,d.k==='note'||d.k==='level'||q.length>1?words(d,q).map(l=>[...l,me]):[]);
      if(me&&d.k!=='note')q.forEach(p=>{x.beginPath();x.arc(p[0],p[1],phone()?7:5,0,7);x.fillStyle=bg;x.fill();x.strokeStyle=c;x.lineWidth=2;x.stroke()})})};
  cs.attachPrimitive({attached:p=>{redraw=p.requestUpdate},updateAllViews(){},paneViews:()=>[{zOrder:()=>'top',renderer:()=>({draw:t=>t.useMediaCoordinateSpace(({context:x})=>{x.save();draw(x);x.restore()})})}]});
  // ---- choosing, moving and deleting
  const hit=w=>{if(hidden)return null;const order=D.map((_,i)=>i).reverse();if(sel>=0)order.unshift(sel);
    for(const i of order){const d=D[i],q=d.p.map(xy);if(!seen(q))continue;const at=i===sel?q.findIndex(p=>Math.hypot(p[0]-w.x,p[1]-w.y)<=w.near+4):-1;if(at>=0)return{i,at};
      if(d.k==='note'){const l=(d.t||'Note').length*3.6+10;if(Math.abs(w.x-q[0][0])<=l&&w.y>=q[0][1]-18&&w.y<=q[0][1]+9)return{i,at:-1};continue}
      if(DRW.figure(d.k,q,ts.width()).lines.some(l=>DRW.away(w.x,w.y,l)<=w.near))return{i,at:-1}}
    return null};
  const press=(q,v)=>document.querySelectorAll(q).forEach(b=>b.setAttribute('aria-pressed',v(b)));
  const tell=()=>{const T=tool&&DRW.TOOL[tool],d=D[sel],n=D.length;
    if(T)say(`${T[0]}: ${phone()?'tap':'click'} ${T[1][placed]||''}${T[1].length>1?` (${placed+1} of ${T[1].length})`:''}. ${phone()?'Choose the tool again to stop.':'Esc stops.'}`);
    else if(d){const r=DRW.ratios(d.k,d.p.map(p=>p[1])).filter(x=>x[1]!=null).map(([l,v])=>`${l} ${num(v,3)}`).join(' · ');say(`${DRW.TOOL[d.k][0]} chosen. ${d.k==='note'?'Write in the box above, or drag it to move it.':d.k==='level'?'Drag it to move it.':'Drag it or its round handles to change it.'}${r?' '+r+'.':''}`)}
    else say(n?`${n} drawing${n===1?'':'s'} saved in this browser. ${phone()?'Tap':'Click'} one to change it.`:'Choose a tool, then mark the chart. Drawings are saved in this browser.');
    press('#drb [data-dr]',b=>b.dataset.dr===tool);$('#drs').value=DRW.SHAPES.includes(tool)?tool:'';press('#drc [data-c]',b=>b.dataset.c===(d?d.c:colour));
    $('#drd').disabled=!d;$('#dru').disabled=!undo.length;$('#drz').disabled=$('#drh').disabled=!n;$('#drh').setAttribute('aria-pressed',hidden);setTxt($('#drh'),hidden?'Show':'Hide');
    const t=$('#drt');t.hidden=!(d&&d.k==='note');if(!t.hidden&&document.activeElement!==t)t.value=d.t||'';
    box.style.cursor=tool?'crosshair':'';box.style.touchAction=tool?'none':'';redraw()};
  const arm=k=>{draft=null;placed=0;drag=null;tool=k===tool?null:k;if(tool){sel=-1;hidden=false;if(D.length>=DRW.MAX){tool=null;tell();say(`This chart already has ${DRW.MAX} drawings. Delete one first.`);return}}tell()};
  const finish=()=>{keep();D.push(draft);sel=D.length-1;const k=tool;draft=null;placed=0;tool=null;save();tell();if(k==='note'){const t=$('#drt');t.focus({preventScroll:true})}};
  const put=q=>{if(!draft)draft={k:tool,p:[],c:colour,...(tool==='note'?{t:''}:{})};draft.p[placed]=q;placed++;if(placed>=DRW.need(tool))finish();else{draft.p[placed]=q;tell()}};
  box.addEventListener('pointerdown',e=>{block=false;if(!e.isPrimary){if(tool||drag)block=true;return}if(e.button)return;const w=where(e),touch=e.pointerType==='touch';if(!w.in)return;
    if(tool){block=true;down=w;try{box.setPointerCapture(e.pointerId)}catch(x){}put(pick(w,touch));return}
    const h=hit(w),was=sel;sel=h?h.i:-1;
    // a finger has to choose a drawing before it can move it, so a swipe across the chart still moves the chart
    if(h&&(!touch||was===h.i)){block=true;drag={...h,touch,i0:ts.coordinateToLogical(w.x),p0:cs.coordinateToPrice(w.y),start:D[h.i].p.map(q=>[place(q[0]),q[1]]),moved:false,before:JSON.stringify(D)};try{box.setPointerCapture(e.pointerId)}catch(x){}}
    if(h||was>=0)tell()},true);
  box.addEventListener('pointermove',e=>{if(!e.isPrimary)return;const w=where(e),touch=e.pointerType==='touch';
    if(tool){if(draft&&w.in){draft.p[placed]=pick(w,touch);redraw()}return}
    if(drag){const d=D[drag.i];if(!d)return;if(drag.at>=0)d.p[drag.at]=pick(w,touch);else{const di=ts.coordinateToLogical(w.x)-drag.i0,dv=cs.coordinateToPrice(w.y)-drag.p0;d.p=drag.start.map(([i,p])=>[timeOf(i+di),p+dv])}
      drag.moved=true;redraw();return}
    if(!touch&&!e.buttons)box.style.cursor=w.in&&D.length&&hit(w)?'pointer':''},true);
  const up=e=>{if(!e.isPrimary)return;const w=where(e);
    // press, drag and let go places two points in one go
    if(tool&&draft&&down&&e.type==='pointerup'&&w.in&&Math.hypot(w.x-down.x,w.y-down.y)>12)put(pick(w,e.pointerType==='touch'));down=null;
    if(drag){if(drag.moved){undo.push(drag.before);if(undo.length>40)undo.shift();save()}drag=null;tell()}};
  box.addEventListener('pointerup',up,true);box.addEventListener('pointercancel',up,true);
  // while something is drawn or moved the chart itself must stay still
  const still=e=>{if(!block)return;e.stopPropagation();if(e.cancelable)e.preventDefault()};
  box.addEventListener('mousedown',still,true);box.addEventListener('touchstart',still,{capture:true,passive:false});box.addEventListener('touchmove',e=>{if(tool||drag)still(e)},{capture:true,passive:false});
  const remove=()=>{if(sel<0)return;keep();D.splice(sel,1);sel=-1;save();tell()},back=()=>{if(!undo.length)return;D=JSON.parse(undo.pop());sel=-1;save();tell()};
  const keys=e=>{if(!box.isConnected){document.removeEventListener('keydown',keys);return}if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&e.target.type!=='checkbox')return;
    if(e.key==='Escape'&&(tool||sel>=0)){tool=null;draft=null;placed=0;sel=-1;tell()}else if((e.key==='Delete'||e.key==='Backspace')&&sel>=0){e.preventDefault();remove()}
    else if(e.key==='z'&&(e.ctrlKey||e.metaKey)&&!e.shiftKey&&undo.length&&!tool){e.preventDefault();back()}};
  document.addEventListener('keydown',keys);
  document.querySelectorAll('#drb [data-dr]').forEach(b=>b.onclick=()=>arm(b.dataset.dr));$('#drs').onchange=e=>{const k=e.target.value;tool=null;if(k)arm(k);else tell()};
  document.querySelectorAll('#drc [data-c]').forEach(b=>b.onclick=()=>{colour=b.dataset.c;if(D[sel]&&D[sel].c!==colour){keep();D[sel].c=colour;save()}if(draft)draft.c=colour;tell()});
  $('#drg').checked=snap;$('#drg').onchange=e=>{snap=e.target.checked;LS.set('zosh_draw_snap',snap)};
  $('#drd').onclick=remove;$('#dru').onclick=back;$('#drh').onclick=()=>{hidden=!hidden;sel=-1;tell()};$('#drz').onclick=()=>{if(!D.length)return;keep();D=[];sel=-1;hidden=false;save();tell();say('All drawings on this chart are cleared. Undo brings them back.')};
  let typing=-1;$('#drt').onfocus=()=>{typing=-1};$('#drt').oninput=e=>{const d=D[sel];if(!d||d.k!=='note')return;if(typing!==sel){keep();typing=sel;$('#dru').disabled=false}d.t=e.target.value;save();redraw()};
  $('#drt').onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){sel=-1;e.target.blur();tell()}};
  tell();
  return{show(list,one){found=list;on=one||null;redraw()},refresh(){draft=null;placed=0;tool=null;tell()},free:()=>!tool&&sel<0}}
// the pattern finder: which method, how large the moves, what it found and what came next
function patternFinder(PX,ink,unit,onePrice){      // onePrice: a fund, which has one price a day and no real candles
  const P={m:'',z:'s',...LS.get('zosh_chart_find',{})},O=$('#fno');let R=null,off=new Set(),at=-1,shown=[],tf='D';if(!SHP.METHODS.some(x=>x[0]===P.m))P.m='';if(!SHP.SIZE[P.z])P.z='s';
  const day=i=>new Date(PX.bars()[i].time+'T00:00').toLocaleDateString('en-IN',tf==='M'?{month:'short',year:'numeric'}:{day:'numeric',month:'short',year:'numeric'}),share=x=>x.n?`${Math.round(x.up/x.n*100)}%`:'–',plural=n=>({D:unit,W:'week',M:'month'})[tf]+(n===1?'':'s');
  const paint=()=>{shown=R.list.filter(s=>!off.has(s.kind));if(at>=shown.length)at=-1;ink.show(shown,shown[at]);step()};
  const step=()=>{const n=$('#fnn');if(!n)return;$('#fnp').disabled=!shown.length||at===0;$('#fnx').disabled=!shown.length||at===shown.length-1||at<0;const s=shown[at];
    n.innerHTML=s?`<b>${esc(SHP.KIND[s.kind][0])}</b> · ${s.from===s.done?day(s.done):`${day(s.from)} to ${day(s.done)}`}${s.out?` · then closed ${s.out>0?'above':'below'} it`:''}${s.shut!==undefined?(s.shut?` · filled ${day(s.shut)}`:' · not filled in the days used'):''} <span class="sub">(${at+1} of ${shown.length})</span>`:shown.length?'Step through them one at a time.':'Nothing is ticked.'};
  const go=k=>{at=k;const s=shown[at],B=PX.bars(),w=Math.max(12,Math.round((s.done-s.from)*.8));PX.show(B[Math.max(0,s.from-w)].time,B[Math.min(B.length-1,s.done+w)].time);document.querySelectorAll('#rng button').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed',false)});paint()};
  const run=()=>{const m=P.m;$('#fnm').value=m;$('#fnzb').hidden=!m||!SHP.sized(m);pxMark('fnz',P.z);off=new Set();at=-1;R={U:[],list:[]};if(!m){O.innerHTML='';ink.show([]);return}
    const none=onePrice&&!SHP.sized(m);R=none?{U:SHP.usable(PX.bars(),tf),list:[]}:SHP.run(PX.bars(),tf,m,P.z);const lag=`Prices up to ${R.U.length?day(R.U.length-1):'30 days ago'} are used. The latest ${SHP.LAG} days are left out, so this never says anything about today.`;
    if(!R.list.length){ink.show([]);O.innerHTML=`<div class="evbox">${R.U.length<30?'There is not enough price history here yet.':none?'A fund has a single price a day, so there are no candle shapes or gaps to look for.':'Nothing matched.'+(SHP.sized(m)?' Try another size of move, or weekly candles.':'')} <span class="sub">${lag}</span></div>`;return}
    if(SHP.plain.includes(m)){O.innerHTML=`<div class="evbox">${R.list.map(s=>m==='trend'?`<div><b>${SHP.KIND[s.kind][0]}</b>: touches ${s.n} turning points since ${day(s.from)}.</div>`:`<div>Levels between ${day(s.a.i)} and ${day(s.b.i)}, the latest move of this size.</div>`).join('')}<span class="sub">${lag}</span></div>`;ink.show(R.list);return}
    const T=SHP.after(R.U,R.list,tf),few=T.kinds.some(k=>k.n<SHP.FEW);
    O.innerHTML=`<div class="row fns"><button type="button" id="fnp">Earlier</button><button type="button" id="fnx">Later</button><span id="fnn" role="status"></span></div>
    <div class="tw"><table class="fnt"><thead><tr><th class="l">Pattern</th><th>Found</th><th>Latest</th><th>Higher ${T.H} ${plural(T.H)} later</th><th>Typical move</th></tr></thead><tbody>${T.kinds.map(k=>`<tr><td class="l"><label><input type="checkbox" data-k="${k.kind}" checked> <b>${esc(SHP.KIND[k.kind][0])}</b></label>${SHP.mark(k.kind)?` <span class="sub">marked ${SHP.mark(k.kind)}</span>`:''}<div class="sub">${esc(SHP.KIND[k.kind][1])}</div><div class="sub fnph">Found ${k.found}, latest ${day(k.last.done)}</div></td><td>${k.found}</td><td>${day(k.last.done)}</td><td>${k.n?`${k.up} of ${k.n}`:'–'}<div class="sub">${k.n<SHP.FEW?'too few to judge':share(k)}</div></td><td>${k.n?pct(k.mid):'–'}</td></tr>`).join('')}
      <tr><td class="l"><b>Any ${({D:'day',W:'week',M:'month'})[tf]}</b><div class="sub">For comparison: every candle, pattern or not.</div></td><td></td><td></td><td>${T.any.up.toLocaleString('en-IN')} of ${T.any.n.toLocaleString('en-IN')}<div class="sub">${share(T.any)}</div></td><td>${T.any.n?pct(T.any.mid):'–'}</td></tr></tbody></table></div>
    <p class="note">Counted from the close at which each pattern was complete. ${few?`Fewer than ${SHP.FEW} cases say nothing either way. `:''}If a pattern's share is close to the one for any ${({D:'day',W:'week',M:'month'})[tf]}, it told you nothing. ${lag} Rules like these find shapes in random prices too. This is for learning, not advice to buy or sell.</p>`;
    O.querySelectorAll('[data-k]').forEach(c=>c.onchange=()=>{if(c.checked)off.delete(c.dataset.k);else off.add(c.dataset.k);at=-1;paint()});
    $('#fnp').onclick=()=>go(at<0?shown.length-1:at-1);$('#fnx').onclick=()=>go(at+1);paint()};
  const keep=()=>LS.set('zosh_chart_find',{m:P.m,z:P.z});
  $('#fnm').onchange=e=>{P.m=e.target.value;keep();run()};document.querySelectorAll('#fnz button').forEach(b=>b.onclick=()=>{P.z=b.dataset.r;keep();run()});
  run();return{setTf(t){tf=t;run()}}}

// ---------- Side-by-side charts: two to four price charts on the same dates ----------
const SBS_MAX=4,sbName=t=>({'^NSEI':'NIFTY 50','^BSESN':'BSE SENSEX','^NSEBANK':'NIFTY BANK','^GSPC':'S&P 500','^GSPTSE':'S&P/TSX Composite'}[t]||t.replace(/\.(NS|BO|TO|MF)$|-USD$/,''));
// a search box for one stock, index or coin; gone() says whether the visitor has left the page
function symSearch(q,dd,pickSym,gone){let wait,hits=[],at=-1,ask=0;
  const list=()=>{dd.innerHTML=hits.length?hits.map((r,i)=>`<div class="${i===at?'on':''}" data-s="${esc(r.symbol)}"><b>${esc(r.display)}${mk(r.market)}</b><span>${r.name&&r.name!==r.display?esc(r.name):''}</span></div>`).join(''):'<div class="sub">No match among the stocks ZOSH follows.</div>';dd.hidden=false;
    dd.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>pickSym(x.dataset.s))};
  q.oninput=()=>{clearTimeout(wait);const v=q.value.trim(),n=++ask;hits=[];at=-1;if(!v){dd.hidden=true;return}wait=setTimeout(async()=>{const r=await api('/api/search?q='+encodeURIComponent(v)).catch(()=>[]);if(gone()||n!==ask)return;hits=(r||[]).slice(0,8);list()},200)};
  q.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!hits.length)return;at=Math.max(0,Math.min(hits.length-1,at+(e.key==='ArrowDown'?1:-1)));list();e.preventDefault()}
    else if(e.key==='Enter'){if(hits.length)pickSym(hits[Math.max(0,at)].symbol)}else if(e.key==='Escape')dd.hidden=true};
  q.onblur=()=>setTimeout(()=>{dd.hidden=true},200);}
async function chartsView(){
  const m=$('#main'),S={syms:['^NSEI','^BSESN'],tf:'D',range:'1Y',pct:false,...LS.get('zosh_sbs',{})},ind=PX_PREF();
  const want=(new URLSearchParams(location.hash.split('?')[1]||'').get('s')||'').split(',').map(x=>x.trim()).filter(Boolean);
  if(want.length)S.syms=want;S.syms=[...new Set(S.syms)].slice(0,SBS_MAX);if(!PX_TF[S.tf])S.tf='D';if(PX_RANGE[S.range]==null)S.range='1Y';
  m.innerHTML=`<header><div class="eyebrow">Compare price charts</div><h1>Side-by-side charts</h1>
    <p class="sub" style="max-width:85ch">Put two to four stocks, indices or coins next to each other. They always show the same dates: move or zoom one and the others follow.</p></header>
  <section class="panel">
    <div class="row"><div class="sbadd"><input id="sbq" placeholder="Add a stock, index or coin" autocomplete="off" aria-label="Add a stock, index or coin"><div class="dd" id="sbdd" hidden></div></div><span class="sub" id="sbmsg" role="status"></span></div>
    <div class="ctrls">${pxSeg('sbtf',Object.entries(PX_TF).map(([k,v])=>[k,v[0]]),S.tf,'One candle for each')}${pxSeg('sbrng',Object.keys(PX_RANGE).map(x=>[x,x]),S.range,'Dates shown')}</div>
    <div class="ctrls" id="sbind">${pxChecks(ind)}<label class="sub"><input type="checkbox" id="sbpct" ${S.pct?'checked':''}> Show % change instead of price</label></div>
    <div class="legend"><span>— average of last 50 days</span><span>- - average of last 200 days</span></div></section>
  <div class="sbs" id="sbs"></div>${LWC_CREDIT}
  <p class="note">Prices are daily closes, adjusted for splits but not for dividends. The past does not have to repeat. This is information, not advice to buy or sell.</p>`;
  const box=$('#sbs'),cells=new Map();let lead=null,following=false;
  LWC={remove(){cells.forEach(c=>c.px&&c.px.remove());cells.clear()}};
  const mine=LWC,gone=()=>LWC!==mine;
  const live=()=>[...cells.values()].filter(c=>c.px);
  const end=()=>live().map(c=>c.px.last.time).sort().pop();
  const save=()=>{LS.set('zosh_sbs',S);history.replaceState(null,'','#/charts?s='+S.syms.map(encodeURIComponent).join(','))};
  const spread=()=>{const z=end();following=true;live().forEach(c=>c.px.range(S.range,z));following=false};
  const count=()=>{const full=S.syms.length>=SBS_MAX;$('#sbq').disabled=full;$('#sbmsg').textContent=full?'Four is the most that fit. Remove one to add another.':S.syms.length<2?'Add at least one more to compare.':'';box.classList.toggle('one',S.syms.length<2)};
  const drop=t=>{const c=cells.get(t);if(!c)return;if(c.px)c.px.remove();c.el.remove();cells.delete(t);S.syms=S.syms.filter(x=>x!==t);if(lead===c)lead=null;save();count();spread()};
  const add=async t=>{const el=document.createElement('section'),c={el,px:null};el.className='panel sbc';cells.set(t,c);
    el.innerHTML=`<div class="row sbh"><h2><a href="#/s/${encodeURIComponent(t)}">${esc(sbName(t))}</a></h2>${mk(mktOf(t))}<span class="sbv"></span><button type="button" class="small" aria-label="Remove ${esc(sbName(t))}">Remove</button></div><div class="sbx"><div class="loading"><div class="spin"></div>Loading…</div></div>`;
    el.querySelector('button').onclick=()=>drop(t);box.appendChild(el);
    ['pointerenter','pointerdown','wheel','focusin'].forEach(e=>el.addEventListener(e,()=>{lead=c},{passive:true}));
    api('/api/search?q='+encodeURIComponent(t)).then(r=>{const x=(r||[]).find(y=>y.symbol===t);if(x&&x.name&&!gone())setTxt(el.querySelector('h2 a'),x.name)}).catch(()=>{});
    let d;try{d=await api('/api/chart?symbol='+encodeURIComponent(t))}catch(e){if(!gone()&&cells.get(t)===c)el.querySelector('.sbx').innerHTML=`<div class="err">${esc(e.message)}</div>`;return}
    if(gone()||cells.get(t)!==c)return;
    if(!(d.dates||[]).length){el.querySelector('.sbx').innerHTML='<div class="err">No saved prices for this one yet.</div>';return}
    const cur={IN:'₹',MF:'₹',CA:'C$',US:'$',CRYPTO:'$'}[mktOf(t)]||'',val=el.querySelector('.sbv');
    c.px=priceChart(el.querySelector('.sbx'),d,{tf:S.tf,ind,cur,pct:S.pct,
      onView(a,z,ch){setTxt(val,ch==null?'':`${pct(ch)} over the dates shown`);val.className='sbv '+cls(ch);
        if(following||lead!==c)return;following=true;live().forEach(x=>{if(x!==c)x.px.show(a,z)});following=false},
      onHover(t2){if(lead===c)live().forEach(x=>{if(x!==c)x.px.hoverAt(t2)})}});
    spread()};
  if(!window.LightweightCharts){box.innerHTML='<div class="err">Chart library could not load (needs internet for the first load).</div>';return}
  const pickSym=t=>{$('#sbq').value='';$('#sbdd').hidden=true;if(!t||S.syms.length>=SBS_MAX)return;if(S.syms.includes(t)){$('#sbmsg').textContent='That one is already here.';return}S.syms.push(t);save();count();add(t)};
  symSearch($('#sbq'),$('#sbdd'),pickSym,gone);
  document.querySelectorAll('#sbtf button').forEach(b=>b.onclick=()=>{S.tf=b.dataset.r;S.range=PX_TF[S.tf][1];pxMark('sbtf',S.tf);pxMark('sbrng',S.range);LS.set('zosh_sbs',S);live().forEach(c=>c.px.setTf(S.tf));spread()});
  document.querySelectorAll('#sbrng button').forEach(b=>b.onclick=()=>{S.range=b.dataset.r;pxMark('sbrng',S.range);LS.set('zosh_sbs',S);spread()});
  document.querySelectorAll('#sbind [data-ind]').forEach(x=>x.onchange=()=>{ind[x.dataset.ind]=x.checked;LS.set('zosh_chart_ind',ind);live().forEach(c=>c.px.toggle(x.dataset.ind,x.checked))});
  $('#sbpct').onchange=e=>{S.pct=e.target.checked;LS.set('zosh_sbs',S);live().forEach(c=>c.px.percent(S.pct))};
  if(want.length)save();count();await Promise.all(S.syms.map(add))}

// ---------- Strategy tester: the visitor's own rule on past daily prices ----------
// BT-BEGIN
const BT=(()=>{
const LAG=30;       // days left out at the end: SEBI's circular of 8 May 2026 asks that price data used for education is at least 30 days old
const DAY=864e5,plus=(t,n)=>new Date(Date.parse(t+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
const past=B=>{if(!B.length)return B;const cut=plus(B[B.length-1].time,-LAG);return B.filter(b=>b.time<=cut)};
// what the rules look at: arrays as long as the prices, null until there is enough history
function signal(B,r,M){const c=B.map(b=>b.close),n=c.length,at=f=>B.map((_,i)=>i>0&&!!f(i));
  const cross=(a,b,up)=>at(i=>a[i]!=null&&b[i]!=null&&a[i-1]!=null&&b[i-1]!=null&&(up?a[i]>b[i]&&a[i-1]<=b[i-1]:a[i]<b[i]&&a[i-1]>=b[i-1]));
  if(r.kind==='above'||r.kind==='below')return cross(c,M.sma(c,r.n),r.kind==='above');
  if(r.kind==='fastup'||r.kind==='fastdown')return cross(M.sma(c,r.n),M.sma(c,r.m),r.kind==='fastup');
  if(r.kind==='rsidown'||r.kind==='rsiup')return cross(M.rsi(c,14),c.map(()=>r.n),r.kind==='rsiup');
  if(r.kind==='high'||r.kind==='low'){const hi=r.kind==='high';return at(i=>{if(i<r.n)return false;for(let j=i-r.n;j<i;j++)if(hi?c[j]>=c[i]:c[j]<=c[i])return false;return true})}
  return Array(n).fill(false)}
// Decided on a day's close, bought or sold at the next day's open. A stop or target is checked inside each day; when both
// were touched on one day the stop is taken, and a price that opens past the level is filled at the open.
function run(B,R,M){const n=B.length,buy=signal(B,R.entry,M),sell=signal(B,R.exit,M),trend=R.trend?M.sma(B.map(b=>b.close),200):null,cost=(R.cost||0)/200,from=R.from||0,T=[],eq=Array(n).fill(1);let cash=1,pos=null;
  const close=(i,px,why)=>{const g=px*(1-cost)/(pos.px*(1+cost))-1;T.push({in:B[pos.i].time,out:B[i].time,i:pos.i,j:i,buy:pos.px,sell:px,ret:g,days:i-pos.i,why});cash=pos.cash*(1+g);pos=null};
  for(let i=from;i<n;i++){const b=B[i];
    if(pos&&pos.leave){close(i,b.open,pos.leave)}
    else if(!pos&&i>from&&buy[i-1]&&(!trend||(trend[i-1]!=null&&B[i-1].close>trend[i-1])))pos={i,px:b.open,cash};
    if(pos){const st=R.stop?pos.px*(1-R.stop/100):null,tg=R.target?pos.px*(1+R.target/100):null;
      if(st!=null&&b.low<=st)close(i,Math.min(b.open,st),'stop');else if(tg!=null&&b.high>=tg)close(i,Math.max(b.open,tg),'target');
      else if(sell[i])pos.leave='rule';else if(R.hold&&i-pos.i+1>=R.hold)pos.leave='time'}
    eq[i]=pos?pos.cash*b.close*(1-cost)/(pos.px*(1+cost)):cash}
  if(pos)close(n-1,B[n-1].close,'open');
  return {trades:T,eq}}
const fall=a=>{let p=-Infinity,d=0;for(const v of a){if(v>p)p=v;d=Math.min(d,v/p-1)}return d};
const yrs=(a,b)=>(Date.parse(b)-Date.parse(a))/DAY/365.25;
function stats(B,out,from,to,cost){const e=out.eq.slice(from,to+1),y=yrs(B[from].time,B[to].time),k=1-(cost||0)/200,q=1+(cost||0)/200,h=B.slice(from,to+1).map((b,i)=>b.close*k/(B[from].open*q)),T=out.trades.filter(t=>t.i>=from&&t.j<=to),w=T.filter(t=>t.ret>0),l=T.filter(t=>t.ret<=0),avg=a=>a.length?a.reduce((s,t)=>s+t.ret,0)/a.length:null;
  const start=from?out.eq[from-1]:1,end=e[e.length-1]/start,he=h[h.length-1],ann=v=>y>0&&v>0?v**(1/y)-1:null;
  return {years:y,end,hold:he,cagr:ann(end),holdCagr:ann(he),dd:fall([start,...e]),holdDd:fall([1,...h]),holdEq:h,n:T.length,win:T.length?w.length/T.length:null,avgWin:avg(w),avgLoss:avg(l),avg:avg(T),days:T.length?T.reduce((s,t)=>s+t.days,0)/T.length:null,inMarket:T.reduce((s,t)=>s+t.days,0)/Math.max(1,to-from)}}
// The luck check: the same number of trades, held for the same lengths, started on random days. Returns the share of
// 1,000 random tries that the rule beat. The random numbers are fixed, so the same test always gives the same answer.
function luck(B,out,from,cost){const T=out.trades;if(T.length<5)return null;let x=20261224;const rnd=()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const c=(cost||0)/200,mine=T.reduce((s,t)=>s+Math.log1p(t.ret),0),n=B.length,all=[];let beat=0;
  for(let k=0;k<1000;k++){let s=0;for(const t of T){const d=Math.max(1,t.days),i=from+Math.floor(rnd()*(n-from-d)),r=B[i+d].open*(1-c)/(B[i].open*(1+c));s+=Math.log(r)}all.push(s);if(mine>s)beat++}
  all.sort((a,b)=>a-b);return {beat:beat/1000,typical:Math.exp(all[500])-1,mine:Math.exp(mine)-1}}
return {LAG,past,signal,run,stats,luck};
})();
// BT-END
const BT_IN={above:['Price rises above its average',['n','Average of days',50]],fastup:['Short average rises above the long average',['n','Short, days',50],['m','Long, days',200]],rsidown:['RSI falls below',['n','Level',30]],rsiup:['RSI rises above',['n','Level',50]],high:['Highest close in',['n','Days',55]]},
  BT_OUT={below:['Price falls below its average',['n','Average of days',50]],fastdown:['Short average falls below the long average',['n','Short, days',50],['m','Long, days',200]],rsiup:['RSI rises above',['n','Level',60]],rsidown:['RSI falls below',['n','Level',50]],low:['Lowest close in',['n','Days',20]],none:['Only the stop, target or time limit below']};
let BT_RUN=0;
const BT_WHY={rule:'your rule',stop:'stop-loss',target:'target',time:'time limit',open:'test ended'};
async function testView(){
  const m=$('#main'),D={sym:'^NSEI',entry:{kind:'above',n:200},exit:{kind:'below',n:200},stop:0,target:0,hold:0,trend:false,cost:.3},V={...D,...(LS.get('zosh_test',null)||{})},want=new URLSearchParams(location.hash.split('?')[1]||'').get('s');
  if(want)V.sym=want;if(!V.sym||typeof V.sym!=='string')V.sym=D.sym;if(!V.entry||!BT_IN[V.entry.kind])V.entry=D.entry;if(!V.exit||!BT_OUT[V.exit.kind])V.exit=D.exit;V.entry={...V.entry};V.exit={...V.exit};
  const box=(k,l,h,u)=>`<label class="sub">${l}${h?`<span class="hint">${h}</span>`:''}<input type="number" min="0" step="any" data-b="${k}" value="${V[k]||(k==='cost'?0:'')}" placeholder="${u||'none'}"></label>`;
  m.innerHTML=`<header><div class="eyebrow">Trading tools · strategy tester</div><h1>Test your own rule on past prices</h1><p class="sub" style="max-width:90ch">Choose when to buy and when to sell. ZOSH replays up to ten years of daily prices, takes off costs, and compares the result with simply holding and with luck. The rule is yours: this page does not suggest one, and does not say what to do now.</p></header>
  <section class="panel"><div class="row"><h2 id="btN"></h2><div class="sbadd"><input id="btq" placeholder="Change to another stock, index or fund" autocomplete="off" aria-label="Stock, index or fund to test"><div class="dd" id="btdd" hidden></div></div></div>
    <div class="form taxform btr"><label class="sub">Buy when<select id="btE">${Object.entries(BT_IN).map(([k,x])=>`<option value="${k}">${x[0]}</option>`).join('')}</select></label><span id="btEp" class="btp"></span></div>
    <div class="form taxform btr"><label class="sub">Sell when<select id="btX">${Object.entries(BT_OUT).map(([k,x])=>`<option value="${k}">${x[0]}</option>`).join('')}</select></label><span id="btXp" class="btp"></span></div>
    <div class="form taxform">${box('stop','Stop-loss %','Sell if it falls this far')}${box('target','Target %','Sell if it rises this far')}${box('hold','Longest hold, trading days')}${box('cost','Cost of a round trip %','Buying and selling together','0')}</div>
    <div class="row" style="margin-top:10px"><label class="sub btc"><input type="checkbox" id="btT" ${V.trend?'checked':''}> Buy only while the price is above its 200-day average</label><button type="button" class="primary" id="btGo">Run the test</button></div>
    <p class="note">For Indian shares held overnight, taxes and exchange fees alone are about ${num(TRD.trade('delivery',100,100,1000,{max:0,pct:0,dp:0}).charges/1000,2)}% a round trip, before brokerage and the DP fee; <a href="#/costs">work out yours</a>. The latest ${BT.LAG} days are always left out, so a test never says anything about today.</p></section><div id="btO"></div>`;
  let data=null,name='',ask=0;const me=BT_RUN=BT_RUN+1,alive=()=>me===BT_RUN&&!!$('#btO'),O=h=>{if(alive())$('#btO').innerHTML=h};
  const parts=(id,obj,opts)=>{const f=opts[obj.kind].slice(1);$(id).innerHTML=f.map(([k,l,d])=>{if(!(obj[k]>0))obj[k]=d;return `<label class="sub">${l}<input type="number" min="1" step="1" data-p="${k}" value="${esc(obj[k])}"></label>`}).join('');$(id).querySelectorAll('[data-p]').forEach(e=>e.oninput=()=>{obj[e.dataset.p]=+e.value})};
  const pick=(sel,id,key,opts)=>{$(sel).value=V[key].kind;parts(id,V[key],opts);$(sel).onchange=e=>{V[key]={kind:e.target.value};parts(id,V[key],opts)}};
  pick('#btE','#btEp','entry',BT_IN);pick('#btX','#btXp','exit',BT_OUT);
  m.querySelectorAll('[data-b]').forEach(e=>e.oninput=()=>{V[e.dataset.b]=+e.value||0});$('#btT').onchange=e=>{V.trend=e.target.checked};
  const load=async()=>{const n=++ask;data=null;setTxt($('#btN'),sbName(V.sym));O('<div class="loading"><div class="spin"></div>Loading prices…</div>');
    api('/api/search?q='+encodeURIComponent(V.sym)).then(r=>{const x=(r||[]).find(y=>y.symbol===V.sym);if(x&&x.name&&n===ask&&alive()){name=x.name;setTxt($('#btN'),x.name)}}).catch(()=>{});name=sbName(V.sym);
    try{const d=await api('/api/chart?symbol='+encodeURIComponent(V.sym));if(n!==ask||!alive())return;data=BT.past(PXM.bars(d))}catch(e){if(n===ask)O(`<section class="panel"><div class="err">${esc(e.message)}</div></section>`);return}go1()};
  const go1=()=>{if(!data)return;const bad=t=>O(`<section class="panel"><div class="err">${esc(t)}</div></section>`),B=data,N=['n','m'],whole=o=>N.every(k=>o[k]==null||(Number.isInteger(o[k])&&o[k]>0&&o[k]<=400));
    if(!whole(V.entry)||!whole(V.exit))return bad('Use whole numbers from 1 to 400 in the rules.');
    if([V.entry,V.exit].some(o=>/^rsi/.test(o.kind)&&o.n>=100))return bad('RSI runs from 0 to 100. Use a level below 100.');
    if([V.entry,V.exit].some(o=>/^fast/.test(o.kind)&&o.n>=o.m))return bad('The short average needs fewer days than the long one.');
    if(V.stop<0||V.stop>=100||V.target<0||V.hold<0||V.cost<0||V.cost>10)return bad('Use a stop below 100%, and a cost between 0 and 10%.');
    if(V.exit.kind==='none'&&!V.stop&&!V.target&&!V.hold)return bad('Add a stop, a target or a longest hold, or choose when to sell.');
    // both start on the same day: once every average the rule needs is known
    const from=Math.max(V.trend?200:0,...[V.entry,V.exit].map(o=>/^rsi/.test(o.kind)?15:Math.max(o.n||0,o.m||0)))+1;
    if(B.length-from<250)return bad('There is too little price history to test this rule here. Try shorter averages or an older stock.');
    LS.set('zosh_test',V);history.replaceState(null,'','#/test?s='+encodeURIComponent(V.sym));
    const R={...V,from},o=BT.run(B,R,PXM),z=B.length-1,mid=Math.floor((from+z)/2),a=BT.stats(B,o,from,z,V.cost),h1=BT.stats(B,o,from,mid,V.cost),h2=BT.stats(B,o,mid+1,z,V.cost),k=BT.luck(B,o,from,V.cost),T=o.trades,C={IN:'₹',MF:'₹',CA:'C$',US:'$',CRYPTO:'$'}[mktOf(V.sym)]||'',won=a.end>a.hold;
    if(!T.length)return O('<section class="panel"><div class="empty">Your rule never bought in this history. Loosen it and run again.</div></section>');
    const lead=`Over ${num(a.years,1)} years, ₹1,00,000 following your rule became <b>${RS(a.end*1e5)}</b>. Holding it throughout became <b>${RS(a.hold*1e5)}</b>.`;
    const luckTxt=!k?`Your rule traded only ${T.length} time${T.length===1?'':'s'}. That is too few to tell skill from luck.`:`We made ${T.length} trades of the same lengths on random days, 1,000 times. Your rule did better than <b>${pct(k.beat,0,false)}</b> of those tries. ${k.beat>=.95?'That is hard to get by luck alone, but trying many rules until one passes will also get you here.':k.beat>=.5?'Below 95%, luck is a good enough explanation.':'More than half of the random tries did better.'}`;
    O(`<section class="panel"><h2>${won?'Your rule ended ahead of holding':'Holding ended ahead of your rule'}</h2><p style="max-width:80ch">${lead}</p>
      <div class="tw"><table><thead><tr><th class="l" data-g="">${esc(name)}</th><th>Your rule</th><th>Just holding</th></tr></thead><tbody>
        <tr><td class="l">Growth a year</td><td class="${cls(a.cagr)}">${pct(a.cagr)}</td><td class="${cls(a.holdCagr)}">${pct(a.holdCagr)}</td></tr><tr><td class="l">Worst fall from a high</td><td class="down">${pct(a.dd)}</td><td class="down">${pct(a.holdDd)}</td></tr>
        <tr><td class="l">Time invested</td><td>${pct(a.inMarket,0,false)}</td><td>100%</td></tr><tr><td class="l">First half, in total</td><td class="${cls(h1.end-1)}">${pct(h1.end-1)}</td><td class="${cls(h1.hold-1)}">${pct(h1.hold-1)}</td></tr><tr><td class="l">Second half, in total</td><td class="${cls(h2.end-1)}">${pct(h2.end-1)}</td><td class="${cls(h2.hold-1)}">${pct(h2.hold-1)}</td></tr></tbody></table></div>
      <div class="chart" style="height:300px;margin-top:12px"><canvas id="btC" role="img" aria-label="Value of 1 lakh rupees with the rule and with holding"></canvas></div></section>
    <section class="panel"><h2>Could it be luck?</h2><p style="max-width:80ch">${luckTxt}</p></section>
    <section class="panel"><h2>The trades</h2><div class="tiles"><div class="tile"><b>${T.length}</b><span>trades</span></div><div class="tile"><b>${pct(a.win,0,false)}</b><span>made money</span></div><div class="tile"><b class="up">${pct(a.avgWin)}</b><span>average gain when it did</span></div><div class="tile"><b class="down">${pct(a.avgLoss)}</b><span>average loss when it did not</span></div><div class="tile"><b>${num(a.days,0)}</b><span>trading days held, on average</span></div></div>
      <div class="tw" style="margin-top:12px"><table><thead><tr><th class="l">Bought</th><th>At</th><th class="l">Sold</th><th>At</th><th>Result after costs</th><th class="l">Sold because of</th></tr></thead><tbody>${T.slice().reverse().slice(0,20).map(t=>`<tr><td class="l">${esc(t.in)}</td><td>${C}${pnum(t.buy)}</td><td class="l">${esc(t.out)}</td><td>${C}${pnum(t.sell)}</td><td class="${cls(t.ret)}">${pct(t.ret)}</td><td class="l">${BT_WHY[t.why]}</td></tr>`).join('')}</tbody></table></div>${T.length>20?`<p class="note">Showing the latest 20 of ${T.length}. The download has all of them.</p>`:''}
      <div class="row" style="margin-top:10px"><button type="button" id="btD">Download trades (CSV)</button></div>
      <p class="note">The rule is read at the day's close and carried out at the next day's opening price. Dividends and income tax are left out of both sides, and money waiting between trades earns nothing. Real orders can fill at worse prices. Past results do not predict future ones, and this is not advice to buy or sell.</p></section>`);
    $('#btD').onclick=()=>{const csv=[['Symbol','Bought','Buy price','Sold','Sell price','Result after costs %','Sold because of'],...T.map(t=>[V.sym.replace(/^[=+\-@]/,"'$&"),t.in,t.buy,t.out,t.sell,(t.ret*100).toFixed(2),BT_WHY[t.why]])].map(r=>r.join(',')).join('\r\n'),x=document.createElement('a');x.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));x.download='zosh-test-'+SKEY(V.sym)+'.csv';x.click();setTimeout(()=>URL.revokeObjectURL(x.href),2000)};
    kill();if(window.Chart){const c=lwcColors(),L=B.slice(from).map(b=>b.time),ln=(label,d,color,w)=>({label,data:d.map(v=>v*1e5),borderColor:color,backgroundColor:color,borderWidth:w,pointRadius:0});
      charts.push(new Chart($('#btC'),{type:'line',data:{labels:L,datasets:[ln('Your rule',o.eq.slice(from),c.ac,2.2),ln('Just holding',a.holdEq,c.mu,1.5)]},options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{boxWidth:12}},tooltip:{callbacks:{label:t=>`${t.dataset.label}: ${RS(t.parsed.y)}`}}},scales:{x:{ticks:{maxTicksLimit:8},grid:{display:false}},y:{ticks:{callback:q=>LAKH(q)},grid:{color:c.ln}}}}}))}};
  $('#btGo').onclick=go1;
  let wait,hits=[],seq=0;const q=$('#btq'),dd=$('#btdd'),choose=t=>{q.value='';dd.hidden=true;V.sym=t;load()};
  q.oninput=()=>{clearTimeout(wait);const v=q.value.trim(),n=++seq;hits=[];if(!v){dd.hidden=true;return}wait=setTimeout(async()=>{const r=await api('/api/search?q='+encodeURIComponent(v)).catch(()=>[]);if(n!==seq||!alive())return;hits=(r||[]).slice(0,8);dd.innerHTML=hits.length?hits.map(r=>`<div data-s="${esc(r.symbol)}"><b>${esc(r.display)}${mk(r.market)}</b><span>${r.name&&r.name!==r.display?esc(r.name):''}</span></div>`).join(''):'<div class="sub">No match among the ones ZOSH follows.</div>';dd.hidden=false;dd.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>choose(x.dataset.s))},200)};
  q.onkeydown=e=>{if(e.key==='Enter'&&hits.length)choose(hits[0].symbol);else if(e.key==='Escape')dd.hidden=true};q.onblur=()=>setTimeout(()=>{dd.hidden=true},200);
  await load()}
// ---------- Chart replay: a past day, then one more day at a time ----------
// REPLAY-BEGIN
const RPL=(()=>{
  const LAG=30,SEEN=60,AHEAD=20;      // days left out at the end: SEBI's circular of 8 May 2026 asks that price data used for education is at least 30 days old; fewest candles before the start; fewest left to show after a random start
  const usable=B=>{if(!B.length)return[];const cut=new Date(Date.parse(B[B.length-1].time+'T00:00:00Z')-LAG*864e5).toISOString().slice(0,10);return B.filter(b=>b.time<=cut)};
  const enough=B=>B.length>=SEEN+AHEAD;
  // the last trading day on or before a date, kept where there is history behind it and at least one day ahead
  const startAt=(B,t)=>{let i=-1;while(i+1<B.length&&B[i+1].time<=t)i++;return Math.max(SEEN-1,Math.min(B.length-2,i))};
  const random=(B,x)=>SEEN-1+Math.floor(x*(B.length-AHEAD-SEEN+1));
  return{LAG,SEEN,AHEAD,usable,enough,startAt,random}})();
// REPLAY-END
async function replayView(){
  const m=$('#main'),S={sym:'^NSEI',tf:'D',speed:'3',...LS.get('zosh_replay',{})},ind=PX_PREF(),Q=new URLSearchParams(location.hash.split('?')[1]||'');
  if(Q.get('s'))S.sym=Q.get('s').trim();if(!S.sym||typeof S.sym!=='string')S.sym='^NSEI';if(!PX_TF[S.tf])S.tf='D';if(!['1','3','10'].includes(S.speed))S.speed='3';
  let B=[],px=null,at=0,from=0,timer=null,frame=0,range=S.tf==='D'?'6M':PX_TF[S.tf][1],load=0;
  const stop=()=>{if(timer)clearInterval(timer);timer=null;const b=$('#rpplay');if(b)setTxt(b,'Play')};
  const mine=LWC={remove(){stop();if(frame)cancelAnimationFrame(frame);frame=0;if(px)px.remove();px=null}},gone=()=>LWC!==mine;
  m.innerHTML=`<header><div class="eyebrow">Practise reading a chart</div><h1>Chart replay</h1>
    <p class="sub" style="max-width:85ch">Go back to a past day. Everything after it is hidden, and you bring it back one trading day at a time.</p></header>
  <section class="panel" id="rpP">
    <div class="row"><div class="sbadd"><input id="rpq" placeholder="Choose a stock, index or coin" autocomplete="off" aria-label="Choose a stock, index or coin"><div class="dd" id="rpdd" hidden></div></div>
      <label class="sub">Start on <input type="date" id="rpd"></label><button type="button" id="rprnd">Random day</button></div>
    <div class="row" style="align-items:baseline"><h2 id="rpn"></h2><span id="rpm"></span></div>
    <div class="ctrls">${pxSeg('rptf',Object.entries(PX_TF).map(([k,v])=>[k,v[0]]),S.tf,'One candle for each')}${pxSeg('rprng',Object.keys(PX_RANGE).map(x=>[x,x]),range,'Dates shown')}</div>
    <div class="ctrls" id="rpind">${pxChecks(ind)}</div>
    <div id="rpc"></div>
    <div class="rps" id="rps" role="status"></div>
    <div class="row rpb" id="rpb"><button type="button" id="rpback">Back a day</button><button type="button" class="primary" id="rpnext">Next day</button><button type="button" id="rpplay">Play</button><button type="button" id="rpagain">Start again</button><button type="button" id="rpall">Show the rest</button>
      <span class="row rpsp"><span class="sub">Days a second</span>${pxSeg('rpspd',[['1','1'],['3','3'],['10','10']],S.speed,'Days a second')}</span></div>
    <div class="legend"><span>— average of last 50 days</span><span>- - average of last 200 days</span></div>${LWC_CREDIT}</section>
  <p class="note">After you press any button above, the right and left arrow keys also step a day. Every line on the chart is worked out only from the days shown. The latest ${RPL.LAG} days are always left out, so a replay never says anything about today. Prices are adjusted for splits, including later ones, so an old price can be lower than the one people saw that day; dividends are not counted. Nothing here is bought, sold or scored, and what a price did in the past does not say what it will do next. This is for learning, not advice to buy or sell.</p>`;
  const day=t=>new Date(t+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}),days=n=>`${n.toLocaleString('en-IN')} trading day${n===1?'':'s'}`;
  const keep=()=>{LS.set('zosh_replay',{sym:S.sym,tf:S.tf,speed:S.speed})};
  const say=()=>{const left=B.length-1-at,ch=B[at].close/B[from].close-1;$('#rps').setAttribute('aria-live',timer?'off':'polite');
    $('#rps').innerHTML=`<b>${day(B[at].time)}</b>${at>from?` · ${days(at-from)} after the start · price <b class="${cls(ch)}">${pct(ch)}</b> since then`:' · the start day'}<div class="sub">${left?`${days(left)} still hidden`:`That is the last day a replay can show. The ${RPL.LAG} days after it are left out.`}</div>`;
    $('#rpback').disabled=at<=from;$('#rpagain').disabled=at<=from;['rpnext','rpplay','rpall'].forEach(i=>{$('#'+i).disabled=!left})};
  const mark=()=>{const t=px.barOf(B[from].time);px.candles.setMarkers(t?[{time:t,position:'aboveBar',shape:'arrowDown',color:css('--accent'),text:'Start',size:1}]:[])};
  const paint=()=>{frame=0;if(!px||gone())return;px.setBars(B.slice(0,at+1));mark();say()};
  const to=i=>{if(!px)return;at=Math.max(from,Math.min(B.length-1,i));if(at>=B.length-1)stop();if(!frame)frame=requestAnimationFrame(paint)};      // many quick steps are drawn once
  const setRange=x=>{range=x;pxMark('rprng',x);if(px)px.range(x)};
  const begin=i=>{stop();if(frame){cancelAnimationFrame(frame);frame=0}from=at=i;$('#rpd').value=B[i].time;px.setBars(B.slice(0,i+1));mark();say();setRange(range);
    history.replaceState(null,'',`#/replay?s=${encodeURIComponent(S.sym)}&d=${B[i].time}`)};
  const usableNow=on=>['rpd','rprnd','rpback','rpnext','rpplay','rpagain','rpall'].forEach(i=>{$('#'+i).disabled=!on});
  const open=async(t,d0)=>{const n=++load;stop();if(px){px.remove();px=null}S.sym=t;usableNow(false);$('#rps').textContent='';$('#rpn').textContent=sbName(t);$('#rpm').innerHTML=mk(mktOf(t));
    const box=$('#rpc'),old=()=>gone()||n!==load,fail=x=>{box.innerHTML=`<div class="err">${esc(x)}</div>`};box.innerHTML='<div class="loading"><div class="spin"></div>Loading daily history…</div>';
    api('/api/search?q='+encodeURIComponent(t)).then(r=>{const x=(r||[]).find(y=>y.symbol===t);if(x&&x.name&&!old())$('#rpn').textContent=x.name}).catch(()=>{});
    if(!window.LightweightCharts){fail('Chart library could not load (needs internet for the first load).');return}
    let d;try{d=await api('/api/chart?symbol='+encodeURIComponent(t))}catch(e){if(!old())fail(e.message);return}
    if(old())return;B=RPL.usable((d.dates||[]).length?PXM.bars(d):[]);if(!RPL.enough(B)){fail('There is not enough price history here for a replay yet. Choose another one.');return}
    keep();const last=B[B.length-1].time,i=RPL.startAt(B,d0||PXM.back(last,12));$('#rpd').min=B[RPL.SEEN-1].time;$('#rpd').max=B[B.length-2].time;
    px=priceChart(box,null,{bars:B.slice(0,i+1),tf:S.tf,ind,cur:{IN:'₹',MF:'₹',CA:'C$',US:'$',CRYPTO:'$'}[mktOf(t)]||'',ref:Math.min(...B.map(b=>b.close).filter(c=>c>0))});
    usableNow(true);begin(i)};
  symSearch($('#rpq'),$('#rpdd'),t=>{$('#rpq').value='';$('#rpdd').hidden=true;if(t)open(t,px?B[from].time:null)},gone);
  $('#rpd').onchange=e=>{if(px&&e.target.value)begin(RPL.startAt(B,e.target.value))};
  $('#rprnd').onclick=()=>{if(px)begin(RPL.random(B,Math.random()))};
  const step=n=>{stop();to(at+n)},play=()=>{if(!px||at>=B.length-1)return;stop();setTxt($('#rpplay'),'Pause');timer=setInterval(()=>to(at+1),1000/+S.speed)};
  $('#rpback').onclick=()=>step(-1);$('#rpnext').onclick=()=>step(1);$('#rpagain').onclick=()=>step(from-at);$('#rpall').onclick=()=>step(B.length);
  $('#rpplay').onclick=()=>{if(timer){stop();say()}else play()};
  $('#rpP').onkeydown=e=>{if(!['ArrowRight','ArrowLeft'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|SELECT)$/.test(e.target.tagName)&&e.target.type!=='checkbox')return;e.preventDefault();step(e.key==='ArrowRight'?1:-1)};
  document.querySelectorAll('#rpspd button').forEach(b=>b.onclick=()=>{S.speed=b.dataset.r;pxMark('rpspd',S.speed);keep();if(timer)play()});
  document.querySelectorAll('#rprng button').forEach(b=>b.onclick=()=>setRange(b.dataset.r));
  document.querySelectorAll('#rptf button').forEach(b=>b.onclick=()=>{S.tf=b.dataset.r;pxMark('rptf',S.tf);keep();if(px){px.setTf(S.tf);mark()}setRange(S.tf==='D'?'6M':PX_TF[S.tf][1])});
  document.querySelectorAll('#rpind [data-ind]').forEach(x=>x.onchange=()=>{ind[x.dataset.ind]=x.checked;LS.set('zosh_chart_ind',ind);if(px)px.toggle(x.dataset.ind,x.checked)});
  await open(S.sym,/^\d{4}-\d\d-\d\d$/.test(Q.get('d')||'')?Q.get('d'):null)}

async function loadVisuals(r){
  const C=r.currency,H=r.patterns[0]?.horizon||40;
  // ---- chart
  const page=$('#lwc');let d;try{d=await api('/api/chart?symbol='+encodeURIComponent(r.symbol))}catch(e){page.innerHTML=`<div class="err">${esc(e.message)}</div>`;if(page.isConnected!==false)pastPanels(r,null);return}
  if(page.isConnected===false)return;      // the visitor has moved to another page
  pastPanels(r,d);
  const active=[...r.today,...r.forming].map(p=>p.pattern);
  const graded=r.patterns.filter(p=>['Strong','Moderate'].includes(p.grade)).map(p=>p.pattern);
  const ids=Object.keys(d.markers).sort((a,b)=>(active.includes(b)-active.includes(a))||(graded.includes(b)-graded.includes(a)));
  const nowTxt=id=>r.today.some(p=>p.pattern===id)?'happened on the latest day':'close to happening';
  const pname=id=>{const p=r.patterns.find(x=>x.pattern===id);return (d.markers[id]?.name||id)+(p?` · ${GNAME[p.grade]||p.grade}`:'')+(active.includes(id)?' · '+nowTxt(id):'')};
  $('#pat').innerHTML='<option value="">None</option>'+ids.map((id,i)=>`<option value="${id}" ${i===0?'selected':''}>${esc(pname(id))} (${d.markers[id].events.length})</option>`).join('');
  const el=$('#lwc');
  if(!window.LightweightCharts){el.innerHTML='<div class="err">Chart library could not load (needs internet for the first load).</div>';return}
  const k=lwcColors(),ind=PX_PREF(),PX=LWC=priceChart(el,d,{tf:'D',ind,cur:C}),cs=PX.candles;
  let plines=[];const tag=(w,x)=>innerWidth<700?'':`${w} (${x.touches})`;     // on a phone the words covered the latest prices; the list below the chart has them
  const drawLevels=()=>{plines.forEach(p=>cs.removePriceLine(p));plines=[];if(!$('#lv').checked)return;
    (d.levels.support||[]).forEach(x=>plines.push(cs.createPriceLine({price:x.price,color:k.up,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:tag('support',x)})));
    (d.levels.resistance||[]).forEach(x=>plines.push(cs.createPriceLine({price:x.price,color:k.dn,lineWidth:1,lineStyle:1,axisLabelVisible:true,title:tag('resistance',x)})))};
  drawLevels();$('#lv').onchange=drawLevels;
  $('#lvls').innerHTML=`<div><div class="eyebrow">Above: prices where it often stopped rising (resistance)</div>${(d.levels.resistance||[]).map(x=>`<div>${C}${pnum(x.price)} <span class="sub">(${pct(x.distance)} away · ${x.touches} turns · last ${esc(x.last_touch)})</span></div>`).join('')||'<span class="sub">none nearby</span>'}</div><div><div class="eyebrow">Below: prices where it often stopped falling (support)</div>${(d.levels.support||[]).map(x=>`<div>${C}${pnum(x.price)} <span class="sub">(${pct(x.distance)} away · ${x.touches} turns · last ${esc(x.last_touch)})</span></div>`).join('')||'<span class="sub">none nearby</span>'}</div><div class="note">The price turned at each of these at least twice in the last 3 years. It may not do so again.</div>`;
  const setMarkers=()=>{const id=$('#pat').value;if(!id){cs.setMarkers([]);return}const m=d.markers[id];const buy=m.sign!==-1;
    cs.setMarkers(m.events.map(([t,ret,hit])=>[PX.barOf(t),hit]).filter(([t])=>t).map(([t,hit])=>({time:t,position:buy?'belowBar':'aboveBar',shape:buy?'arrowUp':'arrowDown',color:hit===true?k.up:hit===false?k.dn:k.mu,size:1})));
    const done=m.events.filter(e=>e[2]!==null),hits=done.filter(e=>e[2]).length;
    $('#evinfo').innerHTML=`<b>${esc(m.name)}</b>: ${m.events.length} past signals. ${done.length?`Judged over ${m.hold} trading days in the ${STATIC?(m.sign===-1?'down':'up'):(m.sign===-1?'SELL':'BUY')} direction: <b>${hits}/${done.length}</b> came true (${pct(hits/done.length,0,false)}).`:'No graded direction for this pattern in this stock, so markers are grey.'} Click a marker for details.`};
  setMarkers();$('#pat').onchange=setMarkers;
  const ink=chartInk(PX,r.symbol,C,PX.dp),finder=patternFinder(PX,ink,r.market==='CRYPTO'?'day':'trading day',r.market==='MF');
  PX.chart.subscribeClick(p=>{const id=$('#pat').value;if(!id||!p.time||!ink.free())return;const m=d.markers[id],E=m.events.filter(x=>PX.sameBar(x[0],p.time));if(!E.length)return;
    $('#evinfo').innerHTML=E.map(e=>`<div><b>${esc(e[0])}</b> · ${esc(m.name)} at ${C}${pnum(d.c[d.dates.indexOf(e[0])])}. ${e[1]==null?'Too recent to judge.':`Over the next ${m.hold} trading days the price moved <b class="${cls(e[1])}">${pct(e[1])}</b>${e[2]===true?' → <span class="hit">came true</span>':e[2]===false?' → <span class="miss">missed</span>':''}.`}</div>`).join('')});
  const setRange=x=>{pxMark('rng',x);PX.range(x)};
  document.querySelectorAll('#rng button').forEach(b=>b.onclick=()=>setRange(b.dataset.r));setRange('1Y');
  document.querySelectorAll('#tf button').forEach(b=>b.onclick=()=>{pxMark('tf',b.dataset.r);PX.setTf(b.dataset.r);setMarkers();ink.refresh();finder.setTf(b.dataset.r);setRange(PX_TF[b.dataset.r][1])});
  document.querySelectorAll('#pxind [data-ind]').forEach(x=>x.onchange=()=>{ind[x.dataset.ind]=x.checked;LS.set('zosh_chart_ind',ind);PX.toggle(x.dataset.ind,x.checked)});
  // ---- cone (desktop only: the website does not draw what followed a pattern that shows now)
  if(!STATIC){
  const opts=[['analogs','Look-alike price paths'],...ids.filter(id=>active.includes(id)||graded.includes(id)).map(id=>[id,d.markers[id].name+(active.includes(id)?` (${nowTxt(id)})`:'')])];
  $('#conesrc').innerHTML=opts.map(([v,l],i)=>`<option value="${v}" ${(active.length?v===ids[0]:i===0)?'selected':''}>${esc(l)}</option>`).join('');
  const drawCone=async()=>{const src=$('#conesrc').value;
    // The forward view draws the cone alongside a matched control and the measured edge in R.
    const url=`/api/forward?symbol=${encodeURIComponent(r.symbol)}&source=${src}`;
    let c;try{c=await api(url)}catch(e){setTxt($('#conetxt'),e.message);return}
    if(!$('#cCone'))return;      // the visitor has moved to another page
    const old=charts.find(x=>x.canvas&&x.canvas.id==='cCone');if(old){old.destroy();charts.splice(charts.indexOf(old),1)}
    if(!c.bands){$('#conetxt').innerHTML=`Only ${c.n||0} usable past cases for ${esc(c.label)}, too few to draw.`;return}
    const ctrl=c.control&&c.control.bands?c.control:null;
    const L=c.last,X=[...Array(c.days+1).keys()],sc=a=>a.map(v=>+(v*L).toFixed(2));const k2=lwcColors();
    const ds=[...c.paths.map(p=>({data:sc(p.path),borderColor:k2.mu+'40',borderWidth:1,pointRadius:0,label:'_'+p.date})),
      ...(ctrl?[{data:sc(ctrl.bands[50]),borderColor:k2.dn,borderWidth:2,borderDash:[5,4],pointRadius:0,label:'Typical path from random nearby days'}]:[]),
      {data:sc(c.bands[90]),borderColor:'transparent',pointRadius:0,label:'90th pct',fill:false},
      {data:sc(c.bands[10]),borderColor:'transparent',backgroundColor:k2.ac+'22',pointRadius:0,label:'8 in 10 cases ended inside',fill:'-1'},
      {data:sc(c.bands[75]),borderColor:'transparent',pointRadius:0,label:'75th',fill:false},
      {data:sc(c.bands[25]),borderColor:'transparent',backgroundColor:k2.ac+'44',pointRadius:0,label:'Half the cases ended inside',fill:'-1'},
      {data:sc(c.bands[50]),borderColor:k2.ac,borderWidth:2.5,pointRadius:0,label:'Typical path'}];
    charts.push(new Chart($('#cCone'),{type:'line',data:{labels:X,datasets:ds},options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'nearest',intersect:false},plugins:{legend:{labels:{filter:i=>!i.text.startsWith('_')&&!['90th pct','75th'].includes(i.text),boxWidth:12}},tooltip:{filter:i=>!i.dataset.label.startsWith('_')}},scales:{x:{title:{display:true,text:'trading days from today'},grid:{display:false},ticks:{maxTicksLimit:8}},y:{title:{display:true,text:'price'},grid:{color:k2.ln},ticks:{callback:v=>C+v}}}}}));
    const s=c.summary;
    let html=`Based on ${esc(c.label)} (${c.n} cases), drawn from today's price of ${C}${pnum(L)}. After ${c.days} trading days: higher in <b>${pct(s.up_share,0,false)}</b> of cases`
      + (s.normal_up_share!=null?` (an ordinary 3-month stretch: ${pct(s.normal_up_share,0,false)})`:'')
      + `. Typical change <b class="${cls(s.median)}">${pct(s.median)}</b>; 8 in 10 ended between <b>${C}${pnum(L*(1+s.p10))}</b> and <b>${C}${pnum(L*(1+s.p90))}</b>.`;
    if(ctrl){
      const o=c.outcome||{}, cs=ctrl.summary;
      html+=`<div class="fnote" style="margin-top:8px">`
        +`<span><b>Against a matched control.</b> Random nearby days in the same stock over the same horizon: higher in ${pct(cs.up_share,0,false)} of cases, median ${pct(cs.median)}. `
        +`Measured on the barrier the app trades (${esc(o.barrier||'')}): this setup <b class="${cls(o.expectancy_R)}">${Rbit(o.expectancy_R)}</b> per trade vs the control's <b>${Rbit(o.control_R)}</b> — an edge of <b class="${cls(o.edge_R)}">${Rbit(o.edge_R)}</b>`
        + (o.edge_net!=null?` (${Rbit(o.edge_net)} after costs)`:'')
        + (o.t!=null?`, t=${num(o.t,2)}`:'') + `.</span>`
        +`<span>${esc(c.verdict||'')}</span></div>`;
    }
    html+=`<div class="sub" style="margin-top:6px">On the way, the price usually dipped ${pct(Math.abs(s.worst_dip_median),1,false)} at its worst. This is what happened before, not a promise.</div>`;
    $('#conetxt').innerHTML=html;
  };
  $('#conesrc').onchange=drawCone;drawCone()}
  // ---- results
  const top=r.today.find(p=>p.plan)||r.forming.find(p=>p.plan);
  api(`/api/results?symbol=${encodeURIComponent(r.symbol)}${top?'&hold='+top.plan.hold_days:''}`).then(x=>{
    const b=$('#resbox');if(!b)return;if((!x.events||!x.events.length)&&!x.next&&(STATIC||['MF','CRYPTO','INDEX'].includes(r.market))){b.style.display='none';return}
    if(!x.events||!x.events.length){b.innerHTML=`<h2>How it moved after past results</h2><div class="empty">No past results dates found${x.source?' ('+esc(x.source)+')':''}.${x.next?` Next results: <b>${esc(x.next)}</b>.`:''}</div>`;return}
    const s=x.stats||{},ev=x.events.slice(-16);
    b.innerHTML=`<h2>How it moved after past results</h2>
      ${x.in_hold?`<div class="warn">⚠ Next results on <b>${esc(x.next)}</b> ${STATIC?`fall inside the pattern's usual window (to about ${esc(x.exit_by)})`:`fall inside the suggested hold (exit around ${esc(x.exit_by)})`}. Results days have moved this stock ${pct(s.avg_abs_r1,1,false)} on average (vs ${pct(s.normal_abs_2d,1,false)} on an ordinary 2 days).${STATIC?' Past pattern results did not separate out results days.':' Consider a smaller size or waiting.'}</div>`:x.next?`<div class="sub">Next results: <b>${esc(x.next)}</b>${x.exit_by?(STATIC?' (after the pattern\'s usual window)':' (after the suggested hold)'):''}.</div>`:''}
      <div class="tiles"><div class="tile"><b>${x.n}</b><span>past results found (${esc(x.source)})</span></div><div class="tile"><b class="${cls(s.median_r1)}">${pct(s.median_r1)}</b><span>typical move the next day</span></div><div class="tile"><b>${pct(s.up_r1,0,false)}</b><span>rose the next day</span></div><div class="tile"><b>${pct(s.avg_abs_r1,1,false)}</b><span>average size of move (ordinary 2 days: ${pct(s.normal_abs_2d,1,false)})</span></div><div class="tile"><b class="${cls(s.median_r20)}">${pct(s.median_r20)}</b><span>median 1 month after (${pct(s.up_r20,0,false)} higher)</span></div><div class="tile"><b><span class="down">${pct(s.biggest_drop,0)}</span> / <span class="up">${pct(s.biggest_jump,0)}</span></b><span>worst / best next-day move</span></div></div>
      <div class="chart sm" style="height:180px"><canvas id="cRes"></canvas></div>
      <div class="tw"><table><thead><tr><th class="l">Results date</th><th>Next day</th><th>5 days</th><th>1 month</th><th>3 months</th></tr></thead><tbody>${ev.slice().reverse().map(e=>`<tr><td class="l">${esc(e.date)}</td>${['r1','r5','r20','r63'].map(k=>`<td class="${cls(e[k])}">${pct(e[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="note">Measured from the close before the results date.</p>`;
    if(window.Chart){const k2=lwcColors();charts.push(new Chart($('#cRes'),{type:'bar',data:{labels:ev.map(e=>e.date),datasets:[{label:'Next-day move %',data:ev.map(e=>e.r1==null?null:+(e.r1*100).toFixed(1)),backgroundColor:ev.map(e=>(e.r1||0)>=0?k2.up:k2.dn)}]},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8}},y:{ticks:{callback:v=>v+'%'},grid:{color:k2.ln}}}}}))}
  }).catch(e=>{$('#resbox').innerHTML=`<h2>How it moved after past results</h2><div class="err">${esc(e.message)}</div>`});
}
// ---------- what holding it did in the past, and each month of each year (no page needed; tests/test_past_holding.py checks the sums against pandas) ----------
// PAST-BEGIN
const PAST=(()=>{
  const LAG=30,YEARS=[1,3,5],MIN=12;      // days left out at the end, as in SEBI's rule for prices used in education; holding periods; fewest starting months worth showing
  const id=(y,m)=>`${y}-${String(m).padStart(2,'0')}`,add=(k,n)=>{const x=+k.slice(0,4)*12+ +k.slice(5)-1+n;return id(Math.floor(x/12),x%12+1)};
  // finished months, oldest first: [{m:'2024-03', r: change from the month before, or null}]. first and last are the
  // first and last day of the history in use; the first month has no month before it to compare with
  const months=(S,first,last)=>{const cut=new Date(Date.parse(last+'T00:00:00Z')-LAG*864e5+864e5).toISOString().slice(0,7),out=[];      // the month of the day after the cut is not over by the cut
    for(let k=add(first.slice(0,7),1);k<cut;k=add(k,1))out.push({m:k,r:((S.grid||{})[k.slice(0,4)]||[])[+k.slice(5)-1]??null});
    while(out.length&&out[0].r==null)out.shift();while(out.length&&out[out.length-1].r==null)out.pop();return out};
  const mid=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(s[(n-1)>>1]+s[n>>1])/2:null};
  // bought at the end of each month and sold at the end of the month that many years later
  const hold=(M,years)=>{const h=years*12,W=[];
    for(let i=0;i+h<=M.length;i++){let g=1;for(let j=i;j<i+h&&g!=null;j++)g=M[j].r==null?null:g*(1+M[j].r);if(g!=null)W.push({from:add(M[i].m,-1),to:M[i+h-1].m,r:g-1})}
    if(W.length<MIN)return null;const by=[...W].sort((a,b)=>a.r-b.r);
    return{years,n:W.length,apart:Math.floor(M.length/h),lost:W.filter(w=>w.r<0).length,worst:by[0],best:by[by.length-1],mid:mid(W.map(w=>w.r)),all:W}};
  const yearly=(r,years)=>Math.pow(1+r,1/years)-1;
  const table=M=>{const years=[...new Set(M.filter(x=>x.r!=null).map(x=>x.m.slice(0,4)))].sort().reverse(),grid={};years.forEach(y=>grid[y]=Array(12).fill(null));
    M.forEach(x=>{if(x.r!=null)grid[x.m.slice(0,4)][+x.m.slice(5)-1]=x.r});
    const of=Array.from({length:12},(_,i)=>years.map(y=>grid[y][i]).filter(v=>v!=null));
    return{years,grid,median:of.map(mid),win:of.map(a=>a.length?a.filter(v=>v>0).length/a.length:null),n:of.map(a=>a.length)}};
  // chance of month-to-month differences this big from luck alone (Kruskal-Wallis, as in calendar_stats() in events.py); null with under 3 years of any month
  const luck=G=>{const X=[];G.years.forEach(y=>G.grid[y].forEach((v,m)=>{if(v!=null)X.push([v,m])}));if(G.n.some(n=>n<3))return null;
    X.sort((a,b)=>a[0]-b[0]);const N=X.length,sum=Array(12).fill(0);let ties=0;
    for(let i=0;i<N;){let j=i;while(j<N&&X[j][0]===X[i][0])j++;for(let k=i;k<j;k++)sum[X[k][1]]+=(i+j+1)/2;ties+=(j-i)**3-(j-i);i=j}
    const c=1-ties/(N**3-N);if(!(c>0))return 1;const x=Math.max(0,(12/(N*(N+1))*sum.reduce((a,r,m)=>a+r*r/G.n[m],0)-3*(N+1))/c);
    // upper tail of chi-squared with 11 degrees of freedom
    const z=Math.sqrt(x/2),t=1/(1+.3275911*z),erfc=t*(.254829592+t*(-.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))*Math.exp(-z*z);
    let q=1,a=1;for(let k=1;k<5;k++){q*=x/(2*k+1);a+=q}return Math.min(1,erfc+Math.sqrt(2*x/Math.PI)*Math.exp(-x/2)*a)};
  return{LAG,YEARS,months,hold,yearly,table,luck}})();
// PAST-END
function pastPanels(r,d){const H=$('#hold'),T=$('#heat');if(!H||!T)return;const S=d&&d.seasonality,none=t=>`<div class="empty">${t}</div>`;
  const M=S&&d.dates.length?PAST.months(S,r.summary.first_date,d.dates[d.dates.length-1]):[];
  if(!M.length){H.innerHTML=T.innerHTML=none(d?'Not enough price history yet.':'Prices could not be read just now.');return}
  const G=PAST.table(M),cell=v=>{if(v==null)return '<td></td>';const a=Math.min(1,Math.abs(v)/0.15);return `<td style="background:color-mix(in srgb, ${v>=0?'var(--up)':'var(--down)'} ${Math.round(a*70)}%, transparent)">${(v*100).toFixed(1)}</td>`};
  T.innerHTML=`<table class="heat2"><thead><tr><th>Year</th>${MTN.map(m=>`<th>${m}</th>`).join('')}</tr></thead><tbody>${G.years.map(y=>`<tr><th class="l">${y}</th>${G.grid[y].map(cell).join('')}</tr>`).join('')}<tr><th class="l">Median</th>${G.median.map(cell).join('')}</tr><tr><th class="l">% up</th>${G.win.map(w=>`<td>${w==null?'':Math.round(w*100)+'%'}</td>`).join('')}</tr><tr><th class="l">Years</th>${G.n.map(n=>`<td>${n}</td>`).join('')}</tr></tbody></table>`;
  const p=PAST.luck(G),N=$('#moyN');if(N)N.textContent=`The typical move in each month, from the same months as the table above. ${p==null?'There are too few years to tell a pattern from luck.':(p<0.05?'The differences between months are bigger than luck alone would usually give':'The differences between months are small enough to be plain luck')+` (p = ${num(p,2)}).`}`;
  if(window.Chart&&$('#cM')){const med=G.median.map(v=>v==null?null:+(v*100).toFixed(1));
    charts.push(new Chart($('#cM'),{type:'bar',data:{labels:MTN,datasets:[{label:'Median %',data:med,backgroundColor:med.map(v=>v>=0?css('--up'):css('--down'))}]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false},tooltip:{callbacks:{afterLabel:c=>`Up in ${Math.round(G.win[c.dataIndex]*100)}% of ${G.n[c.dataIndex]} years`}}},scales:{x:{grid:{display:false}},y:{ticks:{callback:v=>v+'%'},grid:{color:css('--line')}}}}}))}
  const R=PAST.YEARS.map(y=>PAST.hold(M,y)).filter(Boolean),yrs=y=>`${y} year${y>1?'s':''}`;
  if(!R.length){H.innerHTML=none('This needs at least two years of price history.');return}
  const res=(v,y,w)=>`<td><b class="${cls(v)}">${pct(v,0)}</b>${y>1?`<div class="sub">${pct(PAST.yearly(v,y))} a year</div>`:''}${w?`<div class="sub">bought ${mtMon(w.from)}</div>`:''}</td>`;
  const long=R[R.length-1],short=PAST.YEARS.filter(y=>!R.some(x=>x.years===y)),fund=r.market==='MF';
  H.innerHTML=`<p class="sub">Suppose someone bought at the end of any month since ${mtMon(R[0].all[0].from)} and sold exactly ${R.map(x=>x.years).join(', ').replace(/, (\d)$/,' or $1')} year${long.years>1?'s':''} later. This counts how every one of those turned out, up to ${mtMon(M[M.length-1].m)}.</p>
    <div class="tw"><table class="hold"><thead><tr><th class="l">Held for</th><th>Ended in a loss</th><th>Worst</th><th>Middle</th><th>Best</th></tr></thead><tbody>${R.map(x=>`<tr><td class="l"><b>${yrs(x.years)}</b></td><td><b>${x.lost&&x.lost/x.n<.01?'under 1%':x.lost<x.n&&x.lost/x.n>.99?'over 99%':pct(x.lost/x.n,0,false)}</b><div class="sub">${x.lost} of ${x.n}</div></td>${res(x.worst.r,x.years,x.worst)}${res(x.mid,x.years)}${res(x.best.r,x.years,x.best)}</tr>`).join('')}</tbody></table></div>
    ${window.Chart?`<div class="row" style="justify-content:space-between;margin-top:14px"><h3 id="holdH"></h3><div id="holdS"></div></div><div class="chart sm"><canvas id="cH" role="img" aria-label="Result for every starting month"></canvas></div>`:''}
    <p class="note">${short.length?`There is not enough history to show ${short.map(yrs).join(' or ')}. `:''}These periods overlap, so they are far fewer separate results than they look: only ${long.apart} period${long.apart===1?'':'s'} of ${yrs(long.years)} fit${long.apart===1?'s':''} end to end in this history. ${fund?'Fund costs are already in the price; exit load and tax are not counted.':r.market==='CRYPTO'?'Trading costs and tax are not counted.':'Price only: dividends, trading costs and tax are not counted.'}${['IN','US','CA'].includes(r.market)?' Companies that failed and left the exchange are not on this site, so the stocks here tend to look better than stocks did as a whole.':''} The latest ${PAST.LAG} days are left out. This is history, not a forecast, and not a reason to buy or sell.</p>`;
  if(!window.Chart)return;
  let ch=null;const draw=y=>{const x=R.find(q=>q.years===y);pxMark('hz',String(y));$('#holdH').textContent=`Held for ${yrs(y)}: the result for every starting month`;
    if(ch){ch.destroy();charts=charts.filter(c=>c!==ch)}
    const up=css('--up'),dn=css('--down');ch=new Chart($('#cH'),{type:'bar',data:{labels:x.all.map(w=>mtMon(w.from)),datasets:[{label:'Result %',data:x.all.map(w=>+(w.r*100).toFixed(1)),backgroundColor:x.all.map(w=>w.r<0?dn:up),barPercentage:1,categoryPercentage:.9}]},
      options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false},tooltip:{displayColors:false,callbacks:{title:t=>{const w=x.all[t[0].dataIndex];return `Bought end of ${mtMon(w.from)}, sold end of ${mtMon(w.to)}`},label:t=>pct(x.all[t.dataIndex].r)}}},
        scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8,maxRotation:0}},y:{ticks:{maxTicksLimit:5,callback:v=>v<-100?'':v+'%'},grid:{color:css('--line')}}}}});charts.push(ch)};
  $('#holdS').innerHTML=R.length>1?pxSeg('hz',R.map(x=>[String(x.years),yrs(x.years)]),String(long.years),'Held for, in the chart'):'';
  document.querySelectorAll('#hz button').forEach(b=>b.onclick=()=>draw(+b.dataset.r));draw(long.years);
}
function drawStock(r){
  if(!window.Chart)return;kill();
  const fg=css('--muted'),ln=css('--line'),ac=css('--accent'),up=css('--up'),dn=css('--down'),fgc=css('--fg'),C=r.currency;
  Chart.defaults.color=fg;Chart.defaults.borderColor=ln;Chart.defaults.font.family=css('--sans');Chart.defaults.font.size=11;
  const base={responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},elements:{point:{radius:0}},plugins:{legend:{labels:{boxWidth:12}}}};
  const yr={maxTicksLimit:10,callback:function(v){return this.getLabelForValue(v).slice(0,4)}};
  const D=r.chart;
  if($('#cP'))charts.push(new Chart($('#cP'),{type:'line',data:{labels:D.d,datasets:[{label:'Close',data:D.c,borderColor:fgc,borderWidth:1.4}]},options:base}));
  charts.push(new Chart($('#cD'),{type:'line',data:{labels:D.d,datasets:[{label:'From high %',data:D.dd,borderColor:dn,backgroundColor:dn+'33',fill:true,borderWidth:1}]},
    options:{...base,plugins:{legend:{display:false}},scales:{x:{ticks:yr,grid:{display:false}},y:{max:0,ticks:{maxTicksLimit:4,callback:v=>v+'%'},grid:{color:ln}}}}}));
  const Y=r.summary.yearly,yk=Object.keys(Y),yv=yk.map(k=>+(Y[k]*100).toFixed(1));
  charts.push(new Chart($('#cY'),{type:'bar',data:{labels:yk,datasets:[{label:'Return %',data:yv,backgroundColor:yv.map(v=>v>=0?up:dn)}]},
    options:{...base,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:10}},y:{ticks:{callback:v=>v+'%',maxTicksLimit:4},grid:{color:ln}}}}}));
}
// ---------- Income tax planner (tax year 2026-27) ----------
// Everything here runs in the browser; nothing typed or uploaded leaves the device.
// TOOLPAGE-BEGIN
const RS2=v=>v==null||!isFinite(v)?'–':(v<0?'-':'')+'₹'+num(Math.abs(v),2);
const RS=v=>v==null||!isFinite(v)?'–':(v<0?'-':'')+'₹'+Math.round(Math.abs(v)).toLocaleString('en-IN');
// TOOLPAGE-END
const TAXF={
  salary:[['basic','Basic salary'],['da','Dearness allowance (DA)'],['hra_received','HRA received'],['other_allowances','Special and other taxable allowances'],['bonus','Bonus or variable pay'],['employer_nps','Employer NPS contribution','Paid by your employer into your NPS account'],['professional_tax','Professional tax deducted'],['old_exempt','Allowances exempt in the old regime','LTA claimed, children\'s education (₹3,000/month a child) and hostel (₹9,000/month a child)']],
  other:[['savings_interest','Savings account interest'],['deposit_interest','FD, RD and post office interest'],['rent_received','Rent received (home you let out)'],['municipal_tax','Municipal tax paid on that home'],['letout_interest','Home-loan interest on that home'],['family_pension','Family pension'],['other_income','Any other income (taxed at slab rates)']],
  ded:[['sec123','Section 123 (old 80C): EPF, PPF, ELSS, life insurance, home-loan principal, children\'s tuition fees, 5-year tax-saving FD','Limit ₹1,50,000 a year in total'],['nps_self_extra','Your own extra NPS contribution (80CCD(1B))','Up to ₹50,000, over and above section 123'],['health_self','Health insurance premium: you, spouse, children','₹25,000 limit (₹50,000 if you or your spouse is 60+), includes up to ₹5,000 health check-ups'],['health_parents','Health insurance premium: parents','₹25,000 limit (₹50,000 if a parent is 60+)'],['home_loan_interest','Home-loan interest on the home you live in','Up to ₹2,00,000'],['education_loan_interest','Education-loan interest (80E)','Full interest, for up to 8 years'],['donation_100','Donations that are 100% deductible','For example PM CARES, PM National Relief Fund'],['donation_50','Donations that are 50% deductible','Most registered charities; the qualifying limit is not applied here'],['medical_80ddb','Treatment of specified diseases (80DDB)','Up to ₹40,000 (₹1,00,000 if 60+)']],
};
const taxLoad=()=>{const d=LS.get('zosh_tax',null);return d&&typeof d==='object'?d:{age:'<60',city:'Other',mode:'year'}};
const taxSave=d=>LS.set('zosh_tax',d);
function taxInput(d){const k=d.mode==='month'?12:1,o={...d};for(const [f] of TAXF.salary)o[f]=(+d[f]||0)*k;return o}
function taxIdeas(inp){
  const base=TAX.compare(inp),cur=Math.min(base.new.tax,base.old.tax),ideas=[],sal=(+inp.basic||0)+(+inp.da||0);
  const tryIt=(title,why,patch,free)=>{const c=TAX.compare({...inp,...patch}),save=cur-Math.min(c.new.tax,c.old.tax);if(save>=100)ideas.push({title,why,save,free,regime:c.better})};
  if(sal){const cap=Math.floor(.14*sal),have=+inp.employer_nps||0,add=Math.min(cap-have,+inp.other_allowances||0);
    if(add>0)tryIt('Move part of your salary into employer NPS',`Ask your employer to pay up to 14% of basic + DA (${RS(cap)} a year) into your NPS instead of as an allowance. It is deductible in both regimes and your CTC stays the same, but the money stays in NPS until 60 (part must buy an annuity).`,{employer_nps:have+add,other_allowances:(+inp.other_allowances||0)-add},true)}
  if((+inp.rent_paid||0)>0&&!(+inp.hra_received)&&sal&&(+inp.other_allowances||0)>0){const h=Math.min(+inp.other_allowances,(TAX.METRO_50.includes(inp.city)?.5:.4)*sal);
    tryIt('Ask for HRA in your salary structure',`You pay rent but get no HRA. If part of your allowances is relabelled as HRA (${RS(h)} a year), the old regime exempts much of it. Keep rent receipts, and the landlord's PAN if rent is over ₹1 lakh a year.`,{hra_received:h,other_allowances:+inp.other_allowances-h},true)}
  const oa=+inp.other_allowances||0;
  if(oa>0){const meal=Math.min(oa,105600);tryIt('Take part of your pay as meal vouchers',`Food vouchers or a meal card up to ₹200 a meal are tax-free (Income-tax Rules, 2026; about ${RS(meal)} a year for 2 meals on 22 working days). The 2026 Rules allow this in both regimes. Cash food allowance stays taxable, and your employer has to offer it.`,{other_allowances:oa-meal},true)}
  if(oa>0)tryIt('Take ₹15,000 a year as gift vouchers','Non-cash gifts and vouchers from your employer are tax-free up to ₹15,000 a year (raised from ₹5,000 by the 2026 Rules), in both regimes.',{other_allowances:oa-Math.min(oa,15000)},true);
  const kids=Math.min(2,+inp.children||0),hst=Math.min(kids,+inp.hostel||0),cea=kids*36000+hst*108000;
  if(cea>0&&oa>0)tryIt("Children's education and hostel allowance",`Up to ₹3,000 a month a child for education and ₹9,000 a month a child for a hostel (2 children at most) are exempt in the old regime from tax year 2026-27, up from ₹100 and ₹300. That is ${RS(cea)} a year for you if part of your allowances is relabelled.`,{old_exempt:(+inp.old_exempt||0)+Math.min(oa,cea),other_allowances:oa-Math.min(oa,cea)},true);
  const room=150000-(+inp.sec123||0);if(room>0)tryIt('Use the rest of section 123 (old 80C)',`You have ${RS(room)} of room left. PPF, ELSS funds, voluntary PF, a 5-year tax-saving FD or Sukanya Samriddhi all qualify. Only helps if the old regime ends up cheaper.`,{sec123:150000},false);
  if((+inp.nps_self_extra||0)<50000)tryIt('Put up to ₹50,000 of your own money in NPS (80CCD(1B))','This is on top of section 123 and only counts in the old regime. NPS is locked until 60.',{nps_self_extra:50000},false);
  const hs=(inp.age!=='<60'||inp.self_senior_spouse)?50000:25000;if((+inp.health_self||0)<hs)tryIt('Health insurance for your family',`Premiums up to ${RS(hs)} are deductible in the old regime, and you get cover.`,{health_self:hs},false);
  const hp=inp.parents_senior?50000:25000;if((+inp.health_parents||0)<hp)tryIt("Health insurance for your parents",`A separate limit of ${RS(hp)} in the old regime.`,{health_parents:hp},false);
  const best=base[base.better],mr=best.marginal_rate,intr=(+inp.savings_interest||0)+(+inp.deposit_interest||0),moves=[];
  if(intr>0&&mr>0)moves.push(['Keep savings in your parents\' names (not your spouse\'s)',`Money you give your parents or adult children belongs to them, so the interest is taxed at their rate. If they pay no tax, moving the deposits earning your ${RS(intr)} of interest would save up to ${RS(intr*mr*1.04)} a year. Money given to a spouse or minor child is added back to your income (clubbing), so that saves nothing.`]);
  moves.push(['PPF and EPF interest is tax-free in both regimes','Even in the new regime, interest on PPF (7.1% now) and EPF is not taxed, unlike FD interest. Voluntary PF (VPF) earns the EPF rate; interest stays tax-free while your own PF + VPF is within ₹2.5 lakh a year.']);
  moves.push(['Use the ₹1.25 lakh equity exemption every year','Long-term gains on shares and equity funds are tax-free up to ₹1.25 lakh a year in both regimes. Selling and buying back each year uses it up instead of letting gains pile up. Hold for more than 12 months: short-term gains pay 20%, long-term 12.5%. Book losses to set off gains. The Capital gains tab works out the numbers.']);
  moves.push(['Debt funds instead of FDs delay the tax','FD interest is taxed every year as it accrues. Gains on a debt fund are taxed at the same slab rate but only when you sell, so the tax is delayed and the money compounds meanwhile.']);
  if(base.better==='old'||(+inp.home_loan_interest||0)>0)moves.push(['Take a home loan jointly with your spouse','If you both own the home and repay the loan, each of you can claim up to ₹2 lakh of interest and ₹1.5 lakh of principal (section 123) in the old regime.']);
  if((+inp.rent_paid||0)===0&&(+inp.hra_received||0)>0)moves.push(['Pay rent to parents who own your home',"If you live in a home your parents own, you can pay them rent and claim HRA in the old regime. It must be real (bank transfers, a rent agreement), and they declare it as income, so it helps when their tax rate is lower."]);
  moves.push(['Choose the regime again every year','Salaried people can pick the new or old regime each year when filing. Recheck when your salary, rent, loan or family changes.']);
  return {base,cur,ideas:ideas.sort((a,b)=>(b.free-a.free)||(b.save-a.save)),moves}}
async function readPayslip(file,pw){let text='';
  if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){
    if(!window.pdfjsLib){await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the PDF reader. Check your connection.'));document.head.appendChild(s)});
      pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'}
    let doc;try{doc=await pdfjsLib.getDocument({data:await file.arrayBuffer(),password:pw||undefined}).promise}
    catch(e){if(e&&e.name==='PasswordException')throw new Error('This payslip is password protected. Type its password (often your PAN or date of birth) and choose the file again.');throw new Error('Could not read this PDF.')}
    for(let i=1;i<=Math.min(doc.numPages,3);i++){const tc=await (await doc.getPage(i)).getTextContent();text+=tc.items.map(x=>x.str).join(' ')+'\n'}}
  else text=await file.text();
  if(!text.trim())throw new Error('No text found. A scanned (image) payslip cannot be read here; type the numbers instead.');
  return parsePayslip(text)}
function parsePayslip(t){const grab=re=>{const m=t.match(new RegExp('(?:'+re+')[^0-9\\n]{0,30}?(\\d[\\d,]*(?:\\.\\d{1,2})?)','i'));return m?+m[1].replace(/,/g,''):null};
  return {basic:grab('basic(?:\\s+(?:salary|pay|wage))?'),da:grab('dearness allowance|\\bD\\.?A\\.?\\b'),hra_received:grab('house rent allowance|\\bH\\.?R\\.?A\\.?\\b'),
    other_allowances:grab('special allowance|other allowance|flexi(?:ble)? (?:benefit|pay)'),employer_nps:grab("employer'?s? (?:contribution (?:to|towards) )?N\\.?P\\.?S|N\\.?P\\.?S\\.? \\(?employer"),
    professional_tax:grab('professional tax|prof\\.? tax|\\bP\\.?\\s?Tax\\b'),pf:grab('(?:employee\'?s? )?(?:provident fund|\\bE?\\.?P\\.?F\\.?\\b)'),tds:grab('income tax|\\bT\\.?D\\.?S\\b')}}
function taxView(){
  const m=$('#main');let d=taxLoad();
  const fld=([k,l,h],v,suf='')=>`<label class="sub" title="${esc(h||'')}">${esc(l)}${h?`<span class="hint">${esc(h)}</span>`:''}<input type="number" min="0" step="any" data-k="${k}" value="${v!=null&&v!==''?esc(v):''}" placeholder="0">${suf}</label>`;
  m.innerHTML=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · tax year ${TAX.YEAR} · Income-tax Act, 2025</div><h1>Income tax: new or old regime, and how to pay less legally</h1>
    <p class="sub" style="max-width:90ch">Type your numbers or read them from a payslip. Both regimes are worked out line by line under the rules in force for tax year ${TAX.YEAR} (1 April 2026 to 31 March 2027). Nothing you type or upload leaves this ${STATIC?'browser':'Mac'}.</p></header>
  <div id="tx_res"></div>
  <section class="panel"><h2>About you</h2><div class="form">
    <label class="sub">Age<select data-k="age">${[['<60','Below 60'],['60-80','60 to 79'],['80+','80 or more']].map(([v,l])=>`<option value="${v}" ${d.age===v?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="sub">City you rent in<select data-k="city">${[...TAX.METRO_50,'Other'].map(c=>`<option ${d.city===c?'selected':''}>${c}</option>`).join('')}</select></label>
    <label class="chk"><input type="checkbox" data-k="govt_employee" ${d.govt_employee?'checked':''}> Government employee</label>
    <label class="chk"><input type="checkbox" data-k="self_senior_spouse" ${d.self_senior_spouse?'checked':''}> Spouse is 60+</label>
    <label class="chk"><input type="checkbox" data-k="parents_senior" ${d.parents_senior?'checked':''}> A parent is 60+</label>
    <label class="sub">Your disability (80U)<select data-k="disability_self"><option value="">None</option><option value="40" ${d.disability_self==='40'?'selected':''}>40% or more</option><option value="80" ${d.disability_self==='80'?'selected':''}>Severe (80%+)</option></select></label>
    <label class="sub">Children at school (up to 2)<select data-k="children">${[0,1,2].map(n=>`<option ${String(d.children||0)===String(n)?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="sub">Of them in a hostel<select data-k="hostel">${[0,1,2].map(n=>`<option ${String(d.hostel||0)===String(n)?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="sub">Dependent with disability (80DD)<select data-k="disability_dependent"><option value="">None</option><option value="40" ${d.disability_dependent==='40'?'selected':''}>40% or more</option><option value="80" ${d.disability_dependent==='80'?'selected':''}>Severe (80%+)</option></select></label>
  </div></section>
  <section class="panel"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><h2>Salary</h2>
    <div class="seg" id="tx_mode"><button data-m="month" class="${d.mode==='month'?'on':''}">Monthly</button><button data-m="year" class="${d.mode!=='month'?'on':''}">Yearly</button></div></div>
    <div class="dropzone" style="margin:10px 0"><b>Read a payslip</b> (PDF or text) <input type="password" id="ps_pw" placeholder="PDF password, if any" autocomplete="off" style="max-width:200px"> <label class="btnlike primary">Choose payslip<input type="file" id="ps_f" accept=".pdf,.txt,.csv" hidden></label>
      <div class="sub" id="ps_msg" style="margin-top:6px">Read inside this browser and never uploaded. You check every number before it is used.</div><div id="ps_out"></div></div>
    <div class="form taxform">${TAXF.salary.map(f=>fld(f,d[f[0]])).join('')}</div></section>
  <section class="panel"><h2>Rent you pay</h2><div class="form taxform">${fld(['rent_paid','Rent paid in the year','Used for the HRA exemption, or 80GG if your salary has no HRA'],d.rent_paid)}</div></section>
  <section class="panel"><h2>Other income</h2><div class="form taxform">${TAXF.other.map(f=>fld(f,d[f[0]])).join('')}</div>
    <p class="note">Capital gains (shares, funds, property) are taxed at special rates and are not included here; the Tax tab in My money estimates those.</p></section>
  <section class="panel"><h2>Deductions (count only in the old regime)</h2><div class="form taxform">${TAXF.ded.map(f=>fld(f,d[f[0]])).join('')}</div></section>
  <div id="tx_work"></div>
  ${waRow('tax','','new or old regime')}
  <section class="panel"><h2>Rules used</h2><ul class="sub" style="line-height:1.7">
    <li><b>New regime</b> (default; section 202): nil up to ₹4 L, then 5%, 10%, 15%, 20%, 25% in ₹4 L steps and 30% above ₹24 L. Rebate up to ₹60,000 when income is up to ₹12 L (section 156, formerly 87A) with marginal relief just above it. Standard deduction ₹75,000. Employer NPS up to 14% of basic + DA. No HRA, 80C or 80D.</li>
    <li><b>Old regime</b>: nil up to ₹2.5 L (₹3 L at 60+, ₹5 L at 80+), 5% to ₹5 L, 20% to ₹10 L, 30% above. Rebate up to ₹12,500 when income is up to ₹5 L. Standard deduction ₹50,000. HRA exemption is the least of HRA received, rent minus 10% of basic + DA, and 50% of basic + DA in Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune or Ahmedabad (40% elsewhere).</li>
    <li>Surcharge 10% above ₹50 L, 15% above ₹1 Cr, 25% above ₹2 Cr (37% above ₹5 Cr in the old regime only), with marginal relief; 4% cess. Income and tax rounded to the nearest ₹10.</li>
    <li>Sources: Income-tax Act, 2025 (in force from 1 April 2026), Income-tax Rules, 2026 (notified 20 March 2026), Budget 2026 (no change to slabs, rebate or standard deduction). <a href="https://www.incometax.gov.in" target="_blank" rel="noopener">incometax.gov.in</a> has the official calculator.</li>
    <li>Not covered: capital gains and other special-rate income, the 80G qualifying limit, the ₹7.5 L cap on employer PF + NPS + superannuation, agricultural income, non-residents, HUFs and losses carried forward. Your employer's TDS and Form 16 are the final word; confirm big decisions with a CA.</li></ul></section>`;
  const read=()=>{const o={...d};m.querySelectorAll('[data-k]').forEach(e=>{o[e.dataset.k]=e.type==='checkbox'?e.checked:e.value});return o};
  const draw=()=>{d=read();taxSave(d);const inp=taxInput(d),{base,ideas,moves}=taxIdeas(inp),N=base.new,O=base.old,b=base.better;
    const income=N.lines[0][1]+(+inp.savings_interest||0)+(+inp.deposit_interest||0)+(+inp.other_income||0)+(+inp.family_pension||0)+(+inp.rent_received||0);
    const tile=(r,label)=>`<div class="tile ${b===r.regime?'best':''}"><b>${RS(r.tax)}</b><span>${label}${b===r.regime?' · lower':''}<br>${RS(r.tax/12)} a month${income?` · ${num(r.tax/income*100,1)}% of income`:''}</span></div>`;
    $('#tx_res').innerHTML=`<section class="panel"><div class="tiles">${tile(N,'New regime')}${tile(O,'Old regime')}
      <div class="tile"><b class="up">${RS(base.saving)}</b><span>saved a year by choosing the <b>${b==='new'?'new':'old'} regime</b></span></div></div>
      <p class="note">${base.saving<1000?'Both regimes come out about the same; the new regime needs no proofs.':`The ${b} regime is cheaper for these numbers.`} Salaried people choose the regime when filing the return each year (business income can switch only once).</p></section>
      <section class="panel"><h2>Legal ways to pay less</h2>${ideas.length?`<div class="tw"><table class="wrap"><thead><tr><th class="l">Idea</th><th>Tax saved a year</th><th class="l">Then cheaper</th></tr></thead><tbody>${ideas.map(x=>`<tr><td class="l"><b>${esc(x.title)}</b>${x.free?' <span class="chip">no extra spending</span>':''}<div class="sub">${esc(x.why)}</div></td><td class="up"><b>${RS(x.save)}</b></td><td class="l">${x.regime} regime</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Nothing more to save with the usual options for these numbers.</div>'}
      <p class="note">Each saving is worked out by re-running both regimes with that one change. Investments still cost money; only buy what you would want anyway.</p></section>
      <section class="panel"><h2>Where you keep and use money</h2><div class="tw"><table class="wrap"><tbody>${moves.map(([t,w])=>`<tr><td class="l"><b>${esc(t)}</b><div class="sub">${esc(w)}</div></td></tr>`).join('')}</tbody></table></div>
      <p class="note">Every idea here is allowed under the Income-tax Act, 2025. Keep proofs (bank transfers, receipts, agreements). Gifts must be real gifts.</p></section>`;
    const row=(l,a,c)=>`<tr><td class="l">${esc(l)}</td><td>${a==null?'':RS(a)}</td><td>${c==null?'':RS(c)}</td></tr>`;
    const labels=[...new Set([...N.lines,...O.lines].map(x=>x[0]))],get=(r,l)=>{const x=r.lines.find(y=>y[0]===l);return x?x[1]:null};
    $('#tx_work').innerHTML=`<section class="panel"><h2>How it was worked out</h2><div class="tw"><table><thead><tr><th class="l">Item</th><th>New regime</th><th>Old regime</th></tr></thead><tbody>
      ${labels.map(l=>row(l,get(N,l),get(O,l))).join('')}
      ${row('Total taxable income (rounded)',N.total_income,O.total_income)}${row('Tax on slabs',N.slab_tax,O.slab_tax)}${row('Rebate / marginal relief',-N.rebate,-O.rebate)}
      ${row('Surcharge',N.surcharge,O.surcharge)}${row('Health and education cess (4%)',N.cess,O.cess)}<tr><td class="l"><b>Tax for the year</b></td><td><b>${RS(N.tax)}</b></td><td><b>${RS(O.tax)}</b></td></tr></tbody></table></div></section>`};
  m.querySelectorAll('[data-k]').forEach(e=>e.addEventListener(e.tagName==='SELECT'||e.type==='checkbox'?'change':'input',draw));
  $('#tx_mode').querySelectorAll('button').forEach(b=>b.onclick=()=>{d=read();const f=b.dataset.m==='month'?1/12:12;if(d.mode!==b.dataset.m){for(const [k] of TAXF.salary)if(d[k])d[k]=Math.round(+d[k]*(b.dataset.m==='month'?1/12:12)*100)/100;d.mode=b.dataset.m;taxSave(d);taxView()}});
  $('#ps_f').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#ps_msg').textContent='Reading…';
    try{const p=await readPayslip(f,$('#ps_pw').value);const found=Object.entries(p).filter(([,v])=>v!=null);
      if(!found.length){$('#ps_msg').textContent='No salary lines recognised. Type the numbers below instead.';return}
      const L={basic:'Basic',da:'DA',hra_received:'HRA',other_allowances:'Special allowance',employer_nps:'Employer NPS',professional_tax:'Professional tax',pf:'Your PF (goes to section 123)',tds:'Tax deducted (TDS)'};
      $('#ps_msg').textContent='Found these monthly amounts. Check and correct them, then use them.';
      $('#ps_out').innerHTML=`<div class="form" style="margin-top:8px">${found.map(([k,v])=>`<label class="sub">${L[k]}<input type="number" data-ps="${k}" value="${v}"></label>`).join('')}<button class="primary" id="ps_use">Use these monthly amounts</button></div>`;
      $('#ps_use').onclick=()=>{d=read();const g={};document.querySelectorAll('[data-ps]').forEach(i=>g[i.dataset.ps]=+i.value||0);
        if(d.mode!=='month'){for(const [k] of TAXF.salary)if(d[k])d[k]=Math.round(+d[k]/12);d.mode='month'}
        for(const k of ['basic','da','hra_received','other_allowances','employer_nps','professional_tax'])if(g[k]!=null)d[k]=g[k];
        if(g.pf&&!(+d.sec123))d.sec123=Math.min(150000,g.pf*12);taxSave(d);taxView()}}
    catch(err){$('#ps_msg').textContent=err.message}};
  draw()}

// ---------- more everyday money tools ----------
// MOREX-BEGIN
const MOREX=(()=>{
const emiOf=(P,ra,n)=>{const i=ra/1200;return i?P*i*(1+i)**n/((1+i)**n-1):P/n};
function monthlyIrr(net,pay,n){let lo=0,hi=1;const pv=r=>r?pay*(1-(1+r)**-n)/r:pay*n;for(let k=0;k<200;k++){const m=(lo+hi)/2;if(pv(m)>net)lo=m;else hi=m}return (lo+hi)/2}
function personalLoan(o){const P=+o.p,n=Math.round(+o.y*12),fee=P*(+o.fee||0)/100*(1+.18);
  const emi=o.kind==='flat'?(P+P*(+o.r)/100*(+o.y))/n:emiOf(P,+o.r,n);const mi=monthlyIrr(P-fee,emi,n);
  return {emi,fee,interest:emi*n-P,total:emi*n+fee,apr:((1+mi)**12-1)*100,nominal:mi*1200}}
function card(o){let b=+o.balance;const r=(+o.rate/100)*(o.gst==='yes'?1.18:1);let m=0,paid=0,int=0;
  while(b>0.5&&m<600){const it=b*r;int+=it;b+=it;const pay=o.mode==='fixed'?Math.min(b,+o.pay):Math.min(b,Math.max(b*(+o.minpct)/100,+o.minfloor||0));if(pay<=it&&pay<b)return {months:Infinity,interest:int,paid};b-=pay;paid+=pay;m++}
  return {months:m,interest:int,paid}}
const cagr=(a,b,y)=>a>0&&b>0&&y>0?(b/a)**(1/y)-1:null;
function cover(o){const real=((1+(+o.ret)/100)/(1+(+o.infl)/100))-1,yrs=+o.years,E=(+o.expense)*12;
  const pv=Math.abs(real)<1e-9?E*yrs:E*(1-(1+real)**-yrs)/real*(1+real);
  const need=pv+(+o.loans)+(+o.goals)-(+o.savings)-(+o.existing);return {pv,need:Math.max(0,need)}}
return {personalLoan,card,cagr,cover,monthlyIrr};
})();
// MOREX-END
// TOOLPAGE-BEGIN
const MORE_LOANS=[
  {id:'apr',name:'Personal loan true cost',sub:'The real yearly cost once the processing fee (plus 18% GST on it) is counted. Some lenders quote a "flat" rate, which costs nearly twice the same reducing rate.',
    inputs:[['p','Loan amount ₹',500000],['r','Interest rate % a year',12],['kind','Rate type','reducing',{options:[['reducing','Reducing balance (most bank loans)'],['flat','Flat rate']]}],['y','Years',3],['fee','Processing fee %',2]],
    run:v=>{const r=MOREX.personalLoan(v);return {tiles:[[RS(r.emi),'EMI a month'],[num(r.apr,2)+'%','true yearly cost (APR)','down'],[RS(r.interest+r.fee),'interest + fee'],[RS(r.fee),'fee with GST']],note:'APR is the yearly rate that makes the money you actually receive (loan minus fee) equal to the EMIs you pay. Compare loans on APR, not on the quoted rate.'}}},
  {id:'card',name:'Credit card debt',sub:'How long a card balance takes to clear. Cards charge about 3 to 4% a month (42 to 48% a year), plus 18% GST on that interest.',
    inputs:[['balance','Balance ₹',100000],['rate','Interest % a month',3.75],['gst','GST on interest','yes',{options:[['yes','Yes (18%)'],['no','No']]}],['mode','You pay','min',{options:[['min','Only the minimum due'],['fixed','A fixed amount']]}],['minpct','Minimum due % of balance',5],['minfloor','Minimum due at least ₹',200],['pay','Fixed payment a month ₹',10000]],
    run:v=>{const r=MOREX.card(v);return {tiles:[[r.months===Infinity?'never':yrsTxt(r.months),'until it is cleared',r.months===Infinity?'down':''],[RS(r.interest),'interest and GST paid','down']],note:r.months===Infinity?'This payment does not even cover the monthly interest, so the balance keeps growing.':'Paying only the minimum keeps you in debt for years. Moving the balance to a personal loan at a lower APR usually saves a lot.'}}},
];
const MORE_PLAN=[
  {id:'cagr',name:'CAGR',sub:'The steady yearly growth rate between two values, and how long money takes to double.',inputs:[['a','Starting value ₹',100000],['b','Ending value ₹',250000],['y','Years',7],['r','For doubling: return % a year',12]],
    run:v=>{const g=MOREX.cagr(+v.a,+v.b,+v.y);if(g==null)throw new Error('Values and years must be above zero.');return {tiles:[[num(g*100,2)+'%','CAGR a year','up'],[num(Math.log(2)/Math.log(1+v.r/100),1)+' years',`to double at ${v.r}% a year`]],note:'The rule of 72 gives about the same: 72 divided by the yearly return.'}}},
  {id:'emerg',name:'Emergency fund',sub:'Money kept safe and easy to reach (savings account, sweep FD or a liquid fund) for job loss or emergencies.',inputs:[['e','Essential monthly expenses ₹ (rent, EMIs, food, insurance)',50000],['m','Months to cover',6,{options:[[3,'3 months'],[6,'6 months'],[9,'9 months'],[12,'12 months']]}],['have','Kept aside already ₹',100000]],
    run:v=>{const t=v.e*v.m;return {tiles:[[RS(t),'target'],[RS(Math.max(0,t-v.have)),'still to set aside',t>v.have?'down':'up']],note:'Six months is a common target; keep more if your income is irregular or you support others.'}}},
];
const MORE_RETIRE=[
  {id:'cover',name:'Life cover needed',sub:'A rough guide to term insurance: enough to replace your family\'s expenses for the years they would need it, clear your loans and fund big goals, minus what you already have.',
    inputs:[['expense','Family expenses a month ₹',50000],['years','Years the family would need support',20],['infl','Inflation %',6],['ret','Return on the payout %',7],['loans','Loans outstanding ₹',3000000],['goals','Big goals still to fund (education etc.) ₹',2000000],['savings','Savings and investments ₹',1500000],['existing','Life cover you already have ₹',0]],
    run:v=>{const r=MOREX.cover(v);return {tiles:[[RS(r.need),'more cover needed','up'],[RS(r.pv),'to replace expenses']],note:'Term insurance is the cheapest way to buy this cover. Premiums count under section 123 in the old regime. Revisit when income, loans or family change.'}}},
];
const MORE_SALARY=[
  {id:'rent',name:'Rent receipts',sub:'Printable monthly rent receipts for your HRA claim. If rent is over ₹1 lakh a year, the landlord\'s PAN is needed. Made in this browser; nothing is sent anywhere.',
    inputs:[['tenant','Your name','',{type:'text'}],['landlord','Landlord\'s name','',{type:'text'}],['pan','Landlord\'s PAN','',{type:'text'}],['addr','Address of the rented home','',{type:'text'}],['rent','Monthly rent ₹',25000],['from','First month','2026-04',{type:'month'}],['to','Last month','2027-03',{type:'month'}]],
    run:v=>{const [y0,m0]=String(v.from||'').split('-').map(Number),[y1,m1]=String(v.to||'').split('-').map(Number);if(!y0||!y1)throw new Error('Choose the first and last month.');
      const rows=[];for(let y=y0,m=m0;(y<y1||(y===y1&&m<=m1))&&rows.length<36;m===12?(y++,m=1):m++){const mon=new Date(Date.UTC(y,m-1,1)).toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'});
        rows.push([`Receipt ${rows.length+1}`,`Received ${RS(v.rent)} from <b>${esc(v.tenant||'(tenant)')}</b> as rent for ${esc(v.addr||'(address)')} for ${mon}.<br>Landlord: <b>${esc(v.landlord||'(landlord)')}</b>${v.pan?` · PAN ${esc(String(v.pan).toUpperCase())}`:''} · Signature: ____________`])}
      return {tiles:[[RS(v.rent*rows.length),`rent for ${rows.length} months`],['<a href="javascript:window.print()">Print</a>','print or save as PDF']],table:{title:'Receipts',head:['#','Receipt'],rows},note:'Pay rent by bank transfer where you can; it is the best proof. The landlord must declare the rent as income.'}}},
];
// TOOLPAGE-END
// ---------- My wealth in N years ----------
// WEALTH-BEGIN
const WEALTHX=(()=>{
// value of one holding after `years`: current value plus a monthly contribution at the start of
// each month, growing at an effective yearly return r%, contribution rising step% every year
function project(value,sip,r,years,step){const i=(1+r/100)**(1/12)-1;let b=+value||0,p=+sip||0,inv=+value||0;const yearly=[];
  for(let y=1;y<=years;y++){for(let k=0;k<12;k++){b=(b+p)*(1+i);inv+=p}yearly.push([y,inv,b]);p*=1+(+step||0)/100}
  return {value:b,invested:inv,yearly}}
const cagr=(s,key)=>{const x=s&&s[key];if(!x||!x.values||x.values.length<24)return null;const v=x.values,n=v.length;return {r:((v[n-1]/v[0])**(12/(n-1))-1)*100,from:x.months[0],to:x.months[n-1],name:x.name}};
return {project,cagr};
})();
// WEALTH-END
const WTYPES=[['stocks','Indian stocks'],['equity_mf','Equity mutual funds'],['index','Index funds / ETFs'],['debt_mf','Debt funds'],['fd','Fixed deposits / RD'],['ppf','PPF'],['epf','EPF / VPF'],['nps','NPS'],['ssy','Sukanya Samriddhi'],['gold','Gold (ETF, fund, SGB, jewellery)'],['us','Foreign stocks / funds (US, Canada)'],['property','Property'],['cash','Savings account / cash'],['crypto','Crypto'],['other','Other']];
async function wealthDefaults(){const [A,R]=await Promise.all([assetsP(),ratesP()]);const S=(A&&A.series)||{},rr=(A&&A.rates)||{},last=o=>o?o[Object.keys(o).sort().pop()]:null;
  const eq=Object.keys(S).filter(k=>S[k].kind==='market'&&/Cap|Flexi|Value|Contra|ELSS|Balanced/.test(S[k].category||'')).map(k=>WEALTHX.cagr(S,k)).filter(Boolean).map(x=>x.r).sort((a,b)=>a-b);
  const med=eq.length?eq[Math.floor(eq.length/2)]:null,nifty=WEALTHX.cagr(S,'120716'),gold=WEALTHX.cagr(S,'119788'),gilt=WEALTHX.cagr(S,'119707'),spx=WEALTHX.cagr(S,'spx_inr');
  const per=x=>x?`${x.from} to ${x.to}`:'';
  return {stocks:[nifty?.r??11,nifty?`NIFTY 50 (index fund), ${per(nifty)}`:'assumption'],index:[nifty?.r??11,nifty?`NIFTY 50 index fund, ${per(nifty)}`:'assumption'],
    equity_mf:[med??12,med!=null?`median of ${eq.length} popular equity funds since 2013 (funds that survived, so on the high side)`:'assumption'],debt_mf:[gilt?.r??7,gilt?`SBI Gilt Fund, ${per(gilt)}`:'assumption'],
    fd:[last(rr.fd)??6.5,'typical 1-year FD rate now'],ppf:[rateOf(R,'Public Provident Fund',7.1),'current PPF rate'],epf:[last(rr.epf)??8.25,'latest declared EPF rate'],
    nps:[9,'assumption (equity and debt mix)'],ssy:[rateOf(R,'Sukanya Samriddhi Yojana',8.2),'current SSY rate'],gold:[gold?.r??9,gold?`SBI Gold Fund, ${per(gold)}`:'assumption'],
    us:[spx?.r??12,spx?`S&P 500 in rupees, ${per(spx)}`:'assumption'],property:[5,'assumption; city prices vary widely'],cash:[3,'typical savings rate'],crypto:[0,'no sensible average; enter your own'],other:[6,'assumption']}}
async function wealthView(){const m=$('#main');m.innerHTML='<div class="loading"><div class="spin"></div>Loading long-run averages…</div>';
  const D=await wealthDefaults();let st=LS.get('zosh_wealth',null)||{years:10,inflation:6,step:0,rows:[{type:'equity_mf',name:'',value:500000,sip:10000,r:null},{type:'fd',name:'',value:300000,sip:0,r:null},{type:'ppf',name:'',value:200000,sip:12500,r:null}]};
  const save=()=>LS.set('zosh_wealth',st);
  const render=()=>{kill();m.innerHTML=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · your whole portfolio</div><h1>My wealth in ${esc(st.years)} years</h1>
    <p class="sub" style="max-width:90ch">Put in what you hold today and what you add every month. Each line grows at its own yearly return: the long-run average from real data, or your own number. Saved only in this browser.</p></header>
    <section class="panel"><div class="form taxform"><label class="sub">Years ahead<input type="number" id="w_y" value="${st.years}" min="1" max="50"></label>
      <label class="sub">Inflation % a year<span class="hint">to show the result in today's money</span><input type="number" step="any" id="w_f" value="${st.inflation}"></label>
      <label class="sub">Increase SIPs every year %<span class="hint">for example with your salary</span><input type="number" step="any" id="w_s" value="${st.step}"></label>
      <button id="w_fill">Fill from My money</button><span class="sub" id="w_msg"></span></div></section>
    <section class="panel"><h2>What you hold</h2><div class="tw"><table><thead><tr><th class="l">Type</th><th class="l">Name (optional)</th><th>Value today ₹</th><th>Added every month ₹</th><th>Return % a year</th><th class="l">Where the return comes from</th><th></th></tr></thead><tbody>
      ${st.rows.map((r,i)=>{const d=D[r.type]||[6,'assumption'];return `<tr><td class="l"><select data-i="${i}" data-f="type">${WTYPES.map(([k,l])=>`<option value="${k}" ${k===r.type?'selected':''}>${l}</option>`).join('')}</select></td>
        <td class="l"><input data-i="${i}" data-f="name" value="${esc(r.name||'')}" style="min-width:120px"></td><td><input type="number" data-i="${i}" data-f="value" value="${r.value??''}" style="max-width:130px"></td>
        <td><input type="number" data-i="${i}" data-f="sip" value="${r.sip??''}" style="max-width:120px"></td><td><input type="number" step="any" data-i="${i}" data-f="r" value="${r.r??''}" placeholder="${num(d[0],1)}" style="max-width:90px"></td>
        <td class="l sub">${r.r!=null&&r.r!==''?'your number':`${num(d[0],1)}%: ${esc(d[1])}`}</td><td><button data-rm="${i}" title="Remove">×</button></td></tr>`}).join('')}
      </tbody></table></div><div class="row" style="margin-top:10px"><button id="w_add">Add a line</button></div></section><div id="w_out"></div>`;
    m.querySelectorAll('[data-i]').forEach(e=>e.addEventListener(e.tagName==='SELECT'?'change':'input',()=>{const r=st.rows[+e.dataset.i],f=e.dataset.f;r[f]=f==='name'||f==='type'?e.value:(e.value===''?null:+e.value);save();if(f==='type')render();else draw()}));
    m.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{st.rows.splice(+b.dataset.rm,1);save();render()});
    $('#w_add').onclick=()=>{st.rows.push({type:'equity_mf',name:'',value:0,sip:0,r:null});save();render()};
    for(const [id,k] of [['#w_y','years'],['#w_f','inflation'],['#w_s','step']])$(id).oninput=e=>{st[k]=+e.target.value||0;save();draw();if(k==='years')m.querySelector('h1').textContent=`My wealth in ${st.years} years`};
    $('#w_fill').onclick=async()=>{try{const nw=await api('/api/me/networth'),map={'Indian equity':'stocks','Equity funds':'equity_mf','Debt':'fd','Gold':'gold','Real estate':'property','Cash':'cash','US equity':'us','Canadian equity':'us','Crypto':'crypto','Mixed':'equity_mf','Other':'other'};
      const rows=Object.entries(nw.classes||{}).filter(([,v])=>v>0).map(([c,v])=>({type:map[c]||'other',name:c,value:Math.round(v),sip:0,r:null}));
      if(!rows.length){$('#w_msg').textContent='My money is empty. Add holdings there first, or type them here.';return}st.rows=rows;save();render();$('#w_msg').textContent='Filled from My money. Add your monthly SIPs.'}catch(e){$('#w_msg').textContent=e.message}};
    draw()};
  const draw=()=>{const Y=Math.max(1,Math.min(50,+st.years||10)),res=st.rows.map(r=>{const d=D[r.type]||[6];const rate=r.r!=null&&r.r!==''?+r.r:d[0];return {...r,rate,p:WEALTHX.project(r.value,r.sip,rate,Y,st.step)}});
    const tot=res.reduce((a,x)=>a+x.p.value,0),inv=res.reduce((a,x)=>a+x.p.invested,0),now=res.reduce((a,x)=>a+(+x.value||0),0),real=tot/(1+(+st.inflation||0)/100)**Y;
    const label=x=>x.name||(WTYPES.find(t=>t[0]===x.type)||[,''])[1];
    $('#w_out').innerHTML=`<section class="panel"><div class="tiles"><div class="tile"><b class="up">${RS(tot)}</b><span>in ${Y} years</span></div><div class="tile"><b>${RS(real)}</b><span>the same in today's money (${st.inflation}% inflation)</span></div>
      <div class="tile"><b>${RS(inv)}</b><span>what you hold now + what you will add</span></div><div class="tile"><b>${RS(tot-inv)}</b><span>growth</span></div><div class="tile"><b>${RS(now)}</b><span>what you hold today</span></div></div>
      <div class="chart" style="height:280px;margin-top:12px"><canvas id="w_ch"></canvas></div></section>
      <section class="panel"><h2>Line by line</h2><div class="tw"><table><thead><tr><th class="l">Holding</th><th>Today</th><th>Monthly</th><th>Return</th><th>In ${Y} years</th><th>Share</th></tr></thead><tbody>
        ${res.map(x=>`<tr><td class="l">${esc(label(x))}</td><td>${RS(+x.value||0)}</td><td>${RS(+x.sip||0)}</td><td>${num(x.rate,1)}%</td><td><b>${RS(x.p.value)}</b></td><td>${tot?Math.round(x.p.value/tot*100):0}%</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Before tax. Returns change from year to year and long-run averages hide bad stretches; equity funds have had years of −20% or worse. Market averages come from month-end prices in ZOSH's data. FD interest and debt-fund gains are taxed at your slab; equity gains above ₹1.25 lakh a year at 12.5%; PPF, EPF and Sukanya are tax-free.</p></section>`;
    if(window.Chart){const lab=[...Array(Y)].map((_,k)=>'Y'+(k+1)),cols=[css('--accent'),css('--up'),'#d97706','#9333ea','#0891b2','#be123c',css('--muted')];
      charts.push(new Chart($('#w_ch'),{type:'line',data:{labels:lab,datasets:[{label:'Total',data:lab.map((_,k)=>res.reduce((a,x)=>a+x.p.yearly[k][2],0)),borderColor:cols[0],borderWidth:3,pointRadius:0},
        {label:'Put in',data:lab.map((_,k)=>res.reduce((a,x)=>a+x.p.yearly[k][1],0)),borderColor:cols[6],borderDash:[5,4],borderWidth:2,pointRadius:0},
        ...res.slice(0,6).map((x,j)=>({label:label(x),data:x.p.yearly.map(r=>r[2]),borderColor:cols[(j+1)%6],borderWidth:1.5,pointRadius:0}))]},
        options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{boxWidth:12}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${RS(c.parsed.y)}`}}},scales:{y:{ticks:{callback:v=>LAKH(v)}}}}}))}};
  render()}
// ---------- money calculators (Plan & tax) ----------
// Pure arithmetic on assumptions the visitor sets, plus real history for "what if".
// Formulas live in CALCX so tests/test_money_calcs.py can check them; nothing leaves the browser.
// CALCX-BEGIN
const CALCX=(()=>{
const sipFV=(P,ra,n)=>{const i=ra/1200;return i?P*((1+i)**n-1)/i*(1+i):P*n};          // invested at the start of each month
const sipFor=(target,ra,n)=>{const f=sipFV(1,ra,n);return f?target/f:0};
const emi=(P,ra,n)=>{const i=ra/1200;return i?P*i*(1+i)**n/((1+i)**n-1):P/n};
function stepUp(P,step,ra,years){const i=ra/1200;let bal=0,inv=0,p=P;const rows=[];for(let y=1;y<=years;y++){for(let k=0;k<12;k++){bal=(bal+p)*(1+i);inv+=p}rows.push([y,inv,bal]);p*=1+step/100}return {value:bal,invested:inv,rows}}
function fd(P,ra,years,slab){const q=(1+ra/400)**4-1;let pre=P,post=P,tax=0;const rows=[];for(let y=1;y<=Math.ceil(years);y++){const f=Math.min(1,years-(y-1));const g=(1+q)**f-1;
  const ip=pre*g;pre+=ip;const ipo=post*g,t=ipo*slab/100;post+=ipo-t;tax+=t;rows.push([y,pre,post])}return {maturity:pre,afterTax:post,tax,rows}}
function rd(R,ra,months){let m=0;for(let j=1;j<=months;j++)m+=R*(1+ra/400)**(j/3);return {maturity:m,invested:R*months}}
function ppf(D,ra,years){let b=0;const rows=[];for(let y=1;y<=years;y++){b=(b+D)*(1+ra/100);rows.push([y,D*y,b])}return {maturity:b,invested:D*years,rows}}
function ssy(D,ra){let b=0;const rows=[];for(let y=1;y<=21;y++){if(y<=15)b+=D;b*=1+ra/100;rows.push([y,D*Math.min(y,15),b])}return {maturity:b,invested:D*15,rows}}
function epf(basic,growth,ra,years,start){let b=start,B=basic,inv=0;const rows=[];for(let y=1;y<=years;y++){let int=0;
  const eps=B<=15000?.0833*B:1250,c=.12*B+(.12*B-eps);for(let k=0;k<12;k++){b+=c;inv+=c;int+=b*ra/1200}b+=int;rows.push([y,inv+start,b]);B*=1+growth/100}return {corpus:b,contributed:inv,rows}}
function nps(P,step,ra,years,annuityPct,annuityRate){const s=stepUp(P,step,ra,years);const ann=s.value*annuityPct/100;
  return {corpus:s.value,invested:s.invested,lumpsum:s.value-ann,annuity:ann,pension:ann*annuityRate/1200,rows:s.rows}}
function retirement(o){const {age,retire,life,expense,inflation,pre,post,saved}=o,yr=retire-age,L=life-retire;
  const A=expense*12*(1+inflation/100)**yr,r=post/100,f=inflation/100;
  const corpus=Math.abs(r-f)<1e-9?A*L:A*(1-((1+f)/(1+r))**L)/(r-f)*(1+r);
  const grown=saved*(1+pre/100)**yr,need=Math.max(0,corpus-grown);
  return {yearlyAtRetirement:A,corpus,grown,need,sip:sipFor(need,pre,yr*12)}}
function swp(C,W,ra,stepPct){let b=C,w=W,m=0,paid=0;const i=ra/1200;while(b>0&&m<1200){if(m&&m%12===0)w*=1+stepPct/100;const t=Math.min(w,b);b-=t;paid+=t;b*=1+i;m++}return {months:b>0?Infinity:m,paid,left:b>0?b:0}}
function loan(P,ra,years,paidMonths,prepay,extra){const n=Math.round(years*12),E=emi(P,ra,n),i=ra/1200;
  let b=P,base=0;for(let k=0;k<n;k++){const it=b*i;base+=it;b-=E-it}
  b=P;let int=0,m=0;for(;m<paidMonths&&b>0.5;m++){const it=b*i;int+=it;b-=E-it}
  b-=Math.min(prepay,b);let after=0;for(;b>0.5&&m<n*2;m++){const it=b*i;int+=it;const pay=Math.min(b+it,E+extra);b-=pay-it}
  return {emi:E,totalInterest:base,newInterest:int,saved:base-int,months:m,monthsSaved:n-m}}
// Prepay or invest: the same money leaves your pocket every month either way, and both are counted on the loan's original last day.
// Prepay: once the loan is gone, the EMI (and any monthly extra) is invested. Invest: the prepayment money is invested from today.
// spare: prepayment money left once the loan is cleared. over: the part of the last payment the loan did not need.
// ret is a yearly return, so the loan's yearly match (even) is its monthly rate compounded over 12 months.
function prepayOrInvest(P,ra,years,paidMonths,lump,extra,ret){const n=Math.round(years*12),i=ra/1200,E=emi(P,ra,n),g=(1+ret/100)**(1/12)-1,left=Math.max(0,n-paidMonths);
  let b=P;for(let k=0;k<n-left;k++)b-=E-b*i;
  const owes=b,spare=Math.max(0,lump-b);let prepay=spare,invest=lump,freed=0,over=0;b=Math.max(0,b-lump);
  for(let k=0;k<left;k++){const owed=b+b*i,pay=Math.min(owed,E+extra);if(b<=0.5)freed++;else if(owed-pay<=0.5)over=E+extra-pay;b=owed-pay;prepay=prepay*(1+g)+E+extra-pay;invest=invest*(1+g)+extra}
  return {prepay,invest,freed,left,owes,spare,over,even:((1+i)**12-1)*100}}
function irr(flows){let lo=-0.99,hi=10;const npv=r=>flows.reduce((a,[t,c])=>a+c/(1+r)**t,0);if(npv(lo)*npv(hi)>0)return null;for(let k=0;k<200;k++){const mid=(lo+hi)/2;if(npv(lo)*npv(mid)<=0)hi=mid;else lo=mid}return (lo+hi)/2}
return {sipFV,sipFor,emi,stepUp,fd,rd,ppf,ssy,epf,nps,retirement,swp,loan,prepayOrInvest,irr};
})();
// CALCX-END
// TOOLPAGE-BEGIN
let _rates=null,_assets=null;
const ratesP=()=>_rates||(_rates=api('/api/rates').catch(()=>({rows:[]})));
const assetsP=()=>_assets||(_assets=api('/api/assets').catch(()=>null));
const rateOf=(R,name,def)=>{const x=(R.rows||[]).find(r=>r.name===name);return x&&x.rate?x.rate:def};
const yrsTxt=m=>{const of=(n,w)=>`${n} ${w}${n===1?'':'s'}`;return m===Infinity?'never runs out (it grows faster than you withdraw)':m>=12?of(Math.floor(m/12),'year')+(m%12?' '+of(m%12,'month'):''):of(m,'month')};
// TOOLPAGE-END
// WA-BEGIN  WhatsApp share on the calculators; tests/test_share_counter.py checks the addresses against seo.TOOLS
const WA_SLUG={'tax':'income-tax-calculator','salary/hra':'hra-calculator','salary/ctc':'ctc-to-in-hand-salary-calculator','costs/one':'brokerage-calculator','sizing/mtf':'mtf-interest-calculator','sizing/size':'position-size-calculator','options/price':'option-price-calculator','options/iv':'implied-volatility-calculator','taxtools/cg':'capital-gains-tax-calculator','corp/bonus':'bonus-share-calculator','corp/demerger':'demerger-cost-calculator','taxtools/adv':'advance-tax-calculator','taxtools/grat':'gratuity-calculator','plan/sip':'sip-calculator','plan/step':'step-up-sip-calculator','plan/lump':'lumpsum-calculator','plan/goal':'goal-planner','plan/whatif':'what-if-i-had-invested','plan/infl':'inflation-calculator','plan/fd':'fd-calculator','plan/rd':'rd-calculator','retire/corpus':'retirement-calculator','retire/epf':'epf-calculator','retire/ppf':'ppf-calculator','retire/ssy':'sukanya-samriddhi-calculator','retire/nps':'nps-calculator','retire/swp':'swp-calculator','loans/emi':'emi-calculator','loans/prepay':'loan-prepayment-calculator'};
// only the calculator's address goes into the message, never what was typed. A calculator with its own search page
// shares that one, because WhatsApp shows that page's title and description
function waUrl(main,view,tab){const s=WA_SLUG[view+'/'+tab]||WA_SLUG[view];return s?main+'tools/'+s:main+'#/'+view+(tab?'?t='+tab:'')}
const WA_PAGE={plan:'investing calculator',retire:'retirement and savings calculator',costs:'trading cost calculator',sizing:'position size and MTF calculator',options:'options calculator',payoff:'option payoff builder',loans:'loan calculator',salary:'salary calculator',taxtools:'tax calculator',corp:'split, bonus and demerger calculator',tax:'income tax calculator'};
function waRow(view,tab,name){if(!STATIC||!STATIC.main)return '';
  const text=`Free ${WA_PAGE[view]} on ZOSH, no sign-up: ${name}. ${waUrl(STATIC.main,view,tab)}`;
  return `<div class="warow"><a class="wabtn" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Share on WhatsApp</a><span class="sub">Sends only a link to this calculator, not your numbers.</span></div>`}
// WA-END
function calcPage(key,head,calcs){const m=$('#main'),st=LS.get('zosh_calc_'+key,null)||{},want=new URLSearchParams(location.hash.split('?')[1]||'').get('t');let tab=calcs.some(c=>c.id===want)?want:calcs.some(c=>c.id===st._tab)?st._tab:calcs[0].id;
  const inputHtml=(k,l,v,o={})=>o.options?`<label class="sub">${esc(l)}<select data-k="${k}">${o.options.map(([a,b])=>`<option value="${esc(a)}" ${String(v)===String(a)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`
    :`<label class="sub">${esc(l)}${o.hint?`<span class="hint">${esc(o.hint)}</span>`:''}<input type="${o.type||'number'}" step="${o.step||'any'}" data-k="${k}" value="${esc(v??'')}"></label>`;
  const render=()=>{kill();const c=calcs.find(x=>x.id===tab),v={...Object.fromEntries(c.inputs.map(x=>[x[0],typeof x[2]==='function'?x[2]():x[2]])),...(st[c.id]||{})};
    m.innerHTML=`${head}<div class="seg calcseg">${calcs.map(x=>`<button data-t="${x.id}" class="${x.id===tab?'on':''}">${esc(x.name)}</button>`).join('')}</div>
      <section class="panel"><h2>${esc(c.name)}</h2>${c.sub?`<p class="sub" style="max-width:90ch">${c.sub}</p>`:''}<div class="form taxform">${c.inputs.map(([k,l,,o])=>inputHtml(k,l,v[k],o)).join('')}</div></section><div id="cout"></div>${waRow(key,c.id,c.name)}`;
    m.querySelectorAll('.calcseg button').forEach(b=>b.onclick=()=>{tab=st._tab=b.dataset.t;LS.set('zosh_calc_'+key,st);render()});
    m.querySelectorAll('[data-k]').forEach(e=>e.addEventListener(e.tagName==='SELECT'?'change':'input',()=>compute(c)));compute(c)};
  const compute=async c=>{const v={};m.querySelectorAll('[data-k]').forEach(e=>v[e.dataset.k]=e.tagName==='SELECT'||['date','text','month'].includes(e.type)?e.value:(e.value===''?0:+e.value));st[c.id]=v;LS.set('zosh_calc_'+key,st);
    let r;try{r=await c.run(v)}catch(e){r={error:e.message}}kill();const o=$('#cout');if(!o)return;
    if(r.error){o.innerHTML=`<section class="panel"><div class="err">${esc(r.error)}</div></section>`;return}
    o.innerHTML=`<section class="panel"><div class="tiles">${(r.tiles||[]).map(([a,b,cl])=>`<div class="tile"><b class="${cl||''}">${a}</b><span>${b}</span></div>`).join('')}</div>${r.note?`<p class="note">${r.note}</p>`:''}
      ${r.chart?'<div class="chart" style="height:260px;margin-top:12px"><canvas id="cch"></canvas></div>':''}</section>
      ${r.table?`<section class="panel"><h2>${esc(r.table.title||'Year by year')}</h2><div class="tw"><table class="${r.table.rows.some(row=>row.some(x=>String(x).replace(/<[^>]+>/g,'').length>40))?'wrap':''}"><thead><tr>${r.table.head.map((h,i)=>`<th class="${i?'':'l'}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.table.rows.map(row=>`<tr>${row.map((x,i)=>`<td class="${i?'':'l'}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`:''}`;
    if(r.chart&&window.Chart){const cols=[css('--accent'),css('--up'),css('--muted'),'#d97706','#9333ea'];
      charts.push(new Chart($('#cch'),{type:'line',data:{labels:r.chart.labels,datasets:r.chart.series.map((s,i)=>({label:s.label,data:s.data,borderColor:cols[i%cols.length],backgroundColor:cols[i%cols.length],pointRadius:0,borderWidth:2,tension:.15}))},
        options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{boxWidth:12}},tooltip:{callbacks:{label:x=>`${x.dataset.label}: ${RS(x.parsed.y)}`}}},scales:{y:{ticks:{callback:x=>LAKH(x)}}}}}))}};
  render()}
// TOOLPAGE-BEGIN
const yrRows=(rows,cols)=>rows.map(r=>[r[0],...r.slice(1).map(RS)]);
function planView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · calculators</div><h1>Investing calculators</h1><p class="sub" style="max-width:90ch">Change any number and the result updates. Returns are assumptions you choose, not promises; "What if" uses real past prices.</p></header>`;
  calcPage('plan',head,[
    {id:'sip',name:'SIP',sub:'A fixed amount every month, invested at the start of the month and compounded monthly.',inputs:[['p','Monthly investment ₹',10000],['r','Expected return % a year',12],['y','Years',15]],
      run:v=>{const n=v.y*12,fv=CALCX.sipFV(v.p,v.r,n),inv=v.p*n,rows=[];for(let y=1;y<=v.y;y++)rows.push([y,v.p*12*y,CALCX.sipFV(v.p,v.r,12*y)]);
        return {tiles:[[RS(fv),'value at the end','up'],[RS(inv),'you put in'],[RS(fv-inv),'growth']],chart:{labels:rows.map(r=>'Y'+r[0]),series:[{label:'Value',data:rows.map(r=>r[2])},{label:'Invested',data:rows.map(r=>r[1])}]},table:{head:['Year','Invested','Value'],rows:yrRows(rows)},note:'Equity funds have had long stretches of poor returns; try a lower rate too. Gains on equity funds are taxed at 12.5% above ₹1.25 lakh a year when held over a year.'}}},
    {id:'step',name:'Step-up SIP',sub:'Your monthly SIP rises by a fixed percentage every year, usually with your salary.',inputs:[['p','Starting monthly SIP ₹',10000],['s','Increase every year %',10],['r','Expected return % a year',12],['y','Years',15]],
      run:v=>{const s=CALCX.stepUp(v.p,v.s,v.r,v.y),flat=CALCX.sipFV(v.p,v.r,v.y*12);return {tiles:[[RS(s.value),'value at the end','up'],[RS(s.invested),'you put in'],[RS(s.value-flat),'more than a flat SIP']],
        chart:{labels:s.rows.map(r=>'Y'+r[0]),series:[{label:'Value',data:s.rows.map(r=>r[2])},{label:'Invested',data:s.rows.map(r=>r[1])}]},table:{head:['Year','Invested','Value'],rows:yrRows(s.rows)}}}},
    {id:'lump',name:'Lump sum',sub:'One amount invested today, compounded yearly.',inputs:[['p','Amount ₹',100000],['r','Expected return % a year',10],['y','Years',10]],
      run:v=>{const rows=[];for(let y=1;y<=v.y;y++)rows.push([y,v.p,v.p*(1+v.r/100)**y]);const fv=v.p*(1+v.r/100)**v.y;return {tiles:[[RS(fv),'value at the end','up'],[num(fv/v.p,2)+'x','times your money'],[RS(fv-v.p),'growth']],chart:{labels:rows.map(r=>'Y'+r[0]),series:[{label:'Value',data:rows.map(r=>r[2])}]},table:{head:['Year','Invested','Value'],rows:yrRows(rows)}}}},
    {id:'goal',name:'Goal planner',sub:'What a goal will cost after inflation, and how much to invest for it.',inputs:[['c','Cost of the goal in today\'s money ₹',2000000],['y','Years until you need it',10],['f','Inflation % a year',6],['r','Expected return % a year',11],['s','Already saved for it ₹',0]],
      run:v=>{const fut=v.c*(1+v.f/100)**v.y,grown=v.s*(1+v.r/100)**v.y,need=Math.max(0,fut-grown);return {tiles:[[RS(fut),'cost when you need it'],[RS(CALCX.sipFor(need,v.r,v.y*12)),'monthly SIP needed','up'],[RS(need/(1+v.r/100)**v.y),'or a lump sum today'],[RS(grown),'your savings will grow to']],note:'Education and medical costs in India have often risen faster than general inflation; 8 to 10% is a cautious assumption for them.'}}},
    {id:'whatif',name:'What if I had invested',sub:'Real past prices: what an amount put into a fund, gold, US stocks or Bitcoin would be worth today, next to a bank FD and inflation. Past results do not predict future ones.',
      inputs:[['a','Invested in','120716',{options:[]}],['mode','How','lump',{options:[['lump','One lump sum'],['sip','Every month (SIP)']]}],['p','Amount ₹',100000],['from','Starting month','2016-01',{options:[]}]],run:whatIf},
    {id:'infl',name:'Inflation',sub:'What things will cost later, and what today\'s money will be worth.',inputs:[['c','Amount today ₹',100000],['y','Years',10],['f','Inflation % a year',6]],
      run:v=>{const fut=v.c*(1+v.f/100)**v.y,val=v.c/(1+v.f/100)**v.y;return {tiles:[[RS(fut),`what costs ${RS(v.c)} today will cost`],[RS(val),`what ${RS(v.c)} will buy in today's money`,'down']],note:'India\'s CPI inflation averaged about 5.3% a year from 2013 to 2025.'}}},
    {id:'fd',name:'FD',sub:'Bank fixed deposit with quarterly compounding (cumulative FD). Interest is taxed every year at your slab even if you do not withdraw it.',inputs:[['p','Deposit ₹',100000],['r','Interest rate %',6.75],['y','Years',5],['t','Your tax slab %',30,{options:[[0,'0%'],[5,'5%'],[10,'10%'],[15,'15%'],[20,'20%'],[25,'25%'],[30,'30%']]}]],
      run:v=>{const r=CALCX.fd(v.p,v.r,v.y,+v.t);return {tiles:[[RS(r.maturity),'maturity before tax','up'],[RS(r.afterTax),`after ${v.t}% tax on interest`],[num(((r.afterTax/v.p)**(1/v.y)-1)*100,2)+'%','post-tax return a year']],table:{head:['Year','Before tax','After tax'],rows:yrRows(r.rows)},note:'Tax shown at your slab plus nothing else; add 4% cess for the exact figure. Seniors get ₹50,000 of deposit interest tax-free in the old regime.'}}},
    {id:'rd',name:'RD',sub:'Recurring deposit: a fixed amount every month, compounded quarterly.',inputs:[['p','Monthly deposit ₹',5000],['r','Interest rate %',6.75],['m','Months',60]],
      run:v=>{const r=CALCX.rd(v.p,v.r,v.m);return {tiles:[[RS(r.maturity),'maturity before tax','up'],[RS(r.invested),'you put in'],[RS(r.maturity-r.invested),'interest (taxable at your slab)']]}}},
    ...MORE_PLAN,
  ])}
async function whatIf(v){const A=await assetsP();if(!A||!A.series)throw new Error('Price history is not available right now.');
  const sel=document.querySelector('[data-k="a"]'),fromSel=document.querySelector('[data-k="from"]');
  const S=A.series,keys=Object.keys(S).filter(k=>S[k].months&&S[k].months.length>12).sort((a,b)=>S[a].name.localeCompare(S[b].name));
  if(sel&&!sel.options.length){sel.innerHTML=keys.map(k=>`<option value="${k}" ${k===v.a?'selected':''}>${esc(S[k].name)}</option>`).join('');if(!S[v.a])v.a=sel.value}
  const s=S[v.a]||S[keys[0]];if(fromSel){const cur=fromSel.value||v.from;fromSel.innerHTML=s.months.slice(0,-1).map(mo=>`<option ${mo===cur?'selected':''}>${mo}</option>`).join('');if(!s.months.includes(cur))fromSel.value=s.months[0];v.from=fromSel.value}
  const i0=Math.max(0,s.months.indexOf(v.from)),M=s.months.slice(i0),P=s.values.slice(i0),last=P[P.length-1];
  const fdRate=y=>(A.rates.fd||{})[y]??6.5,cpi=y=>(A.cpi||{})[y]??5;
  let units=0,inv=0,fdv=0,cv=0;const flows=[],fdS=[],valS=[],invS=[];
  M.forEach((mo,k)=>{const y=mo.slice(0,4);fdv*=(1+fdRate(y)/100)**(1/12);cv*=(1+cpi(y)/100)**(1/12);
    const put=v.mode==='sip'||k===0?v.p:0;if(put){units+=put/P[k];inv+=put;fdv+=put;cv+=put;flows.push([k/12,-put])}
    valS.push(units*P[k]);fdS.push(fdv);invS.push(inv)});
  const val=units*last;flows.push([(M.length-1)/12,val]);const r=CALCX.irr(flows);
  const step=Math.max(1,Math.round(M.length/60)),idx=M.map((_,k)=>k).filter(k=>k%step===0||k===M.length-1);
  return {tiles:[[RS(val),`worth now (${M[M.length-1]})`,val>=inv?'up':'down'],[RS(inv),'you put in'],[r!=null?num(r*100,1)+'%':'–','return a year'],[RS(fdS[fdS.length-1]),'same money in a bank FD'],[RS(cv),'what keeps pace with inflation']],
    chart:{labels:idx.map(k=>M[k]),series:[{label:s.name,data:idx.map(k=>valS[k])},{label:'Bank FD',data:idx.map(k=>fdS[k])},{label:'Invested',data:idx.map(k=>invS[k])}]},
    note:`Uses ${esc(s.name)}'s month-end ${s.kind==='market'?'price':'value'} history (fund NAVs already include their costs). Before tax. FD uses each year's typical 1-year rate. Past results do not predict future ones.`}}
function retireView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · retirement and government schemes</div><h1>Retirement and savings schemes</h1><p class="sub" style="max-width:90ch">Scheme rates are today's official rates, which the government reviews every quarter (EPF yearly).</p></header>`;
  Promise.all([ratesP(),assetsP()]).then(([R,A])=>{const ppfR=rateOf(R,'Public Provident Fund',7.1),ssyR=rateOf(R,'Sukanya Samriddhi Yojana',8.2),epfY=A&&A.rates&&A.rates.epf||{},epfR=epfY[Object.keys(epfY).sort().pop()]||8.25;
  calcPage('retire',head,[
    {id:'corpus',name:'Retirement corpus',sub:'How much you need on the day you retire to pay your expenses (rising with inflation) for the rest of your life, and the SIP to get there.',
      inputs:[['age','Your age',30],['retire','Retire at',60],['life','Plan until age',85],['expense','Monthly expenses today ₹',50000],['inflation','Inflation % a year',6],['pre','Return before retirement %',11],['post','Return after retirement %',7],['saved','Retirement savings today ₹',0]],
      run:v=>{if(v.retire<=v.age||v.life<=v.retire)throw new Error('Check the ages: you must retire after today and plan beyond retirement.');const r=CALCX.retirement(v);
        return {tiles:[[RS(r.yearlyAtRetirement/12),'monthly expenses when you retire'],[RS(r.corpus),'corpus needed at retirement','up'],[RS(r.grown),'your savings will grow to'],[RS(r.sip),'monthly SIP needed from now','up']],note:'Assumes expenses rise with inflation every year after retirement and the corpus keeps earning the post-retirement return. Health costs often rise faster; keep a separate health cover.'}}},
    {id:'epf',name:'EPF',sub:`Employee 12% of basic + DA; employer 12%, of which 8.33% (at most ₹1,250 a month) goes to the pension scheme (EPS) and the rest to EPF. Interest ${epfR}% (latest declared).`,
      inputs:[['basic','Monthly basic + DA ₹',40000],['growth','Salary increase % a year',7],['r','EPF interest %',epfR],['years','Years until you retire',25],['start','EPF balance today ₹',0]],
      run:v=>{const r=CALCX.epf(v.basic,v.growth,v.r,v.years,v.start);return {tiles:[[RS(r.corpus),'EPF at retirement','up'],[RS(r.contributed),'contributed by you and employer'],[RS(r.corpus-r.contributed-v.start),'interest']],table:{head:['Year','Put in so far','Balance'],rows:yrRows(r.rows)},
        note:'EPF interest is tax-free, except interest on your own contributions above ₹2.5 lakh a year (₹5 lakh where the employer does not contribute). Withdrawal is tax-free after 5 years of continuous service. The EPS pension is separate and not included.'}}},
    {id:'ppf',name:'PPF',sub:`Public Provident Fund: ${ppfR}% now, 15-year lock-in, ₹500 to ₹1.5 lakh a year. Interest and maturity are tax-free, and deposits count for section 123 in the old regime.`,
      inputs:[['d','Deposit every year ₹',150000],['r','Interest rate %',ppfR],['y','Years',15]],
      run:v=>{if(v.d>150000)throw new Error('PPF allows at most ₹1,50,000 a year.');const r=CALCX.ppf(v.d,v.r,v.y);return {tiles:[[RS(r.maturity),'maturity (tax-free)','up'],[RS(r.invested),'you put in'],[RS(r.maturity-r.invested),'interest']],table:{head:['Year','Put in','Balance'],rows:yrRows(r.rows)},note:'Assumes the deposit is made by 5 April each year, so it earns interest for the whole year. After 15 years you can extend in blocks of 5 years.'}}},
    {id:'ssy',name:'Sukanya Samriddhi',sub:`For a girl child under 10: deposits for 15 years, matures 21 years after opening. ${ssyR}% now, tax-free.`,inputs:[['d','Deposit every year ₹',150000],['r','Interest rate %',ssyR]],
      run:v=>{if(v.d>150000)throw new Error('Sukanya Samriddhi allows at most ₹1,50,000 a year.');const r=CALCX.ssy(v.d,v.r);return {tiles:[[RS(r.maturity),'at maturity (year 21, tax-free)','up'],[RS(r.invested),'you put in'],[RS(r.maturity-r.invested),'interest']],table:{head:['Year','Put in','Balance'],rows:yrRows(r.rows)}}}},
    {id:'nps',name:'NPS',sub:'National Pension System: monthly contributions until 60. At exit, part of the corpus must buy an annuity (pension); the rest can be withdrawn tax-free.',
      inputs:[['p','Monthly contribution ₹',5000],['s','Increase every year %',5],['r','Expected return %',10],['y','Years until 60',30],['a','Share used for the annuity %',40],['ar','Annuity rate %',6]],
      run:v=>{const r=CALCX.nps(v.p,v.s,v.r,v.y,v.a,v.ar);return {tiles:[[RS(r.corpus),'corpus at 60','up'],[RS(r.lumpsum),'you can withdraw'],[RS(r.pension),'monthly pension from the annuity'],[RS(r.invested),'you put in']],note:'The minimum annuity share is set by PFRDA rules for your type of account; check the current rule before you exit. Annuity income is taxed at your slab.'}}},
    {id:'swp',name:'How long will it last',sub:'Monthly withdrawals from a corpus that keeps earning a return (a systematic withdrawal plan).',inputs:[['c','Corpus ₹',10000000],['w','Monthly withdrawal ₹',60000],['s','Increase withdrawal every year %',6],['r','Return % a year',8]],
      run:v=>{const r=CALCX.swp(v.c,v.w,v.r,v.s);return {tiles:[[yrsTxt(r.months),'the money lasts',r.months===Infinity?'up':''],[RS(r.paid),'paid out in that time']],note:'Withdrawals rise every year with the increase you set, to keep up with prices.'}}},
    ...MORE_RETIRE,
  ])})}
// TOOLPAGE-END
// ---------- Trading charges: what a trade in India costs, and the move needed to get it back ----------
// TRD-BEGIN
const TRD=(()=>{
// Percent of the value traded (options: of the premium). Taxes from 1 April 2026 (Finance Act 2026), NSE fees from
// 1 March 2026. Sources: STT, NSE circular FATAX73524 and the Finance Bill 2026 memorandum; NSE fees including its
// investor protection contribution, NSE circular FA73061; stamp duty, NSE's page on levies; SEBI fee, Zerodha's charges page.
// When a rate changes, change it here and in tests/test_trading_costs.py.
const AS_OF='1 April 2026',GST=18,SEBI=.0001;
const RATES={delivery:{name:'Shares, delivery',sttBuy:.1,sttSell:.1,nse:.00307,stamp:.015},intraday:{name:'Shares, intraday',sttBuy:0,sttSell:.025,nse:.00307,stamp:.003},
  futures:{name:'Futures',sttBuy:0,sttSell:.05,nse:.00183,stamp:.002},options:{name:'Options',sttBuy:0,sttSell:.15,nse:.03553,stamp:.003}};
// brokerage on one order: a percentage up to a maximum; options, and a percentage of 0, pay the flat maximum
const brokerage=(seg,value,b)=>value<=0?0:seg==='options'||!b.pct?b.max:Math.min(b.max,value*b.pct/100);
// one order; side is 'buy' or 'sell'
function leg(seg,side,value,b){const r=RATES[seg],buy=side==='buy',br=brokerage(seg,value,b),stt=value*(buy?r.sttBuy:r.sttSell)/100,nse=value*r.nse/100,sebi=value*SEBI/100,stamp=buy?value*r.stamp/100:0,
    dp=!buy&&seg==='delivery'&&value>0?b.dp||0:0,gst=(br+nse+sebi)*GST/100;
  return {brokerage:br,stt,nse,sebi,gst,stamp,dp,total:br+stt+nse+sebi+gst+stamp+dp}}
function trade(seg,buyPrice,sellPrice,qty,b){const buy=leg(seg,'buy',buyPrice*qty,b),sell=leg(seg,'sell',sellPrice*qty,b),charges=buy.total+sell.total,gross=(sellPrice-buyPrice)*qty;return {buy,sell,charges,gross,net:gross-charges}}
// the selling price at which a buyer is level after every charge
function breakEven(seg,buyPrice,qty,b){const f=x=>trade(seg,buyPrice,x,qty,b).net;let lo=buyPrice,hi=buyPrice*2+1;for(let i=0;f(hi)<0&&i<60;i++)hi*=2;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(f(m)<0)lo=m;else hi=m}return hi}
return {AS_OF,RATES,leg,trade,breakEven};
})();
// TRD-END
// TOOLPAGE-BEGIN
const TRD_SEG=Object.entries(TRD.RATES).map(([k,r])=>[k,r.name]);
const TRD_NOTE=`Rates used: STT and stamp duty as of ${TRD.AS_OF}, NSE transaction fees, SEBI fees and 18% GST. BSE fees differ a little. Brokers round STT to the nearest rupee, so your contract note can differ slightly. An option you bought and let expire with value is taxed differently: 0.15% of what it is worth at expiry, which is not worked out here. Income tax on any profit is separate.`;
function costsView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Trading tools · trading charges</div><h1>What a trade really costs</h1><p class="sub" style="max-width:90ch">Brokerage is only one part. This adds the taxes and exchange fees on an NSE trade, and shows how far the price must move before you are level.</p></header>`;
  const broker=[['max','Brokerage per order, the most ₹',20,{hint:'Your broker\'s flat fee or cap'}],['pct','Brokerage % of the order',0.1,{hint:'0 if your broker charges a flat fee. Options always pay the flat fee'}],['dp','DP fee on selling shares ₹',20,{hint:'Delivery only: per company per day, with GST'}]];
  const ok=v=>{if(['max','pct','dp'].some(k=>v[k]<0))throw new Error('Brokerage and fees cannot be negative.');return {max:v.max,pct:v.pct,dp:v.dp}},r2=x=>'₹'+num(x,2);
  calcPage('costs',head,[
    {id:'one',name:'One trade',inputs:[['seg','What you trade','delivery',{options:TRD_SEG}],['buy','Buying price ₹',500,{hint:'For options, the premium'}],['sell','Selling price ₹',510],['qty','Quantity',100,{hint:'For futures and options: lots × lot size'}],...broker],
      run:v=>{if(!(v.buy>0&&v.sell>=0&&v.qty>0))throw new Error('Enter a buying price, a selling price and a quantity above zero.');const b=ok(v),t=TRD.trade(v.seg,v.buy,v.sell,v.qty,b),be=TRD.breakEven(v.seg,v.buy,v.qty,b);
        const line=(l,k)=>[l,r2(t.buy[k]),r2(t.sell[k]),r2(t.buy[k]+t.sell[k])];
        return {tiles:[[r2(t.charges),'all charges, both orders','down'],[r2(t.gross),'before charges',cls(t.gross)],[r2(t.net),'after charges',cls(t.net)],[r2(be),`selling price at which you are level (${pct(be/v.buy-1,2)})`],...(t.gross>0?[[pct(t.charges/t.gross,0,false),'of the gain goes on charges']]:[])],note:TRD_NOTE,
          table:{title:'Where the money goes',head:['Charge','On buying','On selling','Total'],rows:[line('Brokerage','brokerage'),line('Securities transaction tax (STT)','stt'),line('NSE transaction fee','nse'),line('SEBI fee','sebi'),line('GST on brokerage and fees','gst'),line('Stamp duty','stamp'),line('Depository fee','dp'),line('<b>Total</b>','total')]}}}},
    {id:'year',name:'A year of trading',sub:'Small charges add up when you trade often. This shows what your money must earn in a year just to pay for the trading.',
      inputs:[['cap','Money you trade with ₹',200000],['seg','What you trade','intraday',{options:TRD_SEG}],['size','Value of one order ₹',100000,{hint:'For options, premium × quantity. For futures, the contract value'}],['n','Round trips a month',20,{hint:'One round trip is a purchase and its sale'}],...broker],
      run:v=>{if(!(v.cap>0&&v.size>0&&v.n>=0))throw new Error('Enter your money, an order value and the number of rounds.');const t=TRD.trade(v.seg,v.size,v.size,1,ok(v)),y=t.charges*v.n*12,g=k=>(t.buy[k]+t.sell[k])*v.n*12;
        return {tiles:[[RS(y),'charges in a year','down'],[pct(y/v.cap,1,false),'of your money, needed each year just to be level'],[r2(t.charges),`for one round (${pct(t.charges/v.size,2,false)} of the order)`]],note:`Assumes each order is bought and sold at about the same price. ${TRD_NOTE}`,
          table:{title:'Who gets it in a year',head:['Goes to','Amount'],rows:[['Broker and depository',RS(g('brokerage')+g('dp'))],['Government taxes',RS(g('stt')+g('stamp')+g('gst'))],['NSE and SEBI',RS(g('nse')+g('sebi'))]]}}}},
  ])}
// TOOLPAGE-END
// ---------- Position size, and the cost of buying with a broker's loan (margin trading facility, MTF) ----------
// SZX-BEGIN
const SZX=(()=>{
// Taxes and exchange fees on shares held overnight, as a fraction of the value. The Trading charges page's rates (TRD) are
// used when that page is there, read only when a sum is done so the order of the blocks does not matter. Without it: STT 0.1%
// each way, stamp duty 0.015% on buying, NSE and SEBI fees 0.00317% each way with 18% GST.
const FEES=.0000317*1.18,OWN={buy:.001+.00015+FEES,sell:.001+FEES},tax=side=>typeof TRD==='undefined'?OWN[side]:TRD.leg('delivery',side,1,{max:0,pct:0,dp:0}).total;
// what is lost when n shares bought at buy are sold at sell; fixed is brokerage and other flat fees for both orders
const lossAt=(n,buy,sell,fixed)=>n?n*(buy*(1+tax('buy'))-sell*(1-tax('sell')))+fixed:0;
// the most whole shares that keep the loss at the exit price, the money available and the share of it in one stock within the visitor's limits
function size(o){const risk=o.money*o.lossPct/100,per=o.buy*(1+tax('buy'))-o.exit*(1-tax('sell')),fl=x=>Math.max(0,Math.floor(x+1e-9)),byLoss=fl((risk-o.fixed)/per),byMoney=fl(o.money*o.maxPct/100/(o.buy*(1+tax('buy')))),n=Math.min(byLoss,byMoney);
  return {n,byLoss,byMoney,risk,loss:lossAt(n,o.buy,o.exit,o.fixed),value:n*o.buy}}
// simple interest on the borrowed part, for calendar days
const split=o=>{const value=o.n*o.buy,own=value*o.ownPct/100;return {value,own,loan:value-own}};
function mtf(o){const s=split(o),day=s.loan*o.rate/36500,at=d=>{const interest=day*d,level=(s.value*(1+tax('buy'))+o.fixed+interest)/(o.n*(1-tax('sell')));return {days:d,interest,level,rise:level/o.buy-1,costs:interest+o.fixed+s.value*tax('buy')+o.n*level*tax('sell')}};
  return {...s,day,at,...at(o.days)}}
// the price at which the visitor's stake is down to the part the broker requires, and the price at which it is gone
function callPrice(o){const {loan}=split(o);return {call:loan/(o.n*(1-o.keepPct/100)),gone:loan/o.n}}
// the same own money with the loan and without it, after a price move (a fraction). Broker's flat fees are left out of both.
function move(o,mv){const s=split(o),after=mv-tax('buy')-tax('sell')*(1+mv),interest=s.loan*o.rate/36500*o.days,price=o.buy*(1+mv),now=o.n*price;
  return {price,withLoan:s.value*after-interest,without:s.own*after,own:s.own,stake:now>0?(now-s.loan)/now:null}}
return {tax,lossAt,size,mtf,callPrice,move};
})();
// SZX-END
// TOOLPAGE-BEGIN
function sizingView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Trading tools · position size and MTF</div><h1>Position size and borrowed money</h1><p class="sub" style="max-width:90ch">How many shares fit the loss you say you can accept, and what buying with your broker's loan (margin trading facility, MTF) costs. The starting numbers are only examples. It is arithmetic on what you type and does not say what to buy, sell or risk.</p></header>`;
  const r2=x=>'₹'+num(x,2),need=(t,m)=>{if(!t)throw new Error(m)},whole=n=>num(n,0),tone=(x,t)=>`<span class="${cls(x)}">${t}</span>`;
  const taxes='Taxes and exchange fees are for Indian shares held overnight.';
  const base=[['buy','Buying price ₹',500],['n','Shares',200],['ownPct','Your own money, % of the cost',40,{hint:'Your broker shows the least it accepts for each stock'}],['rate','Loan interest % a year',14.6,{hint:'0.04% a day is 14.6% a year'}],['days','Days you hold',30,{hint:'Calendar days, weekends included'}]];
  const check=v=>{need(v.buy>0&&v.n>0&&Number.isInteger(v.n),'Enter a price above zero and a whole number of shares.');need(v.ownPct>0&&v.ownPct<=100,'Your own money must be above 0% and at most 100% of the cost.');need(v.rate>=0&&v.days>=0,'Interest and days cannot be negative.')};
  calcPage('sizing',head,[
    {id:'size',name:'How many shares fit',sub:'You choose the loss you could accept and the price at which you would get out. This finds the most shares that stay within it, after charges.',
      inputs:[['money','Money you trade with ₹',200000],['lossPct','Loss you can accept, % of that money',1],['buy','Buying price ₹',500],['exit','Price at which you would get out ₹',470],['maxPct','Most you would put in one stock, %',100,{hint:'100 means no limit'}],['fixed','Brokerage and flat fees, both orders ₹',67.2,{hint:'Example: ₹20 an order plus GST, and ₹20 depository fee'}]],
      run:v=>{need(v.money>0&&v.buy>0,'Enter your money and a buying price above zero.');need(v.exit>=0&&v.exit<v.buy,'The price at which you would get out must be below the buying price.');need(v.lossPct>0&&v.lossPct<=100&&v.maxPct>0&&v.maxPct<=100,'Percentages must be above 0 and at most 100.');need(v.fixed>=0,'Fees cannot be negative.');
        const r=SZX.size(v);need(r.risk>v.fixed,`The loss you can accept is ${RS(r.risk)}, and the flat fees alone are ${RS(v.fixed)}.`);
        const why=!r.n?(r.byMoney?'Even one share would lose more than the amount you set.':'One share costs more than the money you allowed for one stock.'):r.byMoney<r.byLoss?`The money you allowed for one stock sets this number. The loss alone would have allowed ${whole(r.byLoss)} shares.`:'The loss you can accept sets this number.';
        return {tiles:[[whole(r.n),'shares fit your limits'],[RS(r.loss),'lost if sold at your exit price, with charges',r.n?'down':''],[RS(r.risk),'loss you said you can accept'],[RS(r.value),'cost of the shares'],[pct(r.value/v.money,1,false),'of your money in this stock']],
          note:`${why} ${taxes} A share can open far below the last price after bad news, so the real loss can be bigger than planned.`,
          ...(r.n?{table:{title:'If it sells below your exit price',head:['Sold at','You lose','Of your money'],rows:[0,5,10,20,30].map(g=>{const p=v.exit*(1-g/100),l=SZX.lossAt(r.n,v.buy,p,v.fixed);return [g?`${r2(p)}, ${g}% below your exit`:`${r2(p)}, your exit price`,RS(l),pct(l/v.money,1,false)]})}}:{})}}},
    {id:'mtf',name:'What the loan costs',sub:'With MTF you pay part of the price and the broker lends the rest, charging interest for every day you hold.',
      inputs:[...base,['fixed','Brokerage, pledge and depository fees, in total ₹',102.6,{hint:'Example: ₹20 an order and ₹15 each to pledge and unpledge, plus GST, and ₹20 depository fee'}]],
      run:v=>{check(v);need(v.fixed>=0,'Fees cannot be negative.');const r=SZX.mtf(v),end=Math.max(v.days,30),gap=Math.ceil(end/30),pts=[...Array(Math.ceil(end/gap)+1)].map((_,i)=>i*gap),D=[...new Set([7,30,90,180,365,v.days])].filter(d=>d>0).sort((a,b)=>a-b);
        return {tiles:[[RS(r.own),'your own money'],[RS(r.loan),'borrowed from the broker'],[RS(r.interest),`interest for ${whole(v.days)} days`,r.interest>0?'down':''],[r2(r.day),'interest each day'],[r2(r.level),`selling price at which you are level (${pct(r.rise,2)})`]],
          chart:{labels:pts.map(d=>'Day '+d),series:[{label:'Interest',data:pts.map(d=>r.at(d).interest)},{label:'All costs',data:pts.map(d=>r.at(d).costs)}]},
          table:{title:'The longer you hold',head:['Days held','Interest','All costs','Price must rise by'],rows:D.map(d=>{const x=r.at(d);return [d===v.days?`<b>${whole(d)}, your number</b>`:whole(d),RS(x.interest),RS(x.costs),pct(x.rise,2)]})},
          note:`Simple interest on the borrowed amount. Some brokers charge a higher rate on bigger loans or add interest to the amount owed, so check your broker's rate sheet. All costs also include your fees, taxes and exchange fees. ${taxes}`}}},
    {id:'fall',name:'If the price moves',sub:'A loan makes gains and losses bigger on your own money. This compares the same own money with the loan and without it.',
      inputs:[...base,['keepPct','Stake your broker requires, % of the value',20,{hint:'Also called maintenance margin; ask your broker'}]],
      run:v=>{check(v);need(v.keepPct>=0&&v.keepPct<100,'The stake your broker requires must be from 0% to below 100%.');need(v.ownPct===100||v.keepPct<=v.ownPct,'The stake your broker requires is more than you are putting in.');
        const s=SZX.callPrice(v),loan=v.ownPct<100,M=[20,10,0,-10,-20,-30,-40,-50],ch=[...Array(15)].map((_,i)=>-40+i*5),R=m=>SZX.move(v,m/100),ten=R(-10);
        return {tiles:[...(loan?[[r2(s.call),`margin call below this price (${pct(s.call/v.buy-1,1)})`,'down'],[r2(s.gone),`your own money is gone here (${pct(s.gone/v.buy-1,1)})`,'down']]:[['None','no loan, so no margin call']]),[pct(ten.withLoan/ten.own,1),'on your own money if the price falls 10%','down'],[pct(ten.without/ten.own,1),'the same fall without a loan','down']],
          chart:{labels:ch.map(m=>r2(R(m).price)),series:[{label:'With the loan',data:ch.map(m=>R(m).withLoan)},{label:'Same own money, no loan',data:ch.map(m=>R(m).without)}]},
          table:{title:`After ${whole(v.days)} days, on ${RS(ten.own)} of your own money`,head:['Share price','With the loan','On your money','Without a loan','Your stake then'],rows:M.map(m=>{const x=R(m),call=loan&&x.price<s.call-1e-9;return [`${r2(x.price)} (${pct(m/100,0)})`,tone(x.withLoan,RS(x.withLoan)),tone(x.withLoan,pct(x.withLoan/x.own,1)),tone(x.without,pct(x.without/x.own,1)),call?`<span class="down">${pct(x.stake,0,false)}, margin call</span>`:pct(x.stake,0,false)]})},
          note:`At a margin call the broker asks for more money and can sell your shares if it does not come in time. Some brokers ask after any fall, and the required stake can be raised at any time. You can lose more than you put in. Interest and taxes are counted; brokerage and flat fees are not, and unpaid interest would bring the margin call sooner. ${taxes}`}}},
  ])}
// TOOLPAGE-END
// ---------- Options calculator: Black-Scholes price, Greeks, implied volatility (QM block) ----------
// TOOLPAGE-BEGIN
function optionsView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Trading tools · options</div><h1>Options calculator</h1><p class="sub" style="max-width:90ch">See what an option should cost, how its price changes as the market moves and days pass, and how big a move the market is expecting. Uses the standard Black-Scholes formula for NSE index and stock options. It does not say whether to trade. To combine several options, open the <a href="#/payoff">Option payoff builder</a>.</p></header>`;
  const warn=`SEBI's study of individual F&amp;O traders found about 9 in 10 lost money. Real trades also cost fees and tax (STT), and the formula assumes steady swings and no dividends.`;
  const T=v=>v.d/365,R=v=>v.r/100,lotIn=['lot','Lot size (units per contract)',65,{hint:'NSE changes lot sizes; check the current one'}];
  const base=[['S','Price now (index or share)',24000],['K','Strike: the fixed price in the contract',24000],['d','Days to expiry',7],['r','Safe interest rate % (91-day T-bill)',5.5]];
  calcPage('options',head,[
    {id:'price',name:'What it should cost',sub:'For NIFTY, use the India VIX number as the expected swing.',
      inputs:[...base.slice(0,3),['v','Expected swing % a year (implied volatility)',13,{hint:'India VIX for NIFTY'}],base[3],lotIn],
      run:v=>{const s=v.v/100,t=T(v),r=R(v),L=v.lot||1,c=QM.greeks(v.S,v.K,r,s,t,'call'),p=QM.greeks(v.S,v.K,r,s,t,'put'),[,d2]=QM.d12(v.S,v.K,r,s,t),mv=v.S*s*Math.sqrt(t);
        const lv=[...Array(21)].map((_,i)=>v.S-3*mv+i*0.3*mv).filter(x=>x>0);
        return {tiles:[[num(c.price,2),'call premium','up'],[num(p.price,2),'put premium','down'],[RS(c.price*L),'one call lot'],[RS(p.price*L),'one put lot'],
            ['±'+num(mv,0),'likely move by expiry (it ends inside this about 2 times in 3)'],[pct(QM.ncdf(d2),0,false),'rough chance the call ends up worth something']],
          table:{title:'What changes the price (the Greeks)',head:['Name','Call','Put','What it means for one call lot'],rows:[
            ['Delta',num(c.delta,3),num(p.delta,3),`gains about ${RS(c.delta*L)} for each 1-point rise`],
            ['Gamma',num(c.gamma,5),num(p.gamma,5),`delta rises by ${num(c.gamma*100,3)} for each 100-point rise`],
            ['Theta, a day',num(c.theta/365,2),num(p.theta/365,2),`loses about ${RS(-c.theta/365*L)} a day if nothing else changes`],
            ['Vega, per 1 vol point',num(c.vega/100,2),num(p.vega/100,2),`gains about ${RS(c.vega/100*L)} if implied volatility rises 1 point`],
            ['Rho, per 1% rate',num(c.rho/100,2),num(p.rho/100,2),`gains about ${RS(c.rho/100*L)} if rates rise 1 point`]]},
          chart:{labels:lv.map(x=>num(x,0)),series:[{label:'Call lot today',data:lv.map(x=>QM.call(x,v.K,r,s,t)*L)},{label:'Call lot at expiry',data:lv.map(x=>Math.max(x-v.K,0)*L)},
            {label:'Put lot today',data:lv.map(x=>QM.put(x,v.K,r,s,t)*L)},{label:'Put lot at expiry',data:lv.map(x=>Math.max(v.K-x,0)*L)}]},
          note:`The chart shows one lot's value at different spot prices, today and at expiry. ${warn}`}}},
    {id:'iv',name:'Move the market expects',sub:'Enter an option\'s price from your broker to see how big a swing the market is expecting (its implied volatility).',
      inputs:[['kind','Option','call',{options:[['call','Call'],['put','Put']]}],['prem','Premium (last traded price)',120],...base],
      run:v=>{const iv=QM.iv(v.prem,v.S,v.K,R(v),T(v),v.kind);
        return {tiles:[[pct(iv,1,false),'implied volatility a year','up'],[num(v.S*iv/Math.sqrt(252),0),'typical daily move it implies (points)'],['±'+num(v.S*iv*Math.sqrt(T(v)),0),'likely move by expiry (about 2 times in 3)']],
          note:`If implied volatility is well above the past volatility on the stock page, the premium is pricing in an event such as results, and it usually drops after the event. ${warn}`}}},
    {id:'parity',name:'Are call and put in line?',sub:'A call and a put with the same strike and expiry should satisfy call − put = spot − strike discounted at the risk-free rate.',
      inputs:[['c','Call premium',150],['p','Put premium',120],...base],
      run:v=>{const lhs=v.c-v.p,rhs=v.S-v.K*Math.exp(-R(v)*T(v)),gap=lhs-rhs;
        return {tiles:[[num(lhs,2),'call − put'],[num(rhs,2),'spot − discounted strike'],[num(gap,2),'gap',Math.abs(gap)>Math.max(2,0.001*v.S)?'down':''],
            [Math.abs(gap)<=Math.max(2,0.001*v.S)?'In line':gap>0?'Call looks rich':'Put looks rich','reading']],
          note:'Small gaps are normal: fees, dividends before expiry and the rate you can actually borrow at all move it. A big gap usually means one quote is stale or illiquid.'}}},
  ])}
// TOOLPAGE-END
// ---------- Option payoff builder: several options and futures with one expiry, taken together ----------
// PAY-BEGIN
const PAY=(()=>{
// leg: {side:1 bought | -1 sold, kind:'call'|'put'|'fut', k: strike (futures: the price agreed), prem, lots}
const worth=(l,S)=>l.kind==='call'?Math.max(S-l.k,0):l.kind==='put'?Math.max(l.k-S,0):S-l.k;
const atExpiry=(L,S,lot)=>L.reduce((a,l)=>a+l.side*l.lots*lot*(worth(l,S)-(l.kind==='fut'?0:l.prem)),0);
// the result is a set of straight lines that bend only at the strikes, so the extremes and crossings are exact
function shape(L,lot){const X=[0,...new Set(L.map(l=>l.k))].sort((a,b)=>a-b),Y=X.map(x=>atExpiry(L,x,lot)),n=X.length-1,slope=L.reduce((a,l)=>a+(l.kind==='put'?0:l.side*l.lots*lot),0),eps=1e-9,be=[];
  for(let i=0;i<n;i++){const a=Y[i],b=Y[i+1];if(Math.abs(a)<eps){if(i>0||Math.abs(b)>eps)be.push(X[i])}else if(a*b<0&&Math.abs(b)>=eps)be.push(X[i]+(X[i+1]-X[i])*a/(a-b))}
  if(Math.abs(Y[n])<eps)be.push(X[n]);else if(slope&&Y[n]*slope<0)be.push(X[n]-Y[n]/slope);
  return {max:slope>eps?Infinity:Math.max(...Y),min:slope<-eps?-Infinity:Math.min(...Y),be:[...new Set(be.map(x=>+x.toFixed(6)))],slope}}
// how likely the position ends above zero if the price swings as much as the implied volatility says
function chance(L,lot,S,r,v,T,cdf){const {be}=shape(L,lot),E=[0,...be.filter(x=>x>0),Infinity],below=x=>x<=0?0:x===Infinity?1:cdf((Math.log(x/S)-(r-v*v/2)*T)/(v*Math.sqrt(T)));let p=0;
  for(let i=0;i<E.length-1;i++){const m=E[i+1]===Infinity?E[i]*2+S:(E[i]+E[i+1])/2;if(atExpiry(L,m,lot)>1e-9)p+=below(E[i+1])-below(E[i])}return p}
// value before expiry, t years ahead of it
const now=(L,S,lot,r,v,t,qm)=>L.reduce((a,l)=>a+l.side*l.lots*lot*(l.kind==='fut'?S-l.k*Math.exp(-r*t):qm[l.kind](S,l.k,r,v,t)-l.prem),0);
function greeks(L,S,lot,r,v,t,qm){const o={delta:0,gamma:0,theta:0,vega:0};L.forEach(l=>{const q=l.side*l.lots*lot;if(l.kind==='fut'){o.delta+=q;return}const g=qm.greeks(S,l.k,r,v,t,l.kind);o.delta+=q*g.delta;o.gamma+=q*g.gamma;o.theta+=q*g.theta/365;o.vega+=q*g.vega/100});return o}
return {atExpiry,shape,chance,now,greeks};
})();
// PAY-END
// common shapes, as steps away from the strike nearest the price: [bought 1 | sold -1, kind, steps, lots]
const PAY_SHAPES={single:['One bought call',[[1,'call',0,1]]],put:['One bought put',[[1,'put',0,1]]],callspread:['Call spread',[[1,'call',0,1],[-1,'call',4,1]]],putspread:['Put spread',[[1,'put',0,1],[-1,'put',-4,1]]],
  straddle:['Straddle',[[1,'call',0,1],[1,'put',0,1]]],strangle:['Strangle',[[1,'call',4,1],[1,'put',-4,1]]],butterfly:['Butterfly',[[1,'call',-4,1],[-1,'call',0,2],[1,'call',4,1]]],
  condor:['Iron condor',[[-1,'put',-4,1],[1,'put',-8,1],[-1,'call',4,1],[1,'call',8,1]]],hedge:['Future with a bought put',[[1,'fut',0,1],[1,'put',-4,1]]]};
const PAY_MAX=8;
function payoffView(){
  const m=$('#main'),r2=x=>num(x,2),D={S:24000,d:7,v:13,r:5.5,lot:65,step:50},saved=LS.get('zosh_payoff',null)||{},V={...D,...(saved.V||{})};
  const fill=k=>{const step=V.step>0?V.step:D.step,base=Math.round(V.S/step)*step;return PAY_SHAPES[k][1].map(([side,kind,n,lots])=>{const K=kind==='fut'?V.S:Math.max(step,base+n*step);let prem=0;try{if(kind!=='fut')prem=Math.max(.05,Math.round(QM[kind](V.S,K,V.r/100,V.v/100,V.d/365)*20)/20)}catch(e){}return {side,kind,k:+K.toFixed(2),prem,lots}})};
  const okLeg=l=>l&&(l.side===1||l.side===-1)&&['call','put','fut'].includes(l.kind);
  let L=Array.isArray(saved.L)?saved.L.filter(okLeg).slice(0,PAY_MAX):[];if(!L.length)L=fill('callspread');
  const inp=(k,l,h)=>`<label class="sub">${l}${h?`<span class="hint">${h}</span>`:''}<input type="number" step="any" data-v="${k}" value="${esc(V[k])}"></label>`;
  m.innerHTML=`<header><div class="eyebrow">Trading tools · options</div><h1>Option payoff builder</h1><p class="sub" style="max-width:90ch">Combine options and futures that expire on the same day and see the whole position at once: the most it can lose, the most it can gain, and the prices where it is level. You choose the contracts; nothing here is a suggestion.</p></header>
  <section class="panel"><h2>The market</h2><div class="form taxform">${inp('S','Price now (index or share)')}${inp('d','Days to expiry')}${inp('v','Expected swing % a year (implied volatility)','India VIX for NIFTY')}${inp('r','Safe interest rate % (91-day T-bill)')}${inp('lot','Lot size (units per contract)','NSE changes lot sizes; check the current one')}${inp('step','Gap between strikes','50 for NIFTY')}</div></section>
  <section class="panel"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><h2>The position</h2><label class="sub">Start from a common shape <select id="pyS"><option value="">Choose…</option>${Object.entries(PAY_SHAPES).map(([k,x])=>`<option value="${k}">${x[0]}</option>`).join('')}</select></label></div>
    <div class="plegs" id="pyL"></div><div class="row" style="margin-top:10px"><button type="button" id="pyA">Add a contract</button><span class="sub">Shapes are filled with formula prices. Type the real premiums from your broker.</span></div></section>
  <div id="pyO"></div>${waRow('payoff','','see the most a position can lose and gain')}`;
  const save=()=>LS.set('zosh_payoff',{V,L});
  const legs=()=>{$('#pyL').innerHTML=L.map((l,i)=>`<div class="pleg" data-i="${i}"><label class="sub">Side<select data-f="side"><option value="1" ${l.side===1?'selected':''}>Bought</option><option value="-1" ${l.side===-1?'selected':''}>Sold</option></select></label>
      <label class="sub">Contract<select data-f="kind">${[['call','Call'],['put','Put'],['fut','Future']].map(([k,n])=>`<option value="${k}" ${l.kind===k?'selected':''}>${n}</option>`).join('')}</select></label>
      <label class="sub">${l.kind==='fut'?'Price agreed':'Strike'}<input type="number" step="any" data-f="k" value="${esc(l.k)}"></label><label class="sub">Premium<input type="number" step="any" data-f="prem" value="${l.kind==='fut'?'':esc(l.prem)}" ${l.kind==='fut'?'disabled':''}></label>
      <label class="sub">Lots<input type="number" step="1" min="1" data-f="lots" value="${esc(l.lots)}"></label><button type="button" class="small" data-x aria-label="Remove contract ${i+1}">Remove</button></div>`).join('')||'<div class="empty">No contracts yet. Add one, or start from a shape.</div>';
    $('#pyA').disabled=L.length>=PAY_MAX;
    document.querySelectorAll('#pyL .pleg').forEach(e=>{const i=+e.dataset.i;e.querySelectorAll('[data-f]').forEach(x=>x.addEventListener(x.tagName==='SELECT'?'change':'input',()=>{const f=x.dataset.f;L[i][f]=f==='kind'?x.value:+x.value;if(f==='kind'){if(x.value!=='fut'&&!(L[i].prem>=0))L[i].prem=0;legs()}draw()}));
      e.querySelector('[data-x]').onclick=()=>{L.splice(i,1);legs();draw()}})};
  const draw=()=>{save();kill();const o=$('#pyO');if(!o)return;if(!L.length){o.innerHTML='';return}const err=t=>{o.innerHTML=`<section class="panel"><div class="err">${esc(t)}</div></section>`};
    if(!(V.S>0&&V.d>0&&V.v>0&&V.lot>0))return err('Price, days to expiry, expected swing and lot size must be above zero.');
    if(L.some(l=>!(l.k>0)||!(l.lots>=1)||l.lots%1||(l.kind!=='fut'&&!(l.prem>=0))))return err('Each contract needs a strike above zero, a premium of zero or more, and whole lots.');
    const T=V.d/365,r=V.r/100,v=V.v/100,lot=V.lot,x=PAY.shape(L,lot),G=PAY.greeks(L,V.S,lot,r,v,T,QM),prem=L.reduce((a,l)=>a-(l.kind==='fut'?0:l.side*l.lots*lot*l.prem),0),p=PAY.chance(L,lot,V.S,r,v,T,QM.ncdf);
    const fee={max:20,pct:.03,dp:0},ent=L.reduce((a,l)=>a+TRD.leg(l.kind==='fut'?'futures':'options',l.side===1?'buy':'sell',(l.kind==='fut'?l.k:l.prem)*l.lots*lot,fee).total,0),out=L.reduce((a,l)=>a+TRD.leg(l.kind==='fut'?'futures':'options',l.side===1?'sell':'buy',(l.kind==='fut'?l.k:l.prem)*l.lots*lot,fee).total,0);
    const sd=V.S*v*Math.sqrt(T),ks=L.map(l=>l.k),lo=Math.max(0,Math.min(V.S-3*sd,...ks.map(k=>k-sd))),hi=Math.max(V.S+3*sd,...ks.map(k=>k+sd)),X=[...new Set([...Array(81)].map((_,i)=>lo+(hi-lo)*i/80).concat(ks,x.be.filter(b=>b>lo&&b<hi),V.S))].sort((a,b)=>a-b);
    const lim=(y,w)=>Math.abs(y)===Infinity?`No limit`:RS(y);
    o.innerHTML=`<section class="panel"><div class="tiles"><div class="tile"><b class="${x.min<0?'down':''}">${lim(x.min)}</b><span>the most it can lose at expiry</span></div><div class="tile"><b class="${x.max>0?'up':''}">${lim(x.max)}</b><span>the most it can gain at expiry</span></div>
        <div class="tile"><b>${x.be.length?x.be.map(b=>num(b,b>=1000?0:2)).join(' and '):'None'}</b><span>price at expiry where it is level</span></div><div class="tile"><b>${pct(p,0,false)}</b><span>chance of a gain at expiry, if the price swings as much as you entered</span></div>
        <div class="tile"><b>${RS(Math.abs(prem))}</b><span>${prem<0?'premium you pay':prem>0?'premium you receive':'net premium'}</span></div><div class="tile"><b class="down">${RS(ent+out)}</b><span>charges to open and close it (about)</span></div></div>
      ${x.min===-Infinity?'<div class="warn">This position has no limit on its loss: the further the price rises, the more it loses.</div>':''}
      <div class="chart" style="height:320px;margin-top:12px"><canvas id="pyC" role="img" aria-label="Gain or loss at each price, today and at expiry"></canvas></div>
      <p class="note">Before charges. The chance assumes steady swings and no edge for either side; a high chance of a small gain often comes with a small chance of a large loss. Brokers also ask for a margin deposit on sold options and futures, which is not worked out here.</p></section>
    <section class="panel"><h2>If the price moves</h2><div class="tw"><table><thead><tr><th class="l">Price</th><th>Move</th><th>Today</th><th>At expiry</th></tr></thead><tbody>${[-5,-3,-2,-1,0,1,2,3,5].map(q=>{const S=V.S*(1+q/100),a=PAY.now(L,S,lot,r,v,T,QM),b=PAY.atExpiry(L,S,lot);return `<tr><td class="l">${num(S,0)}</td><td>${q>0?'+':''}${q}%</td><td class="${cls(a)}">${RS(a)}</td><td class="${cls(b)}">${RS(b)}</td></tr>`}).join('')}</tbody></table></div></section>
    <section class="panel"><h2>What moves its value now</h2><div class="tw"><table class="wrap"><thead><tr><th class="l">If this happens</th><th>The position changes by about</th></tr></thead><tbody>
      <tr><td class="l">The price rises 1 point (delta)</td><td>${RS2(G.delta)}</td></tr><tr><td class="l">One day passes (theta)</td><td>${RS2(G.theta)}</td></tr><tr><td class="l">Expected swing rises 1 point (vega)</td><td>${RS2(G.vega)}</td></tr><tr><td class="l">Delta itself changes for each 100-point rise (gamma)</td><td>${r2(G.gamma*100)}</td></tr></tbody></table></div>
      <p class="note">SEBI's study of individual F&amp;O traders found about 9 in 10 lost money. This is a calculator for learning, not advice to trade.</p></section>`;
    if(window.Chart){const c=lwcColors(),ends=X.map(S=>({x:S,y:PAY.atExpiry(L,S,lot)}));
      charts.push(new Chart($('#pyC'),{type:'line',data:{datasets:[{label:'At expiry',data:ends,borderColor:c.ac,borderWidth:2.5,pointRadius:0,tension:0,fill:{target:'origin',above:c.up+'22',below:c.dn+'22'}},{label:'Today',data:X.map(S=>({x:S,y:S>0?PAY.now(L,S,lot,r,v,T,QM):null})),borderColor:c.mu,borderWidth:1.5,borderDash:[5,4],pointRadius:0,tension:.2}]},
        options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{boxWidth:12}},tooltip:{callbacks:{title:t=>'Price '+num(t[0].parsed.x,0),label:t=>`${t.dataset.label}: ${RS(t.parsed.y)}`}}},scales:{x:{type:'linear',min:lo,max:hi,ticks:{maxTicksLimit:8,callback:q=>num(q,0)},grid:{display:false}},y:{ticks:{callback:q=>LAKH(q)},grid:{color:t=>t.tick.value===0?c.fg:c.ln}}}},
        plugins:[{id:'spot',afterDatasetsDraw(ch){const a=ch.chartArea,px=ch.scales.x.getPixelForValue(V.S),g=ch.ctx;g.save();g.strokeStyle=c.fg;g.setLineDash([2,3]);g.beginPath();g.moveTo(px,a.top);g.lineTo(px,a.bottom);g.stroke();g.fillStyle=c.fg;g.textAlign='center';g.fillText('price now',px,a.top+10);g.restore()}}]}))}};
  m.querySelectorAll('[data-v]').forEach(e=>e.oninput=()=>{V[e.dataset.v]=e.value===''?0:+e.value;draw()});
  $('#pyS').onchange=e=>{const k=e.target.value;if(!PAY_SHAPES[k])return;if(!(V.S>0))return;L=fill(k);e.target.value='';legs();draw()};
  $('#pyA').onclick=()=>{if(L.length>=PAY_MAX)return;L.push(fill('single')[0]);legs();draw()};
  legs();draw()}
// TOOLPAGE-BEGIN
function loansView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · loans</div><h1>Loans and EMI</h1><p class="sub" style="max-width:90ch">Standard reducing-balance EMI, the way Indian banks calculate it.</p></header>`;
  calcPage('loans',head,[
    {id:'emi',name:'EMI',inputs:[['p','Loan amount ₹',5000000],['r','Interest rate %',8.5],['y','Years',20]],
      run:v=>{const n=v.y*12,E=CALCX.emi(v.p,v.r,n);let b=v.p;const rows=[];for(let y=1;y<=v.y;y++){let ip=0,pp=0;for(let k=0;k<12;k++){const it=b*v.r/1200;ip+=it;pp+=E-it;b-=E-it}rows.push([y,RS(pp),RS(ip),RS(Math.max(0,b))])}
        return {tiles:[[RS(E),'EMI a month','up'],[RS(E*n-v.p),'total interest','down'],[RS(E*n),'total you pay']],table:{head:['Year','Principal paid','Interest paid','Still owed'],rows}}}},
    {id:'prepay',name:'Prepay or invest',sub:'Put spare money into the loan, or invest it? If you prepay, the EMI stays the same, the loan ends sooner, and you then invest that EMI. Both sides show the money you would have on the day the loan was first due to end.',
      inputs:[['p','Original loan ₹',5000000],['r','Interest rate %',8.5],['y','Original tenure (years)',20],['paid','EMIs already paid',36],['x','One-time prepayment now ₹',500000],['e','Extra every month ₹',0],['inv','If you invest, % you expect to earn a year after tax',10]],
      run:v=>{const n=Math.round(v.y*12);
        if(v.y>50)throw new Error('Enter a loan of 50 years or less.');
        if(v.r>100)throw new Error('Enter an interest rate of 100% a year or less.');
        if(v.inv<=-100||v.inv>100)throw new Error('Enter a return between -99% and 100% a year.');
        if(!(v.p>0&&n>0)||v.r<0||v.paid<0||v.x<0||v.e<0)throw new Error(!(v.p>0)?'The loan amount must be more than zero.':!(n>0)?'The original tenure must be more than zero years.':'Only the return can be negative. Check the other boxes.');
        if(v.paid%1)throw new Error('EMIs already paid must be a whole number.');
        if(v.paid>=n)throw new Error(`This loan has ${n} EMIs in all, so after ${v.paid} it is already finished.`);
        if(!v.x&&!v.e)throw new Error('Enter a one-time prepayment or an extra amount every month to compare.');
        const r=CALCX.loan(v.p,v.r,v.y,v.paid,v.x,v.e),c=CALCX.prepayOrInvest(v.p,v.r,v.y,v.paid,v.x,v.e,v.inv),gap=c.prepay-c.invest,close=Math.abs(gap)<.01*c.invest,
          pay=r.emi+v.e,own=[v.x?`${RS(v.x)} now`:'',v.e?`${RS(v.e)} a month`:''].filter(Boolean).join(' and '),even=num(c.even,2),clears=c.freed===c.left,
          into=clears?`${RS(c.owes)} clears the loan today`:`${own}, into the loan`,
          then=[c.spare>=1?`${RS(c.spare)} left over today`:'',c.over>=1?`${RS(c.over)} left over from the last payment`:'',c.freed?`${RS(pay)} a month for ${yrsTxt(c.freed)}`:''].filter(Boolean).join(', then ');
        return {tiles:[[close?'About the same':gap>0?'Prepay':'Invest',close?`only ${RS(Math.abs(gap))} apart: ${v.inv}% is close to your loan's ${even}% a year`:`better choice by ${RS(Math.abs(gap))}, because ${v.inv}% is ${gap>0?'less':'more'} than your loan's ${even}% a year`],
            [RS(c.prepay),'money you have if you prepay',!close&&gap>0?'up':''],[RS(c.invest),`money you have if you invest at ${v.inv}%`,!close&&gap<0?'up':''],
            [RS(r.saved),`loan interest you avoid by prepaying${c.freed?`; the loan ends ${yrsTxt(c.freed)} sooner`:''}`]],
          note:`<b>Investing wins only if you earn more than ${even}% a year after tax.</b> Your loan says ${v.r}%, but interest is added every month, so it really costs ${even}% a year. Prepaying saves that for sure; an investment can earn less than you expect.<br>If you claim the home-loan interest deduction (old tax regime, up to ₹2 lakh a year), your loan costs you less, so investing can win with a lower return.`,
          table:{title:'How each side adds up',head:['','If you prepay','If you invest'],rows:[
            ['Your spare money',into,`${own}, invested`],
            ['Loan ends in',c.left>c.freed?yrsTxt(c.left-c.freed):'today',yrsTxt(c.left)],
            ['Invested once the loan is gone',then||'Nothing','Nothing: the loan has just ended'],
            [`<b>Money you have in ${yrsTxt(c.left)}</b>`,`<b>${RS(c.prepay)}</b>`,`<b>${RS(c.invest)}</b>`]]}}}},
    ...MORE_LOANS,
  ])}
function salaryView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · salary</div><h1>Salary: CTC to in-hand, and HRA</h1><p class="sub" style="max-width:90ch">Splits a CTC the way most Indian employers structure it. Your offer letter's split decides the real numbers; change the percentages to match it.</p></header>`;
  calcPage('salary',head,[
    {id:'ctc',name:'CTC to in-hand',inputs:[['ctc','CTC a year ₹',1500000],['bp','Basic as % of CTC',50],['hp','HRA as % of basic',50],['pf','Employer PF','full',{options:[['full','12% of basic'],['cap','Capped at ₹1,800 a month'],['none','Not in CTC']]}],['gr','Gratuity in CTC','yes',{options:[['yes','Yes (4.81% of basic)'],['no','No']]}],['np','Employer NPS % of basic',0],['pt','Professional tax a year ₹',2500],['rent','Rent you pay a month ₹',0],['city','City','Other',{options:[...TAX.METRO_50,'Other'].map(c=>[c,c])}],['inv','Other section 123 investments a year ₹',0]],
      run:v=>{const basic=v.ctc*v.bp/100,hra=basic*v.hp/100,pf=v.pf==='full'?.12*basic:v.pf==='cap'?Math.min(.12*basic,21600):0,gr=v.gr==='yes'?.0481*basic:0,np=basic*v.np/100,special=v.ctc-basic-hra-pf-gr-np;
        if(special<0)throw new Error('These percentages add up to more than the CTC. Lower basic or HRA.');
        const inp={basic,hra_received:hra,other_allowances:special,employer_nps:np,professional_tax:v.pt,rent_paid:v.rent*12,city:v.city,sec123:Math.min(150000,pf+v.inv)},c=TAX.compare(inp),best=c[c.better];
        const takeHome=t=>(basic+hra+special-pf-v.pt-t)/12;
        return {tiles:[[RS(takeHome(c.new.tax)),'in-hand a month, new regime',c.better==='new'?'up':''],[RS(takeHome(c.old.tax)),'in-hand a month, old regime',c.better==='old'?'up':''],[RS((basic+hra+special)/12),'gross pay a month'],[RS(pf/12),'your PF a month (saved for you)']],
          table:{title:'Where the CTC goes (a year)',head:['Part','Amount','A month'],rows:[['Basic',RS(basic),RS(basic/12)],['HRA',RS(hra),RS(hra/12)],['Special allowance',RS(special),RS(special/12)],['Employer PF',RS(pf),RS(pf/12)],['Gratuity (paid when you leave after 5 years)',RS(gr),RS(gr/12)],['Employer NPS',RS(np),RS(np/12)],['Income tax, '+c.better+' regime',RS(best.tax),RS(best.tax/12)]]},
          note:'Employer PF and gratuity are part of CTC but not of your monthly pay. Your own PF (the same 12%) is deducted from pay and counts under section 123 in the old regime. The Income tax page has the full working.'}}},
    {id:'hra',name:'HRA exemption',sub:'Old regime only. The exemption is the least of three amounts. From tax year 2026-27, Bengaluru, Hyderabad, Pune and Ahmedabad join Delhi, Mumbai, Kolkata and Chennai at 50%.',
      inputs:[['basic','Basic + DA a month ₹',50000],['hra','HRA received a month ₹',25000],['rent','Rent paid a month ₹',22000],['city','City','Other',{options:[...TAX.METRO_50,'Other'].map(c=>[c,c])}]],
      run:v=>{const pct=TAX.METRO_50.includes(v.city)?50:40,a=v.hra*12,b=Math.max(0,v.rent*12-.1*v.basic*12),c=pct/100*v.basic*12,ex=Math.min(a,b,c);
        return {tiles:[[RS(ex),'exempt a year','up'],[RS(a-ex),'HRA still taxed a year']],table:{title:'The three amounts',head:['Rule','A year'],rows:[['HRA received',RS(a)],['Rent paid minus 10% of basic + DA',RS(b)],[`${pct}% of basic + DA (${v.city==='Other'?'other cities':v.city})`,RS(c)],['<b>Exemption = the least</b>',`<b>${RS(ex)}</b>`]]},
          note:'If rent is over ₹1 lakh a year, give your employer the landlord\'s PAN. Paying rent to a parent is allowed if they really own the home and declare the rent as income.'}}},
    ...MORE_SALARY,
  ])}

// TOOLPAGE-END
// ---------- capital gains, advance tax, gratuity (tax year 2026-27) ----------
// TAXX-BEGIN
const TAXX=(()=>{
// Cost Inflation Index by financial year start (2001 = FY 2001-02 = 100). 2026-27 = 384 (CBDT, 15 July 2026).
const CII={2001:100,2002:105,2003:109,2004:113,2005:117,2006:122,2007:129,2008:137,2009:148,2010:167,2011:184,2012:200,2013:220,2014:240,2015:254,2016:264,2017:272,2018:280,2019:289,2020:301,2021:317,2022:331,2023:348,2024:363,2025:376,2026:384};
const fyStart=d=>{const x=new Date(d+'T00:00:00Z');return x.getUTCMonth()>=3?x.getUTCFullYear():x.getUTCFullYear()-1};
const monthsBetween=(a,b)=>{const x=new Date(a+'T00:00:00Z'),y=new Date(b+'T00:00:00Z');let m=(y.getUTCFullYear()-x.getUTCFullYear())*12+y.getUTCMonth()-x.getUTCMonth();if(y.getUTCDate()<x.getUTCDate())m--;return m};
// Long-term means held for MORE than 12 (or 24) months, so it starts the day after the anniversary: bought 10 Jan 2025, long-term from 11 Jan 2026.
const longFrom=(d,n)=>{if(!isFinite(n))return null;const [y,m,x]=d.split('-').map(Number),last=new Date(Date.UTC(y,m-1+n+1,0)).getUTCDate();
  return new Date(Date.UTC(y,m-1+n,Math.min(x,last)+1)).toISOString().slice(0,10)};
// asset: [label, months held to be long-term, long-term rule]
const ASSETS={equity:['Listed shares, equity mutual funds, equity ETFs, REIT/InvIT units',12,'equity'],gold_etf:['Gold or silver ETF (listed)',12,'flat'],gold_fund:['Gold or silver mutual fund / fund of funds',24,'flat'],
  gold:['Physical gold or silver, jewellery',24,'flat'],property:['House, flat or land',24,'property'],unlisted:['Unlisted shares',24,'flat'],debt_new:['Debt mutual fund bought on or after 1 April 2023',Infinity,'slab']};
function capitalGains(o){const a=ASSETS[o.asset];if(!a)return {error:'Choose the asset.'};if(!o.buy||!o.sell||o.sell<o.buy)return {error:'Check the dates: the sale must be after the purchase.'};
  const held=monthsBetween(o.buy,o.sell),from=longFrom(o.buy,a[1]),long=!!from&&o.sell>=from,cost=(+o.cost||0)+(+o.improve||0),sale=(+o.price||0)-(+o.expenses||0),gain=sale-cost,slab=(+o.slab||0)/100;
  const out={held,long,long_from:from,held_text:long&&held===a[1]?`just over ${held} months`:`${held} months`,gain,cost,sale,rule:''};
  if(gain<=0){out.tax=0;out.rule=gain<0?'A capital loss: it can be set off against other capital gains and carried forward for 8 years if you file your return on time.':'No gain.';return out}
  if(!long||a[2]==='slab'){const r=a[0]===ASSETS.equity[0]?.20:slab;out.rate=r;out.taxable=gain;out.tax=gain*r*1.04;
    out.rule=a[2]==='slab'?'Debt funds bought from April 2023 are taxed at your slab rate however long you hold them.':(a[2]==='equity'?'Short-term (held 12 months or less): 20%.':`Short-term (held ${a[1]} months or less): taxed at your slab rate.`);return out}
  if(a[2]==='equity'){const free=Math.max(0,125000-(+o.used||0)),taxable=Math.max(0,gain-free);out.rate=.125;out.taxable=taxable;out.tax=taxable*.125*1.04;
    out.rule=`Long-term: 12.5% on gains above ₹1,25,000 a year (₹${Math.round(Math.min(free,gain)).toLocaleString('en-IN')} of this gain is tax-free).`;return out}
  out.rate=.125;out.taxable=gain;out.tax=gain*.125*1.04;out.rule='Long-term: 12.5% without indexation.';
  if(a[2]==='property'&&o.buy<'2024-07-23'&&o.resident!=='no'){const fb=Math.max(2001,fyStart(o.buy)),fs=fyStart(o.sell);
    if(CII[fb]&&CII[fs]){const ic=(+o.cost||0)*CII[fs]/CII[fb]+(+o.improve||0)*CII[fs]/CII[Math.max(2001,fyStart(o.improve_date||o.buy))];const ig=Math.max(0,sale-ic),it=ig*.20*1.04;
      out.indexed={cost:ic,gain:ig,tax:it,cii:[CII[fb],CII[fs]]};
      if(it<out.tax){out.tax=it;out.taxable=ig;out.rate=.20;out.rule=`Bought before 23 July 2024, so you may choose 20% with indexation (cost indexed ${CII[fb]} → ${CII[fs]}); it is lower here.`}
      else out.rule+=` (20% with indexation would be ₹${Math.round(it).toLocaleString('en-IN')}, so 12.5% is lower.)`}}
  return out}
function advanceTax(o){const net=Math.max(0,(+o.tax||0)-(+o.tds||0));
  if(o.senior==='yes')return {net,due:[],note:'A resident aged 60 or more with no business or professional income does not pay advance tax; pay any balance as self-assessment tax before filing.'};
  if(net<10000)return {net,due:[],note:'Advance tax applies only when tax still due after TDS is ₹10,000 or more for the year.'};
  const sched=o.presumptive==='yes'?[['15 March 2027',1]]:[['15 June 2026',.15],['15 September 2026',.45],['15 December 2026',.75],['15 March 2027',1]];
  let paid=0;const due=sched.map(([d,c])=>{const amt=net*c-paid;paid=net*c;return [d,c,amt,net*c]});return {net,due,note:'Short or late payment costs simple interest of 1% a month on the shortfall. Seniors without business income and taxpayers whose net tax is under ₹10,000 are exempt.'}}
function gratuity(o){const sal=+o.salary||0,yrs=+o.years||0,mo=+o.months||0;let amt,how;
  if(o.covered==='yes'){const y=yrs+(mo>6?1:0);amt=15/26*sal*y;how=`15/26 × ₹${Math.round(sal).toLocaleString('en-IN')} × ${y} years (more than 6 months counts as a full year)`}
  else{amt=15/30*sal*yrs;how=`15/30 × average salary of the last 10 months × ${yrs} completed years`}
  const paid=+o.paid||amt;let exempt;if(o.govt==='yes')exempt=paid;else exempt=Math.max(0,Math.min(paid,amt,2000000-(+o.prior||0)));
  return {formula:amt,paid,exempt,taxable:Math.max(0,paid-exempt),how}}
return {CII,capitalGains,advanceTax,gratuity,ASSETS,monthsBetween,longFrom};
})();
// TAXX-END
// TOOLPAGE-BEGIN
function taxtoolsView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · tax year 2026-27</div><h1>Capital gains, advance tax, gratuity and tax-saving options</h1><p class="sub" style="max-width:90ch">Rules in force from 1 April 2026 (Income-tax Act, 2025). Everything runs in this browser.</p></header>`;
  const today=new Date().toISOString().slice(0,10);
  calcPage('taxtools',head,[
    {id:'cg',name:'Capital gains',sub:'Tax on selling shares, funds, gold, property or unlisted shares, with the holding period worked out from your dates.',
      inputs:[['asset','What you sold','equity',{options:Object.entries(TAXX.ASSETS).map(([k,v])=>[k,v[0]])}],['buy','Bought on (YYYY-MM-DD)','2022-04-01',{type:'date'}],['sell','Sold on (YYYY-MM-DD)',today,{type:'date'}],
        ['cost','Purchase cost ₹',500000],['price','Sale price ₹',800000],['expenses','Selling costs (brokerage, stamp duty) ₹',0],['improve','Improvement cost (property) ₹',0],
        ['used','Equity long-term gains already booked this year ₹',0],['slab','Your slab rate % (for slab-rate gains)',30,{options:[[0,'0%'],[5,'5%'],[10,'10%'],[15,'15%'],[20,'20%'],[25,'25%'],[30,'30%']]}],['resident','Resident individual or HUF','yes',{options:[['yes','Yes'],['no','No (non-resident)']]}]],
      run:v=>{const r=TAXX.capitalGains(v);if(r.error)throw new Error(r.error);
        const ideas=v.asset==='property'?'Ways to pay less, legally: reinvest the gain in another residential house (old section 54, within 1 year before or 2 years after the sale, or 3 years if building), or up to ₹50 lakh in NHAI/REC/PFC/IRFC capital-gains bonds within 6 months (old section 54EC, 5-year lock-in).'
          :v.asset==='equity'?'A legal way to pay less: book up to ₹1,25,000 of long-term equity gains every year (sell and buy back) so they use the yearly exemption; carry losses forward by filing on time.':'Losses on this asset can be set off against your other capital gains.';
        return {tiles:[[RS(r.gain),`${r.long?'long':'short'}-term ${r.gain<0?'loss':'gain'} (held ${r.held_text})`,r.gain>=0?'up':'down'],[RS(r.tax||0),'tax including 4% cess','down'],[RS((r.sale||0)-(r.tax||0)),'what you keep from the sale']],
          table:r.indexed?{title:'Property: both ways',head:['Method','Taxable gain','Tax with cess'],rows:[['12.5% without indexation',RS(r.gain),RS(r.gain*.125*1.04)],[`20% with indexation (CII ${r.indexed.cii[0]} → ${r.indexed.cii[1]})`,RS(r.indexed.gain),RS(r.indexed.tax)]]}:null,
          note:`${r.rule}${r.long_from&&!r.long?` This purchase counts as long-term if sold on or after ${mtDate(r.long_from)}.`:''} ${ideas} Surcharge is not included (it applies above ₹50 lakh of income and is capped at 15% on equity gains). Shares bought before 1 February 2018 use a grandfathered cost that is not modelled here. If your other income is below the basic exemption, residents can use the unused part against these gains.`}}},
    {id:'adv',name:'Advance tax',sub:'If tax still due after TDS is ₹10,000 or more, it is paid in instalments during the year.',
      inputs:[['tax','Total tax for the year ₹',150000],['tds','TDS your employer or bank will deduct ₹',100000],['senior','60 or older with no business income','no',{options:[['no','No'],['yes','Yes']]}],['presumptive','Presumptive business income (44AD / 44ADA)','no',{options:[['no','No'],['yes','Yes']]}]],
      run:v=>{const r=TAXX.advanceTax(v);return {tiles:[[RS(r.net),'tax still due after TDS']],table:r.due.length?{title:'Instalments',head:['Pay by','Cumulative share','This instalment','Paid by then'],rows:r.due.map(([d,c,a,t])=>[d,Math.round(c*100)+'%',RS(a),RS(t)])}:null,note:r.note}}},
    {id:'grat',name:'Gratuity',sub:'Paid when you leave after five years of continuous service. Tax-free up to ₹20 lakh in your lifetime for private-sector employees; fully tax-free for government employees.',
      inputs:[['salary','Last monthly basic + DA ₹',80000],['years','Completed years of service',10],['months','Extra months',7],['covered','Employer covered by the Gratuity Act','yes',{options:[['yes','Yes (most employers with 10+ staff)'],['no','No']]}],['govt','Government employee','no',{options:[['no','No'],['yes','Yes']]}],['paid','Gratuity actually paid ₹ (0 = formula)',0],['prior','Tax-free gratuity received earlier ₹',0]],
      run:v=>{const r=TAXX.gratuity(v);return {tiles:[[RS(r.formula),'gratuity by the formula','up'],[RS(r.exempt),'tax-free'],[RS(r.taxable),'taxable at your slab','down']],note:`Formula: ${r.how}. The ₹20 lakh limit is for your whole working life across employers.`}}},
    {id:'save',name:'Tax-saving options',sub:'What counts under section 123 (old 80C, ₹1.5 lakh in total) and beyond, in the old regime. Only employer NPS also works in the new regime.',inputs:[],
      run:async()=>{const R=await ratesP(),r=n=>rateOf(R,n,null);const rows=[
        ['PPF',`${r('Public Provident Fund')??7.1}% now, set quarterly`,'15 years (partial from year 7)','Tax-free','Section 123'],
        ['ELSS mutual fund','Market-linked','3 years','12.5% on long-term gains above ₹1.25 L a year','Section 123'],
        ['EPF / voluntary PF','8.25% (latest declared)','Until you leave the job (rules apply)','Tax-free up to ₹2.5 L of your yearly contribution','Section 123'],
        ['Sukanya Samriddhi',`${r('Sukanya Samriddhi Yojana')??8.2}% now`,'Until the girl is 21 (partial at 18)','Tax-free','Section 123'],
        ['NSC',`${r('National Savings Certificate')??7.7}% now`,'5 years','Interest taxable at your slab','Section 123'],
        ['5-year tax-saving bank FD','Bank rate','5 years','Interest taxable at your slab','Section 123'],
        ['Life insurance premium','Depends on the policy','Policy term','Maturity tax-free only within the rules','Section 123'],
        ['Home-loan principal and stamp duty','–','–','–','Section 123'],
        ['Children\'s tuition fees (2 children)','–','–','–','Section 123'],
        ['Your own NPS (extra)','Market-linked','Until 60','Part withdrawn tax-free, annuity taxable','Extra ₹50,000 (80CCD(1B))'],
        ['Employer NPS','Market-linked','Until 60','Same as NPS','Up to 14% of basic + DA in the new regime, 10% in the old'],
        ['Health insurance','Cover, not return','1 year','–','₹25,000 / ₹50,000 + parents (80D)']];
        return {tiles:[['₹1,50,000','section 123 limit (old regime)'],['₹50,000','extra for your own NPS'],['14% of basic','employer NPS, both regimes']],table:{title:'Options compared',head:['Option','Return now','Lock-in','Tax on returns','Counts under'],rows},note:'Rates for government schemes are reset every quarter; EPF yearly. Choose for the investment itself, not only the deduction.'}}},
  ])}

// TOOLPAGE-END
// ---------- split, bonus and demerger: shares, cost and holding dates (Income-tax Act, 2025) ----------
// CORP-BEGIN
const CORP=(()=>{
// Rules used. Split or consolidation: cost follows the original shares, s. 90. Bonus: nil cost, s. 90, held from the allotment date, s. 2(101).
// Demerger: cost shared by net book value over net worth, s. 73, and the time the original shares were held counts, s. 2(101).
// Sales from a demat account: oldest first, s. 67. Held before 1 Feb 2018: 31 Jan 2018 price, s. 90(7). Bonus stripping: s. 175.
// The Act does not say when the holding period of split shares starts; the original purchase date is used, and the page says so.
const isDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d)),EPS=1e-7,floor=x=>Math.floor(x+EPS);
// the same day n months later, or the last day of that month
function addMonths(d,n){const [y,m,x]=d.split('-').map(Number),k=y*12+m-1+n,Y=Math.floor(k/12),M=k%12,last=new Date(Date.UTC(Y,M+1,0)).getUTCDate();return `${Y}-${String(M+1).padStart(2,'0')}-${String(Math.min(x,last)).padStart(2,'0')}`}
const nextDay=d=>new Date(Date.parse(d+'T00:00:00Z')+864e5).toISOString().slice(0,10);
// long-term needs more than 12 months (listed) or 24 months (unlisted): the first day a sale counts as long-term
const longFrom=(d,listed)=>nextDay(addMonths(d,listed?12:24));
// "1:2" or "10 : 2"
function ratio(t){const m=/^\s*(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)\s*$/.exec(String(t??''));return m&&+m[1]>0&&+m[2]>0?[+m[1],+m[2]]:null}
const total=L=>L.reduce((s,l)=>s+l.qty,0);
// a company cannot give part of a share: the part is taken off the newest shares, with its share of the cost
function trim(L){const t=total(L),part=t-floor(t);let left=part>EPS?part:0;const frac=left;let cost=0;for(let i=L.length-1;i>=0&&left>EPS;i--){const l=L[i],q=Math.min(left,l.qty),k=l.qty?q/l.qty:0;cost+=l.cost*k;l.cost-=l.cost*k;if(l.fmv!=null)l.fmv-=l.fmv*k;l.qty-=q;left-=q}
  return {lots:L.filter(l=>l.qty>EPS),frac,cost}}
// o: {qty, cost (total paid), buy, listed, fmv (31 Jan 2018 price of a share as it was then), events, sell, price, sellQty}
// events: {type:'split', from, to (face values), date} | {type:'bonus', a, b (a new for every b held), date, record} | {type:'demerger', a, b, keep (% of cost that stays), date}
function run(o){const err=e=>({error:e}),listed=o.listed!==false,ev=(o.events||[]).map((e,i)=>({...e,i})).sort((x,y)=>String(x.date).localeCompare(String(y.date))||x.i-y.i);
  if(!(o.qty>0)||Math.abs(o.qty-Math.round(o.qty))>EPS)return err('Enter a whole number of shares.');if(!(o.cost>=0))return err('Enter what you paid for the shares.');if(!isDay(o.buy))return err('Enter the date you bought the shares.');
  for(const e of ev){if(!isDay(e.date))return err('Enter the date of each event.');if(e.date<o.buy||(e.record&&e.record<o.buy))return err('An event is dated before you bought the shares. Only events after your purchase change your shares.');
    if(e.type==='split'?!(e.from>0&&e.to>0):!(e.a>0&&e.b>0))return err('Enter a ratio with both numbers above zero.');if(e.record&&e.date<e.record)return err('Bonus shares are allotted on or after the record date. Check the two dates.');
    if(e.type==='demerger'&&!(e.keep>=0&&e.keep<=100))return err('The share of cost that stays must be between 0 and 100%.')}
  const CUT='2018-01-31',useFmv=listed&&o.fmv>0&&o.buy<=CUT;let L=[{from:'bought',acq:o.buy,qty:o.qty,cost:+o.cost,fmv:null}],marked=false;const out=[],steps=[];
  const mark=()=>{if(!marked&&useFmv)L.forEach(l=>{if(l.acq<=CUT)l.fmv=l.qty*o.fmv});marked=true};
  for(const e of ev){if(e.date>CUT)mark();const before=total(L);let frac=0,fracCost=0;
    if(e.type==='split'){const k=e.from/e.to;const t=trim(L.map(l=>({...l,qty:l.qty*k})));L=t.lots;frac=t.frac;fracCost=t.cost}
    else if(e.type==='bonus'){const x=before*e.a/e.b,n=floor(x);frac=x-n>EPS?x-n:0;if(n>0)L=[...L,{from:'bonus',acq:e.date,record:e.record||e.date,qty:n,cost:0,fmv:null}]}
    else{const keep=e.keep/100,t=trim(L.map(l=>({from:l.from,acq:l.acq,qty:l.qty*e.a/e.b,cost:l.cost*(1-keep)})));frac=t.frac;fracCost=t.cost;
      out.push({date:e.date,lots:t.lots,qty:total(t.lots),cost:t.lots.reduce((s,l)=>s+l.cost,0)});
      // how the 31 Jan 2018 price is shared in a demerger is not confirmed, so it is dropped
      L=L.map(l=>({...l,cost:l.cost*keep,lostFmv:l.lostFmv||l.fmv!=null,fmv:null}))}
    if(!L.length)return err('This leaves you with less than one share. Check the ratio.');
    steps.push({type:e.type,date:e.date,before,after:total(L),frac,fracCost,cost:L.reduce((s,l)=>s+l.cost,0)})}
  mark();const dress=l=>({...l,per:l.cost/l.qty,longFrom:longFrom(l.acq,listed)});L=L.map(dress);out.forEach(x=>{x.lots=x.lots.map(dress)});
  const r={lots:L,qty:total(L),cost:L.reduce((s,l)=>s+l.cost,0),out,steps,usedFmv:useFmv&&L.some(l=>l.fmv!=null),lostFmv:L.some(l=>l.lostFmv),sale:null};
  if(o.price>0){if(!isDay(o.sell))return err('Enter the date you sell.');if(o.sell<o.buy||ev.some(e=>e.date>o.sell))return err('The sale is dated before your purchase or before one of the events. Leave out events that came after the sale.');
    const want=o.sellQty>0?o.sellQty:r.qty;if(want>r.qty+EPS)return err(`You would have ${r.qty.toLocaleString('en-IN')} shares, so you cannot sell ${want.toLocaleString('en-IN')}.`);
    let left=want;const parts=[];for(const l of L.slice().sort((a,b)=>a.acq.localeCompare(b.acq))){const q=Math.min(left,l.qty);if(q<=EPS)continue;left-=q;
      const per=l.fmv!=null?Math.max(l.per,Math.min(l.fmv/l.qty,o.price)):l.per;parts.push({lot:l,from:l.from,acq:l.acq,qty:q,per,gain:q*(o.price-per),long:o.sell>=l.longFrom})}
    // bonus stripping: bought within 3 months before the record date, sold within 9 months after it at a loss, bonus shares still held
    let strip=null;for(const b of L.filter(l=>l.from==='bonus')){const x=parts.find(p=>p.from==='bought'),sold=parts.filter(p=>p.lot===b).reduce((s,p)=>s+p.qty,0),held=b.qty-sold;
      if(x&&x.gain<-EPS&&held>EPS&&o.buy>=addMonths(b.record,-3)&&o.buy<=b.record&&o.sell<=addMonths(b.record,9)){strip={loss:-x.gain,held,per:-x.gain/held};x.ignored=true;break}}
    const add=long=>parts.filter(p=>p.long===long&&!p.ignored).reduce((s,p)=>s+p.gain,0);
    r.sale={parts,qty:want,st:add(false),lt:add(true),strip}}
  return r}
return {run,ratio,addMonths,longFrom};
})();
// CORP-END
// TOOLPAGE-BEGIN
function corpView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · tax year 2026-27</div><h1>Split, bonus and demerger calculator</h1><p class="sub" style="max-width:90ch">Your new number of shares, the cost per share for tax, and the date each share counts as held from. For shares of Indian companies held as an investment. Everything runs in this browser.</p></header>`;
  const today=new Date().toISOString().slice(0,10),R2=x=>'₹'+Number(x).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}),Q=x=>Number(x).toLocaleString('en-IN',{maximumFractionDigits:2});
  const D=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}),FROM={bought:'Bought',bonus:'Bonus'};
  const own=[['qty','Shares you bought',100],['cost','Total paid, with brokerage ₹',50000],['buy','Bought on',"2024-06-10",{type:'date'}]],kind=['kind','The shares are','listed',{options:[['listed','Listed on NSE or BSE'],['unlisted','Not listed']]}];
  const sale=[['price','Sale price of one share ₹',0,{hint:'0 if you have not sold'}],['sell','Sold on',today,{type:'date'}],['sellQty','Shares sold',0,{hint:'0 means all of them'}]];
  const fmv=['fmv','Highest price on 31 Jan 2018 ₹',0,{hint:'only if bought before Feb 2018; price of one share as it was then'}];
  const base=v=>({qty:v.qty,cost:v.cost,buy:v.buy,listed:v.kind!=='unlisted',fmv:v.fmv,price:v.price,sell:v.sell,sellQty:v.sellQty});
  const go2=o=>{const r=CORP.run(o);if(r.error)throw new Error(r.error);return r};
  const months=v=>v.kind==='unlisted'?24:12;
  const lotRows=(L,name)=>L.map(l=>[(name?esc(name)+' · ':'')+FROM[l.from],Q(l.qty),R2(l.per),RS(l.cost),D(l.acq),D(l.longFrom)]);
  const lotHead=['Shares','Number','Cost per share for tax','Total cost','Held from','Long-term if sold from'];
  const soldTiles=r=>r.sale?[[RS(r.sale.st),`short-term ${r.sale.st<0?'loss':'gain'}`,r.sale.st<0?'down':'up'],[RS(r.sale.lt),`long-term ${r.sale.lt<0?'loss':'gain'}`,r.sale.lt<0?'down':'up']]:[];
  const table=r=>r.sale?{title:'The sale, oldest shares first',head:['Shares sold','Number','Cost per share for tax','Held from','Gain','Counts as'],rows:r.sale.parts.map(p=>[FROM[p.from],Q(p.qty),R2(p.per),D(p.acq),RS(p.gain),p.ignored?'Loss not allowed':p.long?'Long-term':'Short-term'])}:{title:'Your shares now',head:lotHead,rows:lotRows(r.lots)};
  const notes=(r,v)=>{const n=[];
    r.steps.filter(s=>s.frac).forEach(s=>n.push(`The ratio leaves ${num(s.frac,2)} of a ${s.type==='demerger'?'new-company ':''}share. Companies normally sell such parts and pay you cash, which is taxed separately${s.fracCost>0?`; ${R2(s.fracCost)} of your cost belongs to it`:''}.`));
    if(r.sale){n.push('Shares in a demat account count as sold oldest first, account by account.');
      if(r.sale.strip)n.push(`<b>Bonus stripping:</b> you bought within 3 months before the record date and sold at a loss within 9 months after it, while keeping bonus shares. The loss of ${RS(r.sale.strip.loss)} cannot be used. It becomes the cost of the ${Q(r.sale.strip.held)} bonus shares you still hold, ${R2(r.sale.strip.per)} each.`);
      n.push('To see the tax, enter each gain in the <a href="#/taxtools?t=cg">capital gains calculator</a>.')}
    if(r.usedFmv)n.push(r.sale?'For shares held before 1 February 2018, the cost is the higher of what you paid and the 31 January 2018 price, but that price counts only up to your sale price.':'Shares held before 1 February 2018 can use the 31 January 2018 price as cost. It depends on the sale price, so enter one to see it.');
    if(r.lostFmv)n.push('The 31 January 2018 price is not used after a demerger, because we could not confirm how it is shared between the two companies. Your real cost for tax may be higher.');
    if(v.buy<'2001-04-01')n.push('Shares bought before 1 April 2001 have further cost options that are not covered here.');
    else if(v.buy<='2018-01-31'&&v.kind!=='unlisted'&&!(v.fmv>0)&&'fmv' in v)n.push('You bought before February 2018. Enter the highest price on 31 January 2018, because your cost for tax may be higher than what you paid.');
    n.push(`${v.kind==='unlisted'?'Unlisted':'Listed'} shares are long-term after more than ${months(v)} months. Check the result with a tax adviser before you file.`);return n.join(' ')};
  const SPLITNOTE='A split spreads the same cost over more shares. The tax law does not say in words when the holding period of split shares starts. This uses your original purchase date, which is the common practice; if you sell soon after a split, ask your tax adviser.';
  const kinds=[['none','Nothing'],['split','Split (old : new face value)'],['bonus','Bonus (new : held)'],['demerger','Demerger (new : held)']];
  calcPage('corp',head,[
    {id:'bonus',name:'Bonus',sub:'A 1:2 bonus gives 1 new share for every 2 you hold. For tax, the bonus shares cost nothing and your original shares keep their full cost.',
      inputs:[...own,['a','Bonus shares given',1],['b','For every … shares held',1],['record','Record date','2026-05-15',{type:'date'}],['date','Bonus shares allotted on','2026-05-18',{type:'date',hint:'usually the next working day'}],kind,fmv,...sale],
      run:v=>{const r=go2({...base(v),events:[{type:'bonus',a:v.a,b:v.b,date:v.date,record:v.record}]}),got=r.qty-v.qty;
        return {tiles:[[Q(r.qty),`shares now (${Q(got)} bonus)`],[R2(v.cost/v.qty),'tax cost of each original share'],['₹0','tax cost of each bonus share'],[R2(v.cost/r.qty),'average for your own tracking, not for tax'],...soldTiles(r)],table:table(r),
          note:`Bonus shares are held from the day they are allotted, not from the day you bought the original shares. ${notes(r,v)}`}}},
    {id:'split',name:'Split',sub:'A split cuts the face value: ₹10 to ₹2 turns 1 share into 5. For a consolidation (reverse split), enter the smaller face value first.',
      inputs:[...own,['from','Old face value ₹',10],['to','New face value ₹',2],['date','Date of the split','2026-05-15',{type:'date'}],kind,fmv,...sale],
      run:v=>{const r=go2({...base(v),events:[{type:'split',from:v.from,to:v.to,date:v.date}]});
        return {tiles:[[Q(r.qty),`shares now (you had ${Q(v.qty)})`],[R2(r.cost/r.qty),'cost of each share now'],[R2(v.cost/v.qty),'cost of each share before'],...soldTiles(r)],table:table(r),note:`${SPLITNOTE} ${notes(r,v)}`}}},
    {id:'demerger',name:'Demerger',sub:'One business becomes a separate company and you get its shares. Your old cost is shared between the two companies, using the percentage the company publishes.',
      inputs:[...own,['a','New-company shares given',1],['b','For every … shares held',1],['keep','Cost that stays with the original company %',80,{hint:"from the company's notice on cost of acquisition"}],['date','Record date of the demerger','2026-05-15',{type:'date'}],kind],
      run:v=>{const r=go2({...base(v),price:0,events:[{type:'demerger',a:v.a,b:v.b,keep:v.keep,date:v.date}]}),n=r.out[0],N=n.lots[0];
        return {tiles:[[Q(r.qty),'original company shares'],[R2(r.cost/r.qty),'cost of each now'],[Q(n.qty),'new company shares'],[N?R2(N.per):'–','cost of each']],table:{title:'Your shares now',head:lotHead,rows:[...lotRows(r.lots,'Original'),...lotRows(n.lots,'New')]},
          note:`The percentage is the net book value of the business moved out, divided by the company's net worth before the demerger. It is not based on share prices, so look for the notice on the NSE or BSE website or the company's own. The time you held the original shares also counts for the new ones. This holds only for a demerger that meets the conditions in the Income-tax Act. The new shares can be unlisted for a few weeks, and a sale in that time may follow the unlisted rules. ${notes(r,v)}`}}},
    {id:'many',name:'Several in a row',sub:'For shares held through more than one event. Enter each ratio as two numbers, such as 10:2 for a split from ₹10 to ₹2 face value, or 1:1 for a bonus. The order comes from the dates.',
      inputs:[['qty','Shares you bought',100],['cost','Total paid, with brokerage ₹',50000],['buy','Bought on','2019-06-10',{type:'date'}],kind,
        ...[['split','10:2','2021-07-15'],['bonus','1:1','2024-09-20'],['demerger','1:1','2026-05-15'],['none','1:1',today]].flatMap(([t,x,d],i)=>[[`t${i}`,`Event ${i+1}`,t,{options:kinds}],[`r${i}`,`Event ${i+1}: ratio`,x,{type:'text'}],[`d${i}`,`Event ${i+1}: date`,d,{type:'date',hint:'allotment date for a bonus'}],[`k${i}`,`Event ${i+1}: cost that stays %`,80,{hint:'demerger only'}]]),fmv,...sale],
      run:v=>{const ev=[];for(let i=0;i<4;i++){const t=v['t'+i];if(t==='none')continue;const x=CORP.ratio(v['r'+i]);if(!x)throw new Error(`Event ${i+1}: enter the ratio as two numbers, such as 1:2.`);
          ev.push(t==='split'?{type:t,from:x[0],to:x[1],date:v['d'+i]}:{type:t,a:x[0],b:x[1],keep:v['k'+i],date:v['d'+i]})}
        const r=go2({...base(v),events:ev}),t=table(r);if(!r.sale)r.out.forEach((x,i)=>t.rows.push(...lotRows(x.lots,r.out.length>1?`New company ${i+1}`:'New company')));
        return {tiles:[[Q(r.qty),`shares now (you bought ${Q(v.qty)})`],[RS(r.cost),'their total cost for tax'],...r.out.map((x,i)=>[Q(x.qty),`shares of new company${r.out.length>1?' '+(i+1):''}, cost ${RS(x.cost)}`]),...soldTiles(r)],table:t,
          note:`${ev.some(e=>e.type==='split')?SPLITNOTE+' ':''}${ev.some(e=>e.type==='bonus')?'Bonus shares cost nothing for tax and are held from their allotment date. ':''}${r.out.length?`Later events are applied to the original company only${r.sale?', and so is the sale':''}. `:''}${notes(r,v)}`}}},
  ])}

// TOOLPAGE-END
// installable app: the browser offers an install prompt; the button appears only then
let _bip=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();_bip=e;const b=$('#instbtn');if(b)b.hidden=false});
function installApp(){if(!_bip)return;_bip.prompt();_bip.userChoice.finally(()=>{_bip=null;const b=$('#instbtn');if(b)b.hidden=true})}
if(!PD_MOVING&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
if(STATIC){document.body.classList.add('static');const b=$('#demo');b.hidden=false;
  if(!b.querySelector('[data-utc]'))b.innerHTML=`<span class="dlong"><b>ZOSH</b> · market data refreshed after every close (last ${esc(whenLocal(STATIC.generated))}, ${STATIC.stocks} stocks & funds). <b>Your data stays with you:</b> no sign-up, and anything you enter is kept only in this browser. A learning project, not investment advice.</span><span class="dshort"><b>Updated ${esc(whenLocal(STATIC.generated))}</b> · private, no sign-up · not advice</span>`;
  for(let i=TOUR.length-1;i>=0;i--)if(TOUR[i].desk)TOUR.splice(i,1)}
if(!PD_MOVING)Promise.all([refreshStatus(),loadSettings()]).then(()=>{if(!location.hash)go(HOME());else route();if(ST.job.running)watchJob();alertsRun();
  let seen=false;try{seen=localStorage.getItem('pd_tour_done')==='1'}catch(e){}const at=location.hash.replace(/^#\/?/,'');if(!STATIC&&!seen&&(!at||at==='today'))tourWhenDrawn()});

