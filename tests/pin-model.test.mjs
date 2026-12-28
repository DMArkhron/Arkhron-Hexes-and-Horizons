import {test} from "node:test";
import assert from "node:assert/strict";
import {markerScale,playersSeeMap,scenePinsChanged,normalizePin,replacePin,removePin,visiblePins,CATEGORIES,nativeIconKey,projectPoint,placementPoint} from "../scripts/pin-model.mjs";
test("normalize categories, coordinates, color and size",()=>{
  const p=normalizePin({id:"test",category:"village",x:123.3,y:45.9,color:"invalid",size:999,name:"  Faren's Rest  "});
  assert.equal(p.name,"Faren's Rest");assert.equal(p.x,123.3);assert.equal(p.y,45.9);assert.equal(p.color,CATEGORIES.village.color);assert.equal(p.size,72);
});
test("drafts are only included for GM; visibility and dedup",()=>{
  const published=[{id:"a",name:"Public"}],draft=[{id:"b",name:"Hidden"},{id:"a",name:"duplicate"}];
  assert.deepEqual(visiblePins(published,draft,false).map(p=>p.id),["a"]);
  assert.deepEqual(visiblePins(published,draft,true).map(p=>p.id),["a","b"]);
  assert.deepEqual(visiblePins(published,draft,true,false),[]);
});
test("edit and remove never mutate original list",()=>{
  const a=[{id:"a",name:"City"}];
  const b=replacePin(a,{id:"a",name:"New City",category:"city"});
  assert.equal(a[0].name,"City");assert.equal(b.length,1);assert.equal(b[0].name,"New City");assert.deepEqual(removePin(b,"a"),[]);
});
test("existing pins use native category icons and new selections persist",()=>{
  const icons={Village:"village.svg",Castle:"castle.svg",Bridge:"bridge.svg"};
  assert.equal(nativeIconKey(normalizePin({category:"village"}),icons),"Village");
  assert.equal(nativeIconKey(normalizePin({category:"village",iconKey:"Bridge"}),icons),"Bridge");
  assert.equal(nativeIconKey(normalizePin({category:"village",iconKey:"invalid"}),icons),"Village");
  assert.equal(replacePin([],{id:"a",iconKey:"Bridge"})[0].iconKey,"Bridge");
});
test("camera translation and zoom change screen coordinates without moving pin",()=>{
  const pin={x:100,y:200};
  assert.deepEqual(projectPoint(pin,{x:20,y:30},{x:21,y:30},{x:20,y:31}),{x:120,y:230});
  assert.deepEqual(projectPoint(pin,{x:-10,y:50},{x:-8,y:50},{x:-10,y:52}),{x:190,y:450});
  assert.deepEqual(pin,{x:100,y:200});
});
test("old pins keep their icon and are not main until linked",()=>{
  const p=normalizePin({id:"a"});assert.equal(p.marker,true);assert.equal(p.main,false);
  assert.equal(normalizePin({marker:false,main:true}).marker,false);
});
test("moving preserves marker identity, metadata and icon",()=>{
  const previous=normalizePin({id:"a",name:"Vila",category:"village",x:10,y:20,iconKey:"Village",description:"Público"});
  const moved=replacePin([previous],{...previous,x:90,y:120});
  assert.equal(moved.length,1);
  assert.deepEqual(moved[0],{...previous,x:90,y:120});
  assert.deepEqual(removePin(moved,"a"),[]);
});
test("placement supports free, square and hex centers using the native grid",()=>{
  const p={x:123,y:87};
  const square={isGridless:false,getCenterPoint:({x,y})=>({x:Math.floor(x/100)*100+50,y:Math.floor(y/100)*100+50})};
  const hex={isGridless:false,getCenterPoint:()=>({x:130.5,y:80})};
  assert.deepEqual(placementPoint(p,"free",square),p);
  assert.deepEqual(placementPoint(p,"center",square),{x:150,y:50});
  assert.deepEqual(placementPoint(p,"center",hex),{x:130.5,y:80});
  assert.deepEqual(placementPoint(p,"center",{isGridless:true,getCenterPoint:()=>{throw Error("gridless")}}),p);
  assert.deepEqual(placementPoint(p,"center",null),p);
});

test("pins follow the map: smaller on screen when zoomed out, same share of the hex",()=>{
  const at=(zoom,o={})=>markerScale({mode:"map",zoom,grid:100,hexagonal:true,width:9000,height:6000,...o});
  assert.equal(at(.2),at(2));
  assert.equal(at(.2)*32,50);
  assert.equal(at(1,{percent:200}),at(1)*2);
  assert.equal(at(1,{hexagonal:false})*32,112.5);
  assert.equal(at(1,{hexagonal:false,width:1000,height:800})*32,50);
  assert.equal(markerScale({mode:"screen",zoom:.5}),2);
});
test("players only get the map image by GM choice or where nothing is hidden",()=>{
  assert.equal(playersSeeMap({tokenVision:true}),false);
  assert.equal(playersSeeMap({}),false);
  assert.equal(playersSeeMap({tokenVision:false}),true);
  assert.equal(playersSeeMap({tokenVision:false,explorer:true}),false);
  assert.equal(playersSeeMap({choice:true,tokenVision:true}),true);
  assert.equal(playersSeeMap({choice:false,tokenVision:false}),false);
  assert.equal(scenePinsChanged({flags:{x:{playerMap:true}}},"x"),true);
});
