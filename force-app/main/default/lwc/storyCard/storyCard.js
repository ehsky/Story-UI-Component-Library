import { LightningElement, api } from "lwc";
import { getCsvData } from "./csvAdapter";
import { normalizeError } from "c/storyUtils";

export default class StoryCard extends LightningElement {
  _mode = "admin";
  _config = null;
  parsedConfig = null;
  errorMessage = "";
  warnings = [];
  rows = [];
  debugSummary = null;

  @api
  get mode() {
    return this._mode;
  }

  set mode(value) {
    this._mode = value || "admin";
  }

  @api
  get config() {
    return this._config;
  }

  set config(value) {
    this._config = value;
    if (value) {
      this.processConfig(value);
    }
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
    return this.rows.length > 0;
  }

  get showDebug() {
    return Boolean(
      this.parsedConfig &&
      this.parsedConfig.debug &&
      this.parsedConfig.debug.enabled
    );
  }

  get columnCount() {
    return (this.parsedConfig && this.parsedConfig.layout) || 1;
  }

  get cardTitle() {
    return (this.parsedConfig && this.parsedConfig.title) || "";
  }

  get recordItemSize() {
    return this.columnCount === 2 ? "6" : "12";
  }

  connectedCallback() {
    if (this._config) {
      this.processConfig(this._config);
    }
  }

  /**
   * @description Process the config string and update component state
   * @param {string|Object} config The config as JSON string or object
   */
  processConfig(config) {
    this.errorMessage = "";
    this.warnings = [];
    this.rows = [];

    try {
      // Parse config if it's a string
      const parsed =
        typeof config === "string" ? JSON.parse(config) : config;

      this.parsedConfig = parsed;

      // Apply defaults
      const configWithDefaults = this.applyDefaults(parsed);

      // Resolve data based on source type
      const result = getCsvData(configWithDefaults);

      // Handle errors
      if (result.errors && result.errors.length > 0) {
        this.errorMessage = result.errors.join(" ");
      }

      // Handle warnings
      this.warnings = result.warnings || [];

      // Store rows
      this.rows = result.rows || [];

      // Update debug summary
      if (this.showDebug) {
        this.updateDebugSummary(configWithDefaults, result);
      }
    } catch (error) {
      this.errorMessage = normalizeError(error);
    }
  }

  /**
   * @description Apply default values to a config object if missing
   * @param {Object} config The raw config object
   * @returns {Object} Merged config with defaults applied
   */
  applyDefaults(config) {
    if (!config) {
      return null;
    }

    return {
      ...config,
      layout: config.layout || 1,
      source: {
        ...((config && config.source) || {}),
        csv: {
          ...((config &&
            config.source &&
            config.source.csv) || {}),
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
      },
      options: {
        ...((config && config.options) || {}),
        rowLimit: (config && config.options && config.options.rowLimit) || 200
      }
    };
  }

  /**
   * @description Update debug summary with current state
   * @param {Object} config The applied config
   * @param {Object} result The resolution result
   */
  updateDebugSummary(config, result) {
    this.debugSummary = {
      dataSource: (config && config.source && config.source.type) || "csv",
      rows: result.rows ? result.rows.length : 0,
      columns: 3 // label, value, helptext
    };
  }

  /**
   * @description Handle config changes from admin config component
   * @param {CustomEvent} event The config change event
   */
  handleConfigChange(event) {
    if (event && event.detail && event.detail.config) {
      const newConfig = event.detail.config;
      // Update the config property, which will trigger the setter
      this._config = newConfig;
      this.processConfig(newConfig);

      // Dispatch event to parent if config changed
      this.dispatchEvent(
        new CustomEvent("configchange", {
          detail: { config: newConfig },
          bubbles: false,
          composed: true
        })
      );
    }
  }
}
