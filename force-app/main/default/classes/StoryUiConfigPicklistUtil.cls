/**
 * @description Utility methods for building VisualEditor dynamic picklist rows and defaults
 * for StoryUiConfig__mdt records. Queries run in USER MODE to respect org security.
 * Enforces best practices: bulkification, FLS/sharing via USER_MODE, and ApexDocs.
 */
public with sharing class StoryUiConfigPicklistUtil {
  /**
   * @description Build picklist rows for a given component type.
   * @param componentType The component type discriminator (e.g., 'DataTable', 'TreeGrid')
   * @return VisualEditor.DynamicPickListRows Rows to be displayed in the dynamic picklist
   */
  public static VisualEditor.DynamicPickListRows buildRows(
    String componentType
  ) {
    VisualEditor.DynamicPickListRows rows = new VisualEditor.DynamicPickListRows();
    if (String.isBlank(componentType)) {
      return rows;
    }
    for (StoryUiConfig__mdt recordItem : [
      SELECT DeveloperName, Label
      FROM StoryUiConfig__mdt
      WHERE ComponentType__c = :componentType
      WITH USER_MODE
      ORDER BY DeveloperName
    ]) {
      String label = String.isBlank(recordItem.Label)
        ? recordItem.DeveloperName
        : recordItem.Label;
      rows.addRow(new VisualEditor.DataRow(label, recordItem.DeveloperName));
    }
    return rows;
  }

  /**
   * @description Build the default picklist value for a given component type.
   * @param componentType The component type discriminator (e.g., 'DataTable', 'TreeGrid')
   * @return VisualEditor.DataRow The default row or null if none exists
   */
  public static VisualEditor.DataRow buildDefault(String componentType) {
    if (String.isBlank(componentType)) {
      return null;
    }
    List<StoryUiConfig__mdt> records = [
      SELECT DeveloperName, Label
      FROM StoryUiConfig__mdt
      WHERE ComponentType__c = :componentType
      WITH USER_MODE
      ORDER BY DeveloperName
      LIMIT 1
    ];
    if (records.isEmpty()) {
      return null;
    }
    StoryUiConfig__mdt recordItem = records[0];
    String label = String.isBlank(recordItem.Label)
      ? recordItem.DeveloperName
      : recordItem.Label;
    return new VisualEditor.DataRow(label, recordItem.DeveloperName);
  }
}
