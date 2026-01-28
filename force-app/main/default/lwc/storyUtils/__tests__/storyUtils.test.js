import {
  parseCsv,
  normalizeError,
  normalizeColumns,
  normalizeHeaders,
  buildRowObjects,
  mapRowsToColumns,
  limitRows
} from "../storyUtils";

describe("storyUtils", () => {
  describe("parseCsv", () => {
    it("returns warnings for empty input", () => {
      const result = parseCsv("");

      expect(result.headers).toEqual([]);
      expect(result.rows).toEqual([]);
      expect(result.warnings).toContain("CSV input is empty.");
    });

    it("strips BOM and parses headers by default", () => {
      const result = parseCsv("\uFEFFname,age\nAda,37");

      expect(result.headers).toEqual(["name", "age"]);
      expect(result.rows).toEqual([["Ada", "37"]]);
      expect(result.warnings).toEqual([]);
    });

    it("auto-detects delimiter and handles quoted fields", () => {
      const csv = 'name;note\n"Bob";"He said ""hi, there"""';
      const result = parseCsv(csv);

      expect(result.headers).toEqual(["name", "note"]);
      expect(result.rows).toEqual([["Bob", 'He said "hi, there"']]);
    });

    it("generates headers when hasHeader is false", () => {
      const csv = "alpha,beta\n1,2";
      const result = parseCsv(csv, { hasHeader: false });

      expect(result.headers).toEqual(["Column 1", "Column 2"]);
      expect(result.rows).toEqual([
        ["alpha", "beta"],
        ["1", "2"]
      ]);
    });
  });

  describe("normalizeError", () => {
    it("joins array-based errors", () => {
      const error = { body: [{ message: "First" }, { message: "Second" }] };

      expect(normalizeError(error)).toBe("First, Second");
    });

    it("uses body.message when available", () => {
      const error = { body: { message: "Body message" } };

      expect(normalizeError(error)).toBe("Body message");
    });

    it("falls back to generic error message", () => {
      const error = new Error("Fallback");

      expect(normalizeError(error)).toBe("Fallback");
      expect(normalizeError({})).toBe("Unknown error");
    });
  });

  describe("normalizeColumns", () => {
    it("maps config columns to normalized shape", () => {
      const columns = normalizeColumns(
        [
          "Name",
          { label: "Age", type: "number", width: 80 },
          { key: "status", label: "" }
        ],
        []
      );

      expect(columns).toEqual([
        { field: "Name", label: "Name" },
        { field: "Age", label: "Age", type: "number", width: 80 },
        { field: "status", label: "status", type: "text", width: undefined }
      ]);
    });

    it("derives columns from headers when config is empty", () => {
      const columns = normalizeColumns(
        [],
        ["Title", "", { label: "Total", key: "total" }, { label: "", key: "" }]
      );

      expect(columns).toEqual([
        { field: "Title", label: "Title", type: "text" },
        { field: "column_2", label: "Column 2", type: "text" },
        { field: "total", label: "Total", type: "text" },
        { field: "column_4", label: "Column 4", type: "text" }
      ]);
    });
  });

  describe("normalizeHeaders", () => {
    it("normalizes headers with defaults and keys", () => {
      const headers = normalizeHeaders(["Name", "", "Status"]);

      expect(headers).toEqual([
        { label: "Name", key: "Name" },
        { label: "Column 2", key: "column_2" },
        { label: "Status", key: "Status" }
      ]);
    });
  });

  describe("buildRowObjects", () => {
    it("builds row objects with ids and default values", () => {
      const rows = buildRowObjects(["name", "age"], [["Ada", "37"], ["Bob"]]);

      expect(rows).toEqual([
        { id: "row-1", values: { name: "Ada", age: "37" } },
        { id: "row-2", values: { name: "Bob", age: "" } }
      ]);
    });
  });

  describe("mapRowsToColumns", () => {
    it("maps row objects into column cells", () => {
      const rowObjects = [
        { id: "row-1", values: { name: "Ada", age: "37" } },
        { id: "row-2", values: { name: "Bob" } }
      ];
      const columns = [{ field: "name" }, { field: "age" }];

      const result = mapRowsToColumns(columns, rowObjects);

      expect(result).toEqual([
        {
          id: "row-1",
          cells: [
            { id: "row-1-cell-1", value: "Ada" },
            { id: "row-1-cell-2", value: "37" }
          ]
        },
        {
          id: "row-2",
          cells: [
            { id: "row-2-cell-1", value: "Bob" },
            { id: "row-2-cell-2", value: "" }
          ]
        }
      ]);
    });
  });

  describe("limitRows", () => {
    it("limits rows and returns warning when maxRows exceeded", () => {
      const result = limitRows(["a", "b", "c"], 2);

      expect(result.rows).toEqual(["a", "b"]);
      expect(result.warning).toBe(
        "Row limit of 2 enforced. Showing first 2 rows."
      );
    });

    it("returns original rows when under limit", () => {
      const rows = ["a", "b"];
      const result = limitRows(rows, 5);

      expect(result.rows).toBe(rows);
      expect(result.warning).toBeNull();
    });
  });
});
