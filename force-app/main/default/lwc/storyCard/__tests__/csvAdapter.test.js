import { getCsvData } from "../csvAdapter";

describe("Story Card CSV Adapter", () => {
  describe("getCsvData - Basic functionality", () => {
    it("should parse valid CSV with label and value columns", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value\nName,John\nAge,30",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(2);
      expect(result.rows[0].label).toBe("Name");
      expect(result.rows[0].value).toBe("John");
      expect(result.rows[1].label).toBe("Age");
      expect(result.rows[1].value).toBe("30");
    });

    it("should support alternative column names", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "name,data\nDescription,Test Value",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(1);
      expect(result.rows[0].label).toBe("Description");
      expect(result.rows[0].value).toBe("Test Value");
    });
  });

  describe("getCsvData - Helptext support", () => {
    it("should include helptext when provided", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value,helptext\nAge,30,User's age in years",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(1);
      expect(result.rows[0].helptext).toBe("User's age in years");
    });

    it("should handle missing helptext gracefully", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value\nName,John",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows[0].helptext).toBe("");
    });
  });

  describe("getCsvData - Spacer rows", () => {
    it("should identify rows with empty label and value as spacers", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value\nField1,Value1\n,\nField2,Value2",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(3);
      expect(result.rows[1].isSpacer).toBe(true);
      expect(result.rows[0].isSpacer).toBe(false);
      expect(result.rows[2].isSpacer).toBe(false);
    });

    it("should preserve rows with only label or only value", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value\nOnlyLabel,\n,OnlyValue",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(2);
      expect(result.rows[0].isSpacer).toBe(false);
      expect(result.rows[1].isSpacer).toBe(false);
    });
  });

  describe("getCsvData - Error handling", () => {
    it("should error when label column is missing", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "value\nTest",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain("label");
      expect(result.errors[0]).toContain("value");
      expect(result.rows.length).toBe(0);
    });

    it("should error when value column is missing", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label\nTest",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain("label");
      expect(result.errors[0]).toContain("value");
    });

    it("should error when CSV has no header row", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain("header");
      expect(result.rows.length).toBe(0);
    });
  });

  describe("getCsvData - Unknown columns", () => {
    it("should ignore unknown columns and generate warning", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value,extra,another\nName,John,ignored,also",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(1);
      expect(result.rows[0].label).toBe("Name");
      expect(result.rows[0].value).toBe("John");
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain("Unknown columns");
      expect(result.warnings[0]).toContain("extra");
    });

    it("should not warn about expected columns", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value,helptext\nName,John,Test",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(
        result.warnings.some((w) => w.includes("Unknown columns"))
      ).toBe(false);
    });
  });

  describe("getCsvData - Row limiting", () => {
    it("should apply default row limit (200)", () => {
      let csvData = "label,value\n";
      for (let i = 0; i < 300; i++) {
        csvData += `Field${i},Value${i}\n`;
      }

      const config = {
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.rows.length).toBeLessThanOrEqual(200);
      expect(result.warnings.some((w) => w.includes("limit"))).toBe(true);
    });

    it("should respect custom row limit", () => {
      let csvData = "label,value\n";
      for (let i = 0; i < 100; i++) {
        csvData += `Field${i},Value${i}\n`;
      }

      const config = {
        source: {
          type: "csv",
          csv: {
            data: csvData,
            hasHeader: true,
            delimiter: ","
          }
        },
        options: {
          rowLimit: 50
        }
      };

      const result = getCsvData(config);

      expect(result.rows.length).toBeLessThanOrEqual(50);
    });
  });

  describe("getCsvData - Delimiter support", () => {
    it("should support semicolon delimiter", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label;value\nName;John",
            hasHeader: true,
            delimiter: ";"
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(1);
      expect(result.rows[0].label).toBe("Name");
      expect(result.rows[0].value).toBe("John");
    });

    it("should support tab delimiter", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label\tvalue\nName\tJohn",
            hasHeader: true,
            delimiter: "\t"
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBe(0);
      expect(result.rows[0].label).toBe("Name");
    });
  });

  describe("getCsvData - Edge cases", () => {
    it("should handle empty CSV gracefully", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.rows.length).toBe(0);
    });

    it("should trim whitespace from label and value", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "label,value\n  Name  ,  John  ",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      expect(result.rows[0].label).toBe("Name");
      expect(result.rows[0].value).toBe("John");
    });

    it("should preserve spacing in values when intentional", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: 'label,value\n"Full Name","John Q. Public"',
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      const result = getCsvData(config);

      // CSV parser should handle quoted values
      expect(result.errors.length).toBe(0);
      expect(result.rows.length).toBe(1);
    });
  });
});
