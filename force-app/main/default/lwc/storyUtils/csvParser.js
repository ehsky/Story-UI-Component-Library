const DEFAULT_DELIMITERS = [",", ";", "\t"];

function stripBom(text) {
  if (!text) {
    return "";
  }
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function detectDelimiter(sampleLine) {
  if (!sampleLine) {
    return ",";
  }
  let best = ",";
  let bestCount = -1;
  DEFAULT_DELIMITERS.forEach((delimiter) => {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < sampleLine.length; i += 1) {
      const char = sampleLine[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (!inQuotes && char === delimiter) {
        count += 1;
      }
    }
    if (count > bestCount) {
      bestCount = count;
      best = delimiter;
    }
  });
  return best;
}

function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        field += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && (char === "\n" || char === "\r")) {
      if (char === "\r" && next === "\n") {
        i += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      continue;
    }

    if (!inQuotes && char === delimiter) {
      row.push(field);
      field = "";
      continue;
    }

    field += char;
  }

  row.push(field);
  rows.push(row);

  return rows;
}

export function parseCsv(raw, options = {}) {
  const text = stripBom(raw || "");
  const trimmed = text.trim();

  if (!trimmed) {
    return {
      headers: [],
      rows: [],
      warnings: ["CSV input is empty."]
    };
  }

  const sampleLine = trimmed.split(/\r?\n/)[0];
  const resolvedDelimiter = options.delimiter || detectDelimiter(sampleLine);
  const rows = parseCsvRows(text, resolvedDelimiter);
  const hasHeader = options.hasHeader !== false;

  let headers = [];
  let dataRows = rows;

  if (hasHeader) {
    const headerRow = rows.shift() || [];
    headers = headerRow.map((header) => header.trim());
    dataRows = rows;
  } else {
    const maxColumns = rows.reduce((max, row) => Math.max(max, row.length), 0);
    headers = Array.from(
      { length: maxColumns },
      (_, index) => `Column ${index + 1}`
    );
    dataRows = rows;
  }

  return {
    headers,
    rows: dataRows,
    warnings: []
  };
}
