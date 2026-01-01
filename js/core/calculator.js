/**
 * Generic calculation functions that work across domains
 * Domain-specific calculations are delegated to registered domain handlers
 */

import domainRegistry from './domainRegistry.js';

/**
 * Get a nested property value from an object using a dot-separated path
 * @param {Object} obj - Source object
 * @param {string} path - Dot-separated property path (e.g., 'details.fattyAcids.oleic')
 * @returns {*} Property value or undefined
 */
export function getNestedProperty(obj, path) {
    if (!path) return obj;
    return path.split('.').reduce((o, p) => o?.[p], obj);
}

/**
 * Calculate weighted average of a material property across recipe
 * Universal pattern: sum(material.property * material.weight) / sum(material.weight)
 * @param {Array} recipe - Array of {id, percentage} or {id, weight}
 * @param {Object} materialsDB - Materials database
 * @param {string} propertyPath - Dot-separated path to the property
 * @param {string} weightKey - Key to use for weighting ('percentage' or 'weight')
 * @returns {number} Weighted average value
 */
export function calculateWeightedAverage(recipe, materialsDB, propertyPath, weightKey = 'percentage') {
    const totalWeight = recipe.reduce((sum, item) => sum + (item[weightKey] || 0), 0);
    if (totalWeight === 0) return 0;

    return recipe.reduce((sum, item) => {
        const material = materialsDB[item.id];
        const value = getNestedProperty(material, propertyPath) ?? 0;
        return sum + value * ((item[weightKey] || 0) / totalWeight);
    }, 0);
}

/**
 * Calculate properties for a recipe using domain-registered calculator
 * @param {string} domainId - Domain identifier
 * @param {Array} recipe - Array of {id, percentage}
 * @param {Object} materialsDB - Materials database
 * @returns {Object} Calculated properties { propertyKey: value, ... }
 */
export function calculateProperties(domainId, recipe, materialsDB) {
    const domain = domainRegistry.get(domainId);
    if (!domain) throw new Error(`Unknown domain: ${domainId}`);
    return domain.calculateProperties(recipe, materialsDB);
}

/**
 * Generate recipe notes/warnings using domain-registered generator
 * @param {string} domainId - Domain identifier
 * @param {Object} properties - Calculated properties
 * @param {Array} recipe - Array of {id, percentage}
 * @param {Object} materialsDB - Materials database
 * @returns {Array} Array of {type, icon, text} note objects
 */
export function generateNotes(domainId, properties, recipe, materialsDB) {
    const domain = domainRegistry.get(domainId);
    if (!domain?.generateNotes) return [];
    return domain.generateNotes(properties, recipe, materialsDB);
}

/**
 * Validate a recipe against domain constraints
 * @param {string} domainId - Domain identifier
 * @param {Array} recipe - Array of {id, percentage}
 * @param {Object} materialsDB - Materials database
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validateRecipe(domainId, recipe, materialsDB) {
    const domain = domainRegistry.get(domainId);
    if (!domain?.validateRecipe) return { valid: true, errors: [] };
    return domain.validateRecipe(recipe, materialsDB);
}

/**
 * Get property ranges for a domain
 * @param {string} domainId - Domain identifier
 * @returns {Object} Property definitions with ranges
 */
export function getPropertyRanges(domainId) {
    const domain = domainRegistry.get(domainId);
    if (!domain) throw new Error(`Unknown domain: ${domainId}`);
    return domain.properties;
}

/**
 * Check if all properties are within their acceptable ranges
 * @param {string} domainId - Domain identifier
 * @param {Object} properties - Calculated properties
 * @returns {boolean} True if all properties are in range
 */
export function allPropertiesInRange(domainId, properties) {
    const domain = domainRegistry.get(domainId);
    if (!domain) return false;

    for (const [key, range] of Object.entries(domain.properties)) {
        const value = properties[key];
        if (value === undefined) continue;
        if (value < range.min || value > range.max) {
            return false;
        }
    }
    return true;
}

/**
 * Get property status relative to its range
 * @param {number} value - Property value
 * @param {Object} range - { min, max, ideal? }
 * @returns {string} 'low', 'high', 'ideal', or 'ok'
 */
export function getPropertyStatus(value, range) {
    if (value < range.min) return 'low';
    if (value > range.max) return 'high';
    if (range.ideal) {
        if (value >= range.ideal.min && value <= range.ideal.max) return 'ideal';
    }
    return 'ok';
}

/**
 * Evaluate all properties and return detailed status
 * @param {string} domainId - Domain identifier
 * @param {Object} properties - Calculated properties
 * @returns {Object} { propertyKey: { value, min, max, status, name }, ... }
 */
export function evaluateProperties(domainId, properties) {
    const domain = domainRegistry.get(domainId);
    if (!domain) throw new Error(`Unknown domain: ${domainId}`);

    const result = {};
    for (const [key, range] of Object.entries(domain.properties)) {
        const value = properties[key] ?? 0;
        result[key] = {
            value,
            min: range.min,
            max: range.max,
            ideal: range.ideal,
            name: range.name || key,
            status: getPropertyStatus(value, range)
        };
    }
    return result;
}

/**
 * Calculate contribution of each material to a specific property
 * @param {string} domainId - Domain identifier
 * @param {Array} recipe - Recipe array
 * @param {Object} materialsDB - Materials database
 * @param {string} propertyKey - Property to calculate contribution for
 * @returns {Object} { materialId: { absolute, percentage }, ... }
 */
export function calculateContribution(domainId, recipe, materialsDB, propertyKey) {
    const domain = domainRegistry.get(domainId);
    if (domain?.calculateContribution) {
        return domain.calculateContribution(recipe, materialsDB, propertyKey);
    }
    // Default: return empty if not implemented
    return {};
}

/**
 * Normalize recipe percentages to sum to 100%
 * @param {Array} recipe - Recipe array with percentages
 * @returns {Array} Normalized recipe
 */
export function normalizeRecipe(recipe) {
    const total = recipe.reduce((sum, item) => sum + item.percentage, 0);
    if (total === 0) return recipe;

    return recipe.map(item => ({
        ...item,
        percentage: Math.round((item.percentage / total) * 100 * 10) / 10
    }));
}

/**
 * Convert recipe from weights to percentages
 * @param {Array} recipe - Recipe array with weights
 * @returns {Array} Recipe with percentages
 */
export function weightsToPercentages(recipe) {
    const totalWeight = recipe.reduce((sum, item) => sum + (item.weight || 0), 0);
    if (totalWeight === 0) return recipe.map(item => ({ ...item, percentage: 0 }));

    return recipe.map(item => ({
        ...item,
        percentage: Math.round((item.weight / totalWeight) * 100 * 10) / 10
    }));
}

/**
 * Convert recipe from percentages to weights
 * @param {Array} recipe - Recipe array with percentages
 * @param {number} totalWeight - Desired total weight (default: 100)
 * @returns {Array} Recipe with weights
 */
export function percentagesToWeights(recipe, totalWeight = 100) {
    return recipe.map(item => ({
        ...item,
        weight: Math.round((item.percentage / 100) * totalWeight * 100) / 100
    }));
}
