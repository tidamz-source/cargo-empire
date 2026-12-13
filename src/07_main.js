/* ===== actions, menu, boucle de jeu ===== */
function confirmInline(btn,label,fn){if(btn.dataset.armed){fn();return;}btn.dataset.armed=1;const t=btn.innerHTML;btn.innerHTML=label;btn.classList.add('danger');
  setTimeout(()=>{if(btn.isConnected){delete btn.dataset.armed;btn.innerHTML=t;btn.classList.remove('danger');}},3000);}
function ok(btn,msg){blip('ok');buzz(8);if(btn)fx(btn,'pulse',400);if(msg)toast(msg,'good');}
const ACT={
 menu:()=>showMenu('main'),tab:b=>{if(PANEL.open&&VIEW&&VIEW.tab===b.dataset.t&&!VIEW.stack.length)return closePanel();openTab(b.dataset.t);},
 close:()=>closePanel(),back:()=>back(),journal:()=>{openTab('fleet');VIEW.tab='journal';VIEW.sub=null;renderPanel();},
 speed:b=>{G.speed=+b.dataset.v;topUpdate();const sw=$('#speed .swap');fx(sw,'swap',260);blip('tap');},
 goal:()=>{const sc=SCENARIOS.find(s=>s.id===G.scen);queueEvent({title:sc?sc.name:'Bac à sable',icon:'flag',txt:sc?`${sc.desc} Objectif : ${sc.goal.charAt(0).toLowerCase()+sc.goal.slice(1)} avant le jour ${sc.limit}. ${sc.progTxt(G)}.`:'Pas d\'objectif imposé : bâtis l\'empire que tu veux. Rangs : Artisan, Transporteur, Compagnie, Consortium, Empire.',choices:[{t:'Retour au jeu',f:()=>{}}],def:0,good:true});},
 seg:b=>{const n=b.dataset.n,v=b.dataset.v;if(n==='rb'){G.research.budget=+v;}else UI[n]=v;renderPanel();if(n==='ff'||n==='ef')requestAnimationFrame(sparks);},
 cprev:(b,e)=>{if(e.target.closest('button'))return;const c=G.contracts.find(x=>x.id==b.dataset.id);if(c){MAP.hl=route(c.from,c.to);$$('.ctr.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');}},
 assignv:b=>push('assign',+b.dataset.id),
 assign:b=>{const c=G.contracts.find(x=>x.id==b.dataset.c),s=shipById(+b.dataset.s);if(!c||!s)return;assign(s,c);s.auto=s.auto;MAP.hl=null;ok(b,`${s.name} part vers ${SYSM[c.from].name}`);if(G.tut===1)G.tut=2;back();},
 sub:b=>push(b.dataset.v,b.dataset.id?+b.dataset.id:null),
 setpilot:b=>{const s=shipById(+b.dataset.s),p=pilotById(+b.dataset.p);if(s.pilot){const o=pilotById(s.pilot);if(o)o.ship=null;}if(p.ship){const o=shipById(p.ship);if(o)o.pilot=null;}s.pilot=p.id;p.ship=s.id;ok(b,`${p.name} prend les commandes de ${s.name}`);renderPanel();},
 toggle:b=>{const s=shipById(+b.dataset.id);s[b.dataset.k]=b.checked;blip('tap');buzz(5);},
 mine:b=>{const s=shipById(+b.dataset.id);if(!G.sys[s.loc].infra.depot||!SYSM[s.loc].res.length){toast('Il faut un dépôt et une ressource dans ce système','warn');return;}s.state='mine';ok(b,`${s.name} commence l'extraction`);renderPanel();},
 stopmine:b=>{const s=shipById(+b.dataset.id);s.state='idle';renderPanel();},
 maint:b=>{const s=shipById(+b.dataset.id);if(sendMaint(s)){ok(b);renderPanel();}},
 sellask:b=>confirmInline(b,'Confirmer la vente',()=>{const s=shipById(+b.dataset.id);const v=Math.round(shipValue(s));earn(v,'Vente');const p=pilotById(s.pilot);if(p)p.ship=null;G.ships=G.ships.filter(x=>x!==s);log(`${s.name} vendu ${fmtCr(v)}.`,'info');blip('cash');back();}),
 buyused:b=>{const u=(G.used||[]).find(x=>x.id==b.dataset.id);if(!u||G.cash<u.price||G.ships.length>=fleetCap())return;spend(u.price,'Achat d\'occasion');G.used=G.used.filter(x=>x!==u);const free=G.pilots.find(p=>!p.ship);const s=addShip(u.model,G.hq,free||null);s.wear=u.wear;s.auto=!!free&&!free.me;s.name=MODELS[u.model].name+' d\'occasion'+(G.ships.filter(x=>x.model===u.model).length>1?' '+G.ships.filter(x=>x.model===u.model).length:'');log(`Tu achètes ${s.name} à ${u.seller}.`,'good');ok(b,`${s.name} t'attend à ${SYSM[G.hq].name}`);renderPanel();},
 abandon:b=>{const s=shipById(+b.dataset.id);const r=abandonJob(s);ok(b,r==='line'?'La ligne s\'arrêtera après ce trajet':'Contrat abandonné');renderPanel();if($('#pop').classList.contains('show'))popClose();},
 buy:b=>{const k=b.dataset.m,M=MODELS[k];if(G.cash<M.price||G.ships.length>=fleetCap())return;spend(M.price,'Achat de vaisseau');const free=G.pilots.find(p=>!p.ship);const s=addShip(k,G.hq,free||null);s.wear=0;s.auto=true;
   log(`Nouveau vaisseau : ${s.name}${free?', piloté par '+free.name:''}.`,'good');ok(b,`${s.name} livré à ${SYSM[G.hq].name}`);renderPanel();},
 hire:b=>{const p=G.pool.find(x=>x.id==b.dataset.id);if(!p)return;spend(p.salary*5,'Embauche');G.pool=G.pool.filter(x=>x!==p);G.pilots.push(p);const s=G.ships.find(x=>!x.pilot);if(s){s.pilot=p.id;p.ship=s.id;}
   log(`${p.name} rejoint la compagnie${s?' aux commandes de '+s.name:''}.`,'good');ok(b,`${p.name} embauché`);renderPanel();},
 raise:b=>{const p=pilotById(+b.dataset.id);p.salary=Math.round(p.salary*1.1/10)*10;p.morale=Math.min(100,p.morale+10);ok(b);renderPanel();},
 bonus:b=>{const p=pilotById(+b.dataset.id);spend(p.salary*4,'Prime');p.morale=Math.min(100,p.morale+18);ok(b,`${p.name} apprécie`);renderPanel();},
 fireask:b=>confirmInline(b,'Confirmer le licenciement',()=>{const p=pilotById(+b.dataset.id);spend(p.salary*10,'Indemnités');quitPilot(p,'est licencié');for(const q of G.pilots)q.morale-=4;back();}),
 esys:b=>{UI.esys=b.dataset.v;renderPanel();focusSys(b.dataset.v);},
 build:b=>{const k=b.dataset.k,sid=b.dataset.s,I=INFRA[k];if(G.cash<I.cost)return;spend(I.cost,'Construction');G.sys[sid].infra[k]++;if(k==='factory'&&!G.sys[sid].recipe){const r=Object.keys(RECIPES).find(o=>SYSM[sid].res.includes(RECIPES[o].in));G.sys[sid].recipe=r||'alloy';}
   log(`${I.name} construit à ${SYSM[sid].name}.`,'good');ok(b,`${I.name} construit à ${SYSM[sid].name}`);renderPanel();},
 recipe:b=>{G.sys[b.dataset.s].recipe=b.dataset.v;ok(b);renderPanel();},
 research:b=>{G.research.cur=b.dataset.id;G.research.prog=0;if(!G.research.budget)G.research.budget=1500;ok(b,'Recherche lancée');renderPanel();},
 loan:b=>{const o=loanOffers()[+b.dataset.i];if(!o)return;const pay=annuity(o.a,o.r,o.w);G.loans.push({id:uid(),amount:o.a,rate:o.r,pay,left:o.w});earn(o.a,'Prêt');G.credit=Math.max(0,G.credit-6);log(`Prêt de ${fmtCr(o.a)} accordé.`,'info');ok(b,`+${fmtCr(o.a)} sur ton compte`);blip('cash');renderPanel();},
 repay:b=>{const l=G.loans.find(x=>x.id==b.dataset.id);const v=Math.round(l.left*l.pay*0.92);if(G.cash<v)return;spend(v,'Remboursement anticipé');G.loans=G.loans.filter(x=>x!==l);G.credit=Math.min(100,G.credit+10);ok(b,'Prêt soldé');renderPanel();},
 issue:b=>{const S=G.shares,n=S.total*0.05,cash=Math.round(S.price*n*0.95);S.total+=n;earn(cash,'Émission d\'actions');log(`Émission de 5 % d'actions : ${fmtCr(cash,true)}.`,'info');ok(b);renderPanel();
   if(S.ownShares/S.total<0.5)toast('Tu détiens moins de 50 % : risque d\'OPA hostile','warn');},
 buyback:b=>{const S=G.shares,n=S.total*0.05,cost=Math.round(S.price*n*1.05);if(G.cash<cost)return;spend(cost,'Rachat d\'actions');S.ownShares=Math.min(S.total,S.ownShares+n);ok(b);renderPanel();},
 rbuy:b=>{const r=G.rivals.find(x=>x.id===b.dataset.id);if(buyRivalShares(r,0.05)){ok(b,`Tu détiens ${fmtPct(r.ownedByPlayer)} de ${r.name}`);renderPanel();}else toast('Trésorerie insuffisante','warn');},
 rsell:b=>{const r=G.rivals.find(x=>x.id===b.dataset.id);sellRivalShares(r,0.05);ok(b);renderPanel();},
 ally:b=>{const r=G.rivals.find(x=>x.id===b.dataset.id);if(proposeAlliance(r)){ok(b,`Alliance avec ${r.name}`);}else{blip('bad');buzz([10,40,10]);fx(b,'shake',400);toast(`${r.name} refuse : trop de rivalité, ou tu pèses trop peu`,'warn');}renderPanel();},
 sysc:b=>{UI.cf='all';openTab('contracts');const id=b.dataset.id;VIEW.filterSys=id;popClose();},
 sysb:b=>{UI.ef='infra';UI.esys=b.dataset.id;openTab('empire');popClose();},
 shipd:b=>{openTab('fleet');push('ship',+b.dataset.id);popClose();},
 choice:b=>{const m=$('#modal'),e=m._e;if(!e)return;const ch=e.choices[+b.dataset.i];fx(b,'pulse',300);try{ch.f();}catch(err){console.error(err);}closeModal();if(PANEL.open)renderPanel();},
 // menu
 m:b=>menuAct(b.dataset.v,b)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=ACT[b.dataset.a];if(!f)return;if(b.tagName==='INPUT'&&b.type==='checkbox'){}else if(b.dataset.a!=='cprev')e.preventDefault();f(b,e);});
document.addEventListener('change',e=>{const b=e.target.closest('input[data-a="toggle"]');if(b)ACT.toggle(b);});
// filtre « contrats d'un système » : branche légère sur la vue contrats
const _vc=VIEWS.contracts;VIEWS.contracts=()=>{const fs=VIEW&&VIEW.filterSys;if(!fs)return _vc();const keep=G.contracts;G.contracts=keep.filter(c=>c.from===fs);const r=_vc();G.contracts=keep;
  r.h=`<button class="chipb on" data-a="clrsys">Départ : ${esc(SYSM[fs].name)} ✕</button>`+r.h;return r;};
ACT.clrsys=()=>{VIEW.filterSys=null;renderPanel();};

/* --- carte : toucher un système ou un vaisseau --- */
function onMapTap(h,x,y){if(!h){popClose();MAP.sel=null;return;}blip('tap');if(h.k==='sys')sysPop(h.id,x,y);else shipPop(h.id,x,y);}
function onDeliver(s,pay){if(MAP.sel&&MAP.sel.k==='ship'&&MAP.sel.id===s.id){}blip('cash');}
function onGameOver(win,title,txt){saveGame();setTimeout(()=>{SPEED_BEFORE=0;G.speed=0;const m=$('#modal'),c=$('#mcard');
  c.innerHTML=`<div class="mic ${win?'good':''}">${ic(win?'star':'flag',30)}</div><h2 class="reveal-in">${esc(title)}</h2><p>${esc(txt)}</p><p class="meta">Valeur finale : ${fmtCr(coValue())} · ${G.stats.deliv} livraisons</p>
   <div class="mch">${SCENARIOS.some(s=>s.id===G.scen)&&win?`<button class="btn wide" data-a="m" data-v="camp">Chapitre suivant</button>`:''}<button class="btn ${win&&G.scen!=='sandbox'?'sec':''} wide" data-a="m" data-v="keep">Continuer en bac à sable</button><button class="btn ghost wide" data-a="m" data-v="main">Menu principal</button></div>`;
  m._e=null;m.classList.remove('hidden');blip(win?'cash':'bad');spring('modal',0.9,1,v=>{c.style.transform=`scale(${v})`;c.style.opacity=clamp((v-0.9)/0.1,0,1);},{response:0.3});},400);}

/* --- menu principal --- */
let MENU_STATE='main',NEWOPT=null;
function showMenu(state){MENU_STATE=state||'main';coachHide();if(G&&!G.demo){saveGame();}const m=$('#menu');m.classList.remove('hidden');document.body.classList.add('inmenu');renderMenu();if(PANEL.open)closePanel();popClose();}
function hideMenu(){$('#menu').classList.add('hidden');document.body.classList.remove('inmenu');}
function slotTxt(i){const d=readSlot(i);if(!d)return null;const sc=SCENARIOS.find(s=>s.id===d.scen);const ago=Math.round((Date.now()-d.savedAt)/60000);
  return `${esc(d.coName)} · ${sc?esc(sc.sub):'Bac à sable'} · ${fmtDate(d.day).txt} · ${fmtCr(d.cash)} · ${ago<60?ago+' min':ago<1440?Math.round(ago/60)+' h':Math.round(ago/1440)+' j'}`;}
function renderMenu(){const m=$('#menu'),cur=slotCur(),cont=readSlot(cur),U=unlocked();let body='';
  if(MENU_STATE==='main')body=`${cont?`<button class="mbtn pri" data-a="m" data-v="continue"><b>Continuer</b><small>${slotTxt(cur)}</small></button>`:''}
    <button class="mbtn ${cont?'':'pri'}" data-a="m" data-v="career"><b>Nouvelle carrière</b><small>Un Kestrel usagé, 10 000 cr, et Ada pour te guider</small></button>
    <button class="mbtn" data-a="m" data-v="sand"><b>Bac à sable</b><small>Tout débloqué, tes règles, sans fin</small></button>
    <button class="mbtn" data-a="m" data-v="load"><b>Charger</b><small>3 emplacements de sauvegarde</small></button>
    <button class="mbtn" data-a="m" data-v="opts"><b>Réglages</b><small>Sons, vibrations</small></button>`;
  else if(MENU_STATE==='camp')body=SCENARIOS.map(s=>{const lk=!U.includes(s.id);return `<button class="mbtn ${lk?'lk':''}" data-a="m" data-v="scen" data-s="${s.id}" ${lk?'disabled':''}><b>${esc(s.sub)} · ${esc(s.name)}</b><small>${lk?'Termine le chapitre précédent':esc(s.desc)}</small><small class="goalm">${lk?'':esc(s.goal)+' · '+s.limit+' jours'}</small></button>`;}).join('')+back();
  else if(MENU_STATE==='sand'){NEWOPT=NEWOPT||{coName:'Fret Halo & Cie',hq:'prime',cash:500000,rivals:3,intensity:1};body=`<label class="fld"><span>Nom de ta compagnie</span><input id="mName" maxlength="28" value="${esc(NEWOPT.coName)}"></label>
    <div class="fld"><span>Siège</span><div class="chips">${SYS.filter(s=>s.pop>=4).map(s=>`<button class="chipb ${NEWOPT.hq===s.id?'on':''}" data-a="m" data-v="opt" data-k="hq" data-x="${s.id}">${esc(s.name)}</button>`).join('')}</div></div>
    <div class="fld"><span>Trésorerie de départ</span><div class="chips">${[[250000,'250 k'],[500000,'500 k'],[2000000,'2 M']].map(([v,l])=>`<button class="chipb ${NEWOPT.cash===v?'on':''}" data-a="m" data-v="opt" data-k="cash" data-x="${v}">${l}</button>`).join('')}</div></div>
    <div class="fld"><span>Rivaux</span><div class="chips">${[1,2,3].map(v=>`<button class="chipb ${NEWOPT.rivals===v?'on':''}" data-a="m" data-v="opt" data-k="rivals" data-x="${v}">${v}</button>`).join('')}</div></div>
    <div class="fld"><span>Événements</span><div class="chips">${[[0.5,'Calmes'],[1,'Normaux'],[1.6,'Intenses']].map(([v,l])=>`<button class="chipb ${NEWOPT.intensity===v?'on':''}" data-a="m" data-v="opt" data-k="intensity" data-x="${v}">${l}</button>`).join('')}</div></div>
    <button class="mbtn pri" data-a="m" data-v="slots" data-s="sandbox"><b>Choisir un emplacement</b></button>`+back();}
  else if(MENU_STATE==='slots'||MENU_STATE==='load'){const isNew=MENU_STATE==='slots';body=`<p class="mt">${isNew?'Où enregistrer cette nouvelle partie ?':'Quelle partie reprendre ?'}</p>`+[1,2,3].map(i=>{const t=slotTxt(i);
    return `<div class="slot"><button class="mbtn ${i===cur?'cur':''}" data-a="m" data-v="${isNew?'newin':'loadin'}" data-i="${i}" ${!t&&!isNew?'disabled':''}><b>Emplacement ${i}${i===cur?' · actif':''}</b><small>${t||'Vide'}</small></button>${t&&!isNew?`<button class="mdel" data-a="m" data-v="del" data-i="${i}">Effacer</button>`:''}</div>`;}).join('')+back();}
  else if(MENU_STATE==='opts')body=`<label class="tog"><span><b>Sons</b><small>Bips discrets sur les actions</small></span><input type="checkbox" id="oSnd" ${SND?'checked':''}><i></i></label><label class="tog"><span><b>Vibrations</b><small>Sur téléphone</small></span><input type="checkbox" id="oHap" ${HAP?'checked':''}><i></i></label>`+back();
  m.innerHTML=`<div class="mwrap"><div class="mlogo reveal-in"><svg viewBox="0 0 32 32" width="54" height="54" aria-hidden="true"><path d="M16 2l12 7v14l-12 7-12-7V9z" fill="none" stroke="#EE227D" stroke-width="2"/><path d="M10 19l6-9 6 9h-4l-2-3-2 3z" fill="#EE227D"/></svg><div><h1>CARGO EMPIRE</h1><p>Compagnies de fret dans l'univers de Cargo Quest</p></div></div><div class="mcard mat heavy">${body}</div></div>`;
  const oS=$('#oSnd'),oH=$('#oHap');if(oS)oS.onchange=()=>{SND=oS.checked;try{localStorage.setItem('cargoEmpire.snd',SND?'1':'0');}catch(e){}};if(oH)oH.onchange=()=>{HAP=oH.checked;try{localStorage.setItem('cargoEmpire.hap',HAP?'1':'0');}catch(e){}};
  function back(){return `<button class="mbtn sub" data-a="m" data-v="main"><b>‹ Retour</b></button>`;}}
let PEND=null;
function menuAct(v,b){blip('tap');
  if(v==='main'||v==='camp'||v==='sand'||v==='load'||v==='opts'){if(v==='main'&&G&&G.over&&!G.demo){}MENU_STATE=v;$('#modal').classList.add('hidden');$('#menu').classList.remove('hidden');renderMenu();return;}
  if(v==='continue'){if(loadSlot(slotCur()))startLoaded();return;}
  if(v==='scen'){PEND={scen:b.dataset.s};MENU_STATE='slots';renderMenu();return;}
  if(v==='career'){PEND={scen:'career',coName:'Fret Halo & Cie'};MENU_STATE='slots';renderMenu();return;}
  if(v==='opt'){const k=b.dataset.k;NEWOPT[k]=k==='hq'?b.dataset.x:+b.dataset.x;const n=$('#mName');if(n)NEWOPT.coName=n.value||NEWOPT.coName;renderMenu();return;}
  if(v==='slots'){const n=$('#mName');if(n)NEWOPT.coName=n.value.trim()||'Ma compagnie';PEND={scen:'sandbox',...NEWOPT,rivals:['vega','kael','orfeu'].slice(0,NEWOPT.rivals)};MENU_STATE='slots';renderMenu();return;}
  if(v==='newin'){const i=+b.dataset.i;if(readSlot(i)&&!b.dataset.armed){confirmInline(b,`<b>Écraser l'emplacement ${i} ?</b><small>Touche encore pour confirmer</small>`,()=>{});return;}
    try{localStorage.setItem('cargoEmpire.cur',String(i));}catch(e){}newGame(PEND||{scen:'s1'});G.speed=1;saveGame();startLoaded(true);return;}
  if(v==='loadin'){if(loadSlot(+b.dataset.i))startLoaded();return;}
  if(v==='del'){confirmInline(b,'Sûr ?',()=>{try{localStorage.removeItem(SKEY(+b.dataset.i));}catch(e){}renderMenu();});return;}
  if(v==='keep'){G.over=null;G.scen='sandbox';G.speed=1;$('#modal').classList.add('hidden');saveGame();topUpdate();return;}}
function startLoaded(fresh){hideMenu();if(G&&!G.used)genUsed();coachHide();ADAQ.length=0;$('#modal').classList.add('hidden');EV_QUEUE=[];G.demo=false;if(G.speed===0&&!G.over)G.speed=1;
  if(!fresh){const rep=offlineCatchUp();if(rep&&rep.days>0.2){queueEvent({title:'Pendant ton absence',icon:'spark',good:true,txt:`${rep.h.toFixed(1).replace('.',',')} h d'absence, soit ${rep.days.toFixed(1).replace('.',',')} jours de jeu. Tes pilotes ont fait ${rep.deliv} livraison${rep.deliv>1?'s':''} : ${fmtCr(rep.cash,true)}.`,choices:[{t:'Reprendre la main',f:()=>{}}],def:0});}}
  MAP.safe={l:0,r:86,t:64,b:54};mapFit();topUpdate();saveGame();if(!fresh&&G.career&&G.tut>=0&&G.tut<TUT.length)setTimeout(tutShow,300);
  if(fresh&&G.career){G.speed=0;setTimeout(()=>{tutStart();topUpdate();},400);}
  else if(fresh&&G.scen==='s1')setTimeout(()=>queueEvent({title:'L\'héritage d\'Ada',icon:'flag',good:true,txt:'Ada t\'a laissé un vieux Workhorse et une licence. Ouvre Contrats, choisis une livraison et affecte-lui ton vaisseau. Coche « pilote automatique » dans Flotte pour qu\'il travaille seul. Objectif : 3 M cr de valeur en un an.',choices:[{t:'Au travail',f:()=>{openTab('contracts');}}],def:0}),500);
  else if(fresh){const sc=SCENARIOS.find(s=>s.id===G.scen);if(sc)setTimeout(()=>queueEvent({title:sc.name,icon:'flag',good:true,txt:sc.desc+' Objectif : '+sc.goal.charAt(0).toLowerCase()+sc.goal.slice(1)+' en '+sc.limit+' jours.',choices:[{t:'C\'est parti',f:()=>{}}],def:0}),500);}}

/* --- boucle --- */
let PDOWN=false;addEventListener('pointerdown',()=>PDOWN=true,true);addEventListener('pointerup',()=>setTimeout(()=>PDOWN=false,250),true);addEventListener('pointercancel',()=>PDOWN=false,true);
let lastT=performance.now(),acc=0,uiAcc=0;
function loop(now){const dt=Math.min(0.1,(now-lastT)/1000);lastT=now;
  if(G&&!G.over&&G.speed>0&&$('#modal').classList.contains('hidden')){acc+=dt*G.speed/DAY_SEC;while(acc>0.004){const st=Math.min(acc,0.02);tick(st);acc-=st;}}
  mapDraw(dt);uiAcc+=dt;if(uiAcc>0.5&&G){uiAcc=0;if(!G.demo)topUpdate();if(PANEL.open&&!PDOWN&&!document.querySelector('#pb [data-armed]')&&!$('#pb').matches(':focus-within'))renderPanel();if($('#pop').classList.contains('show')&&MAP.sel){/* live */}}
  requestAnimationFrame(loop);}
function boot(){shell();try{SND=localStorage.getItem('cargoEmpire.snd')!=='0';HAP=localStorage.getItem('cargoEmpire.hap')!=='0';}catch(e){}
  mapInit($('#map'));panelDrag();elastic();
  // partie de démonstration derrière le menu
  newGame({scen:'sandbox',cash:1e6,ships:['workhorse','kestrel','lumen','hauler'],events:false});G.demo=true;G.speed=4;
  for(const s of G.ships)s.auto=true;for(let i=0;i<40;i++)tick(0.25);
  MAP.safe={l:0,r:0,t:0,b:0};mapFit(true);showMenu('main');requestAnimationFrame(loop);
  addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.demo)saveGame();});addEventListener('pagehide',()=>{if(G&&!G.demo)saveGame();});
  addEventListener('keydown',e=>{if(!G||G.demo||e.target.tagName==='INPUT')return;if(e.code==='Space'){e.preventDefault();G.speed=G.speed?0:1;topUpdate();}if(e.key==='Escape'){if(PANEL.open)closePanel();else popClose();}});}
/* rebond élastique en butée des listes du panneau (tactile) */
function elastic(){let sc=null,y0=0,off=0;
  document.addEventListener('touchstart',e=>{const el=e.target.closest('#pb,.mcard');if(!el||RM.matches){sc=null;return;}sc=el;y0=e.touches[0].clientY;off=0;sc.style.transition='none';},{passive:true});
  document.addEventListener('touchmove',e=>{if(!sc)return;const dy=e.touches[0].clientY-y0,top=sc.scrollTop<=0,bot=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-1;
    if((top&&dy>0)||(bot&&dy<0)){off=rubber(dy,300);sc.style.transform=`translateY(${off}px)`;}else if(off){off=0;sc.style.transform='';}},{passive:true});
  const rel=()=>{if(!sc)return;if(off){const el=sc;spring('rb',off,0,v=>el.style.transform=v?`translateY(${v}px)`:'',{response:0.4,damping:0.8});}sc=null;off=0;};
  document.addEventListener('touchend',rel,{passive:true});document.addEventListener('touchcancel',rel,{passive:true});}
document.addEventListener('DOMContentLoaded',boot);
