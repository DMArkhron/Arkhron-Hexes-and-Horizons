/** O estado das fronteiras na cena aberta: leitura, gravação, desfazer e quem vê o quê. */
import { ID, MARKS } from "./catalog.mjs";
import { explored } from "./compat.mjs";
import { HexMath, keyOf, offsetOf } from "./hexmath.mjs";
import { FrontierLayer } from "./layer.mjs";
import { canSee, cloneMap, emptyMap, mapChanges, readMap, sameGrid, writeMap } from "./model.mjs";
import { Card } from "./card.mjs";
import { quietHexes } from "./pins.mjs";
import { notify, t } from "./ui.mjs";

const MAX_UNDO = 30;
const stored = scene => scene?.getFlag(ID, "map") ?? null;

export const atlas = {
  map: null,
  math: null,
  layer: null,
  card: null,
  editor: null,
  /** Pins do diário por hex. */
  notes: new Map(),
  /** Mouse sobre o mapa: { key, x, y }. */
  hover: null,
  /** Traço em andamento: { before, id, cells }. */
  stroke: null,
  history: [],
  writes: 0,

  get active() { return !!this.map; },
  get gridSignature() {
    const { sceneX: x, sceneY: y } = canvas.dimensions;
    return { type: canvas.grid.type, size: canvas.grid.size, x, y };
  },
  get gridChanged() { return Object.keys(this.map.hexes).length > 0 && !sameGrid(this.map.grid, this.gridSignature); },
  setting: key => game.settings.get(ID, key),

  sees(key, gm = game.user.isGM) {
    return canSee(this.map, key, { gm, explored: gm ? null : explored(offsetOf(key)) });
  },

  /* ---------- Ligar e desligar ---------- */

  /** Lê a cena atual. Sem dados ou sem grade hexagonal, fica desligado. */
  open() {
    const scene = canvas.scene, raw = stored(scene);
    if (!raw) return this.close();
    if (!canvas.grid.isHexagonal) {
      if (game.user.isGM) notify("warn", "Warn.NotHex");
      return this.close();
    }
    const first = !this.active;
    this.map = readMap(raw);
    this.card ??= new Card(this);
    if (first) {
      this.math = new HexMath(canvas.grid);
      this.layer = canvas.interface.addChild(new FrontierLayer(this.math));
      this.indexNotes();
      if (game.user.isGM && this.gridChanged) notify("warn", "Warn.GridChanged");
    }
    this.refresh();
  },

  close() {
    this.stroke = null;
    this.editor?.close();
    this.card?.clear();
    if (this.layer && !this.layer.destroyed) this.layer.destroy({ children: true });
    this.map = this.math = this.layer = this.hover = null;
    this.history = [];
  },

  /** Primeira vez na cena. */
  async start() {
    await canvas.scene.setFlag(ID, "map", writeMap(emptyMap(this.gridSignature, [t("Field.Rule"), t("Field.Danger")])));
    if (!this.active) this.open();
  },

  remove() { return canvas.scene.unsetFlag(ID, "map"); },

  indexNotes() {
    this.notes.clear();
    for (const note of canvas.scene.notes) {
      if (!note.entry) continue;
      const key = keyOf(canvas.grid.getOffset({ x: note.x, y: note.y }));
      this.notes.set(key, [...(this.notes.get(key) ?? []), note]);
    }
  },

  /* ---------- Tela ---------- */

  refresh() {
    if (!this.active) return;
    this.layer.draw(this.map, key => this.sees(key), { visible: this.setting("showBorders"), fill: this.setting("fill") / 100 });
    if (!this.stroke) this.layer.drawSigns(this.signs());
    if (this.editor || !this.setting("showCard")) this.card.unpin();
    else this.card.refresh();
    this.refreshHover();
  },

  /** Selos do editor. Fora das abas Hexágonos e Marcas, nenhum. */
  signs() {
    const mode = this.editor?.signs;
    if (!mode) return [];
    const quiet = new Map(quietHexes().map(({ key, open }) => [key, open])), { details, hexes } = this.map;
    return [...new Set([...Object.keys(details), ...quiet.keys()])].filter(key => hexes[key]).map(key => {
      const detail = details[key];
      const content = quiet.has(key) || (detail && (detail.text || detail.image || detail.terrain || Object.values(detail.tables ?? {}).some(Boolean)));
      return { key, open: detail?.revealed ?? quiet.get(key), icons: [...(mode === "hexes" && content ? ["fa-file-lines"] : []), ...(detail?.marks ?? []).map(id => MARKS[id])] };
    }).filter(sign => sign.icons.length);
  },

  refreshHover() {
    if (!this.active) return;
    const key = this.hover && this.sees(this.hover.key) ? this.hover.key : null;
    this.layer.highlight(this.map, key ?? this.card.pinned);
    // Com um card fixo, o rápido não abre por cima; a região continua acendendo.
    if (key && !this.card.pinned && this.setting("showCard")) this.card.show(key, this.hover);
    else this.card.hide();
  },

  /* ---------- Gravar ---------- */

  /**
   * Aplica uma mudança e grava só a diferença. `edit` recebe uma cópia do mapa.
   * A tela muda na hora; se o servidor recusar, volta ao que está gravado.
   */
  async change(edit) {
    if (!this.active) return;
    const before = this.map, after = cloneMap(before);
    edit(after);
    this.history = [...this.history, before].slice(-MAX_UNDO);
    await this.write(before, after);
  },

  async undo() {
    const previous = this.history.pop();
    if (previous) await this.write(this.map, previous);
  },

  async write(before, after) {
    const scene = canvas.scene, changes = mapChanges(before, after);
    this.map = after;
    this.refresh();
    this.editor?.render();
    if (!Object.keys(changes).length) return;
    this.writes++;
    let failed = null;
    try {
      await scene.update(Object.fromEntries(Object.entries(changes).map(([path, value]) => [`flags.${ID}.map.${path}`, value])));
    } catch (error) { failed = error; }
    this.writes--;
    if (scene !== canvas.scene || !this.active) return;
    if (failed) {
      console.error(`${ID} |`, failed);
      notify("error", "Error.Save");
      this.history = [];
    }
    // Só relê depois da última gravação: um eco antigo não pode apagar um traço mais novo.
    if (!this.writes) this.reload();
  },

  /** Relê o que está gravado, sem perder o traço que está sendo pintado agora. */
  reload() {
    if (this.writes) return;
    if (!stored(canvas.scene) || !this.active) this.open();
    else {
      this.map = readMap(stored(canvas.scene));
      if (this.stroke) {
        this.stroke.before = cloneMap(this.map);
        for (const key of this.stroke.cells) this.dye(key, this.stroke.id);
      }
      this.refresh();
    }
    this.editor?.render();
  },

  /* ---------- Pintar ---------- */

  dye(key, id) {
    if (id && this.map.zones[id]) this.map.hexes[key] = id;
    else delete this.map.hexes[key];
  },

  /** `id` é a região, ou "" para apagar. */
  beginStroke(key, id, radius) {
    this.stroke = { before: this.map, id, radius, cells: new Set(), last: key };
    this.map = cloneMap(this.map);
    this.paint(key);
  },

  /** O mouse rápido pula hexes: pinta o caminho inteiro desde o último. */
  paint(key) {
    const { stroke } = this, { rect } = canvas.dimensions;
    const path = canvas.grid.getDirectPath([offsetOf(stroke.last), offsetOf(key)]).map(keyOf);
    stroke.last = key;
    let changed = false;
    for (const hex of new Set([...path, key].flatMap(k => this.math.disk(k, stroke.radius)))) {
      const { x, y } = canvas.grid.getCenterPoint(offsetOf(hex));
      if ((this.map.hexes[hex] ?? "") === stroke.id || !rect.contains(x, y)) continue;
      stroke.cells.add(hex);
      this.dye(hex, stroke.id);
      changed = true;
    }
    if (changed) this.refresh();
  },

  async endStroke() {
    const { stroke } = this;
    this.stroke = null;
    if (!stroke?.cells.size) return;
    this.history = [...this.history, stroke.before].slice(-MAX_UNDO);
    await this.write(stroke.before, this.map);
  }
};
