/**
 * Traz os dados do Hex Atlas (nome antigo deste módulo), do Map Pins e do Hex Frontiers. Nada deles é apagado.
 * Lê direto da cena e do armazenamento do navegador, porque getFlag e settings.get falham com o módulo desativado.
 */
import { ID, OLD_ID } from "./catalog.mjs";
import { adoptJournal } from "./journal.mjs";
import { isKey, relink } from "./model.mjs";
import { normalizePin, normalizeSecrets } from "./pin-model.mjs";
import { addPins, allPins, refresh } from "./pins.mjs";
import { confirm, esc, notify, t } from "./ui.mjs";

const PINS = "arkhron-map-pins", HEX = "arkhron-hex-frontiers";

/** Preferências de cada pessoa que passam para o nome novo. Rascunhos e segredos vêm na cópia, com aviso. */
const PREFERENCES = ["language", "showBorders", "showCard", "fill", "showPins", "showLabels", "pinZoom", "pinSize", "placementMode"];

const parse = value => { try { return typeof value === "string" ? JSON.parse(value) : value; } catch { return typeof value === "string" ? value : null; } };
const browser = () => game.settings.storage?.get?.("client") ?? window.localStorage;
const clientData = (module, key) => parse(browser().getItem(`${module}.${key}`)) ?? {};
function worldData(key) {
  const found = game.settings.storage?.get?.("world")?.find?.(setting => setting.key === key);
  return found ? parse(found._source?.value ?? found.value) : null;
}

/** Roda antes de registrar as configurações, para elas já nascerem com o valor de antes. */
export function adoptPreferences() {
  try {
    const store = browser();
    for (const key of PREFERENCES) {
      const old = store.getItem(`${OLD_ID}.${key}`);
      if (old !== null && store.getItem(`${ID}.${key}`) === null) store.setItem(`${ID}.${key}`, old);
    }
  } catch (error) { console.warn(`${ID} |`, error); } // Preferência perdida não pode impedir o módulo de abrir.
}

/** O que `pinsFrom` e `mapFrom` têm e aqui ainda não veio, cena por cena. */
function collect(pinsFrom, mapFrom) {
  const drafts = clientData(pinsFrom, "drafts"), secrets = clientData(pinsFrom, "secrets"), result = [];
  for (const scene of game.scenes) {
    const key = `${game.world.id}:${scene.id}`, known = new Set(allPins(scene).map(pin => pin.id));
    const take = (list, published) => (Array.isArray(list) ? list : []).filter(raw => raw?.id && !known.has(raw.id) && known.add(raw.id))
      .map(raw => ({ pin: normalizePin(raw), published, secrets: normalizeSecrets(secrets[key]?.[raw.id]) }));
    const pins = [...take(scene.flags?.[pinsFrom]?.pins, true), ...take(drafts[key], false)];
    const old = scene.flags?.[mapFrom]?.map ?? null, busy = !!old && !!scene.flags?.[ID]?.map;
    const map = old && !busy ? old : null;
    if (pins.length || map) result.push({ scene, pins, map, busy, from: pinsFrom });
  }
  return result;
}

/**
 * O nome antigo deste módulo vem primeiro: é a versão mais nova dos dados. Com ele no mundo, a oferta automática
 * ignora o Map Pins e o Hex Frontiers, para não trazer de volta o que já foi excluído.
 */
export function findLegacy(automatic = false) {
  const renamed = collect(OLD_ID, OLD_ID);
  if (automatic && game.settings.get(ID, "imported")) {
    // Outro navegador já trouxe o que é do mundo. Aqui só podem faltar os rascunhos.
    return renamed.map(entry => ({ ...entry, map: null, pins: entry.pins.filter(pin => !pin.published) })).filter(entry => entry.pins.length);
  }
  if (renamed.length || (automatic && [...game.scenes].some(scene => scene.flags?.[OLD_ID]))) return renamed;
  return collect(PINS, HEX);
}

const count = found => {
  const pins = found.flatMap(entry => entry.pins), maps = found.map(entry => entry.map).filter(Boolean);
  return {
    pins: pins.length, drafts: pins.filter(entry => !entry.published).length, secrets: pins.reduce((n, entry) => n + entry.secrets.length, 0),
    zones: maps.reduce((n, map) => n + Object.values(map.zones ?? {}).filter(Boolean).length, 0),
    hexes: maps.reduce((n, map) => n + Object.values(map.zones ?? {}).flatMap(zone => String(zone?.cells ?? "").split(" ").filter(isKey)).length, 0),
    scenes: found.length
  };
};

async function bring({ scene, pins, map, from }) {
  // O diário próprio do Map Pins é copiado: dois módulos escrevendo no mesmo diário se atropelariam.
  for (const entry of pins) entry.pin.journal = await adoptJournal(scene, entry.pin, from);
  if (pins.length) await addPins(scene, pins);
  const shown = scene.flags?.[OLD_ID]?.playerMap, changes = {};
  if (map) changes[`flags.${ID}.map`] = JSON.parse(relink(JSON.stringify(map)));
  if (from === OLD_ID && typeof shown === "boolean") changes[`flags.${ID}.playerMap`] = shown;
  if (Object.keys(changes).length) await scene.update(changes);
}

async function bringSettings() {
  const mine = game.settings.get(ID, "cast");
  for (const module of [OLD_ID, HEX]) {
    const cast = worldData(`${module}.cast`), phase = worldData(`${module}.phase`);
    if (Object.keys(mine ?? {}).length || !cast || !Object.keys(cast).length) continue;
    await game.settings.set(ID, "cast", cast);
    if (phase) await game.settings.set(ID, "phase", phase);
    break;
  }
  const journal = worldData(`${OLD_ID}.useJournal`) ?? worldData(`${PINS}.useJournal`);
  if (typeof journal === "boolean") await game.settings.set(ID, "useJournal", journal);
  await game.settings.set(ID, "imported", true);
}

/** @param {boolean} asked  false quando o próprio módulo oferece ao abrir o mundo. */
export async function importLegacy(asked = true) {
  if (!game.user.isGM) return;
  const found = findLegacy(!asked);
  if (!found.length) { if (asked) notify("info", "Legacy.Nothing"); return; }
  const sizes = count(found);
  const lines = [sizes.pins && t("Legacy.Pins", sizes), sizes.zones && t("Legacy.Zones", sizes)].filter(Boolean);
  const sure = await confirm(t("Legacy.Title"), t("Legacy.Found", sizes), ...lines.map(esc), found.some(entry => entry.busy) ? t("Legacy.Kept") : "", t("Legacy.Safe"), t("Legacy.Browser"));
  if (!sure) return;
  try {
    for (const entry of found) await bring(entry);
    await bringSettings();
    notify("info", "Legacy.Done", sizes);
  } catch (error) {
    // O que já veio fica, e repetir continua de onde parou.
    console.error(`${ID} |`, error);
    notify("error", "Legacy.Failed");
  }
  refresh();
}

/** Oferece uma vez por mundo, neste navegador. Depois, fica no menu de opções do Atlas. */
export async function offerLegacy() {
  const offered = game.settings.get(ID, "importOffered") ?? {};
  if (offered[game.world.id] || !findLegacy(true).length) return;
  await importLegacy(false);
  await game.settings.set(ID, "importOffered", { ...offered, [game.world.id]: true });
}

export const oldModules = () => [OLD_ID, PINS, HEX, "fronteiras-hex"].map(id => game.modules.get(id)).filter(module => module?.active).map(module => module.title ?? module.id);
