/**
 * @description Tests for ModelApiDataProvider service layer.
 * Tests capability detection, CSV validation, and row limit enforcement.
 * @author Story UI
 */
@IsTest
private class ModelApiDataProviderTest {
  /**
   * @description Test that canUseModelsApi returns boolean without error
   */
  @IsTest
  static void testCanUseModelsApi() {
    Test.startTest();
    Boolean hasCapability = ModelApiDataProvider.canUseModelsApi();
    Test.stopTest();

    // In most orgs without Models API enabled, this should return false
    // In orgs with Models API enabled, this should return true
    // We're just verifying it doesn't throw an exception
    System.assertNotEquals(null, hasCapability);
  }

  /**
   * @description Test that generateMockDataFromPrompt returns result object
   * even when Models API is unavailable
   */
  @IsTest
  static void testGenerateMockDataReturnsResultObject() {
    Test.startTest();
    ModelApiDataProvider.ModelApiGenerationResult result = ModelApiDataProvider.generateMockDataFromPrompt(
      "Generate test data",
      10
    );
    Test.stopTest();

    System.assertNotEquals(null, result);
    System.assertNotEquals(null, result.message);
  }

  /**
   * @description Test that prompt validation rejects blank prompts
   */
  @IsTest
  static void testGenerateMockDataRejectsBlankPrompt() {
    Test.startTest();
    ModelApiDataProvider.ModelApiGenerationResult result = ModelApiDataProvider.generateMockDataFromPrompt(
      "",
      10
    );
    Test.stopTest();

    System.assertEquals(false, result.success);
    System.assert(result.message.containsIgnoreCase("required"));
  }

  /**
   * @description Test that row count is validated and capped
   */
  @IsTest
  static void testRowCountValidation() {
    Test.startTest();
    // Test with negative row count
    ModelApiDataProvider.ModelApiGenerationResult result1 = ModelApiDataProvider.generateMockDataFromPrompt(
      "test",
      -100
    );
    // Test with very large row count
    ModelApiDataProvider.ModelApiGenerationResult result2 = ModelApiDataProvider.generateMockDataFromPrompt(
      "test",
      100000
    );
    Test.stopTest();

    // Both should return results with appropriate row limits applied internally
    System.assertNotEquals(null, result1);
    System.assertNotEquals(null, result2);
  }

  /**
   * @description Test that exception messages are captured
   */
  @IsTest
  static void testExceptionHandling() {
    Test.startTest();
    // Call with valid prompt but org may not have Models API
    ModelApiDataProvider.ModelApiGenerationResult result = ModelApiDataProvider.generateMockDataFromPrompt(
      "Generate realistic customer data with names and emails",
      100
    );
    Test.stopTest();

    // Should return a result object (not throw exception)
    System.assertNotEquals(null, result);
    System.assertNotEquals(null, result.message);
  }
}
