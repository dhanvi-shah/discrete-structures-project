export const EDGES = {
  AB: 16, AC: 12, AD: 21, BD: 17,
  BE: 20, CD: 28, CF: 31, DE: 18,
  DF: 19, DG: 23, EG: 11, FG: 27,
};

export const SITES = ["A", "B", "C", "D", "E", "F", "G"];
export const LABELS = Object.keys(EDGES);

export function combinations(items, k) {
  const result = [];
  const n = items.length;
  const pick = (start, acc) => {
    if (acc.length === k) {
      result.push(acc.slice());
      return;
    }
    for (let i = start; i <= n - (k - acc.length); i += 1) {
      acc.push(items[i]);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return result;
}

class UnionFind {
  constructor(nodes) {
    this.parent = Object.fromEntries(nodes.map((n) => [n, n]));
    this.components = nodes.length;
  }
  find(x) {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]];
      x = this.parent[x];
    }
    return x;
  }
  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;
    this.parent[rb] = ra;
    this.components -= 1;
    return true;
  }
}

export function isSpanningTree(labels) {
  const uf = new UnionFind(SITES);
  for (const label of labels) {
    if (!uf.union(label[0], label[1])) return false;
  }
  return uf.components === 1;
}

export function enumerateTrees() {
  const trees = [];
  for (const combo of combinations(LABELS, 6)) {
    if (isSpanningTree(combo)) {
      const cost = combo.reduce((sum, e) => sum + EDGES[e], 0);
      trees.push({ edges: combo, set: new Set(combo), cost });
    }
  }
  return trees;
}

export function analyseOutages(trees) {
  return combinations(LABELS, 2).map((pair) => {
    const surviving = trees.filter((t) => !t.set.has(pair[0]) && !t.set.has(pair[1]));
    const minCost = surviving.reduce((m, t) => Math.min(m, t.cost), Infinity);
    return {
      pair,
      count: surviving.length,
      minCost: Number.isFinite(minCost) ? minCost : null,
      surviving,
    };
  });
}

export function kruskal(failed = new Set()) {
  const sorted = LABELS
    .filter((e) => !failed.has(e))
    .slice()
    .sort((a, b) => EDGES[a] - EDGES[b] || a.localeCompare(b));
  const uf = new UnionFind(SITES);
  const used = [];
  for (const e of sorted) {
    if (uf.union(e[0], e[1])) {
      used.push(e);
      if (used.length === SITES.length - 1) break;
    }
  }
  if (used.length !== SITES.length - 1) return null;
  return { edges: used, cost: used.reduce((s, e) => s + EDGES[e], 0) };
}

export const OUTER = ["A", "B", "C", "E", "F", "G"];

export function incident(site) {
  return LABELS.filter((e) => e.includes(site));
}

export function isMinimizingPair(pair) {
  return OUTER.some((site) => {
    const links = incident(site);
    return links.includes(pair[0]) && links.includes(pair[1]);
  });
}
