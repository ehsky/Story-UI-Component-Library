import { parseCsv } from "c/storyUtils";
import { normalizeHeaders } from "c/storyUtils";
import { buildTree } from "./treeBuilder";

const DEFAULT_ROW_LIMIT = 2000;
const DEFAULT_MAX_DEPTH = 8;

/**
 * Required field mappings for tree data
 */
const REQUIRED_FIELDS = {
  id: ["id", "Id", "ID", "key", "Key"],
  parentId: ["parentId", "ParentId", "parent_id", "Parent_Id", "parentid"],
  label: ["label", "Label", "name", "Name", "title", "Title"]
};

/**
 * Optional field mappings
 */
const OPTIONAL_FIELDS = {
  iconName: ["iconName", "icon", "Icon"],
  url: ["url", "Url", "URL", "link", "Link"]
};

/**
 * Finds a field value from a row object using multiple possible field names
 */
function findFieldValue(row, possibleNames) {
  for (const name of possibleNames) {
    if (Object.prototype.hasOwnProperty.call(row, name)) {
      return row[name];
    }
  }
  return null;
}

/**
 * Maps CSV row to tree node structure
 */
function mapRowToTreeNode(row) {
  const id = findFieldValue(row, REQUIRED_FIELDS.id);
  const parentId = findFieldValue(row, REQUIRED_FIELDS.parentId);
  const label = findFieldValue(row, REQUIRED_FIELDS.label);
  const iconName = findFieldValue(row, OPTIONAL_FIELDS.iconName);
  const url = findFieldValue(row, OPTIONAL_FIELDS.url);

  return {
    id: id || "",
    parentId: parentId || null,
    label: label || id || "",
    iconName: iconName || null,
    url: url || null,
    ...row // Include all other fields for additional columns
  };
}

/**
 * Gets tree data from CSV configuration
 */
export function getTreeData(config) {
  const source = (config && config.source) || {};
  const csvConfig = source.csv || {};
  const rawCsv = csvConfig.data || "";

  const parsed = parseCsv(rawCsv, {
    delimiter: csvConfig.delimiter,
    hasHeader: true
  });

  const errors = [];
  const warnings = [...parsed.warnings];

  if (!parsed.headers || parsed.headers.length === 0) {
    errors.push("CSV must include a header row.");
  }

  if (errors.length > 0) {
    return {
      columns: [],
      treeNodes: [],
      flatRows: [],
      errors,
      warnings
    };
  }

  // Validate required fields
  const headerInfo = normalizeHeaders(parsed.headers);
  const headerKeys = headerInfo.map((header) => header.key);

  const hasIdField = REQUIRED_FIELDS.id.some((field) =>
    headerKeys.includes(field)
  );
  const hasParentIdField = REQUIRED_FIELDS.parentId.some((field) =>
    headerKeys.includes(field)
  );
  const hasLabelField = REQUIRED_FIELDS.label.some((field) =>
    headerKeys.includes(field)
  );

  if (!hasIdField) {
    errors.push(
      `CSV must include an ID field. Expected one of: ${REQUIRED_FIELDS.id.join(", ")}`
    );
  }

  if (!hasParentIdField) {
    errors.push(
      `CSV must include a Parent ID field. Expected one of: ${REQUIRED_FIELDS.parentId.join(", ")}`
    );
  }

  if (!hasLabelField) {
    warnings.push(
      `CSV should include a Label field. Expected one of: ${REQUIRED_FIELDS.label.join(", ")}. Using ID as label.`
    );
  }

  if (errors.length > 0) {
    return {
      columns: [],
      treeNodes: [],
      flatRows: [],
      errors,
      warnings
    };
  }

  // Build row objects
  const cleanedRows = parsed.rows.filter((row) =>
    row.some((value) => (value || "").trim() !== "")
  );

  const rowObjects = cleanedRows.map((row) => {
    const values = {};
    headerKeys.forEach((headerKey, index) => {
      values[headerKey] = row[index] !== undefined ? row[index] : "";
    });
    return values;
  });

  // Map to tree node structure
  const treeRows = rowObjects.map((row) => mapRowToTreeNode(row));

  // Build tree
  const rowLimit =
    (config && config.options && config.options.rowLimit) || DEFAULT_ROW_LIMIT;
  const maxDepth =
    (config && config.options && config.options.maxDepth) || DEFAULT_MAX_DEPTH;

  const treeResult = buildTree(treeRows, { maxDepth, maxRows: rowLimit });

  warnings.push(...treeResult.warnings);
  errors.push(...treeResult.errors);

  // Determine columns for additional data display
  const columns = headerInfo
    .filter((header) => {
      const key = header.key;
      return (
        !REQUIRED_FIELDS.id.includes(key) &&
        !REQUIRED_FIELDS.parentId.includes(key)
      );
    })
    .map((header) => ({
      field: header.key,
      label: header.label,
      type: "text"
    }));

  return {
    columns,
    treeNodes: treeResult.nodes,
    flatRows: treeRows,
    totalNodes: treeResult.totalNodes,
    errors,
    warnings
  };
}

/**
 * Resolves tree data based on source type
 */
export function resolveTreeData(config) {
  const sourceType = (config && config.source && config.source.type) || "csv";

  switch (sourceType) {
    case "csv":
      return getTreeData(config);
    default:
      return {
        columns: [],
        treeNodes: [],
        flatRows: [],
        errors: [`Unsupported data source: ${sourceType}.`],
        warnings: []
      };
  }
}
