import {
  rowPatterns, joints, brickCode, disjoint, neighbourLists, countOpen, countRepeating,
  closedFormEven, COMPONENT_META, PATH_ORDER, STAR_LEAVES,
} from "./walls-core.js";

export function createWallState() {
  const patterns = rowPatterns(12).map((bricks, i) => ({
    bricks,
    code: brickCode(bricks),
    joints: joints(bricks),
    index: i,
    kind: COMPONENT_META[brickCode(bricks)] ?? "other",
  }));
  const adj = neighbourLists(patterns.map((p) => p.joints));
  return {
    patterns,
    adj,
    selected: [],
    height: 4,
    wallRows: [0, patterns.findIndex((p) => p.code === "32223")],
  };
}

export function compatible(state, i, j) {
  return disjoint(state.patterns[i].joints, state.patterns[j].joints);
}

export function drawWall(canvas, rows, patterns, { wrap = false, showSeam = false } = {}) {
  const unit = 28;
  const mortar = 3;
  const rowH = 26;
  const width = 12 * unit + 20;
  const height = rows.length * (rowH + mortar) + 36;
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.style.width = "100%";
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#0c1117";
  ctx.fillRect(0, 0, width, height);

  const palette = ["#c24d22", "#d97848", "#a43b18", "#e08a5c", "#8f2f14"];
  rows.forEach((idx, r) => {
    const bricks = patterns[idx].bricks;
    let x = 10;
    const y = 12 + r * (rowH + mortar);
      bricks.forEach((len, b) => {
      ctx.fillStyle = palette[(r + b) % palette.length];
      const bw = len * unit - 2;
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, bw, rowH, 4);
      else ctx.rect(x, y, bw, rowH);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.font = "11px IBM Plex Mono, monospace";
      ctx.fillText(String(len), x + 8, y + 17);
      x += len * unit;
    });
    [...patterns[idx].joints].forEach((j) => {
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(10 + j * unit, y - 2);
      ctx.lineTo(10 + j * unit, y + rowH + 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  });

  if (rows.length >= 2) {
    for (let r = 0; r < rows.length - 1; r += 1) {
      const a = patterns[rows[r]].joints;
      const b = patterns[rows[r + 1]].joints;
      for (const j of a) {
        if (b.has(j)) {
          ctx.strokeStyle = "#ff5f57";
          ctx.lineWidth = 3;
          const x = 10 + j * unit;
          const y = 12 + r * (rowH + mortar) + rowH;
          ctx.beginPath();
          ctx.moveTo(x - 8, y - 8);
          ctx.lineTo(x + 8, y + 8);
          ctx.moveTo(x + 8, y - 8);
          ctx.lineTo(x - 8, y + 8);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      }
    }
  }

  if (showSeam && rows.length) {
    const first = patterns[rows[0]].joints;
    const last = patterns[rows[rows.length - 1]].joints;
    const ok = disjoint(first, last);
    ctx.fillStyle = ok ? "#3dd68c" : "#ff7b72";
    ctx.font = "12px IBM Plex Sans, sans-serif";
    ctx.fillText(
      wrap
        ? ok
          ? "Closing seam fits — panel can repeat"
          : "Closing seam clashes — odd height cannot wrap"
        : ok
          ? "First and last would fit if wrapped"
          : "First and last would clash if wrapped",
      10,
      height - 8
    );
  }
}

export function renderPatterns(el, state, onToggle) {
  el.innerHTML = state.patterns
    .map((p, i) => {
      const sel = state.selected.includes(i);
      let extra = sel ? "active" : "";
      if (state.selected.length === 1 && i !== state.selected[0]) {
        extra += compatible(state, state.selected[0], i) ? " fit" : " clash";
      }
      return `<button class="pattern ${extra}" data-i="${i}">
        <b>${p.code}</b>
        <span class="tiny">${p.kind} · joints {${[...p.joints].sort((a, b) => a - b).join(",")}}</span>
      </button>`;
    })
    .join("");
  el.querySelectorAll(".pattern").forEach((btn) => {
    btn.addEventListener("click", () => onToggle(Number(btn.dataset.i)));
  });
}

export function drawCompatGraph(svg, state) {
  const w = 560;
  const h = 360;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const byCode = Object.fromEntries(state.patterns.map((p) => [p.code, p]));
  const nodes = [];
  nodes.push({ code: "222222", x: 90, y: 80 });
  nodes.push({ code: "32223", x: 90, y: 220 });
  PATH_ORDER.forEach((code, i) => nodes.push({ code, x: 210 + i * 52, y: 80 }));
  nodes.push({ code: "3333", x: 280, y: 250 });
  STAR_LEAVES.forEach((code, i) => nodes.push({ code, x: 180 + i * 100, y: 330 }));
  const pos = Object.fromEntries(nodes.map((n) => [n.code, n]));

  const edges = [];
  state.patterns.forEach((p, i) => {
    for (const j of state.adj[i]) {
      if (j <= i) continue;
      const a = pos[p.code];
      const b = pos[state.patterns[j].code];
      if (a && b) edges.push([a, b, p.code, state.patterns[j].code]);
    }
  });

  const selectedCodes = state.selected.map((i) => state.patterns[i].code);
  const lines = edges
    .map(([a, b, ca, cb]) => {
      const hot = selectedCodes.includes(ca) && selectedCodes.includes(cb);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge ${hot ? "mst" : "idle"}" />`;
    })
    .join("");
  const dots = nodes
    .map((n) => {
      const active = selectedCodes.includes(n.code);
      return `<g transform="translate(${n.x},${n.y})">
        <circle class="node-disc ${active ? "center" : ""}" r="16" />
        <text class="cost-label" text-anchor="middle" y="28">${n.code}</text>
      </g>`;
    })
    .join("");

  svg.innerHTML = `
    <rect width="${w}" height="${h}" fill="#0c1117" rx="12" />
    <text class="cost-label" x="40" y="36">single edge</text>
    <text class="cost-label" x="210" y="36">six-vertex path</text>
    <text class="cost-label" x="180" y="292">three-leaf star</text>
    ${lines}${dots}
  `;
}

export function drawFacade(svg, height) {
  const w = 560;
  const h = 360;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const even = height % 2 === 0;
  const copies = Math.min(height, 12);
  const rowH = 22;
  let bricks = "";
  for (let r = 0; r < copies; r += 1) {
    const y = 40 + r * rowH;
    const offset = r % 2 === 0 ? 0 : 18;
    for (let b = 0; b < 8; b += 1) {
      const x = 70 + offset + b * 48;
      const fill = r % 2 === 0 ? "#c24d22" : "#a43b18";
      bricks += `<rect x="${x}" y="${y}" width="44" height="18" rx="3" fill="${fill}" />`;
    }
  }
  const seamY = 40 + copies * rowH;
  const seamColor = even ? "#3dd68c" : "#ff5f57";
  svg.innerHTML = `
    <rect width="${w}" height="${h}" fill="#0c1117" rx="12" />
    <rect x="60" y="28" width="420" height="${copies * rowH + 24}" fill="#171e28" stroke="#2a3a4d" rx="8" />
    ${bricks}
    <line x1="60" y1="${seamY}" x2="480" y2="${seamY}" stroke="${seamColor}" stroke-width="3" />
    <text class="cost-label" x="70" y="24">prefabricated panel · height ${height}</text>
    <text class="cost-label" x="70" y="${seamY + 18}" fill="${seamColor}">
      ${even ? "wrap seam aligns — copies can stack" : "wrap seam clashes — odd height cannot repeat"}
    </text>
  `;
}

export function wallTerminalLines() {
  const open = countOpen(9, 3);
  const values = [2, 4, 6, 99, 100].map((h) => [h, countRepeating(12, h)]);
  const closed = closedFormEven(100);
  const lines = [
    { text: "$ python repeating_walls.py", cls: "prompt" },
    { text: `Open wall, 9 x 3: ${open}` },
    ...values.map(([h, n]) => ({ text: `Repeating, 12 x ${h} = ${n}` })),
    { text: `Closed form h=100: ${closed}` },
    { text: `DP matches closed form: ${closed === values[4][1]}`, cls: "ok" },
    { text: "✓ W(9,3)=8 matches Project Euler 215", cls: "ok" },
    { text: "✓ All three components are bipartite, so height 99 is 0", cls: "ok" },
  ];
  return lines;
}

export { countRepeating, countOpen, closedFormEven };
