/** Formulários da região e dos campos do card, e a aba Hexágono do editor de pins. */
import { MARKS, MARK_GROUPS, TERRAINS, TYPES } from "./catalog.mjs";
import { nameOf } from "./compat.mjs";
import { createFromList } from "./library.mjs";
import { FIELD_COUNT, cleanZone } from "./model.mjs";
import { AhaWindow, acceptDrops, esc, icon, notify, t } from "./ui.mjs";

const option = (value, label, current) => `<option value="${esc(value)}" ${value === (current ?? "") ? "selected" : ""}>${esc(label)}</option>`;
const line = (label, field, hint = "") => `<div class="aha-row"><span>${label}</span>${field}</div>${hint && `<p class="aha-hint">${hint}</p>`}`;
const check = (name, label, on, hint) => `<label class="aha-row"><span>${label}</span><input type="checkbox" name="${name}" ${on ? "checked" : ""}></label>${hint ? `<p class="aha-hint">${hint}</p>` : ""}`;

/** Cores prontas para a região. O seletor ao lado aceita qualquer outra. */
const COLORS = ["#d64545", "#e8833a", "#e3c03f", "#5fb35a", "#2f8f6b", "#3fa7c9", "#3f6fd1", "#7d56c2", "#c65aa8", "#8a5a3b", "#8d93a1", "#f0ead8"];

class FormWindow extends AhaWindow {
  static DEFAULT_OPTIONS = {
    tag: "form", classes: ["aha-form"], position: { width: 520 },
    form: { handler: function (_event, _form, data) { return this.save(data.object); }, submitOnChange: false, closeOnSubmit: false }
  };

  html() {
    return `<div class="aha-fields" data-scroll>${this.fields()}</div>
      <footer class="aha-tools">${this.extraButtons?.() ?? ""}<button type="submit" class="aha-main">${icon("fa-floppy-disk")}<span>${t("Save")}</span></button></footer>`;
  }
}

/** Escolha com desenho: um quadrado por terreno. */
function terrainTiles(entry, noTerrain) {
  const tile = (id, glyph, label) => `<label class="aha-tile"><input type="radio" name="terrain" value="${id}" ${(entry.terrain ?? "") === id ? "checked" : ""}>${icon(glyph)}<span>${label}</span></label>`;
  return `<div class="aha-tiles">${tile("", "fa-circle-minus", noTerrain)}${Object.entries(TERRAINS).map(([id, glyph]) => tile(id, glyph, t(`Terrains.${id}`))).join("")}</div>
    <p class="aha-hint">${t("Form.TerrainHint")}</p>`;
}

function tableFields(entry) {
  const world = game.tables.contents.map(table => [table.uuid, table.name]).sort((a, b) => a[1].localeCompare(b[1]));
  const tables = Object.entries(TYPES).map(([type, glyph]) => {
    const current = entry.tables?.[type] ?? "";
    const list = current && !world.some(([uuid]) => uuid === current) ? [[current, nameOf(current) ?? t("Table.Missing")], ...world] : world;
    return `<div class="aha-row" data-table="${type}"><span>${icon(glyph)} ${t(`Types.${type}`)}</span><select name="table_${type}">${option("", t("Form.Automatic"), current)}${list.map(([uuid, name]) => option(uuid, name, current)).join("")}</select></div>`;
  });
  return `<p class="aha-hint">${t("Form.OwnTablesHint")}</p>${tables.join("")}
    <label class="aha-stack"><span>${t("Form.List")}</span><textarea name="list" rows="4" placeholder="${esc(t("Form.ListExample"))}"></textarea></label>
    <p class="aha-hint">${t("Form.ListHint")}</p>`;
}

/** As marcas separadas por grupo. `tile` recebe o id e o miolo (ícone e nome). */
export const markTiles = tile => Object.entries(MARK_GROUPS).map(([group, ids]) =>
  `<h4 class="aha-group">${t(`MarkGroup.${group}`)}</h4><div class="aha-tiles">${ids.map(id => tile(id, `${icon(MARKS[id])}<span>${t(`Marks.${id}`)}</span>`)).join("")}</div>`).join("");

/** Lista colada vira tabela nova e vence a escolhida. */
async function readTerrainAndTables(data, name) {
  const tables = Object.fromEntries(Object.keys(TYPES).map(type => [type, data[`table_${type}`]]));
  if (data.list?.trim()) tables.encounter = (await createFromList(`${t("Types.encounter")}: ${name}`, data.list)).uuid;
  return { terrain: data.terrain, tables };
}

/** Aceita uma tabela solta sobre o campo. */
export const listenPane = root => acceptDrops(root, "[data-table]", "RollTable", (table, target) => {
  const select = target.querySelector("select");
  if (![...select.options].some(o => o.value === table.uuid)) select.add(new Option(table.name, table.uuid));
  select.value = table.uuid;
});

/** Aba "Hexágono" do editor de pins: o que é do hexágono e não do pin. */
export function hexPane(entry) {
  const own = Object.values(entry.tables ?? {}).some(Boolean);
  return `<section class="aha-section"><h3>${icon("fa-stamp")} ${t("Hex.Marks")}</h3>
      ${markTiles((id, content) => `<label class="aha-tile"><input type="checkbox" name="mark_${id}" ${entry.marks?.includes(id) ? "checked" : ""}>${content}</label>`)}</section>
    <section class="aha-section"><h3>${icon("fa-mountain-sun")} ${t("Terrain")}</h3>${terrainTiles(entry, t("Form.SameTerrain"))}</section>
    <section class="aha-section"><details ${own ? "open" : ""}><summary>${icon("fa-dice-d20")} ${t("Form.OwnTables")}</summary>${tableFields(entry)}</details></section>`;
}
export async function readPane(form, name) {
  const data = Object.fromEntries(new FormData(form));
  return { marks: Object.keys(MARKS).filter(id => data[`mark_${id}`]), ...await readTerrainAndTables(data, name) };
}

export class ZoneForm extends FormWindow {
  static DEFAULT_OPTIONS = { actions: { remove: function () { return this.removeZone(); } } };

  /** @param {string|null} zoneId  null cria uma região. */
  constructor(atlas, zoneId, onCreate) {
    const color = `#${Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, "0")}`;
    super({
      id: `aha-zone-${zoneId ?? "new"}`, window: { title: t(zoneId ? "Zone.Edit" : "Zone.New"), icon: "fa-solid fa-draw-polygon" }
    });
    Object.assign(this, { atlas, zoneId, onCreate, entry: atlas.map.zones[zoneId] ?? { name: "", color, values: [] } });
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    const { element } = this;
    listenPane(element);
    element.addEventListener("click", event => {
      const tab = event.target.closest("[data-form-tab]"), swatch = event.target.closest("[data-color]");
      if (swatch) element.querySelector("[name=color]").value = swatch.dataset.color;
      if (!tab) return;
      for (const button of element.querySelectorAll("[data-form-tab]")) button.setAttribute("aria-selected", String(button === tab));
      for (const page of element.querySelectorAll("[data-form-page]")) page.hidden = page.dataset.formPage !== tab.dataset.formTab;
      // A janela muda de altura: sobe o que for preciso para o botão Salvar continuar à vista.
      const top = Math.max(0, window.innerHeight - element.offsetHeight - 8);
      this.setPosition({ height: "auto", top: Math.min(this.position.top, top) });
    });
  }

  fields() {
    const { entry } = this;
    const values = this.atlas.map.fields.map((label, n) => label && line(esc(label), `<input type="text" name="value_${n}" maxlength="120" value="${esc(entry.values[n])}">`)).join("");
    const pages = {
      general: ["fa-flag", `${line(t("Zone.Name"), `<input type="text" name="name" maxlength="80" value="${esc(entry.name)}" autofocus>`)}
        <div class="aha-row"><span>${t("Zone.Color")}</span><div class="aha-colors"><input type="color" name="color" value="${esc(entry.color)}">${COLORS.map(color => `<button type="button" data-color="${color}" style="background:${color}" aria-label="${color}"></button>`).join("")}</div></div>
        ${check("visible", t("Zone.Visible"), entry.visible)}
        ${line(t("Form.Image"), `<file-picker name="image" type="image" value="${esc(entry.image)}"></file-picker>`)}
        ${values ? `<h4 class="aha-group">${t("Zone.OnCard")}</h4>${values}` : ""}`],
      terrain: ["fa-mountain-sun", terrainTiles(entry, t("Form.NoTerrain"))],
      tables: ["fa-dice-d20", tableFields(entry)]
    };
    const ids = Object.keys(pages);
    return `<nav class="aha-tabs" role="tablist">${ids.map((id, n) => `<button type="button" role="tab" data-form-tab="${id}" aria-selected="${!n}">${icon(pages[id][0])}<span>${t(`ZoneTab.${id}`)}</span></button>`).join("")}</nav>
      ${ids.map((id, n) => `<div class="aha-page" data-form-page="${id}" ${n ? "hidden" : ""}>${pages[id][1]}</div>`).join("")}`;
  }

  extraButtons() {
    return this.zoneId ? `<button type="button" data-action="remove">${icon("fa-trash")}<span>${t("Zone.Delete")}</span></button>` : "";
  }

  async save(data) {
    const { entry, atlas } = this;
    // Um campo retirado do card guarda o valor antigo, caso volte.
    const values = Array.from({ length: FIELD_COUNT }, (_, n) => data[`value_${n}`] ?? entry.values[n]);
    const base = { name: data.name, color: data.color, visible: !!data.visible, values };
    if (!cleanZone(base)) return void notify("warn", "Zone.NeedsName");
    if (!atlas.active) return;
    const zone = cleanZone({ ...base, image: data.image, ...await readTerrainAndTables(data, data.name.trim()) });
    const id = this.zoneId ?? foundry.utils.randomID(8);
    if (!this.zoneId) this.onCreate?.(id);
    await this.close();
    await atlas.change(map => { map.zones[id] = zone; });
  }

  async removeZone() {
    const id = this.zoneId, { atlas } = this;
    await this.close();
    await atlas.change(map => {
      delete map.zones[id];
      for (const [key, zone] of Object.entries(map.hexes)) if (zone === id) delete map.hexes[key];
    });
    notify("info", "Zone.Deleted", { name: this.entry.name });
  }
}

export class FieldsForm extends FormWindow {
  constructor(atlas) {
    super({ id: "aha-fields", position: { width: 380 }, window: { title: t("Editor.Fields"), icon: "fa-solid fa-list" } });
    this.atlas = atlas;
  }

  fields() {
    return `<p class="aha-hint">${t("Field.Hint")}</p>${this.atlas.map.fields.map((label, n) =>
      line(t("Field.Number", { n: n + 1 }), `<input type="text" name="field_${n}" maxlength="40" value="${esc(label)}">`)).join("")}`;
  }

  async save(data) {
    await this.close();
    await this.atlas.change(map => { map.fields = map.fields.map((_, n) => String(data[`field_${n}`] ?? "").trim()); });
  }
}

/** Solta uma tabela em um tipo da região. */
export const linkTable = (atlas, id, type, uuid) => atlas.change(map => {
  map.zones[id] = { ...map.zones[id], tables: { ...map.zones[id].tables, [type]: uuid } };
});
