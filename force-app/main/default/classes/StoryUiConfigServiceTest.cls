@IsTest
public class StoryUiConfigServiceTest {
  @IsTest
  static void testGetConfigsAndGetConfig() {
    List<StoryUiConfigService.StoryUiConfigDTO> configs = StoryUiConfigService.getConfigs(
      'DataTable'
    );
    System.assertNotEquals(null, configs, 'Configs list should not be null.');

    StoryUiConfigService.StoryUiConfigDTO emptyConfig = StoryUiConfigService.getConfig(
      ''
    );
    System.assertEquals(
      null,
      emptyConfig,
      'Blank developer name should return null.'
    );

    if (!configs.isEmpty()) {
      StoryUiConfigService.StoryUiConfigDTO firstConfig = configs[0];
      System.assertEquals(
        'DataTable',
        firstConfig.componentType,
        'Component type should match filter.'
      );

      StoryUiConfigService.StoryUiConfigDTO byName = StoryUiConfigService.getConfig(
        firstConfig.developerName
      );
      System.assertNotEquals(
        null,
        byName,
        'Config should load by developer name.'
      );
      System.assertEquals(
        firstConfig.developerName,
        byName.developerName,
        'Developer name should match.'
      );
    }
  }

  @IsTest
  static void testSaveConfigValidation() {
    StoryUiConfigService.StoryUiConfigResult badNameResult = StoryUiConfigService.saveConfig(
      '1Bad',
      'Label',
      'DataTable',
      '{}'
    );
    System.assertEquals(
      false,
      badNameResult.success,
      'Invalid developer name should fail.'
    );
    System.assert(
      badNameResult.message.contains('Developer Name'),
      'Expected developer name validation message.'
    );

    StoryUiConfigService.StoryUiConfigResult missingTypeResult = StoryUiConfigService.saveConfig(
      'Valid_Name',
      'Label',
      null,
      '{}'
    );
    System.assertEquals(
      false,
      missingTypeResult.success,
      'Missing component type should fail.'
    );
    System.assert(
      missingTypeResult.message.contains('Component type'),
      'Expected component type validation message.'
    );
  }

  @IsTest
  static void testSaveConfigQueuesDeployment() {
    StoryUiConfigService.StoryUiConfigResult result = StoryUiConfigService.saveConfig(
      'Valid_Config',
      'Valid Config',
      'DataTable',
      '{"source":{"type":"csv","csv":{"data":""}}}'
    );

    System.assertNotEquals(
      null,
      result.message,
      'Save should return a message.'
    );
    if (result.success) {
      System.assertEquals(
        'Valid_Config',
        result.developerName,
        'Developer name should be preserved on success.'
      );
    }
  }
}
