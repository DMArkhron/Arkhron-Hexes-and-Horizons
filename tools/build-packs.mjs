/**
 * Gera packs/hexes-horizons-tables a partir de data/tables/pt-BR.txt. Rode depois de mudar as tabelas:
 *   npm i @foundryvtt/foundryvtt-cli   (em uma pasta fora do módulo)
 *   NODE_PATH=<essa pasta>/node_modules node tools/build-packs.mjs
 */
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ALL_TYPES, TERRAINS } from "../scripts/catalog.mjs";
import { foundryResult, parseLibrary } from "../scripts/model.mjs";

const require = createRequire(import.meta.url), root = fileURLToPath(new URL("..", import.meta.url));
const { compilePack } = await import(pathToFileURL(require.resolve("@foundryvtt/foundryvtt-cli")));
const { AHA } = JSON.parse(readFileSync(join(root, "lang/pt-BR.json"), "utf8"));
const library = parseLibrary(readFileSync(join(root, "data/tables/pt-BR.txt"), "utf8"));

// Ids fixos: quem ligou uma região a uma tabela do compêndio não perde a ligação na próxima versão.
// O prefixo é o do nome antigo do módulo, para os ids não mudarem.
const id = text => createHash("sha256").update(`hex-atlas:${text}`).digest("base64url").replace(/[-_]/g, "x").slice(0, 16);
const stats = { coreVersion: "13.351", systemId: null, systemVersion: null, createdTime: 0, modifiedTime: 0, lastModifiedBy: null, compendiumSource: null, duplicateSource: null, exportSource: null };
const COLORS = { forest: "#2f5d3a", jungle: "#1f5a45", plains: "#6b6426", hills: "#5e4a2c", mountain: "#4a4c58", swamp: "#3d4f38", desert: "#7a5a20", wasteland: "#54473d", volcanic: "#7a2f1c", tundra: "#4d6b7a", coast: "#6e6340", water: "#2b5a7a", sea: "#223f78", urban: "#6b4040", underdark: "#46305f", fey: "#7a3a6b", shadow: "#33333c", any: "#5a4312" };

const docs = [];
["any", ...Object.keys(TERRAINS)].forEach((group, n) => docs.push({
  _id: id(`folder/${group}`), _key: `!folders!${id(`folder/${group}`)}`, name: group === "any" ? "Gerais (todos os terrenos)" : AHA.Terrains[group],
  type: "RollTable", folder: null, sorting: "m", sort: (n + 1) * 100000, color: COLORS[group], description: "", flags: {}, _stats: stats
}));
for (const [name, rows] of Object.entries(library)) {
  const [group, type] = name.split("/"), table = id(name);
  docs.push({
    _id: table, _key: `!tables!${table}`, name: group === "any" ? AHA.Types[type] : `${AHA.Types[type]}: ${AHA.Terrains[group]}`,
    img: "icons/svg/d20-grey.svg", description: "", formula: `1d${rows.length}`, replacement: true, displayRoll: true,
    folder: id(`folder/${group}`), sort: (Object.keys(ALL_TYPES).indexOf(type) + 1) * 100000, ownership: { default: 0 }, flags: {}, _stats: stats,
    results: rows.map((row, n) => {
      const result = id(`${name}/${n}`);
      return { _id: result, _key: `!tables.results!${table}.${result}`, type: "text", name: "", img: null, description: foundryResult(row), documentUuid: null, weight: 1, range: [n + 1, n + 1], drawn: false, flags: {}, _stats: stats };
    })
  });
}
if (new Set(docs.map(doc => doc._id)).size !== docs.length) throw new Error("ids repetidos");

const source = mkdtempSync(join(tmpdir(), "hex-atlas-")), target = join(root, "packs/hexes-horizons-tables");
for (const doc of docs) writeFileSync(join(source, `${doc._id}.json`), JSON.stringify(doc));
rmSync(target, { recursive: true, force: true });
mkdirSync(join(root, "packs"), { recursive: true });
await compilePack(source, target, { log: false });
rmSync(source, { recursive: true });
console.log(`${docs.length} documentos`);
