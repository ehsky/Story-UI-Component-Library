/**
 * @description Dynamic picklist for Story UI DataTable component type.
 * Provides rows and default value for the StoryUiConfig__mdt metadata picker.
 * Follows security best practices and avoids global visibility.
 * @author Story UI
 */
public with sharing class StoryUiConfigPicklistDataTable extends VisualEditor.DynamicPickList {
  /**
   * @description Returns available picklist rows for the DataTable component type.
   * @return VisualEditor.DynamicPickListRows Rows for the dynamic picklist
   */
  public override VisualEditor.DynamicPickListRows getValues() {
    return StoryUiConfigPicklistUtil.buildRows('DataTable');
  }

  /**
   * @description Returns the default row for the DataTable component type.
   * @return VisualEditor.DataRow Default data row
   */
  public override VisualEditor.DataRow getDefaultValue() {
    return StoryUiConfigPicklistUtil.buildDefault('DataTable');
  }
}
