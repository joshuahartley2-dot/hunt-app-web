// Shop (characters, vehicles, backgrounds, Exotic Pass), map character, and exotic locations.
// Phone-only storage for now: everything goes through ShopStore; swap it for API calls later.
(function(){
'use strict';
const MAX_PRICE=1000, START=250, KEY='hunt.shop';
// ---------------------------------------------------------------------------
// Storage (localStorage). Replace load/save with a backend when there is one.
// ---------------------------------------------------------------------------
const ShopStore={
  load(){ let s=null; try{ s=JSON.parse(localStorage[KEY]||'null'); }catch(e){}
    return Object.assign({coins:START,owned:{},char:null,bg:'blue',pass:false,visited:{}},s||{}); },
  save(s){ localStorage[KEY]=JSON.stringify(s); }
};
let st=ShopStore.load();
function commit(){ ShopStore.save(st); applyBg(); }
// character art (classic cartoon style)
const artURL=(who,ride)=>'img/shop/'+who+'-optionB'+(ride?'-skateboard':'')+'.webp';
// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------
const CHARS=[{id:'pirate',name:'Pirate',price:250},{id:'knight',name:'Knight',price:0,pass:true}];
// Old coin packs from the original Shop screen (demo: no payment is taken)
const PACKS=[{id:'p500',coins:500,usd:'$4.99'},{id:'p1200',coins:1200,usd:'$9.99'},{id:'p2500',coins:2500,usd:'$19.99'},{id:'p6500',coins:6500,usd:'$49.99'}];
const VEHICLES=[{id:'skateboard',name:'Skateboard',price:250}];
const BGS=[
  {id:'blue',name:'Classic Blue',color:'#114F93',price:0},
  {id:'black',name:'Black',color:'#141414',price:100},
  {id:'forest',name:'Forest Green',color:'#1F5A34',price:100},
  {id:'crimson',name:'Crimson Red',color:'#9B1B30',price:100},
  {id:'purple',name:'Royal Purple',color:'#5A2D8C',price:100},
  {id:'orange',name:'Burnt Orange',color:'#C1561B',price:100},
  {id:'teal',name:'Teal',color:'#0F7A7D',price:100},
  {id:'gold',name:'Gold',color:'#C9A15A',price:0,pass:true}
];
// Exotic locations: real, public, legal-to-visit hidden gems in northern New Jersey.
const GEMS=[
  {id:'tripod',name:'Tripod Rock',town:'Kinnelon, NJ',lat:40.9613,lng:-74.3853,coins:80,
   desc:'A 140-ton glacial boulder balanced on three small stones, left behind by the last ice age on a ridge of Pyramid Mountain.',
   access:'Free county park, dawn to dusk. About 1.5 miles of rocky trail from the visitor center at 472 Boonton Ave.'},
  {id:'boonton',name:'Boonton Falls',town:'Boonton, NJ',lat:40.907451,lng:-74.417455,coins:60,
   desc:'A powerful 36-foot cascade on the Rockaway River, hidden in a gorge below an old stone bridge just behind downtown Boonton.',
   access:'Free town park (Grace Lord Park), street parking on Essex Ave. Stay off the rocks and out of the water.'},
  {id:'hemlock',name:'Hemlock Falls',town:'Millburn, NJ',lat:40.750428,lng:-74.288387,coins:60,
   desc:'A 25-foot waterfall tucked in the woods of South Mountain Reservation, with old stone stairs to an overlook.',
   access:'Free county park. About a 1.6-mile loop from the Tulip Springs lot.'},
  {id:'hackle',name:'Hacklebarney',town:'Long Valley, NJ',lat:40.7481,lng:-74.7322,coins:70,
   desc:'The Black River tumbles past giant boulders in a deep hemlock gorge, making a string of little waterfalls.',
   access:'Free state park, dawn to dusk. Hiking only; leashed dogs welcome.'},
  {id:'lockwood',name:'Ken Lockwood Gorge',town:'Califon, NJ',lat:40.69583,lng:-74.87194,coins:80,
   desc:'A wild 2.5-mile gorge on the South Branch Raritan River, crossed by an old railroad bridge on the Columbia Trail.',
   access:'Public wildlife management area. Walk in on the Columbia Trail.'},
  {id:'longpond',name:'Long Pond Ironworks',town:'West Milford, NJ',lat:41.140986,lng:-74.309228,coins:70,
   desc:'Stone furnaces, water wheels and ruins of an ironworks village founded in 1766, beside the rushing Wanaque River.',
   access:'Free state park; grounds open dawn to dusk.'},
  {id:'terrace',name:'Terrace Pond',town:'West Milford, NJ',lat:41.139018,lng:-74.394484,coins:120,
   desc:'A clear glacial pond ringed by pink puddingstone ledges near the top of Bearfort Mountain.',
   access:'Wawayanda State Park. Strenuous 3.6-mile hike from the Clinton Rd (P7) lot. No swimming.'},
  {id:'tillman',name:'Tillman Ravine',town:'Walpack, NJ',lat:41.155765,lng:-74.862068,coins:100,
   desc:'Old hemlocks shade a mossy ravine where Tillman Brook pours into the round "Teacup" pool.',
   access:'Stokes State Forest, free. Short trail from the lots on Tillman Rd.'},
  {id:'fairyhole',name:'Fairy Hole Cave',town:'Great Meadows, NJ',lat:40.92411,lng:-74.89240,coins:90,
   desc:'A 30-foot cave that once held Lenape artifacts, reached along the shore of foggy Ghost Lake off Shades of Death Road.',
   access:'Jenny Jump State Forest, free. A quarter-mile path from the Ghost Lake lot.'},
  {id:'schooley',name:"Schooley's Falls",town:'Long Valley, NJ',lat:40.795920,lng:-74.782205,coins:70,
   desc:'Two back-to-back waterfalls on Electric Brook drop through a rocky gorge in a quiet county park.',
   access:"Free county park, 91 East Springtown Rd. About a 1-mile loop with a short scramble."}
];
const gemCoins=g=>st.pass?Math.round(g.coins*1.5):g.coins;
// ---------------------------------------------------------------------------
// Wallet + ownership
// ---------------------------------------------------------------------------
function owns(id){ if(id==='knight'||id==='gold') return !!st.pass; if(id==='blue') return true; return !!st.owned[id]; }
function earn(n){ st.coins+=n; commit(); return n; }
function buy(id,price){
  if(owns(id)) return {ok:true};
  if(st.coins<price) return {ok:false,msg:'Not enough coins'};
  st.coins-=price; st.owned[id]=true; commit(); return {ok:true};
}
function bgColor(){ const b=BGS.find(x=>x.id===st.bg); return (b&&owns(b.id))?b.color:'#114F93'; }
function applyBg(){
  const c=bgColor(); document.documentElement.style.setProperty('--bg',c);
  const m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content',c);
}
function setPass(on){
  st.pass=!!on;
  if(!on){ if(st.char==='knight') st.char=null; if(st.bg==='gold') st.bg='blue'; }
  commit();
}
applyBg();
// ---------------------------------------------------------------------------
let api=null, UI=null, IC=null;
const ic=(n,s,w)=>HuntEvent.icon(n,s,w);
function E(tag,cls,html){ const e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])); }
function addIcons(){
  IC=HuntEvent.IC;
  Object.assign(IC,{
    lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    gem:'<path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M2 9h20M12 21 8 9l2-6M12 21l4-12-2-6"/>',
    skate:'<path d="M2 11.5c.8 1.6 1.9 2.3 3.5 2.3h13c1.6 0 2.7-.7 3.5-2.3"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    walk:'<circle cx="13.5" cy="4.2" r="2"/><path d="M12.5 8 11 14.5M11 14.5 8.5 21M11 14.5l3 2.8.8 3.7M12.3 9.2 8 11.2l-1 3M12.3 9.2l2.4 3.3 3.3 1"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    coin:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>'
  });
}
// ---------------------------------------------------------------------------
// Shop page: the original header + back arrow, then one scrolling page of sections.
// ---------------------------------------------------------------------------
function renderShop(p0){
  const stage=api.stage;
  const base=E('img','piece'); base.src='img/NShopBase.webp'; base.alt=''; base.draggable=false;
  base.style.cssText='left:'+p0.x+'px;top:'+p0.y+'px;width:'+p0.w+'px;height:'+p0.h+'px'; stage.appendChild(base);
  const bal=E('div','sh-bal','<img src="img/shop/coin.webp" alt="" draggable="false"><span data-bal></span>');
  bal.setAttribute('aria-label','Coins'); stage.appendChild(bal);
  const sc=E('div','sh-scroll'); stage.appendChild(sc);
  function pill(label,opts){ opts=opts||{}; return '<button class="sh-pill'+(opts.gold?' gold':'')+'" data-act="'+opts.act+'" data-id="'+opts.id+'"'+(opts.aria?' aria-label="'+esc(opts.aria)+'"':'')+'>'+(opts.icon?ic(opts.icon,17,2.4):'')+'<span>'+esc(label)+'</span></button>'; }
  function pricePill(item,kind){
    const id=item.id;
    if(item.pass&&!st.pass) return pill(kind==='bg'?'Pass':'Exotic Pass',{act:'gopass',id,icon:'lock',aria:item.name+': needs Exotic Pass'});
    if(!owns(id)){
      return pill(String(item.price),{act:'pay',id,icon:'coin',aria:'Buy '+item.name+' for '+item.price+' coins'});
    }
    if(kind==='char') return st.char===id?pill('Equipped',{act:'unequip',id,gold:true,icon:'check',aria:item.name+' equipped'}):pill('Equip',{act:'equip',id,aria:'Equip '+item.name});
    if(kind==='vehicle') return pill('Owned',{act:'none',id,gold:true,icon:'check',aria:item.name+' owned'});
    return st.bg===id?pill('Applied',{act:'none',id,gold:true,icon:'check',aria:item.name+' applied'}):pill('Apply',{act:'apply',id,aria:'Apply '+item.name});
  }
  function card(w,h,seed,inner,cls){ return '<div class="sh-card'+(cls?' '+cls:'')+'" style="width:'+w+'px;height:'+h+'px">'+HuntEvent.paperSVG(w,h,'dark',seed)+'<div class="tp-c tp-center sh-cc">'+inner+'</div></div>'; }
  function draw(){
    const top=sc.scrollTop;
    bal.querySelector('[data-bal]').textContent=st.coins.toLocaleString('en-US');
    let h='<div class="sh-sec">Coins <em class="sh-demo-tag">demo</em></div><div class="sh-grid two sh-packs">';
    PACKS.forEach((k,i)=>{ h+=card(172,138,870+i,'<div class="sh-packn">'+ic('coin',22,2.2)+'<span>'+k.coins.toLocaleString('en-US')+'</span></div><button class="sh-pill" data-act="pack" data-id="'+k.id+'" aria-label="Coin pack '+k.coins+' coins '+k.usd+' (demo)"><span>'+k.usd+'</span></button><div class="sh-note">Demo, no payment</div>','pack-'+k.id); });
    h+='</div><div class="sh-sec">Characters</div><div class="sh-grid two">';
    CHARS.forEach((c,i)=>{ h+=card(172,214,880+i,(c.pass?'<i class="sh-ex" title="Exotic Pass">'+ic('crown',16,2.2)+'</i>':'')+'<img class="sh-art" src="'+artURL(c.id)+'" alt="'+c.name+'" draggable="false"><div class="sh-name">'+c.name+'</div>'+pricePill(c,'char'),'char-'+c.id); });
    h+='</div><div class="sh-sec">Vehicles</div><div class="sh-grid two">';
    VEHICLES.forEach((v,i)=>{ h+=card(172,214,890+i,'<img class="sh-art" src="img/shop/skateboard.webp" alt="'+v.name+'" draggable="false"><div class="sh-name">'+v.name+'</div>'+pricePill(v,'vehicle'),'veh-'+v.id); });
    h+='</div><div class="sh-sec">Backgrounds</div><div class="sh-grid three">';
    BGS.forEach((b,i)=>{ h+=card(113,150,900+i,(b.pass?'<i class="sh-ex">'+ic('crown',14,2.2)+'</i>':'')+'<span class="sh-sw" style="background:'+b.color+'"></span><div class="sh-name sm">'+b.name+'</div>'+pricePill(b,'bg'),'bg-'+b.id); });
    h+='</div><div class="sh-sec" id="sh-pass">Exotic Pass</div>';
    h+='<div class="sh-card sh-pass" style="width:358px;height:392px">'+HuntEvent.paperSVG(358,392,'gold',933)+'<div class="tp-c">'+
      '<div class="sh-passh">'+ic('crown',30,2)+'<span>Exotic Pass</span>'+(st.pass?'<em class="sh-on">'+ic('check',14,3)+'Active</em>':'')+'</div>'+
      '<div class="sh-price">$3 / month</div><ul class="sh-perks">'+
      ['Unlocks 10 exotic NJ locations','+50% coins at exotic spots','Monthly character: Knight','Gold pass badge on your profile','Exclusive Gold background'].map(t=>'<li>'+ic('check',16,2.8)+'<span>'+t+'</span></li>').join('')+'</ul>'+
      (st.pass?'<button class="sh-passbtn" data-act="cancel" data-id="pass">Cancel (demo)</button>':'<button class="sh-passbtn" data-act="sub" data-id="pass">Subscribe $3/mo (demo)</button>')+
      '<div class="sh-demo">Demo only. No payment is taken.</div></div></div><div style="height:14px"></div>';
    sc.innerHTML=h; sc.scrollTop=top;
  }
  sc.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]'); if(!b)return;
    const act=b.dataset.act,id=b.dataset.id,item=CHARS.concat(VEHICLES,BGS).find(x=>x.id===id);
    if(act==='pay'){ paySheet(item,()=>{ draw(); }); return; }
    else if(act==='pack'){ const k=PACKS.find(x=>x.id===id); earn(k.coins); UI.toast('Demo: +'+k.coins.toLocaleString('en-US')+' coins, no payment taken'); }
    else if(act==='equip'){ st.char=id; commit(); }
    else if(act==='unequip'){ st.char=null; commit(); }
    else if(act==='apply'){ st.bg=id; commit(); }
    else if(act==='gopass'){ sc.scrollTo({top:sc.querySelector('#sh-pass').offsetTop-6,behavior:'smooth'}); return; }
    else if(act==='sub'){ setPass(true); UI.toast('Exotic Pass active (demo)'); }
    else if(act==='cancel'){ setPass(false); UI.toast('Exotic Pass cancelled (demo)'); }
    else return;
    draw();
  });
  // one tap on an item opens the pay choice
  function paySheet(item,done){
    const kind=CHARS.includes(item)?'char':BGS.includes(item)?'bg':'veh';
    const ov=E('div','sh-ov'); ov.innerHTML='<div class="sh-sheet" style="width:330px;height:272px">'+HuntEvent.paperSVG(330,272,'tan',955)+'<div class="tp-c sh-sc"><div class="sh-sh">'+esc(item.name)+'</div><div class="sh-sp">'+ic('coin',20,2.2)+'<span>'+item.price+'</span></div>'+
      '<button class="sh-pay coins" data-p="coins" aria-label="Pay with coins">'+ic('coin',22,2.2)+'<span>Pay with coins</span></button>'+
      '<button class="sh-pay stripe" data-p="stripe" aria-label="Stripe link">'+ic('link',22,2.2)+'<span>Stripe link</span></button>'+
      '<div class="sh-sn" data-note></div></div></div>';
    stage.appendChild(ov);
    const close=()=>ov.remove();
    ov.addEventListener('click',e=>{
      if(e.target===ov){ close(); return; }
      const b=e.target.closest('[data-p]'); if(!b) return;
      if(b.dataset.p==='stripe'){ ov.querySelector('[data-note]').textContent='Demo: real payments coming soon'; return; }
      const r=buy(item.id,item.price);
      if(!r.ok){ ov.querySelector('[data-note]').textContent='Not enough coins'; return; }
      if(kind==='char') st.char=item.id; if(kind==='bg') st.bg=item.id; commit(); close(); UI.toast(item.name+' unlocked'); done();
    });
    api.onLeave(close);
  }
  draw();
  if(api.S.p&&api.S.p.to==='pass'){ sc.scrollTop=sc.querySelector('#sh-pass').offsetTop-6; api.S.p.to=null; }
  api.onLeave(()=>clearTimeout(armT));
}
// ---------------------------------------------------------------------------
// Map: equipped character replaces the gold dot; skateboard switch; exotic gem pins.
// ---------------------------------------------------------------------------
let mode='walk', lastFast=null;
const MPH=2.23694;
function avatarOn(){ return !!(st.char&&owns(st.char)); }
function canRide(){ return avatarOn()&&owns('skateboard'); }
function attach(ctx){
  const {map,me,kind}=ctx, cleanup=[];
  // exotic gems on Explore
  if(kind==='explore'&&st.pass){
    GEMS.forEach(g=>{
      const icon=L.divIcon({className:'gem-pin',iconSize:[42,42],iconAnchor:[21,21],
        html:'<button type="button" class="gem-b" aria-label="'+esc(g.name)+'">'+ic('gem',20,2.2)+'</button>'});
      const mk=L.marker([g.lat,g.lng],{icon,keyboard:false,zIndexOffset:200}).addTo(map);
      mk.on('click',()=>ctx.go('gem',{gem:g.id}));
    });
  }
  if(!avatarOn()) return {destroy(){}};
  if(!canRide()) mode='walk';
  let face=1, last=null;
  function setIcon(){
    const ride=mode==='ride', sz=ride?84:72;
    me.setIcon(L.divIcon({className:'you-char',iconSize:[sz,sz],iconAnchor:[sz/2,sz-4],
      html:'<div class="yc '+mode+(face<0?' flip':'')+'" style="width:'+sz+'px;height:'+sz+'px"><img src="'+artURL(st.char,ride)+'" alt="" draggable="false"></div>'}));
    me.setZIndexOffset(600);
    if(sw) sw.render();
    const ll=me.getLatLng(); window.__huntAvatar={mode,char:st.char,speedMph:speed,pos:[ll.lat,ll.lng]};
  }
  let speed=null, sw=null;
  if(canRide()){
    const c=UI.tp(30,588,58,58,{button:true,center:true,seed:5150,cls:'sh-switch',label:'Ride skateboard',onClick:()=>{ mode=mode==='ride'?'walk':'ride'; setIcon(); }});
    const el=c.parentNode;
    sw={render(){ c.innerHTML=ic(mode==='ride'?'walk':'skate',30,2.2); el.setAttribute('aria-label',mode==='ride'?'Walk':'Ride skateboard'); }};
    cleanup.push(()=>el.remove());
  }
  setIcon();
  // live position + speed
  if(navigator.geolocation&&navigator.geolocation.watchPosition){
    let wid=null;
    try{ wid=navigator.geolocation.watchPosition(p=>{
      const ll=L.latLng(p.coords.latitude,p.coords.longitude), now=p.timestamp||Date.now();
      let v=(typeof p.coords.speed==='number'&&p.coords.speed>=0&&!isNaN(p.coords.speed))?p.coords.speed:null;
      if(last){ const dt=(now-last.t)/1000; if(v==null&&dt>=1) v=last.ll.distanceTo(ll)/dt;
        const dx=ll.lng-last.ll.lng; if(Math.abs(dx)>1e-6) face=dx<0?-1:1; }
      last={ll,t:now}; me.setLatLng(ll);
      if(!ctx.moved()) map.panTo(ll,{animate:false});
      if(v!=null){ speed=v*MPH; const fast=speed>10;
        if(fast!==lastFast){ lastFast=fast; if(canRide()) mode=fast?'ride':'walk'; } }
      setIcon();
    },()=>{},{enableHighAccuracy:true,maximumAge:1000,timeout:20000}); }catch(e){}
    cleanup.push(()=>{ if(wid!=null) navigator.geolocation.clearWatch(wid); });
  }
  return {destroy(){ cleanup.forEach(f=>{try{f();}catch(e){}}); }};
}
// ---------------------------------------------------------------------------
// Exotic location page
// ---------------------------------------------------------------------------
function gemView(){
  if(!st.pass){ api.replace('shop'); return; }
  const g=GEMS.find(x=>x.id===(api.S.p||{}).gem)||GEMS[0], visited=!!st.visited[g.id];
  api.backBtn();
  const t=UI.tp(79,50.33,314.67,56.67,{seed:4243}); const fs=Math.min(28,Math.floor(272/(g.name.length*0.6)));
  t.innerHTML='<div class="ev-title" style="font-size:'+fs+'px">'+esc(g.name)+'</div>';
  const mc=UI.tp(6.33,109.33,389.33,247.67,{seed:6161}); mc.classList.add('ev-mapwrap');
  const m=E('div','livemap ev-map'); mc.appendChild(m);
  const map=HuntMap.base(m,[g.lat,g.lng],14);
  L.marker([g.lat,g.lng],{icon:L.divIcon({className:'gem-pin',iconSize:[42,42],iconAnchor:[21,21],html:'<div class="gem-b">'+ic('gem',20,2.2)+'</div>'}),interactive:false}).addTo(map);
  api.onLeave(()=>map.remove());
  const pos=HuntMap.geo().pos, dist=pos?(L.latLng(pos).distanceTo([g.lat,g.lng])/1609.34):null;
  const tile=(x,seed,icn,big,small,lbl)=>{ const c=UI.tp(x,359.33,127,96,{seed,center:true}); c.classList.add('sh-tile'); c.innerHTML=ic(icn,26,2)+'<div class="sh-tb">'+big+'</div><div class="sh-ts">'+small+'</div>'; if(lbl)c.parentNode.setAttribute('aria-label',lbl); return c; };
  tile(8,7101,'coin','+'+gemCoins(g),'Coins +50%','coins '+gemCoins(g)).parentNode.dataset.coins=gemCoins(g);
  tile(137.5,7102,'pin',dist!=null?(dist<10?dist.toFixed(1):Math.round(dist))+' mi':'—',g.town);
  tile(267,7103,'gem','Exotic','Pass unlocked');
  const d=UI.tp(6,458.67,389.33,295.33,{seed:7201});
  d.innerHTML='<div class="ev-h">'+'About'+'</div><div class="sh-desc">'+esc(g.desc)+'</div><div class="sh-acc">'+ic('pin',16,2.4)+'<span>'+esc(g.access)+'</span></div>';
  if(visited){ UI.bottomBtn('Checked in',()=>UI.toast('Already checked in here'),'check'); return; }
  UI.bottomBtn('Check In',()=>{
    const live=api.alive();
    if(!navigator.geolocation){ UI.toast('Location is off'); return; }
    navigator.geolocation.getCurrentPosition(p=>{
      if(!live())return;
      const m2=L.latLng(p.coords.latitude,p.coords.longitude).distanceTo([g.lat,g.lng]);
      if(m2>100){ UI.toast('Get within 100 m to check in ('+Math.round(m2)+' m away)'); return; }
      const want=gemCoins(g), got=earn(want); st.visited[g.id]=Date.now(); commit();
      api.rerender(); UI.toast('+'+got+' coins');
    },()=>{ if(live()) UI.toast('Turn on location to check in'); },{enableHighAccuracy:true,timeout:10000,maximumAge:15000});
  },'pin');
}
// ---------------------------------------------------------------------------
function badge(){
  if(!st.pass) return;
  const b=E('div','sh-badge',ic('crown',17,2.4)); b.setAttribute('aria-label','Exotic Pass badge'); b.setAttribute('role','img');
  b.style.cssText='left:89.5px;top:123.4px'; api.stage.appendChild(b);
}
window.HuntShop={
  install(a){ api=a; UI=HuntEvent.ui; addIcons(); return {gem:gemView}; },
  renderShop, attach, badge,
  state:()=>st, store:ShopStore, GEMS, MAX_PRICE, PACKS,
  reload(){ st=ShopStore.load(); applyBg(); }
};
})();
