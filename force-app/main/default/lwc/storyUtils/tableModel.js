function toFieldKey(value, index) {
  const normalized = (value || "").trim();
  if (normalized) {
    return normalized;
  }
  return `column_${index + 1}`;
}

export function normalizeColumns(configColumns, headers) {
  if (Array.isArray(configColumns) && configColumns.length > 0) {
    return configColumns.map((column, index) => {
      if (typeof column === "string") {
        return {
          field: column,
          label: column
        };
      }
      const field =
        column.field || column.key || toFieldKey(column.label, index);
      return {
        field,
        label: column.label || field,
        type: column.type || "text",
        width: column.width
      };
    });
  }

  return headers.map((header, index) => {
    if (typeof header === "string") {
      return {
        field: toFieldKey(header, index),
        label: header || `Column ${index + 1}`,
        type: "text"
      };
    }
    return {
      field: header.key || toFieldKey(header.label, index),
      label: header.label || `Column ${index + 1}`,
      type: "text"
    };
  });
}

export function normalizeHeaders(headers) {
  return headers.map((header, index) => ({
    label: header || `Column ${index + 1}`,
    key: toFieldKey(header, index)
  }));
}

export function buildRowObjects(headerKeys, rows) {
  return rows.map((row, rowIndex) => {
    const values = {};
    headerKeys.forEach((headerKey, index) => {
      const key = headerKey;
      values[key] = row[index] !== undefined ? row[index] : "";
    });
    return {
      id: `row-${rowIndex + 1}`,
      values
    };
  });
}

export function mapRowsToColumns(columns, rowObjects) {
  return rowObjects.map((row) => ({
    id: row.id,
    cells: columns.map((column, columnIndex) => ({
      id: `${row.id}-cell-${columnIndex + 1}`,
      value:
        row.values[column.field] !== undefined ? row.values[column.field] : ""
    }))
  }));
}

export function limitRows(rows, maxRows) {
  if (maxRows && rows.length > maxRows) {
    return {
      rows: rows.slice(0, maxRows),
      warning: `Row limit of ${maxRows} enforced. Showing first ${maxRows} rows.`
    };
  }
  return { rows, warning: null };
}
