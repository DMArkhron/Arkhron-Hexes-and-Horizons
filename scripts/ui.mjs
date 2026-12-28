/** Peças comuns das janelas. */
const { ApplicationV2, DialogV2 } = foundry.applications.api;

export const t = (key, data) => (data ? game.i18n.format(`AHA.${key}`, data) : game.i18n.localize(`AHA.${key}`));
export const esc = value => foundry.utils.escapeHTML(String(value ?? ""));
export const icon = name => `<i class="fa-solid ${name}" aria-hidden="true"></i>`;
export const notify = (type, key, data) => ui.notifications[type](t(key, data));

/** Preto ou branco, o que se lê melhor sobre a cor. */
export function contrast(color) {
  const [r, g, b] = [1, 3, 5].map(n => Number.parseInt(color.slice(n, n + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#14121a" : "#fff";
}
/** Desenho do pincel: 1, 7 ou 19 hexes. */
export function hexCluster(radius) {
  const cells = [], size = 4.2, points = (x, y) => Array.from({ length: 6 }, (_, n) => {
    const a = Math.PI / 180 * (60 * n - 30);
    return `${(x + size * 0.88 * Math.cos(a)).toFixed(1)},${(y + size * 0.88 * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  for (let q = -radius; q <= radius; q++) for (let r = -radius; r <= radius; r++) {
    if (Math.abs(q + r) <= radius) cells.push(`<polygon points="${points(size * Math.sqrt(3) * (q + r / 2), size * 1.5 * r)}"/>`);
  }
  return `<svg viewBox="-20 -18 40 36" aria-hidden="true">${cells.join("")}</svg>`;
}

/** Cria um elemento; o texto entra sempre como texto, nunca como HTML. */
export function el(tag, className = "", ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter(child => child !== null && child !== undefined && child !== ""));
  return element;
}
export const glyph = name => { const i = el("i", `fa-solid ${name}`); i.setAttribute("aria-hidden", "true"); return i; };
export function button(name, label, onClick, hint = "") {
  const element = el("button", "", glyph(name), label ? el("span", "", label) : "");
  element.type = "button";
  if (hint) element.dataset.tooltip = hint;
  if (!label) element.setAttribute("aria-label", hint);
  if (onClick) element.addEventListener("click", onClick);
  return element;
}

export const confirm = (title, ...paragraphs) => DialogV2.confirm({
  window: { title }, classes: ["aha"], content: paragraphs.filter(Boolean).map(p => `<p>${p}</p>`).join(""), rejectClose: false
});

/** Janela do módulo: cada classe só escreve o próprio `html()`. A rolagem sobrevive ao redesenho. */
export class AhaWindow extends ApplicationV2 {
  static DEFAULT_OPTIONS = { classes: ["aha"], position: { height: "auto" } };

  async _renderHTML(context, options) {
    const body = el("div", "aha-body");
    const content = await this.html(context, options);
    if (content instanceof Node) body.append(content);
    else body.innerHTML = content;
    return body;
  }

  _replaceHTML(result, content) {
    const lists = root => [root, ...root.querySelectorAll("[data-scroll]")];
    const before = lists(content).map(list => list.scrollTop);
    content.replaceChildren(result);
    lists(content).forEach((list, n) => { list.scrollTop = before[n] ?? 0; });
  }
}

/**
 * Aceita um tipo de documento solto sobre os elementos do seletor, da barra lateral ou de um compêndio.
 * @param {(document: Document, target: HTMLElement) => void} onDrop
 */
export function acceptDrops(root, selector, type, onDrop) {
  const mark = target => root.querySelectorAll(".aha-drop").forEach(e => e !== target && e.classList.remove("aha-drop"));
  root.addEventListener("dragover", event => {
    const target = event.target.closest?.(selector) ?? null;
    mark(target);
    if (!target) return;
    event.preventDefault();
    target.classList.add("aha-drop");
  });
  root.addEventListener("dragleave", event => { if (!root.contains(event.relatedTarget)) mark(null); });
  root.addEventListener("drop", async event => {
    const target = event.target.closest?.(selector);
    mark(null);
    if (!target) return;
    let data;
    try { data = JSON.parse(event.dataTransfer.getData("text/plain")); } catch { return; }
    event.preventDefault();
    event.stopPropagation();
    if (data?.type !== type) return void notify("warn", `Drop.${type}`);
    const document = await fromUuid(data.uuid).catch(() => null);
    if (document) onDrop(document, target);
    else notify("warn", "Drop.Unreadable");
  });
}
