export function parse(text) {
  const rows = [[]];
  let cell = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  if (cell !== '' || rows.at(-1).length) rows.at(-1).push(cell); else rows.pop();
  const [head, ...rest] = rows;
  return head ? rest.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? '']))) : [];
}

// Text from a screenshot must not turn into a formula if the file is opened in a spreadsheet.
const cell = (v) => '"' + String(v ?? '').replace(/^[=+@\t\r]/, "'$&").replace(/"/g, '""') + '"';
export const stringify = (header, rows) => [header.join(','), ...rows.map((r) => header.map((k) => cell(r[k])).join(','))].join('\n') + '\n';
