/** Janela para ler as tabelas do módulo, sortear e copiar para o mundo. */
import { ALL_TYPES } from "./catalog.mjs";
import { copyToWorld, libraryGroups, libraryRows, libraryTypes, tablesTranslated } from "./library.mjs";
import { splitScene } from "./model.mjs";
import { rollOn } from "./roll.mjs";
import { AhaWindow, esc, icon, notify, t } from "./ui.mjs";

export class TablesWindow extends AhaWindow {
  static current = null;
  static DEFAULT_OPTIONS = {
    id: "aha-tables", classes: ["aha-tables"], position: { width: 640 },
    window: { title: "AHA.Tables.Title", icon: "fa-solid fa-table-list" },
    actions: {
      roll: function () { return rollOn(this.ref, { type: this.type, place: t("Tables.Title"), terrain: this.group === "any" ? null : this.group }); },
      copy: async function () {
        const table = await copyToWorld(this.ref);
        notify("info", "Tables.Copied", { name: table.name });
      }
    }
  };

  static show() { return (this.current ??= new TablesWindow()).render({ force: true }); }

  type = "encounter";
  group = "forest";
  get ref() { return `lib:${this.group}/${this.type}`; }

  html() {
    const groups = libraryGroups(this.type);
    if (!groups.includes(this.group)) this.group = groups[0];
    const pick = (name, list, current, label) => `<select name="${name}" ${list.length < 2 ? "disabled" : ""}>${list.map(id =>
      `<option value="${id}" ${id === current ? "selected" : ""}>${label(id)}</option>`).join("")}</select>`;
    const scene = source => splitScene(source).map(p => (p.roll ? `<b>${esc(p.roll)}</b>` : p.role ? `<u data-tooltip="${esc(t(`Roles.${p.role}`))}">${esc(p.text)}</u>` : esc(p.text))).join("");
    const rows = (libraryRows(this.ref) ?? []).map(({ scene: text, note }) => `<li>${scene(text)}${note ? `<small>${scene(note)}</small>` : ""}</li>`);
    return `<div class="aha-row aha-picks">${pick("type", libraryTypes(), this.type, id => t(`Types.${id}`))}${pick("group", groups, this.group, id => t(`Terrains.${id}`))}</div>
      ${tablesTranslated() ? "" : `<p class="aha-hint">${t("Tables.Language")}</p>`}
      <ol data-scroll>${rows.join("")}</ol>
      <footer class="aha-tools"><button type="button" data-action="copy" data-tooltip="${esc(t("Tables.CopyHint"))}">${icon("fa-copy")}<span>${t("Tables.Copy")}</span></button>
        <button type="button" class="aha-main" data-action="roll">${icon(ALL_TYPES[this.type])}<span>${t("Tables.Roll")}</span></button></footer>`;
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.element.addEventListener("change", ({ target }) => {
      if (!["type", "group"].includes(target.name)) return;
      this[target.name] = target.value;
      this.render();
    });
  }

  _onClose(options) { super._onClose(options); TablesWindow.current = null; }
}
