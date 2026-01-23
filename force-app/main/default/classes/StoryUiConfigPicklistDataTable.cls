global with sharing class StoryUiConfigPicklistDataTable extends VisualEditor.DynamicPickList {
  global override VisualEditor.DynamicPickListRows getValues() {
    return StoryUiConfigPicklistUtil.buildRows('DataTable');
  }

  global override VisualEditor.DataRow getDefaultValue() {
    return StoryUiConfigPicklistUtil.buildDefault('DataTable');
  }
}
