/* ===== interface ===== */
let VIEW=null;            // {tab, sub, arg}
const PANEL={open:false,x:0,w:380};
let SPEED_BEFORE=1;

function shell(){document.body.insertAdjacentHTML('beforeend',`
<canvas id="map" aria-label="Carte de la galaxie"></canvas>
<header id="top" class="mat">
  <button class="logo" data-a="menu" aria-label="Menu principal"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M16 2l12 7v14l-12 7-12-7V9z" fill="none" stroke="#EE227D" stroke-width="2.4"/><path d="M10 19l6-9 6 9h-4l-2-3-2 3z" fill="#EE227D"/></svg></button>
  <button class="co" data-a="tab" data-t="finance" aria-label="Comptes"><span class="lbl" id="coName"></span><span class="sub" id="coRank"></span></button>
  <div class="stat"><span class="lbl">Trésorerie</span><span class="val" id="tCash"></span></div>
  <div class="stat" id="sDay"><span class="lbl">Par jour</span><span class="val sm" id="tDay"></span></div>
  <div class="stat hide-s" id="sVal"><span class="lbl">Valeur</span><span class="val sm" id="tVal"></span></div>
  <div class="stat hide-s" id="sShare"><span class="lbl">Action</span><span class="val sm" id="tShare"></span></div>
  <span class="flex"></span>
  <div class="stat right"><span class="lbl" id="tDate1"></span><span class="val sm" id="tDate2"></span></div>
  <div class="seg" id="speed" role="group" aria-label="Vitesse du temps">
    <button data-a="speed" data-v="0" aria-label="Pause"><span class="swap">${ic('pause',18)}</span></button><button data-a="speed" data-v="1">×1</button><button data-a="speed" data-v="2">×2</button><button data-a="speed" data-v="4">×4</button></div>
</header>
<button id="goal" class="mat" data-a="goal"><span class="gl" id="goalTxt"></span><span class="gbar"><i id="goalBar"></i></span></button>
<nav id="rail" class="mat" aria-label="Gestion">
  ${[['contracts','Contrats'],['fleet','Flotte'],['crew','Équipage'],['empire','Empire'],['finance','Finances']].map(([k,l])=>`<button data-a="tab" data-t="${k}" id="r_${k}">${ic(k,22)}<span>${l}</span><b class="badge" id="b_${k}"></b></button>`).join('')}
</nav>
<aside id="panel" class="mat heavy" aria-live="polite"><div class="ph" id="ph"><button class="ib" data-a="back" id="pBack" aria-label="Retour">${ic('back')}</button><h2 id="pTitle"></h2><button class="ib" data-a="close" aria-label="Fermer">${ic('close')}</button></div><div class="pb" id="pb"></div></aside>
<div id="pop" class="mat" role="dialog"></div>
<button id="ticker" class="mat" data-a="journal"></button>
<div id="toasts" aria-live="polite"></div>
<div id="modal" class="hidden"><div class="card mat heavy" id="mcard"></div></div>
<div id="menu" class="hidden"></div>`);}

/* --- barre du haut --- */
let lastCash=0;
function topUpdate(){if(!G)return;$('#coName').textContent=G.coName;const v=coValue();$('#coRank').textContent=rankOf(v)[0];
  const c=$('#tCash');c.textContent=fmtCr(G.cash);c.classList.toggle('neg',G.cash<0);
  const ap=avgProfit(7);const d=$('#tDay');d.textContent=fmtCr(ap,true);d.className='val sm '+(ap>=0?'pos':'neg');
  $('#tVal').textContent=fmtCr(v);const sh=G.shares.hist,dl=sh.length>8?(sh[sh.length-1]/sh[sh.length-8]-1):0;
  $('#tShare').innerHTML=`${G.shares.price.toFixed(2).replace('.',',')}${nbsp}cr <small class="${dl>=0?'pos':'neg'}">${dl>=0?'▲':'▼'}${fmtPct(Math.abs(dl),1)}</small>`;
  const D=fmtDate(G.day);$('#tDate1').textContent=`An ${D.y} · sem. ${D.w}`;$('#tDate2').textContent=`Jour ${D.d} · ${String(Math.floor((G.day%1)*24)).padStart(2,'0')}h`;
  $$('#speed button').forEach(b=>b.classList.toggle('on',+b.dataset.v===G.speed));
  const sc=SCENARIOS.find(s=>s.id===G.scen);const goal=$('#goal');
  $('#sVal').style.display=F('buy')?'':'none';$('#sShare').style.display=F('bourse')?'':'none';
  for(const [k,f] of [['crew','crew'],['empire','infra'],['finance','bank']]){const b=$('#r_'+k);if(b)b.style.display=F(f)?'':'none';}
  if(G.career&&!G.demo){const m=MILESTONES[Math.min(G.ms||0,MILESTONES.length-1)];goal.style.display='';$('#goalTxt').innerHTML=`<b>${G.ms>=MILESTONES.length?'Empire bâti':'Objectif · '+esc(m.t)}</b><span>${esc(rankOf(v)[0])} · ${esc(m.txt(G))}</span>`;$('#goalBar').style.transform=`scaleX(${clamp(m.prog(G),0,1)})`;}
  else if(sc&&!G.demo){goal.style.display='';$('#goalTxt').innerHTML=`<b>${esc(sc.sub)} · ${esc(sc.goal)}</b><span>${esc(sc.progTxt(G))} · ${Math.max(0,Math.ceil(sc.limit-G.day))} j restants</span>`;$('#goalBar').style.transform=`scaleX(${sc.prog(G)})`;}
  else if(!G.demo){goal.style.display='';$('#goalTxt').innerHTML=`<b>Bac à sable</b><span>${rankOf(v)[0]} · ${fmtCr(v)} de valeur</span>`;$('#goalBar').style.transform=`scaleX(${Math.min(1,rankOf(v)[1]/5)})`;}
  // badges
  const nc=G.contracts.length,idle=G.ships.filter(s=>s.state==='idle'&&s.pilot&&!s.auto).length,noP=G.ships.filter(s=>!s.pilot).length,broke=G.ships.filter(s=>s.state==='broken').length,low=G.pilots.filter(p=>p.morale<35).length;
  badge('contracts',idle?idle:'');badge('fleet',noP+broke?noP+broke:'',true);badge('crew',low?low:'',true);badge('finance',G.cash<0?'!':'',true);}
function badge(k,v,warn){const b=$('#b_'+k);if(!b)return;b.textContent=v;b.classList.toggle('on',!!v);b.classList.toggle('warn',!!warn);}
function onCash(n){const el=$('#tCash');if(!el||OFFLINE||Math.abs(n)<2000)return;fx(el,n>0?'gain':'spend',520);}

/* --- panneau latéral : s'ouvre depuis le rail, se ferme en glissant vers la droite --- */
function panelW(){return Math.min(420,Math.max(320,innerWidth*0.42));}
function openTab(tab,sub,arg){const first=!PANEL.open;VIEW={tab,sub:sub||null,arg:arg==null?null:arg,stack:[]};renderPanel();$$('#rail button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
  if(first)panelTo(true);popClose();}
function push(sub,arg){VIEW.stack.push({sub:VIEW.sub,arg:VIEW.arg,sc:$('#pb').scrollTop});VIEW.sub=sub;VIEW.arg=arg;renderPanel(true);$('#pb').scrollTop=0;}
function back(){const p=VIEW.stack.pop();if(!p)return closePanel();VIEW.sub=p.sub;VIEW.arg=p.arg;renderPanel(true);$('#pb').scrollTop=p.sc||0;MAP.hl=null;}
function closePanel(){panelTo(false);$$('#rail button').forEach(b=>b.classList.remove('on'));MAP.hl=null;}
function panelTo(open,vel){PANEL.open=open;const el=$('#panel');PANEL.w=panelW();el.style.width=PANEL.w+'px';el.classList.add('show');
  const from=PANEL.x||(open?PANEL.w+20:0);spring('panel',from,open?0:PANEL.w+40,x=>{PANEL.x=x;el.style.transform=`translateX(${x}px)`;},{response:0.32,damping:open&&vel?0.85:1,velocity:vel||0,onDone:()=>{if(!PANEL.open){el.classList.remove('show');VIEW=null;}}});
  MAP.safe.r=open?PANEL.w+86:86;}
function panelDrag(){const h=$('#ph'),el=$('#panel');let st=null,hist=[];
  h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;h.setPointerCapture(e.pointerId);springStop('panel');st={x:e.clientX,x0:PANEL.x};hist=[{x:e.clientX,t:performance.now()}];});
  h.addEventListener('pointermove',e=>{if(!st)return;let dx=e.clientX-st.x+st.x0;if(dx<0)dx=-rubber(-dx,200);PANEL.x=dx;el.style.transform=`translateX(${dx}px)`;hist.push({x:e.clientX,t:performance.now()});if(hist.length>5)hist.shift();});
  const up=()=>{if(!st)return;const a=hist[0],b=hist[hist.length-1],v=(b.x-a.x)/Math.max(16,b.t-a.t)*1000;st=null;const end=PANEL.x+project(v);
    if(end>PANEL.w*0.45)panelTo(false,v);else panelTo(true,v);};
  h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);}

/* --- rendu du panneau --- */
const TAB_T={contracts:'Contrats',fleet:'Flotte',crew:'Équipage',empire:'Empire',finance:'Finances',journal:'Journal'};
function renderPanel(anim){if(!VIEW||!G)return;const pb=$('#pb'),sc=pb.scrollTop;let h='',t=TAB_T[VIEW.tab];
  try{const r=VIEWS[VIEW.sub||VIEW.tab](VIEW.arg);h=r.h;if(r.t)t=r.t;}catch(e){console.error(e);h='<p class="muted">Erreur d\'affichage.</p>';}
  $('#pTitle').textContent=t;$('#pBack').classList.toggle('hid',!VIEW.stack.length);pb.innerHTML=h;pb.scrollTop=sc;
  if(anim&&!RM.matches)fx(pb,'enter',300);requestAnimationFrame(sparks);}
const seg=(name,cur,opts)=>`<div class="seg wide" role="tablist">${opts.map(([v,l])=>`<button data-a="seg" data-n="${name}" data-v="${v}" class="${cur===v?'on':''}" role="tab" aria-selected="${cur===v}">${l}</button>`).join('')}</div>`;
const bar=(v,col,lbl)=>`<span class="bar" ${lbl?`aria-label="${lbl}"`:''}><i style="transform:scaleX(${clamp(v,0,1)});background:${col}"></i></span>`;
const chip=(t,col)=>`<span class="chip" style="--c:${col}">${t}</span>`;
const UI={cf:'all',ef:'infra',ff:'accounts',esys:null};
const shipStateTxt=s=>{const j=s.job;if(!s.pilot&&s.state==='idle')return 'Sans pilote';
  switch(s.state){case 'move':{const dest=s.path[s.path.length-1];return (j&&j.phase==='pickup'?'Va charger à ':'En route vers ')+SYSM[dest].name;}
    case 'load':return j&&j.phase==='loading'?'Chargement à '+SYSM[s.loc].name:'Déchargement à '+SYSM[s.loc].name;case 'maint':return 'En révision ('+fmtDays(s.timer)+')';
    case 'broken':return 'Immobilisé ('+fmtDays(s.timer)+')';case 'rest':return 'Repos de l\'équipage à '+SYSM[s.loc].name;case 'mine':return 'Extraction à '+SYSM[s.loc].name;default:return 'À quai à '+SYSM[s.loc].name+(s.auto?' · cherche un contrat':'');}};
const stCol=s=>s.state==='broken'||!s.pilot?PAL.coral:s.state==='idle'?'#b9a6c9':s.state==='maint'?PAL.steel:PAL.teal;

const VIEWS={
 contracts(){const f=UI.cf;const L=G.contracts.filter(c=>f==='all'||c.type===f||(f==='fret'&&c.type==='faction'));const fit={};for(const c of L){fit[c.id]=G.ships.some(s=>s.pilot&&(c.type==='pax'?shipPax(s)>0:shipCargo(s)>=c.qty));}
  L.sort((a,b)=>(fit[b.id]-fit[a.id])||(b.reward/(b.days+1)-a.reward/(a.days+1)));
  const free=G.ships.filter(s=>s.state==='idle'&&s.pilot).length;
  return {h:`${F('pax')?seg('cf',f,[['all','Tous'],['fret','Fret'],['pax','Passagers']].concat(F('contra')?[['contra','Contrebande']]:[])):''}
   <p class="hint">${L.length} contrats ouverts · ${free} vaisseau${free>1?'x':''} libre${free>1?'s':''}${G.ships.some(s=>s.auto)?' · les pilotes en auto se servent aussi':''}</p>
   ${L.map(c=>{const [k,col]=cKind(c);return `<article class="card ctr" data-a="cprev" data-id="${c.id}"><div class="row"><span class="kind" style="color:${col}">${k}</span>${c.express?chip('Express',PAL.coral):''}<span class="flex"></span><b class="pay">${c.type==='pax'?fmtCr(c.perTrip)+'<small>/trajet</small>':fmtCr(c.reward)}</b></div>
     <h3>${esc(cTitle(c))}</h3><p class="route">${esc(SYSM[c.from].name)} → ${esc(SYSM[c.to].name)} · ${c.j} saut${c.j>1?'s':''} · ~${fmtDays(c.days)}</p>
     <div class="row"><span class="meta">${c.type==='pax'?`${c.pax} passagers · ${c.weeks} semaines`:`Délai ${fmtDays(c.deadline-G.day)}`}${c.type==='contra'?' · <span class="neg">douanes</span>':''}${fit[c.id]?'':' · <span class="neg">trop gros pour ta flotte</span>'}${G.sys[c.from].blockade||G.sys[c.to].blockade?' · <span class="neg">blocus</span>':''}</span><span class="flex"></span><button class="btn sec" data-a="assignv" data-id="${c.id}">Affecter</button></div></article>`;}).join('')||'<p class="empty">Aucun contrat pour l\'instant. Accélère le temps : de nouveaux contrats arrivent chaque jour.</p>'}`};},
 assign(id){const c=G.contracts.find(x=>x.id===id);if(!c)return {h:'<p class="empty">Ce contrat vient d\'être pris par un rival.</p>',t:'Affecter'};MAP.hl=route(c.from,c.to);
  const rows=G.ships.map(s=>{const sc=fitScore(s,c);let why='';const cap=c.type==='pax'?shipPax(s):shipCargo(s);
    if(!s.pilot)why='Sans pilote';else if(s.state==='broken'||s.state==='maint')why='Indisponible';else if(s.state!=='idle'&&s.state!=='mine')why='Occupé';else if(cap<=0)why=c.type==='pax'?'Pas de cabines':'Pas de soute';else if(c.type!=='pax'&&cap<c.qty)why=`Soute trop petite (${cap} t)`;else if(sc<0)why='Trop loin pour le délai';
    return {s,sc,why,e:estimate(s,c)};}).sort((a,b)=>b.sc-a.sc);
  const [k,col]=cKind(c);
  return {t:'Affecter',h:`<article class="card"><span class="kind" style="color:${col}">${k}</span><h3>${esc(cTitle(c))}</h3><p class="route">${esc(stName(c.from,c.fromSt))} (${esc(SYSM[c.from].name)}) → ${esc(stName(c.to,c.toSt))} (${esc(SYSM[c.to].name)})</p>
   <p class="meta">${c.type==='pax'?`${c.pax} passagers par trajet · ${fmtCr(c.fare)} le billet · ${c.weeks} semaines`:`${c.qty} t · ${fmtCr(c.reward)} · délai ${fmtDays(c.deadline-G.day)}`}${c.type==='contra'?' · risque de douane à chaque système légal':''}</p></article>
   <h4>Choisis un vaisseau</h4>${rows.map((r,i)=>`<button class="lrow ${r.why?'dis':''} ${i===0&&!r.why?'best':''}" ${r.why?'disabled':''} data-a="assign" data-c="${c.id}" data-s="${r.s.id}">
     <span class="dot" style="background:${stCol(r.s)}"></span><span class="grow"><b>${esc(r.s.name)}</b><small>${esc(MODELS[r.s.model].role)} · ${r.why?esc(r.why):`arrivée ~${fmtDays(r.e.eta)} · à ${esc(SYSM[r.s.loc].name)}`}</small></span>
     ${r.why?'':`<span class="num ${r.e.net>=0?'pos':'neg'}">${fmtCr(r.e.net,true)}<small>net estimé</small></span>`}</button>`).join('')}`};},
 fleet(){const cap=fleetCap();const L=G.ships;
  return {h:`<div class="row gap"><div class="kpi"><b>${L.length}/${cap}</b><span>vaisseaux</span></div><div class="kpi"><b>${L.filter(s=>s.state==='move'||s.state==='load').length}</b><span>en mission</span></div><div class="kpi"><b>${L.filter(s=>s.state==='idle').length}</b><span>à quai</span></div><span class="flex"></span>${F('buy')?'<button class="btn" data-a="sub" data-v="yard">Acheter</button>':''}</div>${F('buy')?'':'<p class="hint">Le chantier ouvre au rang Artisan, à 120 000 cr de valeur. On y trouve des occasions dès 30 000 cr.</p>'}
   ${L.map(s=>`<button class="lrow" data-a="sub" data-v="ship" data-id="${s.id}"><span class="chev" style="color:${stCol(s)}">${ic('fleet',18)}</span><span class="grow"><b>${esc(s.name)}</b><small>${esc(shipStateTxt(s))}</small>${bar(1-s.wear/100,s.wear>70?PAL.coral:PAL.teal,'État')}</span><span class="num">${s.pilot?esc(pilotById(s.pilot).name.split(' ')[0]):'<span class="neg">Sans pilote</span>'}<small>${s.auto?'auto':'manuel'}</small></span></button>`).join('')}`};},
 ship(id){const s=shipById(id);if(!s)return {h:'<p class="empty">Vaisseau introuvable.</p>'};const M=MODELS[s.model],p=pilotById(s.pilot);MAP.sel={k:'ship',id};
  const freeP=G.pilots.filter(x=>!x.ship);const mcost=Math.round(M.price*0.025*(G.sys[s.loc].infra.workshop?0.6:1)*(0.4+s.wear/100));
  return {t:s.name,h:`<p class="sub">${esc(M.name)} · ${esc(M.maker)} · ${esc(M.role)}</p><p class="state" style="color:${stCol(s)}">${esc(shipStateTxt(s))}</p>
   <div class="grid4"><div class="kpi"><b>${shipCargo(s)} t</b><span>soute</span></div><div class="kpi"><b>${M.pax}</b><span>cabines</span></div><div class="kpi"><b>${shipSpeed(s).toFixed(2).replace('.',',')}</b><span>vitesse</span></div><div class="kpi"><b>${fmtCr(M.upkeep)}</b><span>par jour</span></div></div>
   <h4>État de la coque · ${Math.round(100-s.wear)} %</h4>${bar(1-s.wear/100,s.wear>70?PAL.coral:PAL.teal)}
   <h4>Pilote</h4>${p?`<button class="lrow" data-a="sub" data-v="pilot" data-id="${p.id}">${avatar(p)}<span class="grow"><b>${esc(p.name)}</b><small>Niveau ${p.skill} · moral ${Math.round(p.morale)}</small></span></button>`:freeP.length?freeP.map(q=>`<button class="lrow" data-a="setpilot" data-s="${s.id}" data-p="${q.id}">${avatar(q)}<span class="grow"><b>${esc(q.name)}</b><small>Niveau ${q.skill} · ${q.traits.map(t=>TRAITS[t][0]).join(', ')}</small></span><span class="num">Affecter</span></button>`).join(''):'<p class="hint">Aucun pilote libre. Recrute dans l\'onglet Équipage.</p><button class="btn sec" data-a="tab" data-t="crew">Recruter</button>'}
   <h4>Ordres</h4>
   ${p&&p.me?'<p class="hint">Tu pilotes ce vaisseau toi-même : choisis ses contrats dans Contrats. Le pilote automatique arrive avec ton premier pilote recruté.</p>':''}${F('auto')&&!(p&&p.me)?`<label class="tog"><span><b>Pilote automatique</b><small>Prend seul le meilleur contrat proche, part en révision à 70 % d'usure</small></span><input type="checkbox" data-a="toggle" data-k="auto" data-id="${s.id}" ${s.auto?'checked':''}><i></i></label>`:''}
   ${F('contra')&&F('auto')&&!(p&&p.me)?`<label class="tog"><span><b>Contrebande autorisée</b><small>En pilote automatique, accepte aussi les cargaisons sans manifeste</small></span><input type="checkbox" data-a="toggle" data-k="allowContra" data-id="${s.id}" ${s.allowContra?'checked':''}><i></i></label>`:''}
   ${M.mine&&F('mine')?`<button class="btn sec wide" data-a="mine" data-id="${s.id}" ${s.state!=='idle'?'disabled':''}>${ic('pick',18)} Miner à ${esc(SYSM[s.loc].name)}${G.sys[s.loc].infra.depot&&SYSM[s.loc].res.length?'':' (dépôt et ressource requis)'}</button>`:''}
   ${s.state==='mine'?`<button class="btn sec wide" data-a="stopmine" data-id="${s.id}">Arrêter l'extraction</button>`:''}
   ${s.job?`<button class="btn ghost wide" data-a="abandon" data-id="${s.id}">${s.job.c.type==='pax'?(s.job.until<=G.day?'Fin de ligne après ce trajet':'Arrêter la ligne après ce trajet'):'Abandonner ce contrat'+(s.job.phase==='deliver'?` · dédit ${fmtCr(Math.round(s.job.c.reward*0.25))}`:'')}</button>`:''}
   <div class="row gap"><button class="btn sec" data-a="maint" data-id="${s.id}" ${s.state==='move'||s.state==='load'||s.state==='maint'?'disabled':''}>${ic('wrench',18)} Révision · ${fmtCr(mcost)}</button>
   <button class="btn ghost" data-a="sellask" data-id="${s.id}" ${s.state==='move'||s.state==='load'||G.ships.length<2?'disabled':''}>Vendre · ${fmtCr(shipValue(s))}</button></div>
   <p class="hint">A rapporté ${fmtCr(s.earned)} depuis son achat.</p>`};},
 yard(){const cap=fleetCap(),full=G.ships.length>=cap;
  return {t:'Chantier',h:`<p class="hint">Livraison à ${esc(SYSM[G.hq].name)} (siège). ${full?'<span class="neg">Flotte pleine : construis un hangar dans Empire.</span>':`${cap-G.ships.length} place${cap-G.ships.length>1?'s':''} libre${cap-G.ships.length>1?'s':''}.`}</p>
   <h4>Occasions de la semaine</h4>${(G.used||[]).map(u=>{const M=MODELS[u.model];return `<article class="card"><div class="row"><b class="mname" style="color:${M.col}">${M.name}</b><span class="muted">${esc(M.role)} · usé à ${u.wear} %</span><span class="flex"></span><b class="pay">${fmtCr(u.price)}</b></div><p class="meta">${M.cargo} t · ${M.pax} cabines · vendu par ${esc(u.seller)} · neuf : ${fmtCr(M.price)}</p><div class="row"><span class="flex"></span><button class="btn sec" data-a="buyused" data-id="${u.id}" ${full||G.cash<u.price?'disabled':''}>Acheter</button></div></article>`;}).join('')||'<p class="hint">Plus d\'occasion cette semaine. Nouvelles offres chaque lundi.</p>'}
   <h4>Neufs</h4>${Object.entries(MODELS).map(([k,M])=>{const lock=M.tech&&!has(M.tech);return `<article class="card"><div class="row"><b class="mname" style="color:${M.col}">${M.name}</b><span class="muted">${esc(M.role)}</span><span class="flex"></span><b class="pay">${fmtCr(M.price)}</b></div>
     <p class="meta">${M.cargo} t · ${M.pax} cabines · vitesse ${M.speed.toFixed(2).replace('.',',')}${M.mine?` · extraction ${M.mine*5} t/j`:''}${M.stealth>0.3?' · discret':''} · ${fmtCr(M.upkeep)}/j</p>
     <div class="row"><span class="muted">${esc(M.maker)}</span><span class="flex"></span>${lock?`<span class="lock">Recherche : ${esc(TECH.find(t=>t.id===M.tech).name)}</span>`:`<button class="btn sec" data-a="buy" data-m="${k}" ${full||G.cash<M.price?'disabled':''}>Acheter</button>`}</div></article>`;}).join('')}`};},
 crew(){const HP=G.pilots.filter(p=>!p.me);return {h:`<div class="row gap"><div class="kpi"><b>${G.pilots.length}</b><span>pilotes</span></div><div class="kpi"><b>${HP.length?Math.round(HP.reduce((a,p)=>a+p.morale,0)/HP.length):'—'}</b><span>moral moyen</span></div><div class="kpi"><b>${fmtCr(G.pilots.reduce((a,p)=>a+p.salary,0))}</b><span>salaires/j</span></div></div>
   ${G.pilots.map(p=>`<button class="lrow" data-a="sub" data-v="pilot" data-id="${p.id}">${avatar(p)}<span class="grow"><b>${esc(p.name)} ${stars(p.skill)}</b><small>${p.traits.map(t=>TRAITS[t][0]).join(' · ')} · ${p.ship?esc(shipById(p.ship).name):'<span class="neg">sans vaisseau</span>'}</small>${bar(p.morale/100,p.morale<35?PAL.coral:p.morale<60?'#c9a7ff':PAL.teal,'Moral')}</span><span class="num">${fmtCr(p.salary)}<small>/jour</small></span></button>`).join('')}
   <h4>Recruter</h4><p class="hint">Prime d'embauche : 5 jours de salaire. Le vivier change chaque semaine.</p>
   ${G.pool.map(p=>`<article class="card row">${avatar(p)}<span class="grow"><b>${esc(p.name)} ${stars(p.skill)}</b><small>${p.traits.map(t=>`<abbr title="${esc(TRAITS[t][1])}">${TRAITS[t][0]}</abbr>`).join(' · ')}</small><small class="muted">${p.traits.map(t=>TRAITS[t][1]).join(' · ')}</small></span><button class="btn sec" data-a="hire" data-id="${p.id}">${fmtCr(p.salary)}/j</button></article>`).join('')}`};},
 pilot(id){const p=pilotById(id);if(!p)return {h:'<p class="empty">Ce pilote est parti.</p>'};if(p.me){const s=shipById(p.ship);const freeS=G.ships.filter(x=>x!==s&&(!x.pilot||true)&&x.state==='idle');return {t:'Toi',h:`<p class="sub">Fondateur de ${esc(G.coName)}. Pas de salaire, pas de moral à surveiller.</p><h4>Ton vaisseau</h4><p>${s?esc(s.name)+' · '+esc(shipStateTxt(s)):'À terre'}</p>${freeS.length?'<h4>Changer de vaisseau</h4>'+freeS.map(x=>`<button class="lrow" data-a="setpilot" data-s="${x.id}" data-p="${p.id}"><span class="grow"><b>${esc(x.name)}</b><small>${esc(SYSM[x.loc].name)}${x.pilot?' · son pilote devient libre':''}</small></span><span class="num">Y aller</span></button>`).join(''):''}`};}const s=shipById(p.ship),freeS=G.ships.filter(x=>!x.pilot);
  return {t:p.name,h:`<div class="row gap">${avatar(p,56)}<div><p class="sub">Niveau ${p.skill} ${stars(p.skill)} · XP ${Math.round(p.xp)}/${100*p.skill}</p><p class="sub">${fmtCr(p.salary)} par jour · attend ${fmtCr(expectSal(p))}</p></div></div>
   <h4>Moral · ${Math.round(p.morale)}</h4>${bar(p.morale/100,p.morale<35?PAL.coral:PAL.teal)}
   <h4>Traits</h4>${p.traits.map(t=>`<p class="trait"><b>${TRAITS[t][0]}</b> · ${TRAITS[t][1]}</p>`).join('')}
   <h4>Vaisseau</h4>${s?`<p>${esc(s.name)} · ${esc(shipStateTxt(s))}</p>`:freeS.length?freeS.map(x=>`<button class="lrow" data-a="setpilot" data-s="${x.id}" data-p="${p.id}"><span class="grow"><b>${esc(x.name)}</b><small>${esc(SYSM[x.loc].name)}</small></span><span class="num">Affecter</span></button>`).join(''):'<p class="hint">Aucun vaisseau sans pilote.</p>'}
   <div class="row gap"><button class="btn sec" data-a="raise" data-id="${p.id}">Augmenter de 10 %</button><button class="btn sec" data-a="bonus" data-id="${p.id}">Prime · ${fmtCr(p.salary*4)}</button></div>
   <button class="btn ghost wide" data-a="fireask" data-id="${p.id}">Licencier</button>`};},
 empire(){const lab=F('lab');return {h:`${lab?seg('ef',UI.ef,[['infra','Infrastructures'],['lab','Recherche']]):''}${UI.ef==='lab'&&lab?labView():infraView()}`};},
 finance(){const opts=[['accounts','Comptes'],['bank','Banque']].concat(F('bourse')?[['bourse','Bourse']]:[],F('rivals')?[['rivals','Rivaux']]:[],F('lab')?[['fac','Factions']]:[]);if(!opts.some(o=>o[0]===UI.ff))UI.ff='accounts';return {h:`${seg('ff',UI.ff,opts)}${({accounts:accView,bank:bankView,bourse:bourseView,rivals:rivalsView,fac:facView})[UI.ff]()}`};},
 journal(){return {t:'Journal',h:G.journal.slice().reverse().map(j=>`<p class="jl ${j.kind}"><span>${fmtDate(j.day).txt}</span>${esc(j.txt)}</p>`).join('')};}};
const avatar=(p,sz=40)=>`<span class="av" style="--c:${p.hue};width:${sz}px;height:${sz}px">${esc(p.name.split(' ').map(x=>x[0]).join(''))}</span>`;
const stars=n=>`<span class="stars" aria-label="niveau ${n}">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`;
function infraView(){const sid=UI.esys||G.hq;const S0=G.sys[sid],s=SYSM[sid];
  return `<div class="chips">${SYS.filter(x=>visited(x.id)).map(x=>`<button class="chipb ${x.id===sid?'on':''}" data-a="esys" data-v="${x.id}">${esc(x.name)}${Object.values(G.sys[x.id].infra).some(v=>v)?' ●':''}</button>`).join('')}</div>
   ${visited(sid)?'':'<p class="hint neg">Système inexploré : livre-y une cargaison pour pouvoir y construire.</p>'}<p class="sub">${esc(s.name)} · ${esc(FACTIONS[s.fac].name)} · ${s.res.length?'ressources : '+s.res.map(r=>GOODS[r].name.toLowerCase()).join(', '):'pas de ressource minable'}</p>
   ${Object.entries(INFRA).filter(([k])=>k==='mine'||k==='factory'?F('mine'):k==='station'?F('station'):true).map(([k,I])=>{const n=S0.infra[k];let lock='';if(I.needs&&!S0.infra[I.needs])lock='Nécessite un '+INFRA[I.needs].name.toLowerCase();if(I.needRes&&!s.res.length)lock='Aucune ressource ici';if(I.once&&n)lock='Construit';if(k==='mine'&&n>=3)lock='Maximum atteint';
     return `<article class="card"><div class="row"><b>${I.name}${n&&!I.once?` ×${n}`:''}</b><span class="flex"></span><b class="pay">${fmtCr(I.cost)}</b></div><p class="meta">${esc(I.desc)} · entretien ${fmtCr(I.upkeep)}/j</p>
     <div class="row"><span class="flex"></span>${lock?`<span class="lock">${esc(lock)}</span>`:`<button class="btn sec" data-a="build" data-k="${k}" data-s="${sid}" ${G.cash<I.cost?'disabled':''}>Construire</button>`}</div></article>`;}).join('')}
   ${S0.infra.factory?`<h4>Production de l'usine</h4><div class="chips">${Object.entries(RECIPES).map(([o,R])=>`<button class="chipb ${S0.recipe===o?'on':''}" data-a="recipe" data-s="${sid}" data-v="${o}">${esc(R.name)}</button>`).join('')}</div><p class="hint">${S0.recipe?`${RECIPES[S0.recipe].ratio} ${GOODS[RECIPES[S0.recipe].in].name.toLowerCase()} → 1 ${GOODS[S0.recipe].name.toLowerCase()}. Alimente le dépôt avec une mine ou un minier.`:'Choisis une production.'}</p>`:''}
   ${S0.infra.depot?`<h4>Stock du dépôt</h4>${Object.keys(S0.depot).filter(g=>S0.depot[g]>=1).map(g=>`<p class="trait">${GOODS[g].name} · ${fmtN(S0.depot[g])} t · ${fmtCr(priceOf(sid,g))}/t ici</p>`).join('')||'<p class="hint">Vide. Le dépôt vend chaque jour au marché local.</p>'}`:''}`;}
function labView(){const R=G.research,T=R.cur&&TECH.find(t=>t.id===R.cur);
  return `<h4>Budget de recherche</h4>${seg('rb',String(R.budget),[['0','Arrêt'],['1500','1 500 cr/j'],['3000','3 000'],['6000','6 000']])}
   ${T?`<article class="card"><span class="kind" style="color:${PAL.teal}">En cours</span><h3>${esc(T.name)}</h3><p class="meta">${esc(T.desc)}</p>${bar(R.prog/T.cost,PAL.teal)}<p class="hint">${R.budget?`~${fmtDays((T.cost-R.prog)/(R.budget/500))} au rythme actuel`:'Budget à l\'arrêt'}</p></article>`:'<p class="hint">Aucune recherche en cours : choisis-en une.</p>'}
   ${TECH.filter(t=>t.id!==R.cur).map(t=>{const done=has(t.id),ok=t.pre.every(has);return `<button class="lrow ${done?'done':ok?'':'dis'}" data-a="research" data-id="${t.id}" ${done||!ok?'disabled':''}>
     <span class="chev" style="color:${done?PAL.teal:ok?PAL.pink:'#6d5e80'}">${ic(done?'check':'lab',18)}</span><span class="grow"><b>${esc(t.name)}</b><small>${esc(t.desc)}${!ok&&!done?' · après '+t.pre.map(x=>TECH.find(y=>y.id===x).name).join(', '):''}</small></span><span class="num">${done?'Acquis':t.cost+' pts'}</span></button>`;}).join('')}`;}
function accView(){const v=coValue(),L=G.ledger.slice(-30),inc=L.reduce((a,x)=>a+x.inc,0),exp=L.reduce((a,x)=>a+x.exp,0);
  return `<div class="grid4"><div class="kpi"><b>${fmtCr(v)}</b><span>valeur</span></div><div class="kpi"><b>${rankOf(v)[0]}</b><span>rang</span></div><div class="kpi"><b class="pos">${fmtCr(inc)}</b><span>recettes 30 j</span></div><div class="kpi"><b class="neg">${fmtCr(exp)}</b><span>dépenses 30 j</span></div></div>
   <h4>Valeur de la compagnie</h4><canvas class="spark" data-spark="value" height="90"></canvas>
   <h4>7 derniers jours</h4>${G.ledger.slice(-7).reverse().map(x=>`<p class="trait"><b>${fmtDate(x.day).txt}</b> · <span class="pos">${fmtCr(x.inc,true)}</span> · <span class="neg">−${fmtCr(x.exp)}</span></p>`).join('')||'<p class="hint">Les comptes s\'affichent après le premier jour.</p>'}
   <h4>Biens</h4><p class="trait">Flotte : ${fmtCr(G.ships.reduce((a,s)=>a+shipValue(s),0))} · Infrastructures : ${fmtCr(infraValue())} · Dettes : <span class="neg">${fmtCr(G.loans.reduce((a,l)=>a+l.left*l.pay,0))}</span></p>`;}
function loanOffers(){const v=Math.max(coValue(),300000),k=G.credit/55,crisis=G.mods.krach?0.006:0;
  return [{a:Math.round(v*0.25/10000)*10000,r:0.012+crisis,w:26},{a:Math.round(v*0.8*k/10000)*10000,r:0.017+crisis,w:52},{a:Math.round(v*2*k/50000)*50000,r:0.024+crisis,w:104}].filter(o=>o.a>=50000);}
function annuity(a,r,n){return Math.round(a*r/(1-Math.pow(1+r,-n)));}
function bankView(){const O=loanOffers();
  return `<div class="row gap"><div class="kpi"><b>${Math.round(G.credit)}/100</b><span>note de crédit</span></div><div class="kpi"><b>${G.loans.length}</b><span>prêts actifs</span></div></div>
   <h4>Offres de la Banque de Néon Prime</h4>${O.map((o,i)=>`<article class="card"><div class="row"><b class="pay">${fmtCr(o.a)}</b><span class="flex"></span><span class="muted">${fmtPct(o.r,1)} par semaine · ${o.w} semaines</span></div>
     <div class="row"><span class="meta">Échéance ${fmtCr(annuity(o.a,o.r,o.w))}/sem. · coût total ${fmtCr(annuity(o.a,o.r,o.w)*o.w-o.a)}</span><span class="flex"></span><button class="btn sec" data-a="loan" data-i="${i}">Emprunter</button></div></article>`).join('')}
   ${G.loans.length?'<h4>Tes prêts</h4>'+G.loans.map(l=>`<article class="card row"><span class="grow"><b>${fmtCr(l.amount)}</b><small>${l.left} échéances de ${fmtCr(l.pay)} restantes</small></span><button class="btn ghost" data-a="repay" data-id="${l.id}" ${G.cash<l.left*l.pay*0.92?'disabled':''}>Solder · ${fmtCr(Math.round(l.left*l.pay*0.92))}</button></article>`).join(''):''}
   <p class="hint">Trésorerie négative 21 jours d'affilée = faillite. Une échéance payée dans le rouge fait baisser ta note.</p>`;}
function bourseView(){const S=G.shares,own=S.ownShares/S.total,tr=S.total*0.05;
  return `<div class="grid4"><div class="kpi"><b>${S.price.toFixed(2).replace('.',',')} cr</b><span>ton action</span></div><div class="kpi"><b class="${own<0.55?'neg':''}">${fmtPct(own,1)}</b><span>que tu détiens</span></div><div class="kpi"><b>${fmtCr(S.price*S.total)}</b><span>capitalisation</span></div></div>
   <canvas class="spark" data-spark="share" height="80"></canvas>
   <div class="row gap"><button class="btn sec" data-a="issue">Émettre 5 % · +${fmtCr(S.price*tr*0.95)}</button><button class="btn ghost" data-a="buyback" ${own>=0.999||G.cash<S.price*tr*1.05?'disabled':''}>Racheter 5 % · ${fmtCr(S.price*tr*1.05)}</button></div>
   <p class="hint">Sous 50 %, un rival peut lancer une OPA hostile sur ta compagnie.</p>
   <h4>Actions des rivaux</h4>${G.rivals.map(r=>`<article class="card"><div class="row"><b style="color:${r.col}">${esc(r.name)}</b><span class="flex"></span><b>${r.price.toFixed(2).replace('.',',')} cr</b></div>
     <p class="meta">Tu détiens ${fmtPct(r.ownedByPlayer,1)} · capitalisation ${fmtCr(rivalValue(r))}${r.ownedByPlayer>0.3?' · <b class="pos">au-delà de 50 % : OPA</b>':''}</p>
     <div class="row gap"><button class="btn sec" data-a="rbuy" data-id="${r.id}">Acheter 5 % · ${fmtCr(r.price*1e6*0.05*(1+r.ownedByPlayer*0.6))}</button><button class="btn ghost" data-a="rsell" data-id="${r.id}" ${r.ownedByPlayer<0.049?'disabled':''}>Vendre 5 %</button></div></article>`).join('')||'<p class="hint">Plus aucun rival coté.</p>'}`;}
function rivalsView(){return G.rivals.map(r=>{let z=0;for(const x of r.zone)z+=shareOf(x);z/=r.zone.length;return `<article class="card"><div class="row"><b style="color:${r.col}">${esc(r.name)}</b><span class="flex"></span>${r.ally?chip('Allié',PAL.teal):''}</div>
  <p class="meta">${r.ships} vaisseaux · valeur ${fmtCr(rivalValue(r))} · fief : ${r.zone.map(x=>SYSM[x].name).join(', ')}</p><p class="meta">Tes parts dans son fief : ${fmtPct(z)}</p>
  <h5>Rivalité · ${Math.round(r.rivalry)}</h5>${bar(r.rivalry/100,r.rivalry>60?PAL.coral:r.rivalry>35?'#c9a7ff':PAL.teal)}
  <p class="hint">${r.rivalry>80?'Prêt à tout : lobbying, sabotage.':r.rivalry>60?'Hostile : sabotages et débauchages possibles.':r.rivalry>35?'Agacé : guerres des prix probables.':'Calme.'}</p>
  ${r.ally?'':`<button class="btn sec" data-a="ally" data-id="${r.id}">${ic('handshake',18)} Proposer une alliance</button>`}</article>`;}).join('')||'<p class="empty">Plus aucun rival. La galaxie est à toi.</p>';}
function facView(){return Object.entries(FACTIONS).map(([k,F])=>`<article class="card"><div class="row"><b style="color:${F.col}">${esc(F.name)}</b><span class="flex"></span><b>${Math.round(G.rep[k])}</b></div>
  ${bar((G.rep[k]+100)/200,G.rep[k]<0?PAL.coral:PAL.teal)}<p class="meta">${SYS.filter(s=>s.fac===k).map(s=>s.name).join(', ')}${G.rep[k]>=25?' · <b class="pos">subventions actives</b>':' · subventions dès 25'}</p></article>`).join('')+
  (G.wars.length?G.wars.map(w=>`<p class="trait neg">Guerre : ${FACTIONS[w.a].name} contre ${FACTIONS[w.b].name} · ${w.days} j</p>`).join(''):'<p class="hint">Aucune guerre en cours.</p>');}
function sparks(){$$('canvas.spark').forEach(cv=>{const k=cv.dataset.spark;const d=k==='value'?G.hist.value.slice(-90):G.shares.hist.slice(-90);const w=cv.clientWidth,h=cv.height,dpr=devicePixelRatio||1;cv.width=w*dpr;cv.height=h*dpr;
  const c=cv.getContext('2d');c.scale(dpr,dpr);if(d.length<2){c.fillStyle='#b9a6c9';c.font='12px system-ui';c.fillText('Historique en cours…',6,h/2);return;}
  const mn=Math.min(...d),mx=Math.max(...d),r=mx-mn||1;c.strokeStyle=PAL.pink;c.lineWidth=2;c.beginPath();d.forEach((v,i)=>{const x=i/(d.length-1)*(w-4)+2,y=h-6-(v-mn)/r*(h-14);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();
  c.lineTo(w-2,h);c.lineTo(2,h);c.closePath();const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#EE227D44');g.addColorStop(1,'#EE227D00');c.fillStyle=g;c.fill();});}

/* --- popover de système ou de vaisseau, ancré sur la carte --- */
function popOpen(h,x,y){const p=$('#pop');p.innerHTML=h;p.classList.add('show');const r=p.getBoundingClientRect();
  let px=x+18,py=y-r.height/2;if(px+r.width>innerWidth-(PANEL.open?PANEL.w+90:90))px=x-18-r.width;py=clamp(py,64,innerHeight-r.height-12);px=Math.max(8,px);
  p.style.left=px+'px';p.style.top=py+'px';p.style.transformOrigin=`${x-px}px ${y-py}px`;
  spring('pop',0.85,1,v=>{p.style.transform=`scale(${v})`;p.style.opacity=clamp((v-0.85)/0.15,0,1);},{response:0.28});}
function popClose(){const p=$('#pop');if(!p.classList.contains('show'))return;MAP.sel=null;spring('pop',1,0.88,v=>{p.style.transform=`scale(${v})`;p.style.opacity=clamp((v-0.88)/0.12,0,1);},{response:0.18,onDone:()=>p.classList.remove('show')});}
function sysPop(id,x,y){const s=SYSM[id],S0=G.sys[id];MAP.sel={k:'sys',id};if(!visited(id)){popOpen(`<div class="ph2"><b>${esc(s.name)}</b><span>Inexploré</span></div><p class="meta">Livre une cargaison ici pour découvrir ce système et ses voisins. Des contrats y mènent déjà.</p>`,x,y);return;}const ld=leaderOf(id);const goods=Object.keys(GOODS).filter(g=>!GOODS[g].ill).sort((a,b)=>priceOf(id,b)/GOODS[b].base-priceOf(id,a)/GOODS[a].base);
  const nc=G.contracts.filter(c=>c.from===id).length,inf=Object.entries(S0.infra).filter(([k,v])=>v).map(([k,v])=>INFRA[k].name+(v>1?' ×'+v:''));
  popOpen(`<div class="ph2"><b>${esc(s.name)}</b><span style="color:${FACTIONS[s.fac].col}">${esc(FACTIONS[s.fac].name)}</span></div>
   <p class="meta">${s.st.map(x=>x[1]).join(' · ')}</p>
   ${F('rivals')?`<p class="meta">Leader : <b style="color:${ld==='p'?PAL.pink:ld?(G.rivals.find(r=>r.id===ld)||{}).col:'#b9a6c9'}">${ld==='p'?'toi':ld?esc((G.rivals.find(r=>r.id===ld)||{}).name):'personne'}</b> · tes parts ${fmtPct(shareOf(id))}</p>`:''}
   ${S0.blockade?`<p class="neg">Blocus pirate · ${S0.blockade} j</p>`:''}${S0.shortage?`<p class="pos">Pénurie ${deG(S0.shortage.g)} · ${S0.shortage.days} j</p>`:''}
   <p class="meta">Recherché ici : ${goods.slice(0,3).map(g=>`${GOODS[g].name} <b>${fmtCr(priceOf(id,g))}</b>`).join(' · ')}</p>
   ${s.res.length?`<p class="meta">Ressources : ${s.res.map(r=>GOODS[r].name).join(', ')}</p>`:''}${inf.length?`<p class="meta">À toi : ${inf.join(', ')}</p>`:''}
   <div class="row gap"><button class="btn" data-a="sysc" data-id="${id}">${nc} contrat${nc>1?'s':''} au départ</button>${F('infra')?`<button class="btn sec" data-a="sysb" data-id="${id}">Construire</button>`:''}</div>`,x,y);}
function shipPop(id,x,y){const s=shipById(id);MAP.sel={k:'ship',id};const p=pilotById(s.pilot);
  popOpen(`<div class="ph2"><b>${esc(s.name)}</b><span>${esc(MODELS[s.model].role)}</span></div><p class="state" style="color:${stCol(s)}">${esc(shipStateTxt(s))}</p>
   ${s.job?`<p class="meta">« ${esc(cTitle(s.job.c))} »${s.job.c.type==='pax'?` · ligne jusqu'au jour ${Math.ceil(s.job.until)}`:''}</p>`:''}<p class="meta">${p?esc(p.name)+' · moral '+Math.round(p.morale):'<span class="neg">Sans pilote</span>'}</p>${bar(1-s.wear/100,s.wear>70?PAL.coral:PAL.teal,'État')}
   <div class="row gap"><button class="btn sec" data-a="shipd" data-id="${id}">Détails</button>${s.job&&s.job.c.type==='pax'&&s.job.until>G.day?`<button class="btn ghost" data-a="abandon" data-id="${id}">Arrêter la ligne</button>`:''}</div>`,x,y);}

/* --- toasts --- */
function toast(txt,kind){if(OFFLINE||!G||G.demo)return;const box=$('#toasts');if(!box)return;const t=document.createElement('div');t.className='toast mat '+(kind||'');t.innerHTML=`${ic(kind==='good'?'check':kind==='bad'||kind==='warn'?'alert':'spark',16)}<span>${esc(txt)}</span>`;
  box.prepend(t);while(box.children.length>3)box.lastChild.remove();requestAnimationFrame(()=>t.classList.add('in'));setTimeout(()=>{t.classList.remove('in');setTimeout(()=>t.remove(),300);},3200);}
function onLog(txt,kind){if(OFFLINE||!G||G.demo)return;const tk=$('#ticker');if(tk){tk.innerHTML=`<span class="dot ${kind}"></span><span>${esc(txt)}</span>`;fx(tk,'reveal',500);}}

/* --- modales d'événements (un seul point focal) --- */
function onEvent(){if(!$('#modal').classList.contains('hidden'))return;const e=EV_QUEUE.shift();if(!e)return;showModal(e);}
function showModal(e){SPEED_BEFORE=G.speed||SPEED_BEFORE;G.speed=0;topUpdate();const m=$('#modal'),c=$('#mcard');
  c.innerHTML=`<div class="mic ${e.good?'good':''}">${ic(e.icon||'alert',28)}</div><h2 class="reveal-in">${esc(e.title)}</h2><p>${esc(e.txt)}</p><div class="mch">${e.choices.map((ch,i)=>`<button class="btn ${i===0?'':'sec'} wide" data-a="choice" data-i="${i}">${esc(ch.t)}</button>`).join('')}</div>`;
  m._e=e;m.classList.remove('hidden');blip('alert');buzz(15);spring('modal',0.9,1,v=>{c.style.transform=`scale(${v})`;c.style.opacity=clamp((v-0.9)/0.1,0,1);},{response:0.3});}
function closeModal(){const m=$('#modal');m.classList.add('hidden');m._e=null;if(EV_QUEUE.length)return onEvent();if(!G.over){G.speed=SPEED_BEFORE||1;topUpdate();}}
