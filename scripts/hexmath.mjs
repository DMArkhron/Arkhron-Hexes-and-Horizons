/** Contas de hex. Só dependem de uma grade com getOffset, getCenterPoint e getVertices. */
export const keyOf = ({ i, j }) => `${i}_${j}`;
export const offsetOf = key => { const [i, j] = key.split("_").map(Number); return { i, j }; };

export class HexMath {
  #cache = new Map();
  constructor(grid) { this.grid = grid; }

  /** Os seis lados: pontas, vizinho do outro lado e direção para dentro. */
  sides(key) {
    const known = this.#cache.get(key);
    if (known) return known;
    const center = this.grid.getCenterPoint(offsetOf(key)), points = this.grid.getVertices(offsetOf(key));
    const sides = points.map((a, n) => {
      const b = points[(n + 1) % points.length];
      const mx = (a.x + b.x) / 2 - center.x, my = (a.y + b.y) / 2 - center.y, length = Math.hypot(mx, my);
      return { a, b, inward: { x: -mx / length, y: -my / length }, neighbor: keyOf(this.grid.getOffset({ x: center.x + 2 * mx, y: center.y + 2 * my })) };
    });
    // Um canto é o encontro de três hexes: o nome dele não depende de arredondar coordenadas.
    sides.forEach((side, n) => { side.corner = [key, side.neighbor, sides.at(n - 1).neighbor].sort().join("|"); });
    this.#cache.set(key, sides);
    return sides;
  }

  /** O hex e todos a até `radius` passos. */
  disk(key, radius) {
    const found = new Set([key]);
    let edge = [key];
    for (let step = 0; step < radius; step++) {
      edge = edge.flatMap(hex => this.sides(hex).map(s => s.neighbor)).filter(hex => !found.has(hex) && found.add(hex));
    }
    return [...found];
  }

  /**
   * Contorno de cada região, em linhas contínuas. Com `shown`, lados de hexes que o usuário não vê ficam de fora.
   * @returns {Record<string, {closed: boolean, sides: object[]}[]>}
   */
  outlines(hexes, shown = () => true) {
    const starts = {};
    for (const [key, id] of Object.entries(hexes)) {
      if (!shown(key)) continue;
      const sides = this.sides(key);
      sides.forEach((side, n) => {
        if (hexes[side.neighbor] !== id) (starts[id] ??= new Map()).set(side.corner, { ...side, end: sides[(n + 1) % sides.length].corner });
      });
    }
    const result = {};
    for (const [id, open] of Object.entries(starts)) {
      const ends = new Set([...open.values()].map(side => side.end));
      // Primeiro as linhas que têm começo; o que sobra são voltas completas.
      const order = [...open.keys()].sort((a, b) => ends.has(a) - ends.has(b));
      result[id] = [];
      for (const corner of order) {
        const sides = [];
        for (let side = open.get(corner), at = corner; side; at = side.end, side = open.get(at)) { sides.push(side); open.delete(at); }
        if (sides.length) result[id].push({ closed: sides.at(-1).end === corner, sides });
      }
    }
    return result;
  }
}

/** Pontos da linha, puxados `inset` para dentro da região: duas vizinhas mostram as duas cores. */
export function insetLine({ closed, sides }, inset) {
  const shift = (point, before, after) => {
    if (!before || !after) { const { x, y } = (before ?? after).inward; return [point.x + x * inset, point.y + y * inset]; }
    const p = before.inward, q = after.inward, scale = inset / (1 + p.x * q.x + p.y * q.y);
    return [point.x + (p.x + q.x) * scale, point.y + (p.y + q.y) * scale];
  };
  const line = sides.map((side, n) => shift(side.a, sides[n - 1] ?? (closed ? sides.at(-1) : null), side));
  line.push(closed ? line[0] : shift(sides.at(-1).b, sides.at(-1), null));
  return line;
}
