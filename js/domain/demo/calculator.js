/**
 * Color Mixing Domain Calculator
 * 
 * Implements color mixing calculations using weighted averages
 * with special handling for hue (circular mean).
 */

import { PROPERTY_RANGES } from './constants.js';

/**
 * Calculate circular mean for hue values
 * Hue is circular (0-360), so we need special averaging
 * @param {Array} hues - Array of {hue, weight} objects
 * @returns {number} Circular mean hue (0-360)
 */
function circularMeanHue(hues) {
    if (hues.length === 0) return 0;
    
    let sinSum = 0;
    let cosSum = 0;
    let totalWeight = 0;
    
    for (const { hue, weight } of hues) {
        const radians = (hue * Math.PI) / 180;
        sinSum += Math.sin(radians) * weight;
        cosSum += Math.cos(radians) * weight;
        totalWeight += weight;
    }
    
    if (totalWeight === 0) return 0;
    
    sinSum /= totalWeight;
    cosSum /= totalWeight;
    
    let mean = Math.atan2(sinSum, cosSum) * (180 / Math.PI);
    if (mean < 0) mean += 360;
    
    return Math.round(mean * 10) / 10;
}

/**
 * Calculate color properties from a recipe
 * @param {Array} recipe - Array of {id, percentage} objects
 * @param {Object} materialsDB - Materials database
 * @returns {Object} Calculated properties {hue, saturation, brightness, opacity}
 */
export function calculateProperties(recipe, materialsDB) {
    if (!recipe || recipe.length === 0) {
        return { hue: 0, saturation: 0, brightness: 0, opacity: 0 };
    }
    
    const hues = [];
    let totalSaturation = 0;
    let totalBrightness = 0;
    let totalOpacity = 0;
    let totalWeight = 0;
    
    for (const item of recipe) {
        const material = materialsDB[item.id];
        if (!material?.details?.properties) continue;
        
        const props = material.details.properties;
        const weight = item.percentage / 100;
        
        // Collect hues for circular mean (only if saturated)
        if (props.saturation > 0) {
            hues.push({ hue: props.hue || 0, weight: weight * props.saturation });
        }
        
        totalSaturation += (props.saturation || 0) * weight;
        totalBrightness += (props.brightness || 0) * weight;
        totalOpacity += (props.opacity || 100) * weight;
        totalWeight += weight;
    }
    
    // Normalize if percentages don't sum to 100
    if (totalWeight > 0 && Math.abs(totalWeight - 1) > 0.01) {
        totalSaturation /= totalWeight;
        totalBrightness /= totalWeight;
        totalOpacity /= totalWeight;
    }
    
    return {
        hue: circularMeanHue(hues),
        saturation: Math.round(totalSaturation * 10) / 10,
        brightness: Math.round(totalBrightness * 10) / 10,
        opacity: Math.round(totalOpacity * 10) / 10
    };
}

/**
 * Validate a color recipe
 * @param {Array} recipe - Array of {id, percentage} objects
 * @param {Object} materialsDB - Materials database
 * @returns {Object} {valid: boolean, errors: string[]}
 */
export function validateRecipe(recipe, materialsDB) {
    const errors = [];
    
    // Check for empty/null recipe
    if (!recipe || recipe.length === 0) {
        errors.push('Recipe must contain at least one color');
        return { valid: false, errors };
    }
    
    // Check total percentage
    const total = recipe.reduce((sum, item) => sum + (item.percentage || 0), 0);
    if (Math.abs(total - 100) > 0.5) {
        errors.push(`Percentages must sum to 100% (currently ${total.toFixed(1)}%)`);
    }
    
    // Check each material exists
    for (const item of recipe) {
        if (!materialsDB[item.id]) {
            errors.push(`Unknown color: ${item.id}`);
        }
    }
    
    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Generate notes and warnings for color properties
 * @param {Object} properties - Calculated properties
 * @param {Array} recipe - Recipe array
 * @param {Object} materialsDB - Materials database
 * @returns {Array} Array of {type, icon, text} note objects
 */
export function generateNotes(properties, recipe, materialsDB) {
    const notes = [];
    
    // Low saturation warning
    if (properties.saturation !== undefined && properties.saturation < 20) {
        notes.push({
            type: 'info',
            icon: '🎨',
            text: 'Low saturation - color may appear grayish'
        });
    }
    
    // Very dark warning
    if (properties.brightness !== undefined && properties.brightness < 20) {
        notes.push({
            type: 'warning',
            icon: '⚫',
            text: 'Very dark color - may be hard to distinguish'
        });
    }
    
    // Very bright warning
    if (properties.brightness !== undefined && properties.brightness > 90) {
        notes.push({
            type: 'info',
            icon: '⚪',
            text: 'Very bright color - may appear washed out'
        });
    }
    
    // Low opacity warning
    if (properties.opacity !== undefined && properties.opacity < 50) {
        notes.push({
            type: 'warning',
            icon: '👁️',
            text: 'Low opacity - color will be transparent'
        });
    }
    
    return notes;
}

/**
 * Generate markdown sections for recipe export
 * @param {Object} recipeOutput - Full recipe output
 * @returns {Array} Array of markdown section strings
 */
export function generateMarkdownSections(recipeOutput) {
    const sections = [];
    const props = recipeOutput.properties;
    
    sections.push(`## Color Properties

| Property | Value |
|----------|-------|
| Hue | ${props.hue}° |
| Saturation | ${props.saturation}% |
| Brightness | ${props.brightness}% |
| Opacity | ${props.opacity}% |
`);
    
    if (recipeOutput.notes?.length > 0) {
        sections.push(`## Notes

${recipeOutput.notes.map(n => `- ${n.icon} ${n.text}`).join('\n')}
`);
    }
    
    return sections;
}
