/** Listas fixas do módulo. Sem dependência do Foundry; os nomes visíveis ficam em lang/. */
export const ID = "arkhron-hexes-horizons";
/** Id deste módulo até a versão 0.3.0, quando se chamava Hex Atlas. */
export const OLD_ID = "arkhron-hex-atlas";

export const TERRAINS = {
  forest: "fa-tree", jungle: "fa-leaf", plains: "fa-wheat-awn", hills: "fa-mound", mountain: "fa-mountain",
  swamp: "fa-frog", desert: "fa-sun", wasteland: "fa-bone", volcanic: "fa-volcano", tundra: "fa-snowflake",
  coast: "fa-umbrella-beach", water: "fa-water", sea: "fa-sailboat", urban: "fa-city",
  underdark: "fa-dungeon", fey: "fa-wand-sparkles", shadow: "fa-ghost"
};

/** Tipos que cada região ou hex pode trocar por uma tabela própria. */
export const TYPES = {
  encounter: "fa-dice-d20", hazard: "fa-triangle-exclamation", find: "fa-magnifying-glass",
  track: "fa-shoe-prints", weather: "fa-cloud-sun-rain"
};

/** Tabelas iguais em todo terreno. O clima também é geral, mas pode ser trocado. */
export const GENERAL = {
  travel: "fa-route", camp: "fa-campground", travelers: "fa-person-walking-luggage",
  rumors: "fa-comments", twist: "fa-bolt"
};
export const ALL_TYPES = { ...TYPES, ...GENERAL };
export const BY_TERRAIN = ["encounter", "hazard", "find", "track"];
/** Terrenos com clima próprio: a tabela geral fala de chuva e geada, que não cabem aqui. Os outros usam a geral. */
export const OWN_WEATHER = ["desert", "volcanic", "tundra", "sea", "underdark", "fey", "shadow"];
export const hasOwnTable = (terrain, type) => BY_TERRAIN.includes(type) || (type === "weather" && OWN_WEATHER.includes(terrain));

export const ROLES = {
  pack: "fa-paw", beast: "fa-dragon", raiders: "fa-people-robbery", locals: "fa-people-group",
  undead: "fa-skull", magical: "fa-wand-sparkles", vermin: "fa-bug", threat: "fa-skull-crossbones"
};
export const PHASES = ["early", "mid", "late"];
/** Terreno do elenco usado quando o papel está vazio no terreno do hex. */
export const ANY = "any";

/** Marcas que o mestre pode pôr num hex. Font Awesome que acompanha o Foundry. */
export const MARKS = {
  settlement: "fa-house-chimney", city: "fa-city", fort: "fa-chess-rook", camp: "fa-campground",
  temple: "fa-place-of-worship", landmark: "fa-monument", ruin: "fa-house-crack", tomb: "fa-cross",
  cave: "fa-dungeon", bridge: "fa-bridge", ford: "fa-water", pass: "fa-mountain-sun",
  port: "fa-anchor", shop: "fa-store", creature: "fa-paw", danger: "fa-triangle-exclamation",
  magic: "fa-wand-sparkles", treasure: "fa-coins", quest: "fa-scroll", food: "fa-wheat-awn",
  ore: "fa-gem", lumber: "fa-tree", stone: "fa-cubes", water: "fa-droplet"
};
/** Como as marcas aparecem separadas nas janelas. */
export const MARK_GROUPS = {
  places: ["settlement", "city", "fort", "camp", "temple", "port", "shop"],
  sites: ["landmark", "ruin", "tomb", "cave", "bridge", "ford", "pass"],
  events: ["creature", "danger", "magic", "treasure", "quest"],
  resources: ["food", "water", "ore", "lumber", "stone"]
};
