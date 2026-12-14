(function(){
'use strict';
const BLUE='#114F93';
const stage=document.getElementById('stage');
// ---------- state (port of AppState.swift) ----------
const S={screen:'home',history:[],phist:[],p:{},huntShowsList:false,exploreShowsList:false};
let liveMap=null, leaveFns=[], rid=0;
function render(fade){
  if(liveMap){liveMap.destroy();liveMap=null;}
  leaveFns.splice(0).forEach(f=>{try{f();}catch(e){}});
  rid++;
  stage.innerHTML='';
  stage.classList.remove('fade');
  VIEWS[S.screen]();
  if(fade){void stage.offsetWidth;stage.classList.add('fade');}
}
function open(next,p){ if(next===S.screen&&!p)return; S.history.push(S.screen); S.phist.push(S.p); if(p)S.p=Object.assign({},S.p,p); S.screen=next; render(true); }
function replace(next,p){ if(p)S.p=Object.assign({},S.p,p); S.screen=next; render(true); }
function switchTab(next){ S.screen=next; render(true); }
function back(){ const prev=S.history.pop(); if(S.phist.length)S.p=S.phist.pop(); S.screen=prev||'home'; render(true); }
function resetTo(t){ S.history=t==='home'?[]:['home']; S.phist=S.history.map(()=>({})); S.screen=t; render(true); }
function goHome(){ S.huntShowsList=false; S.exploreShowsList=false; S.history=[]; S.phist=[]; S.screen='home'; render(true); }
// ---------- element helpers ----------
const url=n=>'img/'+n+'.webp';
function place(el,x,y,w,h){ el.style.left=x+'px'; el.style.top=y+'px'; el.style.width=w+'px'; el.style.height=h+'px'; }
function img(p){ const i=document.createElement('img'); i.className='piece'; i.src=url(p.name); i.draggable=false; i.alt=''; i.decoding='sync'; place(i,p.x,p.y,p.w,p.h); stage.appendChild(i); return i; }
function pbtn(p,label,action,hit){
  const b=document.createElement('button'); b.className='pb'; b.setAttribute('aria-label',label); place(b,p.x,p.y,p.w,p.h);
  const i=document.createElement('img'); i.src=url(p.name); i.alt=''; i.draggable=false; b.appendChild(i);
  b.addEventListener('click',action); stage.appendChild(b);
  if(hit){
    // The outline only limits the tap area (SwiftUI .contentShape); it must not clip the picture.
    // An invisible sibling on top carries the clipped tap area; the piece itself is drawn whole.
    b.style.pointerEvents='none'; b.removeAttribute('aria-label'); b.setAttribute('aria-hidden','true'); b.tabIndex=-1;
    const h=document.createElement('button'); h.className='pb hitlayer'; h.setAttribute('aria-label',label);
    place(h,p.x,p.y,p.w,p.h);
    h.style.clipPath='polygon('+hit.map(q=>(q[0]*100).toFixed(2)+'% '+(q[1]*100).toFixed(2)+'%').join(',')+')';
    h.addEventListener('click',action);
    h.addEventListener('pointerdown',()=>b.classList.add('pressed'));
    ['pointerup','pointerleave','pointercancel'].forEach(ev=>h.addEventListener(ev,()=>b.classList.remove('pressed')));
    stage.appendChild(h);
  }
  return b;
}
function spot(r,label,action){
  const b=document.createElement('button'); b.className='tap'; b.setAttribute('aria-label',label); place(b,r[0],r[1],r[2],r[3]);
  b.addEventListener('click',action); stage.appendChild(b); return b;
}
const BACKP=()=>LAYOUT.friends[1];
function backBtn(p){ return pbtn(p||BACKP(),'Back',back); }
function stack(P,skip){ P.forEach((p,i)=>{ if(!skip||!skip.includes(i)) img(p); }); }
function live(text,sp){
  const d=document.createElement('div'); d.className='live'; d.textContent=text;
  d.style.left=sp.x+'px'; d.style.top=(sp.b-0.96875*sp.size)+'px'; d.style.fontSize=sp.size+'px'; stage.appendChild(d);
}
const noop=()=>{};
// ---------- screens (ports of the SwiftUI views) ----------
const VIEWS={
  home(){
    const P=LAYOUT.home,H=HIT.homeHit;
    pbtn(P[0],'Settings',()=>open('settings'));
    pbtn(P[1],'Shop',()=>open('shop'));
    pbtn(P[2],'Profile',()=>open('profile'));
    pbtn(P[3],'Games',()=>{S.huntShowsList=false;open('hunt');},H[3]);
    pbtn(P[4],'Social',()=>open('social'),H[4]);
  },
  settings(){
    const P=LAYOUT.settings;
    const rows=["Account","Notifications","Privacy & Safety","Location","Payments & Payouts","Style","Help & Support","About","Log Out"];
    img(P[0]);
    rows.forEach((r,i)=>spot([28,126+i*77.4,346,67],r,noop));
    backBtn(P[1]);
  },
  shop(){ const P=LAYOUT.shop; if(window.HuntShop) HuntShop.renderShop(P[0]); else img(P[0]); backBtn(P[1]); },
  profile(){
    const P=LAYOUT.profile;
    stack(P,[2,6,7,8,9,10,11]);
    backBtn();
    pbtn(P[2],'Achievements',()=>open('achievements'));
    [7,8,6,9,10,11].forEach(i=>pbtn(P[i],'Hunt',()=>open('huntDetail')));
    if(window.HuntShop) HuntShop.badge();
  },
  social(){
    const P=LAYOUT.social;
    pbtn(P[0],'Friends',()=>open('friends'));
    pbtn(P[1],'Messages',()=>open('messages'));
    backBtn();
  },
  friends(){ const P=LAYOUT.friends; img(P[0]); backBtn(P[1]); },
  messages(){
    const P=LAYOUT.messages,names=["Jamal","Jackson","Jake","Maya","Chris","Devon","Sam"];
    img(P[0]);
    names.forEach((n,i)=>spot([28,126+i*103.4,322,92],'Chat with '+n,()=>open('chat')));
    backBtn(P[1]);
  },
  chat(){ const P=LAYOUT.chat; stack(P,[0]); backBtn(P[0]); },
  huntDetail(){ const P=LAYOUT.huntDetail; stack(P,[0,10]); pbtn(P[10],'Accept Hunt',()=>open('huntActive')); backBtn(P[0]); },
  huntActive(){ const P=LAYOUT.huntActive; stack(P,[0,8]); pbtn(P[8],'Submit Proof',noop); backBtn(P[0]); },
  postHunt(){ const P=LAYOUT.postHunt; stack(P,[0,8]); pbtn(P[8],'Post Hunt',()=>open('reviewHunt')); backBtn(P[0]); },
  reviewHunt(){
    const P=LAYOUT.reviewHunt; stack(P,[0,8,9]);
    pbtn(P[8],'Edit',back);
    pbtn(P[9],'Confirm & Post',()=>{S.huntShowsList=false;resetTo('hunt');});
    backBtn(P[0]);
  },
  explorePlace(){ const P=LAYOUT.explorePlace; stack(P,[0,7]); pbtn(P[7],'Check In',noop); backBtn(P[0]); },
  hunt(){
    const P=S.huntShowsList?LAYOUT.gamesScroll:LAYOUT.gamesMap;
    if(S.huntShowsList){ pbtn(P[0],'Find this ticket!',()=>open('huntDetail')); }
    else{
      liveMap=HuntMap.create('hunt',stage,open);       // live OpenStreetMap under the torn-paper frame
      img({...P[0],name:'NMapFrame'});
    }
    backBtn();
    img(P[1]);
    pbtn(P[2],'Explore',()=>{S.exploreShowsList=S.huntShowsList;switchTab('explore');});
    pbtn(P[3],'Post a Hunt',()=>open('postHunt'));
    pbtn(P[4],'Nearest hunt',()=>open('huntDetail'));
    pbtn(P[5],S.huntShowsList?'Show map':'Show scroll',()=>{S.huntShowsList=!S.huntShowsList;render(false);});
    if(window.HuntEvent) HuntEvent.tile(290.5,50.33,104.5,56.67,'Event','ticket',()=>open('event'));
  },
  explore(){
    const P=S.exploreShowsList?LAYOUT.exploreScroll:LAYOUT.exploreMap;
    if(S.exploreShowsList){ pbtn(P[0],'Lake Tiorati',()=>open('explorePlace')); }
    else{
      liveMap=HuntMap.create('explore',stage,open);
      img({...P[0],name:'NMapFrame'});
    }
    backBtn();
    pbtn(P[1],'Hunt',()=>{S.huntShowsList=S.exploreShowsList;switchTab('hunt');});
    img(P[2]);
    pbtn(P[3],'Menu',noop);
    pbtn(P[4],'Nearest: Lake Tiorati',()=>open('explorePlace'));
    pbtn(P[5],S.exploreShowsList?'Show map':'Show scroll',()=>{S.exploreShowsList=!S.exploreShowsList;render(false);});
  },
  achievements(){
    img(SP.achievementsBook);img(SP.achievementsXP);img(SP.achievementsCoin);img(SP.achievementsTrophies);
    backBtn();
  },
  challenge(){
    const cards=[SP.challengeTentCard,SP.challengeCard1,SP.challengeCard2,SP.challengeCard3,SP.challengeCard4];
    cards.forEach((c,i)=>{
      img(c);
      live('Sample',TS['challenge'+i+'Line0']);live('Challenge',TS['challenge'+i+'Line1']);
      live('@player1',TS['challenge'+i+'Line2']);live('2 mi away',TS['challenge'+i+'Line3']);
    });
    backBtn();
  }
};
// ---------- Event mode (event.js) ----------
if(window.HuntEvent){
  Object.assign(VIEWS,HuntEvent.install({S,open,back,replace,backBtn:()=>backBtn(),get stage(){return stage;},
    rerender:()=>render(false),onLeave:f=>leaveFns.push(f),alive:()=>{const r=rid;return ()=>r===rid;}}));
}
// ---------- Shop, map character, exotic locations (shop.js) ----------
if(window.HuntShop){
  Object.assign(VIEWS,HuntShop.install({S,open,back,replace,backBtn:()=>backBtn(),get stage(){return stage;},
    rerender:()=>render(false),onLeave:f=>leaveFns.push(f),alive:()=>{const r=rid;return ()=>r===rid;}}));
}
// ---------- fit to screen ----------
// Standalone (Home Screen): fill the real screen, as the SwiftUI app does.
// Browser (Safari with toolbars, desktop): show the app inside a 393 x 852 iPhone screen
// with rounded corners, centred on a dark surround.
const PHONE_W=393, PHONE_H=852, BEZEL=9;
function isStandalone(){
  return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) || navigator.standalone===true;
}
function fit(){
  const W=window.innerWidth,H=window.innerHeight;
  const phone=document.getElementById('phone'), vp=document.getElementById('viewport');
  const phoneShaped=Math.abs((W/H)/(PHONE_W/PHONE_H)-1)<0.02;   // viewport already has iPhone proportions
  if(isStandalone()||phoneShaped){
    document.body.classList.remove('framed');
    phone.style.cssText=''; vp.style.cssText='';
    const s=Math.min(W/402,H/874);
    stage.style.transform='translate('+((W-402*s)/2)+'px,'+((H-874*s)/2)+'px) scale('+s+')';
    return;
  }
  document.body.classList.add('framed');
  const k=Math.min((W-16)/(PHONE_W+2*BEZEL),(H-16)/(PHONE_H+2*BEZEL));
  const pw=(PHONE_W+2*BEZEL)*k, ph=(PHONE_H+2*BEZEL)*k;
  phone.style.left=((W-pw)/2)+'px'; phone.style.top=((H-ph)/2)+'px';
  phone.style.width=pw+'px'; phone.style.height=ph+'px';
  phone.style.padding=(BEZEL*k)+'px';
  phone.style.borderRadius=((55+BEZEL)*k)+'px';
  vp.style.borderRadius=(55*k)+'px';
  const s=Math.min(PHONE_W*k/402,PHONE_H*k/874);   // the 402 x 874 design fitted inside the phone screen
  const sw=402*s, sh=874*s;
  stage.style.transform='translate('+((PHONE_W*k-sw)/2)+'px,'+((PHONE_H*k-sh)/2)+'px) scale('+s+')';
}
window.addEventListener('resize',fit);window.addEventListener('orientationchange',()=>setTimeout(fit,100));
if(window.visualViewport)visualViewport.addEventListener('resize',fit);
fit();
// ---------- left-edge swipe = back (extra) ----------
let sw=null;
const onMap=e=>!!(e.target&&e.target.closest&&e.target.closest('.livemap'));
document.addEventListener('touchstart',e=>{const t=e.touches[0];sw=(t.clientX<=24&&!onMap(e))?{x:t.clientX,y:t.clientY}:null;},{passive:true});
document.addEventListener('touchend',e=>{
  if(!sw)return;const t=e.changedTouches[0];const dx=t.clientX-sw.x,dy=t.clientY-sw.y;sw=null;
  if(dx>60&&Math.abs(dy)<Math.abs(dx)*1.5&&S.screen!=='home')back();
},{passive:true});
document.addEventListener('touchmove',e=>{ if(e.touches.length>1&&!onMap(e))e.preventDefault(); },{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('contextmenu',e=>e.preventDefault());
// ---------- launch ----------
const q=new URLSearchParams(location.search).get('s');
const MAP={event:'event',gem:'gem',settings:'settings',profile:'profile',social:'social',achievements:'achievements',hunt:'hunt',games:'hunt',challenge:'challenge',explore:'explore',shop:'shop',friends:'friends',messages:'messages',chat:'chat',huntDetail:'huntDetail',huntActive:'huntActive',postHunt:'postHunt',reviewHunt:'reviewHunt',explorePlace:'explorePlace',huntScroll:'hunt',exploreScroll:'explore'};
const jq=new URLSearchParams(location.search).get('join');
if(jq&&VIEWS.evJoin){ S.screen='evJoin'; S.history=['home','hunt','event']; S.phist=[{},{},{}]; S.p={code:jq.toUpperCase()}; history.replaceState(null,'',location.pathname); }
else if(q&&MAP[q]){ S.screen=MAP[q]; S.history=['home']; if(q==='huntScroll')S.huntShowsList=true; if(q==='exploreScroll')S.exploreShowsList=true; }
render(false);
window.__hunt={state:S};
// warm the cache so later screens never flash
if(document.fonts&&document.fonts.load){document.fonts.load('400 20px Inter');document.fonts.load('700 20px Inter');}
window.addEventListener('load',()=>setTimeout(()=>{
  const seen=new Set();Object.values(LAYOUT).forEach(a=>a.forEach(p=>seen.add(p.name)));seen.delete('NGamesMap0');seen.delete('NExploreMap0');seen.add('NMapFrame');Object.values(SP).forEach(p=>seen.add(p.name));
  seen.forEach(n=>{const i=new Image();i.src=url(n);});
  if('serviceWorker' in navigator){
    const hadController=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(hadController&&!window.__huntReloaded){window.__huntReloaded=true;location.reload();} });
    navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
  }
},300));
})();
