const DEFAULT_MAX_DEPTH = 8;
const DEFAULT_MAX_ROWS = 2000;

/**
 * Builds a hierarchical tree structure from flat list data
 * @param {Array} rows - Flat array of row objects with id, parentId, and other fields
 * @param {Object} options - Configuration options (maxDepth, maxRows)
 * @returns {Object} Object containing tree nodes, warnings, and errors
 */
export function buildTree(rows, options = {}) {
  const maxDepth = options.maxDepth || DEFAULT_MAX_DEPTH;
  const maxRows = options.maxRows || DEFAULT_MAX_ROWS;
  const warnings = [];
  const errors = [];

  if (!Array.isArray(rows)) {
    errors.push("Rows must be an array.");
    return { nodes: [], warnings, errors };
  }

  if (rows.length === 0) {
    warnings.push("No data rows to display.");
    return { nodes: [], warnings, errors };
  }

  if (rows.length > maxRows) {
    warnings.push(
      `Row limit of ${maxRows} enforced. Showing first ${maxRows} rows.`
    );
    rows = rows.slice(0, maxRows);
  }

  const nodeMap = new Map();
  const rootNodes = [];

  // First pass: create all nodes and map them by id
  rows.forEach((row, index) => {
    const id = row.id || `node-${index}`;
    const parentId = row.parentId || null;
    const node = {
      id,
      parentId,
      label: row.label || id,
      iconName: row.iconName || null,
      url: row.url || null,
      data: row,
      children: [],
      isExpanded: false,
      level: 0,
      hasChildren: false
    };
    nodeMap.set(id, node);
  });

  // Second pass: build parent-child relationships
  nodeMap.forEach((node) => {
    if (!node.parentId) {
      rootNodes.push(node);
    } else {
      const parent = nodeMap.get(node.parentId);
      if (parent) {
        parent.children.push(node);
        parent.hasChildren = true;
      } else {
        // Orphaned node: parent doesn't exist, treat as root
        warnings.push(
          `Node "${node.label}" (${node.id}) references missing parent "${node.parentId}". Treating as root.`
        );
        rootNodes.push(node);
      }
    }
  });

  // Third pass: calculate levels and enforce max depth
  const calculateLevels = (nodes, level = 0) => {
    if (level > maxDepth) {
      warnings.push(
        `Maximum depth of ${maxDepth} exceeded. Some nodes may not be displayed.`
      );
      return;
    }
    nodes.forEach((node) => {
      node.level = level;
      if (node.children.length > 0) {
        calculateLevels(node.children, level + 1);
      }
    });
  };

  calculateLevels(rootNodes);

  // Sort root nodes by label for consistent display
  rootNodes.sort((a, b) => a.label.localeCompare(b.label));

  // Sort children recursively
  const sortChildren = (nodes) => {
    nodes.forEach((node) => {
      if (node.children.length > 0) {
        node.children.sort((a, b) => a.label.localeCompare(b.label));
        sortChildren(node.children);
      }
    });
  };

  sortChildren(rootNodes);

  return {
    nodes: rootNodes,
    warnings,
    errors,
    totalNodes: nodeMap.size
  };
}

/**
 * Flattens a tree structure into a list for rendering
 * @param {Array} nodes - Array of tree nodes
 * @param {Boolean} showAll - If true, show all nodes; if false, respect isExpanded
 * @returns {Array} Flattened array of nodes with visibility information
 */
export function flattenTree(nodes, showAll = false) {
  const result = [];

  const traverse = (nodeList) => {
    nodeList.forEach((node) => {
      result.push({
        ...node,
        isVisible: true
      });

      if ((showAll || node.isExpanded) && node.children.length > 0) {
        traverse(node.children);
      }
    });
  };

  traverse(nodes);
  return result;
}

/**
 * Toggles the expanded state of a node
 * @param {Array} nodes - Tree nodes
 * @param {String} nodeId - ID of the node to toggle
 * @returns {Array} Updated tree nodes
 */
export function toggleNode(nodes, nodeId) {
  const findAndToggle = (nodeList) => {
    for (const node of nodeList) {
      if (node.id === nodeId) {
        node.isExpanded = !node.isExpanded;
        return true;
      }
      if (node.children.length > 0) {
        if (findAndToggle(node.children)) {
          return true;
        }
      }
    }
    return false;
  };

  findAndToggle(nodes);
  return nodes;
}

/**
 * Expands or collapses all nodes in the tree
 * @param {Array} nodes - Tree nodes
 * @param {Boolean} expanded - True to expand all, false to collapse all
 * @returns {Array} Updated tree nodes
 */
export function setAllExpanded(nodes, expanded) {
  const updateAll = (nodeList) => {
    nodeList.forEach((node) => {
      if (node.hasChildren) {
        node.isExpanded = expanded;
        if (node.children.length > 0) {
          updateAll(node.children);
        }
      }
    });
  };

  updateAll(nodes);
  return nodes;
}
