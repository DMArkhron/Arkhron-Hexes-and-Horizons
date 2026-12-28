/** Editor de fronteiras: cinco abas, uma por tarefa. O clique no mapa sempre faz o que a aba aberta diz. */
import { ALL_TYPES, ID, MARKS, TERRAINS } from "./catalog.mjs";
import { CastWindow } from "./cast.mjs";
import { mapPoint } from "./compat.mjs";
import { FieldsForm, ZoneForm, linkTable, markTiles } from "./forms.mjs";
import { importLegacy } from "./legacy.mjs";
import { refName, rollOn } from "./roll.mjs";
import { MAX_FILE, exportFile, hexCard, importFile, sameGrid, toggleMark } from "./model.mjs";
import { clearHex, editHex, exportPins, importPins, newPinAt, openAtlas, toggleHex } from "./pins.mjs";
import { TablesWindow } from "./tables.mjs";
import { AhaWindow, acceptDrops, confirm, contrast, esc, hexCluster, icon, notify, t } from "./ui.mjs";

const SIZES = [1, 7, 19];
const TABS = { regions: "fa-draw-polygon", hexes: "fa-location-dot", marks: "fa-stamp", rolls: "fa-dice-d20", scene: "fa-gear" };
/** Ferramentas da aba Hexágonos. */
const TOOLS = { details: "fa-pen", pin: "fa-map-pin", eye: "fa-eye", clear: "fa-broom" };
const ERASE = "", SELF = "@";
const markOf = brush => (brush?.startsWith("@mark:") ? brush.slice(6) : null);

export function openCompendium() {
  const pack = game.packs.get(`${ID}.hexes-horizons-tables`);
  if (pack) pack.render({ force: true });
  else notify("warn", "Tables.NoPack");
}

export class Editor extends AhaWindow {
  static DEFAULT_OPTIONS = {
    id: "aha-editor", classes: ["aha-editor"], position: { width: 420, top: 80, left: 140 },
    window: { title: "AHA.Editor.Title", icon: "fa-solid fa-paint-roller" },
    actions: {
      // Não pode se chamar "tab": o Foundry reserva esse nome e engole o clique.
      view: function (_event, { dataset }) { this.tab = dataset.view; this.render(); this.atlas.refresh(); },
      pick: function (_event, { dataset }) { this.brush = dataset.brush; this.render(); },
      size: function (_event, { dataset }) { this.radius = Number(dataset.radius); this.render(); },
      eye: function (_event, { dataset }) { return this.atlas.change(map => { const zone = map.zones[dataset.zone]; map.zones[dataset.zone] = { ...zone, visible: !zone.visible }; }); },
      edit: function (_event, { dataset }) { return new ZoneForm(this.atlas, dataset.zone).render({ force: true }); },
      add: function () { return new ZoneForm(this.atlas, null, id => { this.#brushes.regions = id; }).render({ force: true }); },
      undo: function () { return this.atlas.undo(); },
      roll: function (_event, { dataset }) { return this.roll(dataset.type); },
      cast: function () { return CastWindow.show(hexCard(this.atlas.map, this.target, true)?.terrain); },
      tables: () => TablesWindow.show(),
      compendium: () => openCompendium(),
      atlas: () => openAtlas(),
      fields: function () { return new FieldsForm(this.atlas).render({ force: true }); },
      legacy: () => importLegacy(),
      export: function () { this.exportMap(); },
      import: function () { this.pickFile(); },
      grid: function () { return this.atlas.change(map => { map.grid = this.atlas.gridSignature; }); },
      remove: function () { return this.removeMap(); }
    }
  };

  tab = "regions";
  radius = 0;
  /** Hex escolhido na aba Sorteios. */
  target = null;
  /** Cada aba lembra a própria ferramenta. Em Regiões: id da região, "" para apagar ou null sem regiões. */
  #brushes = { regions: null, hexes: "@details", marks: "@mark:settlement", rolls: SELF, scene: SELF };
  get brush() { return this.#brushes[this.tab]; }
  set brush(value) { this.#brushes[this.tab] = value; }

  constructor(atlas) {
    super();
    this.atlas = atlas;
    atlas.editor = this;
  }

  /** O que o mapa mostra em cada hex enquanto a aba está aberta. */
  get signs() { return ["hexes", "marks"].includes(this.tab) ? this.tab : null; }

  html() {
    const { atlas } = this;
    if (!atlas.active) return "";
    const { zones } = atlas.map, ids = Object.keys(zones), { regions } = this.#brushes;
    if (regions === null || (regions !== ERASE && !zones[regions])) this.#brushes.regions = ids[0] ?? null;
    if (!atlas.map.hexes[this.target]) this.target = null;
    const tabs = Object.entries(TABS).map(([id, glyph]) => `<button type="button" role="tab" data-action="view" data-view="${id}" aria-selected="${this.tab === id}">${icon(glyph)}<span>${t(`Tab.${id}`)}</span></button>`);
    return `<nav class="aha-tabs" role="tablist">${tabs.join("")}</nav>
      ${atlas.gridChanged ? `<div class="aha-notice">${t("Warn.GridChanged")}<button type="button" data-action="grid">${t("Editor.AcceptGrid")}</button></div>` : ""}
      ${this.#status()}
      <div class="aha-panel" role="tabpanel">${this[`_${this.tab}`]()}</div>
      <footer class="aha-foot"><button type="button" data-action="undo" ${atlas.history.length ? "" : "disabled"}>${icon("fa-rotate-left")}<span>${t("Editor.Undo")}</span></button>
        <button type="button" data-action="atlas">${icon("fa-map-location-dot")}<span>${t("Editor.Atlas")}</span></button></footer>`;
  }

  /** Diz o que o clique no mapa faz agora. */
  #status() {
    const zone = this.atlas.map.zones[this.#brushes.regions], mark = markOf(this.brush);
    const say = (glyph, text, color = "") => `<p class="aha-status" ${color ? `style="--aha-zone:${esc(color)}"` : ""}>${icon(glyph)}<span>${text}</span></p>`;
    if (this.tab === "regions") {
      if (this.brush === ERASE) return say("fa-eraser", t("Status.Erase"));
      return zone ? say("fa-paintbrush", t("Status.Paint", { name: `<strong>${esc(zone.name)}</strong>` }), zone.color) : say("fa-hand-point-down", t("Status.Empty"));
    }
    if (this.tab === "hexes") return say(TOOLS[this.brush.slice(1)], t(`Status.${this.brush.slice(1)}`));
    if (mark) return say(MARKS[mark], t("Status.Mark", { name: `<strong>${t(`Marks.${mark}`)}</strong>` }));
    return say(TABS[this.tab], t(`Status.${this.tab}`));
  }

  _regions() {
    const { zones, hexes } = this.atlas.map, count = {};
    for (const id of Object.values(hexes)) count[id] = (count[id] ?? 0) + 1;
    const rows = Object.entries(zones).map(([id, { name, color, visible, terrain }]) => {
      const eye = esc(t(visible ? "Zone.Shown" : "Zone.Hidden")), edit = esc(t("Zone.Edit"));
      return `<li data-zone="${id}" style="--aha-zone:${esc(color)}" class="${this.brush === id ? "aha-on" : ""}">
        <button type="button" class="aha-name" data-action="pick" data-brush="${id}" aria-pressed="${this.brush === id}">
          <i class="aha-hex" style="color:${contrast(color)}">${terrain ? icon(TERRAINS[terrain]) : ""}</i>
          <span><strong>${esc(name)}</strong><small>${terrain ? `${t(`Terrains.${terrain}`)} · ` : ""}${t("Zone.Count", { count: count[id] ?? 0 })}</small></span></button>
        <button type="button" class="aha-ghost" data-action="eye" data-zone="${id}" aria-pressed="${visible}" data-tooltip="${eye}" aria-label="${eye}">${icon(visible ? "fa-eye" : "fa-eye-slash")}</button>
        <button type="button" class="aha-ghost" data-action="edit" data-zone="${id}" data-tooltip="${edit}" aria-label="${edit}">${icon("fa-pen")}</button></li>`;
    });
    const sizes = SIZES.map((n, radius) => `<button type="button" data-action="size" data-radius="${radius}" aria-pressed="${this.radius === radius}" data-tooltip="${esc(t("Zone.Count", { count: n }))}" aria-label="${esc(t("Zone.Count", { count: n }))}">${hexCluster(radius)}</button>`);
    return `${canvas.worldExplorer?.enabled ? `<p class="aha-hint">${t("Editor.Explorer")}</p>` : ""}
      ${rows.length ? `<div class="aha-brush"><span>${t("Editor.Brush")}</span><div class="aha-segments">${sizes.join("")}</div>
          <button type="button" data-action="pick" data-brush="" aria-pressed="${this.brush === ERASE}">${icon("fa-eraser")}<span>${t("Editor.Erase")}</span></button></div>
        <ul class="aha-zones" data-scroll>${rows.join("")}</ul>` : ""}
      <button type="button" class="${rows.length ? "aha-add" : "aha-main"}" data-action="add">${icon("fa-plus")}<span>${t("Zone.New")}</span></button>`;
  }

  _hexes() {
    return `<div class="aha-cards">${Object.entries(TOOLS).map(([id, glyph]) => `<button type="button" data-action="pick" data-brush="@${id}" aria-pressed="${this.brush === `@${id}`}">
      ${icon(glyph)}<strong>${t(`Tool.${id}`)}</strong><small>${t(`Tool.${id}Hint`)}</small></button>`).join("")}</div>
      <p class="aha-legend"><span>${icon("fa-file-lines")}${t("Legend.content")}</span><span class="aha-seen">${icon("fa-circle")}${t("Legend.shown")}</span><span>${icon("fa-circle")}${t("Legend.hidden")}</span></p>`;
  }

  _marks() {
    const current = markOf(this.brush);
    return `<div class="aha-palette" data-scroll>${markTiles((id, content) => `<button type="button" class="aha-tile" data-action="pick" data-brush="@mark:${id}" aria-pressed="${current === id}">${content}</button>`)}</div>
      <p class="aha-hint">${t("Mark.Hint")}</p>`;
  }

  _rolls() {
    const data = this.target && hexCard(this.atlas.map, this.target, true), types = Object.keys(data?.tables ?? {});
    const row = (action, glyph) => this.#row(action, glyph);
    return `${data ? `<div class="aha-target" style="--aha-zone:${esc(data.zone.color)}"><i class="aha-hex" style="color:${contrast(data.zone.color)}">${data.terrain ? icon(TERRAINS[data.terrain]) : ""}</i>
        <span><strong>${esc(data.zone.name)}</strong><small>Hex ${this.target.replace("_", ".")}${data.terrain ? ` · ${t(`Terrains.${data.terrain}`)}` : ""}</small></span></div>` : ""}
      ${types.length ? `<div class="aha-tiles">${types.map(type => `<button type="button" class="aha-tile" data-action="roll" data-type="${type}" data-tooltip="${esc(t("Card.RollIn", { name: refName(data.tables[type]) }))}">${icon(ALL_TYPES[type])}<span>${t(`Types.${type}`)}</span></button>`).join("")}</div>`
        : `<p class="aha-empty">${icon("fa-dice-d20")}${t(data ? "Card.NoTables" : "Status.rolls")}</p>`}
      <div class="aha-list">${row("tables", "fa-table-list")}${row("compendium", "fa-book-atlas")}${row("cast", "fa-masks-theater")}</div>`;
  }

  _scene() {
    return `<div class="aha-list">${this.#row("fields", "fa-list")}${this.#row("export", "fa-file-export")}${this.#row("import", "fa-file-import")}${this.#row("legacy", "fa-boxes-packing")}${this.#row("remove", "fa-trash", "aha-danger")}</div>`;
  }

  #row(action, glyph, kind = "") {
    return `<button type="button" class="aha-line ${kind}" data-action="${action}">${icon(glyph)}<span><strong>${t(`Action.${action}`)}</strong><small>${t(`Action.${action}Hint`)}</small></span></button>`;
  }

  roll(type) {
    const data = hexCard(this.atlas.map, this.target, true);
    if (data?.tables[type]) return rollOn(data.tables[type], { type, place: `${data.zone.name}, Hex ${this.target.replace("_", ".")}`, terrain: data.terrain });
  }

  /** Clique esquerdo no mapa com o editor aberto. */
  useBrush(key, event) {
    const { atlas, brush } = this;
    if (this.tab === "scene") return;
    if (this.tab === "regions") return brush === null ? void notify("info", "Status.Empty") : atlas.beginStroke(key, brush, this.radius);
    if (brush === "@pin") return void newPinAt(key, mapPoint(event));
    if (brush === "@clear") return void clearHex(key);
    if (!atlas.map.hexes[key]) return void notify("info", "Hex.Unpainted");
    if (brush === "@details") return void editHex(key);
    if (brush === "@eye") return void toggleHex(key);
    if (this.tab === "marks") return void atlas.change(map => toggleMark(map, key, markOf(brush)));
    this.target = key;
    this.render();
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    acceptDrops(this.element, "li[data-zone]", "RollTable", async (table, row) => {
      const id = row.dataset.zone;
      await linkTable(this.atlas, id, "encounter", table.uuid);
      notify("info", "Zone.Linked", { zone: this.atlas.map.zones[id].name, table: table.name });
    });
  }

  _onClose(options) {
    super._onClose(options);
    if (this.atlas.editor !== this) return;
    this.atlas.editor = null;
    if (this.atlas.stroke) this.atlas.endStroke();
    this.atlas.refresh();
  }

  exportMap() {
    const name = canvas.scene.name.slugify?.({ strict: true }) || "scene";
    foundry.utils.saveDataToFile(exportFile(this.atlas.map, exportPins(canvas.scene)), "application/json", `hexes-horizons-${name}.json`);
  }

  pickFile() {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json" });
    input.addEventListener("change", () => input.files[0] && this.importMap(input.files[0]));
    input.click();
  }

  async importMap(file) {
    let map, raw;
    try {
      if (file.size > MAX_FILE) throw new Error("Big");
      const source = await file.text();
      map = importFile(source);
      raw = JSON.parse(source);
    } catch (error) {
      const known = ["Big", "Json", "Unknown", "Newer"].includes(error.message);
      return void notify("error", `Import.${known ? error.message : "Unknown"}`);
    }
    const { atlas } = this, size = m => ({ zones: Object.keys(m.zones).length, hexes: Object.keys(m.hexes).length });
    const sure = await confirm(t("Import.Title"), t("Import.File", size(map)), t("Import.Replace", size(atlas.map)),
      sameGrid(map.grid, atlas.gridSignature) ? "" : `<strong>${t("Import.Grid")}</strong>`, raw.pins?.length ? t("Import.Pins", { pins: raw.pins.length }) : "", t("Import.Undo"));
    if (!sure || !atlas.active) return;
    this.#brushes.regions = null;
    await atlas.change(current => Object.assign(current, map, { grid: atlas.gridSignature }));
    await importPins(canvas.scene, raw);
  }

  async removeMap() {
    if (await confirm(t("Action.remove"), t("Editor.RemoveSure"))) await this.atlas.remove();
  }
}
