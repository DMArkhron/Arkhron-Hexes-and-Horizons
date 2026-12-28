/** Grade hexagonal para testes, com os mesmos nomes e medidas da grade do Foundry (size = lado a lado do hex). */
export function hexGrid({ size = 100, columns = false, even = false, type = 2 }) {
  const long = size * 2 / Math.sqrt(3), mod = n => ((n % 2) + 2) % 2;
  const center = ({ i, j }) => {
    const [a, b] = columns ? [j, i] : [i, j]; // a: eixo dos hexes encaixados; b: eixo deslocado
    const shift = mod(a) === (even ? 0 : 1) ? size / 2 : 0;
    const u = b * size + size / 2 + shift, v = a * long * 0.75 + long / 2;
    return columns ? { x: v, y: u } : { x: u, y: v };
  };
  const getOffset = ({ x, y }) => {
    const [u, v] = columns ? [y, x] : [x, y], a0 = Math.round((v - long / 2) / (long * 0.75)), b0 = Math.round((u - size / 2) / size);
    let best = null, distance = Infinity;
    for (let a = a0 - 1; a <= a0 + 1; a++) for (let b = b0 - 2; b <= b0 + 1; b++) {
      const o = columns ? { i: b, j: a } : { i: a, j: b }, c = center(o), d = Math.hypot(c.x - x, c.y - y);
      if (d < distance) { best = o; distance = d; }
    }
    return best;
  };
  return {
    type, size, isHexagonal: true, columns, even, getCenterPoint: center, getOffset,
    getVertices: offset => {
      const c = center(offset), r = long / 2;
      return Array.from({ length: 6 }, (_, n) => { const t = Math.PI / 3 * n + (columns ? 0 : Math.PI / 6); return { x: c.x + r * Math.cos(t), y: c.y + r * Math.sin(t) }; });
    },
    getDirectPath: ([from, to]) => {
      const a = center(from), b = center(to), steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / (size * 0.45))), path = [];
      for (let n = 0; n <= steps; n++) {
        const o = getOffset({ x: a.x + (b.x - a.x) * n / steps + 1e-3, y: a.y + (b.y - a.y) * n / steps + 1e-3 });
        if (path.at(-1)?.i !== o.i || path.at(-1)?.j !== o.j) path.push(o);
      }
      return path;
    }
  };
}
