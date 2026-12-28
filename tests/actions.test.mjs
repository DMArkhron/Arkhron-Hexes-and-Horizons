/** O Foundry trata estes nomes de ação por conta própria: um botão nosso com eles não responde. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const RESERVED = ["close", "tab", "toggleControls"];
test("nenhum botão usa nome de ação reservado pelo Foundry", () => {
  for (const folder of ["scripts", "templates"]) {
    const root = new URL(`../${folder}/`, import.meta.url);
    for (const file of readdirSync(root)) {
      const source = readFileSync(new URL(file, root), "utf8");
      for (const name of RESERVED) assert.ok(!source.includes(`data-action="${name}"`), `${folder}/${file}: ${name}`);
    }
  }
});
