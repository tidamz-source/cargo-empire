/* ===== carrière progressive : objectifs, déblocages, tutoriel d'Ada ===== */
const kStr=n=>fmtCr(n);
const MILESTONES=[
 {t:'Gagner tes premiers 25 000 cr',ok:g=>g.cash>=25000,prog:g=>g.cash/25000,txt:g=>fmtCr(g.cash)+' / 25 000 cr'},
 {t:'Devenir Artisan : 120 000 cr de valeur',ok:()=>coValue()>=1.2e5,prog:()=>coValue()/1.2e5,txt:()=>fmtCr(coValue())+' / 120 000 cr'},
 {t:'Acheter un 2e vaisseau et recruter un pilote',ok:g=>g.ships.length>=2&&g.pilots.some(p=>!p.me),prog:g=>((g.ships.length>=2)+g.pilots.some(p=>!p.me))/2,txt:g=>`${g.ships.length>=2?'✓':'·'} vaisseau  ${g.pilots.some(p=>!p.me)?'✓':'·'} pilote`},
 {t:'Devenir Transporteur : 500 000 cr de valeur',ok:()=>coValue()>=5e5,prog:()=>coValue()/5e5,txt:()=>fmtCr(coValue())+' / 500 000 cr'},
 {t:'Devenir Compagnie : 2 M cr de valeur',ok:()=>coValue()>=2e6,prog:()=>coValue()/2e6,txt:()=>fmtCr(coValue())+' / 2 M cr'},
 {t:'Prendre le nord à Vega : n°1 à Corvus, Lumen et Kestrel 30 jours',ok:g=>(g.flags.s2streak||0)>=30,prog:g=>(g.flags.s2streak||0)/30,txt:g=>(g.flags.s2streak||0)+' / 30 jours en tête'},
 {t:'Devenir Consortium : 8 M cr de valeur',ok:()=>coValue()>=8e6,prog:()=>coValue()/8e6,txt:()=>fmtCr(coValue())+' / 8 M cr'},
 {t:'Racheter Kael Logistique',ok:g=>!!g.flags.took_kael,prog:g=>{const r=g.rivals.find(r=>r.id==='kael');return r?r.ownedByPlayer/0.51:1;},txt:g=>{const r=g.rivals.find(r=>r.id==='kael');return r?Math.round(r.ownedByPlayer*100)+' % / 51 % des actions':'Racheté';}},
 {t:'Bâtir un Empire : 30 M cr de valeur',ok:()=>coValue()>=3e7,prog:()=>coValue()/3e7,txt:()=>fmtCr(coValue())+' / 30 M cr'}];
const UNLOCK_TXT=[null,
 {t:'Te voilà Artisan',b:'Le chantier est ouvert : dans Flotte › Acheter, regarde les occasions de la semaine, bien moins chères que le neuf. Puis recrute un pilote dans Équipage. Un pilote recruté peut voler seul en pilote automatique pendant que tu choisis tes propres contrats. Les lignes de passagers apparaissent aussi.',spot:'#r_fleet'},
 {t:'Transporteur !',b:'Les grandes compagnies t\'ont remarqué : Consortium Vega, Kael Logistique, Maison d\'Orfeu. Leurs parts de marché s\'affichent autour des systèmes. Empire ouvre les hangars, dépôts et ateliers ; Finances ouvre la banque. La contrebande paie bien, mais gare aux douanes.',spot:'#r_empire'},
 {t:'Une vraie compagnie',b:'Recherche, mines et usines sont disponibles dans Empire. Les factions te connaissent : sers leurs systèmes pour toucher des subventions (Finances › Factions). Les événements deviennent plus fréquents.',spot:'#r_empire'},
 {t:'Consortium',b:'La Bourse ouvre dans Finances : achète les actions des rivaux jusqu\'à l\'OPA. Les stations privées se construisent dans Empire. Garde plus de 50 % de ta propre compagnie.',spot:'#r_finance'},
 {t:'Empire',b:'Tu domines le commerce de la galaxie. Continue aussi longtemps que tu veux.',spot:null}];
function careerCheck(){if(!G.career||G.demo)return;
  const r=rankOf(coValue())[1];if(r>(G.rank||0)){for(let k=(G.rank||0)+1;k<=r;k++){const u=UNLOCK_TXT[k];if(u)adaSay(u.t,u.b,u.spot);}G.rank=r;log(`Ta compagnie passe au rang ${RANKS[r][0]}.`,'good');blip('cash');}
  if((G.rank||0)>=3){const ok=['corvus','lumen','kest'].every(z=>leaderOf(z)==='p');G.flags.s2streak=ok?(G.flags.s2streak||0)+1:0;}
  while((G.ms||0)<MILESTONES.length&&MILESTONES[G.ms||0].ok(G)){G.ms=(G.ms||0)+1;const n=MILESTONES[G.ms];
    if(G.ms>=MILESTONES.length){gameOver(true,'Empire bâti',`${G.coName} règne sur le fret de la galaxie en ${Math.ceil(G.day)} jours. Tu peux continuer à jouer.`);break;}
    if(G.ms>1)adaSay('Objectif atteint','Prochain cap : '+n.t.charAt(0).toLowerCase()+n.t.slice(1)+'.',null);}}

/* --- carte du mentor (Ada) + mise en avant --- */
const ADAQ=[];let TUTI=null;
function coachEl(){let c=$('#coach');if(!c){document.body.insertAdjacentHTML('beforeend','<div id="coach" class="mat heavy" role="status"></div>');c=$('#coach');}return c;}
function spot(sel){$$('.spot').forEach(e=>e.classList.remove('spot'));MAP.spot=null;if(!sel)return;if(sel.startsWith('map:')){MAP.spot=sel.slice(4);return;}const el=$(sel);if(el)el.classList.add('spot');}
function coach(title,body,btn,onBtn,step){const c=coachEl();c.innerHTML=`<span class="av ada">A</span><div class="cb"><b>${esc(title)}</b><p>${body}</p>${btn?`<button class="btn" id="coachBtn">${esc(btn)}</button>`:''}${step?`<small class="cstep">${step}</small>`:''}</div>${btn?'':'<button class="ib" id="coachX" aria-label="Masquer">'+ic('close',18)+'</button>'}`;
  c.classList.add('show');fx(c,'reveal',500);const b=$('#coachBtn');if(b)b.onclick=()=>{blip('tap');onBtn&&onBtn();};const x=$('#coachX');if(x)x.onclick=()=>{c.classList.remove('show');spot(null);};}
function coachHide(){const c=$('#coach');if(c)c.classList.remove('show');spot(null);}
function adaSay(t,b,sp){if(OFFLINE||!G||G.demo)return;ADAQ.push({t,b,sp});if(G.tut>=0&&G.tut<TUT.length)return;adaNext();}
function adaNext(){const m=ADAQ.shift();if(!m){coachHide();return;}coach(m.t,esc(m.b),'Compris',()=>adaNext());spot(m.sp);}
// étapes du tutoriel
const TUT=[
 {t:'Bienvenue, patron',b:'Moi c\'est Ada. Tu démarres avec un Kestrel usagé et 10 000 cr. C\'est toi qui pilotes : pas de salaire à verser, mais chaque jour de vol coûte de l\'entretien. On commence ?',btn:'On commence'},
 {t:'Ton port d\'attache',b:'Voici Néon Prime, ton siège. Touche-le sur la carte.',spot:'map:prime',done:()=>MAP.sel&&MAP.sel.k==='sys'&&MAP.sel.id==='prime'},
 {t:'Les contrats',b:'Des clients cherchent un transporteur. Ouvre <b>Contrats</b>, à droite.',spot:'#r_contracts',done:()=>PANEL.open&&VIEW&&VIEW.tab==='contracts'},
 {t:'Choisir une livraison',b:'Ton Kestrel porte 12 t. Les contrats qu\'il peut prendre sont en haut. Touche <b>Affecter</b> sur l\'un d\'eux.',spot:'#pb [data-a=assignv]',done:()=>VIEW&&VIEW.sub==='assign'||G.ships.some(s=>s.job)},
 {t:'Choisir le vaisseau',b:'Le jeu estime ce que chaque vaisseau rapporterait. Touche ton Kestrel pour partir.',spot:'#pb .lrow.best',done:()=>G.ships.some(s=>s.job)},
 {t:'Le temps',b:'Ton Kestrel va charger puis livrer. Accélère le temps avec <b>×2</b> ou <b>×4</b>. La pause est à gauche.',spot:'#speed',done:()=>G.speed>=2||G.stats.deliv>0},
 {t:'En route',b:'Livre avant le délai pour être payé plein tarif. Chaque système où tu livres pour la première fois se dévoile, avec ses voisins.',done:()=>G.stats.deliv>0},
 {t:'Première paie !',b:'Bien joué. Recommence : choisis un nouveau contrat dans Contrats. Garde un œil sur l\'usure dans <b>Flotte</b> : au-delà de 70 %, les pannes guettent. Premier cap : 25 000 cr.',btn:'Compris'}];
function tutStart(){G.tut=0;tutShow();}
function tutShow(){const s=TUT[G.tut];if(!s){G.tut=TUT.length;coachHide();adaNext();return;}coach(s.t,s.b,s.btn,()=>{G.tut++;tutShow();},`Étape ${G.tut+1} sur ${TUT.length}`);spot(s.spot);}
function tutTick(){if(!G||G.demo||!G.career)return;
  if(G.tut>=0&&G.tut<TUT.length){const s=TUT[G.tut];if(s.spot&&!s.spot.startsWith('map:')&&!$('.spot'))spot(s.spot);if(s.done&&s.done()){G.tut++;blip('ok');tutShow();}}
  // conseils ponctuels
  const k=G.ships[0];if(k&&k.wear>62&&!G.ada.wear){G.ada.wear=1;adaSay('Ton vaisseau fatigue',`${k.name} est usé à ${Math.round(k.wear)} %. Envoie-le en révision depuis Flotte quand il est à quai : une panne coûte bien plus cher.`,'#r_fleet');}
  if(G.cash<1500&&!G.ada.poor&&G.day>3){G.ada.poor=1;adaSay('Trésorerie serrée','Il te reste peu de crédits. Privilégie les contrats proches et bien payés, et évite les trajets à vide.',null);}
  if(F('auto')&&!G.ada.auto){G.ada.auto=1;adaSay('Ton premier pilote','Ouvre son vaisseau dans Flotte et coche « Pilote automatique » : il trouvera ses contrats tout seul, même quand le jeu est fermé.','#r_fleet');}
  if(G.ships.length>=2&&!G.pilots.some(p=>!p.me)&&!G.ada.crew&&F('crew')){G.ada.crew=1;adaSay('Un vaisseau sans pilote','Ton nouveau vaisseau attend un pilote. Recrute-le dans Équipage.','#r_crew');}}
setInterval(tutTick,300);
