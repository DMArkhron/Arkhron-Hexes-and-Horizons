/** As tabelas do módulo: carregar o arquivo do idioma e copiar para o mundo. */
import { ALL_TYPES, BY_TERRAIN, ID, TERRAINS, hasOwnTable } from "./catalog.mjs";
import { documentClass } from "./compat.mjs";
import { foundryResult, parseLibrary, parseList, parseRef } from "./model.mjs";
import { esc, t } from "./ui.mjs";

/** Idiomas com tabelas próprias. Para acrescentar um: crie data/tables/<idioma>.txt e ponha o código aqui. */
const TABLE_LANGUAGES = ["pt-BR"];
let library = null;

export async function loadLibrary() {
  const lang = TABLE_LANGUAGES.includes(game.i18n.lang) ? game.i18n.lang : TABLE_LANGUAGES[0];
  const response = await fetch(foundry.utils.getRoute(`modules/${ID}/data/tables/${lang}.txt`));
  if (!response.ok) throw new Error(`${response.status}`);
  library = parseLibrary(await response.text());
}
export const tablesTranslated = () => TABLE_LANGUAGES.includes(game.i18n.lang);

export const libraryRows = ref => {
  const parsed = parseRef(ref);
  return (parsed && library?.[`${parsed.group}/${parsed.type}`]) ?? null;
};

export function libraryName(ref) {
  const { group, type } = parseRef(ref);
  return Object.hasOwn(TERRAINS, group) ? `${t(`Types.${type}`)}: ${t(`Terrains.${group}`)}` : t(`Types.${type}`);
}
export const libraryGroups = type => [...(BY_TERRAIN.includes(type) ? [] : ["any"]), ...Object.keys(TERRAINS).filter(terrain => hasOwnTable(terrain, type))];
export const libraryTypes = () => Object.keys(ALL_TYPES);

async function folder() {
  const name = "Arkhron — Hexes & Horizons";
  return game.folders.find(f => f.type === "RollTable" && f.name === name) ?? documentClass("Folder").create({ name, type: "RollTable" });
}

/** Cria uma tabela do Foundry, que os jogadores não veem. `rows`: { range, html }. */
async function createTable(name, rows) {
  return documentClass("RollTable").create({
    name, folder: (await folder()).id, formula: `1d${rows.at(-1).range[1]}`, ownership: { default: 0 },
    results: rows.map(({ range, html }) => ({ type: "text", name: "", description: html, range, weight: range[1] - range[0] + 1 }))
  });
}

/** Cópia editável de uma tabela do módulo. */
export const copyToWorld = ref => createTable(libraryName(ref), libraryRows(ref).map((row, n) => ({ range: [n + 1, n + 1], html: foundryResult(row) })));

export const createFromList = (name, list) => createTable(name, parseList(list).map(({ range, text }) => ({ range, html: esc(text) })));
