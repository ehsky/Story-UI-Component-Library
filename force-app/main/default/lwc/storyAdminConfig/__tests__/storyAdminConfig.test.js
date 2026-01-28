import { createElement } from "@lwc/engine-dom";
import StoryAdminConfig from "c/storyAdminConfig";

describe("c-story-admin-config", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  function createComponent(props = {}) {
    const element = createElement("c-story-admin-config", {
      is: StoryAdminConfig
    });
    Object.assign(element, props);
    document.body.appendChild(element);
    return element;
  }

  it("renders without crashing", () => {
    const element = createComponent({ componentType: "dataTable" });
    expect(element).toBeTruthy();
  });

  it("accepts componentType property", () => {
    const element = createComponent({ componentType: "dataTable" });
    expect(element.componentType).toBe("dataTable");
  });

  it("accepts configData property", () => {
    const element = createComponent({ componentType: "dataTable" });

    const config = {
      source: {
        type: "csv",
        csv: {
          data: "id,name\\n1,Test",
          hasHeader: true,
          delimiter: ","
        }
      }
    };

    element.configData = config;

    // configData setter exists and doesn't throw
    expect(element.configData).toBeTruthy();
  });

  it("accepts configDeveloperName property", () => {
    const element = createComponent({ componentType: "dataTable" });

    element.configDeveloperName = "TestConfig";

    expect(element.configDeveloperName).toBe("TestConfig");
  });

  it("accepts configLabel property", () => {
    const element = createComponent({ componentType: "dataTable" });

    element.configLabel = "Test Label";

    expect(element.configLabel).toBe("Test Label");
  });
});
