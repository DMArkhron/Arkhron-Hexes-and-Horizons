import { ID } from "./catalog.mjs";
import { atlas } from "./atlas.mjs";
import { CastWindow, registerCast } from "./cast.mjs";
import { Editor } from "./editor.mjs";
import { loadLanguage, registerLanguage } from "./language.mjs";
import { adoptPreferences, importLegacy, offerLegacy, oldModules } from "./legacy.mjs";
import { loadLibrary } from "./library.mjs";
import { openAtlas } from "./pins.mjs";
import { listen } from "./pointer.mjs";
import { registerQuery, rollOn } from "./roll.mjs";
import { TablesWindow } from "./tables.mjs";
import { confirm, notify, t } from "./ui.mjs";

/** Abre ou fecha o editor. Em cena sem fronteiras, prepara a cena antes. */
async function toggleEditor() {
  if (!game.user.isGM) return;
  if (atlas.editor) return void atlas.editor.close();
  if (!canvas.ready || !canvas.scene) return void notify("warn", "Warn.NoScene");
  if (!canvas.grid.isHexagonal) {
    if (await confirm(t("Warn.HexTitle"), t("Warn.HexHow"), t("Warn.HexRisk"))) canvas.scene.sheet.render(true);
    return;
  }
  if (!atlas.active) await (canvas.scene.getFlag(ID, "map") ? atlas.open() : atlas.start());
  if (!atlas.active || atlas.editor) return;
  await new Editor(atlas).render({ force: true });
  atlas.refresh();
}

Hooks.once("init", () => {
  adoptPreferences();
  registerLanguage();
  registerCast();
  registerQuery();
  const client = (key, type, fallback, extra = {}) => game.settings.register(ID, key, {
    name: `AHA.Settings.${key}`, hint: `AHA.Settings.${key}Hint`, scope: "client", config: true, type, default: fallback,
    onChange: () => atlas.refresh(), ...extra
  });
  client("showBorders", Boolean, true);
  client("showCard", Boolean, true);
  client("fill", Number, 10, { range: { min: 0, max: 60, step: 5 } });

  // Registrado aqui para rodar depois do Hub, que cria o grupo dele ao carregar.
  Hooks.on("getSceneControlButtons", addControls);
  game.modules.get(ID).api = {
    toggleEditor, openAtlas, importLegacy, openCast: terrain => CastWindow.show(terrain), openTables: () => TablesWindow.show(),
    roll: (terrain, type) => rollOn(`lib:${terrain}/${type}`, { type, place: canvas.scene?.name ?? "", terrain })
  };
});

Hooks.once("i18nInit", loadLanguage);

Hooks.once("ready", async () => {
  listen();
  await loadLanguage();
  if (!game.user.isGM) return;
  const old = oldModules();
  if (old.length) notify("warn", "Warn.Other", { names: old.join(", ") });
  try { await loadLibrary(); } catch (error) {
    console.error(`${ID} |`, error);
    notify("error", "Error.Library");
  }
  await offerLegacy();
});

Hooks.on("canvasReady", () => atlas.open());
Hooks.on("canvasTearDown", () => atlas.close());

for (const hook of ["createNote", "updateNote", "deleteNote"]) {
  Hooks.on(hook, note => {
    if (!atlas.active || note.parent !== canvas.scene) return;
    atlas.indexNotes();
    atlas.refresh();
  });
}

/** Os pins ficam na mesma flag do módulo: mudança só neles não relê o mapa nem apaga o desfazer. */
function touchesMap(flags) {
  if (`-=${ID}` in flags) return true;
  if (!(ID in flags)) return false;
  return !flags[ID] || typeof flags[ID] !== "object" || Object.keys(flags[ID]).some(key => /^(-=)?map(\.|$)/.test(key));
}

Hooks.on("updateScene", (scene, changes, _options, userId) => {
  if (scene !== canvas.scene || !canvas.ready || !changes.flags) return;
  // Exploração nova muda o que os jogadores veem. O outro módulo precisa terminar de ler antes.
  if (changes.flags["world-explorer"] && atlas.active) setTimeout(() => atlas.refresh(), 100);
  if (!touchesMap(changes.flags)) return;
  // Mudança de outro mestre: desfazer apagaria o trabalho dele.
  if (userId !== game.user.id) atlas.history = [];
  const before = atlas.active;
  atlas.reload();
  if (atlas.active !== before) ui.controls.render({ reset: true });
});

function addControls(controls) {
  const editor = {
    name: "ahaEditor", title: t("Editor.Title"), icon: "fa-solid fa-paint-roller",
    button: true, visible: game.user.isGM, onChange: () => toggleEditor()
  };
  const add = (group, tool) => { group.tools[tool.name] = { ...tool, order: Object.keys(group.tools).length }; };
  const pins = { name: "ahaAtlas", title: t("Controls.Atlas"), icon: "fa-solid fa-map-location-dot", button: true, visible: true, onChange: () => openAtlas() };
  const hub = controls["arkhron-hub"];
  if (hub) {
    if (game.user.isGM) add(hub, { ...editor, name: "arkhron-hub-hexes-horizons", title: "Hexes & Horizons" });
    add(hub, { ...pins, name: "arkhron-hub-hexes-horizons-pins" });
  }
  const { tokens } = controls;
  if (!tokens) return;
  if (canvas.scene?.getFlag(ID, "map") && canvas.grid?.isHexagonal) {
    for (const [name, title, icon, key] of [
      ["ahaBorders", "Controls.Borders", "fa-solid fa-draw-polygon", "showBorders"], ["ahaCard", "Controls.Card", "fa-solid fa-circle-info", "showCard"]
    ]) {
      add(tokens, { name, title: t(title), icon, toggle: true, visible: true, active: game.settings.get(ID, key), onChange: (_event, on) => game.settings.set(ID, key, on) });
    }
  }
  if (game.user.isGM) add(tokens, editor);
  add(tokens, pins);
}
