const KEYWORDS = new Set([
  "from", "import", "def", "class", "return", "if", "elif", "else", "for", "in",
  "while", "not", "and", "or", "with", "as", "True", "False", "None", "print",
  "lambda", "yield", "try", "except", "finally", "pass", "break", "continue",
]);

export function highlightPython(source) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  return lines
    .map((line) => {
      if (line.trimStart().startsWith("#") || line.trimStart().startsWith('"""') || line.includes('"""') && line.trim().startsWith('"""')) {
        if (line.trimStart().startsWith("#")) return `<span class="tok-cm">${esc(line)}</span>`;
      }
      let out = "";
      let i = 0;
      while (i < line.length) {
        const ch = line[i];
        if (ch === "#") {
          out += `<span class="tok-cm">${esc(line.slice(i))}</span>`;
          break;
        }
        if (ch === '"' || ch === "'") {
          const quote = ch;
          let j = i + 1;
          while (j < line.length && line[j] !== quote) {
            if (line[j] === "\\") j += 1;
            j += 1;
          }
          j = Math.min(j + 1, line.length);
          out += `<span class="tok-str">${esc(line.slice(i, j))}</span>`;
          i = j;
          continue;
        }
        if (/[A-Za-z_]/.test(ch)) {
          let j = i + 1;
          while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j += 1;
          const word = line.slice(i, j);
          const nextNonSpace = line.slice(j).match(/^\s*/)?.[0].length ?? 0;
          const after = line[j + nextNonSpace];
          if (KEYWORDS.has(word)) out += `<span class="tok-kw">${word}</span>`;
          else if (after === "(") out += `<span class="tok-fn">${word}</span>`;
          else out += esc(word);
          i = j;
          continue;
        }
        if (/[0-9]/.test(ch)) {
          let j = i + 1;
          while (j < line.length && /[0-9_]/.test(line[j])) j += 1;
          out += `<span class="tok-num">${line.slice(i, j)}</span>`;
          i = j;
          continue;
        }
        out += esc(ch);
        i += 1;
      }
      return out || " ";
    })
    .join("\n");
}

export async function loadPython(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res.text();
}
