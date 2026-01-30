import { LightningElement, api } from "lwc";
import { resolveTreeData } from "./treeDataAdapter";
import getConfig from "@salesforce/apex/StoryUiConfigService.getConfig";
import { normalizeError } from "c/storyUtils";

export default class StoryTreeGrid extends LightningElement {
  _configDeveloperName = "";
  _configRequestId = 0;
  _mode = "demo";
  parsedConfig = null;
  errorMessage = "";
  warnings = [];
  columns = [];
  treeNodes = [];
  gridColumns = [];
  gridData = [];
  expandedRows = [];
  configData = null;

  @api
  get mode() {
    return this._mode;
  }

  set mode(value) {
    this._mode = value || "demo";
    if (this.configData) {
      return;
    }
    if (this._configDeveloperName) {
      this.loadConfigFromMetadata();
    } else {
      this.setEmptyState();
    }
  }

  @api
  get configDeveloperName() {
    return this._configDeveloperName;
  }

  set configDeveloperName(value) {
    this._configDeveloperName = value;
    if (this._configDeveloperName) {
      this.loadConfigFromMetadata();
    }
  }

  connectedCallback() {
    if (this._configDeveloperName) {
      this.loadConfigFromMetadata();
      return;
    }
    this.setEmptyState();
  }

  get isAdmin() {
    return (this._mode || "admin").toLowerCase() === "admin";
  }

  get hasError() {
    return Boolean(this.errorMessage);
  }

  get hasWarnings() {
    return this.warnings.length > 0;
  }

  get hasData() {
    return this.gridData.length > 0;
  }

  get isExpandCollapseEnabled() {
    return this.parsedConfig?.options?.showExpandCollapse !== false;
  }

  get showExpandCollapseControls() {
    return this.hasData && this.isExpandCollapseEnabled;
  }

  get showDebug() {
    return Boolean(
      this.parsedConfig &&
      this.parsedConfig.debug &&
      this.parsedConfig.debug.enabled
    );
  }

  get debugSummary() {
    if (!this.parsedConfig) {
      return null;
    }
    return {
      totalNodes: this.treeNodes.length,
      displayedNodes: this.gridData.length,
      columns: this.gridColumns.length,
      dataSource:
        (this.parsedConfig.source && this.parsedConfig.source.type) || "csv"
    };
  }

  applyDefaults(config) {
    if (!config) {
      return null;
    }

    return {
      ...config,
      source: {
        type: config.source?.type || "csv",
        csv: {
          data: config.source?.csv?.data || "",
          hasHeader: true,
          delimiter: config.source?.csv?.delimiter || ","
        }
      },
      options: {
        rowLimit: config.options?.rowLimit || 2000,
        maxDepth: config.options?.maxDepth || 8,
        showExpandCollapse: config.options?.showExpandCollapse !== false
      }
    };
  }

  setEmptyState() {
    this.errorMessage = "No config selected. Choose a saved config.";
    this.warnings = [];
    this.columns = [];
    this.treeNodes = [];
    this.gridColumns = [];
    this.gridData = [];
    this.expandedRows = [];
    this.parsedConfig = null;
    this.configData = null;
  }

  handleConfigChange(event) {
    const nextConfig = event.detail && event.detail.config;
    if (!nextConfig) {
      return;
    }
    this.configData = this.applyDefaults(nextConfig);
    this.updatePreviewFromConfig(this.configData);
  }

  async updatePreviewFromConfig(config) {
    this.errorMessage = "";
    this.warnings = [];
    this.columns = [];
    this.treeNodes = [];
    this.gridColumns = [];
    this.gridData = [];
    this.expandedRows = [];
    this.parsedConfig = config;

    try {
      const result = await resolveTreeData(config);

      if (result.errors && result.errors.length > 0) {
        this.errorMessage = result.errors.join(" ");
      }

      this.warnings = result.warnings || [];
      this.columns = result.columns || [];
      this.treeNodes = result.treeNodes || [];
      this.updateGridData();
    } catch (error) {
      this.errorMessage = normalizeError(error);
    }
  }

  updateGridData() {
    let nodes = this.treeNodes;

    // Transform columns for lightning-tree-grid
    this.gridColumns = [
      {
        type: "text",
        fieldName: "label",
        label: "Name"
      },
      ...this.columns.map((col) => ({
        type: "text",
        fieldName: col.field,
        label: col.label
      }))
    ];

    // Transform tree nodes for lightning-tree-grid
    // lightning-tree-grid expects _children property, not children
    this.gridData = this.transformTreeForGrid(nodes);
  }

  transformTreeForGrid(nodes) {
    if (!nodes || nodes.length === 0) {
      return [];
    }

    return nodes.map((node) => {
      const gridNode = {
        id: node.id,
        label: node.label,
        ...node.data
      };

      // lightning-tree-grid uses _children (with underscore)
      if (node.children && node.children.length > 0) {
        gridNode._children = this.transformTreeForGrid(node.children);
      }

      return gridNode;
    });
  }

  async loadConfigFromMetadata() {
    if (!this._configDeveloperName) {
      return;
    }
    const requestId = ++this._configRequestId;
    this.errorMessage = "";
    try {
      const record = await getConfig({
        developerName: this._configDeveloperName
      });
      if (requestId !== this._configRequestId) {
        return;
      }
      if (!record || !record.configJson) {
        this.errorMessage = "Selected config has no JSON.";
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(record.configJson);
      } catch (error) {
        this.errorMessage = `Saved config JSON is invalid: ${error.message}`;
        return;
      }
      this.configData = this.applyDefaults(parsed);
      this.updatePreviewFromConfig(this.configData);
    } catch (error) {
      if (requestId !== this._configRequestId) {
        return;
      }
      this.errorMessage = normalizeError(error);
    }
  }

  handleExpandAll() {
    // Collect all node IDs that have children
    this.expandedRows = this.collectAllNodeIds(this.treeNodes);
  }

  handleCollapseAll() {
    // Clear expanded rows to collapse all
    this.expandedRows = [];
  }

  collectAllNodeIds(nodes) {
    const ids = [];
    const traverse = (nodeList) => {
      nodeList.forEach((node) => {
        if (node.children && node.children.length > 0) {
          ids.push(node.id);
          traverse(node.children);
        }
      });
    };
    traverse(nodes);
    return ids;
  }

  handleRowSelection(event) {
    const selectedRows = event.detail.selectedRows;
    if (selectedRows && selectedRows.length > 0) {
      const selectedRow = selectedRows[0];
      this.dispatchEvent(
        new CustomEvent("rowselect", {
          detail: {
            nodeId: selectedRow.id,
            node: selectedRow
          },
          bubbles: true,
          composed: false
        })
      );
    }
  }
}
