// Event mode (Parents / Business). Phone-only storage for now: see EventStore below.
(function(){
'use strict';
// ---------------------------------------------------------------------------
// Storage. Everything goes through EventStore; swap these methods for API calls
// (fetch to a backend) later and the screens keep working unchanged.
// ---------------------------------------------------------------------------
const EventStore=(()=>{
  let dbp=null;
  function db(){
    if(dbp)return dbp;
    dbp=new Promise((res,rej)=>{
      if(!window.indexedDB){res(null);return;}
      const r=indexedDB.open('hunt-events',1);
      r.onupgradeneeded=()=>{r.result.createObjectStore('events',{keyPath:'id'});};
      r.onsuccess=()=>res(r.result); r.onerror=()=>res(null);
    });
    return dbp;
  }
  const LS='hunt.events.';
  async function tx(mode,fn){
    const d=await db();
    if(!d) return null;
    return new Promise((res,rej)=>{const t=d.transaction('events',mode);const s=t.objectStore('events');const r=fn(s);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);});
  }
  return {
    async list(){ const d=await db(); if(!d){return Object.keys(localStorage).filter(k=>k.startsWith(LS)).map(k=>JSON.parse(localStorage[k]));}
      return (await tx('readonly',s=>s.getAll()))||[]; },
    async get(id){ const d=await db(); if(!d){const v=localStorage[LS+id];return v?JSON.parse(v):null;} return (await tx('readonly',s=>s.get(id)))||null; },
    async put(ev){ const d=await db(); if(!d){localStorage[LS+ev.id]=JSON.stringify(ev);return ev;} await tx('readwrite',s=>s.put(ev)); return ev; },
    async byCode(code){ code=(code||'').trim().toUpperCase(); return (await this.list()).find(e=>e.code===code)||null; },
    me(id){ return localStorage['hunt.me.'+id]||null; },
    setMe(id,pid){ localStorage['hunt.me.'+id]=pid; }
  };
})();
window.EventStore=EventStore;
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
function newCode(){ const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s=''; for(let i=0;i<6;i++)s+=A[Math.floor(Math.random()*A.length)]; return s; }
const FALLBACK=[40.9226,-74.3432];
// ---------------------------------------------------------------------------
// Torn paper (same jagged edge + burnt bands as the app's pieces)
// ---------------------------------------------------------------------------
function rng(seed){ let s=seed>>>0; return ()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^(s>>>15),1|s); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
function jag(sx,sy,ex,ey,ox,oy,amp,R,pts){
  const dx=ex-sx,dy=ey-sy,dist=Math.max(1,Math.hypot(dx,dy)),count=Math.max(16,Math.floor(dist/6)),maxRip=amp*1.45;
  const sg=()=>R()*2-1; let i=0;
  while(i<count){
    const t=i/count,bx=sx+dx*t,by=sy+dy*t,roll=R();
    if(roll>0.94&&i>2&&i<count-4){
      const depth=maxRip*(0.40+R()*0.35),step=2+Math.floor(R()*2),tm=Math.min(1,t+step*0.5/count),t2=Math.min(1,t+step/count);
      pts.push([bx+ox*sg()*1.4,by+oy*sg()*1.4],[sx+dx*tm-ox*depth,sy+dy*tm-oy*depth],[sx+dx*t2+ox*sg()*1.6,sy+dy*t2+oy*sg()*1.6]); i+=step+1;
    }else if(roll>0.74&&i>1&&i<count-2){
      const inward=R()>0.28,depth=inward?maxRip*(0.22+R()*0.30):amp*(0.28+R()*0.30),d=inward?-1:1;
      pts.push([bx+ox*sg()*1.2,by+oy*sg()*1.2],[bx+ox*d*depth,by+oy*d*depth]); i+=2;
    }else{ const off=sg()*amp*0.55; pts.push([bx+ox*off,by+oy*off]); i++; }
  }
}
function tornD(w,h,seed){
  const amp=Math.min(7,Math.min(w,h)*0.09), ins=Math.max(2.4,amp*0.75), R=rng(seed), p=[];
  const x0=ins,y0=ins,x1=w-ins,y1=h-ins;
  jag(x0,y0,x1,y0,0,-1,amp,R,p); jag(x1,y0,x1,y1,1,0,amp,R,p); jag(x1,y1,x0,y1,0,1,amp,R,p); jag(x0,y1,x0,y0,-1,0,amp,R,p);
  return 'M'+p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join('L')+'Z';
}
const BANDS={
  tan:[[0,'#5D4124'],[1,'#68431F'],[2,'#87623A'],[3,'#D0AA7A'],[4,'#D9B88B'],[6,'#E0C298'],[7,'#E3C79F'],[8,'#E8CEA8'],[10,'#ECD5B0'],[12,'#F0DBB7']],
  gold:[[0,'#5D4124'],[1,'#68431F'],[2,'#784F26'],[3,'#AE7C3C'],[4,'#B58744'],[6,'#BB8E4A'],[7,'#BE924E'],[8,'#C29752'],[10,'#C59C56'],[12,'#C9A15A']],
  dark:[[0,'#5D4124'],[1,'#68431F'],[2,'#87623A'],[3,'#C2A57E'],[4,'#C8AC85'],[6,'#CDB28C'],[8,'#D1B892'],[10,'#D5BE99'],[12,'#D8C6A0']]
};
let seedN=1;
function paperSVG(w,h,variant,seed){
  const d=tornD(w,h,seed), b=BANDS[variant]||BANDS.tan, id='tp'+(seedN++);
  let s='<svg class="tp-svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" aria-hidden="true"><defs><clipPath id="'+id+'"><path d="'+d+'"/></clipPath></defs><g clip-path="url(#'+id+')"><path d="'+d+'" fill="'+b[b.length-1][1]+'"/>';
  for(let k=b.length-2;k>=0;k--) s+='<path d="'+d+'" fill="none" stroke="'+b[k][1]+'" stroke-width="'+(2*b[k+1][0])+'" stroke-linejoin="round"/>';
  return s+'</g></svg>';
}
// ---------------------------------------------------------------------------
// White line icons
// ---------------------------------------------------------------------------
const IC={
  ticket:'<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
  family:'<circle cx="8" cy="5" r="2.6"/><path d="M3.5 21v-6.5a4.5 4.5 0 0 1 9 0V21"/><circle cx="17.5" cy="10.2" r="2"/><path d="M14.5 21v-4.2a3 3 0 0 1 6 0V21"/>',
  briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/>',
  trophy:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  chart:'<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
  store:'<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M5 13v8h14v-8M10 21v-5h4v5"/>',
  fence:'<circle cx="12" cy="12" r="9" stroke-dasharray="3 2.5"/><circle cx="12" cy="12" r="1.6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C9.5 3 12 8 12 8s2.5-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  crown:'<path d="m2 8 4.5 10h11L22 8l-5.5 4L12 4l-4.5 8Z"/><path d="M6 21h12"/>',
  flag:'<path d="M4 22V4M4 4h13l-2.5 4L17 12H4"/><circle cx="9.5" cy="8" r="1.3"/>',
  dino:'<path d="M3 20c1-4 3-6 6-6h3l2-4c.7-1.4 1.6-2 3-2h1.5a2.5 2.5 0 0 1 0 5H17l-1 3v4M9 14V20M13 16v4"/><circle cx="18" cy="10.5" r=".6"/>',
  spy:'<path d="M2 11h20M5 11l1.5-6h11L19 11"/><circle cx="7.5" cy="16" r="3"/><circle cx="16.5" cy="16" r="3"/><path d="M10.5 16h3"/>'
};
function icon(name,size,stroke){ return '<svg class="ic" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="#fff" stroke-width="'+(stroke||2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[name]+'</svg>'; }
const THEMES={pirate:{label:'Pirate',icon:'flag',win:'Captain of the hunt!'},dino:{label:'Dino',icon:'dino',win:'Top dino explorer!'},spy:{label:'Spy',icon:'spy',win:'Master spy!'}};
// ---------------------------------------------------------------------------
let api=null, el=null;
function E(tag,cls,html){ const e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; }
// torn piece at design coords; returns the content box
function tp(x,y,w,h,opts){
  opts=opts||{};
  const d=E(opts.button?'button':'div','tp'+(opts.button?' tp-btn':'')+(opts.cls?' '+opts.cls:''));
  d.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
  d.innerHTML=paperSVG(w,h,opts.variant||'tan',opts.seed||Math.round(x*7+y*13+w*3+h));
  const c=E('div','tp-c'+(opts.center?' tp-center':'')); d.appendChild(c);
  if(opts.label)d.setAttribute('aria-label',opts.label);
  if(opts.onClick)d.addEventListener('click',opts.onClick);
  api.stage.appendChild(d);
  return c;
}
function btn(x,y,w,h,text,onClick,opts){ opts=opts||{}; const c=tp(x,y,w,h,Object.assign({button:true,center:true,variant:'gold',label:text,onClick},opts)); c.innerHTML=(opts.icon?icon(opts.icon,opts.isz||24):'')+'<span class="tp-t" style="font-size:'+(opts.fs||22)+'px">'+esc(text)+'</span>'; return c; }
function title(text){ const c=tp(79,50.33,314.67,56.67,{seed:4242}); c.innerHTML='<div class="ev-title">'+esc(text)+'</div>'; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])); }
function bottomBtn(text,fn,icn){ return btn(8.67,755.67,387,101.33,text,fn,{fs:30,icon:icn,isz:30,seed:777}); }
function toast(msg){ const t=E('div','ev-toast',esc(msg)); api.stage.appendChild(t); setTimeout(()=>t.remove(),2200); }
const P=()=>api.S.p||(api.S.p={});
async function cur(){ return await EventStore.get(P().id); }
function field(label,value,ph,opts){ opts=opts||{}; return '<label class="ev-f"><span>'+esc(label)+'</span>'+(opts.area?'<textarea data-k="'+opts.k+'" rows="'+(opts.rows||3)+'" placeholder="'+esc(ph)+'">'+esc(value)+'</textarea>':'<input data-k="'+opts.k+'" value="'+esc(value)+'" placeholder="'+esc(ph)+'" autocomplete="off" '+(opts.caps?'autocapitalize="characters" ':'')+(opts.max?'maxlength="'+opts.max+'" ':'')+'>')+'</label>'; }
function vals(root){ const o={}; root.querySelectorAll('[data-k]').forEach(i=>o[i.dataset.k]=i.value.trim()); return o; }
function readImage(file,max){ return new Promise(res=>{ const fr=new FileReader(); fr.onload=()=>{ const im=new Image(); im.onload=()=>{ const k=Math.min(1,max/Math.max(im.width,im.height)); const c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height); res(c.toDataURL('image/jpeg',0.82)); }; im.onerror=()=>res(null); im.src=fr.result; }; fr.readAsDataURL(file); }); }
function pickImage(max,cb){ const i=document.createElement('input'); i.type='file'; i.accept='image/*'; i.onchange=async()=>{ if(i.files[0]) cb(await readImage(i.files[0],max)); }; i.click(); }
function joinURL(code){ return location.origin+location.pathname+'?join='+code; }
function qrSVG(text,size){
  const q=qrcode(0,'M'); q.addData(text); q.make(); const n=q.getModuleCount(), m=size/(n+8); let r='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) if(q.isDark(y,x)) r+='M'+((x+4)*m).toFixed(2)+','+((y+4)*m).toFixed(2)+'h'+m.toFixed(2)+'v'+m.toFixed(2)+'h-'+m.toFixed(2)+'z';
  return '<svg class="ev-qr" viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" role="img" aria-label="Join QR code"><rect width="'+size+'" height="'+size+'" rx="10" fill="#fff"/><path d="'+r+'" fill="#3B2412"/></svg>';
}
// ---------------------------------------------------------------------------
// map helpers
// ---------------------------------------------------------------------------
function mapBox(x,y,w,h){
  const c=tp(x,y,w,h,{seed:9191}); c.classList.add('ev-mapwrap');
  const m=E('div','livemap ev-map'); c.appendChild(m); return m;
}
function inFence(ev,ll){ if(!ev.fence)return true; return L.latLng(ev.fence.lat,ev.fence.lng).distanceTo(ll)<=ev.fence.r; }
function pinIcon(ev,p,found){
  if(ev.mode==='business'){
    const inner=ev.biz&&ev.biz.logo?'<img src="'+ev.biz.logo+'" alt="">':icon('briefcase',18);
    return L.divIcon({className:'ev-pin biz'+(found?' found':''),html:'<div class="ev-pin-d">'+inner+'</div>'+(found?'<i class="ev-ok">'+icon('check',11,3)+'</i>':''),iconSize:[44,44],iconAnchor:[22,22]});
  }
  const th=THEMES[ev.theme]||THEMES.pirate;
  return L.divIcon({className:'ev-pin'+(found?' found':''),html:'<div class="ev-pin-d">'+icon(th.icon,20)+'</div>'+(found?'<i class="ev-ok">'+icon('check',11,3)+'</i>':''),iconSize:[44,44],iconAnchor:[22,22]});
}
function drawFence(map,ev,layer){
  if(!ev.fence)return null;
  return L.circle([ev.fence.lat,ev.fence.lng],{radius:ev.fence.r,color:'#C9A15A',weight:3,dashArray:'8 6',fillColor:'#C9A15A',fillOpacity:0.12,interactive:false}).addTo(layer||map);
}
function baseMap(m,ev){
  const center=ev.fence?[ev.fence.lat,ev.fence.lng]:(ev.center||FALLBACK);
  const map=HuntMap.base(m,center,ev.fence?15:15);
  if(ev.fence) map.fitBounds(L.latLng(ev.fence.lat,ev.fence.lng).toBounds(ev.fence.r*2.3),{animate:false});
  window.__evMap=map; api.onLeave(()=>{map.remove();});
  return map;
}
// ---------------------------------------------------------------------------
// screens
// ---------------------------------------------------------------------------
const V={};
V.event=function(){
  api.backBtn(); title('Event');
  const a=tp(6.33,112,388.67,362,{button:true,label:'Parents',onClick:()=>api.open('evHome',{mode:'parents'}),seed:311,cls:'ev-big'});
  a.classList.add('tp-center'); a.innerHTML='<div class="ev-badge gold">'+icon('family',64,1.8)+'</div><div class="ev-bigt">Parents</div>';
  const b=tp(6.33,480,388.67,377,{button:true,label:'Business',onClick:()=>api.open('evHome',{mode:'business'}),seed:733,cls:'ev-big'});
  b.classList.add('tp-center'); b.innerHTML='<div class="ev-badge silver">'+icon('briefcase',60,1.8)+'</div><div class="ev-bigt">Business</div>';
};
V.evHome=async function(){
  const mode=P().mode; api.backBtn(); title(mode==='business'?'Business':'Parents');
  const h=tp(6.33,112,388.67,150,{seed:12});
  h.innerHTML='<div class="ev-h">'+(mode==='business'?'Host a sponsored hunt':'Host a party hunt')+'</div>';
  btn(28,170,346,70,'Create event',()=>api.open('evCreate',{mode,edit:null}),{icon:'plus',seed:21});
  const j=tp(6.33,268,388.67,214,{seed:33});
  j.innerHTML='<div class="ev-h">Join an event</div>'+field('Event code','', 'ABC123',{k:'code',caps:true,max:6});
  btn(28,392,170,68,'Join',()=>{ const c=vals(j).code.toUpperCase(); if(!c){toast('Enter a code');return;} api.open('evJoin',{code:c}); },{seed:41,fs:20});
  btn(204,392,170,68,'Scan QR',()=>scanQR(),{icon:'scan',seed:43,fs:20,isz:22});
  const live=api.alive(); const evsAll=await EventStore.list(); if(!live())return;
  const l=tp(6.33,488,388.67,369,{seed:55});
  const evs=evsAll.filter(e=>e.mode===mode).sort((a,b)=>b.createdAt-a.createdAt);
  l.innerHTML='<div class="ev-h">My events</div><div class="ev-list"></div>';
  const list=l.querySelector('.ev-list');
  if(!evs.length) list.innerHTML='<div class="ev-empty">No events yet</div>';
  evs.forEach(e=>{ const r=E('button','ev-row','<span class="ev-row-ic">'+icon(mode==='business'?'briefcase':((THEMES[e.theme]||THEMES.pirate).icon),20)+'</span><span class="ev-row-t">'+esc(e.name)+'</span><span class="ev-row-s">'+e.code+'</span>'); r.addEventListener('click',()=>api.open('evDash',{id:e.id,mode})); list.appendChild(r); });
};
V.evCreate=async function(){
  const live=api.alive(); const mode=P().mode, ed=P().edit?await EventStore.get(P().edit):null; if(!live())return;
  api.backBtn(); title(ed?'Edit event':(mode==='business'?'Sponsored hunt':'New party hunt'));
  const f=tp(6.33,112,388.67,640,{seed:61});
  let theme=ed?ed.theme:'pirate', logo=ed&&ed.biz?ed.biz.logo:null;
  if(mode==='parents'){
    f.innerHTML=field('Party name',ed?ed.name:'', "Maya's birthday hunt",{k:'name'})+'<div class="ev-lbl">Party theme</div><div class="ev-themes"></div>';
    const tw=f.querySelector('.ev-themes');
    Object.keys(THEMES).forEach((k,i)=>{ const b=E('button','ev-theme'+(k===theme?' on':''),paperSVG(104,104,k===theme?'gold':'dark',500+i)+'<div class="tp-c tp-center">'+icon(THEMES[k].icon,34)+'<span class="tp-t" style="font-size:17px">'+THEMES[k].label+'</span></div>'); b.setAttribute('aria-label',THEMES[k].label+' theme'); b.dataset.theme=k;
      b.addEventListener('click',()=>{ theme=k; tw.querySelectorAll('.ev-theme').forEach(x=>{ const on=x.dataset.theme===k; x.classList.toggle('on',on); x.querySelector('svg.tp-svg').outerHTML=paperSVG(104,104,on?'gold':'dark',500+Object.keys(THEMES).indexOf(x.dataset.theme)); }); }); tw.appendChild(b); });
  }else{
    const bz=(ed&&ed.biz)||{};
    f.innerHTML='<div class="ev-logo-row"><button class="ev-logo" aria-label="Upload logo">'+(logo?'<img src="'+logo+'" alt="">':icon('image',34))+'</button><div class="ev-logo-t">Business logo<br><span>Tap to upload</span></div></div>'+
      field('Business name',bz.name||'','Main Street Bakery',{k:'bname'})+field('Hunt name',ed?ed.name:'','Fall cookie hunt',{k:'name'})+field('Hours',bz.hours||'','Mon–Sat 8am–6pm',{k:'hours'})+field('Deal',bz.deal||'','Free cookie with any coffee',{k:'deal'})+field('Coupon code',bz.coupon||'','COOKIE24',{k:'coupon',caps:true});
    const lb=f.querySelector('.ev-logo');
    lb.addEventListener('click',()=>pickImage(256,u=>{ if(!u)return; logo=u; lb.innerHTML='<img src="'+u+'" alt="">'; }));
  }
  bottomBtn(ed?'Save':'Create event',async()=>{
    const v=vals(f);
    if(!v.name){toast(mode==='business'?'Add a hunt name':'Add a party name');return;}
    if(mode==='business'&&(!v.bname||!v.deal||!v.coupon)){toast('Add business name, deal and coupon code');return;}
    const ev=ed||{id:uid(),code:newCode(),mode,createdAt:Date.now(),pins:[],players:[],fence:null};
    ev.name=v.name;
    if(mode==='parents') ev.theme=theme; else ev.biz={name:v.bname,hours:v.hours,deal:v.deal,coupon:v.coupon.toUpperCase(),logo};
    await EventStore.put(ev);
    if(ed) api.back(); else api.replace('evDash',{id:ev.id,mode});
  });
};
V.evDash=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; if(!ev){api.back();return;}
  api.backBtn(); title(ev.name);
  const q=tp(6.33,112,388.67,300,{seed:71});
  q.innerHTML='<div class="ev-qrrow">'+qrSVG(joinURL(ev.code),176)+'<div class="ev-codebox"><div class="ev-lbl">Event code</div><div class="ev-code">'+ev.code+'</div><div class="ev-sub">Guests scan the QR or enter the code</div></div></div>';
  const pend=ev.players.filter(p=>p.status==='pending').length;
  const tiles=[['Map & pins','pin',()=>api.open('evMap',{id:ev.id})]];
  if(ev.mode==='parents') tiles.push(['Join requests'+(pend?' ('+pend+')':''),'users',()=>api.open('evRequests',{id:ev.id})]);
  else{ tiles.push(['Business page','store',()=>api.open('evBiz',{id:ev.id})]); tiles.push(['Stats','chart',()=>api.open('evStats',{id:ev.id})]); }
  tiles.push(['Leaderboard','trophy',()=>api.open('evBoard',{id:ev.id})]);
  tiles.forEach((t,i)=>{ const x=i%2?202:6.33, y=418+Math.floor(i/2)*112; const c=tp(x,y,192.33,106,{button:true,center:true,label:t[0],onClick:t[2],seed:80+i}); c.innerHTML=icon(t[1],30)+'<span class="tp-t" style="font-size:19px">'+esc(t[0])+'</span>'; });
  if(ev.mode==='parents'){ const c=tp(6.33,418+112*2,388.67,106,{button:true,center:true,label:'Edit event',onClick:()=>api.open('evCreate',{mode:ev.mode,edit:ev.id}),seed:99}); c.innerHTML='<span class="tp-t" style="font-size:19px">Edit event</span>'; }
};
V.evMap=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; api.backBtn(); title('Map & pins');
  const m=mapBox(6.33,112,388.67,560); const map=baseMap(m,ev);
  let tool=ev.fence?'pin':'fence', fenceLayer=null, cMk=null, rMk=null; const pinLayer=L.layerGroup().addTo(map);
  const info=E('div','ev-mapinfo'); m.parentNode.appendChild(info);
  function setInfo(){ info.textContent=tool==='fence'?(ev.fence?'Drag the gold dot to move the fence, the white dot to resize':'Tap the map to place the fence'):'Tap inside the fence to add a pin · '+ev.pins.length+' pins'; }
  const save=()=>EventStore.put(ev);
  function edgeLL(){ const c=L.latLng(ev.fence.lat,ev.fence.lng); const dLng=ev.fence.r/(111320*Math.cos(c.lat*Math.PI/180)); return L.latLng(c.lat,c.lng+dLng); }
  function drawF(){
    if(fenceLayer)fenceLayer.remove(); if(cMk)cMk.remove(); if(rMk)rMk.remove(); fenceLayer=cMk=rMk=null;
    if(!ev.fence)return;
    fenceLayer=drawFence(map,ev);
    if(tool!=='fence')return;
    cMk=L.marker([ev.fence.lat,ev.fence.lng],{draggable:true,icon:L.divIcon({className:'ev-h-c',iconSize:[26,26],iconAnchor:[13,13]})}).addTo(map);
    rMk=L.marker(edgeLL(),{draggable:true,icon:L.divIcon({className:'ev-h-r',iconSize:[24,24],iconAnchor:[12,12]})}).addTo(map);
    cMk.on('drag',e=>{ const ll=e.target.getLatLng(); ev.fence.lat=ll.lat; ev.fence.lng=ll.lng; fenceLayer.setLatLng(ll); rMk.setLatLng(edgeLL()); });
    cMk.on('dragend',()=>{ fixPins(); save(); });
    rMk.on('drag',e=>{ ev.fence.r=Math.max(40,L.latLng(ev.fence.lat,ev.fence.lng).distanceTo(e.target.getLatLng())); fenceLayer.setRadius(ev.fence.r); });
    rMk.on('dragend',()=>{ rMk.setLatLng(edgeLL()); fixPins(); save(); });
  }
  function fixPins(){ const before=ev.pins.length; ev.pins=ev.pins.filter(p=>inFence(ev,L.latLng(p.lat,p.lng))); if(ev.pins.length<before)toast('Pins outside the fence were removed'); drawPins(); setInfo(); }
  function drawPins(){
    pinLayer.clearLayers();
    ev.pins.forEach((p,i)=>{ const mk=L.marker([p.lat,p.lng],{icon:pinIcon(ev,p,false),draggable:tool==='pin'}).addTo(pinLayer);
      mk.getElement&&0; mk.on('click',()=>api.open('evPin',{id:ev.id,pin:p.id}));
      mk.on('dragend',e=>{ const ll=e.target.getLatLng(); if(!inFence(ev,ll)){ e.target.setLatLng([p.lat,p.lng]); toast('Pins must be inside the fence'); return; } p.lat=ll.lat; p.lng=ll.lng; save(); });
      const el=mk.getElement(); if(el){ el.setAttribute('role','button'); el.setAttribute('aria-label','Pin '+(i+1)); }
    });
  }
  map.on('click',e=>{
    if(tool==='fence'){ if(!ev.fence){ ev.fence={lat:e.latlng.lat,lng:e.latlng.lng,r:250}; drawF(); save(); setInfo(); } return; }
    if(!ev.fence){ toast('Place the fence first'); return; }
    if(!inFence(ev,e.latlng)){ toast('Pins must be inside the fence'); return; }
    ev.pins.push({id:uid(),lat:e.latlng.lat,lng:e.latlng.lng,clue:'',photo:null}); save(); drawPins(); setInfo();
  });
  const tb=[];
  function tools(){ tb.forEach(t=>t.remove()); tb.length=0;
    [['fence','Fence','fence',6.33],['pin','Add pin','plus',202]].forEach(([k,label,ic,x],i)=>{ const c=btn(x,678,192.33,72,label,()=>{ tool=k; drawF(); drawPins(); tools(); setInfo(); },{variant:tool===k?'gold':'tan',icon:ic,fs:20,isz:22,seed:600+i}); c.parentNode.classList.toggle('on',tool===k); tb.push(c.parentNode); });
  }
  tools(); drawF(); drawPins(); setInfo();
  bottomBtn('Done',()=>api.back());
};
V.evPin=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; const p=ev.pins.find(q=>q.id===P().pin); if(!p){api.back();return;}
  const n=ev.pins.indexOf(p)+1; api.backBtn(); title('Pin '+n);
  const f=tp(6.33,112,388.67,640,{seed:121});
  let photo=p.photo;
  f.innerHTML=field('Clue',p.clue,ev.mode==='business'?'Look for the red bench by the door':'Look under the big oak tree',{k:'clue',area:true,rows:3})+
    (ev.mode==='parents'?'<div class="ev-lbl">Photo clue</div><button class="ev-photo" aria-label="Add photo clue">'+(photo?'<img src="'+photo+'" alt="">':icon('camera',40)+'<span>Add photo</span>')+'</button>':'')+
    '<button class="ev-del" aria-label="Delete pin">'+icon('x',18,2.4)+' Delete pin</button>';
  const pb=f.querySelector('.ev-photo');
  if(pb) pb.addEventListener('click',()=>pickImage(720,u=>{ if(!u)return; photo=u; pb.innerHTML='<img src="'+u+'" alt="">'; }));
  f.querySelector('.ev-del').addEventListener('click',async()=>{ ev.pins=ev.pins.filter(q=>q!==p); await EventStore.put(ev); api.back(); });
  bottomBtn('Save',async()=>{ p.clue=vals(f).clue; p.photo=photo; await EventStore.put(ev); api.back(); });
};
V.evRequests=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; api.backBtn(); title('Join requests');
  const f=tp(6.33,112,388.67,745,{seed:131});
  f.innerHTML='<div class="ev-list"></div>'; const list=f.firstChild;
  if(!ev.players.length) list.innerHTML='<div class="ev-empty">No requests yet</div>';
  ev.players.forEach(p=>{
    const r=E('div','ev-row ev-req','<span class="ev-row-ic">'+icon('users',20)+'</span><span class="ev-row-t">'+esc(p.name)+'</span>');
    if(p.status==='pending'){
      const a=E('button','ev-chip gold','Approve'); a.setAttribute('aria-label','Approve '+p.name);
      const d=E('button','ev-chip','Deny'); d.setAttribute('aria-label','Deny '+p.name);
      a.onclick=async()=>{ p.status='approved'; await EventStore.put(ev); api.rerender(); };
      d.onclick=async()=>{ p.status='denied'; await EventStore.put(ev); api.rerender(); };
      r.appendChild(a); r.appendChild(d);
    }else r.appendChild(E('span','ev-row-s',p.status==='approved'?'Approved':'Denied'));
    list.appendChild(r);
  });
};
function bizCard(c,ev,big){
  const b=ev.biz||{};
  c.innerHTML='<div class="ev-bizhead"><div class="ev-logo big">'+(b.logo?'<img src="'+b.logo+'" alt="">':icon('store',40))+'</div><div><div class="ev-bizname">'+esc(b.name)+'</div>'+(b.hours?'<div class="ev-sub">'+esc(b.hours)+'</div>':'')+'</div></div>'+
    '<div class="ev-lbl">Deal</div><div class="ev-deal">'+esc(b.deal)+'</div>';
}
V.evBiz=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; api.backBtn(); title('Business page');
  const c=tp(6.33,112,388.67,330,{seed:141}); bizCard(c,ev);
  bottomBtn('Edit',()=>api.open('evCreate',{mode:'business',edit:ev.id}));
};
V.evStats=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; api.backBtn(); title('Stats');
  const ap=ev.players.filter(p=>p.status==='approved');
  const s=[['Joined',ap.length,'users'],['Finished',ap.filter(p=>p.finishedAt).length,'trophy'],['Redeemed',ap.filter(p=>p.redeemed).length,'gift']];
  s.forEach((t,i)=>{ const c=tp(6.33,112+i*150,388.67,142,{seed:150+i}); c.innerHTML='<div class="ev-stat">'+icon(t[2],40)+'<div><div class="ev-statn" data-stat="'+t[0].toLowerCase()+'">'+t[1]+'</div><div class="ev-sub">'+t[0]+'</div></div></div>'; });
};
V.evJoin=async function(){
  const live=api.alive(); const ev=await EventStore.byCode(P().code); if(!live())return;
  api.backBtn(); title('Join');
  const f=tp(6.33,112,388.67,ev&&ev.mode==='business'?400:260,{seed:161});
  if(!ev){ f.innerHTML='<div class="ev-h">No event with code '+esc(P().code)+'</div><div class="ev-sub">Codes work on the phone that made the event for now.</div>'; return; }
  const meId=EventStore.me(ev.id), me=meId&&ev.players.find(p=>p.id===meId);
  if(me){ api.replace(me.status==='approved'?'evPlay':'evWait',{id:ev.id}); return; }
  f.innerHTML='<div class="ev-h">'+esc(ev.name)+'</div><div class="ev-sub">'+(ev.mode==='business'?'Sponsored by '+esc(ev.biz.name):(THEMES[ev.theme]||THEMES.pirate).label+' party hunt')+'</div>'+field('Your name','', 'Your name',{k:'name'})+(ev.mode==='business'?'<div class="ev-lbl">Reward</div><div class="ev-deal">'+esc(ev.biz.deal)+'</div>':'');
  bottomBtn('Join',async()=>{ const nm=vals(f).name; if(!nm){toast('Enter your name');return;}
    const e2=await EventStore.get(ev.id); const p={id:uid(),name:nm,status:e2.mode==='business'?'approved':'pending',found:[],joinedAt:Date.now(),finishedAt:null,redeemed:false};
    e2.players.push(p); await EventStore.put(e2); EventStore.setMe(e2.id,p.id); api.replace(p.status==='approved'?'evPlay':'evWait',{id:e2.id}); });
};
V.evWait=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; api.backBtn(); title(ev.name);
  const me=ev.players.find(p=>p.id===EventStore.me(ev.id));
  const c=tp(6.33,112,388.67,260,{seed:171,center:true});
  if(me&&me.status==='denied'){ c.innerHTML=icon('x',44)+'<div class="ev-h">The host said no this time</div>'; return; }
  c.innerHTML=icon('users',44)+'<div class="ev-h">Waiting for the host to let you in</div><div class="ev-sub">This page opens the hunt when you are approved</div>';
  const t=setInterval(async()=>{ const e=await EventStore.get(ev.id); const m=e.players.find(p=>p.id===EventStore.me(ev.id)); if(m&&m.status!=='pending'){ clearInterval(t); api.replace(m.status==='approved'?'evPlay':'evWait',{id:ev.id}); } },1200);
  api.onLeave(()=>clearInterval(t));
};
V.evPlay=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; const me=ev.players.find(p=>p.id===EventStore.me(ev.id));
  if(!me){ api.replace('evJoin',{code:ev.code}); return; }
  if(me.finishedAt){ api.replace('evFinish',{id:ev.id}); return; }
  api.backBtn(); title(ev.name);
  const m=mapBox(6.33,112,388.67,560); const map=baseMap(m,ev); drawFence(map,ev);
  ev.pins.forEach((p,i)=>{ const found=me.found.includes(p.id); const mk=L.marker([p.lat,p.lng],{icon:pinIcon(ev,p,found)}).addTo(map); mk.on('click',()=>api.open('evClue',{id:ev.id,pin:p.id})); const el=mk.getElement(); if(el){el.setAttribute('role','button');el.setAttribute('aria-label','Clue '+(i+1));} });
  const c=tp(6.33,678,388.67,179,{seed:181,center:true});
  c.innerHTML='<div class="ev-prog">'+icon(ev.mode==='business'?'gift':'trophy',34)+'<div><div class="ev-statn">'+me.found.length+' / '+ev.pins.length+'</div><div class="ev-sub">'+(ev.pins.length?'Pins found':'The host has not added pins yet')+'</div></div></div>';
};
V.evClue=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; const p=ev.pins.find(q=>q.id===P().pin); const me=ev.players.find(q=>q.id===EventStore.me(ev.id));
  const n=ev.pins.indexOf(p)+1; api.backBtn(); title('Clue '+n);
  const c=tp(6.33,112,388.67,640,{seed:191});
  c.innerHTML=(p.photo?'<img class="ev-cluephoto" src="'+p.photo+'" alt="Photo clue">':'')+'<div class="ev-lbl">Clue</div><div class="ev-clue">'+esc(p.clue||'Find this pin on the map')+'</div>';
  const done=me.found.includes(p.id);
  bottomBtn(done?'Found':'Found it!',async()=>{
    if(done){api.back();return;}
    const e=await cur(); const m=e.players.find(q=>q.id===me.id); if(!m.found.includes(p.id))m.found.push(p.id);
    if(m.found.length>=e.pins.length&&e.pins.length){ m.finishedAt=Date.now(); await EventStore.put(e); api.replace('evFinish',{id:e.id}); }
    else{ await EventStore.put(e); api.back(); }
  },done?'check':null);
};
function ranked(ev){ return ev.players.filter(p=>p.status==='approved').slice().sort((a,b)=>(b.found.length-a.found.length)||((a.finishedAt||9e15)-(b.finishedAt||9e15))||(a.joinedAt-b.joinedAt)); }
V.evFinish=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; const me=ev.players.find(q=>q.id===EventStore.me(ev.id));
  const rank=ranked(ev).findIndex(p=>p.id===me.id)+1;
  api.backBtn(); title(ev.name);
  if(ev.mode==='parents'){
    const c=tp(6.33,112,388.67,420,{seed:201,center:true});
    c.innerHTML='<div class="ev-badge gold">'+icon('trophy',64,1.8)+'</div><div class="ev-bigt" style="font-size:34px">'+(rank===1?esc((THEMES[ev.theme]||THEMES.pirate).win):'You found them all!')+'</div><div class="ev-h">'+esc(me.name)+' · #'+rank+'</div>';
  }else{
    const c=tp(6.33,112,388.67,500,{seed:211});
    const b=ev.biz;
    c.innerHTML='<div class="ev-bizhead"><div class="ev-logo big">'+(b.logo?'<img src="'+b.logo+'" alt="">':icon('store',40))+'</div><div><div class="ev-bizname">'+esc(b.name)+'</div>'+(b.hours?'<div class="ev-sub">'+esc(b.hours)+'</div>':'')+'</div></div><div class="ev-lbl">Your reward</div><div class="ev-deal">'+esc(b.deal)+'</div><div class="ev-coupon">'+esc(b.coupon)+'</div><div class="ev-sub ev-cstate">'+(me.redeemed?'Redeemed':'Show this at the counter')+'</div>';
    if(!me.redeemed) btn(28,532,346,70,'Redeem',async()=>{ const e=await cur(); const m=e.players.find(q=>q.id===me.id); m.redeemed=true; await EventStore.put(e); api.rerender(); },{icon:'gift',seed:221});
  }
  bottomBtn('Leaderboard',()=>api.open('evBoard',{id:ev.id}),'trophy');
};
V.evBoard=async function(){
  const live=api.alive(); const ev=await cur(); if(!live())return; api.backBtn(); title('Leaderboard');
  const r=ranked(ev), w=r.find(p=>p.finishedAt)||null;
  const top=tp(6.33,112,388.67,200,{seed:231,center:true,variant:'gold'});
  top.innerHTML=w?icon('crown',44)+'<div class="ev-bigt" style="font-size:32px">'+esc(w.name)+'</div><div class="ev-h">Winner</div>':icon('trophy',44)+'<div class="ev-h">No winner yet</div>';
  const l=tp(6.33,318,388.67,539,{seed:241}); l.innerHTML='<div class="ev-list"></div>';
  if(!r.length) l.firstChild.innerHTML='<div class="ev-empty">No players yet</div>';
  r.forEach((p,i)=>{ l.firstChild.appendChild(E('div','ev-row','<span class="ev-rank">'+(i+1)+'</span><span class="ev-row-t">'+esc(p.name)+'</span><span class="ev-row-s">'+p.found.length+' / '+ev.pins.length+(p.finishedAt?' '+icon('check',16,3):'')+'</span>')); });
};
// ---------------------------------------------------------------------------
// QR scanning: BarcodeDetector when the browser has it, jsQR otherwise.
// ---------------------------------------------------------------------------
function loadJsQR(){ return window.jsQR?Promise.resolve():new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='vendor/jsQR.js'; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); }
function codeFrom(text){ const m=/[?&]join=([A-Z0-9]{6})/i.exec(text)||/^([A-Z0-9]{6})$/i.exec((text||'').trim()); return m?m[1].toUpperCase():null; }
async function scanQR(){
  const ov=E('div','ev-scan','<video playsinline muted></video><div class="ev-scan-frame"></div><button class="ev-scan-x" aria-label="Close scanner">'+icon('x',28,2.4)+'</button><div class="ev-scan-t">Point the camera at the event QR</div>');
  document.getElementById('app').appendChild(ov);
  let stream=null, stop=false;
  const close=()=>{ stop=true; if(stream)stream.getTracks().forEach(t=>t.stop()); ov.remove(); };
  ov.querySelector('.ev-scan-x').onclick=close;
  try{ stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false}); }
  catch(e){ ov.querySelector('.ev-scan-t').textContent='Camera not available. Enter the code instead.'; return; }
  const v=ov.querySelector('video'); v.srcObject=stream; await v.play().catch(()=>{});
  let det=null; if('BarcodeDetector' in window){ try{ det=new BarcodeDetector({formats:['qr_code']}); }catch(e){} }
  if(!det) await loadJsQR().catch(()=>{});
  const cv=document.createElement('canvas'), ctx=cv.getContext('2d',{willReadFrequently:true});
  const found=c=>{ close(); api.open('evJoin',{code:c}); };
  (async function tick(){
    if(stop)return;
    try{
      if(v.readyState>=2){
        if(det){ const r=await det.detect(v); for(const b of r){ const c=codeFrom(b.rawValue); if(c) return found(c); } }
        else if(window.jsQR){ const w=v.videoWidth,h=v.videoHeight,k=Math.min(1,640/w); cv.width=w*k; cv.height=h*k; ctx.drawImage(v,0,0,cv.width,cv.height); const r=jsQR(ctx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height); if(r){ const c=codeFrom(r.data); if(c) return found(c); } }
      }
    }catch(e){}
    setTimeout(tick,180);
  })();
}
window.HuntEvent={install(a){ api=a; return V; },
  tile(x,y,w,h,label,ic,onClick){ const c=tp(x,y,w,h,{button:true,center:true,label,onClick,seed:2026,cls:'ev-tile'}); c.innerHTML='<span class="ev-tile-in">'+icon(ic,24,2.2)+'<span class="tp-t" style="font-size:21px">'+esc(label)+'</span></span>'; return c; },icon,paperSVG,codeFrom,store:EventStore,IC,ui:{tp,btn,title,bottomBtn,toast,esc,E}};
})();
