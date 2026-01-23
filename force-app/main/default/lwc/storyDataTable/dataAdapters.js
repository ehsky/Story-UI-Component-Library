import { getCsvData } from "./csvAdapter";

export function resolveData(config) {
  const sourceType = (config && config.source && config.source.type) || "csv";

  switch (sourceType) {
    case "csv":
      return getCsvData(config);
    default:
      return {
        columns: [],
        rows: [],
        errors: [`Unsupported data source: ${sourceType}.`],
        warnings: []
      };
  }
}
