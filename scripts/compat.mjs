/** O que pode mudar entre versões do Foundry. Quando sair uma nova, comece por aqui. */
import { keyOf } from "./hexmath.mjs";

/** O elemento <canvas> do mapa. */
export const board = () => canvas.app.canvas ?? canvas.app.view;
export const mapPoint = event => canvas.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY });
export const hexAt = event => keyOf(canvas.grid.getOffset(mapPoint(event)));
export const textEditor = () => foundry.applications.ux.TextEditor.implementation;
export const documentClass = name => foundry.documents[name].implementation;

/** Ficha, pin, porta ou marco sob o mouse: o clique é dele, não do hex. */
export function objectUnder(event) {
  const point = canvas.stage.worldTransform.apply(mapPoint(event));
  let hit = canvas.app.renderer.events?.rootBoundary?.hitTest(point.x, point.y);
  for (; hit && hit !== canvas.stage; hit = hit.parent) {
    if (hit instanceof foundry.canvas.placeables.PlaceableObject || hit.cursor === "pointer") return true;
  }
  return false;
}

/** World Explorer (opcional): null quando não atua na cena. */
export const explored = offset => (canvas.worldExplorer?.enabled ? !!canvas.worldExplorer.isRevealed({ offset }) : null);

export const nameOf = uuid => { try { return fromUuidSync(uuid, { strict: false })?.name ?? null; } catch { return null; } };
export const load = uuid => fromUuid(uuid).catch(() => null);

/** Conteúdo de um resultado de tabela do Foundry, já com dados e links prontos. */
export async function resultHTML(result) {
  if (typeof result.getHTML === "function") return result.getHTML();
  return textEditor().enrichHTML(result.description ?? "", { secrets: true });
}
