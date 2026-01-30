/**
 * @description Service layer for Models API integration as a data provider.
 * Provides mock data generation via LLM with runtime capability detection.
 * Falls back gracefully if Models API is unavailable in the org.
 * - Runs with sharing
 * - Includes row limit enforcement and CSV validation
 * - Returns CSV format compatible with existing data adapters
 * @author Story UI
 */
public with sharing class ModelApiDataProvider {
  private static final Integer DEFAULT_ROW_LIMIT = 1000;
  private static final Integer MAX_ROW_LIMIT = 10000;

  public class ModelApiGenerationResult {
    @AuraEnabled
    public Boolean success;
    @AuraEnabled
    public String csvData;
    @AuraEnabled
    public String message;
    @AuraEnabled
    public Boolean hasModelsApiCapability;
  }

  /**
   * @description Check if the org has Models API capability at runtime.
   * Attempts a minimal Models API call to detect availability.
   * @return true if Models API is available, false otherwise
   */
  @AuraEnabled
  public static Boolean canUseModelsApi() {
    try {
      // Attempt to invoke Models API with minimal parameters
      // If the org doesn't have it enabled, this will throw an exception
      aiplatform.ModelsAPI api = new aiplatform.ModelsAPI();
      // Just checking instantiation is possible
      return true;
    } catch (Exception e) {
      // Expected when Models API is not available
      return false;
    }
  }

  /**
   * @description Generate CSV mock data from a prompt using Models API.
   * Enforces row limits and validates output format.
   * @param prompt the user prompt for data generation
   * @param rowCount number of rows to generate (capped at MAX_ROW_LIMIT)
   * @return ModelApiGenerationResult containing CSV data or error message
   */
  @AuraEnabled
  public static ModelApiGenerationResult generateMockDataFromPrompt(
    String prompt,
    Integer rowCount
  ) {
    ModelApiGenerationResult result = new ModelApiGenerationResult();
    result.success = false;
    result.hasModelsApiCapability = false;

    // Input validation
    if (String.isBlank(prompt)) {
      result.message = 'Prompt is required.';
      return result;
    }

    Integer validatedRowCount = validateRowCount(rowCount);

    // Check Models API capability
    try {
      aiplatform.ModelsAPI api = new aiplatform.ModelsAPI();
    } catch (Exception e) {
      result.message = 'Models API is not available in this org. Ensure Einstein Generative AI and Data 360 are enabled.';
      return result;
    }

    result.hasModelsApiCapability = true;

    // Attempt to generate CSV via Models API
    try {
      String generatedCsv = callModelsApi(prompt, validatedRowCount);

      // Validate CSV format
      if (!isValidCsv(generatedCsv)) {
        result.message = 'Generated data was not in valid CSV format.';
        return result;
      }

      result.success = true;
      result.csvData = generatedCsv;
      result.message = 'Mock data generated successfully.';
      return result;
    } catch (Exception e) {
      result.message = 'Error generating data: ' + e.getMessage();
      return result;
    }
  }

  /**
   * @description Call the Salesforce Models API to generate mock data.
   * @param prompt the data generation prompt
   * @param rowCount number of rows requested
   * @return CSV formatted string
   */
  private static String callModelsApi(String prompt, Integer rowCount) {
    // Enhance the prompt with explicit instructions for CSV output
    String enhancedPrompt = buildEnhancedPrompt(prompt, rowCount);

    // Create request for Models API
    // Using the standard Models API Apex classes
    aiplatform.ModelsAPI api = new aiplatform.ModelsAPI();

    // Build generation request
    // The exact implementation depends on the Models API Apex signature
    // This is a placeholder that will be refined based on actual Models API classes
    try {
      // Attempt to call the Models API
      // Note: The actual method signature may vary - this needs verification against
      // the actual aiplatform.ModelsAPI classes available in the org
      String response = invokeModelsApi(enhancedPrompt);
      return response;
    } catch (Exception e) {
      throw new ModelApiException('Models API call failed: ' + e.getMessage());
    }
  }

  /**
   * @description Invoke the Models API with the given prompt.
   * This method serves as an adapter to the Models API.
   * @param prompt the enhanced prompt
   * @return the generated CSV data
   */
  private static String invokeModelsApi(String prompt) {
    // This will be implemented based on the actual Models API classes available
    // For now, returning a placeholder that tests can mock
    try {
      // Attempting to use Models API - actual implementation depends on
      // available Salesforce Models API classes in the org
      aiplatform.ModelsAPI api = new aiplatform.ModelsAPI();
      // Placeholder for actual API call - to be refined
      return '';
    } catch (Exception e) {
      throw new ModelApiException('Failed to invoke Models API: ' + e.getMessage());
    }
  }

  /**
   * @description Build an enhanced prompt with CSV instructions.
   * @param userPrompt the original prompt
   * @param rowCount number of rows
   * @return enhanced prompt with CSV generation instructions
   */
  private static String buildEnhancedPrompt(String userPrompt, Integer rowCount) {
    return 'Generate ' + rowCount + ' rows of realistic mock data in CSV format with headers. '
      + 'Requirements:\n'
      + '1. First line must be column headers\n'
      + '2. Each subsequent line is a data row\n'
      + '3. Use commas to separate fields\n'
      + '4. Quote fields that contain commas or newlines\n'
      + '5. No extra formatting or markdown\n\n'
      + 'User request: ' + userPrompt;
  }

  /**
   * @description Validate that the output is valid CSV format.
   * @param csv the CSV string to validate
   * @return true if valid, false otherwise
   */
  private static Boolean isValidCsv(String csv) {
    if (String.isBlank(csv)) {
      return false;
    }

    String trimmed = csv.trim();

    // Must have at least one line (header)
    if (!trimmed.contains('\n') && !trimmed.contains('\r')) {
      return false;
    }

    // Check for basic CSV structure (at least one comma or more than one line)
    String[] lines = trimmed.split('[\r\n]+');
    if (lines.isEmpty() || lines[0].trim().isEmpty()) {
      return false;
    }

    // Header line should have at least one column
    String headerLine = lines[0];
    if (!headerLine.contains(',') && !headerLine.contains('\t')) {
      // Single column is valid, just check it's not empty
      return !headerLine.trim().isEmpty();
    }

    return true;
  }

  /**
   * @description Validate and normalize row count.
   * @param requestedRowCount the requested row count
   * @return validated row count between 1 and MAX_ROW_LIMIT
   */
  private static Integer validateRowCount(Integer requestedRowCount) {
    if (requestedRowCount == null || requestedRowCount < 1) {
      return DEFAULT_ROW_LIMIT;
    }
    if (requestedRowCount > MAX_ROW_LIMIT) {
      return MAX_ROW_LIMIT;
    }
    return requestedRowCount;
  }

  public class ModelApiException extends Exception {
  }
}
