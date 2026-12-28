/** Elenco: que criaturas do sistema da mesa fazem cada papel, por fase da campanha e terreno. */
import { ANY, ID, PHASES, ROLES, TERRAINS } from "./catalog.mjs";
import { load, nameOf } from "./compat.mjs";
import { AhaWindow, acceptDrops, esc, icon, notify, t } from "./ui.mjs";

export function registerCast() {
  const onChange = () => CastWindow.current?.render();
  game.settings.register(ID, "cast", { scope: "world", config: false, type: Object, default: {}, onChange });
  game.settings.register(ID, "phase", { scope: "world", config: false, type: String, default: PHASES[0], onChange });
  // @HexRole[pack]{lobos} funciona também em tabela sorteada fora do módulo: vira texto comum.
  CONFIG.TextEditor.enrichers.push({
    pattern: /@HexRole\[(\w+)\]\{([^}]+)\}/g,
    enricher: async ([, role, text]) => roleSpan(role, text)
  });
}

export function roleSpan(role, text) {
  const span = Object.assign(document.createElement("span"), { className: "aha-role", textContent: text });
  span.dataset.role = role;
  return span;
}

const phaseInUse = () => { const phase = game.settings.get(ID, "phase"); return PHASES.includes(phase) ? phase : PHASES[0]; };
const members = (phase, terrain, role) => {
  const list = game.settings.get(ID, "cast")?.[phase]?.[terrain]?.[role];
  return Array.isArray(list) ? list : [];
};

/** Sorteia quem faz o papel. Vazio no terreno, vale o de todos os terrenos; sem ninguém, null. */
export function castRole(role, terrain, except) {
  const alive = where => members(phaseInUse(), where, role).map(uuid => ({ uuid, name: nameOf(uuid) })).filter(actor => actor.name);
  const here = terrain ? alive(terrain) : [], options = here.length ? here : alive(ANY);
  const others = options.filter(actor => actor.uuid !== except), pool = others.length ? others : options;
  return pool.length ? { ...pool[Math.floor(Math.random() * pool.length)], alone: options.length < 2 } : null;
}

export async function openActor(uuid) {
  const actor = await load(uuid);
  if (actor) actor.sheet.render(true);
  else notify("warn", "Cast.Gone");
}

export class CastWindow extends AhaWindow {
  static current = null;
  static DEFAULT_OPTIONS = {
    id: "aha-cast", classes: ["aha-cast"], position: { width: 540 },
    window: { title: "AHA.Cast.Title", icon: "fa-solid fa-masks-theater" },
    actions: {
      phase: function (_event, { dataset }) { this.phase = dataset.phase; this.render(); },
      use: function () { return game.settings.set(ID, "phase", this.phase); },
      open: (_event, { dataset }) => openActor(dataset.uuid),
      drop: function (_event, { dataset }) { return this.edit(dataset.role, list => list.filter(uuid => uuid !== dataset.uuid)); }
    }
  };

  static show(terrain) {
    const app = this.current ??= new CastWindow();
    if (terrain) app.terrain = terrain;
    return app.render({ force: true });
  }

  terrain = ANY;
  phase = phaseInUse();

  html() {
    const inUse = phaseInUse();
    const phases = PHASES.map(id => `<button type="button" data-action="phase" data-phase="${id}" aria-pressed="${id === this.phase}">
      ${id === inUse ? icon("fa-check") : ""}<span>${t(`Phases.${id}`)}</span></button>`);
    const terrains = [ANY, ...Object.keys(TERRAINS)].map(id => `<option value="${id}" ${id === this.terrain ? "selected" : ""}>${t(`Terrains.${id}`)}</option>`);
    const roles = Object.entries(ROLES).map(([role, glyph]) => {
      const list = members(this.phase, this.terrain, role);
      const chips = list.map(uuid => {
        const name = nameOf(uuid);
        return `<span class="aha-chip"><button type="button" data-action="open" data-uuid="${esc(uuid)}" ${name ? "" : "disabled"}>${esc(name ?? t("Cast.Missing"))}</button><button
          type="button" data-action="drop" data-role="${role}" data-uuid="${esc(uuid)}" aria-label="${esc(t("Cast.Remove", { name: name ?? "" }))}">${icon("fa-xmark")}</button></span>`;
      });
      const inherits = this.terrain !== ANY && members(this.phase, ANY, role).length;
      return `<li data-role="${role}"><strong>${icon(glyph)} ${t(`Roles.${role}`)}</strong>
        <div>${chips.join("") || `<em>${t(inherits ? "Cast.Inherits" : "Cast.Empty")}</em>`}</div></li>`;
    });
    return `<p class="aha-hint">${t("Cast.Hint")}</p>
      <div class="aha-row"><span>${t("Cast.Phase")}</span><div class="aha-segments">${phases.join("")}</div></div>
      ${this.phase === inUse ? "" : `<button type="button" class="aha-wide aha-main" data-action="use">${t("Cast.Use")}</button>`}
      <label class="aha-row"><span>${t("Terrain")}</span><select name="terrain">${terrains.join("")}</select></label>
      <ul class="aha-roles">${roles.join("")}</ul>`;
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.element.addEventListener("change", ({ target }) => {
      if (target.name !== "terrain") return;
      this.terrain = target.value;
      this.render();
    });
    acceptDrops(this.element, "li[data-role]", "Actor", (actor, row) => this.edit(row.dataset.role, list => [...new Set([...list, actor.uuid])]));
  }

  _onClose(options) {
    super._onClose(options);
    CastWindow.current = null;
  }

  async edit(role, change) {
    const cast = foundry.utils.deepClone(game.settings.get(ID, "cast") ?? {});
    const roles = (cast[this.phase] ??= {})[this.terrain] ??= {};
    roles[role] = change(Array.isArray(roles[role]) ? roles[role] : []);
    await game.settings.set(ID, "cast", cast);
  }
}
