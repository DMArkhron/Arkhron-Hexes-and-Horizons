/** Mouse e teclado sobre o mapa. Escuta na janela, em captura: o editor precisa agir antes da seleção do Foundry. */
import { atlas } from "./atlas.mjs";
import { board, hexAt, objectUnder } from "./compat.mjs";

const DRAG = 5, HOLD = 500;
let press = null;

const onMap = event => canvas.ready && atlas.active && event.target === board();

function move(event) {
  if (!canvas.ready || !atlas.active) return;
  if (!onMap(event)) {
    if (atlas.hover) { atlas.hover = null; atlas.refreshHover(); }
    return;
  }
  const key = hexAt(event), same = key === atlas.hover?.key;
  atlas.hover = { key, x: event.clientX, y: event.clientY };
  if (atlas.stroke) {
    if (key !== atlas.stroke.last) atlas.paint(key);
  } else if (same) atlas.card.move(atlas.hover);
  else atlas.refreshHover();
}

function down(event) {
  press = null;
  if (event.button !== 0 || !onMap(event)) return;
  if (atlas.editor) {
    event.stopImmediatePropagation();
    event.preventDefault();
    return atlas.editor.useBrush(hexAt(event), event);
  }
  const modified = event.ctrlKey || event.shiftKey || event.altKey || event.metaKey;
  if (modified || !canvas.tokens.active || game.activeTool !== "select" || objectUnder(event)) return;
  press = { x: event.clientX, y: event.clientY, time: event.timeStamp };
}

/** Clique simples com a ferramenta de seleção: fixa ou solta o card. */
function up(event) {
  const start = press;
  press = null;
  if (atlas.stroke) return void atlas.endStroke();
  if (!start || !onMap(event) || atlas.editor || !atlas.setting("showCard")) return;
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG || event.timeStamp - start.time > HOLD) return;
  const key = hexAt(event);
  if (key === atlas.card.pinned || !atlas.sees(key)) atlas.card.unpin();
  else atlas.card.pin(key, { x: event.clientX, y: event.clientY });
  atlas.refreshHover();
}

function cancel() {
  press = null;
  if (atlas.stroke) atlas.endStroke();
}

function keydown(event) {
  if (event.key !== "Escape" || !atlas.card?.pinned || event.target.closest?.("input, textarea, select, [contenteditable]")) return;
  event.stopImmediatePropagation();
  event.preventDefault();
  atlas.card.unpin();
  atlas.refreshHover();
}

export function listen() {
  for (const [name, handler] of Object.entries({ pointermove: move, pointerdown: down, pointerup: up, pointercancel: cancel, keydown })) {
    window.addEventListener(name, handler, true);
  }
}
