import {
  parseCsv,
  buildRowObjects,
  limitRows,
  normalizeHeaders
} from "c/storyUtils";

const DEFAULT_ROW_LIMIT = 200;

/**
 * Parse CSV data for Story Card
 * Story Card expects: label, value, and optional helptext columns
 * Empty rows (where both label and value are empty) are treated as spacers
 */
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
      rows: [],
      errors,
      warnings
    };
  }

  const headerInfo = normalizeHeaders(parsed.headers);
  const headerKeys = headerInfo.map((header) => header.key);
  const rowObjects = buildRowObjects(headerKeys, parsed.rows);

  // Find column indices for label, value, and helptext
  const labelIndex = headerKeys.findIndex((key) =>
    ["label", "name", "title"].includes(key.toLowerCase())
  );
  const valueIndex = headerKeys.findIndex((key) =>
    ["value", "data"].includes(key.toLowerCase())
  );
  const helptextIndex = headerKeys.findIndex((key) =>
    key.toLowerCase() === "helptext"
  );

  if (labelIndex === -1 || valueIndex === -1) {
    errors.push(
      "CSV must contain 'label' and 'value' columns (or similar alternatives)."
    );
    return {
      rows: [],
      errors,
      warnings
    };
  }

  // Transform rows: extract label/value/helptext and identify spacers
  const transformedRows = rowObjects
    .map((row, index) => {
      const label = row[headerKeys[labelIndex]] || "";
      const value = row[headerKeys[valueIndex]] || "";
      const helptext =
        helptextIndex !== -1 ? row[headerKeys[helptextIndex]] : "";

      return {
        id: `row-${index}`,
        label: (label || "").trim(),
        value: (value || "").trim(),
        helptext: (helptext || "").trim(),
        isSpacer: !label.trim() && !value.trim()
      };
    })
    // Filter out rows with unknown columns only (empty rows are valid spacers)
    .filter((row) => {
      // Ignore completely empty rows that aren't intentional spacers
      // If config specifies to show spacers, they're valid
      return true;
    });

  const rowLimit =
    (config && config.options && config.options.rowLimit) || DEFAULT_ROW_LIMIT;
  const limited = limitRows(transformedRows, rowLimit);
  if (limited.warning) {
    warnings.push(limited.warning);
  }

  // Check for unknown columns and warn
  const expectedColumns = new Set(["label", "value", "helptext", "name", "title", "data"]);
  const unknownColumns = headerKeys.filter(
    (key) => !expectedColumns.has(key.toLowerCase())
  );
  if (unknownColumns.length > 0) {
    warnings.push(
      `Unknown columns will be ignored: ${unknownColumns.join(", ")}`
    );
  }

  return {
    rows: limited.rows,
    errors,
    warnings
  };
}
