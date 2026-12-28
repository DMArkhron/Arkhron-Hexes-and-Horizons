import test from "node:test";
import assert from "node:assert/strict";
import {safeImageUrl,scenePinsChanged,mergeDraftBackup} from "../scripts/pin-model.mjs";
import {readFileSync} from "node:fs";
import {translationKeys} from "../scripts/pin-i18n.mjs";

const id="arkhron-hexes-horizons";
test("only changes to pin flags rebuild the active scene markers",()=>{
  assert.equal(scenePinsChanged({darkness:.5},id),false);
  assert.equal(scenePinsChanged({flags:{[id]:{unrelated:true}}},id),false);
  for(const changes of [{flags:{[id]:{pins:[]}}},{["flags."+id+".pins"]:[]},{flags:{["-="+id]:null}},{flags:{[id]:{"-=pins":null}}}])assert.equal(scenePinsChanged(changes,id),true);
});
test("image URLs accept local paths, HTTP and HTTPS",()=>{
  assert.equal(safeImageUrl("worlds/x/a.webp"),"worlds/x/a.webp");
  assert.equal(safeImageUrl("https://example.org/a.webp"),"https://example.org/a.webp");
  assert.equal(safeImageUrl("http://example.org/a"),"http://example.org/a");
  for(const url of ["//example.org/a","data:x","javascript:alert(1)","file:///a","blob:x","https://"])assert.equal(safeImageUrl(url),"");
});
test("backup import preserves local IDs and rejects malformed records",()=>{
  const pin={id:"old",name:"local",x:1,y:2};
  const key="world:scene";
  const existing={[key]:[pin]};
  const result=mergeDraftBackup(existing,{module:id,drafts:{[key]:[{...pin,name:"remote"},{...pin,id:"new"}]}},id);
  assert.equal(result[key].length,2);
  assert.equal(mergeDraftBackup({},{module:"arkhron-map-pins",drafts:{[key]:[pin]}},id)[key].length,1);
  assert.equal(result[key][0],pin);
  assert.equal(existing[key].length,1);
  assert.throws(()=>mergeDraftBackup(existing,{module:id,drafts:{[key]:[null]}},id));
});
test("literal script translation keys exist",()=>{
  const source=readFileSync(new URL("../scripts/pins.mjs",import.meta.url),"utf8");
  for(const [,key] of source.matchAll(/\["(?:|public|draft)","([^"]+)"/g))assert.ok(translationKeys.includes(key),key);
  for(const [,key] of source.matchAll(/\btr\("([^"]+)"\)/g))assert.ok(translationKeys.includes(key),key);
});
