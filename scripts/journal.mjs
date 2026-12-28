// Optional journal copy of each pin, kept in the module's own folder.
// Only public text is written: hidden secrets never become journal pages.
import {journalPages} from "./pin-model.mjs";
import {ID,OLD_ID} from "./catalog.mjs";
const ROOT="Arkhron — Hexes & Horizons";
const flag=doc=>doc?.getFlag(ID,"pin");
const documentClass=name=>CONFIG[name].documentClass;

export const getJournal=pin=>pin?.journal&&pin.journal!=="none"?game.journal?.get(pin.journal)??null:null;
export const managedJournal=(scene,pinId)=>game.journal?.find(e=>{const f=flag(e);return f?.scene===scene.id&&f?.id===pinId;})??null;
export const isManaged=entry=>!!flag(entry);
export function ownJournal(scene,pin){
  const entry=getJournal(pin),f=flag(entry);
  return f?.scene===scene.id&&f?.id===pin.id?entry:null;
}

async function ensureFolder(key,name,parent=null){
  const find=id=>game.folders.find(f=>f.type==="JournalEntry"&&f.flags?.[id]?.folder===key);
  // Folder made under the old module name: same folder, new name.
  const old=find(ID)?null:find(OLD_ID);
  if(old)await old.update({flags:{[ID]:{folder:key}},...(old.name==="Arkhron — Hex Atlas"?{name:ROOT}:{})});
  return find(ID)??old
    ??documentClass("Folder").create({name,type:"JournalEntry",folder:parent?.id??null,flags:{[ID]:{folder:key}}});
}

let queue=Promise.resolve();
/** Create or update the journal of a pin. Runs one at a time so folders are never duplicated. */
export function syncJournal(scene,pin,labels){
  const run=queue.then(()=>write(scene,pin,labels));
  queue=run.catch(()=>{});
  return run;
}
async function write(scene,pin,labels){
  const published=!!pin.published,levels=CONST.DOCUMENT_OWNERSHIP_LEVELS;
  const ownership={default:published?levels.OBSERVER:levels.NONE};
  const wanted=journalPages(pin,labels);
  const entry=managedJournal(scene,pin.id);
  if(!entry){
    const root=await ensureFolder("root",ROOT);
    const folder=await ensureFolder("scene:"+scene.id,scene.name,root);
    return documentClass("JournalEntry").create({name:pin.name,folder:folder.id,ownership,pages:wanted,flags:{[ID]:{pin:{scene:scene.id,id:pin.id,published}}}});
  }
  const changes={};
  if(entry.name!==pin.name)changes.name=pin.name;
  // Touch ownership only when the pin is published or hidden, to keep manual choices.
  if(flag(entry).published!==published){changes.ownership=ownership;changes.flags={[ID]:{pin:{published}}};}
  if(Object.keys(changes).length)await entry.update(changes);
  const role=page=>page.flags[ID].role,existing=new Map();
  for(const page of entry.pages){const r=page.getFlag(ID,"role");if(r)existing.set(r,page);}
  const create=wanted.filter(p=>!existing.has(role(p))),update=[];
  for(const page of wanted){
    const old=existing.get(role(page));if(!old)continue;
    if(page.type==="image"?old.src!==page.src:old.text?.content!==page.text.content)update.push(page.type==="image"?{_id:old.id,src:page.src}:{_id:old.id,"text.content":page.text.content});
  }
  const remove=[...existing].filter(([r])=>!wanted.some(p=>role(p)===r)).map(([,page])=>page.id);
  if(remove.length)await entry.deleteEmbeddedDocuments("JournalEntryPage",remove);
  if(update.length)await entry.updateEmbeddedDocuments("JournalEntryPage",update);
  if(create.length)await entry.createEmbeddedDocuments("JournalEntryPage",create);
  return entry;
}

/** Diário de um pin vindo de outro módulo. Vínculo com diário comum continua; diário próprio do módulo antigo é copiado, com as páginas extras. */
export async function adoptJournal(scene,pin,from){
  const old=pin.journal&&pin.journal!=="none"?game.journal?.get(pin.journal):null;
  if(!old?.flags?.[from]?.pin)return pin.journal;
  const done=managedJournal(scene,pin.id);if(done)return done.id;
  if(from===OLD_ID){
    // Same module under its old name: keep the very same journal, so links to it still work.
    const pages=old.pages.contents.filter(p=>p.flags?.[from]).map(p=>({_id:p.id,flags:{[ID]:p.flags[from]}}));
    if(pages.length)await old.updateEmbeddedDocuments("JournalEntryPage",pages);
    await old.update({flags:{[ID]:old.flags[from]}});
    const root=await ensureFolder("root",ROOT);await ensureFolder("scene:"+scene.id,scene.name,root);
    return old.id;
  }
  const move=data=>{const flags={...data.flags};if(flags[from]){flags[ID]=flags[from];delete flags[from];}return {...data,flags};};
  const data=move(old.toObject());delete data._id;
  data.pages=(data.pages??[]).map(move);
  const root=await ensureFolder("root",ROOT);
  data.folder=(await ensureFolder("scene:"+scene.id,scene.name,root)).id;
  return (await documentClass("JournalEntry").create(data)).id;
}
