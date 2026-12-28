import test from "node:test";
import assert from "node:assert/strict";
import { MARKS, MARK_GROUPS } from "../scripts/catalog.mjs";
import { canSee, cleanDetail, cleanZone, cloneMap, emptyMap, exportFile, hexCard, hexTables, importFile, mapChanges, parseList, readMap, sameGrid, splitScene, writeMap, toggleMark } from "../scripts/model.mjs";
import { HexMath, insetLine, keyOf } from "../scripts/hexmath.mjs";
import { hexGrid } from "./hexgrid.mjs";

const grid = { type: 2, size: 100, x: 0, y: 0 };
const zone = (extra = {}) => cleanZone({ name: "Costa", color: "#AA00ff", visible: true, values: ["Aliança"], ...extra });
const make = (extra = {}) => ({ ...emptyMap(grid, ["Governo"]), zones: { a: zone(), b: zone({ name: "Mata", visible: false }) }, hexes: { "1_2": "a", "-1_3": "a", "4_4": "b" }, ...extra });

test("gravar e ler devolve o mesmo mapa", () => {
  const map = make({ details: { "1_2": cleanDetail({ revealed: true, text: " oi ", marks: ["fort", "fort", "constructor"] }) } });
  assert.deepEqual(readMap(JSON.parse(JSON.stringify(writeMap(map)))), map);
  assert.deepEqual(map.details["1_2"].marks, ["fort"]);
  assert.equal(map.zones.a.color, "#aa00ff");
});

test("dado ruim é ignorado sem travar o resto", () => {
  const raw = writeMap(make());
  raw.zones["<b>"] = raw.zones.a;
  raw.zones.c = { name: "x", color: "red" };
  raw.zones.d = null;
  raw.zones.a.cells += " lixo 9_9 constructor";
  raw.details = { x: { text: "a" }, "1_1": 3, "1_2": null };
  const map = readMap(raw);
  assert.deepEqual(Object.keys(map.zones), ["a", "b"]);
  assert.equal(map.hexes["9_9"], "a");
  assert.equal(map.hexes.lixo, undefined);
  assert.deepEqual(map.details, {});
  assert.deepEqual(readMap(undefined).zones, {});
});

test("só endereços seguros de imagem e tabela", () => {
  const pick = extra => { const z = zone(extra); return [z.image, z.tables.encounter]; };
  const table = encounter => ({ encounter });
  assert.deepEqual(pick({ image: "worlds/x/a b.webp", tables: table("RollTable.abc") }), ["worlds/x/a b.webp", "RollTable.abc"]);
  assert.deepEqual(pick({ image: "https://a.b/c.png", tables: table("Compendium.m.p.RollTable.x") }), ["https://a.b/c.png", "Compendium.m.p.RollTable.x"]);
  assert.deepEqual(pick({ image: "javascript:alert(1)", tables: table("Actor.abc") }), ["", ""]);
  assert.deepEqual(pick({ image: "data:image/svg+xml,x", tables: table("lib:forest/encounter") }), ["", ""]);
});

test("grava só o que mudou; o que saiu vira null", () => {
  const before = make({ details: { "1_2": cleanDetail({ text: "x" }) } }), after = cloneMap(before);
  assert.deepEqual(mapChanges(before, after), {});
  after.hexes["5_5"] = "a";
  assert.deepEqual(Object.keys(mapChanges(before, after)), ["zones.a"]);
  delete after.zones.b; delete after.hexes["4_4"]; delete after.details["1_2"];
  const changes = mapChanges(before, after);
  assert.equal(changes["zones.b"], null);
  assert.equal(changes["details.1_2"], null);
  assert.equal(before.hexes["5_5"], undefined);
});

test("hex vence região; tabela própria vence terreno; jogador não recebe o que não foi revelado", () => {
  const detail = extra => ({ "1_2": cleanDetail({ image: "h.png", terrain: "water", tables: { track: "RollTable.t" }, text: "oi", marks: ["fort"], ...extra }) });
  const base = { ...make(), zones: { a: zone({ image: "r.png", terrain: "forest", tables: { encounter: "RollTable.r" } }) }, hexes: { "1_2": "a", "2_2": "a" } };
  const map = { ...base, details: detail() };
  const tables = hexTables(map, "1_2");
  assert.equal(tables.encounter, "lib:water/encounter");
  assert.equal(tables.track, "RollTable.t");
  assert.equal(tables.weather, "lib:any/weather");
  assert.equal(tables.camp, "lib:any/camp");
  assert.equal(hexTables(map, "2_2").encounter, "RollTable.r");
  const player = hexCard(map, "1_2", false);
  assert.deepEqual([player.image, player.terrain, player.text, player.marks, player.tables], ["r.png", "forest", "", [], {}]);
  const open = hexCard({ ...base, details: detail({ revealed: true }) }, "1_2", false);
  assert.deepEqual([open.image, open.terrain, open.text, open.marks, open.tables], ["h.png", "water", "oi", ["fort"], {}]);
  assert.deepEqual(hexTables(make(), "1_2"), {});
});

test("quem vê o hex", () => {
  const map = make(), see = (key, gm, explored) => canSee(map, key, { gm, explored });
  assert.deepEqual([see("1_2", false), see("4_4", false), see("9_9", false), see("9_9", true), see("4_4", true)], [true, false, false, false, true]);
  assert.deepEqual([see("1_2", false, false), see("4_4", false, true)], [false, true]);
});

test("arquivo: ida e volta, recusas e importação do Fronteiras por Hex", () => {
  assert.deepEqual(importFile(exportFile(make())), make());
  const refused = (json, reason) => assert.throws(() => importFile(json), { message: reason });
  refused("{", "Json"); refused("null", "Unknown"); refused('{"zones":{}}', "Unknown"); refused(" ".repeat(5 * 1024 * 1024 + 1), "Big");
  refused(JSON.stringify({ module: "arkhron-hexes-horizons", version: 2, zones: {} }), "Newer");
  const theirs = { version: 1, grid, fields: { f1: "Governo", f3: "Terreno" },
    zones: { z: { name: "Bosque", color: "#00ff00", visible: true, values: { f1: "Clã", f3: "Mata" }, terrain: "floresta", table: "Compendium.fronteiras-hex.biblioteca.RollTable.x", tables: { perigo: "RollTable.p" } } },
    hexes: { "3_3": "z" }, details: { "3_3": { revealed: true, playerText: "Olá", icons: ["hazard", "fort"], terrain: "riolago" } } };
  const map = importFile(JSON.stringify(theirs));
  assert.deepEqual(map.fields.slice(0, 3), ["Governo", "", "Terreno"]);
  assert.deepEqual([map.zones.z.terrain, map.zones.z.values[2], map.zones.z.tables.encounter, map.zones.z.tables.hazard], ["forest", "Mata", "", "RollTable.p"]);
  assert.deepEqual([map.hexes["3_3"], map.details["3_3"].text, map.details["3_3"].marks, map.details["3_3"].terrain], ["z", "Olá", ["danger", "fort"], "water"]);
});

test("lista colada vira faixas só quando faz sentido", () => {
  const rows = list => parseList(list).map(r => [...r.range, r.text]);
  assert.deepEqual(rows("1-3: Lobos\n\n4: Urso\r\n5–6 Nada"), [[1, 3, "Lobos"], [4, 4, "Urso"], [5, 6, "Nada"]]);
  assert.deepEqual(rows("01-95 Nada\n96-00 Dragão"), [[1, 95, "Nada"], [96, 100, "Dragão"]]);
  assert.deepEqual(rows("2-4 lobos\n1-6 goblins"), [[1, 1, "2-4 lobos"], [2, 2, "1-6 goblins"]]);
  assert.deepEqual(rows("1 urso\n2 lobos"), [[1, 1, "1 urso"], [2, 2, "2 lobos"]]);
  assert.deepEqual(rows("1-4 goblins"), [[1, 1, "1-4 goblins"]]);
});

test("texto com dados e papéis", () => {
  assert.deepEqual(splitScene("[[1d4+1]] {pack:lobos} uivam."), [{ roll: "1d4+1" }, { text: " " }, { role: "pack", text: "lobos" }, { text: " uivam." }]);
  assert.equal(sameGrid(grid, { ...grid }), true);
  assert.equal(sameGrid(null, grid), false);
});

for (const columns of [false, true]) for (const even of [false, true]) {
  const g = hexGrid({ size: 100, columns, even }), math = new HexMath(g), name = `${columns ? "colunas" : "linhas"} ${even ? "pares" : "ímpares"}`;
  test(`${name}: vizinhos, pincel e contorno contínuo`, () => {
    for (const key of ["5_5", "6_6", "0_0", "-1_3"]) {
      assert.deepEqual([0, 1, 2].map(r => math.disk(key, r).length), [1, 7, 19]);
      for (const { neighbor } of math.sides(key)) assert.ok(math.sides(neighbor).some(s => s.neighbor === key));
    }
    const block = Object.fromEntries(math.disk("5_5", 1).map(k => [k, "a"]));
    const shape = lines => lines.map(l => [l.closed, l.sides.length]);
    assert.deepEqual(shape(math.outlines({ "5_5": "a" }).a), [[true, 6]]);
    assert.deepEqual(shape(math.outlines(block).a), [[true, 18]]);
    const hole = math.outlines({ ...block, "5_5": "b" });
    assert.deepEqual(shape(hole.a).sort((x, y) => x[1] - y[1]), [[true, 6], [true, 18]]);
    assert.deepEqual(shape(hole.b), [[true, 6]]);
    // Parte escondida do jogador: a linha fica aberta e não denuncia o que ele não vê.
    const partial = math.outlines(block, key => key === "5_5" || key === math.sides("5_5")[0].neighbor).a;
    assert.ok(partial.every(l => !l.closed) && partial.reduce((n, l) => n + l.sides.length, 0) === 3);
  });
  test(`${name}: a linha fica dentro da região, na distância pedida`, () => {
    const hexes = Object.fromEntries(math.disk("5_5", 1).map(k => [k, "a"]));
    for (const line of math.outlines(hexes).a) {
      const points = insetLine(line, 4);
      assert.equal(points.length, line.sides.length + 1);
      line.sides.forEach((side, n) => {
        const depth = p => (p[0] - side.a.x) * side.inward.x + (p[1] - side.a.y) * side.inward.y;
        assert.ok(Math.abs(depth(points[n]) - 4) < 0.05 && Math.abs(depth(points[n + 1]) - 4) < 0.05);
      });
      for (const [x, y] of points) assert.equal(hexes[keyOf(g.getOffset({ x, y }))], "a");
    }
  });
}

test("5.000 hexes redesenham em menos de um quadro", () => {
  const math = new HexMath(hexGrid({ size: 100 })), hexes = {};
  for (let i = 0; i < 50; i++) for (let j = 0; j < 100; j++) hexes[`${i}_${j}`] = `z${Math.floor(j / 10)}`;
  math.outlines(hexes);
  const start = performance.now();
  for (let n = 0; n < 10; n++) math.outlines(hexes);
  const ms = (performance.now() - start) / 10;
  console.log(`redesenho: ${ms.toFixed(1)} ms`);
  assert.ok(ms < 16);
});

test("clima próprio só nos terrenos que têm; os outros usam o geral", () => {
  const at = terrain => hexTables(readMap({ zones: { a: { name: "N", color: "#112233", terrain, cells: "1_1" } } }), "1_1");
  assert.deepEqual([at("underdark").weather, at("underdark").hazard, at("underdark").camp], ["lib:underdark/weather", "lib:underdark/hazard", "lib:any/camp"]);
  assert.deepEqual([at("jungle").weather, at("jungle").encounter], ["lib:any/weather", "lib:jungle/encounter"]);
  assert.equal(at("inexistente").weather, undefined);
});

test("carimbar põe, tira e não deixa detalhe vazio para trás", () => {
  const map = readMap({ zones: { a: { name: "N", color: "#112233", cells: "1_1" } }, details: { "1_1": { text: "Oi" } } });
  toggleMark(map, "1_1", "ruin");
  assert.deepEqual([map.details["1_1"].marks, map.details["1_1"].text, map.details["1_1"].revealed], [["ruin"], "Oi", false]);
  toggleMark(map, "1_1", "ruin");
  assert.deepEqual(map.details["1_1"].marks, []);
  toggleMark(map, "2_2", "cave"); toggleMark(map, "2_2", "cave");
  assert.ok(!("2_2" in map.details));
  assert.deepEqual(Object.values(MARK_GROUPS).flat().sort(), Object.keys(MARKS).sort());
});
