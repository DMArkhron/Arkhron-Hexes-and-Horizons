/** Pins: dados, editor, janela de anotações, marcadores no mapa e Atlas. Vem do Arkhron - Map Pins 0.5.0. */
import {drawBadge,drawLabelBox,drawCrosshair,makeText} from "./pin-draw.mjs";
import {CATEGORIES,NATIVE_NAMES,PALETTE,nativeIconKey,normalizePin,replacePin,removePin,visiblePins,placementPoint,safeImageUrl,scenePinsChanged,mergeDraftBackup,pinClickPermissions,hasPublicNotes,normalizeSecrets,normalizeReveals,mergeSecrets,toggleReveal,mergeSecretBackup,isBlank,mapPosition,markerScale,playersSeeMap,TEXT_LIMIT} from "./pin-model.mjs";
import {toHtml,excerpt,enrich} from "./rich.mjs";
import {getJournal,managedJournal,isManaged,ownJournal,syncJournal} from "./journal.mjs";
import {translate} from "./pin-i18n.mjs";
import {moduleLanguage} from "./language.mjs";
import {atlas as hexes} from "./atlas.mjs";
import {offsetOf} from "./hexmath.mjs";
import {hexPane,listenPane,readPane} from "./forms.mjs";
import {filePins,hexOf,mergeContent,pinsByHex} from "./link.mjs";
import {cleanDetail} from "./model.mjs";
const ID="arkhron-hexes-horizons";
const tr=key=>translate(key,moduleLanguage());
const {ApplicationV2,HandlebarsApplicationMixin,DialogV2}=foundry.applications.api;
class Base extends HandlebarsApplicationMixin(ApplicationV2){
  // The module windows are always dark, whatever the interface theme.
  _onRender(context,options){super._onRender(context,options);this.element.classList.remove("theme-light");this.element.classList.add("themed","theme-dark");}
}
const template=name=>"modules/"+ID+"/templates/"+name+".hbs";
const renderTemplate=(name,context)=>foundry.applications.handlebars.renderTemplate(template(name),context);
const gm=()=>game.user?.isGM;
const current=()=>globalThis.canvas?.scene;
const setting=k=>game.settings.get(ID,k);
const keyFor=scene=>game.world.id+":"+scene.id;
const publicPins=scene=>scene?.getFlag(ID,"pins")??[];
const drafts=scene=>gm()&&scene?(setting("drafts")?.[keyFor(scene)]??[]):[];
export const allPins=scene=>visiblePins(publicPins(scene),drafts(scene),gm(),true);
export const findPin=(scene,id)=>allPins(scene).find(p=>p.id===id);
const secretsOf=(scene,pin)=>gm()&&scene&&pin?.id?mergeSecrets(setting("secrets")?.[keyFor(scene)]?.[pin.id],pin.reveals):[];
const views=new Set();
let overlay,manager,notes=null,armed=null,activePopup=null,pinLayer=null,scaleTicker=null,lastScale=0,placementPreview=null,byHex=null;
const markers=new Map();
const doubleClickMs=350;
let lastClick=null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const icon=className=>make("i","fa-solid "+className);
const nativeIcons=()=>globalThis.CONFIG?.JournalEntry?.noteIcons??{};
const nativePath=pin=>nativeIcons()[nativeIconKey(pin,nativeIcons())]??"";
function pinIcon(pin){const img=make("img","ahp-native-icon");img.src=nativePath(pin);img.alt="";img.draggable=false;return img;}
export function refresh(){byHex=null;buildOverlay();if(manager?.rendered)manager.render();for(const view of views)view.sync();hexes.refresh();}
/** Pins this user can see in a hex of the open scene, the main one first. */
export function pinsAt(key){
  byHex??=pinsByHex(current()?allPins(current()):[],globalThis.canvas?.grid);
  return byHex.get(key)??[];
}
/** Painted hex behind a pin when the pin is (or can be) its main one, else null. */
function hexBehind(scene,pin){
  if(!hexes.active||scene?.id!==current()?.id)return null;
  const key=hexOf(pin,canvas.grid),zone=key&&hexes.map.zones[hexes.map.hexes[key]];
  if(!zone)return null;
  const main=pinsAt(key)[0];
  return !main||main.id===pin.id?{key,zone,detail:hexes.map.details[key]??null}:null;
}
const hexLabel=key=>"Hex "+key.replace("_",".");
/** One eye for both: publishing or hiding the main pin does the same to the hex details. */
export async function setVisibility(scene,pin,published){
  const hex=hexBehind(scene,pin);
  await savePin(scene,pin,published,pin.published);
  if(hex?.detail&&hex.detail.revealed!==published)await hexes.change(map=>{map.details[hex.key]={...map.details[hex.key],revealed:published};});
}
/** Adds pins from the old modules or from a file. Never replaces a pin that is already in the scene. */
export async function addPins(scene,entries){
  const known=new Set(allPins(scene).map(p=>p.id)),fresh=entries.filter(e=>!known.has(e.pin.id));
  if(!fresh.length)return 0;
  const secrets=foundry.utils.deepClone(setting("secrets")??{}),key=keyFor(scene);
  for(const e of fresh)if(e.secrets.length)(secrets[key]??={})[e.pin.id]=e.secrets;
  await game.settings.set(ID,"secrets",secrets);
  const list=published=>fresh.filter(e=>e.published===published).map(e=>normalizePin(e.pin));
  if(list(false).length)await writeDrafts(scene,[...drafts(scene),...list(false)]);
  if(list(true).length)await scene.setFlag(ID,"pins",[...publicPins(scene),...list(true)]);
  return fresh.length;
}
/** Pins and secrets of the scene, for the exported file. */
export function exportPins(scene){
  const pins=allPins(scene),secrets={};
  for(const pin of pins){const list=normalizeSecrets(secretsOf(scene,pin));if(list.length)secrets[pin.id]=list;}
  return {pins,secrets};
}
export const importPins=(scene,raw)=>addPins(scene,filePins(raw));
async function writeDrafts(scene,list){const all=foundry.utils.deepClone(setting("drafts")??{});all[keyFor(scene)]=list;await game.settings.set(ID,"drafts",all);}
async function writeSecrets(scene,pinId,list){
  const all=foundry.utils.deepClone(setting("secrets")??{}),key=keyFor(scene),clean=normalizeSecrets(list);
  all[key]??={};
  if(clean.length)all[key][pinId]=clean;else delete all[key][pinId];
  await game.settings.set(ID,"secrets",all);
}
async function toggleSecret(scene,pinId,secretId){
  const pin=findPin(scene,pinId);if(!gm()||!pin)return;
  const secrets=secretsOf(scene,pin);
  // Keep a local copy first: hiding removes the text from the scene.
  await writeSecrets(scene,pinId,secrets);
  await savePin(scene,{...pin,reveals:toggleReveal(secrets,secretId)},pin.published,pin.published);
}
const journalLabels=()=>({description:tr("Descrição"),image:tr("Imagem"),discovery:tr("Descoberta"),toHtml});
async function writeJournal(scene,pin){
  try{return (await syncJournal(scene,pin,journalLabels()))?.id??"";}
  catch(error){console.error(ID,error);ui.notifications.error(tr("Não foi possível atualizar o diário do pin."));return "";}
}
async function createJournal(scene,pinId){
  const pin=findPin(scene,pinId);if(!gm()||!pin)return;
  const journal=await writeJournal(scene,pin);
  if(journal)await savePin(scene,{...pin,journal},pin.published,pin.published);
}
function openJournal(pin){getJournal(pin)?.sheet?.render({force:true});}
function openImage(src,title){
  const Popout=foundry.applications.apps.ImagePopout;
  new (Popout.implementation??Popout)({src,window:{title}}).render({force:true});
}
async function savePin(scene,pin,publish,wasPublished,mirror=true){
  if(!gm()||!scene)return;
  if(publish){
    await scene.setFlag(ID,"pins",replacePin(publicPins(scene),pin));
    if(drafts(scene).some(p=>p.id===pin.id))await writeDrafts(scene,removePin(drafts(scene),pin.id));
  }else{
    await writeDrafts(scene,replacePin(drafts(scene),pin));
    if(wasPublished)await scene.setFlag(ID,"pins",removePin(publicPins(scene),pin.id));
  }
  const saved=findPin(scene,pin.id);
  if(mirror&&saved&&ownJournal(scene,saved))await writeJournal(scene,saved);
  refresh();
}
/** Removes a pin with its secrets and its own journal. Asking first is up to the caller. */
async function dropPin(scene,p){
  if(p.published)await scene.setFlag(ID,"pins",removePin(publicPins(scene),p.id));
  else await writeDrafts(scene,removePin(drafts(scene),p.id));
  await writeSecrets(scene,p.id,[]);
  await managedJournal(scene,p.id)?.delete();
  refresh();
}
/** Whether a hex has anything of its own to clear: details, or the main pin that holds its image and text. */
export const hexHasContent=key=>!!hexes.map?.details[key]||!!pinsAt(key)[0];
/** Hexes whose main pin has no icon on the map: nothing else on the map tells the GM there is content. */
export function quietHexes(){
  pinsAt("");
  return [...byHex].filter(([,[main]])=>!main.marker).map(([key,[main]])=>({key,open:main.published}));
}
/** Shows or hides a hex to the players, together with its main pin. */
export async function toggleHex(key){
  const [main]=pinsAt(key),detail=hexes.map.details[key];
  if(main)return setVisibility(current(),main,!main.published);
  if(!detail){ui.notifications.info(tr("Este hexágono ainda não tem nada para mostrar."));return;}
  return hexes.change(map=>{map.details[key]={...detail,revealed:!detail.revealed};});
}
/** Empties a hex: details and main pin. The region and the extra pins stay. */
export async function clearHex(key){
  const scene=current();if(!gm()||!scene||!hexes.active)return false;
  const [main]=pinsAt(key),detail=hexes.map.details[key];
  if(!main&&!detail){ui.notifications.info(tr("Este hexágono não tem nada para limpar."));return false;}
  const lines=[tr("Apaga imagem, texto, terreno, marcas e tabelas próprias deste hexágono. A região pintada continua.")];
  if(main)lines.push(tr("O pin {name} também será excluído, com os segredos dele. Isso não dá para desfazer.").replace("{name}",main.name));
  if(main&&managedJournal(scene,main.id))lines.push(tr("O diário criado para este pin também será excluído."));
  if(!main)lines.push(tr("Dá para voltar atrás com Desfazer, no editor de fronteiras."));
  if(!await DialogV2.confirm({window:{title:tr("Limpar hexágono")+": "+hexLabel(key)},content:lines.map(l=>"<p>"+esc(l)+"</p>").join(""),rejectClose:false}))return false;
  if(main)await dropPin(scene,main);
  if(detail)await hexes.change(map=>{delete map.details[key];});
  hexes.refresh();return true;
}
async function deletePin(scene,p){
  if(!gm()||!scene||!p.id||!await DialogV2.confirm({window:{title:tr("Excluir pin?")},content:"<p>"+esc(tr("Excluir {name} do atlas? Esta ação remove o pin da cena.").replace("{name}",p.name))+(managedJournal(scene,p.id)?" "+esc(tr("O diário criado para este pin também será excluído.")):"")+"</p>"}))return false;
  await dropPin(scene,p);return true;
}
export async function editPin(scene,p){
  if(!gm()||!scene)return;
  new PinEditor(scene,p).render({force:true});
}
/** Opens the hex: its main pin, or the hex alone when it has none yet. */
export function editHex(key){
  const main=pinsAt(key)[0],{x,y}=canvas.grid.getCenterPoint(offsetOf(key));
  return editPin(current(),main??{x,y,marker:false,published:!!hexes.map?.details[key]?.revealed});
}
/** New pin in a hex: the first goes to the center and becomes the main one; the others stay where clicked. */
export function newPinAt(key,point){
  const [main]=pinsAt(key),center=canvas.grid.getCenterPoint(offsetOf(key));
  if(main&&!main.marker)return editPin(current(),{...main,marker:true});
  const {x,y}=main?point:center;
  return editPin(current(),{x,y,category:"village",published:!main&&!!hexes.map?.details[key]?.revealed});
}
class PinEditor extends Base{
  get title(){return this.hex?hexLabel(this.hex.key)+" · "+this.hex.zone.name:tr("Arkhron — Editar pin");}
  static DEFAULT_OPTIONS={window:{title:"Arkhron — Editar pin",resizable:true},position:{width:820,height:760},classes:["ahp-editor-app"]};
  static PARTS={main:{template:template("editor")}};
  constructor(scene,p){
    super();this.scene=scene;this.original=p;this.hex=hexBehind(scene,p);
    // What was written in the hex joins the pin, so there is one text and one image to edit.
    const merged=mergeContent(p.id?p:null,this.hex?.detail);
    this.extraSecret=merged.secret;
    this.pin=normalizePin({...p,...merged});this.pin.name=p.name??"";this.pin.iconKey=nativeIconKey(this.pin,nativeIcons());
  }
  /** Main pin of the same hex when this one is an extra. */
  get neighbor(){
    if(this.hex||this.scene.id!==current()?.id)return null;
    const key=hexOf(this.pin,canvas.grid),main=key&&pinsAt(key)[0];
    return main&&main.id!==this.original.id?main:null;
  }
  get fallbackName(){return this.hex&&!this.pin.marker?this.hex.zone.name+", "+hexLabel(this.hex.key):tr(CATEGORIES[this.pin.category].label);}
  async _prepareContext(){
    const p=this.pin,{hex}=this,detail=hex?.detail;
    return {p,existing:!!this.original.id,published:!!this.original.published,iconPath:nativePath(p),categories:Object.entries(CATEGORIES).map(([key,c])=>({key,...c,label:tr(c.label),selected:key===p.category,src:nativePath({category:key})})),icons:Object.entries(nativeIcons()).map(([key,src])=>({key,src,label:tr(NATIVE_NAMES[key]??key),selected:key===p.iconKey})),palette:PALETTE,...this.journalChoices(),
      hex:!!hex,canClear:!!hex&&hexHasContent(hex.key),hexPane:hex?hexPane(detail??{}):"",neighbor:this.neighbor?.name,fallbackName:this.fallbackName,contentFirst:!!this.original.id||!!hex,
      mismatch:!!detail&&!!this.original.published&&!detail.revealed};
  }
  journalChoices(){
    const linked=getJournal(this.pin),own=linked?!!ownJournal(this.scene,this.pin):this.pin.journal!=="none"&&setting("useJournal");
    const journals=(game.journal?.contents??[]).filter(e=>!isManaged(e)||(e===linked&&!own)).map(e=>({id:e.id,name:e.name,selected:!own&&e===linked})).sort((a,b)=>a.name.localeCompare(b.name));
    return {journals,ownJournal:own,noJournal:!own&&!linked};
  }
  _onRender(context,options){
    super._onRender(context,options);
    const el=this.element,f=el.querySelector("form"),preview=el.querySelector("[data-preview]"),category=f.elements.category,iconKey=f.elements.iconKey,color=f.elements.color;
    const refreshPreview=()=>{
      const p={category:category.value,iconKey:iconKey.value};
      preview.style.setProperty("--ahp-color",color.value);preview.style.setProperty("--ahp-size",f.elements.size.value+"px");
      const marker=!f.elements.marker||f.elements.marker.checked;
      preview.classList.toggle("ahp-no-marker",!marker);el.querySelector("[data-look]").hidden=!marker;f.elements.name.required=marker;
      preview.querySelector("img").src=nativePath(p);preview.querySelector(".ahp-preview-name").textContent=f.elements.name.value||this.fallbackName;
      preview.querySelector(".ahp-preview-name").hidden=!f.elements.label.checked;
      el.querySelector("[data-size-value]").textContent=f.elements.size.value+" px";
      el.querySelector("[data-visibility-text]").textContent=f.elements.published.checked?tr("Visível aos jogadores"):tr("Rascunho privado");
      for(const b of el.querySelectorAll("[data-icon]"))b.setAttribute("aria-pressed",String(b.dataset.icon===iconKey.value));
      for(const b of el.querySelectorAll("[data-category]"))b.setAttribute("aria-pressed",String(b.dataset.category===category.value));
      for(const b of el.querySelectorAll("[data-color]"))b.setAttribute("aria-pressed",String(b.dataset.color===color.value));
    };
    for(const b of el.querySelectorAll("[data-pane-button]"))b.addEventListener("click",()=>{
      for(const x of el.querySelectorAll("[data-pane-button]"))x.setAttribute("aria-selected",String(x===b));
      for(const pane of el.querySelectorAll("[data-pane]"))pane.hidden=pane.dataset.pane!==b.dataset.paneButton;
    });
    // Each text shows a preview and opens the Foundry editor on demand.
    const texts=new Map();
    const description=textField(el.querySelector("[data-description]"),this.pin.description);
    const secretList=el.querySelector("[data-secrets]");
    const addSecret=(secret,focus=false)=>{
      const row=make("div","ahp-secret-edit");row.dataset.secret=secret.id;
      const head=make("div","ahp-secret-head");
      const condition=make("input");condition.type="text";condition.maxLength=160;condition.value=secret.condition;condition.dataset.condition="";
      condition.placeholder=tr("Condição (ex.: História CD 15)");condition.setAttribute("aria-label",tr("Condição (ex.: História CD 15)"));
      const remove=make("button","ahp-danger");remove.type="button";remove.title=tr("Remover segredo");remove.setAttribute("aria-label",tr("Remover segredo"));remove.append(icon("fa-trash"));remove.addEventListener("click",()=>row.remove());
      head.append(condition);if(secret.revealed)head.append(make("span","ahp-secret-state ahp-revealed",tr("Revelado")));head.append(remove);
      const text=make("div","ahp-text-edit");text.dataset.text="";
      row.append(head,text);secretList.append(row);
      texts.set(text,textField(text,secret.text,focus));if(focus)condition.focus();
    };
    for(const secret of secretsOf(this.scene,this.original))addSecret(secret);
    if(this.extraSecret)addSecret({id:foundry.utils.randomID(),condition:tr("Texto do hexágono"),text:this.extraSecret});
    if(this.hex)listenPane(el.querySelector("[data-hex-pane]"));
    el.querySelector("[data-add-secret]").addEventListener("click",()=>addSecret({id:foundry.utils.randomID(),condition:"",text:""},true));
    el.addEventListener("input",refreshPreview);el.addEventListener("change",refreshPreview);
    for(const b of el.querySelectorAll("[data-category]"))b.addEventListener("click",()=>{category.value=b.dataset.category;color.value=CATEGORIES[category.value].color;iconKey.value=nativeIconKey({category:category.value},nativeIcons());refreshPreview();});
    for(const b of el.querySelectorAll("[data-icon]"))b.addEventListener("click",()=>{iconKey.value=b.dataset.icon;refreshPreview();});
    for(const b of el.querySelectorAll("[data-color]"))b.addEventListener("click",()=>{color.value=b.dataset.color;refreshPreview();});
    el.querySelector("[data-browse]").addEventListener("click",()=>{const FilePicker=foundry.applications.apps.FilePicker;const Picker=FilePicker.implementation??FilePicker;new Picker({type:"image",current:f.elements.image.value,callback:path=>{f.elements.image.value=path;}}).render({force:true});});
    el.querySelector("[data-cancel]").addEventListener("click",()=>this.close());
    el.querySelector("[data-move]")?.addEventListener("click",async()=>{if(current()?.id!==this.scene.id)return;await this.close();startPlacement(this.original);});
    el.querySelector("[data-clear-hex]")?.addEventListener("click",async()=>{if(await clearHex(this.hex.key))await this.close();});
    el.querySelector("[data-delete]")?.addEventListener("click",async()=>{if(await deletePin(this.scene,this.original))await this.close();});
    f.addEventListener("submit",async e=>{e.preventDefault();if(!f.reportValidity()||!gm())return;const data=new FormData(f);const marker=!f.elements.marker||f.elements.marker.checked;
      const fields=Object.fromEntries(data);if(!fields.name.trim())fields.name=this.fallbackName;
      const pin=normalizePin({...this.pin,...fields,marker,main:!!this.hex||this.original.main,label:f.elements.label.checked,id:this.original.id||foundry.utils.randomID()});
      const rows=[...secretList.querySelectorAll("[data-secret]")];
      if(rows.some(row=>row.querySelector("[data-condition]").value.trim()&&isBlank(texts.get(row.querySelector("[data-text]")).value()))){ui.notifications.warn(tr("Escreva o texto de cada segredo ou remova o que estiver vazio."));return;}
      if([description,...rows.map(row=>texts.get(row.querySelector("[data-text]")))].some(t=>t.value().length>TEXT_LIMIT)){ui.notifications.error(tr("Texto longo demais. Use um diário vinculado ou insira as imagens por arquivo."));return;}
      pin.description=normalizePin({description:description.value()}).description;
      const secrets=normalizeSecrets([...secretList.querySelectorAll("[data-secret]")].map(row=>({id:row.dataset.secret,condition:row.querySelector("[data-condition]").value,text:texts.get(row.querySelector("[data-text]")).value()})));
      // Reveal state may have changed in the notes window while this editor was open.
      const open=new Set((findPin(this.scene,pin.id)?.reveals??[]).map(r=>r.id));
      pin.reveals=normalizeReveals(secrets.filter(s=>open.has(s.id)));
      const publish=f.elements.published.checked,choice=f.elements.journalChoice.value;
      const save=el.querySelector("[type=submit]");if(save.disabled)return;save.disabled=true;
      try{
        // Image and text live in the pin. A hex with nothing but image and text needs no pin: they stay in the hex.
        const needsPin=!this.hex||!!this.original.id||marker||secrets.length>0||choice!=="none";
        const pane=this.hex?await readPane(f,fields.name.trim()):null;
        if(needsPin){
          await writeSecrets(this.scene,pin.id,secrets);
          pin.journal=choice==="own"?await writeJournal(this.scene,{...pin,published:publish}):choice;
          await savePin(this.scene,pin,publish,!!this.original.published);
        }
        if(pane&&hexes.active){
          const {key}=this.hex,detail=cleanDetail({...pane,revealed:publish,text:needsPin?"":pin.description,image:needsPin?"":pin.image});
          await hexes.change(map=>{if(detail)map.details[key]=detail;else delete map.details[key];});
        }
        await this.close();
      }catch(error){console.error(ID,error);ui.notifications.error(tr("Não foi possível salvar. Tente de novo."));save.disabled=false;}
    });
    refreshPreview();
  }
}
function textField(host,value,open=false){
  let editor=null;
  const edit=()=>{
    editor=foundry.applications.elements.HTMLProseMirrorElement.create({name:"ahpText",value:toHtml(value),toggled:false,collaborate:false,height:320});
    host.replaceChildren(editor);
  };
  if(open)edit();
  else{
    const preview=make("div","ahp-rich ahp-text-preview"),button=make("button","");button.type="button";
    button.append(icon("fa-pen-to-square"),document.createTextNode(" "+(value?tr("Editar texto"):tr("Escrever texto"))));
    button.addEventListener("click",edit);
    if(value)host.append(preview);host.append(button);
    enrich(value,true).then(html=>{preview.innerHTML=html;}).catch(error=>console.warn(ID,error));
  }
  return {value(){if(!editor)return value;editor.save?.();return editor.value??"";}};
}
export async function contentContext(scene,pin){
  const journal=getJournal(pin),image=safeImageUrl(pin.image),isGM=gm();
  const secrets=await Promise.all(secretsOf(scene,pin).map(async s=>({...s,html:await enrich(s.text,true)})));
  const reveals=isGM?[]:await Promise.all(pin.reveals.map(async s=>({id:s.id,html:await enrich(s.text,false)})));
  const description=await enrich(pin.description,isGM);
  return {gm:isGM,name:pin.name,image,description,published:!!pin.published,secrets,reveals,
    journal:journal?.testUserPermission(game.user,"OBSERVER")?journal.name:"",canCreateJournal:isGM&&!journal,
    empty:!image&&!description&&!secrets.length&&!reveals.length,canEdit:false};
}
function bindContent(root,scene,pin,onImage){
  const image=root.querySelector("[data-image]"),src=safeImageUrl(pin.image);
  image?.addEventListener("error",()=>image.closest("[data-open-image]").remove());
  if(onImage)image?.addEventListener("load",onImage);
  root.querySelector("[data-open-image]")?.addEventListener("click",()=>openImage(src,pin.name));
  for(const img of root.querySelectorAll(".ahp-rich img"))img.addEventListener("click",()=>openImage(img.getAttribute("src"),pin.name));
  for(const b of root.querySelectorAll("[data-detach]"))b.addEventListener("click",()=>detachText(scene,pin,b.dataset.detach));
  root.querySelector("[data-open-journal]")?.addEventListener("click",()=>openJournal(pin));
  root.querySelector("[data-create-journal]")?.addEventListener("click",async e=>{e.currentTarget.disabled=true;await createJournal(scene,pin.id);});
  for(const b of root.querySelectorAll("[data-toggle-secret]"))b.addEventListener("click",async()=>{
    b.disabled=true;
    try{await toggleSecret(scene,pin.id,b.dataset.toggleSecret);}
    catch(error){console.error(ID,error);ui.notifications.error(tr("Não foi possível alterar o segredo."));b.disabled=false;}
  });
}
/** Text, secrets and journal button of a pin, for the hex card. The card draws the image. */
export async function contentNode(scene,pin){
  const node=make("div","ahp-card-content");
  node.innerHTML=await renderTemplate("content",{...await contentContext(scene,pin),image:"",empty:false});
  bindContent(node,scene,pin);
  return node;
}
export const htmlNode=async text=>{const node=make("div","ahp-rich");node.innerHTML=await enrich(text,gm());return node;};
export const pinSummary=(text,length)=>excerpt(text,length,gm());
export const secretCount=pin=>{const list=secretsOf(current(),pin);return {total:list.length,open:list.filter(s=>s.revealed).length};};
export const pinImage=pin=>safeImageUrl(pin?.image);
export {pinIcon};
export const signature=(scene,pin)=>JSON.stringify([pin,secretsOf(scene,pin),getJournal(pin)?.name]);
class PinNotes extends Base{
  static DEFAULT_OPTIONS={id:"arkhron-hexes-horizons-notes",window:{title:"Arkhron — Hexes & Horizons",resizable:true},position:{width:520,height:"auto"},classes:["ahp-notes-app"]};
  static PARTS={main:{template:template("content")}};
  constructor(scene,pin){super();this.scene=scene;this.pin=pin;views.add(this);}
  get title(){return this.pin.name;}
  show(scene,pin){this.scene=scene;this.pin=pin;this.signature=signature(scene,pin);return this.render({force:true,window:{title:pin.name}});}
  sync(){
    if(!this.rendered)return;
    const pin=this.scene.id===current()?.id?findPin(this.scene,this.pin.id):null;
    if(!pin||(!gm()&&!hasPublicNotes(pin)&&!getJournal(pin)?.testUserPermission(game.user,"OBSERVER"))){void this.close();return;}
    const next=signature(this.scene,pin);if(next===this.signature)return;
    this.pin=pin;this.signature=next;void this.render({window:{title:pin.name}});
  }
  async _prepareContext(){return {...await contentContext(this.scene,this.pin),canEdit:gm()};}
  _onRender(context,options){
    super._onRender(context,options);
    // Auto-height window: keep it inside the screen once the image has a size.
    bindContent(this.element,this.scene,this.pin,()=>{if(this.rendered)this.setPosition();});
    this.element.querySelector("[data-edit]")?.addEventListener("click",()=>void editPin(this.scene,this.pin));
  }
}
/** One text of a pin in its own large window. Several can stay open side by side. */
class PinText extends Base{
  static DEFAULT_OPTIONS={window:{title:"Arkhron — Hexes & Horizons",resizable:true},position:{width:760,height:620},classes:["ahp-notes-app","ahp-text-app"]};
  static PARTS={main:{template:template("text")}};
  constructor(scene,pin,role){super({id:"arkhron-hexes-horizons-text-"+pin.id+"-"+role});this.scene=scene;this.pin=pin;this.role=role;}
  get title(){const s=secretsOf(this.scene,this.pin).find(s=>s.id===this.role);return this.pin.name+(s?.condition?" — "+s.condition:"");}
  text(pin){return this.role==="description"?pin.description:(gm()?secretsOf(this.scene,pin):pin.reveals).find(s=>s.id===this.role)?.text;}
  sync(){
    if(!this.rendered){views.delete(this);return;}
    const pin=this.scene.id===current()?.id?findPin(this.scene,this.pin.id):null,text=pin&&this.text(pin);
    if(!text){views.delete(this);void this.close();return;}
    const changed=text!==this.text(this.pin)||pin.name!==this.pin.name;
    if(changed){this.pin=pin;void this.render({window:{title:this.title}});}else this.pin=pin;
  }
  async _prepareContext(){return {html:await enrich(this.text(this.pin),gm())};}
  _onRender(context,options){super._onRender(context,options);bindContent(this.element,this.scene,this.pin);}
}
function detachText(scene,pin,role){
  const open=[...views].find(v=>v instanceof PinText&&v.rendered&&v.pin.id===pin.id&&v.role===role&&v.scene.id===scene.id);
  if(open){open.bringToFront();return;}
  const view=new PinText(scene,pin,role);
  void view.render({force:true}).then(()=>views.add(view));
}
const clickPermissions=pin=>pinClickPermissions(pin,gm(),!!armed,!!getJournal(pin)?.testUserPermission(game.user,"OBSERVER"));
function syncInteraction(){
  if(!pinLayer)return;
  const enabled=!armed;
  pinLayer.eventMode=enabled?"passive":"none";
  pinLayer.interactiveChildren=enabled;
}
function clearPlacementPreview(){if(placementPreview){placementPreview.parent?.removeChild(placementPreview);if(!placementPreview.destroyed)placementPreview.destroy();placementPreview=null;}}
function cancelPlacement(){armed=null;clearPlacementPreview();overlay?.classList.remove("ahp-placing");overlay?.querySelector(".ahp-placement-help")?.remove();syncInteraction();}
function pointFromEvent(event){
  const point=new PIXI.Point(),events=canvas.app.renderer.events;
  if(events?.mapPositionToPoint)events.mapPositionToPoint(point,event.clientX,event.clientY);
  const raw=events?.mapPositionToPoint?canvas.stage.toLocal(point):canvas.canvasCoordinatesFromClient({x:event.clientX,y:event.clientY});
  return placementPoint(raw,armed?.mode??setting("placementMode"),canvas.grid);
}
function previewPlacement(event){
  if(!armed||!pinLayer||event.target.closest?.(".ahp-placement-help"))return;
  if(!placementPreview){
    placementPreview=drawCrosshair(new PIXI.Graphics());placementPreview.eventMode="none";
    pinLayer.addChild(placementPreview);
  }
  const pos=pointFromEvent(event);placementPreview.position.set(pos.x,pos.y);placementPreview.scale.set(1/(Math.abs(canvas.stage.scale.x)||1));
}
function renderPlacementToolbar(){
  const help=make("div","ahp-placement-help");
  help.append(make("strong","",armed.existing?tr("Mover pin"):tr("Novo pin")));
  const options=make("div","ahp-placement-options");
  const gridless=!canvas.grid||canvas.grid.isGridless;
  for(const [mode,label,cls] of [["center",tr("Centro da grade"),"fa-crosshairs"],["free",tr("Livre"),"fa-location-dot"]]){
    const b=make("button","");b.type="button";b.append(icon(cls),document.createTextNode(" "+label));b.dataset.mode=mode;
    b.disabled=mode==="center"&&gridless;
    b.setAttribute("aria-pressed",String(armed.mode===mode));
    b.addEventListener("click",()=>{if(!armed)return;armed.mode=mode;setting("placementMode")!==mode&&game.settings.set(ID,"placementMode",mode);clearPlacementPreview();for(const x of options.querySelectorAll("[data-mode]"))x.setAttribute("aria-pressed",String(x.dataset.mode===mode));});
    options.append(b);
  }
  const cancel=make("button","",tr("Cancelar"));cancel.type="button";cancel.addEventListener("click",cancelPlacement);options.append(cancel);help.append(options,make("small","",gridless?tr("Cena sem grade: posicionamento livre. Esc cancela."):tr("Clique na posição desejada • Esc para cancelar")));
  overlay.append(help);
}
export function startPlacement(existing=null){
  if(!gm()||!current())return;
  if(!overlay)buildOverlay();if(!overlay)return;
  void hexes.editor?.close();hexes.card?.clear();
  cancelPlacement();closePopup();armed={sceneId:current().id,existing,mode:canvas.grid?.isGridless?"free":setting("placementMode")};overlay.classList.add("ahp-placing");syncInteraction();
  renderPlacementToolbar();
  manager?.close();
}
async function place(event){
  if(!armed||event.button!==0||event.target.closest?.(".ahp-placement-help"))return;
  event.preventDefault();event.stopPropagation();
  const mode=armed,scene=current(),pos=pointFromEvent(event);cancelPlacement();
  if(!scene||scene.id!==mode.sceneId)return;
  if(mode.existing){
    const live=findPin(scene,mode.existing.id)??mode.existing,moved={...live,x:pos.x,y:pos.y};
    // The hex it lands on keeps the main pin it already has.
    const key=hexOf(moved,canvas.grid);moved.main=!!key&&!pinsAt(key).some(p=>p.id!==live.id);
    await savePin(scene,moved,live.published,live.published);return;
  }
  await editPin(scene,{...pos,category:"village",published:false});
}
function closePopup(){activePopup?.remove();activePopup=null;}
/** Opens the hex card when the pin is the main one of a hex the user can see, else the notes window. */
function openPin(pin,at){
  const key=hexes.active?hexOf(pin,canvas.grid):null;
  if(key&&at&&hexes.setting("showCard")&&!hexes.editor&&hexes.sees(key)&&pinsAt(key)[0]?.id===pin.id){hexes.card.pin(key,at);hexes.refreshHover();}
  else showNotes(pin);
}
export function showNotes(pin){
  const scene=current();if(!scene)return;
  closePopup();
  notes??=new PinNotes(scene,pin);
  void notes.show(scene,pin);
}

function handlePinClick(pin,event){
  const permission=clickPermissions(pin);
  if(event.button!==0||(!permission.view&&!permission.edit))return;
  event.stopPropagation();
  const scene=current();
  if(!scene)return;
  if(permission.edit&&event.shiftKey){startPlacement(pin);return;}
  const double=lastClick?.id===pin.id&&Date.now()-lastClick.time<doubleClickMs;
  lastClick=double?null:{id:pin.id,time:Date.now()};
  if(double&&permission.edit){closePopup();void editPin(scene,findPin(scene,pin.id)??pin);return;}
  const native=event.nativeEvent??{};
  openPin(pin,Number.isFinite(native.clientX)?{x:native.clientX,y:native.clientY}:null);
}
function showPopup(pin,event){
  closePopup();const popup=make("section","ahp-popup");const point=event?.nativeEvent?{x:event.nativeEvent.clientX,y:event.nativeEvent.clientY}:canvas.clientCoordinatesFromCanvas({x:pin.x,y:pin.y});const pos={right:point.x,top:point.y};
  const heading=make("div","ahp-popup-head");heading.append(pinIcon(pin),make("strong","",pin.name));const close=make("button","ahp-close","×");close.type="button";close.addEventListener("click",closePopup);heading.append(close);popup.append(heading);
  popup.append(make("small","ahp-popup-type",tr(CATEGORIES[pin.category].label)));
  const imageSrc=safeImageUrl(pin.image);if(imageSrc){const img=make("img","ahp-popup-image");img.src=imageSrc;img.alt=pin.name;img.title=tr("Ampliar imagem");img.addEventListener("click",()=>openImage(imageSrc,pin.name));img.addEventListener("error",()=>img.remove());popup.append(img);}
  const summary=excerpt(pin.description,280,gm());if(summary)popup.append(make("p","ahp-popup-description",summary));
  const read=make("button","ahp-popup-secrets");read.type="button";read.append(icon("fa-book-open"),document.createTextNode(" "+tr("Abrir anotações")));
  read.addEventListener("click",()=>showNotes(pin));popup.append(read);
  if(gm()){
    const secrets=secretsOf(current(),pin);
    if(secrets.length){
      const b=make("button","ahp-popup-secrets");b.type="button";
      b.append(icon("fa-lock"),document.createTextNode(" "+tr("Segredos")+" ("+secrets.filter(s=>s.revealed).length+"/"+secrets.length+")"));
      b.addEventListener("click",()=>showNotes(pin));popup.append(b);
    }
    const actions=make("div","ahp-popup-actions");
    for(const [label,cls,action] of [[tr("Editar"),"fa-pen",()=>editPin(current(),pin)],[tr("Mover"),"fa-arrows-up-down-left-right",()=>startPlacement(pin)],[tr("Excluir"),"fa-trash",()=>deletePin(current(),pin)]]){
      const b=make("button",cls==="fa-trash"?"ahp-danger":"");b.type="button";b.append(icon(cls),document.createTextNode(" "+label));b.addEventListener("click",()=>{closePopup();action();});actions.append(b);
    }
    popup.append(actions);
  }
  document.body.append(popup);activePopup=popup;
  const w=popup.offsetWidth,h=popup.offsetHeight;
  popup.style.left=Math.max(6,Math.min(innerWidth-w-6,pos.right+10))+"px";popup.style.top=Math.max(6,Math.min(innerHeight-h-6,pos.top))+"px";
}
// Marker positions are native scene coordinates, never re-projected into DOM pixels.
function currentScale(){
  const {grid,dimensions:d}=canvas;
  return markerScale({mode:setting("pinZoom"),zoom:Math.abs(canvas.stage.scale.x)||1,percent:setting("pinSize"),grid:grid?.size||100,hexagonal:!!grid?.isHexagonal,width:d?.sceneWidth??0,height:d?.sceneHeight??0});
}
const mapForPlayers=scene=>playersSeeMap({choice:scene?.getFlag(ID,"playerMap"),tokenVision:scene?.tokenVision,explorer:!!canvas.worldExplorer?.enabled});
function updateScale(){
  if(!pinLayer||!globalThis.canvas?.ready)return;
  const zoom=Math.abs(canvas.stage.scale.x)||1;if(zoom===lastScale)return;
  lastScale=zoom;const scale=currentScale();for(const {node} of markers.values())node.scale.set(scale);
}
function highlightMarker(id,on){
  const node=markers.get(id)?.node;
  if(node&&!node.destroyed)node.scale.set((on?1.45:1)*currentScale());
}
async function focusPin(scene,pin){
  const board=globalThis.canvas;if(!board?.ready)return;
  await manager?.minimize?.();
  await board.animatePan({x:pin.x,y:pin.y});
  if(!board.ready||current()?.id!==scene.id)return;
  highlightMarker(pin.id,true);setTimeout(()=>highlightMarker(pin.id,false),1800);
}
function destroyLayer(){
  clearPlacementPreview();
  if(scaleTicker){scaleTicker.remove(updateScale);scaleTicker=null;}
  if(pinLayer){pinLayer.parent?.removeChild(pinLayer);if(!pinLayer.destroyed)pinLayer.destroy({children:true});pinLayer=null;}
  markers.clear();lastScale=0;
}
function createMarker(pin,layer){
  const node=new PIXI.Container();node.position.set(pin.x,pin.y);node.eventMode="static";node.cursor="pointer";
  const r=pin.size/2,color=parseInt(pin.color.slice(1),16);
  const badge=drawBadge(new PIXI.Graphics(),r,color,pin.published?1:.65);node.addChild(badge);
  node.hitArea=new PIXI.Circle(0,0,r+3);
  const scale=currentScale(),sharp=Math.min(6,Math.max(2,Math.ceil((globalThis.devicePixelRatio||1)*scale*2)));
  if(pin.label&&setting("showLabels")){
    const text=makeText(pin.name,{fontFamily:"Arial",fontSize:12,fontWeight:"bold",fill:0xffffff,align:"center",wordWrap:true,wordWrapWidth:180},sharp);text.anchor.set(.5,0);text.position.set(0,r+6);
    const label=drawLabelBox(new PIXI.Graphics(),-text.width/2-5,r+3,text.width+10,text.height+6);node.addChild(label,text);
    node.hitArea=new PIXI.Rectangle(Math.min(-r,-text.width/2-5),-r,Math.max(r*2,text.width+10),r*2+text.height+10);
  }
  node.alpha=pin.published?1:.75;
  node.on("pointerdown",e=>{
    const permission=clickPermissions(pin);
    if(e.button===0&&(permission.view||permission.edit))e.stopPropagation();
  });
  node.on("pointertap",e=>handlePinClick(pin,e));
  node.on("rightclick",e=>{if(!gm()||armed)return;e.stopPropagation();showPopup(pin,e);});
  node.scale.set(scale);layer.addChild(node);markers.set(pin.id,{node,pin});
  const path=nativePath(pin);
  if(path)foundry.canvas.loadTexture(path).then(texture=>{
    if(node.destroyed||layer!==pinLayer||!texture)return;
    const sprite=new PIXI.Sprite(texture);sprite.anchor.set(.5);const factor=pin.size*.65/Math.max(texture.width,texture.height,1);sprite.scale.set(factor);sprite.eventMode="none";node.addChildAt(sprite,1);
  }).catch(err=>console.warn(ID,tr("Falha ao carregar o ícone."),path,err));
}
function destroyOverlay(){cancelPlacement();closePopup();overlay?.remove();overlay=null;destroyLayer();}
function buildOverlay(){
  if(!globalThis.canvas?.ready||!current()){destroyOverlay();return;}
  closePopup();
  const oldArmed=armed;
  overlay?.remove();destroyLayer();
  overlay=make("div","ahp-overlay");overlay.id="arkhron-hexes-horizons-overlay";document.body.append(overlay);
  overlay.addEventListener("pointerdown",event=>{if(armed&&!event.target.closest?.(".ahp-placement-help"))event.stopPropagation();},true);
  overlay.addEventListener("click",place,true);
  overlay.addEventListener("pointermove",previewPlacement);
  pinLayer=new PIXI.Container();pinLayer.name=ID;pinLayer.eventMode="none";pinLayer.zIndex=1000000;canvas.stage.addChild(pinLayer);
  for(const pin of visiblePins(publicPins(current()),drafts(current()),gm(),setting("showPins")))if(pin.marker)createMarker(pin,pinLayer);
  scaleTicker=canvas.app.ticker;scaleTicker.add(updateScale,null,25);
  if(oldArmed&&oldArmed.sceneId===current().id){armed=oldArmed;overlay.classList.add("ahp-placing");renderPlacementToolbar();}
  else armed=null;
  updateScale();syncInteraction();
}
const MAP_ZOOM=[1,8];
class Atlas extends Base{
  get title(){return tr("Arkhron — Atlas");}
  static DEFAULT_OPTIONS={id:"arkhron-hexes-horizons-manager",window:{title:"Arkhron — Atlas",resizable:true},position:{width:1020,height:720},classes:["ahp-app"]};
  static PARTS={main:{template:template("atlas"),scrollable:[".ahp-list",".ahp-detail"]}};
  term="";status="";cats=new Set();selected=null;mapView={k:1,x:0,y:0};optionsOpen=false;
  async _prepareContext(){
    const scene=current(),isGM=gm(),pins=scene?allPins(scene).sort((a,b)=>a.name.localeCompare(b.name)):[];
    if(this.sceneId!==scene?.id){this.sceneId=scene?.id;this.selected=null;this.mapView={k:1,x:0,y:0};this.cats.clear();}
    if(!pins.some(p=>p.id===this.selected))this.selected=null;
    const d=scene?.dimensions,rect={x:d?.sceneX??0,y:d?.sceneY??0,width:d?.sceneWidth??1,height:d?.sceneHeight??1};
    const count=key=>pins.filter(p=>p.category===key).length;
    for(const key of this.cats)if(!count(key))this.cats.delete(key);
    const publishedCount=pins.filter(p=>p.published).length;
    return {
      scene:scene?.name??"—",gm:isGM,count:pins.length,term:this.term,optionsOpen:this.optionsOpen,
      snap:setting("placementMode")==="center",show:setting("showPins"),labels:setting("showLabels"),useJournal:setting("useJournal"),pinSize:setting("pinSize"),playerMap:mapForPlayers(scene),
      statuses:[["","Todos",pins.length],["public","Publicados",publishedCount],["draft","Rascunhos",pins.length-publishedCount]].map(([key,label,n])=>({key,label:tr(label),n,on:this.status===key})),
      categories:Object.entries(CATEGORIES).map(([key,c])=>({key,label:tr(c.label),src:nativePath({category:key}),n:count(key),on:this.cats.has(key)})).filter(c=>c.n),
      ratio:rect.width/rect.height,background:this.background(scene),
      pins:pins.map(p=>{
        const secrets=secretsOf(scene,p),{left,top}=mapPosition(p,rect);
        const texts=[p.description,...(isGM?secrets.map(s=>s.condition+" "+excerpt(s.text,2000,true)):p.reveals.map(r=>excerpt(r.text,2000)))];
        const key=hexes.active?hexOf(p,canvas.grid):null,region=key&&hexes.sees(key)?hexes.map.zones[hexes.map.hexes[key]].name:"";
        return {...p,left,top,region,iconPath:nativePath(p),image:safeImageUrl(p.image),categoryName:tr(CATEGORIES[p.category].label),summary:excerpt(p.description,110,isGM),
          search:[p.name,region,tr(CATEGORIES[p.category].label),excerpt(texts[0],2000,isGM),...texts.slice(1)].join(" ").toLocaleLowerCase(),
          secretCount:secrets.length,revealCount:p.reveals.length,hasJournal:!!getJournal(p)?.testUserPermission(game.user,"OBSERVER"),selected:p.id===this.selected};
      }),
      detail:await this.detail(scene,pins.find(p=>p.id===this.selected))
    };
  }
  // Showing the scene image to players reveals areas still under the fog, so the GM decides per scene.
  background(scene){
    if(!scene||!(gm()||mapForPlayers(scene)))return "";
    const src=game.release?.generation>=14?(canvas.level??scene.initialLevel)?.background?.src:scene.background?.src;
    return /\.(webm|mp4|m4v|ogv)(\?|$)/i.test(src??"")?"":safeImageUrl(src);
  }
  async detail(scene,pin){
    if(!scene||!pin)return "";
    const content=await renderTemplate("content",await contentContext(scene,pin));
    return renderTemplate("detail",{...pin,gm:gm(),iconPath:nativePath(pin),categoryName:tr(CATEGORIES[pin.category].label),content});
  }
  async select(id){
    this.selected=id;
    for(const el of this.element.querySelectorAll("[data-pin]"))el.classList.toggle("ahp-selected",el.dataset.pin===id);
    const scene=current(),html=await this.detail(scene,findPin(scene,id));
    if(this.selected!==id||!this.rendered)return;
    const host=this.element.querySelector("[data-detail]");host.innerHTML=html;host.scrollTop=0;
    this.bindDetail();
  }
  bindDetail(){
    const scene=current(),pin=this.selected?findPin(scene,this.selected):null;
    const host=this.element.querySelector("[data-detail]");
    host.classList.toggle("ahp-empty-detail",!pin);
    if(!pin)return;
    bindContent(host,scene,pin);
    for(const b of host.querySelectorAll("[data-do]"))b.addEventListener("click",()=>this.act(b.dataset.do,pin.id));
  }
  async act(action,id){
    const scene=current(),pin=findPin(scene,id);if(!pin)return;
    if(action==="focus")return focusPin(scene,pin);
    if(!gm())return;
    if(action==="edit")return editPin(scene,pin);
    if(action==="move")return startPlacement(pin);
    if(action==="visibility")return setVisibility(scene,pin,!pin.published);
    if(action==="delete")return deletePin(scene,pin);
  }
  filter(){
    const q=this.term.trim().toLocaleLowerCase();let shown=0;
    for(const el of this.element.querySelectorAll("[data-pin]")){
      const d=el.dataset,hide=!d.search.includes(q)||(this.cats.size>0&&!this.cats.has(d.category))||(!!this.status&&d.visibility!==this.status);
      el.hidden=hide;if(!hide&&el.matches(".ahp-card"))shown++;
    }
    const none=this.element.querySelector("[data-no-results]");if(none)none.hidden=shown>0;
    for(const b of this.element.querySelectorAll("[data-category-chip]"))b.setAttribute("aria-pressed",String(this.cats.has(b.dataset.categoryChip)));
    for(const b of this.element.querySelectorAll("[data-status]"))b.setAttribute("aria-pressed",String(this.status===b.dataset.status));
  }
  bindMap(){
    const map=this.element.querySelector("[data-map]"),world=map?.querySelector("[data-world]");if(!world)return;
    const apply=()=>{
      const v=this.mapView,limit=(size,box)=>Math.max(0,(size*v.k-box)/2);
      const lx=limit(world.offsetWidth,map.clientWidth),ly=limit(world.offsetHeight,map.clientHeight);
      v.x=Math.min(lx,Math.max(-lx,v.x));v.y=Math.min(ly,Math.max(-ly,v.y));
      world.style.transform="translate("+v.x+"px,"+v.y+"px) scale("+v.k+")";world.style.setProperty("--pin",v.k**-.7);
    };
    const zoom=(factor,cx=0,cy=0)=>{
      const v=this.mapView,k=Math.min(MAP_ZOOM[1],Math.max(MAP_ZOOM[0],v.k*factor)),ratio=k/v.k;
      v.x=cx-(cx-v.x)*ratio;v.y=cy-(cy-v.y)*ratio;v.k=k;apply();
    };
    map.addEventListener("wheel",e=>{e.preventDefault();const r=map.getBoundingClientRect();zoom(e.deltaY<0?1.25:.8,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);},{passive:false});
    map.addEventListener("pointerdown",e=>{
      if(e.button!==0||e.target.closest("button"))return;
      map.setPointerCapture(e.pointerId);
      const start={x:e.clientX-this.mapView.x,y:e.clientY-this.mapView.y};
      const move=ev=>{this.mapView.x=ev.clientX-start.x;this.mapView.y=ev.clientY-start.y;apply();};
      const stop=()=>{map.removeEventListener("pointermove",move);map.removeEventListener("pointerup",stop);map.removeEventListener("pointercancel",stop);};
      map.addEventListener("pointermove",move);map.addEventListener("pointerup",stop);map.addEventListener("pointercancel",stop);
    });
    for(const b of map.querySelectorAll("[data-zoom]"))b.addEventListener("click",()=>{if(b.dataset.zoom==="fit"){this.mapView={k:1,x:0,y:0};apply();}else zoom(b.dataset.zoom==="in"?1.5:1/1.5);});
    apply();
  }
  _onRender(context,options){
    super._onRender(context,options);
    const el=this.element;
    const search=el.querySelector("[data-search-input]");search.addEventListener("input",()=>{this.term=search.value;this.filter();});
    for(const b of el.querySelectorAll("[data-category-chip]"))b.addEventListener("click",()=>{const key=b.dataset.categoryChip;if(!this.cats.delete(key))this.cats.add(key);this.filter();});
    for(const b of el.querySelectorAll("[data-status]"))b.addEventListener("click",()=>{this.status=b.dataset.status;this.filter();});
    for(const item of el.querySelectorAll("[data-pin]")){
      const id=item.dataset.pin,twins=[...el.querySelectorAll("[data-pin]")].filter(x=>x.dataset.pin===id);
      const hot=on=>{for(const x of twins)x.classList.toggle("ahp-hot",on);highlightMarker(id,on);};
      item.addEventListener("pointerenter",()=>hot(true));item.addEventListener("pointerleave",()=>hot(false));
      item.addEventListener("click",()=>{void this.select(id);if(!item.matches(".ahp-card"))twins.find(x=>x.matches(".ahp-card"))?.scrollIntoView({block:"nearest"});});
      item.addEventListener("dblclick",()=>void this.act("focus",id));
      item.addEventListener("keydown",e=>{if(e.target===item&&(e.key==="Enter"||e.key===" ")&&item.matches(".ahp-card")){e.preventDefault();void this.select(id);}});
    }
    el.querySelector("[data-options]")?.addEventListener("toggle",e=>{this.optionsOpen=e.currentTarget.open;});
    for(const b of el.querySelectorAll("[data-new]"))b.addEventListener("click",()=>startPlacement());
    el.querySelector("[data-placement-mode]")?.addEventListener("change",e=>game.settings.set(ID,"placementMode",e.target.value));
    el.querySelector("[data-show]")?.addEventListener("change",e=>game.settings.set(ID,"showPins",e.target.checked));
    el.querySelector("[data-labels]")?.addEventListener("change",e=>game.settings.set(ID,"showLabels",e.target.checked));
    el.querySelector("[data-use-journal]")?.addEventListener("change",e=>{if(gm())game.settings.set(ID,"useJournal",e.target.checked);});
    const size=el.querySelector("[data-pin-size]"),sizeText=el.querySelector("[data-pin-size-value]");
    size.addEventListener("input",()=>{sizeText.textContent=size.value+"%";});
    size.addEventListener("change",()=>game.settings.set(ID,"pinSize",Number(size.value)));
    el.querySelector("[data-player-map]")?.addEventListener("change",e=>{if(gm()&&current())current().setFlag(ID,"playerMap",e.target.checked);});
    el.querySelector("[data-legacy]")?.addEventListener("click",()=>void game.modules.get(ID).api.importLegacy());
    el.querySelector("[data-export]")?.addEventListener("click",()=>{
      if(!gm())return;
      const backup={module:ID,drafts:setting("drafts")??{},secrets:setting("secrets")??{}};
      const href=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}));
      const link=make("a");link.href=href;link.download="arkhron-hexes-horizons-backup.json";
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(href),1000);
    });
    el.querySelector("[data-import]")?.addEventListener("change",async event=>{
      const input=event.currentTarget,file=input.files?.[0];
      if(!gm()||!file)return;
      try{
        const backup=JSON.parse(await file.text());
        const nextDrafts=mergeDraftBackup(setting("drafts"),backup,ID),nextSecrets=mergeSecretBackup(setting("secrets"),backup);
        await game.settings.set(ID,"secrets",nextSecrets);
        await game.settings.set(ID,"drafts",nextDrafts);
      }catch(error){
        console.warn(ID,error);
        ui.notifications.error(tr("Não foi possível importar os rascunhos."));
      }
      input.value="";
    });
    this.filter();this.bindMap();this.bindDetail();
  }
}
export function openAtlas(){manager??=new Atlas();if(manager.minimized)void manager.maximize();manager.render({force:true});}
Hooks.once("init",()=>{
  Handlebars.registerHelper("ahpT",key=>tr(key));
  const register=(key,data)=>game.settings.register(ID,key,data.config===false?data:{name:"AHA.Settings."+key,hint:"AHA.Settings."+key+"Hint",config:true,...data});
  register("showPins",{scope:"client",type:Boolean,default:true,onChange:refresh});
  register("showLabels",{scope:"client",type:Boolean,default:true,onChange:refresh});
  register("pinZoom",{scope:"client",type:String,choices:{map:"AHA.Settings.pinZoomMap",screen:"AHA.Settings.pinZoomScreen"},default:"map",onChange:refresh});
  register("pinSize",{scope:"client",type:Number,range:{min:50,max:300,step:10},default:100,onChange:refresh});
  register("placementMode",{scope:"client",type:String,choices:{center:"AHA.Settings.placementCenter",free:"AHA.Settings.placementFree"},default:"center"});
  register("useJournal",{scope:"world",type:Boolean,default:false,onChange:refresh});
  register("drafts",{scope:"client",config:false,type:Object,default:{},onChange:refresh});
  register("secrets",{scope:"client",config:false,type:Object,default:{},onChange:refresh});
  register("imported",{scope:"world",config:false,type:Boolean,default:false});
  register("importOffered",{scope:"client",config:false,type:Object,default:{}});
  game.keybindings.register(ID,"atlas",{name:"AHA.Controls.Atlas",editable:[{key:"KeyM",modifiers:["Alt"]}],onDown:()=>{openAtlas();return true;}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&armed){e.preventDefault();cancelPlacement();}});
});
Hooks.on("activateCanvasLayer",()=>{cancelPlacement();closePopup();});
Hooks.on("canvasReady",refresh);
Hooks.on("canvasPan",()=>{closePopup();updateScale();});
Hooks.on("canvasTearDown",destroyOverlay);
Hooks.on("updateScene",(scene,changes)=>{if(scene.id===current()?.id&&(scenePinsChanged(changes,ID)||"tokenVision" in changes))refresh();});
// Edits made in the journal come back to the pin, only on the client of the GM who made them.
Hooks.on("updateJournalEntryPage",(page,changes,options,userId)=>{
  const entry=page.parent,link=entry?.getFlag?.(ID,"pin"),role=page.getFlag?.(ID,"role");
  if(!gm()||userId!==game.user.id||!link||!role||role==="image")return;
  const scene=game.scenes.get(link.scene),pin=scene&&findPin(scene,link.id),content=page.text?.content??"";
  if(!pin||pin.journal!==entry.id)return;
  void (async()=>{
    if(role==="description"){
      if(content!==toHtml(pin.description))await savePin(scene,{...pin,description:content},pin.published,pin.published,false);
      return;
    }
    const id=role.slice("secret:".length),old=pin.reveals.find(r=>r.id===id);
    if(!old||isBlank(content)||content===toHtml(old.text))return;
    await writeSecrets(scene,pin.id,secretsOf(scene,pin).map(s=>s.id===id?{...s,text:content}:s));
    await savePin(scene,{...pin,reveals:pin.reveals.map(r=>r.id===id?{...r,text:content}:r)},pin.published,pin.published,false);
  })().catch(error=>console.error(ID,error));
});
for(const hook of ["updateJournalEntry","deleteJournalEntry"])Hooks.on(hook,entry=>{if([...views].some(v=>v.rendered)||manager?.rendered)if(allPins(current()).some(p=>p.journal===entry.id))refresh();});
Hooks.once("ready",()=>{if(globalThis.canvas?.ready)refresh();});
