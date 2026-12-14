// Live OpenStreetMap (Leaflet) for the Hunt and Explore map screens.
// The torn-paper frame stays a picture; the map shows through its hole.
(function(){
'use strict';
const CFG=window.MAPCFG, FALLBACK=[40.9226,-74.3432];   // Towaco, NJ
const GOLD='#C9A15A', START_ZOOM=14;
const geo={state:'idle',pos:null,listeners:[]};
function askGeo(){
  if(geo.state!=='idle')return;
  geo.state='pending';
  const done=(ok,p)=>{geo.state=ok?'ok':'fail';geo.pos=ok?[p.coords.latitude,p.coords.longitude]:null;geo.listeners.slice().forEach(f=>f());};
  if(!navigator.geolocation){done(false);return;}
  try{ navigator.geolocation.getCurrentPosition(p=>done(true,p),()=>done(false),{enableHighAccuracy:false,timeout:8000,maximumAge:300000}); }
  catch(e){done(false);}
}
// ---- tiles: OSM tiles re-coloured to blue water + tan land ----
const WATER=[170,211,223];
const RAMP=[[0,[92,70,44]],[100,[135,108,70]],[170,[198,174,134]],[195,[216,198,160]],[215,[226,207,170]],[239,[240,219,183]],[248,[247,232,203]],[255,[255,247,228]]];
function mkLUT(ramp){
  const lut=new Array(256);
  for(let L=0;L<256;L++){
    let k=1; while(k<ramp.length-1&&L>ramp[k][0])k++;
    const a=ramp[k-1],b=ramp[k],t=Math.max(0,Math.min(1,(L-a[0])/(b[0]-a[0])));
    lut[L]=[0,1,2].map(i=>a[1][i]+(b[1][i]-a[1][i])*t);
  }
  return lut;
}
const LUT=mkLUT(RAMP), BLUE=[17,79,147];
// Parchment: aged paper land, brown ink lines, darker tea-stained seas
const PARCH={lut:mkLUT([[0,[64,42,22]],[90,[112,80,46]],[160,[176,148,104]],[195,[205,182,138]],[220,[222,202,158]],[240,[234,218,180]],[255,[242,230,200]]]),water:[186,166,122]};
const PAL={blue:{lut:LUT,water:BLUE},parch:PARCH};
function recolor(ctx,w,h,pal){
  pal=pal||PAL.blue; const LUT=pal.lut, BLUE=pal.water;
  const im=ctx.getImageData(0,0,w,h), d=im.data;
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2];
    const L=(0.299*r+0.587*g+0.114*b)|0, c=LUT[L];
    const dw=Math.abs(r-WATER[0])+Math.abs(g-WATER[1])+Math.abs(b-WATER[2]);
    const wt=dw<20?1:dw<60?(60-dw)/40:0;
    d[i]  =c[0]+(BLUE[0]-c[0])*wt;
    d[i+1]=c[1]+(BLUE[1]-c[1])*wt;
    d[i+2]=c[2]+(BLUE[2]-c[2])*wt;
  }
  ctx.putImageData(im,0,0);
}
let Themed=null;
function themedLayer(){
  if(Themed)return Themed;
  Themed=L.TileLayer.extend({
    createTile(coords,done){
      const s=this.getTileSize(), cv=document.createElement('canvas');
      const px=Math.round(s.x*(window.devicePixelRatio>1?2:1));      // crisp on retina screens
      cv.width=px; cv.height=px; cv.className='leaflet-tile';
      const img=new Image(); img.crossOrigin='anonymous'; img.decoding='async';
      img.onload=()=>{
        const ctx=cv.getContext('2d',{willReadFrequently:true}); ctx.imageSmoothingQuality='high'; ctx.drawImage(img,0,0,px,px);
        try{ recolor(ctx,px,px,PAL[this.options.pal||'blue']); }catch(e){}   // if the browser refuses pixel access the plain tile still shows
        done(null,cv);
      };
      img.onerror=()=>done(null,cv);
      img.src=this.getTileUrl(coords);
      return cv;
    }
  });
  return Themed;
}
const saved={};
function create(kind,stage,go){
  const F=CFG.frame, box=document.createElement('div');
  box.className='livemap'; box.dataset.kind=kind;
  box.style.cssText='left:'+F.x+'px;top:'+F.y+'px;width:'+F.w+'px;height:'+F.h+'px;clip-path:polygon('+F.clip.map(p=>p[0]+'px '+p[1]+'px').join(',')+')';
  stage.appendChild(box);
  if(!window.L){ return {destroy(){box.remove();}}; }
  askGeo();
  const cx=F.x+F.w/2, cy=F.y+F.h/2;            // screen centre of the map area
  const map=L.map(box,{zoomControl:false,attributionControl:false,minZoom:US.minZoom,maxZoom:18,zoomSnap:0.5,zoomDelta:1,zoomAnimation:true,
    worldCopyJump:false,bounceAtZoomLimits:false,keyboard:false,boxZoom:false,maxBounds:US.bounds,maxBoundsViscosity:1});
  window.__huntMap=map;
  const sv=saved[kind];
  let centre=(geo.pos||FALLBACK), moved=!!sv, userPos=centre;
  map.setView(sv?sv.c:centre, sv?sv.z:START_ZOOM, {animate:false});
  L.control.attribution({prefix:false,position:'bottomright'}).addTo(map);
  const looks=mountLooks(map,box,stage);
  // "you are here"
  const me=L.marker(userPos,{icon:L.divIcon({className:'you-here',html:'<i></i>',iconSize:[22,22],iconAnchor:[11,11]}),interactive:false,keyboard:false,zIndexOffset:-500}).addTo(map);
  // sample hunt / pin markers, laid out around the centre exactly where the drawn ones were (about 0.3 - 2 km away)
  const items=CFG[kind].map(m=>{
    const icon=L.divIcon({className:'hunt-pin',iconSize:[m.w,m.h],iconAnchor:[m.ax,m.ay],
      html:'<button type="button" class="pinbtn" aria-label="'+m.label+'" style="width:'+m.w+'px;height:'+m.h+'px"><img src="img/'+m.name+'.webp" alt="" draggable="false"></button>'});
    const mk=L.marker([0,0],{icon,riseOnHover:false,keyboard:false});
    mk.on('click',()=>go(m.go));
    mk.addTo(map); return {m,mk};
  });
  function layoutItems(){
    const o=map.project(userPos,START_ZOOM);
    items.forEach(({m,mk})=>mk.setLatLng(map.unproject(o.add([m.c[0]-cx,m.c[1]-cy]),START_ZOOM)));
  }
  layoutItems();
  function applyGeo(){
    if(!geo.pos)return;
    userPos=geo.pos; me.setLatLng(userPos); layoutItems();
    if(!moved) map.setView(userPos,START_ZOOM,{animate:false});
  }
  if(geo.state==='ok') applyGeo();
  geo.listeners.push(applyGeo);
  const mark=()=>{moved=true;};
  map.on('dragstart zoomstart',mark);
  map.on('moveend',()=>{ if(moved) saved[kind]={c:map.getCenter(),z:map.getZoom()}; });
  // shop: equipped character replaces the dot, skateboard switch, exotic gem pins
  const extra=window.HuntShop?HuntShop.attach({map,me,kind,go,stage,moved:()=>moved}):null;
  return {map,destroy(){
    const i=geo.listeners.indexOf(applyGeo); if(i>=0)geo.listeners.splice(i,1);
    if(extra) extra.destroy();
    looks.destroy();
    map.remove(); box.remove();
  }};
}
// ---------------------------------------------------------------------------
// US-wide zoom, three map looks, white state borders, parchment decorations
// ---------------------------------------------------------------------------
const US={minZoom:2,bounds:L.latLngBounds([[4,-192],[76,-48]])};   // contiguous US + Alaska (incl. Aleutians) + Hawaii
const OSM_ATTR='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const ESRI_ATTR='Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';
const LOOKS=[{id:'satellite',name:'Satellite',icon:'globe'},{id:'bluetan',name:'Blue & Tan',icon:'map'},{id:'parchment',name:'Parchment',icon:'scroll'}];
const LOOK_KEY='hunt.mapLook';
function getLook(){ const v=localStorage[LOOK_KEY]; return LOOKS.some(l=>l.id===v)?v:'satellite'; }
let bordersData=null, bordersP=null;
function loadBorders(){ if(bordersData)return Promise.resolve(bordersData); if(!bordersP) bordersP=fetch('us-states-borders.geojson').then(r=>r.json()).then(d=>bordersData=d).catch(()=>null); return bordersP; }
// decorations: [kind, lat, lng, size at zoom 3 (px), flip]
const DECOR=[
  ['compass',29.5,-59,64],['ship',37.5,-67.5,46],['seamonster',31.5,-73,52],['kraken',41,-57,44],['storm',33,-77,38],
  ['ship',38,-131,46,1],['kraken',29.5,-124.5,48],['seamonster',45.5,-133,46,1],['ship',23.5,-151,36,1],['seamonster',17.5,-161,36],
  ['seamonster',25.6,-91,44,0,3],['ship',24.2,-84.2,32,0,3],
  ['kraken',55.5,-144,40],['storm',57.5,-172,40],['dragon',66.5,-153,50,1],['mountains',63.2,-149.5,70,0,3],
  ['mountains',44.2,-111,96,0,3],['mountains',39,-106.2,90,0,3],['mountains',48.3,-114.5,70,0,3],['mountains',38,-119.6,56,0,3],['mountains',46.5,-121.6,46,0,3],
  ['mountains',37.2,-81.2,84,0,3],['mountains',41.3,-77,60,0,3],
  ['dragon',39.6,-116.2,56,1,3],['dragon',44.2,-101.5,44,0,3],['storm',36.2,-98.2,52,0,3],['storm',45.4,-84.6,42,0,3]
];
const DECOR_MAX_ZOOM=8; // [kind,lat,lng,basePx,flip,minZoom] - land art waits for z3 so the small US view stays clean
function decoSize(base,z){ return Math.round(base*Math.pow(2,(z-3)*0.62)); }
function mountLooks(map,box,stage){
  ['borders','decor'].forEach((n,i)=>{ const p=map.createPane(n); p.style.zIndex=String(350+i*40); p.style.pointerEvents='none'; });
  let base=[], decor=null, look=null, borders=null;
  const T=themedLayer();
  const osm=pal=>new T('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{pal,maxZoom:18,maxNativeZoom:19,tileSize:256,detectRetina:false,crossOrigin:'anonymous',
    keepBuffer:3,updateWhenIdle:false,updateWhenZooming:false,attribution:OSM_ATTR});
  function build(id){
    if(id==='satellite'){
      const o={maxZoom:18,maxNativeZoom:19,keepBuffer:3,updateWhenZooming:false};
      return [L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',Object.assign({attribution:ESRI_ATTR},o)),
              L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',Object.assign({opacity:0.75},o)),
              L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',o)];
    }
    return [osm(id==='parchment'?'parch':'blue')];
  }
  function sizeDecor(){
    if(!decor)return; const z=map.getZoom(), show=z<DECOR_MAX_ZOOM;
    decor.forEach(d=>{
      if(!show||z<d.minZ){ if(map.hasLayer(d.mk)) map.removeLayer(d.mk); return; }
      const w=decoSize(d.base,z), h=Math.round(w*d.ar), ay=d.kind==='mountains'?h:h/2;
      d.mk.setIcon(L.divIcon({className:'deco deco-'+d.kind,iconSize:[w,h],iconAnchor:[w/2,ay],
        html:'<img src="img/deco/'+d.kind+'.webp" alt="" draggable="false"'+(d.flip?' style="transform:scaleX(-1)"':'')+'>'}));
      if(!map.hasLayer(d.mk)) d.mk.addTo(map);
    });
  }
  const AR={compass:420/405,ship:364/420,seamonster:335/420,kraken:291/420,storm:348/420,dragon:314/420,mountains:76/420};
  function set(id){
    look=id; base.forEach(l=>map.removeLayer(l)); base=build(id); base.forEach(l=>l.addTo(map));
    box.dataset.look=id;
    if(decor){ decor.forEach(d=>map.removeLayer(d.mk)); decor=null; }
    if(id==='parchment'){
      decor=DECOR.map(([kind,lat,lng,b,flip,minZ])=>({kind,base:b,flip,minZ:minZ||0,ar:AR[kind],mk:L.marker([lat,lng],{pane:'decor',interactive:false,keyboard:false,icon:L.divIcon({className:'deco'})})}));
      sizeDecor();
    }
    if(chooser) chooser.render();
  }
  map.on('zoomend',sizeDecor);
  let dead=false;
  loadBorders().then(d=>{ if(!d||dead)return;
    const r=L.svg({pane:'borders',padding:0.3});
    borders=L.layerGroup([
      L.geoJSON(d,{renderer:r,interactive:false,style:{color:'#3B2412',weight:3.2,opacity:0.28,lineJoin:'round'}}),
      L.geoJSON(d,{renderer:r,interactive:false,style:{color:'#FFFFFF',weight:1.6,opacity:0.95,lineJoin:'round',className:'state-border'}})
    ]).addTo(map);
  });
  // chooser: bottom-right of the map (the skateboard switch is bottom-left)
  let chooser=null;
  if(window.HuntEvent&&HuntEvent.ui){
    const UI=HuntEvent.ui, ic=HuntEvent.icon, IC=HuntEvent.IC;
    Object.assign(IC,{
      layers:'<path d="m12 2.5 9.5 5-9.5 5-9.5-5Z"/><path d="m2.5 12 9.5 5 9.5-5"/><path d="m2.5 16.5 9.5 5 9.5-5"/>',
      globe:'<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.8 3.9 6 3.9 9.5s-1.3 6.7-3.9 9.5c-2.6-2.8-3.9-6-3.9-9.5s1.3-6.7 3.9-9.5Z"/>',
      map:'<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5Z"/><path d="M9 4v13.5M15 6.5V20"/>',
      scroll:'<path d="M6 4h11a3 3 0 0 1 0 6h-1v8a3 3 0 0 1-3 3H6a3 3 0 0 1 0-6h1V7a3 3 0 0 0-3-3"/><path d="M7 15h6a3 3 0 0 1 0 6"/><path d="M10 8h4M10 11.5h3"/>'
    });
    let panel=null;
    const close=()=>{ if(panel){ panel.forEach(e=>e.remove()); panel=null; } };
    const btnC=UI.tp(309,588,58,58,{button:true,center:true,seed:6262,cls:'look-btn',label:'Map look',onClick:e=>{ e.stopPropagation(); if(panel){close();return;} open(); }});
    btnC.innerHTML=ic('layers',30,2.1);
    const btnEl=btnC.parentNode;
    function open(){
      panel=[];
      const back=document.createElement('div'); back.className='look-dim'; back.addEventListener('click',close); stage.appendChild(back); panel.push(back);
      LOOKS.forEach((l,i)=>{
        const y=588-62*(LOOKS.length-i);
        const c=UI.tp(213,y,154,56,{button:true,seed:6300+i,variant:l.id===look?'gold':'tan',cls:'look-opt',label:l.name+(l.id===look?' (current)':''),
          onClick:()=>{ localStorage[LOOK_KEY]=l.id; close(); set(l.id); }});
        c.innerHTML=ic(l.icon,22,2.1)+'<span class="tp-t" style="font-size:17px">'+l.name+'</span>';
        c.parentNode.dataset.look=l.id; panel.push(c.parentNode);
      });
    }
    chooser={el:btnEl,render(){ btnEl.setAttribute('aria-label','Map look: '+(LOOKS.find(l=>l.id===look)||{}).name); }, close};
  }
  set(getLook());
  window.__huntLook={get look(){return look;},set};
  return {destroy(){ dead=true; if(chooser){ chooser.close(); chooser.el.remove(); } map.off('zoomend',sizeDecor); }, get look(){return look;}};
}
// plain themed map (used by Event mode)
function base(el,center,zoom){
  const map=L.map(el,{zoomControl:false,attributionControl:false,minZoom:10,maxZoom:18,bounceAtZoomLimits:false,keyboard:false,boxZoom:false});
  map.setView(center||FALLBACK,zoom||15,{animate:false});
  const T=themedLayer();
  new T('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,maxNativeZoom:19,tileSize:256,crossOrigin:'anonymous',keepBuffer:3,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);
  L.control.attribution({prefix:false,position:'bottomright'}).addTo(map);
  return map;
}
window.HuntMap={create,base,geo:()=>geo,US,LOOKS,DECOR};
})();
