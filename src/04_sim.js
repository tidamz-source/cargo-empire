/* ===== simulation ===== */
let EV_QUEUE=[];          // événements à choix en attente (modales)
let OFFLINE=false;        // simulation hors-ligne : pas de modales, choix par défaut
const TODAY={inc:0,exp:0};
function earn(n,why){G.cash+=n;TODAY.inc+=n;G.stats.earned+=n;if(typeof onCash==='function')onCash(n,why);}
function spend(n,why){G.cash-=n;TODAY.exp+=n;if(typeof onCash==='function')onCash(-n,why);}

/* --- vitesse effective d'un vaisseau --- */
function shipSpeed(s){const M=MODELS[s.model],p=pilotById(s.pilot);let v=M.speed*(has('engines')?1.1:1);
  if(p){v*=1+0.03*(p.skill-1);if(p.traits.includes('fonceur'))v*=1.12;}return v;}
function shipCargo(s){return Math.round(MODELS[s.model].cargo*(has('holds')?1.15:1));}
function shipPax(s){return MODELS[s.model].pax;}
const canFly=s=>!!s.pilot&&s.state!=='broken'&&s.state!=='maint';

/* --- contrats --- */
function compFactor(sys){let f=1;for(const r of G.rivals){if(r.priceWar[sys]>0)f*=0.8;if(r.ally&&r.zone.includes(sys))f*=1.05;}
  if(G.sys[sys].infra.station)f*=1.25;if(G.mods.boom)f*=1.15;if(G.sys[sys].tax>0)f*=0.9;return f*(has('brokers')?1.08:1);}
function atWar(a,b){const fa=SYSM[a].fac,fb=SYSM[b].fac;return G.wars.some(w=>(w.a===fa&&w.b===fb)||(w.a===fb&&w.b===fa));}
function genContracts(init){
  for(const s of SYS){const n=(rnd()<0.55+s.pop*0.05?1:0)+(rnd()<0.12+s.pop*0.02?1:0);
    for(let i=0;i<n;i++){const c=mkContract(s.id,init);if(c)G.contracts.push(c);}}
  if(G.contracts.length>70)G.contracts.splice(0,G.contracts.length-70);}
function mkContract(from,init){
  const S0=SYSM[from];if(!seen(from))return null;const pool=SYS.filter(x=>x.id!==from&&seen(x.id));if(!pool.length)return null;let to=pick(pool).id;if(jumps(from,to)>4&&rnd()<0.6){const a=ADJ[from].filter(seen);if(a.length)to=pick(a);}
  const days=routeDays(from,to),j=jumps(from,to),roll=rnd();let c;
  const lawless=!FACTIONS[S0.fac].lawful||!FACTIONS[SYSM[to].fac].lawful;
  if(roll<0.14&&S0.pop>=4&&SYSM[to].pop>=3&&F('pax')){const weeks=rint(4,12),pax=pick([30,40,60,60,90,120,180,240]);
    const fare=Math.round(70+days*55);c={type:'pax',pax,weeks,fare,perTrip:pax*fare,reward:pax*fare};}
  else if(roll<0.26&&(lawless||atWar(from,to))&&F('contra')){const g=rnd()<0.5?'arms':'stims',qty=rint(4,30);
    c={type:'contra',good:g,qty,reward:Math.round(qty*GOODS[g].base*(2+days*0.8)*(atWar(from,to)?1.6:1)),risk:0.5};}
  else{const goods=Object.keys(GOODS).filter(g=>!GOODS[g].ill);
    const g=goods.sort((a,b)=>(G.sys[from].market[b].s-G.sys[from].market[b].d)-(G.sys[from].market[a].s-G.sys[from].market[a].d)+rnd()*1.6-0.8)[0];
    let qty=pick([8,12,20,30,40,40,60,80,110,160,240]);if(G.career){const mx=Math.max(12,...G.ships.map(s=>shipCargo(s)));if(rnd()<0.75)qty=pick([4,6,8,10,12,12,20,30,40,60,80,110,160,240].filter(q=>q<=mx));}let rw=qty*(0.6+days)*(55+GOODS[g].base*0.8)*(0.85+rnd()*0.35);
    const sh=G.sys[to].shortage;if(sh&&sh.g===g)rw*=1.6;
    const fac=rnd()<0.12&&FACTIONS[S0.fac].lawful&&F('lab')?S0.fac:null;if(fac)rw*=1.3;
    if(atWar(from,to)&&!init)return null;
    c={type:fac?'faction':'fret',fac,good:g,qty,reward:Math.round(rw)};}
  if(c.type==='fret'&&rnd()<0.18){c.express=true;c.reward*=1.5;}
  c.reward=Math.round(c.reward*compFactor(from)/10)*10;
  Object.assign(c,{id:uid(),from,to,fromSt:rint(0,9),toSt:rint(0,9),days,j,born:G.day,expire:G.day+rint(4,9),deadline:c.type==='pax'?null:c.express?G.day+Math.max(1,Math.round((days*1.25+0.8)*10)/10):G.day+Math.ceil(days*2.3+2+rnd()*3)});
  return c;}
const deG=g=>{const n=(GOODS[g]||{name:'marchandises'}).name.toLowerCase();return /^[aeiouhéèêàâîôû]/.test(n)?"d'"+n:'de '+n;};
const cTitle=c=>c.type==='pax'?`Ligne ${SYSM[c.from].name} ↔ ${SYSM[c.to].name}`:c.type==='contra'?`${c.qty} t ${deG(c.good)} sans manifeste`:`${c.qty} t ${deG(c.good)}`;
const cKind=c=>({fret:['Fret',PAL.teal],pax:['Passagers',PAL.coral],contra:['Contrebande',PAL.pink],faction:['Contrat '+(c.fac?FACTIONS[c.fac].short:''),'#c9a7ff']})[c.type];
function fitScore(s,c){if(!canFly(s)||s.state!=='idle'&&s.state!=='mine')return -1;
  const cap=c.type==='pax'?shipPax(s):shipCargo(s);if(cap<=0)return -1;
  if(c.type!=='pax'&&cap<c.qty)return -1;
  const dead=routeDays(s.loc,c.from)/shipSpeed(s),run=c.days/shipSpeed(s);
  if(c.deadline&&G.day+dead+run+0.5>c.deadline)return -1;
  const pay=c.type==='pax'?Math.min(cap,c.pax)*c.fare:c.reward;const cost=(dead+run)*(MODELS[s.model].upkeep+((pilotById(s.pilot)||{}).salary||0));
  return (pay-cost)/(dead+run+0.6);}
function estimate(s,c){const dead=routeDays(s.loc,c.from)/shipSpeed(s),run=c.days/shipSpeed(s);const cap=c.type==='pax'?shipPax(s):shipCargo(s);
  const pay=c.type==='pax'?Math.min(cap,c.pax)*c.fare:c.reward;return {eta:dead+run+0.45,dead,pay,net:pay-(dead+run)*(MODELS[s.model].upkeep+((pilotById(s.pilot)||{}).salary||0))};}
function assign(s,c){if(c.taken)return false;c.taken=s.id;G.contracts=G.contracts.filter(x=>x!==c);
  s.job={c,phase:'pickup',trips:0,until:c.type==='pax'?G.day+c.weeks*7:null};goTo(s,c.from);
  log(`${s.name} prend « ${cTitle(c)} ».`,'job');return true;}
function goTo(s,dest){s.path=route(s.loc,dest);s.seg=0;s.prog=0;s.state=s.path.length>1?'move':'arrive';if(s.path.length<=1)arrive(s);}
function shipPos(s){if(s.state==='move'&&s.path){const a=SYSM[s.path[s.seg]],b=SYSM[s.path[s.seg+1]];return {x:lerp(a.x,b.x,s.prog),y:lerp(a.y,b.y,s.prog),a,b};}
  const a=SYSM[s.loc];return {x:a.x,y:a.y,a,b:a};}

/* --- arrivée dans un système (étape ou destination) --- */
function nodeRisks(s,sys,final){const c=s.job&&s.job.c,p=pilotById(s.pilot);
  // pirates : blocus, systèmes sans loi
  let pir=(G.sys[sys].blockade>0?0.28:0)+(FACTIONS[SYSM[sys].fac].lawful?0.004:0.022);pir*=(G.career&&G.rank<2?0.3:1)*(has('shields')?0.55:1)*(p&&p.traits.includes('prudent')?0.7:1)*G.intensity;
  if(rnd()<pir)pirateAttack(s,sys);
  if(c&&c.type==='contra'&&FACTIONS[SYSM[sys].fac].lawful&&s.state!=='broken'){let ins=0.16*(1-MODELS[s.model].stealth)*(p&&p.traits.includes('passeur')?0.65:1)*(has('stealth')?0.75:1);
    if(rnd()<ins){const fine=Math.round(c.reward*0.6);spend(fine,'Amende de douane');G.rep[SYSM[sys].fac]-=12;s.job=null;s.cargo=null;
      log(`Douane à ${SYSM[sys].name} : ${s.name} est fouillé. Cargaison saisie, amende de ${fmtCr(fine)}.`,'bad');toast(`Douane à ${SYSM[sys].name} : cargaison saisie`,'bad');goIdle(s);return false;}}
  return true;}
function pirateAttack(s,sys){const p=pilotById(s.pilot),c=s.job&&s.job.c,val=c?(c.type==='pax'?c.perTrip:c.reward):20000;
  if(p&&p.traits.includes('tete')&&rnd()<0.55){p.xp+=40;p.morale=Math.min(100,p.morale+8);s.wear+=12;log(`${p.name} repousse des pirates près ${deS(sys)} !`,'good');toast(`${p.name} repousse les pirates`,'good');return;}
  if(G.career&&G.day<25)return;const ransom=Math.round(val*(G.career&&G.rank<2?0.22:0.35)+(G.career&&G.rank<2?400:8000));
  queueEvent({title:'Abordage pirate',icon:'skull',txt:`Des pirates encerclent ${s.name} près ${deS(sys)}. Ils exigent ${fmtCr(ransom)} pour laisser passer.`,
    choices:[{t:`Payer ${fmtCr(ransom)}`,f:()=>{spend(ransom,'Rançon');log(`Rançon payée pour ${s.name}.`,'bad');}},
      {t:'Tenter de fuir',f:()=>{if(rnd()<0.5+(has('shields')?0.2:0)){s.wear+=15;log(`${s.name} s'échappe de justesse.`,'good');toast(`${s.name} s'échappe`,'good');}
        else{s.wear+=40;if(c&&c.type!=='pax'){s.job=null;goIdle(s);}log(`${s.name} est pillé et endommagé.`,'bad');toast(`${s.name} pillé`,'bad');}}}],def:1});}
function arrive(s){
  const node=s.path?s.path[s.path.length-1]:s.loc;s.loc=node;s.path=null;if(G.career&&G.known[node]!==2){reveal(node,true);if(!OFFLINE){toast(`Nouveau système découvert : ${SYSM[node].name}`,'good');setTimeout(()=>mapFit(),50);}log(`Tu découvres ${SYSM[node].name}.`,'good');}
  if(!s.job){goIdle(s);return;}
  const j=s.job,c=j.c;
  if(j.phase==='pickup'){s.state='load';s.timer=0.25;j.phase='loading';return;}
  if(j.phase==='deliver'){
    if(c.type==='pax'){const p=pilotById(s.pilot);let earnt=Math.min(shipPax(s),c.pax)*c.fare*(p&&p.traits.includes('charmeur')?1.15:1)*(has('liners')?1.1:1)*(p&&p.traits.includes('star')?1.08:1);
      if(G.sys[node].infra.station)earnt*=1.1;earnt=Math.round(earnt);earn(earnt,'Passagers');if(!OFFLINE)floater(node,'+'+fmtCr(earnt));s.earned+=earnt;markDel(node,1);j.trips++;
      if(G.day>=j.until){log(`Ligne ${SYSM[c.from].name} ↔ ${SYSM[c.to].name} terminée : ${j.trips} trajets.`,'good');s.job=null;goIdle(s);G.rep[SYSM[c.from].fac]+=3;return;}
      // retour
      const back=node===c.to?c.from:c.to;s.state='load';s.timer=0.2;j.next=back;j.phase='loading';return;}
    s.state='load';s.timer=0.2;j.phase='unloading';return;}}
function finishDelivery(s){const j=s.job,c=j.c,p=pilotById(s.pilot);let pay=c.reward;const late=c.deadline&&G.day>c.deadline;
  if(late)pay=Math.round(pay*0.6);if(p&&p.traits.includes('star'))pay=Math.round(pay*1.08);
  earn(pay,c.type==='contra'?'Contrebande':'Livraison');s.earned+=pay;G.stats.deliv++;markDel(c.to,1);markDel(c.from,0.5);
  const fac=SYSM[c.to].fac;if(c.type==='faction')G.rep[c.fac]+=8*(has('lobby')?1.5:1);else if(c.type!=='contra')G.rep[fac]+=1.2*(has('lobby')?1.5:1);else{G.rep.frat+=2;}
  if(p){p.xp+=20*(has('training')?1.5:1);if(p.xp>=100*p.skill&&p.skill<5){p.skill++;p.xp=0;log(`${p.name} passe niveau ${p.skill}.`,'good');}}
  log(`${s.name} livre à ${SYSM[c.to].name} : ${fmtCr(pay,true)}${late?' (en retard)':''}.`,late?'warn':'good');
  if(typeof onDeliver==='function')onDeliver(s,pay,c);if(!OFFLINE)floater(c.to,'+'+fmtCr(pay));
  s.job=null;goIdle(s);}
function markDel(sys,n){const d=G.sys[sys].del;d.p=(d.p||0)+n;}
function goIdle(s){s.state='idle';s.path=null;s.job=null;s.cargo=null;}

/* --- ordres automatiques : un pilote en auto choisit son prochain contrat --- */
function autoDispatch(s){if(!s.auto||!canFly(s)||s.state!=='idle')return;const pl=pilotById(s.pilot);
  if(pl&&pl.work>24){s.state='rest';s.timer=1.5;pl.work=0;pl.morale=Math.min(100,pl.morale+6);return;}
  if(s.wear>70){sendMaint(s,true);return;}
  if(MODELS[s.model].mine>0&&G.sys[s.loc].infra.depot&&SYSM[s.loc].res.length){s.state='mine';return;}
  let best=null,bs=0;const lim=has('dispatch')?1:0.6;
  for(const c of G.contracts){if(c.type==='contra'&&!s.allowContra)continue;const sc=fitScore(s,c)*(has('dispatch')?1:0.85+rnd()*0.3)*(routeDays(s.loc,c.from)>3*lim+1?0.6:1);if(sc>bs){bs=sc;best=c;}}
  if(best&&bs>0)assign(s,best);}
function sendMaint(s,auto){if(s.state==='move'||s.state==='load')return false;const ws=G.sys[s.loc].infra.workshop;
  const cost=Math.round(MODELS[s.model].price*0.025*(ws?0.6:1)*(0.4+s.wear/100));spend(cost,'Révision');s.state='maint';s.timer=ws?1:2;s.job=null;
  log(`${s.name} en révision à ${SYSM[s.loc].name} (${fmtCr(cost)}).`,'info');return true;}

/* --- boucle continue --- */
function tick(dtDays){
  const d0=Math.floor(G.day);G.day+=dtDays;
  for(const s of G.ships){
    if(s.state==='move'){const a=s.path[s.seg],b=s.path[s.seg+1];s.prog+=dtDays*shipSpeed(s)/linkDays(a,b);
      const p=pilotById(s.pilot);s.wear=Math.min(100,s.wear+dtDays*1.15/MODELS[s.model].rel*(p&&p.traits.includes('mecano')?0.65:1));
      if(rnd()<dtDays*Math.pow(Math.max(0,(s.wear-45)/55),2)*0.35*(has('predict')?0.6:1)*(p&&p.traits.includes('prudent')?0.7:1)){breakDown(s);continue;}
      if(s.prog>0.2&&s.prog<0.7&&!s._enc&&rnd()<dtDays*0.9){s._enc=1;if(G.career)encounter(s);}
      if(s.prog>=1){s.prog=0;s.seg++;s.loc=b;s._enc=0;if(s.extra&&s.seg>=s.path.length-1){earn(s.extra,'Revente');if(!OFFLINE)floater(b,'+'+fmtCr(s.extra));s.extra=0;}const fin=s.seg>=s.path.length-1;if(!nodeRisks(s,b,fin))continue;if(fin)arrive(s);}}
    else if(s.state==='load'||s.state==='maint'||s.state==='broken'||s.state==='rest'){s.timer-=dtDays;if(s.timer<=0){
      if(s.state==='rest'){s.state='idle';continue;}
      if(s.state==='maint'){s.wear=0;s.state='idle';toast(`${s.name} sort de révision`,'good');}
      else if(s.state==='broken'){s.wear=55;s.state='idle';log(`${s.name} est réparé.`,'info');}
      else{const j=s.job;if(!j){goIdle(s);continue;}
        if(j.phase==='loading'){if(j.c.type==='pax'){j.phase='deliver';goTo(s,j.next||j.c.to);}else{j.phase='deliver';s.cargo={g:j.c.good,q:j.c.qty};goTo(s,j.c.to);}}
        else if(j.phase==='unloading')finishDelivery(s);}}}
    else if(s.state==='mine'){const S0=G.sys[s.loc];if(!S0.infra.depot||!SYSM[s.loc].res.length){s.state='idle';continue;}
      const g=SYSM[s.loc].res[0];S0.depot[g]=(S0.depot[g]||0)+dtDays*MODELS[s.model].mine*5*(has('deepmine')?1.4:1);s.wear=Math.min(100,s.wear+dtDays*0.5);}
    if(s.state==='idle')autoDispatch(s);}
  // vaisseaux rivaux (visuels)
  for(const r of G.rivals)for(const v of r.vis){v.t+=dtDays*v.sp/Math.max(0.6,linkDays(v.a,v.b));if(v.t>=1){v.a=v.b;const opts=ADJ[v.a].filter(x=>r.zone.includes(x)||rnd()<0.25);v.b=pick(opts.length?opts:ADJ[v.a]);v.t=0;}}
  // recherche
  if(G.research.cur&&G.research.budget>0){const T=TECH.find(t=>t.id===G.research.cur);G.research.prog+=dtDays*G.research.budget/500;
    if(G.research.prog>=T.cost){G.research.done.push(T.id);G.research.cur=null;G.research.prog=0;log(`Recherche terminée : ${T.name}.`,'good');toast(`Recherche terminée : ${T.name}`,'good');blip('ok');
      const nx=TECH.find(t=>!G.research.done.includes(t.id)&&t.pre.every(has));if(nx)G.research.cur=nx.id;}}
  const d1=Math.floor(G.day);for(let d=d0+1;d<=d1;d++)daily(d);}
function breakDown(s){s.state='broken';s.timer=3;const cost=Math.round(15000+MODELS[s.model].price*0.02);spend(cost,'Panne');
  if(s.path){s.loc=s.prog>0.5?s.path[s.seg+1]:s.path[s.seg];}s.path=null;
  if(s.job&&s.job.c.type!=='pax'){log(`${s.name} tombe en panne : contrat perdu, remorquage ${fmtCr(cost)}.`,'bad');s.job=null;}else{log(`${s.name} tombe en panne (${fmtCr(cost)}).`,'bad');s.job=null;}
  toast(`${s.name} en panne`,'bad');blip('bad');buzz(30);}

/* --- quotidien --- */
function daily(day){
  // salaires, entretien, recherche, infrastructures
  let sal=0;for(const p of G.pilots)sal+=p.salary;spend(sal,'Salaires');
  let up=0;for(const s of G.ships)up+=MODELS[s.model].upkeep*(s.state==='idle'||s.state==='mine'?0.5:1);
  for(const id in G.sys)for(const k in G.sys[id].infra)up+=G.sys[id].infra[k]*INFRA[k].upkeep;spend(up,'Entretien');
  if(G.research.cur&&G.research.budget)spend(G.research.budget,'Recherche');
  // marchés
  for(const s of SYS){const S0=G.sys[s.id];for(const g in S0.market){const m=S0.market[g];m.s+=(m.s0-m.s)*0.08+(rnd()-0.5)*0.06;m.d+=(m.d0-m.d)*0.08+(rnd()-0.5)*0.06;m.s=Math.max(0.15,m.s);m.d=Math.max(0.15,m.d);}
    if(S0.blockade>0)S0.blockade--;if(S0.shortage&&--S0.shortage.days<=0)S0.shortage=null;if(S0.tax>0)S0.tax--;
    // dépôt : mine, usine, vente locale
    if(S0.infra.depot){const res=s.res[0];if(S0.infra.mine&&res)S0.depot[res]=(S0.depot[res]||0)+S0.infra.mine*120*(has('deepmine')?1.4:1);
      if(S0.infra.factory&&S0.recipe){const R=RECIPES[S0.recipe],have=S0.depot[R.in]||0,cap=S0.infra.factory*70*(has('automate')?1.5:1),use=Math.min(have,cap*R.ratio);
        if(use>0){S0.depot[R.in]-=use;S0.depot[S0.recipe]=(S0.depot[S0.recipe]||0)+use/R.ratio;}}
      for(const g in S0.depot){if(S0.factory&&S0.recipe&&g===RECIPES[S0.recipe].in)continue;if(S0.infra.factory&&S0.recipe&&g===RECIPES[S0.recipe].in)continue;
        const q=Math.min(S0.depot[g],400);if(q<1)continue;const pr=priceOf(s.id,g);earn(Math.round(q*pr*0.92),'Ventes du dépôt');S0.depot[g]-=q;S0.market[g].s+=q/400;}}
    if(S0.infra.station)earn(6000+s.pop*1500,'Loyers de station');
    // parts de marché glissantes
    S0.del.p=(S0.del.p||0)*0.967;S0.del.ind=(S0.del.ind||0)*0.967+s.pop*0.12;for(const r of G.rivals){if(r.zone.includes(s.id)||rnd()<0.08)S0.del[r.id]=(S0.del[r.id]||0)*0.967+r.ships*(r.zone.includes(s.id)?0.11:0.02)*(0.6+rnd()*0.8)/Math.max(1,r.zone.length/3);else S0.del[r.id]=(S0.del[r.id]||0)*0.967;}}
  // contrats : expiration, nouveaux, rivaux qui en prennent
  G.contracts=G.contracts.filter(c=>c.expire>day);genContracts();
  if(F('rivals'))for(const r of G.rivals){if(r.ally)continue;const n=Math.round(r.ships*0.35*r.aggr+rnd());for(let i=0;i<n;i++){const cs=G.contracts.filter(c=>r.zone.includes(c.from));if(cs.length){const c=pick(cs);G.contracts=G.contracts.filter(x=>x!==c);}}}
  // pilotes
  for(const p of G.pilots){if(p.me)continue;const s=shipById(p.ship);const busy=s&&(s.state==='move'||s.state==='load');p.work=busy?p.work+1:Math.max(0,p.work-3);
    let tgt=55+(p.salary/expectSal(p)-1)*90+(has('training')?10:0)-clamp((p.work-20)*1.2,0,25)+(p.traits.includes('fidele')?10:0);
    p.morale+=(tgt-p.morale)*(p.traits.includes('raleur')?0.12:0.06);p.morale=clamp(p.morale,p.traits.includes('fidele')?30:0,100);
    if(p.leave>0){p.leave--;}
    if(p.morale<18&&!p.traits.includes('fidele')&&rnd()<0.04){quitPilot(p,'démissionne, à bout');}}
  const HP=G.pilots.filter(p=>!p.me);const avgM=HP.length?HP.reduce((a,p)=>a+p.morale,0)/HP.length:70;
  if(HP.length>=3&&avgM<34&&rnd()<0.05)strike();
  // rivaux
  if(F('rivals'))for(const r of G.rivals)rivalDay(r,day);
  if(day%7===0)weekly(day);
  // événements
  if(G.evOn&&rnd()<0.075*G.intensity*(G.career&&G.rank<2?0.4:1))randomEvent();
  // guerres
  G.wars=G.wars.filter(w=>--w.days>0);for(const k in G.mods)if(--G.mods[k]<=0)delete G.mods[k];
  // compta
  G.ledger.push({day,inc:TODAY.inc,exp:TODAY.exp});if(G.ledger.length>120)G.ledger.shift();TODAY.inc=0;TODAY.exp=0;
  updShares();G.hist.value.push(Math.round(coValue()));G.hist.cash.push(Math.round(G.cash));if(G.hist.value.length>360){G.hist.value.shift();G.hist.cash.shift();}
  // faillite
  if(G.cash<0){G.flags.neg=(G.flags.neg||0)+1;if(G.flags.neg===7||G.flags.neg===14)toast(`Trésorerie négative depuis ${G.flags.neg} jours : faillite à 21 jours`,'bad');
    if(G.flags.neg>=21)gameOver(false,'Faillite','Ta trésorerie est restée dans le rouge trois semaines. Les créanciers saisissent la flotte.');}else G.flags.neg=0;
  scenarioCheck();if(G.career)careerCheck();if(!OFFLINE&&day%2===0)saveGame();}
function weekly(day){
  // prêts
  for(const l of G.loans){if(G.cash<l.pay){G.credit=Math.max(0,G.credit-15);spend(Math.round(l.pay*0.03),'Pénalité de retard');log('Échéance de prêt payée dans le rouge : ta note de crédit baisse.','bad');}
    spend(l.pay,'Remboursement de prêt');l.left--;}
  const done=G.loans.filter(l=>l.left<=0);if(done.length){G.credit=Math.min(100,G.credit+8*done.length);log('Prêt soldé. Ta note de crédit remonte.','good');}G.loans=G.loans.filter(l=>l.left>0);
  // subventions de factions
  for(const f in FACTIONS){if(G.rep[f]<25)continue;let n=0;for(const s of SYS)if(s.fac===f)n+=G.sys[s.id].del.p||0;
    if(n>=3){const sub=Math.round(Math.min(90000,n*1600*G.rep[f]/25));earn(sub,'Subvention');log(`Subvention ${FACTIONS[f].de} : ${fmtCr(sub,true)}.`,'good');}}
  for(const f in G.rep)G.rep[f]=clamp(G.rep[f]*0.99,-100,100);
  genUsed();
  // vivier de pilotes
  G.pool.splice(0,2);while(G.pool.length<5)G.pool.push(mkPilot(rint(1,4)));
  // OPA hostile si tu ne contrôles plus ta compagnie
  if(G.shares.ownShares/G.shares.total<0.5){const r=G.rivals.filter(r=>!r.ally).sort((a,b)=>b.cash-a.cash)[0];
    if(r&&r.cash>coValue()*0.25&&rnd()<0.3)hostileBid(r);}
  // scénario 2 : parts de marché
  if(G.scen==='s2'){}
}
function shareOf(sys){const d=G.sys[sys].del;let t=(d.p||0)+(d.ind||0);for(const r of G.rivals)t+=d[r.id]||0;return t>0?(d.p||0)/t:0;}
function leaderOf(sys){const d=G.sys[sys].del;let best='p',bv=d.p||0;for(const r of G.rivals)if((d[r.id]||0)>bv){bv=d[r.id];best=r.id;}return bv>0.05&&bv>(d.ind||0)?best:null;}
function updShares(){const S=G.shares;S.price=Math.max(0.5,coValue()/S.total*(G.mods.krach?0.8:1)*(0.97+rnd()*0.06));S.hist.push(+S.price.toFixed(2));if(S.hist.length>120)S.hist.shift();
  for(const r of G.rivals){r.price=Math.max(0.5,rivalValue(r)/1e6*(G.mods.krach?0.8:1)*(0.95+rnd()*0.1));r.hist.push(+r.price.toFixed(2));if(r.hist.length>120)r.hist.shift();}}

/* --- rivaux --- */
function rivalDay(r,day){let pz=0;for(const z of r.zone)pz+=shareOf(z);pz/=r.zone.length;
  r.cash+=r.ships*(5400*(0.7+rnd()*0.6)*(1-pz*0.7))-r.ships*2700;if(G.mods.krach)r.cash-=r.ships*800;
  if(r.cash>2.4e6&&r.ships<Math.min(28,6+day/25)&&rnd()<0.08){r.ships++;r.cash-=820000;r.vis.push(mkVis(r));log(`${r.name} achète un nouveau vaisseau.`,'info');}
  if(r.cash<0&&r.ships>2&&rnd()<0.1){r.ships--;r.cash+=400000;r.vis.pop();}
  for(const k in r.priceWar)if(--r.priceWar[k]<=0)delete r.priceWar[k];
  if(r.ally){r.rivalry=0;return;}
  r.rivalry=clamp(r.rivalry+(pz>0.22?pz*2.2:-0.6)+(r.zone.includes(G.hq)?0.5:0),0,100);
  if(day%5!==0)return;const roll=rnd()*r.aggr;
  if(r.rivalry>35&&roll>0.25){const z=pick(r.zone);r.priceWar[z]=12;log(`${r.name} lance une guerre des prix à ${SYSM[z].name} : contrats −20 %.`,'warn');toast(`Guerre des prix à ${SYSM[z].name}`,'warn');}
  else if(r.rivalry>60&&roll>0.3){const tg=G.ships.filter(s=>r.zone.includes(s.loc)&&s.state!=='broken');
    if(tg.length&&rnd()<0.6){const s=pick(tg);s.wear=Math.min(100,s.wear+35);log(`Sabotage : ${s.name} a été trafiqué à ${SYSM[s.loc].name}. Soupçons sur ${r.name}.`,'bad');toast(`Sabotage sur ${s.name}`,'bad');}
    else{const p=G.pilots.filter(p=>p.morale<55&&!p.traits.includes('fidele')).sort((a,b)=>b.skill-a.skill)[0];
      if(p)queueEvent({title:'Débauchage',icon:'crew',txt:`${r.name} propose un pont d'or à ${p.name} (niveau ${p.skill}). Pour le garder, il faut l'augmenter de 40 %.`,
        choices:[{t:`Augmenter à ${fmtCr(p.salary*1.4)}/j`,f:()=>{p.salary=Math.round(p.salary*1.4/10)*10;p.morale=Math.min(100,p.morale+25);}},{t:'Le laisser partir',f:()=>quitPilot(p,`part chez ${r.name}`)}],def:1});}}
  else if(r.rivalry>80&&roll>0.3){const f=SYSM[pick(r.zone)].fac;G.rep[f]-=10;log(`${r.name} fait du lobbying contre toi auprès ${FACTIONS[f].de}.`,'warn');}}
function proposeAlliance(r){const ok=r.rivalry<30&&coValue()>rivalValue(r)*0.5;if(ok){r.ally=true;r.rivalry=0;r.priceWar={};log(`Alliance signée avec ${r.name}.`,'good');}else{r.rivalry=Math.min(100,r.rivalry+8);}return ok;}
function buyRivalShares(r,frac){const cost=Math.round(r.price*1e6*frac*(1+r.ownedByPlayer*0.6));if(G.cash<cost)return false;spend(cost,'Achat d\'actions');r.ownedByPlayer+=frac;r.rivalry=Math.min(100,r.rivalry+frac*120);
  r.price*=1+frac*0.4;if(r.ownedByPlayer>0.5)takeover(r);return true;}
function sellRivalShares(r,frac){frac=Math.min(frac,r.ownedByPlayer);if(frac<=0)return;earn(Math.round(r.price*1e6*frac*0.97),'Vente d\'actions');r.ownedByPlayer-=frac;}
function takeover(r){const n=Math.max(1,Math.round(r.ships*0.6));for(let i=0;i<n;i++){const m=pick(['workhorse','workhorse','kestrel','lumen','hauler']);const s=addShip(m,r.home,null);s.auto=true;s.wear=rint(20,50);}
  earn(Math.round(Math.max(0,r.cash)*0.3),'Trésorerie rachetée');G.rivals=G.rivals.filter(x=>x!==r);G.flags['took_'+r.id]=1;
  for(const s of SYS){const d=G.sys[s.id].del;d.p=(d.p||0)+(d[r.id]||0);delete d[r.id];}
  log(`OPA réussie : ${r.name} est à toi. ${n} vaisseaux rejoignent ta flotte, sans pilotes.`,'good');
  queueEvent({title:'OPA réussie',icon:'flag',txt:`${r.name} passe sous ton contrôle. ${n} vaisseaux rejoignent ta flotte à ${SYSM[r.home].name}. Recrute des pilotes pour les faire voler.`,choices:[{t:'Parfait',f:()=>{}}],def:0,good:true});}
function hostileBid(r){const need=Math.round(G.shares.price*G.shares.total*0.06);
  queueEvent({title:'OPA hostile',icon:'alert',txt:`${r.name} rachète tes actions en Bourse. Tu ne détiens plus que ${fmtPct(G.shares.ownShares/G.shares.total)} de ta compagnie. Rachète des titres pour repasser au-dessus de 50 %, ou tu perds la main.`,
    choices:[{t:`Racheter 6 % (${fmtCr(need)})`,f:()=>{if(G.cash>=need){spend(need,'Rachat d\'actions');G.shares.ownShares+=G.shares.total*0.06;}else gameOver(false,'Évincé','Faute de trésorerie, '+r.name+' prend le contrôle de ta compagnie.');}},
      {t:'Laisser faire',f:()=>gameOver(false,'Évincé',r.name+' prend le contrôle de ta compagnie. Le conseil te remercie.')}],def:0});}

/* --- pilotes --- */
function quitPilot(p,why){const s=shipById(p.ship);if(s){s.pilot=null;if(s.state==='move'||s.state==='load'){}else goIdle(s);}G.pilots=G.pilots.filter(x=>x!==p);log(`${p.name} ${why}.`,'bad');toast(`${p.name} ${why}`,'bad');}
function strike(){const bonus=G.pilots.reduce((a,p)=>a+p.salary*8,0);
  queueEvent({title:'Grève des pilotes',icon:'crew',txt:`Le moral est au plus bas. Les pilotes menacent de clouer la flotte au sol trois jours. Une prime de ${fmtCr(bonus)} calmerait les esprits.`,
    choices:[{t:`Verser la prime`,f:()=>{spend(bonus,'Prime');for(const p of G.pilots)p.morale=Math.min(100,p.morale+22);}},
      {t:'Laisser la grève',f:()=>{for(const s of G.ships)if(s.state==='idle'){s.state='broken';s.timer=3;}for(const p of G.pilots)p.morale+=6;log('Grève : la flotte reste à quai.','bad');}}],def:1});}

/* --- événements aléatoires --- */
function randomEvent(){let r=rnd();if(G.career&&G.rank<2&&(r<0.08||(r>=0.32&&r<0.6)))r=0.62+rnd()*0.3;if(G.career&&G.rank<3&&r>=0.94)r=0.9;
  if(r<0.18){const s=pick(SYS.filter(x=>!FACTIONS[x.fac].lawful||rnd()<0.3));G.sys[s.id].blockade=rint(6,12);log(`Blocus pirate à ${s.name} !`,'bad');toast(`Blocus pirate à ${s.name}`,'bad');}
  else if(r<0.32){const g=pick(['food','meds','chips','he3','alloy','silk']),s=pick(SYS);G.sys[s.id].shortage={g,days:15};for(const n of ADJ[s.id])if(rnd()<0.5)G.sys[n].shortage={g,days:12};
    log(`Pénurie ${deG(g)} autour de ${s.name} : prix et contrats en hausse.`,'warn');toast(`Pénurie ${deG(g)}`,'warn');}
  else if(r<0.38&&!G.mods.krach){G.mods.krach=30;for(const rv of G.rivals)rv.cash*=0.9;log('Krach boursier : actions −20 %, crédits plus chers pendant 30 jours.','bad');
    queueEvent({title:'Krach à la Bourse de Néon Prime',icon:'finance',txt:'Les marchés s\'effondrent. Ton action et celles des rivaux plongent pendant un mois. Bonne nouvelle : c\'est le moment d\'acheter des titres rivaux.',choices:[{t:'Compris',f:()=>{}}],def:0});}
  else if(r<0.46&&!G.mods.boom){G.mods.boom=20;log('Embellie économique : contrats +15 % pendant 20 jours.','good');toast('Embellie : contrats +15 %','good');}
  else if(r<0.54){const L=Object.keys(FACTIONS).filter(f=>FACTIONS[f].lawful);const a=pick(L),b=pick(L.filter(x=>x!==a));if(!G.wars.length){G.wars.push({a,b,days:rint(20,40)});
    log(`Guerre entre ${FACTIONS[a].the} et ${FACTIONS[b].the} : embargo, la contrebande paie double.`,'warn');
    queueEvent({title:'Embargo',icon:'flag',txt:`${cap(FACTIONS[a].the)} et ${FACTIONS[b].the} se déclarent la guerre. Plus de fret légal entre leurs systèmes ; la contrebande entre eux paie double. Chaque camp attend que tu choisisses.`,
      choices:[{t:`Soutenir ${FACTIONS[a].the}`,f:()=>{G.rep[a]+=15;G.rep[b]-=15;}},{t:`Soutenir ${FACTIONS[b].the}`,f:()=>{G.rep[b]+=15;G.rep[a]-=15;}},{t:'Rester neutre',f:()=>{}}],def:2});}}
  else if(r<0.6){const f=pick(Object.keys(FACTIONS));for(const s of SYS)if(s.fac===f)G.sys[s.id].tax=30;log(`${cap(FACTIONS[f].the)} relève${f==='build'||f==='free'?'nt':''} ses taxes : contrats −10 % chez elle.`,'warn');}
  else if(r<0.88&&G.pilots.some(p=>!p.me))pilotStory();
  else if(r<0.88){}
  else if(r<0.94){const s=pick(G.ships.filter(s=>s.state==='move'));if(s){const v=rint(20,90)*1000;earn(v,'Épave récupérée');log(`${s.name} récupère une épave dérivante : ${fmtCr(v,true)}.`,'good');toast(`Épave récupérée : ${fmtCr(v,true)}`,'good');}}
  else{const f=pick(Object.keys(FACTIONS).filter(f=>FACTIONS[f].lawful));const s=pick(SYS.filter(x=>x.fac===f));const c=mkContract(s.id);if(c&&c.type==='fret'){c.type='faction';c.fac=f;c.reward=Math.round(c.reward*1.5);c.expire=G.day+10;G.contracts.push(c);
    log(`${cap(FACTIONS[f].the)} publie${f==='build'?'nt':''} un contrat d'État bien payé à ${s.name}.`,'good');}}}
function pilotStory(){const P=G.pilots.filter(p=>!p.me),p=pick(P),r=rnd();
  if(r<0.22&&P.length>1){const q=pick(P.filter(x=>x!==p));p.morale=Math.min(100,p.morale+15);q.morale=Math.min(100,q.morale+15);log(`On dit que ${p.name} et ${q.name} se sont rapprochés pendant l'escale. Le moral grimpe.`,'good');}
  else if(r<0.45)queueEvent({title:'Demande d\'augmentation',icon:'crew',txt:`${p.name} estime valoir plus que ${fmtCr(p.salary)} par jour et demande 25 % de plus.`,
    choices:[{t:'Accepter',f:()=>{p.salary=Math.round(p.salary*1.25/10)*10;p.morale=Math.min(100,p.morale+20);}},{t:'Refuser',f:()=>{p.morale-=25;}}],def:1});
  else if(r<0.62)queueEvent({title:'Mal du pays',icon:'crew',txt:`${p.name} n'a pas revu sa famille depuis des mois et demande cinq jours de congé.`,
    choices:[{t:'Accorder le congé',f:()=>{p.leave=5;p.morale=Math.min(100,p.morale+30);const s=shipById(p.ship);if(s&&(s.state==='idle'||s.state==='mine')){s.state='broken';s.timer=5;}}},{t:'Refuser',f:()=>{p.morale-=20;}}],def:0});
  else if(r<0.8){p.xp+=50;G.rep[SYSM[G.hq].fac]+=4;log(`${p.name} porte secours à un cargo en détresse. La presse en parle.`,'good');toast(`${p.name}, héros du jour`,'good');}
  else{const s=shipById(p.ship);if(s){s.wear=Math.min(100,s.wear+20);}log(`${p.name} a « emprunté » ${s?s.name:'un vaisseau'} pour une course de nuit. Usure en plus.`,'warn');}}
function queueEvent(e){if(OFFLINE){try{e.choices[e.def||0].f();}catch(err){}log(e.title+' : '+(e.choices[e.def||0].t)+' (réglé en ton absence).','info');return;}EV_QUEUE.push(e);if(typeof onEvent==='function')onEvent();}

/* --- scénario --- */
function scenarioCheck(){if(G.over)return;const sc=SCENARIOS.find(s=>s.id===G.scen);
  if(G.scen==='s2'){const ok=['corvus','lumen','kest'].every(z=>leaderOf(z)==='p');G.flags.s2streak=ok?(G.flags.s2streak||0)+1:0;}
  if(!sc)return;if(sc.check(G)){unlock(SCENARIOS[SCENARIOS.indexOf(sc)+1]?SCENARIOS[SCENARIOS.indexOf(sc)+1].id:'s1');gameOver(true,'Objectif atteint',`${sc.name} : ${sc.goal.charAt(0).toLowerCase()+sc.goal.slice(1)} en ${Math.ceil(G.day)} jours.`);}
  else if(G.day>=sc.limit)gameOver(false,'Temps écoulé',`${sc.name} : l'objectif n'a pas été atteint à temps. Tu peux continuer en bac à sable ou retenter.`);}
function gameOver(win,title,txt){if(G.over)return;G.over={win,title,txt};if(typeof onGameOver==='function')onGameOver(win,title,txt);}

/* --- hors-ligne : la compagnie tourne pendant ton absence (plafond 8 h) --- */
function offlineCatchUp(){const h=Math.min(OFFLINE_CAP_H,(Date.now()-(G.savedAt||Date.now()))/3.6e6);if(h<0.05)return null;
  const days=h*OFFLINE_DAY_PER_H,c0=G.cash,d0=G.stats.deliv,j0=G.journal.length;OFFLINE=true;let left=days;
  while(left>0&&!G.over){const st=Math.min(0.05,left);tick(st);left-=st;}OFFLINE=false;
  return {h,days,cash:G.cash-c0,deliv:G.stats.deliv-d0,log:G.journal.slice(j0).slice(-8)};}

/* --- vaisseaux d'occasion (moins chers, déjà usés) --- */
function genUsed(){const L=['kestrel','kestrel','workhorse','workhorse','lumen','scrapclaw'].concat(G.rank>=2?['hauler','voidstalker']:[]);G.used=[];
  for(let i=0;i<3;i++){const m=i===0?'kestrel':pick(L);if(MODELS[m].tech&&!has(MODELS[m].tech)&&G.rank<2)continue;const f=0.3+rnd()*0.18;G.used.push({id:uid(),model:m,price:Math.round(MODELS[m].price*f/1000)*1000,wear:rint(35,62),seller:pick(['un ferrailleur de Forge Rouille','une veuve de convoyeur','la Guilde (saisie)','un pilote à la retraite','Kael & Fils (reprise)'])});}}
/* --- abandon d'une mission --- */
function abandonJob(s){const j=s.job;if(!j)return;const c=j.c;
  if(c.type==='pax'){j.until=G.day;log(`${s.name} terminera la ligne après ce trajet.`,'info');return 'line';}
  const pen=j.phase==='deliver'||j.phase==='unloading'?Math.round(c.reward*0.25):0;if(pen)spend(pen,'Dédit');G.rep[SYSM[c.from].fac]-=2;
  s.job=null;s.cargo=null;if(s.state==='move'&&s.path)s.path=s.path.slice(0,s.seg+2);else if(s.state==='load')goIdle(s);
  log(`${s.name} abandonne « ${cTitle(c)} »${pen?` (dédit ${fmtCr(pen)})`:''}.`,'warn');return pen;}
/* --- rencontres en route : des choix pendant les trajets --- */
let ENC_CD=0;
function encounter(s){if(OFFLINE||G.demo||G.day<ENC_CD||!$('#modal').classList.contains('hidden'))return;const p=pilotById(s.pilot);if(!(p&&p.me)&&G.rank>=2)return;
  ENC_CD=G.day+1.2;const a=SYSM[s.path[s.seg]],b=SYSM[s.path[s.seg+1]],L=linkDays(a.id,b.id),delay=d=>{s.prog=Math.max(-0.5,s.prog-d*shipSpeed(s)/L);};
  const c=s.job&&s.job.c,dest=SYSM[s.path[s.path.length-1]].name,r=rnd(),who=p&&p.me?'Ton':s.name+' :';
  const E=[
   ()=>({title:'Appel de détresse',icon:'alert',txt:`Une navette de mineurs dérive entre ${a.name} et ${b.name}. Les remorquer te ferait perdre une demi-journée.`,
     choices:[{t:'Les secourir',f:()=>{delay(0.5);const g=rint(2,8)*1000;earn(g,'Récompense');G.rep[a.fac]+=4;toast(`Les mineurs te remercient : ${fmtCr(g,true)}`,'good');}},{t:'Continuer ta route',f:()=>{}}],def:1}),
   ()=>({title:'Raccourci',icon:'map',txt:`Une nébuleuse coupe la route vers ${b.name}. La traverser fait gagner du temps, mais secoue la coque.`,
     choices:[{t:'Couper par la nébuleuse',f:()=>{s.prog=Math.min(0.98,s.prog+0.45);s.wear=Math.min(100,s.wear+12);toast('Traversée réussie, coque secouée','warn');}},{t:'Rester sur la route balisée',f:()=>{}}],def:1}),
   ()=>{const v=rint(3,7)*1000;return {title:'Une caisse en plus',icon:'box',txt:`Au ravitaillement, un inconnu te propose ${fmtCr(v)} pour déposer une caisse sans étiquette à ${dest}. La douane pourrait la trouver.`,
     choices:[{t:'Accepter la caisse',f:()=>{if(FACTIONS[SYSM[s.path[s.path.length-1]].fac].lawful&&rnd()<0.3){spend(Math.round(v*0.8),'Amende');toast('Douane : la caisse est saisie, amende','bad');}else{earn(v,'Caisse livrée');toast(`Caisse livrée : ${fmtCr(v,true)}`,'good');}}},{t:'Refuser',f:()=>{}}],def:1};},
   ()=>({title:'Épave dérivante',icon:'spark',txt:`Les capteurs repèrent une épave près de ${b.name}. La fouiller prend quelques heures.`,
     choices:[{t:'Fouiller l\'épave',f:()=>{delay(0.3);if(rnd()<0.75){const g=rint(2,9)*1000;earn(g,'Récupération');toast(`Pièces revendables : ${fmtCr(g,true)}`,'good');}else{s.wear=Math.min(100,s.wear+10);toast('Piège à pillards : coque abîmée','bad');}}},{t:'Passer ton chemin',f:()=>{}}],def:1}),
   ()=>({title:'Contrôle de patrouille',icon:'flag',txt:`Une patrouille ${FACTIONS[b.fac].de} veut inspecter ta soute. Ça prendra du temps… à moins d'un petit geste.`,
     choices:[{t:'Laisser inspecter',f:()=>{delay(0.25);G.rep[b.fac]+=1;}},{t:'Glisser 1 500 cr',f:()=>{spend(1500,'Pot-de-vin');G.rep[b.fac]-=2;}}],def:0}),
   ()=>({title:'Voyant rouge',icon:'wrench',txt:`Un injecteur fatigue. Tu peux bricoler toi-même ou payer un remorqueur rapide.`,
     choices:[{t:'Bricoler (usure +8)',f:()=>{s.wear=Math.min(100,s.wear+8);delay(0.15);}},{t:'Payer 2 000 cr',f:()=>{spend(2000,'Dépannage');}}],def:0}),
   ()=>{if(!c||c.type!=='fret')return null;const bonus=Math.round(c.reward*0.3);return {title:'Client pressé',icon:'spark',txt:`Le client de « ${cTitle(c)} » propose ${fmtCr(bonus)} de prime si tu pousses les moteurs. Ça use le vaisseau.`,
     choices:[{t:'Pousser les moteurs',f:()=>{s.prog=Math.min(0.98,s.prog+0.3);s.wear=Math.min(100,s.wear+7);c.reward+=bonus;toast(`Prime promise : ${fmtCr(bonus,true)}`,'good');}},{t:'Garder ton allure',f:()=>{}}],def:1};},
   ()=>{const g=pick(['silk','chips','meds','he3']),q=rint(2,4),buy=Math.round(GOODS[g].base*q*0.55),sell=Math.round(priceOf(s.path[s.path.length-1],g)*q);return {title:'Marchand ambulant',icon:'box',txt:`Un marchand brade ${q} t ${deG(g)} pour ${fmtCr(buy)}. À ${dest}, ça se revend environ ${fmtCr(sell)}.`,
     choices:[{t:`Acheter (${fmtCr(buy)})`,f:()=>{spend(buy,'Achat');s.extra=(s.extra||0)+Math.round(sell*(0.8+rnd()*0.4));toast('Marchandise à bord','good');}},{t:'Non merci',f:()=>{}}],def:1};}];
  let e=null;for(let i=0;i<5&&!e;i++)e=pick(E)();if(e)queueEvent(e);}
