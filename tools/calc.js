// Draws one working calculator on its own search page (tools/<name>.html). The sums and the boxes come from
// index.html: toolcalc.py copies its marked blocks in here, so a page and the app can never disagree.
// What is typed is saved in this browser under the same names the app uses, so the app opens with the same numbers.
(()=>{
const RATES={"/api/rates": {"rows": [{"name": "RBI Floating Rate Savings Bond", "rate": 8.05}, {"name": "Senior Citizens Savings Scheme", "rate": 8.2}, {"name": "Sukanya Samriddhi Yojana", "rate": 8.2}, {"name": "National Savings Certificate", "rate": 7.7}, {"name": "Kisan Vikas Patra", "rate": 7.5}, {"name": "Post Office Monthly Income Scheme", "rate": 7.4}, {"name": "Post Office Time Deposit 5 yr", "rate": 7.5}, {"name": "Public Provident Fund", "rate": 7.1}, {"name": "Post Office Time Deposit 1 yr", "rate": 6.9}, {"name": "10-year G-sec (yield)", "rate": 6.91}, {"name": "364-day T-bill (cut-off)", "rate": 5.8}, {"name": "182-day T-bill (cut-off)", "rate": 5.62}, {"name": "91-day T-bill (cut-off)", "rate": 5.26}, {"name": "RBI repo rate", "rate": 6.0}, {"name": "SBI FD 2–3 yr", "rate": 6.4}, {"name": "SBI FD 1–2 yr", "rate": 6.25}, {"name": "SBI FD 5–10 yr", "rate": 6.05}, {"name": "ICICI / Axis FD 5 yr", "rate": 6.5}, {"name": "HDFC Bank FD 5 yr", "rate": 6.4}, {"name": "Suryoday Small Finance Bank FD 5 yr", "rate": 8.25}, {"name": "Jana Small Finance Bank FD 5 yr", "rate": 7.77}]}, "/api/assets": {"rates": {"epf": {"2012": 8.5, "2013": 8.75, "2014": 8.75, "2015": 8.8, "2016": 8.65, "2017": 8.55, "2018": 8.65, "2019": 8.5, "2020": 8.5, "2021": 8.1, "2022": 8.15, "2023": 8.25, "2024": 8.25, "2025": 8.25, "2026": 8.25}}}};
const api=p=>RATES&&RATES[p]?Promise.resolve(RATES[p]):Promise.reject(new Error('not here'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(v,d=1,sign=true)=>v==null?'–':(sign&&v>0?'+':'')+(v*100).toFixed(d)+'%';
const cls=v=>v==null?'':v>0?'up':v<0?'down':'';
const num=(v,d=2)=>v==null?'–':Number(v).toLocaleString('en-IN',{maximumFractionDigits:d,minimumFractionDigits:d});

const TAX=(()=>{
const YEAR='2026-27',METRO_50=['Delhi','Mumbai','Kolkata','Chennai','Bengaluru','Hyderabad','Pune','Ahmedabad'];
const INF=Infinity,NEW=[[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[INF,.30]];
const oldSlabs=age=>{const first=age==='80+'?500000:age==='60-80'?300000:250000;const o=[[first,0]];if(first<500000)o.push([500000,.05]);return o.concat([[1000000,.20],[INF,.30]])};
const slabTax=(inc,S)=>{let t=0,lo=0;for(const [hi,r] of S){if(inc>lo)t+=(Math.min(inc,hi)-lo)*r;lo=hi}return t};
const round10=x=>x>=0?Math.floor(x/10+0.5)*10:-round10(-x);
const GAINS=['lt_eq','lt','prop','st_eq'],CG=['st','st_eq','lt','prop','lt_eq'],LT_FREE=125000,sumG=g=>GAINS.reduce((a,k)=>a+g[k],0);
const cutG=(g,k,x)=>{g[k]-=x;if(k==='prop'&&g.indexed!=null)g.indexed=Math.max(0,g.indexed-x)};
function specialTax(normal,g,S){let gap=Math.max(0,S[0][0]-normal);const left={};
  for(const k of ['st_eq','lt','prop','lt_eq']){const u=Math.min(g[k],gap);gap-=u;left[k]=g[k]-u}
  let prop=.125*left.prop;if(g.indexed!=null)prop=Math.min(prop,.20*Math.max(0,g.indexed-(g.prop-left.prop)));
  const eq=.125*Math.max(0,left.lt_eq-LT_FREE);return [.20*left.st_eq+.125*left.lt+prop+eq,eq]}
function surcharge(normal,g,tax,special,S,regime){const all=normal+sumG(g);let steps=[[50000000,.37,normal],[20000000,.25,normal],[10000000,.15,all],[5000000,.10,all]];if(regime==='new')steps=steps.slice(1);
  for(const [th,r,inc] of steps)if(inc>th){const sc=(tax-special)*r+special*Math.min(r,.15),over=inc-th,n2=Math.max(0,normal-over),g2={...g};let cut=over-(normal-n2);
    for(const k of GAINS){const x=Math.min(g2[k],cut);cutG(g2,k,x);cut-=x}
    const sp=specialTax(n2,g2,S)[0];let below=slabTax(n2,S)+sp;below+=surcharge(n2,g2,below,sp,S,regime);return Math.max(0,Math.min(sc,below+over-tax))}
  return 0}
function setOff(g0,lt,st,order){const g={...g0},run=(loss,L)=>{for(const k of L){const x=Math.min(g[k],loss);cutG(g,k,x);loss-=x}return loss};
  lt=run(lt,order.filter(k=>k!=='st'&&k!=='st_eq'));st=run(st,order);return [g,{lt,st}]}
const perms=L=>L.length?L.flatMap((x,i)=>perms([...L.slice(0,i),...L.slice(i+1)]).map(p=>[x,...p])):[[]];
const n=(d,k)=>{const v=+d[k];return isFinite(v)&&v>0?v:0};
function compute(inp,regime){const g=Object.fromEntries(CG.map(k=>[k,n(inp,'cg_'+k)])),lt=n(inp,'cg_loss_lt'),st=n(inp,'cg_loss_st');
  g.indexed=inp.cg_indexed==null||inp.cg_indexed===''?null:n(inp,'cg_indexed');
  if(!(lt||st))return compute1(inp,regime,g,{lt:0,st:0});
  let best=null;for(const o of perms(CG.filter(k=>g[k]))){const r=compute1(inp,regime,...setOff(g,lt,st,o));if(!best||r.tax<best.tax)best=r}return best}
function compute1(inp,regime,cg,lossLeft){const age=inp.age||'<60',senior=age==='60-80'||age==='80+',old=regime==='old',lines=[];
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
  cg={...cg};if(CG.some(k=>n(inp,'cg_'+k)))lines.push(['Capital gains taxed at slab rates',cg.st],['Capital gains taxed at special rates',sumG(cg)]);
  let gti=salary+hp+other+cg.st;if(gti<0){for(const k of ['st_eq','prop','lt','lt_eq']){const x=Math.min(cg[k],-gti);cutG(cg,k,x);gti+=x}gti=0}
  const gains=sumG(cg);lines.push(['Gross total income',gti+gains]);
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
  const income=round10(gti-totDed+gains),normal=Math.max(0,income-gains),S=old?oldSlabs(age):NEW,tax=slabTax(normal,S),[special,eq]=specialTax(normal,cg,S);let rebate=0;
  if(old&&income<=500000)rebate=Math.min(tax+special-eq,12500);else if(!old)rebate=income<=1200000?Math.min(tax,60000):Math.min(tax,Math.max(0,tax+special-(income-1200000)));
  const after=tax+special-rebate,sc=after?surcharge(normal,cg,after,special,S,regime):0,cess=.04*(after+sc),total=round10(after+sc+cess);
  return {regime,total_income:income,slab_tax:tax,special_tax:special,gains:gains+cg.st,loss_left:lossLeft,rebate,surcharge:sc,cess,tax:total,lines,deductions:totDed,hra_exempt:hraEx,marginal_rate:marginal(normal,S)}}
function marginal(inc,S){for(const [hi,r] of S)if(inc<=hi)return r;return S[S.length-1][1]}
function compare(inp){const nw=compute(inp,'new'),od=compute(inp,'old');return {new:nw,old:od,better:nw.tax<=od.tax?'new':'old',saving:Math.abs(nw.tax-od.tax),tax_year:YEAR}}
return {compute,compare,YEAR,METRO_50};
})();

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
function optimize(R,w,names,per=252){if(R.length<2||R[0].length<=60)return null;
  const {S,delta}=lw(R),n=S.length,wm=minVar(S),q=x=>{let s=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++)s+=x[i]*S[i][j]*x[j];return s};
  const vol=x=>Math.sqrt(Math.max(q(x),0)*per),pv=q(w),Sw=S.map(r=>r.reduce((a,v,j)=>a+v*w[j],0));
  const d=S.map((r,i)=>Math.sqrt(r[i])),lam=eig(S.map((r,i)=>r.map((v,j)=>v/(d[i]*d[j])))).map(v=>Math.max(v,0)),tot=lam.reduce((a,v)=>a+v,0);
  return {shrinkage:delta,vol_now:vol(w),vol_minvar:vol(wm),pc1_share:Math.max(...lam)/tot,effective_n_minvar:1/wm.reduce((a,v)=>a+v*v,0),
    weights:names.map((nm,i)=>({display:nm,now:w[i],minvar:wm[i],risk_share:pv?w[i]*Sw[i]/pv:w[i]}))}}
return {ncdf,d12,call,put,greeks,iv,kelly,lw,minVar,eig,optimize};
})();

const INR=v=>{if(v==null)return '–';const r=Math.round(v);return (r<0?'-':'')+'₹'+Math.abs(r).toLocaleString('en-IN')};
const LAKH=v=>{if(v==null)return '–';const a=Math.abs(v),s=v<0?'-':'';return a>=1e7?s+'₹'+(a/1e7).toFixed(2)+' Cr':a>=1e5?s+'₹'+(a/1e5).toFixed(2)+' L':INR(v)};

const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

const mtDate=s=>s?new Date(s+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'–';

const RS2=v=>v==null||!isFinite(v)?'–':(v<0?'-':'')+'₹'+num(Math.abs(v),2);
const RS=v=>v==null||!isFinite(v)?'–':(v<0?'-':'')+'₹'+Math.round(Math.abs(v)).toLocaleString('en-IN');

const MOREX=(()=>{
const emiOf=(P,ra,n)=>{const i=ra/1200;return i?P*i*(1+i)**n/((1+i)**n-1):P/n};
function monthlyIrr(net,pay,n){let lo=0,hi=1;const pv=r=>r?pay*(1-(1+r)**-n)/r:pay*n;for(let k=0;k<200;k++){const m=(lo+hi)/2;if(pv(m)>net)lo=m;else hi=m}return (lo+hi)/2}
function personalLoan(o){const P=+o.p,n=Math.round(+o.y*12),fee=P*(+o.fee||0)/100*(1+.18);
  const emi=o.kind==='flat'?(P+P*(+o.r)/100*(+o.y))/n:emiOf(P,+o.r,n);const mi=monthlyIrr(P-fee,emi,n);
  return {emi,fee,interest:emi*n-P,total:emi*n+fee,apr:((1+mi)**12-1)*100,nominal:mi*1200}}
function card(o){let b=+o.balance;const r=(+o.rate/100)*(o.gst==='yes'?1.18:1);let m=0,paid=0,int=0;
  while(b>0.5&&m<600){const it=b*r;int+=it;b+=it;const pay=o.mode==='fixed'?Math.min(b,+o.pay):Math.min(b,Math.max(b*(+o.minpct)/100,+o.minfloor||0));if(pay<=it&&pay<b)return {months:Infinity,interest:int,paid};b-=pay;paid+=pay;m++}
  return {months:m,interest:int,paid,slow:b>0.5}}
const cagr=(a,b,y)=>a>0&&b>0&&y>0?(b/a)**(1/y)-1:null;
function cover(o){const real=((1+(+o.ret)/100)/(1+(+o.infl)/100))-1,yrs=+o.years,E=(+o.expense)*12;
  const pv=Math.abs(real)<1e-9?E*yrs:E*(1-(1+real)**-yrs)/real*(1+real);
  const need=pv+(+o.loans)+(+o.goals)-(+o.savings)-(+o.existing);return {pv,need:Math.max(0,need)}}
return {personalLoan,card,cagr,cover,monthlyIrr};
})();

const MORE_LOANS=[
  {id:'apr',name:'Personal loan true cost',sub:'The real yearly cost once the processing fee (plus 18% GST on it) is counted. Some lenders quote a "flat" rate, which costs nearly twice the same reducing rate.',
    inputs:[['p','Loan amount ₹',500000],['r','Interest rate % a year',12],['kind','Rate type','reducing',{options:[['reducing','Reducing balance (most bank loans)'],['flat','Flat rate']]}],['y','Years',3],['fee','Processing fee %',2]],
    run:v=>{calcOk(v,{amt:'p',pos:'r fee',yrs:'y'});if(v.fee>50)throw new Error('Enter a processing fee of 50% or less.');const r=MOREX.personalLoan(v);return {tiles:[[RS(r.emi),'EMI a month'],[num(r.apr,2)+'%','true yearly cost (APR)','down'],[RS(r.interest+r.fee),'interest + fee'],[RS(r.fee),'fee with GST']],note:'APR is the yearly rate that makes the money you actually receive (loan minus fee) equal to the EMIs you pay. Compare loans on APR, not on the quoted rate.'}}},
  {id:'card',name:'Credit card debt',sub:'How long a card balance takes to clear. Cards charge about 3 to 4% a month (42 to 48% a year), plus 18% GST on that interest.',
    inputs:[['balance','Balance ₹',100000],['rate','Interest % a month',3.75],['gst','GST on interest','yes',{options:[['yes','Yes (18%)'],['no','No']]}],['mode','You pay','min',{options:[['min','Only the minimum due'],['fixed','A fixed amount']]}],['minpct','Minimum due % of balance',5],['minfloor','Minimum due at least ₹',200],['pay','Fixed payment a month ₹',10000]],
    run:v=>{calcOk(v,{amt:'balance minfloor pay',pos:'rate minpct'});const r=MOREX.card(v);return {tiles:[[r.months===Infinity?'never':r.slow?'more than 50 years':yrsTxt(r.months),'until it is cleared',r.months===Infinity||r.slow?'down':''],[RS(r.interest),'interest and GST paid','down']],note:r.months===Infinity?'This payment does not even cover the monthly interest, so the balance keeps growing.':'Paying only the minimum keeps you in debt for years. Moving the balance to a personal loan at a lower APR usually saves a lot.'}}},
];
const MORE_PLAN=[
  {id:'cagr',name:'CAGR',sub:'The steady yearly growth rate between two values, and how long money takes to double.',inputs:[['a','Starting value ₹',100000],['b','Ending value ₹',250000],['y','Years',7],['r','For doubling: return % a year',12]],
    run:v=>{const g=MOREX.cagr(+v.a,+v.b,+v.y);if(g==null)throw new Error('Values and years must be above zero.');return {tiles:[[num(g*100,2)+'%','CAGR a year','up'],[v.r>0?num(Math.log(2)/Math.log(1+v.r/100),1)+' years':'never',`to double at ${v.r}% a year`]],note:'The rule of 72 gives about the same: 72 divided by the yearly return.'}}},
  {id:'emerg',name:'Emergency fund',sub:'Money kept safe and easy to reach (savings account, sweep FD or a liquid fund) for job loss or emergencies.',inputs:[['e','Essential monthly expenses ₹ (rent, EMIs, food, insurance)',50000],['m','Months to cover',6,{options:[[3,'3 months'],[6,'6 months'],[9,'9 months'],[12,'12 months']]}],['have','Kept aside already ₹',100000]],
    run:v=>{calcOk(v,{amt:'e have'});const t=v.e*v.m;return {tiles:[[RS(t),'target'],[RS(Math.max(0,t-v.have)),'still to set aside',t>v.have?'down':'up']],note:'Six months is a common target; keep more if your income is irregular or you support others.'}}},
];
const MORE_RETIRE=[
  {id:'cover',name:'Life cover needed',sub:'A rough guide to term insurance: enough to replace your family\'s expenses for the years they would need it, clear your loans and fund big goals, minus what you already have.',
    inputs:[['expense','Family expenses a month ₹',50000],['years','Years the family would need support',20],['infl','Inflation %',6],['ret','Return on the payout %',7],['loans','Loans outstanding ₹',3000000],['goals','Big goals still to fund (education etc.) ₹',2000000],['savings','Savings and investments ₹',1500000],['existing','Life cover you already have ₹',0]],
    run:v=>{calcOk(v,{amt:'expense loans goals savings existing',yrs:'years',rate:'infl ret'});const r=MOREX.cover(v);return {tiles:[[RS(r.need),'more cover needed','up'],[RS(r.pv),'to replace expenses']],note:'Term insurance is the cheapest way to buy this cover. Premiums count under section 123 in the old regime. Revisit when income, loans or family change.'}}},
];
const MORE_SALARY=[
  {id:'rent',name:'Rent receipts',sub:'Printable monthly rent receipts for your HRA claim. If rent is over ₹1 lakh a year, the landlord\'s PAN is needed. Made in this browser; nothing is sent anywhere.',
    inputs:[['tenant','Your name','',{type:'text'}],['landlord','Landlord\'s name','',{type:'text'}],['pan','Landlord\'s PAN','',{type:'text'}],['addr','Address of the rented home','',{type:'text'}],['rent','Monthly rent ₹',25000],['from','First month','2026-04',{type:'month'}],['to','Last month','2027-03',{type:'month'}]],
    run:v=>{const [y0,m0]=String(v.from||'').split('-').map(Number),[y1,m1]=String(v.to||'').split('-').map(Number);if(!y0||!y1)throw new Error('Choose the first and last month.');
      const span=(y1-y0)*12+m1-m0+1;if(span<1)throw new Error('The last month is before the first month.');if(span>36)throw new Error('Choose 36 months or fewer at a time.');
      const rows=[];for(let y=y0,m=m0;(y<y1||(y===y1&&m<=m1))&&rows.length<span;m===12?(y++,m=1):m++){const mon=new Date(Date.UTC(y,m-1,1)).toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'});
        rows.push([`Receipt ${rows.length+1}`,`Received ${RS(v.rent)} from <b>${esc(v.tenant||'(tenant)')}</b> as rent for ${esc(v.addr||'(address)')} for ${mon}.<br>Landlord: <b>${esc(v.landlord||'(landlord)')}</b>${v.pan?` · PAN ${esc(String(v.pan).toUpperCase())}`:''} · Signature: ____________`])}
      return {tiles:[[RS(v.rent*rows.length),`rent for ${rows.length} months`],['<a href="javascript:window.print()">Print</a>','print or save as PDF']],table:{title:'Receipts',open:true,head:['#','Receipt'],rows},note:'Pay rent by bank transfer where you can; it is the best proof. The landlord must declare the rent as income.'}}},
];

const CALCX=(()=>{
const sipFV=(P,ra,n)=>{const i=ra/1200;return i?P*((1+i)**n-1)/i*(1+i):P*n};          // invested at the start of each month
const sipFor=(target,ra,n)=>{const f=sipFV(1,ra,n);return f?target/f:0};
const emi=(P,ra,n)=>{const i=ra/1200;return i?P*i*(1+i)**n/((1+i)**n-1):P/n};
function stepUp(P,step,ra,years){const i=ra/1200,n=Math.round(years*12);let bal=0,inv=0,p=P;const rows=[];for(let y=1;y<=Math.ceil(n/12);y++){for(let k=0;k<Math.min(12,n-12*(y-1));k++){bal=(bal+p)*(1+i);inv+=p}rows.push([Math.min(y,years),inv,bal]);p*=1+step/100}return {value:bal,invested:inv,rows}}
function fd(P,ra,years,slab){const q=(1+ra/400)**4-1;let pre=P,post=P,tax=0;const rows=[];for(let y=1;y<=Math.ceil(years);y++){const f=Math.min(1,years-(y-1));const g=(1+q)**f-1;
  const ip=pre*g;pre+=ip;const ipo=post*g,t=ipo*slab/100;post+=ipo-t;tax+=t;rows.push([Math.min(y,years),pre,post])}return {maturity:pre,afterTax:post,tax,rows}}
function rd(R,ra,months){let m=0;for(let j=1;j<=months;j++)m+=R*(1+ra/400)**(j/3);return {maturity:m,invested:R*months}}
function ppf(D,ra,years){let b=0;const rows=[];for(let y=1;y<=years;y++){b=(b+D)*(1+ra/100);rows.push([y,D*y,b])}return {maturity:b,invested:D*years,rows}}
function ssy(D,ra){let b=0;const rows=[];for(let y=1;y<=21;y++){if(y<=15)b+=D;b*=1+ra/100;rows.push([y,D*Math.min(y,15),b])}return {maturity:b,invested:D*15,rows}}
const EPS_WAGE=25000;      // EPF wage ceiling a month since 17 September 2026 (S.O. 5109(E)); it was 15,000
function epf(basic,growth,ra,years,start){let b=start,B=basic,inv=0;const rows=[],n=Math.round(years*12);for(let y=1;y<=Math.ceil(n/12);y++){let int=0;
  const eps=B<=EPS_WAGE?.0833*B:2083,c=.12*B+(.12*B-eps),K=Math.min(12,n-12*(y-1));for(let k=0;k<K;k++){b+=c;inv+=c;int+=b*ra/1200}b+=int;rows.push([Math.min(y,years),inv+start,b]);B*=1+growth/100}return {corpus:b,contributed:inv,rows}}
function nps(P,step,ra,years,annuityPct,annuityRate){const s=stepUp(P,step,ra,years);const ann=s.value*annuityPct/100;
  return {corpus:s.value,invested:s.invested,lumpsum:s.value-ann,annuity:ann,pension:ann*annuityRate/1200,rows:s.rows}}
function retirement(o){const {age,retire,life,expense,inflation,pre,post,saved}=o,yr=retire-age,L=life-retire;
  const A=expense*12*(1+inflation/100)**yr,r=post/100,f=inflation/100;
  const corpus=Math.abs(r-f)<1e-9?A*L:A*(1-((1+f)/(1+r))**L)/(r-f)*(1+r);
  const grown=saved*(1+pre/100)**yr,need=Math.max(0,corpus-grown);
  return {yearlyAtRetirement:A,corpus,grown,need,sip:sipFor(need,pre,Math.round(yr*12))}}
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
// A new rate on what is still owed. up: the EMI changes and the loan ends on the same day. same: the EMI stays and the months change;
// the last EMI is a smaller one. never: the old EMI does not pay more than the first month's interest at the new rate.
function rateChange(P,r0,r1,years){const n=Math.round(years*12),E=emi(P,r0,n),E1=emi(P,r1,n),i=r1/1200,base=E*n-P,first=P*i,up={emi:E1,months:n,interest:E1*n-P};
  if(first>=E*(1-1e-9))return {n,emi:E,base,up,first,never:true};
  const m=r1===r0?n:Math.max(1,Math.ceil((i?-Math.log(1-first/E)/Math.log(1+i):P/E)-1e-6)),g=(1+i)**(m-1),before=i?P*g-E*(g-1)/i:P-E*(m-1);
  return {n,emi:E,base,up,first,never:false,same:{emi:E,months:m,interest:E*(m-1)+before*(1+i)-P}}}
function irr(flows){let lo=-0.99,hi=10;const npv=r=>flows.reduce((a,[t,c])=>a+c/(1+r)**t,0);if(npv(lo)*npv(hi)>0)return null;for(let k=0;k<200;k++){const mid=(lo+hi)/2;if(npv(lo)*npv(mid)<=0)hi=mid;else lo=mid}return (lo+hi)/2}
return {sipFV,sipFor,emi,stepUp,fd,rd,ppf,ssy,epf,nps,retirement,swp,loan,prepayOrInvest,rateChange,irr};
})();

let _rates=null,_assets=null;
const ratesP=()=>_rates||(_rates=api('/api/rates').catch(()=>({rows:[]})));
const assetsP=()=>_assets||(_assets=api('/api/assets').catch(()=>null));
const rateOf=(R,name,def)=>{const x=(R.rows||[]).find(r=>r.name===name);return x&&x.rate?x.rate:def};
// The page says what is wrong with a number instead of showing a nonsense result (or never finishing, with a million years).
const calcOk=(v,o)=>{const K={amt:[x=>x>=0&&x<=1e13,'Amounts must be zero or more, and at most ₹10 lakh crore.'],rate:[x=>x>-100&&x<=100,'Yearly percentages must be above -100 and at most 100.'],pos:[x=>x>=0&&x<=100,'Percentages must be from 0 to 100.'],
  yrs:[x=>x>0&&x<=100&&Math.round(x*12)>0,'Enter a number of years above 0 and up to 100.'],whole:[x=>x>=1&&x<=100&&!(x%1),'Enter whole years, from 1 to 100.'],months:[x=>x>=1&&x<=1200&&!(x%1),'Enter whole months, from 1 to 1,200.']};
  for(const k in o)for(const f of o[k].split(' '))if(!K[k][0](v[f]))throw new Error(K[k][1])};
const yearEnds=y=>[...Array(Math.ceil(y))].map((_,i)=>Math.min(i+1,y));      // 2.5 years: 1, 2, 2.5
const yrsTxt=m=>{const of=(n,w)=>`${n} ${w}${n===1?'':'s'}`;return m===Infinity?'never runs out (it grows faster than you withdraw)':m>=12?of(Math.floor(m/12),'year')+(m%12?' '+of(m%12,'month'):''):of(m,'month')};

const yrRows=(rows,cols)=>rows.map(r=>[r[0],...r.slice(1).map(RS)]);
function planView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · calculators</div><h1>Investing calculators</h1><p class="sub" style="max-width:90ch">Change any number and the result updates. Returns are assumptions you choose, not promises; "What if" uses real past prices.</p></header>`;
  calcPage('plan',head,[
    {id:'sip',name:'SIP',sub:'A fixed amount every month, invested at the start of the month and compounded monthly.',inputs:[['p','Monthly investment ₹',10000],['r','Expected return % a year',12],['y','Years',15]],
      run:v=>{calcOk(v,{amt:'p',rate:'r',yrs:'y'});const n=Math.round(v.y*12),fv=CALCX.sipFV(v.p,v.r,n),inv=v.p*n,rows=yearEnds(v.y).map(y=>{const k=Math.round(y*12);return [y,v.p*k,CALCX.sipFV(v.p,v.r,k)]});
        return {tiles:[[RS(fv),'value at the end','up'],[RS(inv),'you put in'],[RS(fv-inv),'growth']],chart:{labels:rows.map(r=>'Y'+r[0]),series:[{label:'Value',data:rows.map(r=>r[2])},{label:'Invested',data:rows.map(r=>r[1])}]},table:{head:['Year','Invested','Value'],rows:yrRows(rows)},note:'Equity funds have had long stretches of poor returns; try a lower rate too. Gains on equity funds are taxed at 12.5% above ₹1.25 lakh a year when held over a year.'}}},
    {id:'step',name:'Step-up SIP',sub:'Your monthly SIP rises by a fixed percentage every year, usually with your salary.',inputs:[['p','Starting monthly SIP ₹',10000],['s','Increase every year %',10],['r','Expected return % a year',12],['y','Years',15]],
      run:v=>{calcOk(v,{amt:'p',rate:'s r',yrs:'y'});const s=CALCX.stepUp(v.p,v.s,v.r,v.y),flat=CALCX.sipFV(v.p,v.r,Math.round(v.y*12));return {tiles:[[RS(s.value),'value at the end','up'],[RS(s.invested),'you put in'],[RS(s.value-flat),'more than a flat SIP']],
        chart:{labels:s.rows.map(r=>'Y'+r[0]),series:[{label:'Value',data:s.rows.map(r=>r[2])},{label:'Invested',data:s.rows.map(r=>r[1])}]},table:{head:['Year','Invested','Value'],rows:yrRows(s.rows)}}}},
    {id:'lump',name:'Lump sum',sub:'One amount invested today, compounded yearly.',inputs:[['p','Amount ₹',100000],['r','Expected return % a year',10],['y','Years',10]],
      run:v=>{calcOk(v,{amt:'p',rate:'r',yrs:'y'});const rows=yearEnds(v.y).map(y=>[y,v.p,v.p*(1+v.r/100)**y]),fv=v.p*(1+v.r/100)**v.y;return {tiles:[[RS(fv),'value at the end','up'],[num((1+v.r/100)**v.y,2)+'x','times your money'],[RS(fv-v.p),'growth']],chart:{labels:rows.map(r=>'Y'+r[0]),series:[{label:'Value',data:rows.map(r=>r[2])}]},table:{head:['Year','Invested','Value'],rows:yrRows(rows)}}}},
    {id:'goal',name:'Goal planner',sub:'What a goal will cost after inflation, and how much to invest for it.',inputs:[['c','Cost of the goal in today\'s money ₹',2000000],['y','Years until you need it',10],['f','Inflation % a year',6],['r','Expected return % a year',11],['s','Already saved for it ₹',0]],
      run:v=>{calcOk(v,{amt:'c s',rate:'f r',yrs:'y'});const fut=v.c*(1+v.f/100)**v.y,grown=v.s*(1+v.r/100)**v.y,need=Math.max(0,fut-grown);return {tiles:[[RS(fut),'cost when you need it'],[RS(CALCX.sipFor(need,v.r,Math.round(v.y*12))),'monthly SIP needed','up'],[RS(need/(1+v.r/100)**v.y),'or a lump sum today'],[RS(grown),'your savings will grow to']],note:'Education and medical costs in India have often risen faster than general inflation; 8 to 10% is a cautious assumption for them.'}}},
    {id:'whatif',name:'What if I had invested',sub:'Real past prices: what an amount put into a fund, gold, US stocks or Bitcoin would be worth today, next to a bank FD and inflation. Past results do not predict future ones.',
      inputs:[['a','Invested in','120716',{options:[]}],['mode','How','lump',{options:[['lump','One lump sum'],['sip','Every month (SIP)']]}],['p','Amount ₹',100000],['from','Starting month','2016-01',{options:[]}]],run:whatIf},
    {id:'infl',name:'Inflation',sub:'What things will cost later, and what today\'s money will be worth.',inputs:[['c','Amount today ₹',100000],['y','Years',10],['f','Inflation % a year',6]],
      run:v=>{calcOk(v,{amt:'c',rate:'f',yrs:'y'});const fut=v.c*(1+v.f/100)**v.y,val=v.c/(1+v.f/100)**v.y;return {tiles:[[RS(fut),`what costs ${RS(v.c)} today will cost`],[RS(val),`what ${RS(v.c)} will buy in today's money`,'down']],note:'India\'s CPI inflation averaged about 5.3% a year from 2013 to 2025.'}}},
    {id:'fd',name:'FD',sub:'Bank fixed deposit with quarterly compounding (cumulative FD). Interest is taxed every year at your slab even if you do not withdraw it.',inputs:[['p','Deposit ₹',100000],['r','Interest rate %',6.75],['y','Years',5],['t','Your tax slab %',30,{options:[[0,'0%'],[5,'5%'],[10,'10%'],[15,'15%'],[20,'20%'],[25,'25%'],[30,'30%']]}]],
      run:v=>{calcOk(v,{amt:'p',pos:'r',yrs:'y'});const r=CALCX.fd(v.p,v.r,v.y,+v.t);return {tiles:[[RS(r.maturity),'maturity before tax','up'],[RS(r.afterTax),`after ${v.t}% tax on interest`],[num((CALCX.fd(1,v.r,v.y,+v.t).afterTax**(1/v.y)-1)*100,2)+'%','post-tax return a year']],table:{head:['Year','Before tax','After tax'],rows:yrRows(r.rows)},note:'Tax shown at your slab plus nothing else; add 4% cess for the exact figure. Seniors get ₹50,000 of deposit interest tax-free in the old regime.'}}},
    {id:'rd',name:'RD',sub:'Recurring deposit: a fixed amount every month, compounded quarterly.',inputs:[['p','Monthly deposit ₹',5000],['r','Interest rate %',6.75],['m','Months',60]],
      run:v=>{calcOk(v,{amt:'p',pos:'r',months:'m'});const r=CALCX.rd(v.p,v.r,v.m);return {tiles:[[RS(r.maturity),'maturity before tax','up'],[RS(r.invested),'you put in'],[RS(r.maturity-r.invested),'interest (taxable at your slab)']]}}},
    ...MORE_PLAN,
  ])}
async function whatIf(v){calcOk(v,{amt:'p'});const A=await assetsP();if(!A||!A.series)throw new Error('Price history is not available right now.');
  const sel=document.querySelector('[data-k="a"]'),fromSel=document.querySelector('[data-k="from"]');
  const S=A.series,keys=Object.keys(S).filter(k=>S[k].months&&S[k].months.length>12).sort((a,b)=>S[a].name.localeCompare(S[b].name));
  if(sel&&!sel.dataset.full){sel.dataset.full=1;sel.innerHTML=keys.map(k=>`<option value="${k}" ${k===v.a?'selected':''}>${esc(S[k].name)}</option>`).join('');if(!S[v.a])v.a=sel.value}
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
      run:v=>{calcOk(v,{amt:'expense saved',rate:'inflation pre post'});if(v.age<0||v.life>120||v.retire<=v.age||v.life<=v.retire)throw new Error('Check the ages: you must retire after today and plan beyond retirement.');const r=CALCX.retirement(v);
        return {tiles:[[RS(r.yearlyAtRetirement/12),'monthly expenses when you retire'],[RS(r.corpus),'corpus needed at retirement','up'],[RS(r.grown),'your savings will grow to'],[RS(r.sip),'monthly SIP needed from now','up']],note:'Assumes expenses rise with inflation every year after retirement and the corpus keeps earning the post-retirement return. Health costs often rise faster; keep a separate health cover.'}}},
    {id:'epf',name:'EPF',sub:`Employee 12% of basic + DA; employer 12%, of which 8.33% of up to ₹25,000 (at most ₹2,083 a month since 17 September 2026) goes to the pension scheme (EPS) and the rest to EPF. Interest ${epfR}% (latest declared).`,
      inputs:[['basic','Monthly basic + DA ₹',40000],['growth','Salary increase % a year',7],['r','EPF interest %',epfR],['years','Years until you retire',25],['start','EPF balance today ₹',0]],
      run:v=>{calcOk(v,{amt:'basic start',rate:'growth',pos:'r',yrs:'years'});const r=CALCX.epf(v.basic,v.growth,v.r,v.years,v.start);return {tiles:[[RS(r.corpus),'EPF at retirement','up'],[RS(r.contributed),'contributed by you and employer'],[RS(r.corpus-r.contributed-v.start),'interest']],table:{head:['Year','Put in so far','Balance'],rows:yrRows(r.rows)},
        note:'EPF interest is tax-free, except interest on your own contributions above ₹2.5 lakh a year (₹5 lakh where the employer does not contribute). Withdrawal is tax-free after 5 years of continuous service. The EPS pension is separate and not included. If you are not an EPS member, your employer\'s whole 12% goes to EPF and the balance is higher.'}}},
    {id:'ppf',name:'PPF',sub:`Public Provident Fund: ${ppfR}% now, 15-year lock-in, ₹500 to ₹1.5 lakh a year. Interest and maturity are tax-free, and deposits count for section 123 in the old regime.`,
      inputs:[['d','Deposit every year ₹',150000],['r','Interest rate %',ppfR],['y','Years',15]],
      run:v=>{calcOk(v,{amt:'d',pos:'r',whole:'y'});if(v.d>150000)throw new Error('PPF allows at most ₹1,50,000 a year.');const r=CALCX.ppf(v.d,v.r,v.y);return {tiles:[[RS(r.maturity),'maturity (tax-free)','up'],[RS(r.invested),'you put in'],[RS(r.maturity-r.invested),'interest']],table:{head:['Year','Put in','Balance'],rows:yrRows(r.rows)},note:'Assumes the deposit is made by 5 April each year, so it earns interest for the whole year. After 15 years you can extend in blocks of 5 years.'}}},
    {id:'ssy',name:'Sukanya Samriddhi',sub:`For a girl child under 10: deposits for 15 years, matures 21 years after opening. ${ssyR}% now, tax-free.`,inputs:[['d','Deposit every year ₹',150000],['r','Interest rate %',ssyR]],
      run:v=>{calcOk(v,{amt:'d',pos:'r'});if(v.d>150000)throw new Error('Sukanya Samriddhi allows at most ₹1,50,000 a year.');const r=CALCX.ssy(v.d,v.r);return {tiles:[[RS(r.maturity),'at maturity (year 21, tax-free)','up'],[RS(r.invested),'you put in'],[RS(r.maturity-r.invested),'interest']],table:{head:['Year','Put in','Balance'],rows:yrRows(r.rows)}}}},
    {id:'nps',name:'NPS',sub:'National Pension System: monthly contributions until 60. At exit, part of the corpus must buy an annuity (pension) and the rest can be withdrawn; up to 60% of the corpus is tax-free.',
      inputs:[['p','Monthly contribution ₹',5000],['s','Increase every year %',5],['r','Expected return %',10],['y','Years until 60',30],['a','Share used for the annuity %',40],['ar','Annuity rate %',6]],
      run:v=>{calcOk(v,{amt:'p',rate:'s r',yrs:'y',pos:'a ar'});const r=CALCX.nps(v.p,v.s,v.r,v.y,v.a,v.ar);return {tiles:[[RS(r.corpus),'corpus at 60','up'],[RS(r.lumpsum),'you can withdraw'],[RS(r.pension),'monthly pension from the annuity'],[RS(r.invested),'you put in']],note:`${v.a<40?'<b>You are taking out more than 60% of the corpus. The law exempts only 60%, so the part above it may be taxed at your slab.</b> ':''}Since December 2025 most non-government subscribers must use at least 20% for an annuity, and government subscribers at least 40%; check the current PFRDA rule before you exit. Annuity income is taxed at your slab.`}}},
    {id:'swp',name:'How long will it last',sub:'Monthly withdrawals from a corpus that keeps earning a return (a systematic withdrawal plan).',inputs:[['c','Corpus ₹',10000000],['w','Monthly withdrawal ₹',60000],['s','Increase withdrawal every year %',6],['r','Return % a year',8]],
      run:v=>{calcOk(v,{amt:'c w',rate:'r s'});const r=CALCX.swp(v.c,v.w,v.r,v.s);return {tiles:[[yrsTxt(r.months),'the money lasts',r.months===Infinity?'up':''],[RS(r.paid),'paid out in that time']],note:'Withdrawals rise every year with the increase you set, to keep up with prices.'}}},
    ...MORE_RETIRE,
  ])})}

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

function optionsView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Trading tools · options</div><h1>Options calculator</h1><p class="sub" style="max-width:90ch">See what an option should cost, how its price changes as the market moves and days pass, and how big a move the market is expecting. Uses the standard Black-Scholes formula for NSE index and stock options. It does not say whether to trade. To combine several options, open the <a href="#/payoff">Option payoff builder</a>.</p></header>`;
  const warn=`SEBI's study of individual F&amp;O traders found about 9 in 10 lost money. Real trades also cost fees and tax (STT), and the formula assumes steady swings and no dividends.`;
  const T=v=>v.d/365,R=v=>v.r/100,lotIn=['lot','Lot size (units per contract)',65,{hint:'NSE changes lot sizes; check the current one'}];
  const base=[['S','Price now (index or share)',24000],['K','Strike: the fixed price in the contract',24000],['d','Days to expiry',7],['r','Safe interest rate % (91-day T-bill)',5.5]];
  calcPage('options',head,[
    {id:'price',name:'What it should cost',sub:'For NIFTY, use the India VIX number as the expected swing.',
      inputs:[...base.slice(0,3),['v','Expected swing % a year (implied volatility)',13,{hint:'India VIX for NIFTY'}],base[3],lotIn],
      run:v=>{const s=v.v/100,t=T(v),r=R(v),L=v.lot>0?v.lot:1,c=QM.greeks(v.S,v.K,r,s,t,'call'),p=QM.greeks(v.S,v.K,r,s,t,'put'),[,d2]=QM.d12(v.S,v.K,r,s,t),mv=v.S*s*Math.sqrt(t);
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
      run:v=>{if(!(v.S>0&&v.K>0&&v.d>=0&&v.c>=0&&v.p>=0))throw new Error('Enter a price and a strike above zero. Premiums and days cannot be negative.');const lhs=v.c-v.p,rhs=v.S-v.K*Math.exp(-R(v)*T(v)),gap=lhs-rhs;
        return {tiles:[[num(lhs,2),'call − put'],[num(rhs,2),'spot − discounted strike'],[num(gap,2),'gap',Math.abs(gap)>Math.max(2,0.001*v.S)?'down':''],
            [Math.abs(gap)<=Math.max(2,0.001*v.S)?'In line':gap>0?'Call looks rich':'Put looks rich','reading']],
          note:'Small gaps are normal: fees, dividends before expiry and the rate you can actually borrow at all move it. A big gap usually means one quote is stale or illiquid.'}}},
  ])}

function loansView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · loans</div><h1>Loans and EMI</h1><p class="sub" style="max-width:90ch">Standard reducing-balance EMI, the way Indian banks calculate it.</p></header>`;
  calcPage('loans',head,[
    {id:'emi',name:'EMI',inputs:[['p','Loan amount ₹',5000000],['r','Interest rate %',8.5],['y','Years',20]],
      run:v=>{calcOk(v,{amt:'p',pos:'r',yrs:'y'});const n=Math.round(v.y*12),E=CALCX.emi(v.p,v.r,n);let b=v.p,m=0;const rows=[];for(const y of yearEnds(v.y)){let ip=0,pp=0;for(;m<Math.min(n,Math.round(y*12));m++){const it=b*v.r/1200;ip+=it;pp+=E-it;b-=E-it}rows.push([y,RS(pp),RS(ip),RS(Math.max(0,b))])}
        return {tiles:[[RS(E),'EMI a month','up'],[RS(E*n-v.p),'total interest','down'],[RS(E*n),'total you pay']],table:{head:['Year','Principal paid','Interest paid','Still owed'],rows}}}},
    {id:'rate',name:'Home loan rate change',sub:'Your bank changed the rate on your floating loan. See the new EMI if the loan still ends on the same day, or how much longer it runs if you keep paying the same EMI. The rates in the boxes are only an example: type the ones from your bank\'s letter or app.',
      inputs:[['p','Amount you still owe ₹',4000000],['y','Years left',15],['old','Old rate % a year',8.25],['now','New rate % a year',8.75]],
      run:v=>{calcOk(v,{amt:'p',pos:'old now',yrs:'y'});if(!(v.p>0))throw new Error('Enter how much you still owe, more than zero.');if(v.y>50)throw new Error('Enter 50 years or less.');
        const c=CALCX.rateChange(v.p,v.old,v.now,v.y),S=c.same,cost=(x,d)=>Math.round(x)===0?'No change':`${RS(Math.abs(x))} ${x>0?d[0]:d[1]}`,dE=c.up.emi-c.emi,xU=c.up.interest-c.base,xS=S?S.interest-c.base:0,dm=S?S.months-c.n:0,
          kind=x=>Math.round(x)===0?'':x>0?'down':'up',ml=['more','less'],left=yrsTxt(c.n),cmp=S?S.interest-c.up.interest:0;
        const never=`Your EMI of ${RS(c.emi)} does not cover the first month's interest at ${v.now}%, which is ${RS(c.first)}`;
        return {tiles:[[RS(c.up.emi),`new EMI, if the loan still ends in ${left} (${Math.round(dE)===0?'no change':cost(dE,ml)+' a month'})`],
            [S?yrsTxt(S.months):'Never ends',S?`time left, if you keep the EMI at ${RS(c.emi)} (${dm?yrsTxt(Math.abs(dm))+(dm>0?' longer':' sooner'):'no change'})`:`if you keep the EMI at ${RS(c.emi)}: it is less than the interest`,S?kind(dm):'down'],
            [cost(xU,ml),'total interest, if the EMI changes',kind(xU)],[S?cost(xS,ml):'No limit',S?'total interest, if the loan length changes':'interest keeps adding up, if the EMI stays',S?kind(xS):'down']],
          table:{title:'The two choices side by side',head:['','At the old rate','Change the EMI','Keep the EMI'],rows:[['EMI a month',RS(c.emi),RS(c.up.emi),RS(c.emi)],['Time left',left,left,S?yrsTxt(S.months):'Never ends'],
            ['Interest still to pay',RS(c.base),RS(c.up.interest),S?RS(S.interest):'No limit'],['Change in interest','–',cost(xU,ml),S?cost(xS,ml):'No limit']]},
          note:(S?Math.round(cmp)===0?'':cmp>0?`<b>Keeping the old EMI costs ${RS(cmp)} more interest than changing it</b>, because the loan runs longer. `:`<b>Keeping the old EMI saves ${RS(-cmp)} more interest than lowering it</b>, because the loan ends sooner. `:`<b>${never}.</b> The amount you owe would never go down, so the EMI has to be more than that, or part of the loan has to be repaid now. `)
            +'RBI raised its repo rate to 6.00% on 4 December 2026. Banks pass changes on at their own reset date, so your rate may not have moved by the same amount. Counts equal months and no fees; your bank may differ by a few rupees.'}}},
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
      run:v=>{if(!(v.ctc>0))throw new Error('Enter your CTC, more than zero.');
        const basic=v.ctc*v.bp/100,hra=basic*v.hp/100,pf=v.pf==='full'?.12*basic:v.pf==='cap'?Math.min(.12*basic,21600):0,gr=v.gr==='yes'?.0481*basic:0,np=basic*v.np/100,special=v.ctc-basic-hra-pf-gr-np;
        if(special<0)throw new Error('These percentages add up to more than the CTC. Lower basic or HRA.');
        const inp={basic,hra_received:hra,other_allowances:special,employer_nps:np,professional_tax:v.pt,rent_paid:v.rent*12,city:v.city,sec123:Math.min(150000,pf+v.inv)},c=TAX.compare(inp),best=c[c.better];
        const takeHome=t=>(basic+hra+special-pf-v.pt-t)/12;
        return {tiles:[[RS(takeHome(c.new.tax)),'in-hand a month, new regime',c.better==='new'?'up':''],[RS(takeHome(c.old.tax)),'in-hand a month, old regime',c.better==='old'?'up':''],[RS((basic+hra+special)/12),'gross pay a month'],[RS(pf/12),'your PF a month (saved for you)']],
          table:{title:'Where the CTC goes (a year)',head:['Part','Amount','A month'],rows:[['Basic',RS(basic),RS(basic/12)],['HRA',RS(hra),RS(hra/12)],['Special allowance',RS(special),RS(special/12)],['Employer PF',RS(pf),RS(pf/12)],['Gratuity (paid when you leave after 5 years)',RS(gr),RS(gr/12)],['Employer NPS',RS(np),RS(np/12)],['Income tax, '+c.better+' regime',RS(best.tax),RS(best.tax/12)]]},
          note:'Employer PF and gratuity are part of CTC but not of your monthly pay. Your own PF (the same 12%) is deducted from pay and counts under section 123 in the old regime. The Income tax page has the full working.'}}},
    {id:'hra',name:'HRA exemption',sub:'Old regime only. The exemption is the least of three amounts. From tax year 2026-27, Bengaluru, Hyderabad, Pune and Ahmedabad join Delhi, Mumbai, Kolkata and Chennai at 50%.',
      inputs:[['basic','Basic + DA a month ₹',50000],['hra','HRA received a month ₹',25000],['rent','Rent paid a month ₹',22000],['city','City','Other',{options:[...TAX.METRO_50,'Other'].map(c=>[c,c])}]],
      run:v=>{const pct=TAX.METRO_50.includes(v.city)?50:40,a=Math.max(0,v.hra*12),b=Math.max(0,v.rent*12-.1*v.basic*12),c=Math.max(0,pct/100*v.basic*12),ex=Math.min(a,b,c);
        return {tiles:[[RS(ex),'exempt a year','up'],[RS(a-ex),'HRA still taxed a year']],table:{title:'The three amounts',head:['Rule','A year'],rows:[['HRA received',RS(a)],['Rent paid minus 10% of basic + DA',RS(b)],[`${pct}% of basic + DA (${v.city==='Other'?'other cities':v.city})`,RS(c)],['<b>Exemption = the least</b>',`<b>${RS(ex)}</b>`]]},
          note:'If rent is over ₹1 lakh a year, give your employer the landlord\'s PAN. Paying rent to a parent is allowed if they really own the home and declare the rent as income.'}}},
    ...MORE_SALARY,
  ])}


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
function capitalGains(o){let a=ASSETS[o.asset];if(!a)return {error:'Choose the asset.'};if(!o.buy||!o.sell||o.sell<o.buy)return {error:'Check the dates: the sale must be after the purchase.'};
  if(o.sell<'2024-07-23')return {error:'These rates apply to sales from 23 July 2024. Earlier sales were taxed at different rates, which are not covered here.'};
  if(o.asset==='debt_new'&&o.buy<'2023-04-01')a=[a[0],24,'flat'];                      // debt funds bought before April 2023 can still be long-term
  const home=a[2]==='property',improve=home?+o.improve||0:0,done=home&&improve?o.improve_date||'':'';
  if(done&&(done<o.buy||done>o.sell))return {error:'The improvement date must be between the purchase and the sale.'};
  const held=monthsBetween(o.buy,o.sell),from=longFrom(o.buy,a[1]),long=!!from&&o.sell>=from,cost=(+o.cost||0)+improve,sale=(+o.price||0)-(+o.expenses||0),gain=sale-cost,slab=(+o.slab||0)/100;
  const out={held,long,long_from:from,held_text:long&&held===a[1]?`just over ${held} months`:`${held} months`,gain,cost,sale,rule:''};
  if(gain<=0){out.tax=0;out.rule=gain<0?`A ${long?'long':'short'}-term capital loss: it can be set off against ${long?'long-term capital gains only':'any capital gains'} and carried forward for 8 years if you file your return on time.`:'No gain.';return out}
  if(!long||a[2]==='slab'){const r=a[0]===ASSETS.equity[0]?.20:slab;out.rate=r;out.taxable=gain;out.tax=gain*r*1.04;
    out.rule=a[2]==='slab'?'Debt funds bought from April 2023 are taxed at your slab rate however long you hold them.':(a[2]==='equity'?'Short-term (held 12 months or less): 20%.':`Short-term (held ${a[1]} months or less): taxed at your slab rate.`);return out}
  if(a[2]==='equity'){const free=Math.max(0,125000-(+o.used||0)),taxable=Math.max(0,gain-free);out.rate=.125;out.taxable=taxable;out.tax=taxable*.125*1.04;
    out.rule=`Long-term: 12.5% on gains above ₹1,25,000 a year (₹${Math.round(Math.min(free,gain)).toLocaleString('en-IN')} of this gain is tax-free).`;return out}
  out.rate=.125;out.taxable=gain;out.tax=gain*.125*1.04;out.rule='Long-term: 12.5% without indexation.';
  if(home&&o.buy<'2024-07-23'&&o.resident!=='no'){const fb=Math.max(2001,fyStart(o.buy)),fs=fyStart(o.sell);
    // the cost is indexed from the year of purchase, an improvement from the year it was made
    if(CII[fb]&&CII[fs]){const ic=(+o.cost||0)*CII[fs]/CII[fb]+improve*(done?CII[fs]/CII[Math.max(2001,fyStart(done))]:1);const ig=Math.max(0,sale-ic),it=ig*.20*1.04;
      out.indexed={cost:ic,gain:ig,tax:it,cii:[CII[fb],CII[fs]]};
      if(it<out.tax){out.tax=it;out.taxable=ig;out.rate=.20;out.rule=`Bought before 23 July 2024, so you may choose 20% with indexation (cost indexed ${CII[fb]} → ${CII[fs]}); it is lower here.`}
      else out.rule+=` (20% with indexation would be ₹${Math.round(it).toLocaleString('en-IN')}, so 12.5% is lower.)`;
      if(improve&&!done)out.rule+=' Type the improvement date to index that cost too.'}
    else out.rule+=' You may also choose 20% with indexation, but the index for the year of this sale is not in this calculator yet.'}
  if(home&&o.buy<'2001-04-01')out.rule+=' Bought before 1 April 2001: you may use its fair value on that day as the cost, and leave out improvements made before it.';
  return out}
function advanceTax(o){const net=Math.max(0,(+o.tax||0)-(+o.tds||0));
  if(o.senior==='yes')return {net,due:[],note:'A resident aged 60 or more with no business or professional income does not pay advance tax; pay any balance as self-assessment tax before filing.'};
  if(net<10000)return {net,due:[],note:'Advance tax applies only when tax still due after TDS is ₹10,000 or more for the year.'};
  const sched=o.presumptive==='yes'?[['15 March 2027',1]]:[['15 June 2026',.15],['15 September 2026',.45],['15 December 2026',.75],['15 March 2027',1]];
  let paid=0;const due=sched.map(([d,c])=>{const amt=net*c-paid;paid=net*c;return [d,c,amt,net*c]});return {net,due,note:'Short or late payment costs simple interest of 1% a month on the shortfall. Seniors without business income and taxpayers whose net tax is under ₹10,000 are exempt.'}}
// Interest for paying advance tax late, tax year 2026-27. Income-tax Act 2025: s. 403(3) seniors, s. 404 the 10,000 threshold, s. 408 the
// instalments, s. 424 (old 234B) and s. 425 (old 234C). Income-tax Rules 2026, r. 269: part of a month is a whole month, and the sum
// interest runs on drops to a multiple of 100. paid = [by 15 June, by 15 Sept, by 15 Dec, by 15 March, 16 to 31 March], each on its own.
const INST=[['2026-06-15',15,12,3],['2026-09-15',45,36,3],['2026-12-15',75,75,3],['2027-03-15',100,100,1]],YEAR_END='2027-03-31';   // day, % due by then, % that is enough, months charged
const down100=x=>Math.max(0,Math.floor(x/100+1e-9)*100);
function lateTax(o){const n=x=>+x||0,net=Math.max(0,n(o.tax)-n(o.tds)),P=(o.paid||[]).map(n),on=o.on,rest=o.rest;
  if([n(o.tax),n(o.tds),...P].some(x=>x<0||x>1e13))return {error:'Amounts must be zero or more, and at most ₹10 lakh crore.'};
  if(!/^\d{4}-\d\d-\d\d$/.test(rest||'')||rest<='2027-03-31'||rest>'2036-03-31')return {error:'Enter the day you will pay the rest, on or after 1 April 2027. Money paid by 31 March goes in the boxes for that period.'};
  if(o.senior==='yes')return {net,exempt:'senior'};if(net<10000)return {net,exempt:'small'};
  const early=P.findIndex((x,i)=>x>0&&i>0&&on<=INST[i-1][0]);if(early>0)return {error:`You typed a payment for a period that has not started: it begins after ${INST[early-1][0].split('-').reverse().join('-')}. Leave it at 0 for now.`};
  let sum=0;const rows=INST.map(([day,share,enough,months],i)=>{sum+=P[i]||0;const none=o.presumptive==='yes'&&i<3,due=none?0:net*share/100,ok=none||sum*100>=net*enough,base=ok?0:down100(due-sum);
    return {day,share,none,due,paid:sum,ok,short:Math.max(0,due-sum),base,months,interest:base*months/100,past:on>day,least:none?0:net*enough/100}});
  const all=sum+(P[4]||0),left=Math.max(0,net-all),[y,m]=rest.split('-').map(Number),months=(y-2027)*12+m-3,base=all*10>=net*9?0:down100(left);
  const next=rows.find(r=>!r.past&&!r.none)||null,add=L=>L.reduce((s,r)=>s+r.interest,0);
  return {net,rows,all,left,sofar:add(rows.filter(r=>r.past)),ahead:add(rows.filter(r=>!r.past)),after:{base,months,interest:base*months/100,ninety:Math.max(0,net*.9-all)},
    next:next&&{day:next.day,pay:Math.max(0,next.due-all),least:Math.max(0,next.least-all)},window:!next&&on<=YEAR_END}}
function gratuity(o){const sal=Math.max(0,+o.salary||0),all=Math.max(0,(+o.years||0)*12+(+o.months||0)),yrs=Math.floor(all/12+1e-9),mo=Math.max(0,all-yrs*12);let amt,how;
  if(o.covered==='yes'){const y=yrs+(mo>6?1:0);amt=15/26*sal*y;how=`15/26 × ₹${Math.round(sal).toLocaleString('en-IN')} × ${y} years (more than 6 months counts as a full year)`}
  else{amt=15/30*sal*yrs;how=`15/30 × average salary of the last 10 months × ${yrs} completed years`}
  const paid=+o.paid||amt;let exempt;if(o.govt==='yes')exempt=paid;else exempt=Math.max(0,Math.min(paid,amt,2000000-(+o.prior||0)));
  return {formula:amt,paid,exempt,taxable:Math.max(0,paid-exempt),how,early:all<60}}
return {CII,capitalGains,advanceTax,lateTax,gratuity,ASSETS,monthsBetween,longFrom};
})();

function taxtoolsView(){
  const head=`<header style="display:flex;flex-direction:column;gap:8px"><div class="eyebrow">Plan & tax · tax year 2026-27</div><h1>Capital gains, advance tax, gratuity and tax-saving options</h1><p class="sub" style="max-width:90ch">Rules in force from 1 April 2026 (Income-tax Act, 2025). Everything runs in this browser.</p></header>`;
  const today=new Date().toISOString().slice(0,10);
  calcPage('taxtools',head,[
    {id:'cg',name:'Capital gains',sub:'Tax on selling shares, funds, gold, property or unlisted shares, with the holding period worked out from your dates.',
      inputs:[['asset','What you sold','equity',{options:Object.entries(TAXX.ASSETS).map(([k,v])=>[k,v[0]])}],['buy','Bought on (YYYY-MM-DD)','2022-04-01',{type:'date'}],['sell','Sold on (YYYY-MM-DD)',today,{type:'date'}],
        ['cost','Purchase cost ₹',500000],['price','Sale price ₹',800000],['expenses','Selling costs (brokerage, stamp duty) ₹',0],['improve','Improvement cost (property) ₹',0],['improve_date','Improvement made on (property)','',{type:'date'}],
        ['used','Equity long-term gains already booked this year ₹',0],['slab','Your slab rate % (for slab-rate gains)',30,{options:[[0,'0%'],[5,'5%'],[10,'10%'],[15,'15%'],[20,'20%'],[25,'25%'],[30,'30%']]}],['resident','Resident individual or HUF','yes',{options:[['yes','Yes'],['no','No (non-resident)']]}]],
      run:v=>{const r=TAXX.capitalGains(v);if(r.error)throw new Error(r.error);
        const ideas=v.asset==='property'?!r.long||r.gain<=0?'':'Ways to pay less, legally: if you sold a house, reinvest the gain in another residential house (old section 54, within 1 year before or 2 years after the sale, or 3 years if building); if you sold land, the whole sale price has to go into the house (old section 54F); or put up to ₹50 lakh in NHAI/REC/PFC/IRFC capital-gains bonds within 6 months (old section 54EC, 5-year lock-in).'
          :v.asset==='equity'?'A legal way to pay less: book up to ₹1,25,000 of long-term equity gains every year (sell and buy back) so they use the yearly exemption; carry losses forward by filing on time.':'';
        return {tiles:[[RS(r.gain),`${r.long?'long':'short'}-term ${r.gain<0?'loss':'gain'} (held ${r.held_text})`,r.gain>=0?'up':'down'],[RS(r.tax||0),'tax including 4% cess','down'],[RS((r.sale||0)-(r.tax||0)),'what you keep from the sale']],
          table:r.indexed?{title:'Property: both ways',head:['Method','Taxable gain','Tax with cess'],rows:[['12.5% without indexation',RS(r.gain),RS(r.gain*.125*1.04)],[`20% with indexation (CII ${r.indexed.cii[0]} → ${r.indexed.cii[1]})`,RS(r.indexed.gain),RS(r.indexed.tax)]]}:null,
          note:`${r.rule}${r.long_from&&!r.long?` This purchase counts as long-term if sold on or after ${mtDate(r.long_from)}.`:''} ${ideas} Surcharge is not included (it applies above ₹50 lakh of income and is capped at 15% on long-term gains and on short-term equity gains). Shares bought before 1 February 2018 use a grandfathered cost that is not modelled here. If your other income is below the basic exemption, residents can use the unused part against these gains.`}}},
    {id:'adv',name:'Advance tax',sub:'If tax still due after TDS is ₹10,000 or more, it is paid in instalments during the year.',
      inputs:[['tax','Total tax for the year ₹',150000],['tds','TDS your employer or bank will deduct ₹',100000],['senior','60 or older with no business income','no',{options:[['no','No'],['yes','Yes']]}],['presumptive','Presumptive business income (44AD / 44ADA)','no',{options:[['no','No'],['yes','Yes']]}]],
      run:v=>{const r=TAXX.advanceTax(v);return {tiles:[[RS(r.net),'tax still due after TDS']],table:r.due.length?{title:'Instalments',head:['Pay by','Cumulative share','This instalment','Paid by then'],rows:r.due.map(([d,c,a,t])=>[d,Math.round(c*100)+'%',RS(a),RS(t)])}:null,note:r.note}}},
    {id:'late',name:'Late advance tax',sub:'Interest for paying advance tax late or short in tax year 2026-27, and what to pay by the next date. These are sections 424 and 425 of the Income-tax Act, 2025 (234B and 234C in the old Act).',
      inputs:[['tax','Total tax for the year ₹',150000,{hint:'with cess, before TDS'}],['tds','TDS and TCS for the year ₹',50000],['p1','Paid up to 15 June 2026 ₹',0],['p2','Paid 16 June to 15 September ₹',0],['p3','Paid 16 September to 15 December ₹',0],['p4','Paid 16 December to 15 March ₹',0],['p5','Paid 16 to 31 March 2027 ₹',0],
        ['rest','You will pay the rest on','2027-07-31',{type:'date',hint:'usually the day you file'}],['senior','Resident, 60 or older, no business income','no',{options:[['no','No'],['yes','Yes']]}],['presumptive','Presumptive business income (44AD / 44ADA)','no',{options:[['no','No'],['yes','Yes']]}]],
      run:v=>{const on=new Date(Date.now()+198e5).toISOString().slice(0,10),r=TAXX.lateTax({...v,on,paid:[v.p1,v.p2,v.p3,v.p4,v.p5]});if(r.error)throw new Error(r.error);
        const src=' Rules: Income-tax Act, 2025, sections 403, 404, 408, 424 and 425, and rule 269 of the Income-tax Rules, 2026, checked in December 2026.';
        if(r.exempt)return {tiles:[[RS(0),'interest on advance tax'],[RS(r.net),'tax still due after TDS']],note:(r.exempt==='senior'?'A resident who is 60 or older at any time in the year and has no business or professional income does not pay advance tax. Pay any balance before you file your return.':'Advance tax applies only when tax still due after TDS is ₹10,000 or more. Pay any balance before you file your return.')+src};
        const N=r.next,tiles=[[RS(r.sofar),'interest already added for missed dates',r.sofar?'down':'']];
        if(N)tiles.push([RS(N.pay),`to pay by ${mtDate(N.day)}`]);else if(r.window)tiles.push([RS(r.left),'to pay by 31 Mar 2027']);else tiles.push([RS(r.left),'tax still to pay, before interest']);
        tiles.push([RS(r.after.interest),`interest from 1 April if you pay nothing more until ${mtDate(v.rest)}`,r.after.interest?'down':''],[RS(r.sofar+r.ahead+r.after.interest),'all interest in that case']);
        const n=[`Worked out for today, ${mtDate(on)}.`];
        if(N&&N.pay>0&&N.least<N.pay)n.push(N.least>0?`Paying at least ${RS(N.least)} by then is enough to avoid interest for that date.`:'You have already paid enough to avoid interest for that date.');
        if(!N&&r.window&&r.after.ninety>0)n.push(`Paying at least ${RS(Math.ceil(r.after.ninety))} by 31 March avoids the interest from 1 April.`);
        n.push('For each date you miss, interest is 3% of the shortfall for June, September and December and 1% for March. There is none for June if 12% was paid by then, or for September if 36% was. If less than 90% is paid by 31 March, 1% a month runs on the rest from 1 April until you pay it, and part of a month counts as a whole month. Shortfalls are rounded down to ₹100.',
          'Not covered: tax on capital gains, dividends, lottery winnings or a business started during the year does not add interest for earlier dates if you pay it in the instalments that remain, or by 31 March, so with such income the true figure can be lower. Interest for filing your return late (section 423) is separate.');
        return {tiles,table:{title:'Date by date',head:['Pay by','Should be paid by then','You paid by then','Shortfall charged','Interest'],rows:[...r.rows.filter(x=>!x.none).map(x=>[mtDate(x.day),`${RS(x.due)} (${x.share}%)`,RS(x.paid),RS(x.base),x.past?RS(x.interest):`${RS(x.interest)} if you pay nothing more`]),
          [`From 1 April to ${mtDate(v.rest)}`,`${RS(r.net*.9)} (90%)`,RS(r.all),RS(r.after.base),on>'2027-03-31'?RS(r.after.interest):`${RS(r.after.interest)} if you pay nothing more`]]},note:n.join(' ')+src}}},
    {id:'grat',name:'Gratuity',sub:'Paid when you leave after five years of continuous service. Tax-free up to ₹20 lakh in your lifetime for private-sector employees; fully tax-free for government employees.',
      inputs:[['salary','Last monthly basic + DA ₹',80000],['years','Completed years of service',10],['months','Extra months',7],['covered','Employer covered by the Gratuity Act','yes',{options:[['yes','Yes (most employers with 10+ staff)'],['no','No']]}],['govt','Government employee','no',{options:[['no','No'],['yes','Yes']]}],['paid','Gratuity actually paid ₹ (0 = formula)',0],['prior','Tax-free gratuity received earlier ₹',0]],
      run:v=>{const r=TAXX.gratuity(v);return {tiles:[[RS(r.formula),'gratuity by the formula','up'],[RS(r.exempt),'tax-free'],[RS(r.taxable),'taxable at your slab','down']],note:`Formula: ${r.how}. The ₹20 lakh limit is for your whole working life across employers.${r.early?' <b>This is less than five years of service:</b> gratuity is normally not payable yet, except on death or disablement, or for fixed-term staff after one year.':''}`}}},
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
        return {tiles:[['₹1,50,000','section 123 limit (old regime)'],['₹50,000','extra for your own NPS'],['14% of basic','employer NPS in the new regime (10% in the old)']],table:{title:'Options compared',head:['Option','Return now','Lock-in','Tax on returns','Counts under'],rows},note:'Rates for government schemes are reset every quarter; EPF yearly. Choose for the investment itself, not only the deduction.'}}},
  ])}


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


const box=document.getElementById('calc');if(!box)return;
const want=box.dataset.tab,out=()=>box.querySelector('.cout');
const here=s=>String(s??'').replace(/href="#\//g,'href="../#/');      // links written for the app
function calcPage(key,_head,calcs){const c=calcs.find(x=>x.id===want);if(!c)return;
  const name='zosh_calc_'+key,all=LS.get(name,null)||{},v={...Object.fromEntries(c.inputs.map(x=>[x[0],typeof x[2]==='function'?x[2]():x[2]])),...(all[c.id]||{})};
  const field=([k,l,,o={}])=>`<label>${esc(l)}${o.hint?`<small>${esc(o.hint)}</small>`:''}${o.options
    ?`<select data-k="${k}">${o.options.map(([a,b])=>`<option value="${esc(a)}"${String(v[k])===String(a)?' selected':''}>${esc(b)}</option>`).join('')}</select>`
    :`<input type="${o.type||'number'}"${o.type?'':' inputmode="decimal"'} step="any" data-k="${k}" value="${esc(v[k]??'')}">`}</label>`;
  box.innerHTML=`${c.sub?`<p class="sub">${here(c.sub)}</p>`:''}<div class="cin">${c.inputs.map(field).join('')}</div><div class="cout" aria-live="polite"></div>`;
  const run=async save=>{const now={};box.querySelectorAll('[data-k]').forEach(e=>now[e.dataset.k]=e.tagName==='SELECT'||['date','text','month'].includes(e.type)?e.value:e.value===''?0:+e.value);
    if(save){const st=LS.get(name,null)||{};st[c.id]=now;LS.set(name,st)}
    let r;try{r=await c.run(now)}catch(e){r={error:e.message}}
    if(r.error){out().innerHTML=`<p class="cerr">${esc(r.error)}</p>`;return}
    const t=r.table,rows=t?t.rows:[],long=rows.length>12,open=out().querySelector('details[open]');
    const tab=t?`<div class="tw"><table${rows.some(w=>w.some(x=>String(x).replace(/<[^>]+>/g,'').length>40))?' class="wrap"':''}><thead><tr>${t.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(w=>`<tr>${w.map(x=>`<td>${here(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
    out().innerHTML=`<div class="tiles">${(r.tiles||[]).map(([a,b,k])=>`<div class="tile"><b class="${k||''}">${a}</b><span>${b}</span></div>`).join('')}</div>`
      +(t?long?`<details${open||t.open?' open':''}><summary>${esc(t.title||'Year by year')}</summary>${tab}</details>`:`<h2>${esc(t.title||'Year by year')}</h2>${tab}`:'')+(r.note?`<p class="cnote">${here(r.note)}</p>`:'')};
  box.querySelectorAll('[data-k]').forEach(e=>e.addEventListener(e.tagName==='SELECT'?'change':'input',()=>run(true)));run(false)}
// Income tax has its own large page in the app. This is the short form of it, on the same TAX rules.
function taxShort(){calcPage('taxshort','',[{id:'',sub:`Yearly amounts for tax year ${TAX.YEAR}. Leave a box at 0 if it does not apply.`,
  inputs:[['basic','Basic salary + DA ₹',750000],['hra_received','HRA received ₹',300000],['other_allowances','Other allowances and bonus ₹',450000],['deposit_interest','Interest from savings and deposits ₹',0],['other_income','Other income ₹',0,{hint:'Not capital gains'}],
    ['age','Age','<60',{options:[['<60','Below 60'],['60-80','60 to 79'],['80+','80 or more']]}],['professional_tax','Professional tax ₹',2500],['employer_nps','Employer NPS ₹',0,{hint:'Paid on top of the amounts above'}],
    ['rent_paid','Rent you pay ₹',0],['city','City you rent in','Other',{options:[...TAX.METRO_50,'Other'].map(c=>[c,c])}],
    ['sec123','Section 123 (old 80C) ₹',0,{hint:'EPF, PPF, ELSS, insurance; up to ₹1,50,000'}],['health_self','Health insurance ₹',0,{hint:'You, spouse and children'}],['home_loan_interest','Home-loan interest ₹',0,{hint:'Home you live in; up to ₹2,00,000'}],['nps_self_extra','Your own extra NPS ₹',0,{hint:'Up to ₹50,000'}]],
  run:v=>{const c=TAX.compare(v),N=c.new,O=c.old,get=(r,k)=>(r.lines.find(x=>x[0]===k)||[,0])[1],row=(l,f)=>[l,RS(f(N)),RS(f(O))];
    return {tiles:[[RS(N.tax),'new regime, tax for the year',c.better==='new'?'up':''],[RS(O.tax),'old regime, tax for the year',c.better==='old'?'up':''],[RS(c.saving),c.saving?`saved a year with the ${c.better} regime`:'difference: both regimes cost the same']],
      table:{title:'How it adds up',head:['','New regime','Old regime'],rows:[row('Gross salary',r=>get(r,'Gross salary')),row('Gross total income',r=>get(r,'Gross total income')),row('Deductions',r=>-r.deductions),row('Taxable income',r=>r.total_income),row('Tax on slabs',r=>r.slab_tax),row('Rebate',r=>-r.rebate),row('Surcharge',r=>r.surcharge),row('Cess (4%)',r=>r.cess),row('Tax a month',r=>r.tax/12)]},
      note:'Rent, section 123, health insurance, home-loan interest and your own NPS count only in the old regime. The <a href="#/tax">full version in the app</a> also covers parents\' health insurance, let-out homes, donations and disability, and can read a payslip.'}}}])}
({plan:planView,retire:retireView,loans:loansView,salary:salaryView,taxtools:taxtoolsView,corp:corpView,costs:costsView,sizing:sizingView,options:optionsView,tax:taxShort})[box.dataset.view]();
})();
