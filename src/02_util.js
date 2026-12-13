/* ===== utilitaires ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let _seed=Date.now()%2147483647;const rnd=()=>Math.random();
const pick=a=>a[Math.floor(rnd()*a.length)],rint=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nbsp=' ';
function fmtN(n){return Math.round(n).toLocaleString('fr-FR').replace(/ | /g,nbsp);}
function fmtCr(n,sign){const a=Math.abs(n);let s;
  if(a>=1e9)s=(n/1e9).toFixed(2).replace('.',',')+nbsp+'Md';else if(a>=1e6)s=(n/1e6).toFixed(a>=1e7?1:2).replace('.',',')+nbsp+'M';else s=fmtN(n);
  return (sign&&n>0?'+':'')+s+nbsp+'cr';}
const fmtPct=(x,d=0)=>(x*100).toFixed(d).replace('.',',')+nbsp+'%';
function fmtDate(d){const y=Math.floor(d/360)+1,w=Math.floor((d%360)/7)+1,dd=Math.floor(d%7)+1;return {y,w,d:dd,txt:`An ${y} · sem. ${w} · j. ${dd}`};}
const fmtDays=d=>d<1?Math.max(1,Math.round(d*24))+nbsp+'h':(d<10?d.toFixed(1).replace('.',','):Math.round(d))+nbsp+'j';
const RM=matchMedia('(prefers-reduced-motion: reduce)');

/* --- ressort (amorti critique par défaut), repart toujours de la valeur courante --- */
const springs=new Map();
function spring(key,from,to,onUpdate,{response=0.35,damping=1,velocity=0,onDone}={}){
  const cur=springs.get(key);let x=cur?cur.x:from,v=cur?cur.v:velocity;if(cur&&velocity)v=velocity;
  const k=Math.pow(2*Math.PI/response,2),c=4*Math.PI*damping/response;
  const s={x,v,to,onUpdate,onDone,k,c};springs.set(key,s);
  if(RM.matches){s.x=to;s.v=0;onUpdate(to);springs.delete(key);onDone&&onDone();return;}
  if(!_springRun){_springRun=true;let last=performance.now();
    const step=now=>{const dt=Math.min(0.032,(now-last)/1000);last=now;
      for(const [kk,sp] of springs){for(let i=0;i<4;i++){const a=-sp.k*(sp.x-sp.to)-sp.c*sp.v;sp.v+=a*dt/4;sp.x+=sp.v*dt/4;}
        sp.onUpdate(sp.x);if(Math.abs(sp.x-sp.to)<0.05&&Math.abs(sp.v)<0.5){sp.onUpdate(sp.to);springs.delete(kk);sp.onDone&&sp.onDone();}}
      if(springs.size)requestAnimationFrame(step);else _springRun=false;};
    requestAnimationFrame(step);}}
let _springRun=false;
function springStop(key){springs.delete(key);}
// projection de l'élan (Apple)
const project=(v,d=0.998)=>(v/1000)*d/(1-d);
function rubber(over,dim,c=0.55){return (over*dim*c)/(dim+c*Math.abs(over));}

/* --- retours sensoriels : son court + vibration, même image --- */
let AC=null,SND=true,HAP=true;
function blip(kind){if(!SND)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
  const f={ok:[660,990],tap:[520,520],bad:[220,150],cash:[880,1320],alert:[440,330]}[kind]||[600,600];
  o.type=kind==='bad'||kind==='alert'?'triangle':'sine';o.frequency.setValueAtTime(f[0],t);o.frequency.exponentialRampToValueAtTime(f[1],t+0.09);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(kind==='tap'?0.03:0.07,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
  o.connect(g).connect(AC.destination);o.start(t);o.stop(t+0.18);}catch(e){}}
function buzz(ms){if(HAP&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}}
function fx(el,cls,ms){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),ms||450);}

/* --- icônes (trait) --- */
const ICONS={
 contracts:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
 fleet:'<path d="M12 2l5 17-5-4-5 4z"/>',
 crew:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3.2-5.5 6-5.5s5.4 1.9 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.6c2.6 0 4.5 1.6 5 4.4"/>',
 empire:'<path d="M3 21V9l5-3v15M8 21V4l8 4v13M16 21v-9l5 2v7M2 21h20"/>',
 finance:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',play:'<path d="M7 4.5l12 7.5-12 7.5z"/>',
 close:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',
 alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
 box:'<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/>',pax:'<circle cx="12" cy="7" r="3.5"/><path d="M5 21c1-5 4-7 7-7s6 2 7 7"/>',
 skull:'<path d="M5 11a7 7 0 1114 0v4l-2 1v3H7v-3l-2-1z"/><circle cx="9.5" cy="11.5" r="1.6"/><circle cx="14.5" cy="11.5" r="1.6"/>',
 pick:'<path d="M4 20l9-9M14 4c3 0 6 3 6 6-2-1.5-4-2-6-2s-4 .5-6 2c0-3 3-6 6-6z"/>',
 star:'<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.1 5.8 20.9l1.6-7L2 9.2l7.1-.6z"/>',
 wrench:'<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
 flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',map:'<path d="M9 4l6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14M15 6v14"/>',
 lab:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/>',bank:'<path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18"/>',
 handshake:'<path d="M2 12l4-4 4 2 4-3 4 3 4 2M6 8v6l4 4 2-1 2 1 4-4"/>',spark:'<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4"/>'};
const ic=(n,s=20)=>`<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||''}</svg>`;

const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const deS=id=>{const n=SYSM[id].name;if(n.startsWith('Le '))return 'du '+n.slice(3);return /^[AEIOUÉÈÂÎÔÛH]/.test(n)?"d'"+n:'de '+n;};
