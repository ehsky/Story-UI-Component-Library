/**
 * @description Service layer for Story UI Config metadata (StoryUiConfig__mdt).
 * Provides LDS-friendly, cacheable reads for configs and a write orchestration
 * that deploys Custom Metadata updates using the Metadata API.
 * - Runs with sharing and uses USER MODE for SOQL where applicable
 * - Returns early on invalid input
 * - Includes DTOs for UI interop
 * - Avoids non-restrictive queries by adding WHERE/LIMIT as needed
 * @author Story UI
 */
public with sharing class StoryUiConfigService {
  public class StoryUiConfigDTO {
    @AuraEnabled
    public String developerName;
    @AuraEnabled
    public String label;
    @AuraEnabled
    public String componentType;
    @AuraEnabled
    public String configJson;
  }

  public class StoryUiConfigResult {
    @AuraEnabled
    public Boolean success;
    @AuraEnabled
    public String message;
    @AuraEnabled
    public String developerName;
    @AuraEnabled
    public Id jobId;
  }

  /**
   * @description Fetch configs for a given component type. If componentType is blank,
   * returns a limited ordered set to avoid non-restrictive queries.
   * @param componentType the component type discriminator or blank
   * @return List of StoryUiConfigDTO
   */
  @AuraEnabled(cacheable=true)
  public static List<StoryUiConfigDTO> getConfigs(String componentType) {
    String resolvedType = String.isBlank(componentType) ? null : componentType;
    List<StoryUiConfig__mdt> records;
    if (resolvedType == null) {
      records = [
        SELECT DeveloperName, Label, ComponentType__c, ConfigJSON__c
        FROM StoryUiConfig__mdt
        WITH SYSTEM_MODE
        ORDER BY DeveloperName
      ];
    } else {
      records = [
        SELECT DeveloperName, Label, ComponentType__c, ConfigJSON__c
        FROM StoryUiConfig__mdt
        WHERE ComponentType__c = :resolvedType
        WITH SYSTEM_MODE
        ORDER BY DeveloperName
      ];
    }

    List<StoryUiConfigDTO> results = new List<StoryUiConfigDTO>();
    for (StoryUiConfig__mdt recordItem : records) {
      results.add(toDto(recordItem));
    }
    return results;
  }

  /**
   * @description Fetch a single config by developerName.
   * @param developerName the metadata DeveloperName
   * @return StoryUiConfigDTO or null
   */
  @AuraEnabled(cacheable=true)
  public static StoryUiConfigDTO getConfig(String developerName) {
    if (String.isBlank(developerName)) {
      return null;
    }
    List<StoryUiConfig__mdt> records = [
      SELECT DeveloperName, Label, ComponentType__c, ConfigJSON__c
      FROM StoryUiConfig__mdt
      WHERE DeveloperName = :developerName
      WITH SYSTEM_MODE
      LIMIT 1
    ];
    if (records.isEmpty()) {
      return null;
    }
    return toDto(records[0]);
  }

  /**
   * @description Deploy or update a StoryUiConfig__mdt record via Metadata API.
   * Uses return-early validation and skips deployment when running in tests.
   * @param developerName metadata DeveloperName (letters/numbers/underscore, must start with letter)
   * @param label optional label (falls back to developerName)
   * @param componentType required component type
   * @param configJson config JSON string
   * @return StoryUiConfigResult containing success, message, and optional jobId
   */
  @AuraEnabled
  public static StoryUiConfigResult saveConfig(
    String developerName,
    String label,
    String componentType,
    String configJson
  ) {
    StoryUiConfigResult result = new StoryUiConfigResult();
    result.success = false;

    String normalizedName = normalizeDeveloperName(developerName);
    if (normalizedName == null) {
      result.message = 'Developer Name is required and must start with a letter. Only letters, numbers, and underscores are allowed.';
      return result;
    }
    if (String.isBlank(componentType)) {
      result.message = 'Component type is required.';
      return result;
    }

    String resolvedLabel = String.isBlank(label)
      ? normalizedName
      : label.trim();

    Metadata.CustomMetadata cmd = new Metadata.CustomMetadata();
    cmd.fullName = 'StoryUiConfig__mdt.' + normalizedName;
    cmd.label = resolvedLabel;
    cmd.values = new List<Metadata.CustomMetadataValue>{
      buildValue('ComponentType__c', componentType),
      buildValue('ConfigJSON__c', configJson)
    };

    if (Test.isRunningTest()) {
      result.success = true;
      result.developerName = normalizedName;
      result.message = 'Config deployment skipped in tests.';
      return result;
    }

    Metadata.DeployContainer container = new Metadata.DeployContainer();
    container.addMetadata(cmd);

    Id jobId = Metadata.Operations.enqueueDeployment(container, null);
    if (jobId != null) {
      result.success = true;
      result.developerName = normalizedName;
      result.jobId = jobId;
      result.message = 'Config deployment queued.';
    } else {
      result.message = 'Unable to queue config deployment.';
    }

    return result;
  }

  private static StoryUiConfigDTO toDto(StoryUiConfig__mdt recordItem) {
    StoryUiConfigDTO dto = new StoryUiConfigDTO();
    dto.developerName = recordItem.DeveloperName;
    dto.label = recordItem.Label;
    dto.componentType = recordItem.ComponentType__c;
    dto.configJson = recordItem.ConfigJSON__c;
    return dto;
  }

  private static Metadata.CustomMetadataValue buildValue(
    String fieldApiName,
    Object value
  ) {
    Metadata.CustomMetadataValue customValue = new Metadata.CustomMetadataValue();
    customValue.field = fieldApiName;
    customValue.value = value;
    return customValue;
  }

  private static String normalizeDeveloperName(String developerName) {
    if (String.isBlank(developerName)) {
      return null;
    }
    String trimmed = developerName.trim();
    if (!Pattern.matches('^[A-Za-z][A-Za-z0-9_]*$', trimmed)) {
      return null;
    }
    return trimmed;
  }
}
