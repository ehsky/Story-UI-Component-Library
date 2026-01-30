import { LightningElement, api } from "lwc";
import dataTableConfig from "./dataTableConfig.html";
import treeGridConfig from "./treeGridConfig.html";
import getConfigs from "@salesforce/apex/StoryUiConfigService.getConfigs";
import getConfig from "@salesforce/apex/StoryUiConfigService.getConfig";
import saveConfig from "@salesforce/apex/StoryUiConfigService.saveConfig";
import { normalizeError } from "c/storyUtils";

const TEMPLATE_BY_COMPONENT = {
  dataTable: dataTableConfig,
  treeGrid: treeGridConfig
};

const COMPONENT_TYPE_MAP = {
  dataTable: "DataTable",
  treeGrid: "TreeGrid"
};

function cloneConfig(value) {
  return JSON.parse(JSON.stringify(value || {}));
}

export default class StoryAdminConfig extends LightningElement {
  @api componentType = "";
  _configDeveloperName = "";
  _configLabel = "";

  @api
  get configDeveloperName() {
    return this._configDeveloperName;
  }

  set configDeveloperName(value) {
    this._configDeveloperName = value || "";
  }

  @api
  get configLabel() {
    return this._configLabel;
  }

  set configLabel(value) {
    this._configLabel = value || "";
  }
  @api
  get configData() {
    return this.config;
  }

  set configData(value) {
    if (value) {
      this.config = cloneConfig(value);
    } else {
      this.config = null;
    }
    this.hasSaved = false;
  }

  config = null;
  hasSaved = false;
  statusMessage = "";
  errorMessage = "";
  configOptions = [];
  selectedConfigName = "";
  isBusy = false;

  connectedCallback() {
    this.initializeConfigs();
  }

  async initializeConfigs() {
    await this.refreshConfigList();
    if (this._configDeveloperName) {
      this.selectedConfigName = this._configDeveloperName;
      await this.loadConfigByName(this._configDeveloperName);
    }
  }

  render() {
    return TEMPLATE_BY_COMPONENT[this.componentType];
  }

  get normalizedComponentType() {
    return COMPONENT_TYPE_MAP[this.componentType] || this.componentType;
  }

  get dataSourceOptions() {
    return [
      { label: "CSV", value: "csv" },
      { label: "Models API (AI Generation)", value: "modelApi" }
    ];
  }

  get selectedDataSource() {
    return (
      (this.config && this.config.source && this.config.source.type) || "csv"
    );
  }

  get modelApiPrompt() {
    return (
      (this.config &&
        this.config.source &&
        this.config.source.modelApi &&
        this.config.source.modelApi.prompt) ||
      ""
    );
  }

  get modelApiRowCount() {
    return (
      (this.config &&
        this.config.source &&
        this.config.source.modelApi &&
        this.config.source.modelApi.rowCount) ||
      200
    );
  }

  get showCsvInputs() {
    return this.selectedDataSource === "csv";
  }

  get showModelApiInputs() {
    return this.selectedDataSource === "modelApi";
  }

  get csvValue() {
    return (
      (this.config &&
        this.config.source &&
        this.config.source.csv &&
        this.config.source.csv.data) ||
      ""
    );
  }

  get hasHeaderValue() {
    const hasHeader =
      this.config &&
      this.config.source &&
      this.config.source.csv &&
      this.config.source.csv.hasHeader;
    return hasHeader !== false;
  }

  get delimiterValue() {
    return (
      (this.config &&
        this.config.source &&
        this.config.source.csv &&
        this.config.source.csv.delimiter) ||
      ","
    );
  }

  get showExpandCollapseValue() {
    const value =
      this.config &&
      this.config.options &&
      this.config.options.showExpandCollapse;
    return value !== false;
  }

  get showSavedMessage() {
    return this.hasSaved;
  }

  get showStatusMessage() {
    return Boolean(this.statusMessage);
  }

  get showErrorMessage() {
    return Boolean(this.errorMessage);
  }

  get hasConfigLoaded() {
    return Boolean(this.config);
  }

  get disableConfigInputs() {
    // Inputs should be enabled once a config is loaded (after clicking Create new config)
    // or when component is not busy
    return this.isBusy || !this.hasConfigLoaded;
  }

  get disableCreateNewConfig() {
    // Button should only be disabled if component is busy
    // Users should always be able to create a new config
    return this.isBusy;
  }

  get disableSaveConfig() {
    return this.isBusy || !this.hasConfigLoaded;
  }

  handleCreateConfig() {
    this.clearSelection();
    this.updateConfig({
      source: {
        type: "csv",
        csv: {
          data: "",
          hasHeader: true,
          delimiter: ","
        }
      },
      ...(this.normalizedComponentType === "TreeGrid"
        ? {
            options: {
              showExpandCollapse: true
            }
          }
        : {})
    });
  }

  handleDataSourceChange(event) {
    const nextType = event.detail.value;
    this.updateConfig({
      ...(this.config || {}),
      source: {
        ...((this.config && this.config.source) || {}),
        type: nextType
      }
    });
  }

  handleCsvChange(event) {
    const csv = event.target.value;
    this.updateConfig({
      ...(this.config || {}),
      source: {
        ...((this.config && this.config.source) || {}),
        csv: {
          ...((this.config && this.config.source && this.config.source.csv) ||
            {}),
          data: csv
        }
      }
    });
  }

  handleHasHeaderChange(event) {
    const hasHeader = event.target.checked;
    this.updateConfig({
      ...(this.config || {}),
      source: {
        ...((this.config && this.config.source) || {}),
        csv: {
          ...((this.config && this.config.source && this.config.source.csv) ||
            {}),
          hasHeader
        }
      }
    });
  }

  handleDelimiterChange(event) {
    const delimiter = event.target.value;
    this.updateConfig({
      ...(this.config || {}),
      source: {
        ...((this.config && this.config.source) || {}),
        csv: {
          ...((this.config && this.config.source && this.config.source.csv) ||
            {}),
          delimiter
        }
      }
    });
  }

  handleModelApiPromptChange(event) {
    const prompt = event.target.value;
    this.updateConfig({
      ...(this.config || {}),
      source: {
        ...((this.config && this.config.source) || {}),
        modelApi: {
          ...((this.config && this.config.source && this.config.source.modelApi) ||
            {}),
          prompt
        }
      }
    });
  }

  handleModelApiRowCountChange(event) {
    const rowCount = parseInt(event.target.value, 10) || 200;
    this.updateConfig({
      ...(this.config || {}),
      source: {
        ...((this.config && this.config.source) || {}),
        modelApi: {
          ...((this.config && this.config.source && this.config.source.modelApi) ||
            {}),
          rowCount
        }
      }
    });
  }

  handleShowExpandCollapseChange(event) {
    const showExpandCollapse = event.target.checked;
    this.updateConfig({
      ...(this.config || {}),
      options: {
        ...((this.config && this.config.options) || {}),
        showExpandCollapse
      }
    });
  }

  handleDeveloperNameChange(event) {
    this._configDeveloperName = event.target.value;
  }

  handleLabelChange(event) {
    this._configLabel = event.target.value;
  }

  async handleConfigSelect(event) {
    const selectedName = event.detail.value;
    this.selectedConfigName = selectedName;
    this._configDeveloperName = selectedName;
    this.errorMessage = "";
    this.statusMessage = "";
    if (!selectedName) {
      this.clearSelection();
      return;
    }
    await this.loadConfigByName(selectedName);
  }

  handleClearSelection() {
    this.clearSelection();
  }

  async handleSaveConfig() {
    this.errorMessage = "";
    this.statusMessage = "";
    const developerName = this.configDeveloperName;
    if (!developerName) {
      this.errorMessage = "Developer Name is required to save a config.";
      return;
    }
    if (!this.config) {
      this.errorMessage = "Load a config before saving.";
      return;
    }

    this.isBusy = true;
    try {
      const result = await saveConfig({
        developerName,
        label: this._configLabel,
        componentType: this.normalizedComponentType,
        configJson: JSON.stringify(this.config)
      });
      if (result && result.success) {
        this.hasSaved = true;
        this.statusMessage = result.message || "Config saved.";
        this.selectedConfigName = result.developerName;
        this._configDeveloperName = result.developerName;
        await this.refreshConfigList();
      } else {
        this.errorMessage = (result && result.message) || "Config save failed.";
      }
    } catch (error) {
      this.errorMessage = normalizeError(error);
    } finally {
      this.isBusy = false;
    }
  }

  updateConfig(nextConfig) {
    this.config = nextConfig;
    this.hasSaved = false;
    this.statusMessage = "";
    this.dispatchConfigChange();
  }

  async refreshConfigList() {
    try {
      const data = await getConfigs({
        componentType: this.normalizedComponentType
      });
      this.configOptions = (data || []).map((item) => ({
        label: item.label || item.developerName,
        value: item.developerName
      }));
    } catch (error) {
      this.errorMessage = normalizeError(error);
    }
  }

  async loadConfigByName(developerName) {
    this.isBusy = true;
    try {
      const record = await getConfig({ developerName });
      if (record && record.configJson) {
        const parsed = JSON.parse(record.configJson);
        this._configLabel = record.label;
        this.updateConfig(parsed);
      }
    } catch (error) {
      this.errorMessage = normalizeError(error);
    } finally {
      this.isBusy = false;
    }
  }

  clearSelection() {
    this.isBusy = false;
    this.selectedConfigName = "";
    this._configDeveloperName = "";
    this._configLabel = "";
    this.config = null;
    this.hasSaved = false;
    this.statusMessage = "";
    this.errorMessage = "";
    this.dispatchConfigChange();
  }

  dispatchConfigChange() {
    this.dispatchEvent(
      new CustomEvent("configchange", {
        detail: {
          config: this.config
        },
        bubbles: false,
        composed: true
      })
    );
  }
}
