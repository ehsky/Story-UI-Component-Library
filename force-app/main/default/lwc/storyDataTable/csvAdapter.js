import { parseCsv } from "./csvParser";
import {
  buildRowObjects,
  limitRows,
  normalizeColumns,
  normalizeHeaders
} from "./tableModel";

const DEFAULT_ROW_LIMIT = 200;

export function getCsvData(config) {
  const source = (config && config.source) || {};
  const csvConfig = source.csv || {};
  const rawCsv = csvConfig.data || "";

  const parsed = parseCsv(rawCsv, {
    delimiter: csvConfig.delimiter,
    hasHeader: csvConfig.hasHeader
  });
  const errors = [];
  const warnings = [...parsed.warnings];

  if (!parsed.headers || parsed.headers.length === 0) {
    errors.push("CSV must include a header row.");
  }

  if (errors.length > 0) {
    return {
      columns: [],
      rows: [],
      errors,
      warnings
    };
  }

  const headerInfo = normalizeHeaders(parsed.headers);
  const headerKeys = headerInfo.map((header) => header.key);
  const cleanedRows = parsed.rows.filter((row) =>
    row.some((value) => (value || "").trim() !== "")
  );
  const rowObjects = buildRowObjects(headerKeys, cleanedRows);

  const rowLimit =
    (config && config.options && config.options.rowLimit) || DEFAULT_ROW_LIMIT;
  const limited = limitRows(rowObjects, rowLimit);
  if (limited.warning) {
    warnings.push(limited.warning);
  }

  const columns = normalizeColumns(config && config.columns, headerInfo);

  return {
    columns,
    rows: limited.rows,
    errors,
    warnings
  };
}
