import { insetLine, offsetOf } from "./hexmath.mjs";

/** Letra e fonte do ícone, lidas da própria página: a versão do Font Awesome muda com o Foundry. */
const glyphs = {};
function readGlyph(name) {
  if (glyphs[name]) return glyphs[name];
  const probe = document.createElement("i");
  probe.className = `fa-solid ${name}`;
  probe.style.position = "absolute";
  document.body.append(probe);
  const { fontFamily, fontWeight } = getComputedStyle(probe, "::before");
  const text = getComputedStyle(probe, "::before").content.match(/"([^"]+)"/)?.[1] ?? "";
  probe.remove();
  return glyphs[name] = { text, fontFamily, fontWeight };
}

const number = color => Number.parseInt(color.slice(1), 16);

/** Desenho das fronteiras no mapa. */
export class FrontierLayer extends PIXI.Container {
  constructor(math) {
    super();
    this.math = math;
    this.eventMode = "none";
    this.zIndex = 1;
    [this.fills, this.lines, this.glow] = [0, 1, 2].map(() => this.addChild(new PIXI.Graphics()));
    this.signs = this.addChild(new PIXI.Container());
    this.outlines = {};
  }

  /** Acompanha o tamanho do hex; em mapa enorme engrossa, para não sumir com o zoom afastado. */
  #width(share) {
    const { size } = canvas.grid, { sceneWidth, sceneHeight } = canvas.dimensions;
    return Math.max(2, share * Math.max(size, Math.min(Math.max(sceneWidth, sceneHeight) / 25, size * 3)));
  }

  draw(map, shown, { visible, fill }) {
    this.visible = visible;
    this.outlines = this.math.outlines(map.hexes, shown);
    this.fills.clear();
    this.lines.clear();
    if (fill > 0) {
      const groups = {};
      for (const [key, id] of Object.entries(map.hexes)) if (shown(key)) (groups[id] ??= []).push(key);
      for (const [id, keys] of Object.entries(groups)) {
        this.fills.beginFill(number(map.zones[id].color), fill);
        for (const key of keys) this.#hex(this.fills, key);
        this.fills.endFill();
      }
    }
    const width = this.#width(0.04);
    for (const [id, lines] of Object.entries(this.outlines)) {
      this.lines.lineStyle({ width, color: number(map.zones[id].color), alpha: 0.85, cap: "round", join: "round" });
      this.#trace(this.lines, lines, width / 2);
    }
  }

  /**
   * Com o editor aberto: as marcas de cada hex e, na aba Hexágonos, quais têm conteúdo.
   * @param {{ key: string, icons: string[], open: boolean }[]} list  `open`: os jogadores já veem.
   */
  drawSigns(list) {
    for (const child of this.signs.removeChildren()) child.destroy({ children: true, texture: true, baseTexture: true });
    const { size } = canvas.grid, font = size * 0.21, gap = font * 0.35;
    for (const { key, icons, open } of list) {
      const shown = icons.slice(0, 3), color = open ? 0xf0c955 : 0xd8d3e4;
      const texts = shown.map(name => {
        const { text, fontFamily, fontWeight } = readGlyph(name);
        return new PIXI.Text(text, { fontFamily, fontWeight, fontSize: font, fill: color });
      });
      if (icons.length > 3) texts.push(new PIXI.Text(`+${icons.length - 3}`, { fontFamily: "sans-serif", fontWeight: "bold", fontSize: font * 0.8, fill: color }));
      const width = texts.reduce((sum, text) => sum + text.width, 0) + gap * (texts.length + 1), height = font * 1.6;
      const badge = this.signs.addChild(new PIXI.Container()), { x, y } = canvas.grid.getCenterPoint(offsetOf(key));
      badge.position.set(x - width / 2, y + size * 0.36 - height / 2);
      badge.addChild(new PIXI.Graphics().lineStyle({ width: Math.max(1, size * 0.012), color, alpha: open ? 0.9 : 0.35 }).beginFill(0x14121a, 0.86).drawRoundedRect(0, 0, width, height, height / 2).endFill());
      let left = gap;
      for (const text of texts) {
        text.position.set(left, (height - text.height) / 2);
        left += text.width + gap;
        badge.addChild(text);
      }
    }
  }

  highlight(map, key) {
    this.glow.clear();
    const id = key && map.hexes[key], zone = map.zones[id];
    if (!zone) return;
    const color = number(zone.color), lines = this.outlines[id] ?? [], width = this.#width(0.04);
    for (const [scale, tint, alpha] of [[2.6, color, 0.35], [1.4, 0xffffff, 0.9]]) {
      this.glow.lineStyle({ width: width * scale, color: tint, alpha, cap: "round", join: "round" });
      this.#trace(this.glow, lines, width / 2);
    }
    this.glow.lineStyle({ width: width * 0.7, color, alpha: 1 }).beginFill(color, 0.28);
    this.#hex(this.glow, key);
    this.glow.endFill();
  }

  #hex(graphics, key) {
    graphics.drawPolygon(canvas.grid.getVertices(offsetOf(key)).flatMap(p => [p.x, p.y]));
  }

  #trace(graphics, lines, inset) {
    for (const line of lines) {
      const points = insetLine(line, inset);
      graphics.moveTo(...points[0]);
      for (const point of points.slice(1)) graphics.lineTo(...point);
    }
  }
}
