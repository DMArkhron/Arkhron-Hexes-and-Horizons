import test from "node:test";
import assert from "node:assert/strict";
import {pinClickPermissions} from "../scripts/pin-model.mjs";

test("players open published pins with something to read; the GM opens and edits all",()=>{
  const pin={published:true,description:"A dungeon entrance"};
  assert.deepEqual(pinClickPermissions(pin,false),{view:true,edit:false});
  assert.deepEqual(pinClickPermissions(pin,true),{view:true,edit:true});
  assert.deepEqual(pinClickPermissions({...pin,published:false},false),{view:false,edit:false});
  assert.deepEqual(pinClickPermissions({...pin,published:false},true),{view:true,edit:true});
  assert.deepEqual(pinClickPermissions({...pin,description:" "},false),{view:false,edit:false});
  assert.deepEqual(pinClickPermissions({...pin,description:" "},false,false,true),{view:true,edit:false});
  assert.deepEqual(pinClickPermissions(pin,true,true),{view:false,edit:false});
});
