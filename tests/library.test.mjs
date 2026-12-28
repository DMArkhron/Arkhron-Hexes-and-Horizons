import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ALL_TYPES, BY_TERRAIN, OWN_WEATHER, ROLES, TERRAINS } from "../scripts/catalog.mjs";
import { foundryResult, parseLibrary, splitScene } from "../scripts/model.mjs";

const root = new URL("../", import.meta.url);
for (const file of readdirSync(new URL("data/tables", root))) {
  test(`tabelas ${file}: 81 tabelas com 12 resultados, papéis e dados válidos`, () => {
    const library = parseLibrary(readFileSync(new URL(`data/tables/${file}`, root), "utf8"));
    const expected = [...Object.keys(TERRAINS).flatMap(t => BY_TERRAIN.map(type => `${t}/${type}`)), ...OWN_WEATHER.map(t => `${t}/weather`),
      ...Object.keys(ALL_TYPES).filter(type => !BY_TERRAIN.includes(type)).map(type => `any/${type}`)];
    assert.equal(expected.length, 81);
    assert.deepEqual(Object.keys(library).sort(), expected.sort());
    const seen = new Set();
    for (const [name, rows] of Object.entries(library)) {
      assert.equal(rows.length, 12, name);
      for (const { scene, note } of rows) {
        assert.ok(scene && note, `${name}: ${scene}`);
        assert.ok(!seen.has(scene), `repetido: ${scene}`);
        seen.add(scene);
        assert.ok(!/[{}[\]|]/.test(note.replace(/\{\w+:[^}]+\}|\[\[[^\]]+\]\]/g, "")), `nota: ${note}`);
        for (const part of [...splitScene(scene), ...splitScene(note)]) {
          if (part.role) assert.ok(Object.hasOwn(ROLES, part.role), part.role);
          else if (part.roll) assert.match(part.roll, /^\d+d\d+(\+\d+)?$/);
          else assert.doesNotMatch(part.text, /[{}[\]|]/, scene);
        }
      }
      if (name.endsWith("/encounter")) assert.ok(rows.every(r => /\{\w+:/.test(r.scene + r.note)), name);
    }
  });
}

test("os 7 idiomas têm as mesmas chaves e os mesmos espaços a preencher", () => {
  const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[p + k, v]] : flat(v, `${p}${k}.`)));
  const all = Object.fromEntries(readdirSync(new URL("lang", root)).map(f => [f, new Map(flat(JSON.parse(readFileSync(new URL(`lang/${f}`, root), "utf8"))))]));
  assert.equal(Object.keys(all).length, 7);
  const base = all["pt-BR.json"];
  for (const [file, map] of Object.entries(all)) {
    assert.deepEqual([...map.keys()], [...base.keys()], file);
    for (const [key, value] of map) assert.ok(value.trim(), `${file} ${key}`);
  }
  const used = readdirSync(new URL("scripts", root)).map(f => readFileSync(new URL(`scripts/${f}`, root), "utf8")).join("\n");
  for (const [, key] of used.matchAll(/(?:\bt|notify)\((?:"[a-z]+", )?"([A-Z][\w.]*)"/g)) assert.ok(base.has(`AHA.${key}`), key);
});

test("o compêndio vai no pacote, com o mesmo texto das tabelas", () => {
  const { packs, packFolders, id } = JSON.parse(readFileSync(new URL("module.json", root), "utf8"));
  assert.equal(id, "arkhron-hexes-horizons");
  assert.deepEqual([packs[0].name, packs[0].type, packs[0].ownership.PLAYER], ["hexes-horizons-tables", "RollTable", "NONE"]);
  assert.deepEqual(packFolders[0].packs, ["hexes-horizons-tables"]);
  assert.ok(readdirSync(new URL(packs[0].path, root)).includes("CURRENT"));
  assert.equal(foundryResult({ scene: "[[1d4]] {pack:lobos} & cia", note: "Fogem" }), '<p>[[1d4]] @HexRole[pack]{lobos} &amp; cia</p><section class="secret"><p>Fogem</p></section>');
});
