/**
 * Recipe Output Structure
 * Standard format for recipe results that can be exported
 */

import domainRegistry from '../core/domainRegistry.js';
import { evaluateProperties, generateNotes } from '../core/calculator.js';

/**
 * Create a standardized recipe output object
 * @param {Object} data - Recipe data
 * @param {string} data.domainId - Domain identifier
 * @param {Array} data.recipe - Array of {id, percentage, weight?, name?}
 * @param {Object} data.properties - Calculated properties
 * @param {Object} data.materialsDB - Materials database (for resolving names)
 * @param {Object} data.sourcesData - Sources database (for references)
 * @param {Object} options - Additional options
 * @returns {Object} Standardized recipe output
 */
export function createRecipeOutput(data, options = {}) {
    const { domainId, recipe, properties, materialsDB, sourcesData } = data;
    const domain = domainRegistry.get(domainId);

    // Enrich recipe with material names and details
    const enrichedRecipe = recipe.map(item => {
        const material = materialsDB[item.id];
        return {
            id: item.id,
            name: material?.name || item.id,
            percentage: item.percentage,
            weight: item.weight,
            type: material?.type
        };
    });

    // Get total weight if weights are present
    const totalWeight = enrichedRecipe.reduce((sum, item) => sum + (item.weight || 0), 0);

    // Evaluate properties with status
    const evaluatedProperties = evaluateProperties(domainId, properties);

    // Generate notes and warnings
    const notes = generateNotes(domainId, properties, recipe, materialsDB);

    // Generate qualitative description
    const qualitativeDescription = generateQualitativeDescription(domainId, evaluatedProperties);

    // Collect warnings
    const warnings = notes
        .filter(n => n.type === 'warning')
        .map(n => n.text);

    // Collect references from materials used
    const references = collectReferences(recipe, materialsDB, sourcesData);

    return {
        // Metadata
        meta: {
            domain: domainId,
            domainName: domain?.id || domainId,
            created: new Date().toISOString(),
            version: '1.0'
        },

        // Core recipe data
        recipe: {
            materials: enrichedRecipe,
            totalWeight: totalWeight || null,
            unit: options.unit || 'metric'
        },

        // Calculated properties with evaluation
        properties: evaluatedProperties,

        // Notes and warnings
        notes,

        // Domain-specific data (if any)
        domainData: options.domainData || null,

        // Human-readable sections
        summary: {
            qualitative: qualitativeDescription,
            warnings
        },

        // References used
        references
    };
}

/**
 * Generate a qualitative description based on properties
 * @param {string} domainId - Domain identifier
 * @param {Object} evaluatedProperties - Properties with status
 * @returns {string} Human-readable description
 */
function generateQualitativeDescription(domainId, evaluatedProperties) {
    const parts = [];
    const idealProperties = [];
    const goodProperties = [];
    const issues = [];

    for (const [key, prop] of Object.entries(evaluatedProperties)) {
        if (prop.status === 'ideal') {
            idealProperties.push(prop.name);
        } else if (prop.status === 'ok') {
            goodProperties.push(prop.name);
        } else if (prop.status === 'low') {
            issues.push(`${prop.name} is below range`);
        } else if (prop.status === 'high') {
            issues.push(`${prop.name} is above range`);
        }
    }

    if (idealProperties.length > 0) {
        parts.push(`Excellent ${idealProperties.join(', ')}.`);
    }
    if (goodProperties.length > 0) {
        parts.push(`Good ${goodProperties.join(', ')}.`);
    }
    if (issues.length > 0) {
        parts.push(`Note: ${issues.join('; ')}.`);
    }

    return parts.join(' ') || 'Recipe calculated successfully.';
}

/**
 * Collect all references from materials in the recipe
 * @param {Array} recipe - Recipe array
 * @param {Object} materialsDB - Materials database
 * @param {Object} sourcesData - Sources database
 * @returns {Array} Array of resolved references
 */
function collectReferences(recipe, materialsDB, sourcesData) {
    const seen = new Set();
    const references = [];

    for (const item of recipe) {
        const material = materialsDB[item.id];
        if (!material?.references) continue;

        for (const ref of material.references) {
            const key = `${ref.sourceId}:${ref.section}`;
            if (seen.has(key)) continue;
            seen.add(key);

            const source = sourcesData?.[ref.sourceId];
            references.push({
                source: source?.name || ref.sourceId,
                sourceDescription: source?.description,
                section: ref.section,
                url: ref.url,
                doi: ref.doi,
                published: ref.published,
                note: ref.note
            });
        }
    }

    return references;
}

/**
 * Format a recipe for display (summary view)
 * @param {Object} recipeOutput - Output from createRecipeOutput
 * @returns {Object} Formatted display data
 */
export function formatForDisplay(recipeOutput) {
    return {
        title: `${recipeOutput.meta.domainName} Recipe`,
        created: new Date(recipeOutput.meta.created).toLocaleDateString(),

        // Materials list
        materials: recipeOutput.recipe.materials.map(m => ({
            name: m.name,
            amount: m.weight
                ? `${m.weight.toFixed(2)} ${recipeOutput.recipe.unit === 'imperial' ? 'oz' : 'g'}`
                : `${m.percentage.toFixed(1)}%`
        })),

        // Properties summary
        properties: Object.entries(recipeOutput.properties).map(([key, prop]) => ({
            name: prop.name,
            value: prop.value.toFixed(1),
            range: `${prop.min}-${prop.max}`,
            status: prop.status
        })),

        // Summary text
        summary: recipeOutput.summary.qualitative,
        warnings: recipeOutput.summary.warnings
    };
}
