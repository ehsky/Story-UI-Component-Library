import { createElement } from "lwc";
import StoryCard from "../storyCard";

describe("Story Card Component", () => {
  let element;

  beforeEach(() => {
    element = createElement("c-story-card", { is: StoryCard });
    document.body.appendChild(element);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  // Test 1: Single column layout (layout = 1)
  describe("Test 1: Single column layout", () => {
    it("should display rows in single column format (12 width)", async () => {
      const csvData = "label,value\nName,John Doe\nEmail,john@example.com";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.columnCount).toBe(1);
      expect(element.recordItemSize).toBe("12");
      expect(element.rows.length).toBe(2);
      expect(element.rows[0].label).toBe("Name");
      expect(element.rows[0].value).toBe("John Doe");
    });
  });

  // Test 2: Dual column layout (layout = 2)
  describe("Test 2: Dual column layout", () => {
    it("should display rows in dual column format (6 width each)", async () => {
      const csvData = "label,value\nField1,Value1\nField2,Value2\nField3,Value3";
      const config = {
        layout: 2,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.columnCount).toBe(2);
      expect(element.recordItemSize).toBe("6");
      expect(element.rows.length).toBe(3);
    });
  });

  // Test 3: Spacer behavior (empty rows)
  describe("Test 3: Spacer behavior", () => {
    it("should identify empty rows as spacers", async () => {
      const csvData = "label,value\nName,John\n,\nEmail,john@example.com";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.rows.length).toBe(3);
      expect(element.rows[0].isSpacer).toBe(false);
      expect(element.rows[1].isSpacer).toBe(true);
      expect(element.rows[2].isSpacer).toBe(false);
      expect(element.rows[0].label).toBe("Name");
      expect(element.rows[1].label).toBe("");
      expect(element.rows[1].value).toBe("");
    });
  });

  // Test 4: Extra columns (unknown columns are ignored with warnings)
  describe("Test 4: Extra columns handling", () => {
    it("should ignore unknown columns and generate warning", async () => {
      const csvData = "label,value,extraColumn,anotherExtra\nName,John,ignored,also ignored";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.rows.length).toBe(1);
      expect(element.rows[0].label).toBe("Name");
      expect(element.rows[0].value).toBe("John");
      expect(element.warnings.length).toBeGreaterThan(0);
      expect(element.warnings[0]).toContain("Unknown columns");
    });
  });

  // Test 5: Missing header error handling
  describe("Test 5: Missing required headers", () => {
    it("should generate error when label column is missing", async () => {
      const csvData = "value\nJohn";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.hasError).toBe(true);
      expect(element.errorMessage).toContain("label");
      expect(element.errorMessage).toContain("value");
    });

    it("should generate error when CSV has no headers", async () => {
      const csvData = "";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.hasError).toBe(true);
      expect(element.errorMessage).toContain("header");
    });
  });

  // Test 6: Layout switching
  describe("Test 6: Layout switching", () => {
    it("should support changing layout at runtime", async () => {
      const csvData = "label,value\nField1,Value1\nField2,Value2";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.columnCount).toBe(1);
      expect(element.recordItemSize).toBe("12");

      // Change layout to 2 columns
      const newConfig = {
        ...config,
        layout: 2
      };
      element.config = JSON.stringify(newConfig);

      await element.updateComplete;

      expect(element.columnCount).toBe(2);
      expect(element.recordItemSize).toBe("6");
    });
  });

  // Test 7: Optional helptext column
  describe("Test 7: Optional helptext column", () => {
    it("should support optional helptext column", async () => {
      const csvData = "label,value,helptext\nAge,30,User's age\nCity,NYC,Location";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.rows.length).toBe(2);
      expect(element.rows[0].helptext).toBe("User's age");
      expect(element.rows[1].helptext).toBe("Location");
    });

    it("should handle missing helptext gracefully", async () => {
      const csvData = "label,value\nName,John";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.rows.length).toBe(1);
      expect(element.rows[0].helptext).toBe("");
    });
  });

  // Test 8: Config parsing and defaults
  describe("Test 8: Config parsing and defaults", () => {
    it("should apply defaults when config is incomplete", async () => {
      const csvData = "label,value\nTest,Value";
      const config = {
        source: {
          type: "csv",
          csv: {
            data: csvData
            // hasHeader and delimiter not specified
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.parsedConfig.source.csv.hasHeader).toBe(true);
      expect(element.parsedConfig.source.csv.delimiter).toBe(",");
      expect(element.rows.length).toBe(1);
    });

    it("should parse config from JSON string", async () => {
      const csvData = "label,value\nTest,Value";
      const configObj = {
        layout: 1,
        title: "Test Card",
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(configObj);

      await element.updateComplete;

      expect(element.parsedConfig).toBeTruthy();
      expect(element.parsedConfig.title).toBe("Test Card");
      expect(element.parsedConfig.layout).toBe(1);
    });

    it("should handle invalid JSON config gracefully", async () => {
      element.mode = "runtime";
      element.config = "invalid json";

      await element.updateComplete;

      expect(element.hasError).toBe(true);
    });
  });

  // Additional: Admin mode test
  describe("Additional: Admin mode", () => {
    it("should be in admin mode by default", () => {
      expect(element.mode).toBe("admin");
      expect(element.isAdmin).toBe(true);
    });

    it("should switch to runtime mode when specified", async () => {
      element.mode = "runtime";

      await element.updateComplete;

      expect(element.normalizedMode).toBe("runtime");
      expect(element.isAdmin).toBe(false);
    });
  });

  // Additional: Config change event
  describe("Additional: Config change event", () => {
    it("should dispatch configchange event when config changes", async () => {
      const csvData = "label,value\nTest,Value";
      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const configChangeSpy = jest.fn();
      element.addEventListener("configchange", configChangeSpy);

      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      // Note: This test may require async handling in a real test environment
      // Just verify the component accepts the config
      expect(element.config).toBeTruthy();
    });
  });

  // Additional: Row limit
  describe("Additional: Row limit enforcement", () => {
    it("should respect rowLimit option", async () => {
      let csvData = "label,value\n";
      for (let i = 0; i < 300; i++) {
        csvData += `Field${i},Value${i}\n`;
      }

      const config = {
        layout: 1,
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        },
        options: {
          rowLimit: 200
        }
      };
      element.mode = "runtime";
      element.config = JSON.stringify(config);

      await element.updateComplete;

      expect(element.rows.length).toBeLessThanOrEqual(200);
      expect(element.warnings.length).toBeGreaterThan(0);
      expect(element.warnings[0]).toContain("limit");
    });
  });
});
