public with sharing class StoryUiConfigPicklistUtil {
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
      WITH SYSTEM_MODE
      ORDER BY DeveloperName
    ]) {
      String label = String.isBlank(recordItem.Label)
        ? recordItem.DeveloperName
        : recordItem.Label;
      rows.addRow(new VisualEditor.DataRow(label, recordItem.DeveloperName));
    }
    return rows;
  }

  public static VisualEditor.DataRow buildDefault(String componentType) {
    if (String.isBlank(componentType)) {
      return null;
    }
    List<StoryUiConfig__mdt> records = [
      SELECT DeveloperName, Label
      FROM StoryUiConfig__mdt
      WHERE ComponentType__c = :componentType
      WITH SYSTEM_MODE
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
