import {
  generateMockDataFromPrompt,
  checkModelsApiCapability,
  parseCsv,
  buildRowObjects,
  limitRows,
  normalizeColumns,
  normalizeHeaders
} from "c/storyUtils";

const DEFAULT_ROW_LIMIT = 200;

/**
 * Resolves data from Models API by generating CSV from a prompt
 * @param {Object} config - The component configuration
 * @returns {Object} Data object with columns, rows, errors, warnings
 */
export async function getModelApiData(config) {
  const source = (config && config.source) || {};
  const modelApiConfig = source.modelApi || {};
  const prompt = modelApiConfig.prompt || "";
  const rowCount = modelApiConfig.rowCount || DEFAULT_ROW_LIMIT;

  const errors = [];
  const warnings = [];

  // Validate prompt
  if (!prompt || prompt.trim() === "") {
    errors.push("Prompt is required for Models API data generation.");
    return {
      columns: [],
      rows: [],
      errors,
      warnings
    };
  }

  // Check if Models API is available
  let hasCapability = false;
  try {
    hasCapability = await checkModelsApiCapability();
  } catch (e) {
    errors.push("Unable to check Models API capability: " + (e.message || e));
    return {
      columns: [],
      rows: [],
      errors,
      warnings
    };
  }

  if (!hasCapability) {
    errors.push(
      "Models API is not available in this org. Ensure Einstein Generative AI and Data 360 are enabled."
    );
    return {
      columns: [],
      rows: [],
      errors,
      warnings
    };
  }

  // Call Models API to generate CSV
  let generationResult;
  try {
    generationResult = await generateMockDataFromPrompt(prompt, rowCount);
  } catch (e) {
    errors.push("Failed to generate mock data: " + (e.message || e));
    return {
      columns: [],
      rows: [],
      errors,
      warnings
    };
  }

  if (!generationResult || !generationResult.success) {
    errors.push(generationResult?.message || "Unknown error generating mock data.");
    return {
      columns: [],
      rows: [],
      errors,
      warnings
    };
  }

  // Parse the generated CSV data using the same parser as csvAdapter
  const csvData = generationResult.csvData || "";
  const parsed = parseCsv(csvData, {
    delimiter: ",",
    hasHeader: true
  });

  warnings.push(...parsed.warnings);

  if (!parsed.headers || parsed.headers.length === 0) {
    errors.push("Generated data does not include a header row.");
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

  const configRowLimit =
    (config && config.options && config.options.rowLimit) || DEFAULT_ROW_LIMIT;
  const limited = limitRows(rowObjects, configRowLimit);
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
