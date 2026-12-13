/* ===== carte 2D néon : rendu canvas + gestes (glisser, pincer, élan, rebond) ===== */
const MAP={cv:null,ctx:null,W:0,H:0,dpr:1,cam:{x:390,y:232,z:1.6},sel:null,hl:null,t:0,safe:{l:0,r:0,t:0,b:0}};
const WB={x0:40,x1:740,y0:20,y1:450};   // bornes du monde
function mapInit(cv){MAP.cv=cv;MAP.ctx=cv.getContext('2d');addEventListener('resize',mapResize);mapResize();mapInput();}
function mapResize(){const r=MAP.cv.getBoundingClientRect();MAP.dpr=Math.min(2,devicePixelRatio||1);MAP.W=r.width;MAP.H=r.height;MAP.cv.width=r.width*MAP.dpr;MAP.cv.height=r.height*MAP.dpr;mapFit(true);}
function worldBox(){if(!G||!G.career)return WB;const L=SYS.filter(s=>seen(s.id));let x0=Math.min(...L.map(s=>s.x))-70,x1=Math.max(...L.map(s=>s.x))+70,y0=Math.min(...L.map(s=>s.y))-60,y1=Math.max(...L.map(s=>s.y))+60;
  if(x1-x0<320){const c=(x0+x1)/2;x0=c-160;x1=c+160;}if(y1-y0<220){const c=(y0+y1)/2;y0=c-110;y1=c+110;}return {x0,x1,y0,y1};}
function mapFit(instant){const s=MAP.safe,w=MAP.W-s.l-s.r,h=MAP.H-s.t-s.b;const B=worldBox();const z=Math.min(w/(B.x1-B.x0),h/(B.y1-B.y0))*1.02;
  const tx=(B.x0+B.x1)/2-(s.l-s.r)/2/z,ty=(B.y0+B.y1)/2-(s.t-s.b)/2/z;MAP.fitZ=z;
  if(instant){MAP.cam={x:tx,y:ty,z};}else camTo(tx,ty,z);}
const w2s=(x,y)=>[(x-MAP.cam.x)*MAP.cam.z+MAP.W/2,(y-MAP.cam.y)*MAP.cam.z+MAP.H/2];
const s2w=(x,y)=>[(x-MAP.W/2)/MAP.cam.z+MAP.cam.x,(y-MAP.H/2)/MAP.cam.z+MAP.cam.y];
function camTo(x,y,z,vx,vy){spring('camx',MAP.cam.x,x,v=>MAP.cam.x=v,{response:0.5,velocity:vx||0});spring('camy',MAP.cam.y,y,v=>MAP.cam.y=v,{response:0.5,velocity:vy||0});
  if(z!=null)spring('camz',MAP.cam.z,z,v=>MAP.cam.z=v,{response:0.45});}
function focusSys(id){const s=SYSM[id];camTo(s.x-(MAP.safe.l-MAP.safe.r)/2/MAP.cam.z,s.y,Math.max(MAP.cam.z,MAP.fitZ*1.25));}

/* --- gestes --- */
function mapInput(){const cv=MAP.cv,P=new Map();let drag=null,pinch=null,hist=[];
  const zoomAt=(sx,sy,nz)=>{nz=clamp(nz,MAP.fitZ*0.7,MAP.fitZ*4.5);const [wx,wy]=s2w(sx,sy);MAP.cam.z=nz;const [wx2,wy2]=s2w(sx,sy);MAP.cam.x+=wx-wx2;MAP.cam.y+=wy-wy2;};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});springStop('camx');springStop('camy');springStop('camz');
    if(P.size===1){drag={sx:e.clientX,sy:e.clientY,cx:MAP.cam.x,cy:MAP.cam.y,moved:false};hist=[{x:e.clientX,y:e.clientY,t:performance.now()}];}
    else if(P.size===2){const [a,b]=[...P.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:MAP.cam.z};drag=null;}});
  cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)){hoverAt(e.clientX,e.clientY);return;}P.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&P.size===2){const [a,b]=[...P.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);zoomAt((a.x+b.x)/2,(a.y+b.y)/2,pinch.z*d/pinch.d);return;}
    if(!drag)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(!drag.moved&&Math.hypot(dx,dy)<8)return;drag.moved=true;cv.classList.add('grab');
    let nx=drag.cx-dx/MAP.cam.z,ny=drag.cy-dy/MAP.cam.z;const bx=bounds();
    if(nx<bx.x0)nx=bx.x0-rubber(bx.x0-nx,300);if(nx>bx.x1)nx=bx.x1+rubber(nx-bx.x1,300);if(ny<bx.y0)ny=bx.y0-rubber(bx.y0-ny,200);if(ny>bx.y1)ny=bx.y1+rubber(ny-bx.y1,200);
    MAP.cam.x=nx;MAP.cam.y=ny;hist.push({x:e.clientX,y:e.clientY,t:performance.now()});if(hist.length>6)hist.shift();});
  const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);cv.classList.remove('grab');
    if(pinch){if(P.size<2)pinch=null;settle(0,0);return;}
    if(drag&&!drag.moved){tapAt(e.clientX,e.clientY);drag=null;return;}
    if(drag){const a=hist[0],b=hist[hist.length-1],dt=Math.max(16,b.t-a.t);const vx=-(b.x-a.x)/dt*1000/MAP.cam.z,vy=-(b.y-a.y)/dt*1000/MAP.cam.z;drag=null;settle(vx,vy);}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();springStop('camz');zoomAt(e.clientX,e.clientY,MAP.cam.z*Math.exp(-e.deltaY*0.0015));clearTimeout(MAP._wt);MAP._wt=setTimeout(()=>settle(0,0),160);},{passive:false});
  function settle(vx,vy){const b=bounds();const tx=clamp(MAP.cam.x+project(vx),b.x0,b.x1),ty=clamp(MAP.cam.y+project(vy),b.y0,b.y1);camTo(tx,ty,null,vx,vy);}}
function bounds(){const B=worldBox(),z=MAP.cam.z,hw=(MAP.W/2)/z,hh=(MAP.H/2)/z;const cx=(B.x0+B.x1)/2,cy=(B.y0+B.y1)/2;
  const ex=Math.max(0,(B.x1-B.x0)/2-hw+80),ey=Math.max(0,(B.y1-B.y0)/2-hh+60);return {x0:cx-ex-60,x1:cx+ex+60,y0:cy-ey-40,y1:cy+ey+40};}
function hitTest(sx,sy){let best=null,bd=1e9;
  for(const s of G.ships){const p=shipScreen(s);const d=Math.hypot(p[0]-sx,p[1]-sy);if(d<22&&d<bd){bd=d;best={k:'ship',id:s.id};}}
  for(const s of SYS){if(!seen(s.id))continue;const [x,y]=w2s(s.x,s.y);const d=Math.hypot(x-sx,y-sy);if(d<32&&d<bd+8){if(!best||d<bd){bd=d;best={k:'sys',id:s.id};}}}
  return best;}
function tapAt(x,y){const h=hitTest(x,y);if(typeof onMapTap==='function')onMapTap(h,x,y);}
function hoverAt(x,y){const h=hitTest(x,y);MAP.hover=h;MAP.cv.style.cursor=h?'pointer':'grab';}
function shipScreen(s){const p=shipPos(s);if(s.state!=='move'){const i=G.ships.filter(x=>x.loc===s.loc&&x.state!=='move').indexOf(s);const a=(i/6)*Math.PI*2+MAP.t*0.25,r=24/MAP.cam.z+i*1.2;return w2s(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*0.6);}return w2s(p.x,p.y);}

/* --- rendu --- */
function mapDraw(dt){if(!G)return;MAP.t+=dt;const c=MAP.ctx,W=MAP.W,H=MAP.H,z=MAP.cam.z,dpr=MAP.dpr;c.setTransform(dpr,0,0,dpr,0,0);
  c.fillStyle='#000';c.fillRect(0,0,W,H);
  // nébuleuses (palette)
  const neb=(wx,wy,r,col,a)=>{const [x,y]=w2s(wx,wy);const R=r*z;const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,col+a);g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2);};
  neb(180,220,260,'#3B0855','aa');neb(520,330,240,'#852467','55');neb(600,120,200,'#498099','44');neb(330,90,160,'#3B0855','88');
  // grille hexagonale
  const hs=28*z;if(hs>9){c.strokeStyle='rgba(133,36,103,.16)';c.lineWidth=1;c.beginPath();const [ox,oy]=w2s(0,0);const w=hs*Math.sqrt(3),h=hs*1.5;
    const i0=Math.floor(-ox/w)-1,i1=Math.ceil((W-ox)/w)+1,j0=Math.floor(-oy/h)-1,j1=Math.ceil((H-oy)/h)+1;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const cx=ox+i*w+(j&1?w/2:0),cy=oy+j*h;for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3,a2=a+Math.PI/3;c.moveTo(cx+Math.cos(a)*hs,cy+Math.sin(a)*hs);c.lineTo(cx+Math.cos(a2)*hs,cy+Math.sin(a2)*hs);}}c.stroke();}
  // routes
  const own={};for(const s of SYS)own[s.id]=leaderOf(s.id);
  const used=new Set();for(const s of G.ships)if(s.path)for(let i=0;i<s.path.length-1;i++)used.add([s.path[i],s.path[i+1]].sort().join('-'));
  for(const [a,b] of LINKS){if(!seen(a)||!seen(b))continue;const [x1,y1]=w2s(SYSM[a].x,SYSM[a].y),[x2,y2]=w2s(SYSM[b].x,SYSM[b].y);const k=[a,b].sort().join('-');
    const oa=own[a],ob=own[b];const o=oa&&oa===ob&&(oa==='p'||F('rivals'))?oa:null;const fogL=!visited(a)||!visited(b);if(fogL)c.globalAlpha=0.45;const col=o==='p'?PAL.pink:o?(G.rivals.find(r=>r.id===o)||{}).col:null;
    const block=G.sys[a].blockade>0||G.sys[b].blockade>0;
    c.lineCap='round';
    if(col){c.strokeStyle=col+'33';c.lineWidth=10;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.strokeStyle=col;c.lineWidth=used.has(k)?3.2:2.2;c.setLineDash([]);}
    else{c.strokeStyle=used.has(k)?PAL.pink+'cc':'rgba(73,128,153,.55)';c.lineWidth=used.has(k)?2.4:1.6;c.setLineDash([5,7]);}
    if(block){c.strokeStyle=PAL.coral;c.setLineDash([3,5]);}
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);c.globalAlpha=1;}
  // trajet en aperçu
  if(MAP.hl&&MAP.hl.length>1){c.strokeStyle='#fff';c.lineWidth=3;c.setLineDash([8,6]);c.lineDashOffset=-MAP.t*30;c.beginPath();MAP.hl.forEach((id,i)=>{const [x,y]=w2s(SYSM[id].x,SYSM[id].y);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();c.setLineDash([]);c.lineDashOffset=0;}
  // vaisseaux rivaux
  if(F('rivals'))for(const r of G.rivals)for(const v of r.vis){if(!seen(v.a)||!seen(v.b))continue;const A=SYSM[v.a],B=SYSM[v.b];const [x,y]=w2s(lerp(A.x,B.x,v.t),lerp(A.y,B.y,v.t));chevron(c,x,y,Math.atan2(B.y-A.y,B.x-A.x),5.5,r.col,'#000',0.85);}
  // systèmes
  const R=clamp(11*z/MAP.fitZ*MAP.fitZ,9,22);
  for(const s of SYS){if(!seen(s.id))continue;const [x,y]=w2s(s.x,s.y),S0=G.sys[s.id];const sel=MAP.sel&&MAP.sel.k==='sys'&&MAP.sel.id===s.id;
    if(MAP.spot===s.id){c.strokeStyle=PAL.pink;c.lineWidth=3;const pr=R+22+Math.sin(MAP.t*5)*5;c.globalAlpha=0.9;c.beginPath();c.arc(x,y,pr,0,Math.PI*2);c.stroke();c.globalAlpha=1;}
    if(!visited(s.id)){c.globalAlpha=0.5;c.strokeStyle='#c4b2d4';c.setLineDash([3,4]);c.lineWidth=2;c.fillStyle='#000';c.beginPath();c.arc(x,y,R,0,Math.PI*2);c.fill();c.stroke();c.setLineDash([]);
      c.fillStyle='#c4b2d4';c.font='700 13px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',x,y+1);c.textBaseline='top';c.font='600 11.5px system-ui,sans-serif';c.fillText(s.name,x,y+R+8);
      c.font='500 10px system-ui,sans-serif';c.fillText('Inexploré',x,y+R+22);c.globalAlpha=1;if(sel){c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.arc(x,y,R+12,0,Math.PI*2);c.stroke();}continue;}
    // anneau de parts de marché
    const d=S0.del;let tot=(d.p||0)+(d.ind||0);if(F('rivals'))for(const r of G.rivals)tot+=d[r.id]||0;let a0=-Math.PI/2;
    c.lineWidth=4;if(tot>0.05){const parts=[['p',PAL.pink]].concat(F('rivals')?G.rivals.map(r=>[r.id,r.col]):[],[['ind','rgba(196,178,212,.28)']]);for(const [k,col] of parts){const v=(d[k]||0)/tot;if(v<0.01)continue;c.strokeStyle=col;c.beginPath();c.arc(x,y,R+9,a0+0.04,a0+v*Math.PI*2-0.04);c.stroke();a0+=v*Math.PI*2;}}
    else{c.strokeStyle='rgba(73,128,153,.45)';c.setLineDash([3,4]);c.beginPath();c.arc(x,y,R+9,0,Math.PI*2);c.stroke();c.setLineDash([]);}
    // halo + corps
    const g=c.createRadialGradient(x,y,0,x,y,R*3);g.addColorStop(0,s.tint+'55');g.addColorStop(1,s.tint+'00');c.fillStyle=g;c.fillRect(x-R*3,y-R*3,R*6,R*6);
    c.fillStyle='#000';c.strokeStyle=s.tint;c.lineWidth=sel?3.5:2.5;c.beginPath();c.arc(x,y,R,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle=s.tint;c.beginPath();c.arc(x,y,R*0.42,0,Math.PI*2);c.fill();
    if(s.ring){c.strokeStyle=s.tint;c.lineWidth=1.8;c.beginPath();c.ellipse(x,y,R*1.55,R*0.48,-0.32,0,Math.PI*2);c.stroke();}
    if(sel){c.strokeStyle='#fff';c.lineWidth=1.5;c.setLineDash([4,4]);c.lineDashOffset=-MAP.t*12;c.beginPath();c.arc(x,y,R+16,0,Math.PI*2);c.stroke();c.setLineDash([]);}
    if(S0.blockade>0){c.strokeStyle=PAL.coral;c.lineWidth=2;c.globalAlpha=0.6+0.4*Math.sin(MAP.t*4);c.beginPath();c.arc(x,y,R+15,0,Math.PI*2);c.stroke();c.globalAlpha=1;}
    // infrastructures
    const inf=S0.infra,tags=[];if(s.id===G.hq)tags.push(['SIÈGE',PAL.pink]);if(inf.station)tags.push(['STATION',PAL.pink]);if(inf.depot)tags.push(['DÉPÔT',PAL.teal]);if(inf.mine)tags.push(['MINE ×'+inf.mine,PAL.coral]);if(inf.factory)tags.push(['USINE',PAL.coral]);
    // étiquettes
    c.textAlign='center';c.textBaseline='top';c.font='600 12.5px system-ui,-apple-system,Segoe UI,sans-serif';c.fillStyle='#fff';c.shadowColor='#000';c.shadowBlur=6;
    c.fillText(s.name,x,y+R+15);c.shadowBlur=0;
    const ld0=leaderOf(s.id),ld=ld0==='p'||F('rivals')?ld0:null;c.font='600 10px system-ui,-apple-system,sans-serif';c.fillStyle=ld==='p'?PAL.pink:ld?(G.rivals.find(r=>r.id===ld)||{}).col:'#9a8fb0';
    c.fillText(ld==='p'?'Toi · '+fmtPct(shareOf(s.id)):ld?(G.rivals.find(r=>r.id===ld)||{}).name:(F('rivals')?'Indépendants':(shareOf(s.id)>0.02?'Toi · '+fmtPct(shareOf(s.id)):'')),x,y+R+30);
    let tx=x-tags.reduce((a,t)=>a+t[0].length*6+12,0)/2;for(const [t,col] of tags){const w=t.length*6+8;c.fillStyle=col;c.fillRect(tx,y-R-24,w,13);c.fillStyle='#000';c.font='700 9px system-ui,sans-serif';c.textAlign='left';c.fillText(t,tx+4,y-R-22);tx+=w+4;}
    c.textAlign='center';
    if(S0.blockade>0){c.fillStyle=PAL.coral;c.font='700 10px system-ui,sans-serif';c.fillText('BLOCUS',x,y-R-38);}}
  // tes vaisseaux
  for(const s of G.ships){const [x,y]=shipScreen(s);let ang=-Math.PI/2;if(s.state==='move'){const p=shipPos(s);ang=Math.atan2(p.b.y-p.a.y,p.b.x-p.a.x);}
    const sel=MAP.sel&&MAP.sel.k==='ship'&&MAP.sel.id===s.id;const col=s.state==='broken'?PAL.coral:s.state==='maint'?PAL.steel:PAL.pink;
    if(s.state==='move'){c.fillStyle=PAL.pink+'40';c.beginPath();c.arc(x-Math.cos(ang)*7,y-Math.sin(ang)*7,6,0,Math.PI*2);c.fill();}
    chevron(c,x,y,ang,sel?9:7.5,col,'#fff',1);if(sel){c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.stroke();}}
  drawFloaters(c,dt);}
function chevron(c,x,y,a,s,fill,stroke,al){c.save();c.translate(x,y);c.rotate(a+Math.PI/2);c.globalAlpha=al;c.fillStyle=fill;c.strokeStyle='#000';c.lineWidth=2;
  c.beginPath();c.moveTo(0,-s*1.3);c.lineTo(s,s);c.lineTo(0,s*0.45);c.lineTo(-s,s);c.closePath();c.stroke();c.fill();c.restore();}

const FLOAT=[];function floater(sys,txt){FLOAT.push({sys,txt,t:0});}
function drawFloaters(c,dt){for(const f of FLOAT){f.t+=dt;const S=SYSM[f.sys];const [x,y]=w2s(S.x,S.y);const k=f.t/1.8;c.globalAlpha=Math.max(0,1-k*k);
  c.font='800 16px system-ui,sans-serif';c.textAlign='center';c.fillStyle='#000';c.fillText(f.txt,x+1,y-30-k*40+1);c.fillStyle=PAL.teal;c.fillText(f.txt,x,y-30-k*40);c.globalAlpha=1;}
  for(let i=FLOAT.length-1;i>=0;i--)if(FLOAT[i].t>1.8)FLOAT.splice(i,1);}
