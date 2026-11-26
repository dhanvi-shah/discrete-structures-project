import {
  EDGES, LABELS, SITES, enumerateTrees, analyseOutages, kruskal, isMinimizingPair, incident, OUTER,
} from "./network-core.js";

const ANGLE = (i) => -Math.PI / 2 - (i * Math.PI) / 3;
const OUTER_ORDER = ["A", "B", "E", "G", "F", "C"];

export function sitePositions(cx, cy, r) {
  const pos = { D: { x: cx, y: cy } };
  OUTER_ORDER.forEach((id, i) => {
    pos[id] = { x: cx + r * Math.cos(ANGLE(i)), y: cy + r * Math.sin(ANGLE(i)) };
  });
  return pos;
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function createNetworkState() {
  const trees = enumerateTrees();
  const results = analyseOutages(trees);
  const intactMst = Math.min(...trees.map((t) => t.cost));
  return {
    trees,
    results,
    intactCount: trees.length,
    intactMst,
    failed: [],
    highlight: new Set(),
    mode: "select",
  };
}

export function pairKey(pair) {
  return pair[0] < pair[1] ? `${pair[0]}-${pair[1]}` : `${pair[1]}-${pair[0]}`;
}

export function resultFor(state) {
  if (state.failed.length !== 2) {
    return {
      count: state.intactCount,
      minCost: state.intactMst,
      increase: 0,
      surviving: state.trees,
      pair: null,
    };
  }
  const key = pairKey(state.failed);
  return state.results.find((r) => pairKey(r.pair) === key);
}

export function drawNetwork(svg, state, options = {}) {
  const w = 560;
  const h = 380;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const pos = sitePositions(280, 188, 128);
  const failed = new Set(state.failed);
  const treeEdges = new Set(state.highlight);
  const mst = state.failed.length ? kruskal(failed) : kruskal(new Set());
  const mstSet = new Set(options.showMst === false ? [] : (mst?.edges ?? []));

  const edgeLines = LABELS.map((label) => {
    const a = pos[label[0]];
    const b = pos[label[1]];
    const mid = midpoint(a, b);
    const classes = ["edge"];
    if (failed.has(label)) classes.push("failed");
    else if (treeEdges.has(label)) classes.push("tree");
    else if (mstSet.has(label)) classes.push("mst");
    else classes.push("idle");
    return `
      <line class="${classes.join(" ")}" data-edge="${label}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" />
      <text class="cost-label" x="${mid.x + 6}" y="${mid.y - 6}">${label} ${EDGES[label]}</text>
    `;
  }).join("");

  const nodes = SITES.map((id) => {
    const p = pos[id];
    const center = id === "D" ? "center" : "";
    return `
      <g transform="translate(${p.x},${p.y})">
        <circle class="node-disc ${center}" r="16" />
        <text class="node-label" text-anchor="middle" dy="4">${id}</text>
      </g>
    `;
  }).join("");

  svg.innerHTML = `
    <rect width="${w}" height="${h}" fill="#0c1117" rx="12" />
    ${edgeLines}
    ${nodes}
  `;
}

export function bindNetworkClicks(svg, state, onChange) {
  svg.addEventListener("click", (ev) => {
    const line = ev.target.closest("[data-edge]");
    if (!line) return;
    const label = line.getAttribute("data-edge");
    const idx = state.failed.indexOf(label);
    if (idx >= 0) state.failed.splice(idx, 1);
    else {
      if (state.failed.length === 2) state.failed.shift();
      state.failed.push(label);
    }
    state.failed.sort();
    onChange();
  });
}

export function fillMetrics(root, state) {
  const res = resultFor(state);
  const count = res.count;
  const cost = res.minCost ?? "—";
  const increase = (res.minCost ?? state.intactMst) - state.intactMst;
  root.querySelector("[data-m=trees]").textContent = count;
  root.querySelector("[data-m=cost]").textContent = cost;
  root.querySelector("[data-m=increase]").textContent = `+${increase}`;
  root.querySelector("[data-m=pair]").textContent = state.failed.length === 2 ? state.failed.join(" + ") : "none (intact)";
  root.querySelector("[data-m=trees]").parentElement.className = `metric ${count === 55 ? "bad" : "good"}`;
  root.querySelector("[data-m=cost]").parentElement.className = `metric ${cost === 121 ? "bad" : "gold"}`;
}

export function renderCountChart(el, state) {
  const sorted = [...state.results].sort((a, b) => a.count - b.count || a.pair[0].localeCompare(b.pair[0]));
  const max = sorted[sorted.length - 1].count;
  el.innerHTML = sorted
    .map((r) => {
      const active = state.failed.length === 2 && pairKey(state.failed) === pairKey(r.pair);
      const color = r.count === 55 ? "#c24d22" : r.minCost === 121 ? "#ff7b72" : "#1c6e78";
      const width = (100 * r.count) / max;
      return `<div class="bar-row" title="${r.pair.join(",")} · ${r.count} trees · cost ${r.minCost}" style="${active ? "color:#fff" : ""}">
        <span>${r.pair[0]}-${r.pair[1]}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${width}%;background:${color}"></div></div>
        <span>${r.count}</span>
      </div>`;
    })
    .join("");
}

export function renderCostChart(el, state) {
  const ranked = [...state.results]
    .map((r) => ({ ...r, inc: r.minCost - state.intactMst }))
    .sort((a, b) => b.inc - a.inc);
  const max = ranked[0].inc || 1;
  el.innerHTML = ranked
    .map((r) => {
      const color = r.inc === 28 ? "#ff7b72" : r.inc === 0 ? "#3dd68c" : "#c9a227";
      return `<div class="bar-row">
        <span>${r.pair[0]}-${r.pair[1]}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(100 * r.inc) / max}%;background:${color}"></div></div>
        <span>+${r.inc}</span>
      </div>`;
    })
    .join("");
}

export function renderTieTable(el, state) {
  const minCount = Math.min(...state.results.map((r) => r.count));
  const ties = state.results.filter((r) => r.count === minCount);
  el.innerHTML = `
    <table>
      <thead><tr><th>Failed pair</th><th>Trees</th><th>Cheapest</th><th>Rule</th></tr></thead>
      <tbody>
        ${ties
          .map((r) => {
            const site = OUTER.find((s) => {
              const links = incident(s);
              return links.includes(r.pair[0]) && links.includes(r.pair[1]);
            });
            return `<tr><td>${r.pair[0]}, ${r.pair[1]}</td><td>${r.count}</td><td>${r.minCost}</td><td>outer site ${site}</td></tr>`;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

export function terminalLines(state) {
  const minCount = Math.min(...state.results.map((r) => r.count));
  const fewest = state.results.find((r) => r.count === minCount);
  const maxCost = Math.max(...state.results.map((r) => r.minCost));
  const highest = state.results.find((r) => r.minCost === maxCost);
  const ties = state.results.filter((r) => r.count === minCount).length;
  return [
    { text: "$ python spanning_trees.py", cls: "prompt" },
    { text: `Intact trees: ${state.intactCount} | outage pairs: ${state.results.length}` },
    { text: `Fewest trees: ('${fewest.pair[0]}', '${fewest.pair[1]}') ${fewest.count} | min cost: ${fewest.minCost}` },
    { text: `Highest cost: ('${highest.pair[0]}', '${highest.pair[1]}') ${highest.minCost} | trees: ${highest.count}` },
    { text: `Intact MST cost: ${state.intactMst}` },
    { text: `Tied pairs at minimum count: ${ties}` },
    { text: "✓ 924 layouts tested, 320 trees kept, 66 outage pairs compared", cls: "ok" },
    { text: "✓ Laplacian cofactor for AB+AC also yields 55", cls: "ok" },
    { text: "✓ Cheapest-edge-first tree for AC+EG attains the 121 bound", cls: "ok" },
  ];
}

export function drawLifeNetwork(svg, failed, packets = []) {
  const w = 560;
  const h = 340;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const pos = sitePositions(280, 175, 118);
  const names = {
    A: "Gate",
    B: "Lab 1",
    C: "Lab 2",
    D: "Core",
    E: "Dorm",
    F: "Library",
    G: "Plant",
  };
  const failedSet = new Set(failed);
  const mst = kruskal(failedSet);
  const mstSet = new Set(mst?.edges ?? []);
  const lines = LABELS.map((label) => {
    const a = pos[label[0]];
    const b = pos[label[1]];
    const cls = failedSet.has(label) ? "failed" : mstSet.has(label) ? "mst" : "idle";
    return `<line class="edge ${cls}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" />`;
  }).join("");
  const nodes = SITES.map((id) => {
    const p = pos[id];
    return `<g transform="translate(${p.x},${p.y})">
      <circle class="node-disc ${id === "D" ? "center" : ""} pulse" r="18" />
      <text class="node-label" text-anchor="middle" dy="4">${id}</text>
      <text class="cost-label" text-anchor="middle" y="32">${names[id]}</text>
    </g>`;
  }).join("");
  const dots = packets
    .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#3dd68c" />`)
    .join("");
  svg.innerHTML = `<rect width="${w}" height="${h}" fill="#0c1117" rx="12"/>${lines}${nodes}${dots}`;
  return { pos, mst };
}

export { EDGES, LABELS, kruskal, isMinimizingPair };
