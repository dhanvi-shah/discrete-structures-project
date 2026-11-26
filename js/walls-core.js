export function rowPatterns(width) {
  const found = [];
  const rec = (pos, bricks) => {
    if (pos === width) {
      found.push(bricks.slice());
      return;
    }
    for (const brick of [2, 3]) {
      if (pos + brick <= width) {
        bricks.push(brick);
        rec(pos + brick, bricks);
        bricks.pop();
      }
    }
  };
  rec(0, []);
  return found;
}

export function joints(bricks) {
  const marks = new Set();
  let x = 0;
  for (let i = 0; i < bricks.length - 1; i += 1) {
    x += bricks[i];
    marks.add(x);
  }
  return marks;
}

export function brickCode(bricks) {
  return bricks.join("");
}

export function disjoint(a, b) {
  for (const x of a) if (b.has(x)) return false;
  return true;
}

export function neighbourLists(jointSets) {
  const n = jointSets.length;
  const adj = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (disjoint(jointSets[i], jointSets[j])) adj[i].push(j);
    }
  }
  return adj;
}

export function countOpen(width, height) {
  const pats = rowPatterns(width);
  const adj = neighbourLists(pats.map(joints));
  let f = Array(pats.length).fill(1n);
  for (let h = 1; h < height; h += 1) {
    const nxt = Array(pats.length).fill(0n);
    for (let i = 0; i < pats.length; i += 1) {
      if (f[i] === 0n) continue;
      for (const j of adj[i]) nxt[j] += f[i];
    }
    f = nxt;
  }
  return f.reduce((a, b) => a + b, 0n);
}

export function countRepeating(width, height) {
  const pats = rowPatterns(width);
  const adj = neighbourLists(pats.map(joints));
  const n = pats.length;
  let total = 0n;
  for (let s = 0; s < n; s += 1) {
    let f = Array(n).fill(0n);
    f[s] = 1n;
    for (let h = 1; h < height; h += 1) {
      const nxt = Array(n).fill(0n);
      for (let i = 0; i < n; i += 1) {
        if (f[i] === 0n) continue;
        for (const j of adj[i]) nxt[j] += f[i];
      }
      f = nxt;
    }
    for (const j of adj[s]) total += f[j];
  }
  return total;
}

const pathTraceCache = new Map([
  [0, 3n],
  [1, 5n],
  [2, 13n],
]);

export function pathTrace(k) {
  if (pathTraceCache.has(k)) return pathTraceCache.get(k);
  const value = 5n * pathTrace(k - 1) - 6n * pathTrace(k - 2) + pathTrace(k - 3);
  pathTraceCache.set(k, value);
  return value;
}

export function closedFormEven(height) {
  if (height % 2) return 0n;
  const k = height / 2;
  return 2n * (1n + 3n ** BigInt(k) + pathTrace(k));
}

export const COMPONENT_META = {
  "222222": "edge",
  "32223": "edge",
  "32232": "path",
  "22233": "path",
  "32322": "path",
  "22323": "path",
  "33222": "path",
  "23223": "path",
  "3333": "star-centre",
  "22332": "star-leaf",
  "23232": "star-leaf",
  "23322": "star-leaf",
};

export const PATH_ORDER = ["32232", "22233", "32322", "22323", "33222", "23223"];
export const STAR_LEAVES = ["22332", "23232", "23322"];
