import {
  buildTree,
  flattenTree,
  toggleNode,
  setAllExpanded
} from "../treeBuilder";

describe("treeBuilder", () => {
  describe("buildTree", () => {
    it("builds a simple tree from flat data", () => {
      const rows = [
        { id: "root1", parentId: null, label: "Root 1" },
        { id: "child1", parentId: "root1", label: "Child 1" },
        { id: "root2", parentId: null, label: "Root 2" }
      ];

      const result = buildTree(rows);

      expect(result.nodes).toHaveLength(2);
      expect(result.nodes[0].id).toBe("root1");
      expect(result.nodes[0].children).toHaveLength(1);
      expect(result.nodes[0].children[0].id).toBe("child1");
      expect(result.nodes[1].id).toBe("root2");
      expect(result.errors).toHaveLength(0);
    });

    it("handles multi-level hierarchies", () => {
      const rows = [
        { id: "G1", parentId: null, label: "Group A" },
        { id: "G1-1", parentId: "G1", label: "Subgroup A1" },
        { id: "C-100", parentId: "G1-1", label: "Charger 100" },
        { id: "C-101", parentId: "G1-1", label: "Charger 101" }
      ];

      const result = buildTree(rows);

      expect(result.nodes).toHaveLength(1);
      expect(result.nodes[0].label).toBe("Group A");
      expect(result.nodes[0].level).toBe(0);
      expect(result.nodes[0].children[0].label).toBe("Subgroup A1");
      expect(result.nodes[0].children[0].level).toBe(1);
      expect(result.nodes[0].children[0].children).toHaveLength(2);
      expect(result.nodes[0].children[0].children[0].level).toBe(2);
    });

    it("treats orphaned nodes as roots with warning", () => {
      const rows = [
        { id: "child1", parentId: "missing-parent", label: "Orphan Child" }
      ];

      const result = buildTree(rows);

      expect(result.nodes).toHaveLength(1);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain("missing parent");
    });

    it("enforces maximum depth", () => {
      const rows = Array.from({ length: 15 }, (_, i) => ({
        id: `node${i}`,
        parentId: i > 0 ? `node${i - 1}` : null,
        label: `Node ${i}`
      }));

      const result = buildTree(rows, { maxDepth: 5 });

      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some((w) => w.includes("depth"))).toBe(true);
    });

    it("enforces maximum rows", () => {
      const rows = Array.from({ length: 100 }, (_, i) => ({
        id: `node${i}`,
        parentId: null,
        label: `Node ${i}`
      }));

      const result = buildTree(rows, { maxRows: 50 });

      expect(result.totalNodes).toBe(50);
      expect(result.warnings.some((w) => w.includes("limit"))).toBe(true);
    });

    it("sorts nodes alphabetically by label", () => {
      const rows = [
        { id: "z", parentId: null, label: "Zebra" },
        { id: "a", parentId: null, label: "Apple" },
        { id: "m", parentId: null, label: "Mango" }
      ];

      const result = buildTree(rows);

      expect(result.nodes[0].label).toBe("Apple");
      expect(result.nodes[1].label).toBe("Mango");
      expect(result.nodes[2].label).toBe("Zebra");
    });
  });

  describe("flattenTree", () => {
    it("flattens a tree to a list", () => {
      const nodes = [
        {
          id: "root1",
          label: "Root 1",
          children: [
            { id: "child1", label: "Child 1", children: [], isExpanded: false }
          ],
          isExpanded: false
        }
      ];

      const result = flattenTree(nodes);

      expect(result).toHaveLength(1); // Only root since it's not expanded
    });

    it("includes children when nodes are expanded", () => {
      const nodes = [
        {
          id: "root1",
          label: "Root 1",
          children: [
            { id: "child1", label: "Child 1", children: [], isExpanded: false }
          ],
          isExpanded: true
        }
      ];

      const result = flattenTree(nodes);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("root1");
      expect(result[1].id).toBe("child1");
    });
  });

  describe("toggleNode", () => {
    it("toggles node expansion state", () => {
      const nodes = [
        {
          id: "root1",
          isExpanded: false,
          children: []
        }
      ];

      const result = toggleNode(nodes, "root1");

      expect(result[0].isExpanded).toBe(true);

      const result2 = toggleNode(result, "root1");
      expect(result2[0].isExpanded).toBe(false);
    });

    it("toggles nested nodes", () => {
      const nodes = [
        {
          id: "root1",
          isExpanded: false,
          children: [{ id: "child1", isExpanded: false, children: [] }]
        }
      ];

      const result = toggleNode(nodes, "child1");

      expect(result[0].children[0].isExpanded).toBe(true);
    });
  });

  describe("setAllExpanded", () => {
    it("expands all nodes", () => {
      const nodes = [
        {
          id: "root1",
          isExpanded: false,
          hasChildren: true,
          children: [
            { id: "child1", isExpanded: false, hasChildren: true, children: [] }
          ]
        }
      ];

      const result = setAllExpanded(nodes, true);

      expect(result[0].isExpanded).toBe(true);
      expect(result[0].children[0].isExpanded).toBe(true);
    });

    it("collapses all nodes", () => {
      const nodes = [
        {
          id: "root1",
          isExpanded: true,
          hasChildren: true,
          children: [
            { id: "child1", isExpanded: true, hasChildren: true, children: [] }
          ]
        }
      ];

      const result = setAllExpanded(nodes, false);

      expect(result[0].isExpanded).toBe(false);
      expect(result[0].children[0].isExpanded).toBe(false);
    });
  });
});
