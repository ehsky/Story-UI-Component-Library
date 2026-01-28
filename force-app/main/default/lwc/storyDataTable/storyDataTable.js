import { LightningElement, api } from "lwc";
import { resolveData } from "./dataAdapters";
import { mapRowsToColumns } from "c/storyUtils";
import getConfig from "@salesforce/apex/StoryUiConfigService.getConfig";

export default class StoryDataTable extends LightningElement {
  _configDeveloperName = "";
  _configRequestId = 0;
  _mode = "admin";
  parsedConfig = null;
  errorMessage = "";
  warnings = [];
  columns = [];
  rows = [];
  debugSummary = null;
  configData = null;

  @api
  get mode() {
    return this._mode;
  }

  set mode(value) {
    this._mode = value || "admin";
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

  get normalizedMode() {
    return (this.mode || "admin").toLowerCase();
  }

  get isAdmin() {
    return this.normalizedMode === "admin";
  }

  get hasError() {
    return Boolean(this.errorMessage);
  }

  get hasWarnings() {
    return this.warnings.length > 0;
  }

  get hasData() {
    return this.rows.length > 0 && this.columns.length > 0;
  }

  get showDebug() {
    return Boolean(
      this.parsedConfig &&
      this.parsedConfig.debug &&
      this.parsedConfig.debug.enabled
    );
  }

  get tableRows() {
    return mapRowsToColumns(this.columns, this.rows);
  }

  /**
   * @description Apply default values to a config object if missing.
   * @param {Object} config The raw config object
   * @returns {Object} Merged config with defaults applied
   */
  applyDefaults(config) {
    if (!config) {
      return null;
    }
    const merged = {
      ...config,
      source: {
        ...((config && config.source) || {}),
        csv: {
          ...((config && config.source && config.source.csv) || {}),
          hasHeader:
            config &&
            config.source &&
            config.source.csv &&
            config.source.csv.hasHeader === false
              ? false
              : true,
          delimiter:
            (config &&
              config.source &&
              config.source.csv &&
              config.source.csv.delimiter) ||
            ","
        }
      }
    };

    return merged;
  }

  setEmptyState() {
    this.errorMessage = "No config selected. Choose a saved config.";
    this.warnings = [];
    this.columns = [];
    this.rows = [];
    this.debugSummary = null;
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

  /**
   * @description Update internal state based on a new config object.
   * @param {Object} config The config object to render
   */
  updatePreviewFromConfig(config) {
    this.errorMessage = "";
    this.warnings = [];
    this.columns = [];
    this.rows = [];
    this.debugSummary = null;
    this.parsedConfig = config;

    const result = resolveData(config);

    if (result.errors && result.errors.length > 0) {
      this.errorMessage = result.errors.join(" ");
    }

    this.warnings = result.warnings || [];
    this.columns = result.columns || [];
    this.rows = result.rows || [];

    this.debugSummary = {
      columns: this.columns.length,
      rows: this.rows.length,
      dataSource: (config.source && config.source.type) || "csv"
    };
  }

  /**
   * @description Load and parse a config from metadata by developer name.
   * @param {string} developerName The config's developer name
   */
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
      this.errorMessage = this.normalizeError(error);
    }
  }

  normalizeError(error) {
    if (Array.isArray(error?.body)) {
      return error.body.map((item) => item.message).join(", ");
    }
    if (error?.body?.message) {
      return error.body.message;
    }
    return error?.message || "Unknown error";
  }
}
