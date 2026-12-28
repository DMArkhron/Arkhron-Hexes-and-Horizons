/** Dados de uma cena: leitura, limpeza, diferença entre versões e regras. Sem dependência do Foundry. */
import { ALL_TYPES, GENERAL, ID, MARKS, OLD_ID, TERRAINS, TYPES, hasOwnTable } from "./catalog.mjs";
import { TEXT_LIMIT } from "./pin-model.mjs";

export const VERSION = 1;
export const FIELD_COUNT = 6;
export const MAX_FILE = 5 * 1024 * 1024;
const MAX_ZONES = 300, MAX_HEXES = 200_000;

const own = (object, key) => typeof key === "string" && Object.hasOwn(object, key);
const plain = value => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, max) => (["string", "number"].includes(typeof value) ? String(value).trim().slice(0, max) : "");
export const isKey = key => /^-?\d{1,5}_-?\d{1,5}$/.test(key);

/** Só caminho do Foundry ou http(s): nada de "javascript:" ou "data:". */
const image = value => { const path = text(value, 500); return /^https?:\/\//i.test(path) || !path.includes(":") ? path : ""; };
const tableUuid = value => { const uuid = text(value, 200); return /^(Compendium\.[\w-]+\.[\w-]+\.)?RollTable\.[\w-]+$/.test(uuid) ? uuid : ""; };

/** Todos os campos são sempre gravados, mesmo vazios: assim uma atualização nunca deixa restos do valor antigo. */
const shared = raw => ({
  image: image(raw.image),
  terrain: own(TERRAINS, raw.terrain) ? raw.terrain : "",
  tables: Object.fromEntries(Object.keys(TYPES).map(type => [type, tableUuid(raw.tables?.[type])]))
});

/** Região limpa, ou null quando falta nome ou cor. */
export function cleanZone(raw) {
  if (!plain(raw)) return null;
  const name = text(raw.name, 80), color = text(raw.color, 7).toLowerCase();
  if (!name || !/^#[0-9a-f]{6}$/.test(color)) return null;
  const values = Array.from({ length: FIELD_COUNT }, (_, n) => text(raw.values?.[n], 120));
  return { name, color, visible: raw.visible === true, values, ...shared(raw) };
}

export function cleanDetail(raw) {
  if (!plain(raw)) return null;
  const marks = Array.isArray(raw.marks) ? [...new Set(raw.marks)].filter(id => own(MARKS, id)) : [];
  const detail = { revealed: raw.revealed === true, text: text(raw.text, TEXT_LIMIT), marks, ...shared(raw) };
  const empty = !detail.revealed && !detail.text && !marks.length && !detail.image && !detail.terrain && !Object.values(detail.tables).some(Boolean);
  return empty ? null : detail;
}

const cleanGrid = raw => (plain(raw) && ["type", "size", "x", "y"].every(k => Number.isFinite(raw[k]))
  ? { type: raw.type, size: raw.size, x: raw.x, y: raw.y } : null);
export const sameGrid = (a, b) => !!a && !!b && ["type", "size", "x", "y"].every(k => a[k] === b[k]);

export const emptyMap = (grid, fields = []) => ({
  grid: cleanGrid(grid), fields: Array.from({ length: FIELD_COUNT }, (_, n) => text(fields[n], 40)), zones: {}, hexes: {}, details: {}
});

/** Lê o que está gravado na cena. O que não serve é ignorado, para um dado ruim não travar o mapa inteiro. */
export function readMap(raw) {
  const map = emptyMap(raw?.grid, raw?.fields ?? []);
  let zones = 0, hexes = 0;
  for (const [id, value] of Object.entries(raw?.zones ?? {})) {
    const zone = /^[A-Za-z0-9]{1,32}$/.test(id) && cleanZone(value);
    if (!zone || ++zones > MAX_ZONES) continue;
    map.zones[id] = zone;
    for (const key of text(value.cells, Infinity).split(" ")) {
      if (isKey(key) && ++hexes <= MAX_HEXES) map.hexes[key] = id;
    }
  }
  for (const [key, value] of Object.entries(raw?.details ?? {})) {
    const detail = isKey(key) && cleanDetail(value);
    if (detail) map.details[key] = detail;
  }
  return map;
}

/** Formato gravado: os hexes ficam dentro de cada região, em uma linha. */
export function writeMap(map) {
  const cells = {};
  for (const [key, id] of Object.entries(map.hexes)) (cells[id] ??= []).push(key);
  const zones = Object.fromEntries(Object.entries(map.zones).map(([id, zone]) => [id, { ...zone, cells: (cells[id] ?? []).join(" ") }]));
  return { version: VERSION, grid: map.grid, fields: map.fields, zones, details: map.details };
}

/** Põe ou tira uma marca de um hex. */
export function toggleMark(map, key, id) {
  const old = map.details[key] ?? {}, marks = old.marks ?? [];
  const detail = cleanDetail({ ...old, marks: marks.includes(id) ? marks.filter(mark => mark !== id) : [...marks, id] });
  if (detail) map.details[key] = detail;
  else delete map.details[key];
}

export const cloneMap = map => ({ ...map, zones: { ...map.zones }, hexes: { ...map.hexes }, details: { ...map.details } });

/**
 * Só o que mudou entre duas versões, como caminhos de atualização. Dois mestres em regiões diferentes não se atropelam.
 * O que saiu vira null, que funciona igual na V13 e na V14 (a sintaxe de apagar chaves mudou entre elas).
 */
export function mapChanges(before, after) {
  const a = writeMap(before), b = writeMap(after), changes = {};
  const differs = (x, y) => JSON.stringify(x) !== JSON.stringify(y);
  for (const part of ["grid", "fields"]) if (differs(a[part], b[part])) changes[part] = b[part];
  for (const part of ["zones", "details"]) {
    for (const key of new Set([...Object.keys(a[part]), ...Object.keys(b[part])])) {
      if (differs(a[part][key], b[part][key])) changes[`${part}.${key}`] = b[part][key] ?? null;
    }
  }
  return changes;
}

/* ---------- Arquivo ---------- */

/** `extra`: pins e segredos da cena. */
export const exportFile = (map, extra = {}) => JSON.stringify({ module: ID, ...writeMap(map), ...extra }, null, 1);

/** Lê um arquivo nosso ou exportado pelo Fronteiras por Hex. O motivo da recusa é uma chave de tradução. */
export function importFile(json) {
  if (typeof json !== "string" || json.length > MAX_FILE) throw new Error("Big");
  let raw;
  try { raw = JSON.parse(relink(json)); } catch { throw new Error("Json"); }
  if (!plain(raw) || !plain(raw.zones)) throw new Error("Unknown");
  if (raw.module === undefined && plain(raw.hexes)) return readMap(fromFronteiras(raw));
  if (![ID, OLD_ID, "arkhron-hex-frontiers"].includes(raw.module)) throw new Error("Unknown");
  if (!(raw.version <= VERSION)) throw new Error("Newer");
  return readMap(raw);
}

const THEIRS = {
  terrain: { floresta: "forest", planicie: "plains", colinas: "hills", montanha: "mountain", pantano: "swamp", riolago: "water" },
  type: { perigo: "hazard", achado: "find", rastro: "track", clima: "weather" },
  mark: { hazard: "danger", structure: "landmark", refuge: "camp", luxuries: "treasure" }
};
function fromFronteiras(raw) {
  const ids = ["f1", "f2", "f3", "f4", "f5", "f6"];
  const extras = entry => ({
    image: entry.image, terrain: THEIRS.terrain[entry.terrain],
    // As tabelas da biblioteca deles não existem aqui: o terreno já traz as nossas.
    tables: Object.fromEntries([["encounter", entry.table], ...Object.entries(THEIRS.type).map(([from, to]) => [to, entry.tables?.[from]])]
      .filter(([, uuid]) => uuid && !String(uuid).startsWith("Compendium.fronteiras-hex.")))
  });
  const cells = {};
  for (const [key, id] of Object.entries(raw.hexes)) (cells[id] ??= []).push(key);
  const each = (list, fn) => Object.fromEntries(Object.entries(plain(list) ? list : {}).filter(([, v]) => plain(v)).map(([id, v]) => [id, fn(v, id)]));
  return {
    grid: raw.grid, fields: ids.map(id => raw.fields?.[id]),
    zones: each(raw.zones, (z, id) => ({ name: z.name, color: z.color, visible: z.visible, values: ids.map(f => z.values?.[f]), ...extras(z), cells: (cells[id] ?? []).join(" ") })),
    details: each(raw.details, d => ({ revealed: d.revealed, text: d.playerText, marks: (Array.isArray(d.icons) ? d.icons : []).map(i => THEIRS.mark[i] ?? i), ...extras(d) }))
  };
}

/* ---------- Regras ---------- */

/** Quem vê um hex. `explored` é null quando o World Explorer não atua na cena. */
export function canSee(map, key, { gm, explored = null }) {
  const zone = map.zones[map.hexes[key]];
  if (!zone) return false;
  return gm || (explored ?? zone.visible);
}

/** Endereço de uma tabela do módulo: "lib:floresta/perigo". As demais são UUIDs do Foundry. */
export const libraryRef = (terrain, type) => `lib:${hasOwnTable(terrain, type) ? terrain : "any"}/${type}`;
export function parseRef(ref) {
  const [, group, type] = String(ref).match(/^lib:(\w+)\/(\w+)$/) ?? [];
  return own(ALL_TYPES, type) ? { group, type } : null;
}

/** Tabela de cada tipo no hex. O hex vence a região; em cada um, a tabela própria vence a do terreno. */
export function hexTables(map, key) {
  const levels = [map.details[key], map.zones[map.hexes[key]]].filter(Boolean);
  const tables = {};
  for (const type of Object.keys(TYPES)) {
    for (const { tables: chosen, terrain } of levels) {
      const ref = chosen[type] || (terrain && libraryRef(terrain, type));
      if (ref) { tables[type] = ref; break; }
    }
  }
  const terrain = levels.find(level => level.terrain)?.terrain;
  if (terrain) for (const type of Object.keys(GENERAL)) tables[type] = libraryRef(terrain, type);
  return tables;
}

/** O que aparece no card. O que o hex tem de próprio só chega ao jogador depois de revelado. */
export function hexCard(map, key, gm) {
  const zone = map.zones[map.hexes[key]];
  if (!zone) return null;
  const detail = map.details[key], open = gm || !!detail?.revealed;
  return {
    key, zone, open, revealed: !!detail?.revealed,
    facts: map.fields.map((label, n) => [label, zone.values[n]]).filter(([label, value]) => label && value),
    terrain: (open && detail?.terrain) || zone.terrain, image: (open && detail?.image) || zone.image,
    marks: open ? detail?.marks ?? [] : [], text: open ? detail?.text ?? "" : "",
    // O elenco usa o terreno real do hex, mesmo antes de revelado.
    tables: gm ? hexTables(map, key) : {}
  };
}

/**
 * Lista colada, uma linha por resultado. "1-3: Lobos" vira faixa do dado só se todas as linhas tiverem faixa e elas
 * se seguirem a partir do 1. Senão, cada linha vale uma chance: "2-4 lobos" costuma ser a quantidade.
 */
export function parseList(source) {
  const lines = String(source ?? "").split(/\r?\n/).map(line => line.trim()).filter(Boolean).slice(0, 500);
  const face = digits => (/^0+$/.test(digits) ? 10 ** digits.length : Number(digits)); // "00" é 100 no d100
  const rows = [];
  let last = 0;
  for (const line of lines) {
    const [, low, high, mark, rest] = line.match(/^(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?\s*([.:)])?\s+(.+)$/) ?? [];
    const from = low && face(low), to = high ? face(high) : from;
    if (!low || (!high && !mark) || from !== last + 1 || to < from) break;
    rows.push({ range: [from, last = to], text: rest.slice(0, 1000) });
  }
  if (rows.length === lines.length && lines.length > 1) return rows;
  return lines.map((line, n) => ({ range: [n + 1, n + 1], text: line.slice(0, 1000) }));
}

/* ---------- Biblioteca ---------- */

/** Arquivo de tabelas: "# forest/hazard" abre uma tabela; cada linha é "cena | nota do mestre". */
export function parseLibrary(source) {
  const library = {};
  let rows = null;
  for (const line of source.split(/\r?\n/).map(l => l.trim())) {
    if (line.startsWith("# ")) rows = library[line.slice(2).trim()] = [];
    else if (line && rows) {
      const cut = line.indexOf(" | ");
      rows.push(cut < 0 ? { scene: line, note: "" } : { scene: line.slice(0, cut).trim(), note: line.slice(cut + 3).trim() });
    }
  }
  return library;
}

/** Quebra um texto em partes: texto comum, dado [[1d4]] ou papel {pack:lobos}. */
export function splitScene(source) {
  const parts = [];
  let at = 0;
  for (const match of source.matchAll(/\[\[([^\]]+)\]\]|\{(\w+):([^}]+)\}/g)) {
    if (match.index > at) parts.push({ text: source.slice(at, match.index) });
    parts.push(match[1] ? { roll: match[1] } : { role: match[2], text: match[3] });
    at = match.index + match[0].length;
  }
  if (at < source.length) parts.push({ text: source.slice(at) });
  return parts;
}

const html = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/** Um resultado como texto de tabela do Foundry: os papéis continuam ligados ao Elenco e a nota vira bloco secreto. */
export function foundryResult({ scene, note }) {
  const write = source => splitScene(source).map(p => (p.roll ? `[[${p.roll}]]` : p.role ? `@HexRole[${p.role}]{${html(p.text)}}` : html(p.text))).join("");
  return `<p>${write(scene)}</p>${note ? `<section class="secret"><p>${write(note)}</p></section>` : ""}`;
}

/** Regiões ligadas ao compêndio do nome antigo passam a usar o atual. As tabelas têm os mesmos ids nos dois. */
export const relink = source => source.replaceAll(`Compendium.${OLD_ID}.hex-atlas-tables.`, `Compendium.${ID}.hexes-horizons-tables.`);
