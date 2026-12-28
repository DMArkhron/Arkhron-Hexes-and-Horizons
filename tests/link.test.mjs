import test from "node:test";
import assert from "node:assert/strict";
import { hexGrid } from "./hexgrid.mjs";
import { filePins, hexOf, mergeContent, pinsByHex } from "../scripts/link.mjs";
import { exportFile, importFile, readMap } from "../scripts/model.mjs";

const grid = hexGrid({ size: 100 }), at = (i, j, dx = 0) => { const c = grid.getCenterPoint({ i, j }); return { x: c.x + dx, y: c.y }; };

test("a posição liga o pin ao hexágono, mesmo fora do centro", () => {
  assert.equal(hexOf(at(3, 4), grid), "3_4");
  assert.equal(hexOf(at(3, 4, 30), grid), "3_4");
  assert.equal(hexOf(at(3, 4), { ...grid, isHexagonal: false }), null);
  assert.equal(hexOf({}, grid), null);
});

test("vários pins no mesmo hexágono: nenhum some e o principal vem primeiro", () => {
  const pins = [{ id: "c", main: false, ...at(1, 1, 20) }, { id: "b", main: false, ...at(1, 1) }, { id: "z", main: false, ...at(2, 2) }];
  const ids = list => list.map(p => p.id);
  assert.deepEqual(ids(pinsByHex(pins, grid).get("1_1")), ["b", "c"]);
  assert.deepEqual(ids(pinsByHex([...pins].reverse(), grid).get("1_1")), ["b", "c"]);
  assert.deepEqual(ids(pinsByHex(pins.map(p => ({ ...p, main: p.id === "c" })), grid).get("1_1")), ["c", "b"]);
  assert.equal([...pinsByHex(pins, grid).values()].flat().length, 3);
});

test("juntar hexágono e pin não perde texto nem imagem", () => {
  const detail = { text: "Arco de pedra", image: "arco.webp", revealed: true };
  assert.deepEqual(mergeContent(null, detail), { description: "Arco de pedra", image: "arco.webp", secret: "" });
  const both = mergeContent({ description: "Vila", image: "vila.webp", published: true }, detail);
  assert.match(both.description, /Vila.*Arco de pedra.*arco\.webp/s);
  assert.equal(both.image, "vila.webp");
  assert.equal(mergeContent({ description: "", image: "", published: false }, detail).image, "arco.webp");
  assert.deepEqual(mergeContent({ description: "Vila", image: "" }, null), { description: "Vila", image: "", secret: "" });
});

test("texto oculto do hexágono não vaza na descrição de um pin publicado: vira segredo", () => {
  const out = mergeContent({ description: "Vila", image: "", published: true }, { text: "Culto no porão", image: "culto.webp", revealed: false });
  assert.equal(out.description, "Vila");
  assert.equal(out.image, "");
  assert.match(out.secret, /Culto no porão.*culto\.webp/s);
});

test("arquivo exportado leva os pins e volta igual; o do Hex Frontiers também abre", () => {
  const map = readMap({ grid: { type: 2, size: 100, x: 0, y: 0 }, zones: { a: { name: "Norte", color: "#112233", cells: "1_1 1_2" } }, details: { "1_1": { text: "<p>Oi</p>" } } });
  const file = exportFile(map, { pins: [{ id: "p", x: 1, y: 2, published: true }, { id: "", x: 1, y: 2 }, null], secrets: { p: [{ id: "s", condition: "CD 15", text: "Segredo" }] } });
  assert.deepEqual(importFile(file), map);
  const [entry, ...rest] = filePins(JSON.parse(file));
  assert.equal(rest.length, 0);
  assert.equal(entry.published, true);
  assert.equal(entry.secrets[0].condition, "CD 15");
  assert.deepEqual(importFile(file.replace("arkhron-hexes-horizons", "arkhron-hex-frontiers")), map);
  assert.deepEqual(filePins({}), []);
});
