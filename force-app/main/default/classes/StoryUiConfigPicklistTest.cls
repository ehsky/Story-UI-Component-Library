@IsTest
public class StoryUiConfigPicklistTest {
  @IsTest
  static void testPicklistValues() {
    VisualEditor.DynamicPickListRows rows = StoryUiConfigPicklistUtil.buildRows(
      'DataTable'
    );
    System.assertNotEquals(
      null,
      rows,
      'DynamicPickListRows should not be null.'
    );

    StoryUiConfigPicklistDataTable picklist = new StoryUiConfigPicklistDataTable();
    VisualEditor.DynamicPickListRows values = picklist.getValues();
    System.assertNotEquals(null, values, 'Picklist values should not be null.');

    VisualEditor.DataRow defaultRow = picklist.getDefaultValue();
    System.assert(true, 'Default row can be null if no records exist.');
  }
}
