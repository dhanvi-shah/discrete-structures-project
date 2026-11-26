# Network outages and repeating wall patterns

Interactive site for the Discrete Structures for Computer Science individual assignment (BITS Pilani, Dubai Campus).

Student: **Dhanvi Jignesh Shah** (`F2025A7PS0454U`)  
Instructor: Professor Soorya

The page introduces the project, states both problems, then runs the same algorithms as the Python report in the browser: spanning trees after two simultaneous link failures, and a recurrence for repeating 2–3 brick walls of width 12.

## Live labs

- **Problem 1** — Enumerate all 924 six-link layouts on the 7-site network, keep the 320 spanning trees, then for each of 66 outage pairs count survivors and the cheapest remaining tree.
- **Problem 2** — Build the 12 row patterns of width 12, walk the compatibility graph, and count repeating panels of height `h`, including the 26-digit answer at height 100.

Python sources live in `python/` and are shown next to live output. Charts, the network diagram, the brick panel, and the campus / facade scenes update from the same counts.

## Local

```bash
npm start
```

Opens a static server on **port 3847**. Then visit `http://localhost:3847`.

```bash
npm run verify
```

Recomputes the report figures (320 trees, 55 / 18-way tie, MST 121, `W(9,3)=8`, height 100).

## Deploy

Static HTML / CSS / JS. No build step.

**Vercel:** import the GitHub repository, framework preset *Other*, output directory empty (root). `vercel.json` is already in the repo.

**GitHub Pages:** Settings → Pages → Deploy from branch `main` / root.

## Stack

Vanilla ES modules, SVG, Canvas. Node is only used for the optional `verify` script and the local static server.
