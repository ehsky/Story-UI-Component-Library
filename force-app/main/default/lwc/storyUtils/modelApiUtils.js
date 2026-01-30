/**
 * Models API Utilities
 *
 * Provides LWC-side utilities for calling the Models API Apex service.
 * Handles async communication with Apex service and error handling.
 */

import { getObjectInfo } from "lightning/uiObjectInfoApi";
import generateMockDataFromPromptApex from "@salesforce/apex/ModelApiDataProvider.generateMockDataFromPrompt";
import canUseModelsApiApex from "@salesforce/apex/ModelApiDataProvider.canUseModelsApi";

/**
 * Check if the org has Models API capability
 * @returns {Promise<Boolean>} true if Models API is available
 */
export async function checkModelsApiCapability() {
  try {
    const result = await canUseModelsApiApex();
    return result === true;
  } catch (error) {
    console.error("Error checking Models API capability:", error);
    throw error;
  }
}

/**
 * Generate mock data from a prompt using Models API
 * @param {String} prompt - The generation prompt
 * @param {Number} rowCount - Number of rows to generate
 * @returns {Promise<Object>} Result object with success, csvData, message, hasModelsApiCapability
 */
export async function generateMockDataFromPrompt(prompt, rowCount) {
  try {
    const result = await generateMockDataFromPromptApex({
      prompt,
      rowCount
    });
    return result;
  } catch (error) {
    console.error("Error calling Models API service:", error);
    throw error;
  }
}
