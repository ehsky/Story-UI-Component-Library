import { getCsvData } from "./csvAdapter";
import { getModelApiData } from "./modelApiAdapter";

/**
 * Resolve data from the configured data source (CSV or Models API)
 * @param {Object} config - The component configuration
 * @returns {Promise<Object>} Data object with columns, rows, errors, warnings
 */
export async function resolveData(config) {
  const sourceType = (config && config.source && config.source.type) || "csv";

  switch (sourceType) {
    case "csv":
      return getCsvData(config);
    case "modelApi":
      return await getModelApiData(config);
    default:
      return {
        columns: [],
        rows: [],
        errors: [`Unsupported data source: ${sourceType}.`],
        warnings: []
      };
  }
}
