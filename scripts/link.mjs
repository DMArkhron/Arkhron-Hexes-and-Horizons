/** A ligação entre pins e hexágonos. Sem dependência do Foundry. */
import { keyOf } from "./hexmath.mjs";
import { isBlank, normalizeSecrets } from "./pin-model.mjs";
import { toHtml } from "./rich.mjs";

/** Hexágono onde o pin está, ou null em cena sem grade hexagonal. A posição manda: mover o pin troca o hexágono. */
export const hexOf = (pin, grid) => (grid?.isHexagonal && Number.isFinite(pin?.x) && Number.isFinite(pin?.y) ? keyOf(grid.getOffset({ x: pin.x, y: pin.y })) : null);

/**
 * Pins de cada hexágono, com o principal na frente. O principal divide imagem, descrição e olho com o hexágono;
 * os outros aparecem na lista do card. Sem marca de principal, vale o de menor id, para a escolha não mudar sozinha.
 */
export function pinsByHex(pins, grid) {
  const result = new Map();
  for (const pin of pins) {
    const key = hexOf(pin, grid);
    if (key) result.set(key, [...(result.get(key) ?? []), pin]);
  }
  for (const list of result.values()) list.sort((a, b) => b.main - a.main || (a.id < b.id ? -1 : 1));
  return result;
}

/**
 * Junta o que estava escrito no hexágono com o que está no pin, para o editor mostrar um texto só.
 * Texto que os jogadores ainda não podiam ver nunca entra na descrição de um pin publicado: vira segredo.
 * @returns {{ description: string, image: string, secret: string }}
 */
export function mergeContent(place, detail) {
  const text = detail?.text ?? "", image = detail?.image ?? "";
  if (!place) return { description: text, image, secret: "" };
  const hidden = place.published && !detail?.revealed;
  const spare = image && (hidden || (place.image && place.image !== image)) ? `<p><img src="${image.replace(/"/g, "%22")}"></p>` : "";
  const extra = (isBlank(text) ? "" : toHtml(text)) + spare;
  const own = place.description ?? "";
  if (hidden) return { description: own, image: place.image, secret: extra };
  return { description: extra ? toHtml(own) + extra : own, image: place.image || image, secret: "" };
}

/** Pins de um arquivo exportado. O que não serve é ignorado. */
export function filePins(raw) {
  const list = Array.isArray(raw?.pins) ? raw.pins : [], secrets = raw?.secrets ?? {};
  return list.filter(pin => pin && typeof pin.id === "string" && pin.id.trim() && Number.isFinite(pin.x) && Number.isFinite(pin.y))
    .map(pin => ({ pin, published: pin.published === true, secrets: normalizeSecrets(Object.hasOwn(secrets, pin.id) ? secrets[pin.id] : []) }));
}
