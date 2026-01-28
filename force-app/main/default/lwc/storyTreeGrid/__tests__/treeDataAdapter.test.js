import { getTreeData, resolveTreeData } from "../treeDataAdapter";

// Mock the dependencies
jest.mock("c/storyUtils", () => ({
  parseCsv: jest.fn(),
  normalizeHeaders: jest.fn()
}));

jest.mock("../treeBuilder", () => ({
  buildTree: jest.fn()
}));

import { parseCsv, normalizeHeaders } from "c/storyUtils";
import { buildTree } from "../treeBuilder";

describe("treeDataAdapter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getTreeData", () => {
    it("parses CSV with tree structure", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "id,parentId,label\nG1,,Group A\nC1,G1,Child 1",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      parseCsv.mockReturnValue({
        headers: ["id", "parentId", "label"],
        rows: [
          ["G1", "", "Group A"],
          ["C1", "G1", "Child 1"]
        ],
        warnings: []
      });

      normalizeHeaders.mockReturnValue([
        { label: "id", key: "id" },
        { label: "parentId", key: "parentId" },
        { label: "label", key: "label" }
      ]);

      buildTree.mockReturnValue({
        nodes: [
          {
            id: "G1",
            parentId: null,
            label: "Group A",
            children: [
              { id: "C1", parentId: "G1", label: "Child 1", children: [] }
            ]
          }
        ],
        warnings: [],
        errors: [],
        totalNodes: 2
      });

      const result = getTreeData(config);

      expect(parseCsv).toHaveBeenCalledWith(
        "id,parentId,label\nG1,,Group A\nC1,G1,Child 1",
        {
          delimiter: ",",
          hasHeader: true
        }
      );
      expect(result.errors).toHaveLength(0);
      expect(result.treeNodes).toHaveLength(1);
    });

    it("returns error when CSV is empty", () => {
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

      parseCsv.mockReturnValue({
        headers: [],
        rows: [],
        warnings: ["CSV input is empty."]
      });

      const result = getTreeData(config);

      expect(result.errors).toContain("CSV must include a header row.");
      expect(result.treeNodes).toHaveLength(0);
    });

    it("validates required id field", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "name,parentId,label\nTest,,Test",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      parseCsv.mockReturnValue({
        headers: ["name", "parentId", "label"],
        rows: [["Test", "", "Test"]],
        warnings: []
      });

      normalizeHeaders.mockReturnValue([
        { label: "name", key: "name" },
        { label: "parentId", key: "parentId" },
        { label: "label", key: "label" }
      ]);

      const result = getTreeData(config);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some((e) => e.includes("ID field"))).toBe(true);
    });

    it("validates required parentId field", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "id,parent,label\nTest,,Test",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      parseCsv.mockReturnValue({
        headers: ["id", "parent", "label"],
        rows: [["Test", "", "Test"]],
        warnings: []
      });

      normalizeHeaders.mockReturnValue([
        { label: "id", key: "id" },
        { label: "parent", key: "parent" },
        { label: "label", key: "label" }
      ]);

      const result = getTreeData(config);

      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some((e) => e.includes("Parent ID field"))).toBe(
        true
      );
    });

    it("warns when label field is missing", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "id,parentId,description\nG1,,Group",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      parseCsv.mockReturnValue({
        headers: ["id", "parentId", "description"],
        rows: [["G1", "", "Group"]],
        warnings: []
      });

      normalizeHeaders.mockReturnValue([
        { label: "id", key: "id" },
        { label: "parentId", key: "parentId" },
        { label: "description", key: "description" }
      ]);

      buildTree.mockReturnValue({
        nodes: [],
        warnings: [],
        errors: [],
        totalNodes: 0
      });

      const result = getTreeData(config);

      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some((w) => w.includes("Label field"))).toBe(true);
    });

    it("accepts alternative field names (Id, ParentId, etc.)", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "Id,ParentId,Name\nG1,,Group",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      parseCsv.mockReturnValue({
        headers: ["Id", "ParentId", "Name"],
        rows: [["G1", "", "Group"]],
        warnings: []
      });

      normalizeHeaders.mockReturnValue([
        { label: "Id", key: "Id" },
        { label: "ParentId", key: "ParentId" },
        { label: "Name", key: "Name" }
      ]);

      buildTree.mockReturnValue({
        nodes: [
          {
            id: "G1",
            parentId: null,
            label: "Group",
            children: []
          }
        ],
        warnings: [],
        errors: [],
        totalNodes: 1
      });

      const result = getTreeData(config);

      expect(result.errors).toHaveLength(0);
      expect(result.treeNodes).toHaveLength(1);
    });

    it("filters out columns that are required fields", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "id,parentId,label,type,status\nG1,,Group,Folder,Active",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      parseCsv.mockReturnValue({
        headers: ["id", "parentId", "label", "type", "status"],
        rows: [["G1", "", "Group", "Folder", "Active"]],
        warnings: []
      });

      normalizeHeaders.mockReturnValue([
        { label: "id", key: "id" },
        { label: "parentId", key: "parentId" },
        { label: "label", key: "label" },
        { label: "type", key: "type" },
        { label: "status", key: "status" }
      ]);

      buildTree.mockReturnValue({
        nodes: [],
        warnings: [],
        errors: [],
        totalNodes: 0
      });

      const result = getTreeData(config);

      // Should have columns for type and status, but not id, parentId
      expect(result.columns.some((c) => c.field === "id")).toBe(false);
      expect(result.columns.some((c) => c.field === "parentId")).toBe(false);
      expect(result.columns.some((c) => c.field === "type")).toBe(true);
      expect(result.columns.some((c) => c.field === "status")).toBe(true);
    });
  });

  describe("resolveTreeData", () => {
    it("routes to CSV adapter for csv source type", () => {
      const config = {
        source: {
          type: "csv",
          csv: {
            data: "id,parentId,label\nG1,,Group",
            hasHeader: true,
            delimiter: ","
          }
        }
      };

      parseCsv.mockReturnValue({
        headers: ["id", "parentId", "label"],
        rows: [["G1", "", "Group"]],
        warnings: []
      });

      normalizeHeaders.mockReturnValue([
        { label: "id", key: "id" },
        { label: "parentId", key: "parentId" },
        { label: "label", key: "label" }
      ]);

      buildTree.mockReturnValue({
        nodes: [],
        warnings: [],
        errors: [],
        totalNodes: 0
      });

      resolveTreeData(config);

      expect(parseCsv).toHaveBeenCalled();
    });

    it("returns error for unsupported source type", () => {
      const config = {
        source: {
          type: "soql"
        }
      };

      const result = resolveTreeData(config);

      expect(result.errors).toContain("Unsupported data source: soql.");
    });
  });
});
