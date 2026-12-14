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
const LUT=new Array(256);
for(let L=0;L<256;L++){
  let k=1; while(k<RAMP.length-1&&L>RAMP[k][0])k++;
  const a=RAMP[k-1],b=RAMP[k],t=Math.max(0,Math.min(1,(L-a[0])/(b[0]-a[0])));
  LUT[L]=[0,1,2].map(i=>a[1][i]+(b[1][i]-a[1][i])*t);
}
const BLUE=[17,79,147];
function recolor(ctx,w,h){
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
        try{ recolor(ctx,px,px); }catch(e){}   // if the browser refuses pixel access the plain tile still shows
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
  const map=L.map(box,{zoomControl:false,attributionControl:false,minZoom:10,maxZoom:18,zoomSnap:1,zoomAnimation:true,
    worldCopyJump:false,bounceAtZoomLimits:false,keyboard:false,boxZoom:false});
  window.__huntMap=map;
  const sv=saved[kind];
  let centre=(geo.pos||FALLBACK), moved=!!sv, userPos=centre;
  map.setView(sv?sv.c:centre, sv?sv.z:START_ZOOM, {animate:false});
  const T=themedLayer();
  new T('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,maxNativeZoom:19,tileSize:256,detectRetina:false,crossOrigin:'anonymous',
    keepBuffer:3,updateWhenIdle:false,updateWhenZooming:false,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);
  L.control.attribution({prefix:false,position:'bottomright'}).addTo(map);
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
    map.remove(); box.remove();
  }};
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
window.HuntMap={create,base,geo:()=>geo};
})();
