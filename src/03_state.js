/* ===== état, graphe, création de partie, sauvegardes ===== */
const SYSM=Object.fromEntries(SYS.map(s=>[s.id,s]));
const ADJ={};for(const s of SYS)ADJ[s.id]=[];
const dist=(a,b)=>Math.hypot(SYSM[a].x-SYSM[b].x,SYSM[a].y-SYSM[b].y);
for(const [a,b] of LINKS){ADJ[a].push(b);ADJ[b].push(a);}
const linkDays=(a,b)=>dist(a,b)/120;
// plus court chemin (Dijkstra) — renvoie liste de systèmes
const _pc={};
function route(a,b){if(a===b)return [a];const k=a+'>'+b;if(_pc[k])return _pc[k];
  const D={},P={},Q=new Set(SYS.map(s=>s.id));for(const s of Q)D[s]=Infinity;D[a]=0;
  while(Q.size){let u=null;for(const s of Q)if(u===null||D[s]<D[u])u=s;Q.delete(u);if(u===b)break;
    for(const v of ADJ[u])if(Q.has(v)){const nd=D[u]+linkDays(u,v);if(nd<D[v]){D[v]=nd;P[v]=u;}}}
  const p=[b];while(p[0]!==a)p.unshift(P[p[0]]);return _pc[k]=p;}
const routeDays=(a,b)=>{const p=route(a,b);let d=0;for(let i=0;i<p.length-1;i++)d+=linkDays(p[i],p[i+1]);return d;};
const jumps=(a,b)=>route(a,b).length-1;
const stName=(sys,i)=>SYSM[sys].st[i%SYSM[sys].st.length][1];

let G=null;           // partie en cours
let UID=1;const uid=()=>UID++;

function mkPilot(lvl){const traits=[];const T=Object.keys(TRAITS);const n=rnd()<0.35?2:1;while(traits.length<n){const t=pick(T);if(!traits.includes(t))traits.push(t);}
  const skill=clamp(Math.round((lvl||2)+rnd()*2-0.5),1,5);let sal=150+skill*90+rint(-20,40);if(traits.includes('econome'))sal*=0.8;if(traits.includes('star'))sal*=1.3;
  return {id:uid(),name:pick(FIRST)+' '+pick(LAST),traits,skill,morale:rint(58,80),salary:Math.round(sal/10)*10,xp:0,ship:null,hue:pick([PAL.pink,PAL.coral,PAL.teal,PAL.steel,PAL.plum]),work:0,leave:0};}
function expectSal(p){let e=150+p.skill*90;if(p.traits.includes('star'))e*=1.3;if(p.traits.includes('econome'))e*=0.8;return e;}

function mkMarket(s){const m={};for(const g in GOODS){const G0=GOODS[g];
  let sup=1,dem=1;
  if(G0.raw){sup=s.res.includes(g)?2.6:0.5;dem=s.res.includes(g)?0.5:1.2;}
  else if(G0.ill){sup=FACTIONS[s.fac].lawful?0.2:1.6;dem=FACTIONS[s.fac].lawful?1.8:0.8;}
  else{const prod={food:['thal','kest','vesper'],meds:['prime','orfeu'],chips:['prime','lumen'],silk:['vesper','orfeu'],he3:['ombra','aube'],alloy:['cendre','ombra']}[g]||[];
    sup=prod.includes(s.id)?2.2:0.8;dem=0.6+s.pop*0.12;}
  m[g]={s:sup,d:dem,s0:sup,d0:dem,p:G0.base};}
  return m;}
function priceOf(sysId,g){const m=G.sys[sysId].market[g];let f=Math.sqrt(m.d/m.s);const sh=G.sys[sysId].shortage;if(sh&&sh.g===g)f*=2;return GOODS[g].base*clamp(f,0.4,3);}

function newGame(opt){
  const sc=SCENARIOS.find(s=>s.id===opt.scen);const career=opt.scen==='career';
  G={v:1,scen:opt.scen||'sandbox',career,rank:0,known:{},tut:career?0:-1,ada:{},day:0,speed:1,cash:career?10000:sc?sc.cash:opt.cash||500000,hq:sc?sc.hq:opt.hq||'prime',coName:opt.coName||'Fret Halo & Cie',
    sys:{},contracts:[],ships:[],pilots:[],pool:[],research:{done:[],cur:null,prog:0,budget:1500},loans:[],credit:55,
    shares:{total:1e6,ownShares:780000,price:0,hist:[]},rivals:[],rep:{guild:10,cons:0,frat:-5,build:0,free:0},wars:[],mods:{},
    ledger:[],hist:{value:[],cash:[]},journal:[],flags:{},stats:{deliv:0,earned:0,neg:0},deliv:{},evOn:opt.events!==false,intensity:opt.intensity||1,
    created:Date.now(),savedAt:Date.now()};
  for(const s of SYS)G.sys[s.id]={market:mkMarket(s),infra:{hangar:0,depot:0,mine:0,factory:0,workshop:0,station:0},depot:{},recipe:null,blockade:0,shortage:null,tax:0,del:{}};
  if(!career)G.sys[G.hq].infra.hangar=1;
  const ships=career?['kestrel']:sc?sc.ships:(opt.ships||['workhorse','kestrel']);
  if(career){const me={id:uid(),name:'Toi',me:true,traits:[],skill:2,morale:100,salary:0,xp:0,ship:null,hue:PAL.pink,work:0,leave:0};G.pilots.push(me);const k=addShip('kestrel',G.hq,me);k.wear=38;k.name='Kestrel usagé';}
  else for(const m of ships){const p=mkPilot(2);G.pilots.push(p);addShip(m,G.hq,p);}
  reveal(G.hq,true);if(!career)for(const s of SYS)G.known[s.id]=2;
  for(let i=0;i<4;i++)G.pool.push(mkPilot(rint(1,4)));
  const rv=career?['vega','kael','orfeu']:sc?sc.rivals:(opt.rivals||['vega','kael','orfeu']);
  for(const id of rv){const d=RIVALS_DEF.find(r=>r.id===id);G.rivals.push({id:d.id,name:d.name,col:d.col,home:d.home,zone:d.zone.slice(),cash:d.cash,ships:d.ships,aggr:d.aggr,
    rivalry:10,ally:false,priceWar:{},ownedByPlayer:0,price:0,hist:[],vis:[]});}
  for(const r of G.rivals){if(r.zone.includes(G.hq))r.zone=r.zone.filter(z=>z!==G.hq);for(let i=0;i<Math.min(r.ships,6);i++)r.vis.push(mkVis(r));
    for(const z of r.zone)G.sys[z].del[r.id]=r.ships*0.11/Math.max(1,r.zone.length/3)/0.033*0.9;}
  for(const s of SYS)G.sys[s.id].del.ind=s.pop*0.12/0.033;
  if(!career&&(!sc||sc.id!=='s1'))for(const s of G.ships)s.auto=true;
  for(let i=0;i<5;i++)genContracts(true);genUsed();
  updShares();log('Fondation de '+G.coName+' à '+SYSM[G.hq].name+'.','info');
  return G;}
function addShip(model,loc,pilot){const M=MODELS[model];const n=G.ships.filter(s=>s.model===model).length+1;
  const s={id:uid(),model,name:M.name+' '+['I','II','III','IV','V','VI','VII','VIII','IX','X'][(n-1)%10]+(n>10?'+':''),pilot:pilot?pilot.id:null,loc,state:'idle',path:null,seg:0,prog:0,job:null,wear:rint(5,20),auto:false,earned:0,timer:0,cargo:null};
  if(pilot)pilot.ship=s.id;G.ships.push(s);return s;}
function mkVis(r){const a=pick(r.zone),b=pick(ADJ[a]);return {a,b,t:rnd(),sp:0.25+rnd()*0.2};}
const shipById=id=>G.ships.find(s=>s.id===id),pilotById=id=>G.pilots.find(p=>p.id===id);
const fleetCap=()=>3+G.sys[G.hq].infra.hangar*3+SYS.reduce((a,s)=>a+(s.id!==G.hq?G.sys[s.id].infra.hangar*3:0),0);
const has=t=>G.research.done.includes(t);
function shipValue(s){return MODELS[s.model].price*0.75*(1-s.wear*0.004);}
function infraValue(){let v=0;for(const id in G.sys)for(const k in G.sys[id].infra)v+=G.sys[id].infra[k]*INFRA[k].cost*0.6;return v;}
function avgProfit(n=30){const L=G.ledger.slice(-n);if(!L.length)return 0;return L.reduce((a,x)=>a+x.inc-x.exp,0)/Math.max(L.length,n);}
function coValue(){if(!G)return 0;let v=G.cash+infraValue();for(const s of G.ships)v+=shipValue(s);
  for(const id in G.sys)for(const g in G.sys[id].depot)v+=G.sys[id].depot[g]*GOODS[g].base*0.7;
  for(const l of G.loans)v-=l.left*l.pay;for(const r of G.rivals)v+=r.ownedByPlayer*rivalValue(r)*0.9;
  return v+Math.max(0,avgProfit())*25;}
function rivalValue(r){return r.cash+r.ships*520000;}
const RANKS=[['Indépendant',0],['Artisan',1.2e5],['Transporteur',5e5],['Compagnie',2e6],['Consortium',8e6],['Empire',3e7]];
function rankOf(v){let i=0;RANKS.forEach((r,k)=>{if(v>=r[1])i=k;});return [RANKS[i][0],i];}
function log(txt,kind){G.journal.push({day:G.day,txt,kind:kind||'info'});if(G.journal.length>160)G.journal.shift();if(typeof onLog==='function')onLog(txt,kind);}

/* --- sauvegardes : 3 emplacements + emplacement actif --- */
const SKEY=i=>'cargoEmpire.slot'+i;
const slotCur=()=>{try{return +localStorage.getItem('cargoEmpire.cur')||1;}catch(e){return 1;}};
function saveGame(){if(!G||G.demo)return;G.savedAt=Date.now();G.uid=UID;try{localStorage.setItem(SKEY(slotCur()),JSON.stringify(G));}catch(e){console.warn('save',e);}}
function readSlot(i){try{const d=JSON.parse(localStorage.getItem(SKEY(i))||'null');return d&&d.v===1?d:null;}catch(e){return null;}}
function loadSlot(i){const d=readSlot(i);if(!d)return false;G=d;UID=d.uid||5000;try{localStorage.setItem('cargoEmpire.cur',String(i));}catch(e){}return true;}
function unlocked(){try{return JSON.parse(localStorage.getItem('cargoEmpire.unlock')||'["s1"]');}catch(e){return ['s1'];}}
function unlock(id){const u=unlocked();if(!u.includes(id)){u.push(id);try{localStorage.setItem('cargoEmpire.unlock',JSON.stringify(u));}catch(e){}}}

/* --- carrière : brouillard et fonctions débloquées par rang --- */
function reveal(id,visit){if(!G.known)G.known={};if(visit)G.known[id]=2;else if(!G.known[id])G.known[id]=1;if(visit)for(const n of ADJ[id])if(!G.known[n])G.known[n]=1;}
const seen=id=>!G||!G.career||!!(G.known&&G.known[id]);
const visited=id=>!G||!G.career||(G.known&&G.known[id]===2);
const FEAT={buy:1,crew:1,pax:1,rivals:2,infra:2,bank:2,contra:2,lab:3,mine:3,fac:3,bourse:4,station:4};
function F(k){if(!G||!G.career)return true;if(k==='auto')return G.pilots.some(p=>!p.me);return (G.rank||0)>=(FEAT[k]||0);}
