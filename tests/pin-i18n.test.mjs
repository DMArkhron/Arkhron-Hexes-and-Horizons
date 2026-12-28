import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {LANGUAGES,translate,translationKeys,hasTranslation} from "../scripts/pin-i18n.mjs";
test("all seven locales have a value for every declared key",()=>{
 assert.deepEqual(Object.keys(LANGUAGES),["pt-BR","en","es","ru","de","fr","it"]);
 for(const key of translationKeys)for(const language of Object.keys(LANGUAGES))assert.ok(hasTranslation(key,language),key+" "+language);
 assert.equal(translate("Custom user content","ru"),"Custom user content");
 assert.equal(translate(translationKeys[0],"pt-BR"),translationKeys[0]);
});
test("template translation keys are registered",()=>{
 for(const name of ["atlas.hbs","editor.hbs","content.hbs","detail.hbs"]){const source=readFileSync(new URL("../templates/"+name,import.meta.url),"utf8");const matches=[...source.matchAll(/\{\{ahpT "([^"]+)"/g)];assert.ok(matches.length>0,name);for(const match of matches)assert.ok(translationKeys.includes(match[1]),match[1]);}
});

test("every module text exists in the seven languages, with the same placeholders",()=>{
 const flat=(o,p="")=>Object.entries(o).flatMap(([k,v])=>typeof v==="object"?flat(v,p+k+"."):[[p+k,v]]);
 const load=l=>new Map(flat(JSON.parse(readFileSync(new URL(`../lang/${l}.json`,import.meta.url),"utf8"))));
 const marks=v=>(v.match(/\{\w+\}/g)??[]).sort().join();
 const base=load("pt-BR");
 for(const l of Object.keys(LANGUAGES)){const other=load(l);assert.deepEqual([...other.keys()].sort(),[...base.keys()].sort(),l);for(const [k,v] of other){assert.ok(v.trim(),l+k);assert.equal(marks(v),marks(base.get(k)),l+" "+k);}}
 const code=["main","editor","card","legacy","forms","roll","cast","tables","library","atlas","ui"].map(f=>readFileSync(new URL(`../scripts/${f}.mjs`,import.meta.url),"utf8")).join("\n");
 for(const [,key] of code.matchAll(/\bt\("([\w.]+)"/g))assert.ok(base.has("AHA."+key),key);
 for(const [,key] of code.matchAll(/notify\("\w+", "([\w.]+)"/g))assert.ok(base.has("AHA."+key),key);
});
