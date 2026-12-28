/** Card do hex: rápido, junto do mouse, ou fixo, com imagem grande, textos, segredos e botões de sorteio. */
import { ALL_TYPES, GENERAL, ID, MARKS, TERRAINS } from "./catalog.mjs";
import { offsetOf } from "./hexmath.mjs";
import { hexCard } from "./model.mjs";
import { clearHex, contentNode, editHex, hexHasContent, htmlNode, newPinAt, pinIcon, pinImage, pinSummary, pinsAt, secretCount, setVisibility, showNotes, signature } from "./pins.mjs";
import { refName, rollOn } from "./roll.mjs";
import { button, el, glyph, t } from "./ui.mjs";

const EXCERPT = 450;
const hexLabel = key => `Hex ${key.replace("_", ".")}`;

/** Começo da página de um pin, em texto simples. O jogador só lê o que o diário já permite. */
function pinExcerpt(note) {
  const page = note.page ?? note.entry?.pages?.contents[0];
  const title = note.text || page?.name || note.entry?.name || "";
  const allowed = page && (game.user.isGM || page.testUserPermission(game.user, "OBSERVER"));
  if (!allowed || !page.text?.content) return { title, body: "" };
  const doc = new DOMParser().parseFromString(page.text.content, "text/html");
  if (!game.user.isGM) doc.querySelectorAll("section.secret").forEach(e => e.remove());
  doc.querySelectorAll("script, style").forEach(e => e.remove());
  doc.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, br, td, th").forEach(e => e.after(" "));
  const body = doc.body.textContent.replace(/@\w+\[[^\]]*\](?:\{([^}]*)\})?/g, "$1").replace(/\s+/g, " ").trim();
  return { title, body: body.length > EXCERPT ? `${body.slice(0, EXCERPT).trimEnd()}…` : body };
}

export class Card {
  #quick = null;
  #fixed = null;
  #more = false;
  /** Textos já formatados do card fixo, por tipo: { id, node }. O antigo fica na tela até o novo ficar pronto. */
  #rich = null;

  constructor(atlas) { this.atlas = atlas; }

  /** Hex do card fixo, ou null. */
  get pinned() { return this.#fixed?.key ?? null; }

  show(key, at) {
    if (this.#quick?.key !== key || !this.#quick.element.isConnected) {
      this.hide();
      const element = document.body.appendChild(el("aside", "aha-card"));
      this.#quick = { element, key };
    }
    this.#fill(this.#quick.element, key, false);
    this.move(at);
  }
  move(at) { if (this.#quick) this.#place(this.#quick.element, at); }
  hide() { this.#quick?.element.remove(); this.#quick = null; }

  pin(key, at) {
    this.clear();
    const element = document.body.appendChild(el("aside", "aha-card aha-fixed"));
    element.setAttribute("aria-label", t("Card.Label"));
    this.#more = false;
    this.#rich = null;
    this.#fixed = { element, key, at };
    this.refresh();
  }
  unpin() { this.#fixed?.element.remove(); this.#fixed = null; }
  clear() { this.hide(); this.unpin(); }

  /** Redesenha o card fixo depois de uma mudança, ou fecha se o hex deixou de ser visível. */
  refresh() {
    if (!this.#fixed) return;
    const { element, key, at } = this.#fixed;
    if (!this.atlas.sees(key)) return this.unpin();
    this.#fill(element, key, true);
    this.#place(element, at);
  }

  #fill(root, key, fixed) {
    const gm = game.user.isGM, data = hexCard(this.atlas.map, key, gm), [place, ...others] = pinsAt(key);
    data.image = pinImage(place) || data.image;
    root.style.setProperty("--aha-zone", data.zone.color);

    const header = el("header", "", el("h3", "", data.zone.name));
    if (data.terrain) header.append(el("span", "aha-terrain", glyph(TERRAINS[data.terrain])));
    if (fixed) header.append(button("fa-xmark", "", () => { this.unpin(); this.atlas.refreshHover(); }, t("Close")));
    const parts = [header];

    if (data.image) parts.push(this.#image(data, fixed));
    const facts = [...data.facts, ...(data.terrain ? [[t("Terrain"), t(`Terrains.${data.terrain}`)]] : [])];
    if (facts.length) parts.push(el("dl", "", ...facts.map(([label, value]) => el("div", "", el("dt", "", label), el("dd", "", value)))));
    if (data.marks.length) {
      parts.push(el("ul", "aha-marks", ...data.marks.map(id => el("li", "", glyph(MARKS[id]), t(`Marks.${id}`)))));
    }
    if (data.open) {
      for (const { title, body } of (this.atlas.notes.get(key) ?? []).map(pinExcerpt)) {
        parts.push(el("section", "", el("h4", "", title), body ? el("p", "", body) : ""));
      }
    }
    if (data.text) parts.push(el("section", "", gm && !data.revealed ? el("small", "aha-hint", glyph("fa-eye-slash"), ` ${t("Card.Hidden")}`) : "", fixed ? this.#async(`text:${key}:${data.text}`, () => htmlNode(data.text)) : el("p", "", pinSummary(data.text, EXCERPT))));
    if (place) parts.push(this.#pinSection(place, fixed));
    if (others.length) parts.push(this.#others(others, fixed));
    if (fixed && gm) parts.push(this.#edit(key, place));
    if (fixed && gm) parts.push(this.#tools(data));

    const foot = [];
    if (gm) {
      foot.push(hexLabel(key));
      if (!this.atlas.sees(key, false)) foot.push(t("Card.Hidden"));
      if (this.atlas.map.details[key]) foot.push(t(data.revealed ? "Card.Revealed" : "Card.GmOnly"));
    }
    if (!fixed && !this.atlas.editor) foot.push(t("Card.ClickToPin"));
    if (foot.length) parts.push(el("footer", "", foot.join(" · ")));
    const scroll = root.scrollTop;
    root.replaceChildren(...parts);
    root.scrollTop = scroll;
  }

  /** O pin principal: no card rápido, um resumo; no fixo, texto inteiro, segredos e diário. */
  #pinSection(pin, fixed) {
    const head = el("h4", "aha-pin-name", pin.marker ? pinIcon(pin) : "", el("span", "", pin.name), pin.published ? "" : el("small", "", t("Card.Draft")));
    if (fixed) return el("section", "", head, this.#async(`pin:${signature(canvas.scene, pin)}`, () => contentNode(canvas.scene, pin)));
    const summary = pinSummary(pin.description, EXCERPT), { total, open } = secretCount(pin);
    const reveals = game.user.isGM ? [] : pin.reveals.map(r => el("p", "", pinSummary(r.text, EXCERPT)));
    return el("section", "", head, summary ? el("p", "", summary) : "", ...reveals,
      game.user.isGM && total ? el("p", "aha-hint", glyph("fa-lock"), ` ${t("Card.Secrets", { open, total })}`) : "");
  }

  #others(pins, fixed) {
    const line = pin => (fixed ? Object.assign(button("fa-map-pin", pin.name, () => showNotes(pin)), { className: "aha-other-pin" }) : el("li", "", pinIcon(pin), pin.name));
    return el("section", "", el("h4", "", t("Card.OtherPins")), el(fixed ? "div" : "ul", "aha-other-pins", ...pins.map(line)));
  }

  #edit(key, place) {
    const center = canvas.grid.getCenterPoint(offsetOf(key));
    return el("div", "aha-tools aha-edit",
      button("fa-pen", t("Card.Edit"), () => editHex(key)),
      place ? button(place.published ? "fa-eye-slash" : "fa-eye", t(place.published ? "Card.Hide" : "Card.Publish"), () => setVisibility(canvas.scene, place, !place.published)) : "",
      button("fa-map-pin", t("Card.NewPin"), () => newPinAt(key, { x: center.x + canvas.grid.size * 0.28, y: center.y })),
      hexHasContent(key) ? button("fa-broom", t("Card.Clear"), () => clearHex(key)) : "");
  }

  /** Espaço para um texto que demora a formatar, sem o card piscar a cada atualização. */
  #async(id, build) {
    const kind = id.slice(0, id.indexOf(":")), known = this.#rich?.[kind];
    if (known?.id === id) return known.node;
    const entry = { id, node: known?.node ?? el("div") };
    (this.#rich ??= {})[kind] = entry;
    build().then(node => {
      if (this.#rich?.[kind] !== entry) return;
      entry.node.replaceWith(node);
      entry.node = node;
      if (this.#fixed) this.#place(this.#fixed.element, this.#fixed.at);
    }).catch(error => console.error(`${ID} |`, error));
    return entry.node;
  }

  #tools(data) {
    const place = `${data.zone.name}, ${hexLabel(data.key)}`;
    const roll = (type, ref) => button(ALL_TYPES[type], t(`Types.${type}`),
      () => rollOn(ref, { type, place, terrain: data.terrain }), t("Card.RollIn", { name: refName(ref) }));
    const entries = Object.entries(data.tables);
    const general = entries.filter(([type]) => Object.hasOwn(GENERAL, type));
    const tools = entries.filter(([type]) => !Object.hasOwn(GENERAL, type) || this.#more).map(entry => roll(...entry));
    if (general.length && !this.#more) {
      tools.push(button("fa-ellipsis", t("Card.More"), () => { this.#more = true; this.refresh(); }, general.map(([type]) => t(`Types.${type}`)).join(", ")));
    }
    if (data.image) tools.push(button("fa-image", t("Card.ShowImage"), () => this.#popout(data).shareImage(), t("Card.ShowImageHint")));
    return tools.length ? el("div", "aha-tools", ...tools) : el("p", "aha-hint", t("Card.NoTables"));
  }

  #image(data, fixed) {
    const image = el("img", "aha-image");
    image.alt = "";
    image.addEventListener("error", () => (game.user.isGM ? image.replaceWith(el("p", "aha-hint", t("Card.NoImage"))) : image.remove()));
    if (fixed) {
      image.dataset.tooltip = t("Card.Zoom");
      image.addEventListener("load", () => this.#fixed && this.#place(this.#fixed.element, this.#fixed.at));
      image.addEventListener("click", () => this.#popout(data).render({ force: true }));
    }
    image.src = data.image;
    return image;
  }

  /** O nome da região só vai junto se os jogadores já podem ver o hex. */
  #popout(data) {
    const title = this.atlas.sees(data.key, false) ? data.zone.name : "";
    return new foundry.applications.apps.ImagePopout({ src: data.image, window: { title }, showTitle: !!title });
  }

  #place(element, { x, y }) {
    const { offsetWidth: w, offsetHeight: h } = element;
    const left = x + 24 + w > window.innerWidth ? x - w - 24 : x + 24;
    element.style.left = `${Math.max(8, left)}px`;
    element.style.top = `${Math.max(8, Math.min(y + 12, window.innerHeight - h - 8))}px`;
  }
}
