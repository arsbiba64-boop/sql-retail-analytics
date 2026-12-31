// Parse comma-separated CSV with quoted fields, escaped quotes and CRLF.
export function parseCsv(source) {
  const text = source.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], field = '', quoted = false, closed = false, started = false;
  const finishField = () => { row.push(field); field = ''; closed = false; started = false; };
  const finishRow = () => { finishField(); rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') { quoted = false; closed = true; }
      else field += ch;
    } else if (ch === ',') finishField();
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      finishRow();
    } else if (closed) throw new Error('Unexpected character after closing quote');
    else if (ch === '"') {
      if (started) throw new Error('Unexpected quote in unquoted field');
      quoted = true; started = true;
    } else { field += ch; started = true; }
  }
  if (quoted) throw new Error('Unclosed quoted field');
  if (row.length || started || closed) finishRow();
  return rows;
}
