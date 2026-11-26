import { highlightPython, loadPython } from "./highlight.js";
import {
  createNetworkState, drawNetwork, bindNetworkClicks, fillMetrics, renderCountChart,
  renderCostChart, renderTieTable, terminalLines, drawLifeNetwork, kruskal, LABELS, EDGES,
} from "./network-ui.js";
import {
  createWallState, drawWall, renderPatterns, drawCompatGraph, drawFacade, wallTerminalLines,
  countRepeating, closedFormEven, compatible,
} from "./walls-ui.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function typeTerminal(el, lines, speed = 40) {
  el.innerHTML = "";
  for (const line of lines) {
    const div = document.createElement("div");
    if (line.cls) div.className = line.cls;
    div.textContent = line.text ?? line;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
    if (speed) await sleep(speed);
  }
  const cur = document.createElement("span");
  cur.className = "cursor";
  el.appendChild(cur);
}

function setupNav() {
  const links = [...document.querySelectorAll(".nav-links a")];
  const map = links.map((a) => ({ a, id: a.getAttribute("href").slice(1) }));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((l) => l.removeAttribute("aria-current"));
        const hit = map.find((m) => m.id === e.target.id);
        if (hit) hit.a.setAttribute("aria-current", "true");
      });
    },
    { rootMargin: "-40% 0px -50% 0px" }
  );
  map.forEach((m) => {
    const el = document.getElementById(m.id);
    if (el) io.observe(el);
  });
}

function setupTabs(root, onChange) {
  root.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      root.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const name = tab.dataset.tab;
      root.querySelectorAll("[data-panel]").forEach((p) => {
        p.hidden = p.dataset.panel !== name;
      });
      onChange?.(name);
    });
  });
}

async function setupCodePanes() {
  try {
    const [netSrc, wallSrc] = await Promise.all([
      loadPython("python/spanning_trees.py"),
      loadPython("python/repeating_walls.py"),
    ]);
    document.getElementById("net-code").innerHTML = highlightPython(netSrc);
    document.getElementById("wall-code").innerHTML = highlightPython(wallSrc);
  } catch (err) {
    document.getElementById("net-code").textContent = `# Could not load python/spanning_trees.py\n${err}`;
    document.getElementById("wall-code").textContent = `# Could not load python/repeating_walls.py\n${err}`;
  }
}

function setupNetworkLab() {
  const state = createNetworkState();
  const svg = document.getElementById("network-svg");
  const metrics = document.getElementById("net-metrics");
  const countChart = document.getElementById("count-chart");
  const costChart = document.getElementById("cost-chart");
  const tieTable = document.getElementById("tie-table");
  const term = document.getElementById("net-term");

  const refresh = () => {
    const res = state.failed.length === 2
      ? state.results.find((r) => r.pair[0] === state.failed[0] && r.pair[1] === state.failed[1])
        || state.results.find((r) => r.pair[0] === state.failed[1] && r.pair[1] === state.failed[0])
      : null;
    const mst = kruskal(new Set(state.failed));
    state.highlight = new Set(mst?.edges ?? []);
    drawNetwork(svg, state);
    fillMetrics(metrics, state);
    renderCountChart(countChart, state);
    renderCostChart(costChart, state);
    renderTieTable(tieTable, state);
    document.getElementById("failed-hint").textContent = state.failed.length
      ? `Failed links: ${state.failed.join(" and ")}. Click a highlighted cable to restore it.`
      : "Click any two cables to fail them. The cheapest surviving tree lights up in teal.";
    if (res) {
      document.getElementById("live-verdict").textContent =
        `${res.count} surviving trees · cheapest cost ${res.minCost} · increase ${res.minCost - state.intactMst}`;
    } else {
      document.getElementById("live-verdict").textContent =
        `Intact network: ${state.intactCount} trees · MST cost ${state.intactMst}`;
    }
  };

  bindNetworkClicks(svg, state, refresh);
  refresh();

  document.getElementById("run-net").addEventListener("click", async () => {
    await typeTerminal(term, terminalLines(state), 12);
  });
  document.getElementById("reset-net").addEventListener("click", () => {
    state.failed = [];
    refresh();
  });
  document.getElementById("preset-fewest").addEventListener("click", () => {
    state.failed = ["AB", "AC"];
    refresh();
  });
  document.getElementById("preset-cost").addEventListener("click", () => {
    state.failed = ["AC", "EG"];
    refresh();
  });
  document.getElementById("preset-samecost").addEventListener("click", () => {
    state.failed = ["CD", "CF"];
    refresh();
  });

  document.getElementById("step-kruskal").addEventListener("click", async () => {
    const failed = new Set(state.failed);
    const sorted = LABELS.filter((e) => !failed.has(e)).slice().sort((a, b) => EDGES[a] - EDGES[b] || a.localeCompare(b));
    state.highlight = new Set();
    drawNetwork(svg, state, { showMst: false });
    const used = [];
    const parent = Object.fromEntries(["A", "B", "C", "D", "E", "F", "G"].map((n) => [n, n]));
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    for (const e of sorted) {
      const a = find(e[0]);
      const b = find(e[1]);
      state.highlight = new Set([...used, e]);
      drawNetwork(svg, { ...state, highlight: state.highlight }, { showMst: false });
      await sleep(220);
      if (a !== b) {
        parent[b] = a;
        used.push(e);
        if (used.length === 6) break;
      }
    }
    state.highlight = new Set(used);
    refresh();
  });

  setupTabs(document.getElementById("net-tabs"));
  return state;
}

function setupWallLab() {
  const state = createWallState();
  const canvas = document.getElementById("wall-canvas");
  const patternsEl = document.getElementById("patterns");
  const compat = document.getElementById("compat-svg");
  const term = document.getElementById("wall-term");
  const out = document.getElementById("wall-count");
  const heightInput = document.getElementById("wall-height");
  const heightNum = document.getElementById("wall-height-num");

  const paintWall = () => {
    drawWall(canvas, state.wallRows, state.patterns, { wrap: true, showSeam: true });
    drawCompatGraph(compat, state);
  };

  const togglePattern = (i) => {
    const idx = state.selected.indexOf(i);
    if (idx >= 0) state.selected.splice(idx, 1);
    else {
      if (state.selected.length === 2) state.selected.shift();
      state.selected.push(i);
    }
    if (state.selected.length) {
      state.wallRows = state.selected.length === 1
        ? [state.selected[0]]
        : [...state.selected];
    }
    renderPatterns(patternsEl, state, togglePattern);
    paintWall();
    if (state.selected.length === 2) {
      const ok = compatible(state, state.selected[0], state.selected[1]);
      document.getElementById("row-fit").textContent = ok
        ? `${state.patterns[state.selected[0]].code} fits against ${state.patterns[state.selected[1]].code}`
        : `${state.patterns[state.selected[0]].code} clashes with ${state.patterns[state.selected[1]].code}`;
    } else {
      document.getElementById("row-fit").textContent = "Select two row patterns to test the mortar joints.";
    }
  };

  renderPatterns(patternsEl, state, togglePattern);
  paintWall();

  const compute = () => {
    const h = Number(heightInput.value);
    heightNum.value = h;
    const n = countRepeating(12, h);
    const closed = closedFormEven(h);
    out.innerHTML = `
      <div class="metric good"><b>${n.toLocaleString("en-US")}</b><span>repeating panels of height ${h}</span></div>
      <div class="metric ${h % 2 ? "bad" : "gold"}"><b>${h % 2 ? "odd" : "even"}</b><span>parity · closed form ${closed.toLocaleString("en-US")}</span></div>
    `;
    const copies = Math.min(h, 8);
    const rows = [];
    if (state.patterns.length) {
      const start = state.patterns.findIndex((p) => p.code === "222222");
      const next = state.patterns.findIndex((p) => p.code === "32223");
      for (let i = 0; i < copies; i += 1) rows.push(i % 2 === 0 ? start : next);
    }
    state.wallRows = rows.length ? rows : state.wallRows;
    paintWall();
    drawFacade(document.getElementById("facade-svg"), h);
    document.getElementById("parity-note").textContent =
      h % 2
        ? "The compatibility graph is bipartite, so a closed walk of odd length is impossible. Height 99 is exactly 0."
        : `Even height h=2k permits a return. For h=100, k=50, the closed form 2(1 + 3⁵⁰ + S₅₀) matches the recurrence digit for digit.`;
  };

  heightInput.addEventListener("input", compute);
  heightNum.addEventListener("change", () => {
    heightInput.value = Math.max(1, Math.min(100, Number(heightNum.value) || 1));
    compute();
  });
  compute();

  document.getElementById("run-wall").addEventListener("click", async () => {
    await typeTerminal(term, wallTerminalLines(), 10);
  });
  document.getElementById("preset-open").addEventListener("click", async () => {
    await typeTerminal(term, [
      { text: "$ python repeating_walls.py  # open-wall check", cls: "prompt" },
      { text: "Open wall, 9 x 3: 8" },
      { text: "✓ published W(9,3) = 8 from Project Euler 215", cls: "ok" },
    ], 16);
  });
  document.getElementById("stack-edge").addEventListener("click", () => {
    const a = state.patterns.findIndex((p) => p.code === "222222");
    const b = state.patterns.findIndex((p) => p.code === "32223");
    state.wallRows = [a, b, a, b];
    state.selected = [a, b];
    renderPatterns(patternsEl, state, togglePattern);
    paintWall();
  });

  setupTabs(document.getElementById("wall-tabs"));
}

function setupLife(netState) {
  const svg = document.getElementById("life-net-svg");
  let failed = ["AC", "EG"];
  let t = 0;
  let mstEdges = kruskal(new Set(failed))?.edges ?? [];
  const names = document.getElementById("life-status");

  const tick = () => {
    const posWrap = drawLifeNetwork(svg, failed);
    const pos = posWrap.pos;
    mstEdges = posWrap.mst?.edges ?? [];
    const packets = mstEdges.map((e, i) => {
      const a = pos[e[0]];
      const b = pos[e[1]];
      const u = (Math.sin(t / 18 + i) + 1) / 2;
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
    });
    drawLifeNetwork(svg, failed, packets);
    const mst = kruskal(new Set(failed));
    names.textContent = failed.length
      ? `Maintenance on ${failed.join(" and ")}. Backup tree cost ${mst?.cost ?? "—"}. Packets reroute on the teal cables.`
      : `All twelve ducts are up. Intact MST cost 93.`;
    t += 1;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  document.getElementById("life-ac-eg").addEventListener("click", () => {
    failed = ["AC", "EG"];
  });
  document.getElementById("life-ab-ac").addEventListener("click", () => {
    failed = ["AB", "AC"];
  });
  document.getElementById("life-intact").addEventListener("click", () => {
    failed = [];
  });

  drawFacade(document.getElementById("facade-svg"), 4);
}

function drawHero() {
  const svg = document.getElementById("hero-svg");
  if (!svg) return;
  drawLifeNetwork(svg, []);
}

setupNav();
setupCodePanes();
const netState = setupNetworkLab();
setupWallLab();
setupLife(netState);
drawHero();
document.getElementById("year").textContent = new Date().getFullYear();
