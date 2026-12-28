/** Sorteio: o resultado aparece só ao mestre, que decide o que mandar à mesa. */
import { ALL_TYPES, ID, ROLES } from "./catalog.mjs";
import { CastWindow, castRole, openActor, roleSpan } from "./cast.mjs";
import { documentClass, load, nameOf, resultHTML } from "./compat.mjs";
import { libraryName, libraryRows } from "./library.mjs";
import { parseRef, splitScene } from "./model.mjs";
import { AhaWindow, button, el, glyph, notify, t } from "./ui.mjs";

const QUERY = `${ID}.result`;

export const refName = ref => (parseRef(ref) ? libraryName(ref) : nameOf(ref) ?? t("Table.Missing"));

/** @param {{ type: string, place: string, terrain: string }} context */
export async function rollOn(ref, context) {
  const draw = await drawFrom(ref, context.terrain);
  if (!draw) return;
  const old = RollWindow.current, position = old ? { left: old.position.left, top: old.position.top } : besideCard();
  await old?.close({ animate: false });
  new RollWindow(ref, context, draw).render({ force: true, position });
}

/** Sorteia sem gastar o resultado. Os dados do texto são rolados uma vez só: tela, chat e jogadores leem o mesmo número. */
async function drawFrom(ref, terrain) {
  const draw = parseRef(ref) ? await drawLibrary(ref) : await drawTable(ref);
  if (!draw) return null;
  draw.cast = new Map();
  for (const { dataset: { role } } of draw.rows.flatMap(row => [row.scene, row.note]).flatMap(part => [...(part?.querySelectorAll(".aha-role") ?? [])])) {
    if (Object.hasOwn(ROLES, role) && !draw.cast.has(role)) draw.cast.set(role, castRole(role, terrain));
  }
  return draw;
}

async function drawLibrary(ref) {
  const rows = libraryRows(ref);
  if (!rows?.length) return void notify("error", "Error.Library");
  const die = await new Roll(`1d${rows.length}`).evaluate();
  const { scene, note } = rows[die.total - 1];
  return { total: die.total, rows: [{ scene: await compose(scene), note: note ? await compose(note) : null, img: null }] };
}

/** Texto da biblioteca pronto para a tela: dados já rolados e papéis marcados. */
async function compose(source) {
  const line = el("p");
  for (const part of splitScene(source)) {
    if (part.roll) line.append(String((await new Roll(part.roll).evaluate()).total));
    else line.append(part.role ? roleSpan(part.role, part.text) : part.text);
  }
  return el("div", "", line);
}

async function drawTable(uuid) {
  const table = await load(uuid);
  if (!table) return void notify("warn", "Table.Gone");
  const { roll, results } = await table.roll();
  if (!results.length) return void notify("warn", "Table.Exhausted", { name: table.name });
  const rows = [];
  for (const result of results) {
    const scene = el("div"), note = el("div");
    scene.innerHTML = await resultHTML(result);
    for (const secret of scene.querySelectorAll("section.secret")) {
      note.append(...secret.childNodes);
      // O Foundry pode embrulhar o bloco em <secret-block>, que não aceita ficar vazio.
      (secret.closest("secret-block") ?? secret).remove();
    }
    note.querySelectorAll("button.reveal").forEach(e => e.remove());
    rows.push({ scene, note: note.textContent.trim() ? note : null, img: result.img || null });
  }
  // Tabela sem reposição: só gasta quando o mestre usa o resultado.
  const spend = () => table.draw({ roll, results, displayChat: false });
  return { total: roll.total, rows, spend };
}

/** Ao lado do card fixo, para não cobrir os botões. Sem espaço, no centro. */
function besideCard() {
  const card = document.querySelector(".aha-fixed")?.getBoundingClientRect();
  const width = RollWindow.DEFAULT_OPTIONS.position.width, gap = 12;
  if (!card) return {};
  const left = [card.left - width - gap, card.right + gap].find(x => x >= 0 && x + width <= window.innerWidth);
  return left === undefined ? {} : { left, top: Math.max(8, Math.min(card.top, window.innerHeight - 400)) };
}

const row = (body, img) => {
  const image = typeof img === "string" && img ? Object.assign(el("img"), { src: img, alt: "" }) : "";
  return el("div", "aha-result", image, body);
};
const plain = element => element.textContent.replace(/\s+/g, " ").trim();

/** Jogadores recebem só texto puro e imagem, nunca HTML nem a nota do mestre. */
export function registerQuery() {
  CONFIG.queries[QUERY] = ({ type, rows } = {}) => {
    if (!Array.isArray(rows) || !Object.hasOwn(ALL_TYPES, type)) return false;
    const content = el("div", "aha-roll", ...rows.slice(0, 20).map(({ text, img }) => row(el("div", "", String(text ?? "").slice(0, 5000)), img)));
    new foundry.applications.api.DialogV2({
      classes: ["aha"], position: { width: 440 }, content,
      window: { title: t(`Types.${type}`), icon: `fa-solid ${ALL_TYPES[type]}` },
      buttons: [{ action: "ok", label: t("Close"), default: true }]
    }).render({ force: true });
    return true;
  };
}

class RollWindow extends AhaWindow {
  static current = null;
  static DEFAULT_OPTIONS = { id: "aha-roll", classes: ["aha-roll-window"], position: { width: 460 } };

  #busy = false;

  constructor(ref, context, draw) {
    super({ window: { title: t("Roll.Title", { type: t(`Types.${context.type}`) }), icon: `fa-solid ${ALL_TYPES[context.type]}` } });
    Object.assign(this, { ref, context, draw });
    RollWindow.current = this;
  }

  html() {
    const box = el("div", "aha-roll", el("p", "aha-hint", `${this.context.place} · ${refName(this.ref)} · ${t("Roll.Die", { total: this.draw.total })}`));
    for (const { scene, note, img } of this.draw.rows) {
      box.append(row(scene.cloneNode(true), img));
      if (note) box.append(el("div", "aha-note", el("strong", "", t("Roll.GmOnly")), note.cloneNode(true)));
    }
    if (this.draw.cast.size) box.append(el("ul", "aha-players", ...[...this.draw.cast].map(entry => this.#actor(...entry))));
    box.append(el("footer", "aha-tools",
      button("fa-comment", t("Roll.Chat"), () => this.#once(() => this.#chat())),
      button("fa-dice-d20", t("Roll.Again"), () => this.#once(() => this.#again())),
      button("fa-display", t("Roll.Screen"), () => this.#screen())));
    return box;
  }

  /** Quem faz um papel citado. O nome pode ser arrastado para o mapa. */
  #actor(role, actor) {
    const line = el("li", "", el("span", "", glyph(ROLES[role]), ` ${t(`Roles.${role}`)}`));
    if (!actor) line.append(button("fa-masks-theater", t("Roll.Choose"), () => CastWindow.show(this.context.terrain), t("Roll.ChooseHint")));
    else {
      const name = button("fa-address-card", actor.name, () => openActor(actor.uuid), t("Roll.ActorHint"));
      name.draggable = true;
      name.addEventListener("dragstart", event => event.dataTransfer.setData("text/plain", JSON.stringify({ type: "Actor", uuid: actor.uuid })));
      line.append(name);
      if (!actor.alone) line.append(button("fa-shuffle", "", () => { this.draw.cast.set(role, castRole(role, this.context.terrain, actor.uuid)); this.render(); }, t("Roll.Swap")));
    }
    return line;
  }

  _onClose(options) {
    super._onClose(options);
    if (RollWindow.current === this) RollWindow.current = null;
  }

  /** Um clique de cada vez, para não mandar duas mensagens. */
  async #once(work) {
    if (this.#busy) return;
    this.#busy = true;
    try { await work(); } finally { this.#busy = false; }
  }

  async #spend(draw) {
    const { spend } = draw;
    draw.spend = null;
    await spend?.();
  }

  async #chat() {
    const { draw } = this;
    const content = el("div", "aha-roll", ...draw.rows.map(({ scene, img }) => row(scene.cloneNode(true), img)));
    await documentClass("ChatMessage").create({ flavor: t(`Types.${this.context.type}`), content: content.outerHTML, sound: CONFIG.sounds.dice });
    await this.#spend(draw);
  }

  async #screen() {
    const { draw } = this, users = game.users.filter(user => user.active && !user.isSelf);
    if (!users.length) return void notify("warn", "Roll.Nobody");
    // Trava só este botão: um jogador com a aba em repouso demora a responder.
    if (draw.showing) return;
    draw.showing = true;
    const rows = draw.rows.map(({ scene, img }) => ({ text: plain(scene), img }));
    const answers = await Promise.allSettled(users.map(user => user.query(QUERY, { type: this.context.type, rows }, { timeout: 4000 })));
    const seen = answers.filter(answer => answer.status === "fulfilled" && answer.value === true).length;
    draw.showing = false;
    notify(seen === users.length ? "info" : "warn", "Roll.Shown", { seen, total: users.length });
    if (seen) await this.#spend(draw);
  }

  async #again() {
    const draw = await drawFrom(this.ref, this.context.terrain);
    if (!draw) return;
    this.draw = draw;
    await this.render();
  }
}
