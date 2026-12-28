export const CATEGORIES = {
  capital: {label:"Capital",icon:"fa-crown",color:"#d9b96e"},
  city: {label:"Cidade",icon:"fa-city",color:"#d9dce5"},
  village: {label:"Vila",icon:"fa-house-chimney",color:"#8dbf84"},
  refuge: {label:"Refúgio",icon:"fa-campground",color:"#83c4b8"},
  ruin: {label:"Ruína",icon:"fa-landmark",color:"#b7aca0"},
  dungeon: {label:"Masmorra",icon:"fa-dungeon",color:"#d17c77"},
  danger: {label:"Perigo",icon:"fa-skull-crossbones",color:"#de6c6c"},
  quest: {label:"Missão",icon:"fa-scroll",color:"#e2bb74"},
  mystery: {label:"Mistério",icon:"fa-question",color:"#aa94df"},
  landmark: {label:"Ponto de interesse",icon:"fa-location-dot",color:"#87b0df"},
  route: {label:"Travessia / rota",icon:"fa-bridge",color:"#90bdc4"},
  shop: {label:"Comércio",icon:"fa-store",color:"#cf9f7c"}
};
export const NATIVE_DEFAULTS={capital:"Castle",city:"City",village:"Village",refuge:"House",ruin:"Ruins",dungeon:"Cave",danger:"Skull",quest:"Book",mystery:"Obelisk",landmark:"Statue",route:"Bridge",shop:"Hanging Sign"};
export const NATIVE_NAMES={Anchor:"Âncora",Barrel:"Barril",Book:"Livro",Bridge:"Ponte",Castle:"Castelo",Cave:"Caverna",Chest:"Baú",City:"Cidade",Coins:"Moedas",Fire:"Fogueira","Hanging Sign":"Placa",House:"Casa",Mountain:"Montanha","Oak Tree":"Árvore",Obelisk:"Obelisco",Pawprint:"Pegada",Ruins:"Ruínas",Skull:"Caveira",Statue:"Estátua",Sword:"Espada",Tankard:"Caneca",Temple:"Templo",Tower:"Torre",Trap:"Armadilha",Village:"Vila",Waterfall:"Cachoeira",Windmill:"Moinho"};
export const PALETTE=["#d9b96e","#e6e8ef","#8dbf84","#83c4b8","#b7aca0","#de6c6c","#aa94df","#87b0df","#cf9f7c","#e6a7c5"];
export function nativeIconKey(pin,icons){
  return Object.hasOwn(icons,pin.iconKey)?pin.iconKey:Object.hasOwn(icons,NATIVE_DEFAULTS[pin.category])?NATIVE_DEFAULTS[pin.category]:Object.keys(icons)[0]||"";
}
export function projectPoint(p,origin,xAxis,yAxis){
  return {x:origin.x+p.x*(xAxis.x-origin.x)+p.y*(yAxis.x-origin.x),y:origin.y+p.x*(xAxis.y-origin.y)+p.y*(yAxis.y-origin.y)};
}
export const hasPublicNotes=pin=>!isBlank(pin.description)||!!pin.reveals?.length||!!safeImageUrl(pin.image);
/** The GM can open and edit every pin, drafts included. Players open published pins that have something to read. */
export function pinClickPermissions(pin,isGM,isPlacing=false,hasJournal=false){
  return {view:!isPlacing&&(!!isGM||(pin.published===true&&(hasPublicNotes(pin)||!!hasJournal))),edit:!isPlacing&&!!isGM};
}
export function placementPoint(point,mode,grid){
  if(mode==="center"&&grid&&!grid.isGridless&&typeof grid.getCenterPoint==="function"){
    const center=grid.getCenterPoint(point);
    if(Number.isFinite(center?.x)&&Number.isFinite(center?.y))return {x:center.x,y:center.y};
  }
  return {x:point.x,y:point.y};
}
const bounded=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback;
const clean=(v,n)=>String(v??"").trim().slice(0,n);
export const TEXT_LIMIT=100000;
export const isHtml=text=>/^\s*<(p|h[1-6]|ul|ol|table|blockquote|pre|hr|div|section|figure|img|details|aside|article|span|strong|em|a)\b[^>]*>/i.test(String(text??""));
export const isBlank=text=>{
  const s=String(text??"");
  return !(isHtml(s)?s.replace(/<(img|table|hr|video|audio)\b/gi,"x<$1").replace(/<[^>]*>|&nbsp;/g,""):s).trim();
};
const rich=v=>isBlank(v)?"":clean(v,TEXT_LIMIT);
const uniqueById=(list,map)=>{
  const result=new Map();
  for(const raw of Array.isArray(list)?list:[]){
    const item=raw&&typeof raw==="object"?map(raw):null;
    if(item?.id&&item.text&&!result.has(item.id))result.set(item.id,item);
  }
  return [...result.values()];
};
// Secrets (text and GM condition) stay in the GM's browser. Only reveals, without
// the condition, travel with the pin: scene flags reach every connected client.
export const normalizeSecrets=list=>uniqueById(list,s=>({id:clean(s.id,80),condition:clean(s.condition,160),text:rich(s.text)}));
export const normalizeReveals=list=>uniqueById(list,s=>({id:clean(s.id,80),text:rich(s.text)}));
export function mergeSecrets(local,reveals){
  const open=new Map(normalizeReveals(reveals).map(r=>[r.id,r]));
  const result=normalizeSecrets(local).map(s=>({...s,text:open.get(s.id)?.text??s.text,revealed:open.has(s.id)}));
  for(const r of open.values())if(!result.some(s=>s.id===r.id))result.push({id:r.id,condition:"",text:r.text,revealed:true});
  return result;
}
export function toggleReveal(secrets,id){
  return normalizeReveals(secrets.filter(s=>s.id===id?!s.revealed:s.revealed));
}
export function mergeSecretBackup(existing,backup){
  const records=backup?.secrets;
  if(records===undefined)return existing;
  const plain=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
  if(!plain(records))throw Error("Invalid secret backup");
  const merged={...existing};
  for(const [key,pins] of Object.entries(records)){
    if(!/^[a-z0-9_-]+:[a-z0-9_-]+$/i.test(key)||!plain(pins))throw Error("Invalid secret collection");
    const scene=new Map(Object.entries(merged[key]??{}));
    for(const [pinId,list] of Object.entries(pins)){
      if(!Array.isArray(list))throw Error("Invalid secret list");
      scene.set(pinId,normalizeSecrets([...(scene.get(pinId)??[]),...list]));
    }
    merged[key]=Object.fromEntries(scene);
  }
  return merged;
}
export function normalizePin(raw={}){
  const category=Object.hasOwn(CATEGORIES,raw.category)?raw.category:"landmark";
  return {
    id:clean(raw.id,80),name:clean(raw.name,120)||CATEGORIES[category].label,category,
    x:bounded(raw.x,-1000000,1000000,0),y:bounded(raw.y,-1000000,1000000,0),
    color:/^#[0-9a-f]{6}$/i.test(raw.color??"")?raw.color:CATEGORIES[category].color,
    description:rich(raw.description),image:clean(raw.image,500),iconKey:clean(raw.iconKey,80),
    size:Math.round(bounded(raw.size,18,72,32)),label:raw.label!==false,
    // marker: icon on the map. main: the pin that shares image, text and visibility with its hex.
    marker:raw.marker!==false,main:raw.main===true,
    reveals:normalizeReveals(raw.reveals),journal:clean(raw.journal,80)
  };
}
export function replacePin(pins,pin){const next=normalizePin(pin);return [...pins.filter(p=>p.id!==next.id),next];}
export function removePin(pins,id){return pins.filter(p=>p.id!==id);}
export function visiblePins(published,drafts,isGM,show=true){
  if(!show)return [];
  const result=published.map(p=>({...normalizePin(p),published:true}));
  if(isGM)result.push(...drafts.filter(p=>!published.some(q=>q.id===p.id)).map(p=>({...normalizePin(p),published:false})));
  return result;
}

export function safeImageUrl(value){
  const url=String(value??"").trim();
  if(!url||/[\\\x00-\x1f\x7f]/.test(url)||url.startsWith("//"))return "";
  if(!/^[a-z][a-z0-9+.-]*:/i.test(url))return url;
  if(!/^https?:\/\//i.test(url))return "";
  try{return new URL(url).hostname?url:"";}catch{return "";}
}

export function scenePinsChanged(changes,id){
  if(!changes)return false;
  const flags=changes.flags;
  return flags===null||Object.hasOwn(flags??{},"-="+id)
    ||["pins","-=pins","playerMap","-=playerMap"].some(key=>Object.hasOwn(flags?.[id]??{},key))
    ||(Object.hasOwn(flags??{},id)&&flags[id]===null)
    ||["flags."+id,"flags.-="+id,"flags."+id+".pins","flags."+id+".-=pins","flags."+id+".playerMap"].some(key=>Object.hasOwn(changes,key));
}

/** Accepts this module's backups and the ones exported by Map Pins. */
export function mergeDraftBackup(existing,backup,id){
  const records=backup?.drafts;
  if(![id,"arkhron-hex-atlas","arkhron-map-pins"].includes(backup?.module)||!records||typeof records!=="object"||Array.isArray(records))throw Error("Invalid draft backup");
  const merged={...existing};
  for(const [key,list] of Object.entries(records)){
    if(!/^[a-z0-9_-]+:[a-z0-9_-]+$/i.test(key)||!Array.isArray(list))throw Error("Invalid draft collection");
    const pins=new Map((merged[key]??[]).map(pin=>[pin.id,pin]));
    for(const raw of list){
      if(!raw||typeof raw!=="object"||Array.isArray(raw)||typeof raw.id!=="string"||!raw.id.trim()
        ||!Number.isFinite(raw.x)||!Number.isFinite(raw.y))throw Error("Invalid draft pin");
      const pin=normalizePin(raw);
      if(!pins.has(pin.id))pins.set(pin.id,pin);
    }
    merged[key]=[...pins.values()];
  }
  return merged;
}

const IMAGE_FILE=/\.(apng|avif|bmp|gif|jpe?g|png|svg|tiff?|webp)(\?.*)?$/i;
/** Journal pages for a pin. Built only from public data, so conditions and hidden secrets cannot leak. */
export function journalPages(pin,{description,image,discovery,toHtml=text=>text}){
  const page=(role,sort,name,data)=>({name,sort,flags:{"arkhron-hexes-horizons":{role}},...data});
  const text=content=>({type:"text",text:{content:toHtml(content),format:1}});
  const pages=[page("description",200000,description,text(pin.description))];
  const src=safeImageUrl(pin.image);
  if(src&&IMAGE_FILE.test(src))pages.unshift(page("image",100000,image,{type:"image",src}));
  normalizeReveals(pin.reveals).forEach((r,i)=>pages.push(page("secret:"+r.id,300000+i*1000,discovery+" "+(i+1),text(r.text))));
  return pages;
}
/**
 * Scale of a marker on the scene. "map": fixed size on the map, so zooming out shrinks it with everything else.
 * "screen": same size on the screen at any zoom, which makes it cover more of the map when zoomed out.
 * On a hex grid the default pin takes half a hex. Elsewhere big maps with a tiny grid get a larger unit, or pins would vanish.
 */
export function markerScale({mode,zoom,percent=100,grid,hexagonal,width,height}){
  const size=percent/100;
  if(mode==="screen")return size/(zoom||1);
  const unit=hexagonal?grid:Math.max(grid,Math.min(Math.max(width,height)/40,grid*3));
  return unit/64*size;
}
/** Whether players get the scene image in the Atlas. Without a choice, only where there is no vision or exploration to spoil. */
export const playersSeeMap=({choice,tokenVision,explorer})=>typeof choice==="boolean"?choice:tokenVision===false&&!explorer;
/** Position of a pin inside the scene rectangle, in percent. */
export function mapPosition(pin,rect){
  const part=(v,start,size)=>size>0?Math.min(100,Math.max(0,(v-start)/size*100)):50;
  return {left:part(pin.x,rect.x,rect.width),top:part(pin.y,rect.y,rect.height)};
}
