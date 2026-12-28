import test from "node:test";
import assert from "node:assert/strict";
import {isBlank,journalPages,mapPosition,normalizePin,replacePin,mergeSecrets,toggleReveal,mergeSecretBackup,pinClickPermissions} from "../scripts/pin-model.mjs";

const local=[{id:"a",condition:"DC 15",text:"Cult"},{id:"b",condition:"Visited",text:"Cellar"}];
test("pins sent to the scene carry only revealed text, never conditions or hidden secrets",()=>{
  const reveals=toggleReveal(mergeSecrets(local,[]),"a");
  const [pin]=replacePin([],{id:"p",name:"Inn",secrets:local,reveals:reveals.map(r=>({...r,condition:"DC 15"}))});
  assert.deepEqual(pin.reveals,[{id:"a",text:"Cult"}]);
  assert.doesNotMatch(JSON.stringify(pin),/DC 15|Cellar|Visited/);
  assert.deepEqual(normalizePin({id:"old"}).reveals,[]);
});
test("reveal and hide affect one secret; another browser still sees revealed text",()=>{
  const both=toggleReveal(mergeSecrets(local,[{id:"a",text:"Cult"}]),"b");
  assert.deepEqual(both.map(r=>r.id),["a","b"]);
  assert.deepEqual(toggleReveal(mergeSecrets(local,both),"a").map(r=>r.id),["b"]);
  assert.deepEqual(mergeSecrets(undefined,both).map(s=>[s.id,s.condition,s.revealed]),[["a","",true],["b","",true]]);
});
test("a pin without description opens for players only after a reveal",()=>{
  const pin={published:true,description:"",reveals:[]};
  assert.equal(pinClickPermissions(pin,false).view,false);
  assert.equal(pinClickPermissions(pin,true).view,true);
  assert.equal(pinClickPermissions({...pin,reveals:[{id:"a",text:"x"}]},false).view,true);
});
test("a published image alone opens the notes for players",()=>{
  const view=image=>pinClickPermissions({published:true,image},false).view;
  assert.equal(view("worlds/x/a.webp"),true);
  assert.equal(view("javascript:alert(1)"),false);
  assert.equal(view(""),false);
});
test("backup merges secrets, keeps local versions and accepts older files",()=>{
  const existing={"w:s":{p:[local[0]]}};
  assert.equal(mergeSecretBackup(existing,{drafts:{}}),existing);
  const result=mergeSecretBackup(existing,{secrets:{"w:s":{p:[{...local[0],text:"Other"},local[1]]}}});
  assert.deepEqual(result["w:s"].p,local);
  assert.equal(existing["w:s"].p.length,1);
  for(const secrets of [null,[],{"bad key":{}},{"w:s":{p:"x"}}])assert.throws(()=>mergeSecretBackup(existing,{secrets}));
});

test("empty editor output counts as blank, tables and images do not",()=>{
  for(const text of ["","  ","<p></p>","<p>&nbsp;<br></p>"])assert.equal(isBlank(text),true,text);
  for(const text of ["<3","a","<table><tr><td></td></tr></table>",'<p><img src="a.png"></p>'])assert.equal(isBlank(text),false,text);
  assert.equal(normalizePin({description:"<p></p>"}).description,"");
});
test("journal pages hold public data only",()=>{
  const pin={id:"p",description:"D",image:"a%20b.webp",reveals:[{id:"a",text:"Cult",condition:"DC 15"}],secrets:local};
  const pages=journalPages(pin,{description:"Desc",image:"Img",discovery:"Found"});
  assert.deepEqual(pages.map(p=>p.flags["arkhron-hexes-horizons"].role),["image","description","secret:a"]);
  assert.doesNotMatch(JSON.stringify(pages),/DC 15|Cellar|Visited/);
  assert.equal(journalPages({...pin,image:"https://x.y/no-extension"},{}).length,2);
});
test("map position is relative to the scene rectangle and stays inside it",()=>{
  const rect={x:100,y:100,width:1000,height:500};
  assert.deepEqual(mapPosition({x:600,y:350},rect),{left:50,top:50});
  assert.deepEqual(mapPosition({x:0,y:9999},rect),{left:0,top:100});
});
